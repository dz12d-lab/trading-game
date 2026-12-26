import { Download, WifiOff, X } from 'lucide-react';
import { useState } from 'react';

interface PwaInstallBannerProps {
  canInstall: boolean;
  isOffline: boolean;
  onInstall: () => void;
}

export function PwaInstallBanner({
  canInstall,
  isOffline,
  onInstall,
}: PwaInstallBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (isOffline) {
    return (
      <div className="mx-auto mt-3 max-w-7xl px-3.5 sm:px-5">
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
          <p className="leading-relaxed">
            أنت تعمل حالياً دون اتصال بالإنترنت. جميع الألغاز والسجل متاحة بالكامل، والتداول يعمل بوضع المحاكاة المحلية مع إعادة الاتصال تلقائياً فور عودة الشبكة.
          </p>
        </div>
      </div>
    );
  }

  if (!canInstall || dismissed) return null;

  return (
    <div className="mx-auto mt-3 max-w-7xl px-3.5 sm:px-5">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-emerald-300">ثبّت تطبيق لعبة التداول</p>
          <p className="truncate text-[11px] text-slate-300">
            وصول فوري من الشاشة الرئيسية وتصفح الألغاز والسجل حتى مع ضعف الإنترنت.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onInstall}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            تثبيت
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="إغلاق الإشعار"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
