import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Info,
  Minus,
  WifiOff,
} from 'lucide-react';
import { ECONOMIC_NEWS_EVENTS } from '../data/news';
import type {
  AssetCategory,
  EconomicNewsEvent,
  NewsImpactLevel,
  NewsSentiment,
  NewsStatus,
} from '../types/trading';

function sentimentBadge(sentiment: NewsSentiment): {
  labelAr: string;
  className: string;
  Icon: typeof ArrowUpRight;
} {
  if (sentiment === 'bullish') {
    return {
      labelAr: 'إيجابي',
      className: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
      Icon: ArrowUpRight,
    };
  }
  if (sentiment === 'bearish') {
    return {
      labelAr: 'سلبي',
      className: 'border-rose-500/30 bg-rose-500/12 text-rose-300',
      Icon: ArrowDownRight,
    };
  }
  return {
    labelAr: 'محايد',
    className: 'border-slate-700 bg-slate-800/70 text-slate-300',
    Icon: Minus,
  };
}

function impactLevelMeta(level: NewsImpactLevel): {
  labelAr: string;
  dots: number;
  className: string;
} {
  if (level === 'high') {
    return {
      labelAr: 'تأثير قوي',
      dots: 3,
      className: 'text-rose-400',
    };
  }
  if (level === 'medium') {
    return {
      labelAr: 'تأثير متوسط',
      dots: 2,
      className: 'text-amber-400',
    };
  }
  return {
    labelAr: 'تأثير محدود',
    dots: 1,
    className: 'text-slate-400',
  };
}

function NewsCard({ event }: { event: EconomicNewsEvent }) {
  const [expanded, setExpanded] = useState(event.impactLevel === 'high' && event.status === 'released');
  const impact = impactLevelMeta(event.impactLevel);

  return (
    <article className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 transition hover:border-slate-700/80">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="num rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
              {event.currency}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                event.status === 'upcoming'
                  ? 'border-sky-500/30 bg-sky-500/12 text-sky-300'
                  : 'border-slate-700 bg-[#090D16] text-slate-300'
              }`}
            >
              {event.status === 'upcoming' ? 'خبر قادم' : 'صدر بالفعل'}
            </span>
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${impact.className}`}>
              <span className="inline-flex gap-0.5">
                {[1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`h-1.5 w-1.5 rounded-full ${
                      dot <= impact.dots ? 'bg-current' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </span>
              {impact.labelAr}
            </span>
          </div>

          <h3 className="mt-2 text-sm font-bold text-slate-100 sm:text-base">
            {event.titleAr}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
            <CalendarClock className="h-3.5 w-3.5 text-slate-500" />
            <span>{event.dateLabelAr}</span>
          </p>
        </div>

        <span className="rounded-full border border-slate-700/70 bg-[#090D16] px-2.5 py-1 text-[11px] font-medium text-slate-300">
          {event.outcomeTagAr}
        </span>
      </div>

      {/* Previous / Forecast / Actual values */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl bg-[#090D16] p-3 text-center">
        <div>
          <span className="block text-[10px] text-slate-500">السابقة (Previous)</span>
          <span className="num mt-1 block text-xs font-semibold text-slate-300 sm:text-sm">
            {event.previous}
          </span>
        </div>
        <div className="border-x border-slate-800/90 px-1">
          <span className="block text-[10px] text-slate-500">المتوقعة (Forecast)</span>
          <span className="num mt-1 block text-xs font-semibold text-sky-300 sm:text-sm">
            {event.forecast}
          </span>
        </div>
        <div>
          <span className="block text-[10px] text-slate-500">الفعلية (Actual)</span>
          <span
            className={`num mt-1 block text-xs font-bold sm:text-sm ${
              event.actual === null ? 'text-amber-300' : 'text-slate-50'
            }`}
          >
            {event.actual ?? 'قريباً'}
          </span>
        </div>
      </div>

      {/* Visual Asset Impact Pills */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {event.assetImpacts.map((ai) => {
          const badge = sentimentBadge(ai.sentiment);
          const Icon = badge.Icon;
          return (
            <div
              key={`${event.id}-${ai.asset}`}
              title={ai.noteAr}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium ${badge.className}`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="font-semibold">{ai.labelAr}</span>
              <span className="num text-[10px] opacity-80">({ai.asset})</span>
              <span className="text-[10px]">· {badge.labelAr}</span>
            </div>
          );
        })}
      </div>

      {/* Toggle Educational Analysis */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition hover:text-emerald-300"
      >
        <Info className="h-3.5 w-3.5" />
        {expanded ? 'إخفاء التفسير التعليمي' : 'لماذا يؤثر هذا الخبر؟ (تفسير تعليمي)'}
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" />
        )}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-slate-800 bg-[#090D16] p-3.5 text-xs leading-relaxed">
          <p className="text-slate-200">{event.explanationAr}</p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/8 p-2.5 text-[11px] text-emerald-200">
              <strong className="mb-0.5 block font-semibold">إذا جاء أعلى من المتوقع:</strong>
              {event.scenarioIfHigherAr}
            </div>
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/8 p-2.5 text-[11px] text-rose-200">
              <strong className="mb-0.5 block font-semibold">إذا جاء أقل من المتوقع:</strong>
              {event.scenarioIfLowerAr}
            </div>
          </div>

          <div className="space-y-1 pt-1">
            {event.assetImpacts.map((ai) => (
              <p key={`${event.id}-note-${ai.asset}`} className="text-[11px] text-slate-400">
                <strong className="text-slate-200">{ai.labelAr}:</strong> {ai.noteAr}
              </p>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export function NewsPage() {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssetCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | NewsStatus>('all');
  const [impactFilter, setImpactFilter] = useState<'all' | NewsImpactLevel>('all');

  const filteredEvents = useMemo(() => {
    return ECONOMIC_NEWS_EVENTS.filter((ev) => {
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (impactFilter !== 'all' && ev.impactLevel !== impactFilter) return false;
      return true;
    }).sort((a, b) => {
      // Upcoming first, then most recent released
      if (a.status !== b.status) return a.status === 'upcoming' ? -1 : 1;
      return a.status === 'upcoming'
        ? Date.parse(a.timeIso) - Date.parse(b.timeIso)
        : Date.parse(b.timeIso) - Date.parse(a.timeIso);
    });
  }, [categoryFilter, impactFilter, statusFilter]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3.5 py-4 sm:px-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
        <div>
          <h2 className="text-base font-bold text-slate-100">
            المفكرة الاقتصادية والأخبار المؤثرة
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            تأثير قرارات الفائدة، التضخم (CPI)، الوظائف (NFP)، وأخبار الكريبتو على الذهب والفوركس والعملات المشفرة
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
          <WifiOff className="h-3.5 w-3.5" />
          متاح للتصفح دون إنترنت
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#090D16] p-1">
          {(
            [
              { id: 'all', label: 'كل الأسواق' },
              { id: 'gold', label: 'الذهب' },
              { id: 'forex', label: 'الفوركس' },
              { id: 'crypto', label: 'الكريبتو' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategoryFilter(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                categoryFilter === item.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#090D16] p-1">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'upcoming', label: 'قادمة' },
              { id: 'released', label: 'صدرت' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                statusFilter === item.id
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#090D16] p-1">
          {(
            [
              { id: 'all', label: 'كل الأهمية' },
              { id: 'high', label: 'قوية' },
              { id: 'medium', label: 'متوسطة' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setImpactFilter(item.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                impactFilter === item.id
                  ? 'bg-slate-800 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 px-1 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          إيجابي للأصل
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400" />
          سلبي للأصل
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-slate-500" />
          محايد / ترقب
        </span>
      </div>

      {/* Event list */}
      <div className="flex flex-col gap-3">
        {filteredEvents.map((event) => (
          <NewsCard key={event.id} event={event} />
        ))}
        {filteredEvents.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-[#0F1623] py-12 text-center text-xs text-slate-400">
            لا توجد أخبار مطابقة للفلاتر المختارة.
          </div>
        )}
      </div>
    </div>
  );
}
