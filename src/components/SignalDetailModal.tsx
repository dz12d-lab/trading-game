import {
  CheckCircle2,
  Globe,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatPrice } from '../data/markets';
import type { EducationalSignal } from '../types/trading';

interface SignalDetailModalProps {
  signal: EducationalSignal | null;
  symbol: string;
  onClose: () => void;
}

const SCHOOL_LABEL: Record<EducationalSignal['school'], string> = {
  classic: 'التحليل الكلاسيكي',
  smc: 'مدارس SMC & ICT',
  supply_demand: 'العرض والطلب وموجات إليوت',
};

const CONFIDENCE_META: Record<
  EducationalSignal['confidence'],
  { labelAr: string; className: string }
> = {
  high: {
    labelAr: 'توافق فني قوي',
    className: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
  },
  medium: {
    labelAr: 'توافق فني متوسط',
    className: 'border-amber-500/30 bg-amber-500/12 text-amber-300',
  },
  educational: {
    labelAr: 'مثال تعليمي',
    className: 'border-sky-500/30 bg-sky-500/12 text-sky-300',
  },
};

export function SignalDetailModal({
  signal,
  symbol,
  onClose,
}: SignalDetailModalProps) {
  if (!signal) return null;

  const isLong = signal.side === 'long';
  const confidence = CONFIDENCE_META[signal.confidence];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signal-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-700/70 bg-[#0F1623] p-5 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isLong
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {isLong ? (
                <TrendingUp className="h-5 w-5" />
              ) : (
                <TrendingDown className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    isLong
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  إشارة {isLong ? 'شراء' : 'بيع'} تعليمية
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                  {SCHOOL_LABEL[signal.school]}
                </span>
              </div>
              <h3
                id="signal-modal-title"
                className="mt-1.5 text-base font-bold text-slate-100"
              >
                {signal.titleAr}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البطاقة التعليمية"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Confidence & reference price */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#090D16] px-3.5 py-2.5 text-xs">
          <span className="text-slate-400">
            سعر رصد الإشارة:{' '}
            <strong className="num text-slate-100">
              ${formatPrice(signal.price, symbol)}
            </strong>
          </span>
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${confidence.className}`}>
            {confidence.labelAr}
          </span>
        </div>

        {/* Why did this signal appear? */}
        <div className="mt-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-100">
            <Sparkles className="h-4 w-4 text-amber-400" />
            لماذا ظهرت هذه الإشارة؟
          </p>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            {signal.summaryAr}
          </p>
        </div>

        {/* Technical Conditions Met */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-[#090D16] p-3.5">
          <p className="mb-2 text-xs font-bold text-slate-100">
            الشروط الفنية التي تحققت:
          </p>
          <ul className="space-y-2">
            {signal.technicalConditionsAr.map((cond, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{cond}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Fundamental Context */}
        <div className="mt-3 rounded-xl border border-sky-500/20 bg-sky-500/8 p-3.5">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-sky-300">
            <Globe className="h-3.5 w-3.5" />
            السياق الأساسي والأخبار المؤثرة:
          </p>
          <p className="text-xs leading-relaxed text-slate-300">
            {signal.fundamentalContextAr}
          </p>
        </div>

        {/* Educational Invalidation / Target Levels */}
        {(signal.suggestedInvalidation !== undefined ||
          signal.suggestedTarget !== undefined) && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            {signal.suggestedInvalidation !== undefined && (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/8 px-3 py-2.5">
                <span className="flex items-center gap-1 text-[11px] text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  منطقة إبطال الفكرة
                </span>
                <span className="num mt-1 block font-bold text-slate-100">
                  ${formatPrice(signal.suggestedInvalidation, symbol)}
                </span>
              </div>
            )}
            {signal.suggestedTarget !== undefined && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2.5">
                <span className="flex items-center gap-1 text-[11px] text-emerald-300">
                  <Target className="h-3.5 w-3.5" />
                  هدف تعليمي تقديري
                </span>
                <span className="num mt-1 block font-bold text-slate-100">
                  ${formatPrice(signal.suggestedTarget, symbol)}
                </span>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-500">
          هذه الإشارة تعليمية لتدريب عينك على قراءة المدارس التحليلية وليست نصيحة استثمارية مالية.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl bg-slate-800 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-700"
        >
          فهمت — العودة للشارت
        </button>
      </div>
    </div>
  );
}
