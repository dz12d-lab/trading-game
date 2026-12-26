import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Lightbulb,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { PUZZLE_SCHOOL_META, TRADING_PUZZLES } from '../data/puzzles';
import type {
  PuzzleAction,
  PuzzleAttempt,
  PuzzleDifficulty,
  PuzzleSchool,
  TradingPuzzle,
} from '../types/trading';
import { CandlestickChart, type ChartPriceLine } from '../components/CandlestickChart';
import { ErrorBoundary } from '../components/ErrorBoundary';

interface PuzzlesPageProps {
  puzzleAttempts: Record<string, PuzzleAttempt>;
  reviewMistakesOnly: boolean;
  onExitReviewMistakes: () => void;
  onEnterReviewMistakes: () => void;
  onSubmitAnswer: (
    puzzle: TradingPuzzle,
    action: PuzzleAction
  ) => { isCorrect: boolean; xpEarned: number };
}

const DIFFICULTY_META: Record<
  PuzzleDifficulty,
  { labelAr: string; className: string }
> = {
  beginner: {
    labelAr: 'مبتدئ',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  },
  intermediate: {
    labelAr: 'متوسط',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
  },
  advanced: {
    labelAr: 'متقدم',
    className: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  },
};

function actionLabelAr(action: PuzzleAction): string {
  if (action === 'long') return 'شراء (صعود)';
  if (action === 'short') return 'بيع (هبوط)';
  return 'انتظار (لا تداول)';
}

function getPuzzlePrecision(symbolLabel: string, sampleClose: number): number {
  if (symbolLabel === 'EUR/USD' || symbolLabel === 'GBP/USD' || symbolLabel === 'AUD/USD') {
    return 4;
  }
  if (symbolLabel === 'USD/JPY') return 2;
  if (sampleClose > 10_000) return 0;
  if (sampleClose > 500) return 1;
  return 2;
}

export function PuzzlesPage({
  puzzleAttempts,
  reviewMistakesOnly,
  onExitReviewMistakes,
  onEnterReviewMistakes,
  onSubmitAnswer,
}: PuzzlesPageProps) {
  const [schoolFilter, setSchoolFilter] = useState<'all' | PuzzleSchool>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | PuzzleDifficulty>('all');
  const [activeId, setActiveId] = useState<string>(TRADING_PUZZLES[0]!.id);
  const [showHint, setShowHint] = useState(false);
  const [revealCount, setRevealCount] = useState(0);
  const [roundResult, setRoundResult] = useState<{
    action: PuzzleAction;
    isCorrect: boolean;
    xpEarned: number;
  } | null>(null);

  // Determine unresolved mistakes first; fallback to any previously missed puzzles
  const mistakePool = useMemo(() => {
    const unresolved = TRADING_PUZZLES.filter((p) => {
      const a = puzzleAttempts[p.id];
      return a !== undefined && !a.isCorrect;
    });
    if (unresolved.length > 0) return unresolved;
    return TRADING_PUZZLES.filter((p) => puzzleAttempts[p.id]?.everWrong === true);
  }, [puzzleAttempts]);

  const unresolvedCount = useMemo(
    () =>
      Object.values(puzzleAttempts).filter((a) => !a.isCorrect).length,
    [puzzleAttempts]
  );

  const filteredPuzzles = useMemo(() => {
    const base = reviewMistakesOnly ? mistakePool : TRADING_PUZZLES;
    return base.filter((p) => {
      if (!reviewMistakesOnly && schoolFilter !== 'all' && p.school !== schoolFilter) {
        return false;
      }
      if (!reviewMistakesOnly && diffFilter !== 'all' && p.difficulty !== diffFilter) {
        return false;
      }
      return true;
    });
  }, [diffFilter, mistakePool, reviewMistakesOnly, schoolFilter]);

  const activePuzzle = useMemo(() => {
    const found = filteredPuzzles.find((p) => p.id === activeId);
    if (found) return found;
    return filteredPuzzles[0] ?? TRADING_PUZZLES[0]!;
  }, [activeId, filteredPuzzles]);

  // Reset revealed state when switching modes or when active puzzle falls out of pool
  useEffect(() => {
    if (filteredPuzzles.length > 0 && !filteredPuzzles.some((p) => p.id === activeId)) {
      setActiveId(filteredPuzzles[0]!.id);
      setShowHint(false);
      setRevealCount(0);
      setRoundResult(null);
    }
  }, [activeId, filteredPuzzles]);

  const solvedCount = useMemo(
    () => Object.values(puzzleAttempts).filter((attempt) => attempt.isCorrect).length,
    [puzzleAttempts]
  );

  // Animate subsequent candles after user selects an action
  useEffect(() => {
    if (!roundResult) return;
    if (revealCount >= activePuzzle.revealCandles.length) return;
    const timer = window.setTimeout(() => {
      setRevealCount((c) => c + 1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [activePuzzle.revealCandles.length, revealCount, roundResult]);

  const visibleCandles = useMemo(() => {
    if (!roundResult || revealCount === 0) {
      return activePuzzle.setupCandles;
    }
    return [
      ...activePuzzle.setupCandles,
      ...activePuzzle.revealCandles.slice(0, revealCount),
    ];
  }, [activePuzzle, revealCount, roundResult]);

  const priceLines = useMemo<ChartPriceLine[]>(() => {
    if (!activePuzzle.keyLevel) return [];
    return [
      {
        id: 'key-level',
        price: activePuzzle.keyLevel.price,
        color: activePuzzle.keyLevel.color,
        title: activePuzzle.keyLevel.labelAr,
        dashed: true,
      },
    ];
  }, [activePuzzle.keyLevel]);

  const precision = useMemo(
    () =>
      getPuzzlePrecision(
        activePuzzle.symbolLabel,
        activePuzzle.setupCandles[0]?.close ?? 100
      ),
    [activePuzzle.setupCandles, activePuzzle.symbolLabel]
  );

  const selectPuzzle = (id: string) => {
    setActiveId(id);
    setShowHint(false);
    setRevealCount(0);
    setRoundResult(null);
  };

  const handleChoose = (action: PuzzleAction) => {
    if (roundResult) return;
    const result = onSubmitAnswer(activePuzzle, action);
    setRoundResult({
      action,
      isCorrect: result.isCorrect,
      xpEarned: result.xpEarned,
    });
    setRevealCount(1);
  };

  const handleNextPuzzle = () => {
    const list = filteredPuzzles.length > 0 ? filteredPuzzles : TRADING_PUZZLES;
    const idx = list.findIndex((p) => p.id === activePuzzle.id);
    const next = list[(idx + 1) % list.length]!;
    selectPuzzle(next.id);
  };

  const diffMeta = DIFFICULTY_META[activePuzzle.difficulty];
  const schoolMeta = PUZZLE_SCHOOL_META[activePuzzle.school];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-3.5 py-4 sm:px-5">
      {/* Review Mistakes Banner */}
      {reviewMistakesOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/12 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="text-xs font-bold text-amber-200 sm:text-sm">
                جلسة مراجعة الأخطاء فقط ({mistakePool.length} لغز)
              </p>
              <p className="text-[11px] text-amber-100/80">
                ركّز على الألغاز التي أخطأت فيها سابقاً حتى تتقنها جميعاً.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onExitReviewMistakes}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-[#090D16]/70 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-[#090D16]"
          >
            <X className="h-3.5 w-3.5" />
            عرض كل الألغاز (20)
          </button>
        </div>
      )}

      {/* Header summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
        <div>
          <h2 className="text-base font-bold text-slate-100">
            أكاديمية ألغاز التداول ({TRADING_PUZZLES.length} لغزاً)
          </h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-400">
            <WifiOff className="h-3.5 w-3.5 text-emerald-400" />
            تشمل الذهب XAU/USD، البيتكوين، والفوركس — تعمل 100% دون إنترنت
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!reviewMistakesOnly && unresolvedCount > 0 && (
            <button
              type="button"
              onClick={onEnterReviewMistakes}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              مراجعة الأخطاء ({unresolvedCount})
            </button>
          )}
          <div className="text-left">
            <span className="num block text-lg font-bold text-emerald-400">
              {solvedCount} / {TRADING_PUZZLES.length}
            </span>
            <span className="block text-[11px] text-slate-400">ألغاز متقنة</span>
          </div>
        </div>
      </div>

      {/* Empty Mistakes State */}
      {reviewMistakesOnly && mistakePool.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-500/25 bg-[#0F1623] px-6 py-14 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" />
          <h3 className="text-base font-bold text-slate-100">
            لا توجد أخطاء مسجلة للمراجعة!
          </h3>
          <p className="max-w-md text-xs leading-relaxed text-slate-400">
            ممتاز! لم ترتكب أخطاء معلقة بعد. يمكنك متابعة حل باقي الألغاز العشرين في جميع المدارس التحليلية.
          </p>
          <button
            type="button"
            onClick={onExitReviewMistakes}
            className="mt-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            العودة إلى الأكاديمية
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Active puzzle workbench */}
          <section className="flex flex-col gap-3.5 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-3.5 sm:p-5 xl:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${schoolMeta.accentClass}`}
                  >
                    {schoolMeta.shortAr}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${diffMeta.className}`}
                  >
                    {diffMeta.labelAr}
                  </span>
                  <span className="num rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                    {activePuzzle.symbolLabel} · {activePuzzle.timeframeLabel}
                  </span>
                  <span className="num rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    +{activePuzzle.xpReward} XP
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-slate-100">
                  {activePuzzle.titleAr}
                </h3>
              </div>

              {!roundResult && (
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/18"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {showHint ? 'إخفاء التلميح' : 'تلميح'}
                </button>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              {activePuzzle.promptAr}
            </p>

            {showHint && !roundResult && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200">
                <strong className="ml-1 font-semibold">تلميح:</strong>
                {activePuzzle.hintAr}
              </div>
            )}

            <ErrorBoundary scope="section" fallbackTitleAr="تعذر تحميل شارت اللغز">
              <CandlestickChart
                candles={visibleCandles}
                precision={precision}
                showVolume
                showEma={false}
                height={325}
                priceLines={priceLines}
                fitKey={`${activePuzzle.id}-${roundResult ? 'revealed' : 'setup'}`}
              />
            </ErrorBoundary>

            {/* Decision controls */}
            {!roundResult ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleChoose('long')}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
                >
                  <TrendingUp className="h-4 w-4" />
                  شراء (صعود)
                </button>
                <button
                  type="button"
                  onClick={() => handleChoose('short')}
                  className="flex items-center justify-center gap-2 rounded-xl bg-rose-500 py-3 text-sm font-bold text-white transition hover:bg-rose-400 active:scale-[0.98]"
                >
                  <TrendingDown className="h-4 w-4" />
                  بيع (هبوط)
                </button>
                <button
                  type="button"
                  onClick={() => handleChoose('wait')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-[0.98]"
                >
                  <Clock className="h-4 w-4" />
                  انتظار
                </button>
              </div>
            ) : (
              <div
                className={`rounded-2xl border p-4 ${
                  roundResult.isCorrect
                    ? 'border-emerald-500/30 bg-emerald-500/10'
                    : 'border-rose-500/30 bg-rose-500/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {roundResult.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 text-rose-400" />
                    )}
                    <p className="text-sm font-bold text-slate-100">
                      {roundResult.isCorrect
                        ? `تحليل موفق! القرار الصحيح هو: ${actionLabelAr(activePuzzle.correctAction)}`
                        : `إجابتك: ${actionLabelAr(roundResult.action)} — الصحيح: ${actionLabelAr(activePuzzle.correctAction)}`}
                    </p>
                  </div>
                  {roundResult.xpEarned > 0 && (
                    <span className="num rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                      +{roundResult.xpEarned} XP
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  <strong className="ml-1 text-slate-100">
                    ({activePuzzle.patternAr}):
                  </strong>
                  {activePuzzle.explanationAr}
                </p>

                {!roundResult.isCorrect && (
                  <div className="mt-3 rounded-xl border border-amber-500/25 bg-[#090D16]/80 p-3 text-xs leading-relaxed text-amber-200">
                    <strong className="ml-1 font-semibold">كيف تتجنب هذا الخطأ مستقبلاً:</strong>
                    {activePuzzle.mistakeLessonAr}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleNextPuzzle}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    اللغز التالي
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPuzzle(activePuzzle.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    إعادة المحاولة
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Offline Puzzle Catalog */}
          <aside className="flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 xl:col-span-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">
                {reviewMistakesOnly ? 'قائمة الأخطاء للمراجعة' : `الألغاز (${filteredPuzzles.length})`}
              </h3>
            </div>

            {!reviewMistakesOnly && (
              <>
                {/* School Filter */}
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'classic', label: 'كلاسيكي' },
                      { id: 'smc', label: 'SMC/ICT' },
                      { id: 'supply_demand', label: 'عرض/طلب' },
                      { id: 'fundamental', label: 'أخبار' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSchoolFilter(item.id)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                        schoolFilter === item.id
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'bg-[#090D16] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Difficulty Filter */}
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'كل المستويات' },
                      { id: 'beginner', label: 'مبتدئ' },
                      { id: 'intermediate', label: 'متوسط' },
                      { id: 'advanced', label: 'متقدم' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDiffFilter(item.id)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-medium transition ${
                        diffFilter === item.id
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="flex flex-col gap-2 overflow-y-auto xl:max-h-[540px]">
              {filteredPuzzles.map((puzzle) => {
                const attempt = puzzleAttempts[puzzle.id];
                const isActive = puzzle.id === activePuzzle.id;
                const sMeta = PUZZLE_SCHOOL_META[puzzle.school];
                const failed = attempt !== undefined && !attempt.isCorrect;

                return (
                  <button
                    key={puzzle.id}
                    type="button"
                    onClick={() => selectPuzzle(puzzle.id)}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-right transition ${
                      isActive
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-slate-800/90 bg-[#090D16] hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-100">
                        {puzzle.titleAr}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                        <span className={`rounded border px-1.5 py-0.5 ${sMeta.accentClass}`}>
                          {sMeta.shortAr}
                        </span>
                        <span className="num">{puzzle.symbolLabel}</span>
                      </p>
                    </div>
                    <div className="shrink-0">
                      {attempt?.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : failed ? (
                        <XCircle className="h-4 w-4 text-rose-400" />
                      ) : (
                        <span className="num text-[11px] font-semibold text-amber-300">
                          {puzzle.xpReward} XP
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
