import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { formatPercent, formatPrice, formatUsd, getPairBySymbol } from '../data/markets';
import { PUZZLE_SCHOOL_META, TRADING_PUZZLES } from '../data/puzzles';
import type { LevelInfo } from '../hooks/useTradingStore';
import type {
  PuzzleAction,
  PuzzleAttempt,
  PuzzleLogEntry,
  PuzzleSchool,
  TradeRecord,
} from '../types/trading';

interface HistoryPageProps {
  trades: readonly TradeRecord[];
  puzzleAttempts: Record<string, PuzzleAttempt>;
  puzzleLog: readonly PuzzleLogEntry[];
  levelInfo: LevelInfo;
  onExportJson: () => void;
  onStartMistakeReview: () => void;
}

type TradeFilter = 'all' | 'win' | 'loss' | 'long' | 'short';
type PuzzleLogFilter = 'all' | 'wrong' | 'correct';

const SCHOOL_ORDER: readonly PuzzleSchool[] = [
  'smc',
  'classic',
  'supply_demand',
  'fundamental',
] as const;

function actionLabelAr(action: PuzzleAction): string {
  if (action === 'long') return 'شراء (صعود)';
  if (action === 'short') return 'بيع (هبوط)';
  return 'انتظار';
}

function formatDateTime(epochMs: number): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(epochMs));
  } catch {
    return '';
  }
}

function closeReasonLabel(reason: TradeRecord['reason']): string {
  if (reason === 'take_profit') return 'جني أرباح';
  if (reason === 'stop_loss') return 'وقف خسارة';
  if (reason === 'liquidation') return 'تصفية';
  return 'إغلاق يدوي';
}

export function HistoryPage({
  trades,
  puzzleAttempts,
  puzzleLog,
  levelInfo,
  onExportJson,
  onStartMistakeReview,
}: HistoryPageProps) {
  const [tradeFilter, setTradeFilter] = useState<TradeFilter>('all');
  const [logFilter, setLogFilter] = useState<PuzzleLogFilter>('all');

  const puzzlesById = useMemo(() => {
    const map = new Map<string, (typeof TRADING_PUZZLES)[number]>();
    for (const p of TRADING_PUZZLES) {
      map.set(p.id, p);
    }
    return map;
  }, []);

  const stats = useMemo(() => {
    const total = trades.length;
    const wins = trades.filter((t) => t.pnl > 0).length;
    const netPnl = trades.reduce((acc, t) => acc + t.pnl, 0);
    const bestTrade = trades.reduce<number>((max, t) => (t.pnl > max ? t.pnl : max), 0);
    const winRate = total > 0 ? (wins / total) * 100 : 0;
    const solvedPuzzles = Object.values(puzzleAttempts).filter((a) => a.isCorrect).length;
    const unresolvedMistakes = Object.values(puzzleAttempts).filter((a) => !a.isCorrect).length;
    const totalMistakesEver = Object.values(puzzleAttempts).filter((a) => a.everWrong).length;

    return {
      total,
      wins,
      netPnl,
      bestTrade,
      winRate,
      solvedPuzzles,
      unresolvedMistakes,
      totalMistakesEver,
    };
  }, [puzzleAttempts, trades]);

  // Accuracy percentage per analytical school (uses puzzleLog for exact history, falls back to puzzleAttempts for older saves)
  const schoolStats = useMemo(() => {
    return SCHOOL_ORDER.map((school) => {
      const entries = puzzleLog.filter((e) => e.school === school);
      let total = entries.length;
      let correct = entries.filter((e) => e.isCorrect).length;

      if (total === 0) {
        for (const puzzle of TRADING_PUZZLES) {
          if (puzzle.school !== school) continue;
          const attempt = puzzleAttempts[puzzle.id];
          if (attempt) {
            total += 1;
            if (attempt.isCorrect) correct += 1;
          }
        }
      }

      const accuracy = total > 0 ? (correct / total) * 100 : 0;
      const totalPuzzlesInSchool = TRADING_PUZZLES.filter((p) => p.school === school).length;
      const masteredInSchool = TRADING_PUZZLES.filter(
        (p) => p.school === school && puzzleAttempts[p.id]?.isCorrect === true
      ).length;

      return {
        school,
        meta: PUZZLE_SCHOOL_META[school],
        total,
        correct,
        accuracy,
        totalPuzzlesInSchool,
        masteredInSchool,
      };
    });
  }, [puzzleAttempts, puzzleLog]);

  // Build unified display log (with fallback to puzzleAttempts if log is empty)
  const displayLog = useMemo(() => {
    const source: PuzzleLogEntry[] =
      puzzleLog.length > 0
        ? [...puzzleLog]
        : Object.values(puzzleAttempts)
            .map((a): PuzzleLogEntry | null => {
              const p = puzzlesById.get(a.puzzleId);
              if (!p) return null;
              return {
                id: `attempt-${a.puzzleId}`,
                puzzleId: a.puzzleId,
                school: p.school,
                chosenAction: a.chosenAction,
                correctAction: p.correctAction,
                isCorrect: a.isCorrect,
                xpEarned: a.xpEarned,
                timestamp: a.completedAt,
              };
            })
            .filter((x): x is PuzzleLogEntry => x !== null)
            .sort((a, b) => b.timestamp - a.timestamp);

    if (logFilter === 'wrong') return source.filter((e) => !e.isCorrect);
    if (logFilter === 'correct') return source.filter((e) => e.isCorrect);
    return source;
  }, [logFilter, puzzleAttempts, puzzleLog, puzzlesById]);

  const filteredTrades = useMemo(() => {
    switch (tradeFilter) {
      case 'win':
        return trades.filter((t) => t.pnl >= 0);
      case 'loss':
        return trades.filter((t) => t.pnl < 0);
      case 'long':
        return trades.filter((t) => t.side === 'long');
      case 'short':
        return trades.filter((t) => t.side === 'short');
      default:
        return trades;
    }
  }, [tradeFilter, trades]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-3.5 py-4 sm:px-5">
      {/* Header + Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-100">
            سجل الأخطاء والتطور والأداء
          </h2>
          <p className="text-xs text-slate-400">
            محفوظ محلياً في LocalStorage ويمكن مراجعته وتصديره في أي وقت دون إنترنت
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="btn-review-mistakes"
            onClick={onStartMistakeReview}
            disabled={stats.totalMistakesEver === 0 && stats.unresolvedMistakes === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <AlertTriangle className="h-4 w-4" />
            مراجعة الأخطاء فقط
            {(stats.unresolvedMistakes > 0 || stats.totalMistakesEver > 0) && (
              <span className="num rounded-full bg-slate-950/20 px-1.5 py-0.5 text-[10px]">
                {stats.unresolvedMistakes > 0
                  ? stats.unresolvedMistakes
                  : stats.totalMistakesEver}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0F1623] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Download className="h-4 w-4" />
            تصدير (JSON)
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
          <p className="text-xs text-slate-400">صافي الربح / الخسارة</p>
          <p
            className={`num mt-1.5 text-xl font-bold ${
              stats.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatUsd(stats.netPnl, true)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
          <p className="text-xs text-slate-400">نسبة نجاح الصفقات</p>
          <p className="num mt-1.5 text-xl font-bold text-slate-100">
            {stats.winRate.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {stats.wins} من {stats.total} صفقة
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
          <p className="text-xs text-slate-400">الألغاز المتقنة</p>
          <p className="num mt-1.5 text-xl font-bold text-emerald-400">
            {stats.solvedPuzzles} / {TRADING_PUZZLES.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            أخطاء للمراجعة: {stats.unresolvedMistakes}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{levelInfo.titleAr}</span>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <p className="num mt-1.5 text-xl font-bold text-amber-300">
            {levelInfo.currentXp} XP
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">المستوى {levelInfo.level}</p>
        </div>
      </div>

      {/* Per-School Accuracy Dashboard */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
        <div className="mb-3 flex items-center gap-2">
          <Target className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-slate-100">
            دقة تحليلك في كل مدرسة تحليلية
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {schoolStats.map((item) => (
            <div
              key={item.school}
              className="rounded-xl border border-slate-800/90 bg-[#090D16] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${item.meta.accentClass}`}>
                  {item.meta.shortAr}
                </span>
                <span className="num text-base font-bold text-slate-100">
                  {item.total > 0 ? `${item.accuracy.toFixed(0)}%` : '—'}
                </span>
              </div>

              <p className="mt-2 text-xs font-medium text-slate-300">
                {item.meta.labelAr}
              </p>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${item.meta.barClass}`}
                  style={{ width: `${item.total > 0 ? item.accuracy : 0}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  الدقة: <span className="num text-slate-200">{item.correct}/{item.total}</span>
                </span>
                <span>
                  الإتقان:{' '}
                  <span className="num text-slate-200">
                    {item.masteredInSchool}/{item.totalPuzzlesInSchool}
                  </span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Puzzle Answers & Mistakes Log */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-100">
            سجل إجابات الألغاز والأخطاء ({displayLog.length})
          </h3>
          <div className="flex items-center gap-1 rounded-xl bg-[#090D16] p-1">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'wrong', label: 'إجابات خاطئة' },
                { id: 'correct', label: 'إجابات صحيحة' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLogFilter(item.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  logFilter === item.id
                    ? item.id === 'wrong'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-slate-800 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {displayLog.length === 0 ? (
          <p className="rounded-xl bg-[#090D16] py-10 text-center text-xs text-slate-400">
            {logFilter === 'wrong'
              ? 'رائع! لا توجد إجابات خاطئة مسجلة ضمن هذا الفلتر.'
              : 'لم تحل أي لغز بعد — ابدأ من تبويب الألغاز ليُبنى سجل تطورك تلقائياً.'}
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {displayLog.map((entry) => {
              const puzzle = puzzlesById.get(entry.puzzleId);
              if (!puzzle) return null;
              const sMeta = PUZZLE_SCHOOL_META[entry.school];

              return (
                <article
                  key={entry.id}
                  className={`rounded-xl border p-3.5 ${
                    entry.isCorrect
                      ? 'border-emerald-500/20 bg-[#090D16]'
                      : 'border-rose-500/25 bg-[#120D14]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      {entry.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <div>
                        <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-100">
                          <span>{puzzle.titleAr}</span>
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] ${sMeta.accentClass}`}>
                            {sMeta.shortAr}
                          </span>
                          <span className="num text-[10px] text-slate-400">
                            {puzzle.symbolLabel}
                          </span>
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          إجابتك:{' '}
                          <strong
                            className={
                              entry.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                            }
                          >
                            {actionLabelAr(entry.chosenAction)}
                          </strong>
                          <span className="mx-2 text-slate-600">·</span>
                          الإجابة الصحيحة:{' '}
                          <strong className="text-emerald-300">
                            {actionLabelAr(entry.correctAction)}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <span className="text-[10px] text-slate-500">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>

                  {!entry.isCorrect && (
                    <div className="mt-2.5 rounded-lg border border-amber-500/20 bg-[#090D16] px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                      <strong className="ml-1 font-semibold">درس لتجنب الخطأ:</strong>
                      {puzzle.mistakeLessonAr}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Closed Paper Trades */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-100">
            سجل الصفقات المغلقة ({filteredTrades.length})
          </h3>
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#090D16] p-1">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'win', label: 'رابحة' },
                { id: 'loss', label: 'خاسرة' },
                { id: 'long', label: 'شراء' },
                { id: 'short', label: 'بيع' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTradeFilter(item.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  tradeFilter === item.id
                    ? 'bg-slate-800 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTrades.length === 0 ? (
          <p className="rounded-xl bg-[#090D16] py-8 text-center text-xs text-slate-400">
            لا توجد صفقات مطابقة لهذا الفلتر بعد.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredTrades.map((trade) => {
              const pair = getPairBySymbol(trade.symbol);
              const win = trade.pnl >= 0;
              return (
                <article
                  key={trade.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#090D16] p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        trade.side === 'long'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {trade.side === 'long' ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                        <span className="num">{pair.display}</span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {trade.side === 'long' ? 'شراء' : 'بيع'} {trade.leverage}x
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {closeReasonLabel(trade.reason)}
                        </span>
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        <span className="num">
                          ${formatPrice(trade.entryPrice, trade.symbol)} → $
                          {formatPrice(trade.exitPrice, trade.symbol)}
                        </span>
                        <span className="mx-2 text-slate-600">·</span>
                        <span>{formatDateTime(trade.closedAt)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-left">
                    <p
                      className={`num text-sm font-bold ${
                        win ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatUsd(trade.pnl, true)}
                    </p>
                    <p
                      className={`num text-[11px] ${
                        win ? 'text-emerald-300/80' : 'text-rose-300/80'
                      }`}
                    >
                      {formatPercent(trade.pnlPercent)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
