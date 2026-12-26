import { Activity, RefreshCw, WifiOff, Cpu } from 'lucide-react';
import type { ConnectionStatus } from '../types/trading';

interface ConnectionBadgeProps {
  status: ConnectionStatus;
  reconnectAttempt?: number;
  onReconnect?: () => void;
  compact?: boolean;
}

export function ConnectionBadge({
  status,
  reconnectAttempt = 0,
  onReconnect,
  compact = false,
}: ConnectionBadgeProps) {
  let label = 'مباشر';
  let toneClass = 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25';
  let dotClass = 'bg-emerald-400';
  let Icon = Activity;

  if (status === 'connecting') {
    label = 'جارٍ الاتصال';
    toneClass = 'bg-sky-500/12 text-sky-400 border-sky-500/25';
    dotClass = 'bg-sky-400 animate-pulse';
    Icon = RefreshCw;
  } else if (status === 'reconnecting') {
    label = reconnectAttempt > 0 ? `إعادة اتصال (${reconnectAttempt})` : 'إعادة اتصال';
    toneClass = 'bg-amber-500/12 text-amber-400 border-amber-500/25';
    dotClass = 'bg-amber-400 animate-pulse';
    Icon = RefreshCw;
  } else if (status === 'simulated') {
    label = compact ? 'محاكاة' : 'محاكاة محلية';
    toneClass = 'bg-slate-500/15 text-slate-300 border-slate-500/30';
    dotClass = 'bg-sky-400';
    Icon = Cpu;
  } else if (status === 'offline') {
    label = compact ? 'دون إنترنت' : 'دون إنترنت (محاكاة)';
    toneClass = 'bg-amber-500/12 text-amber-300 border-amber-500/25';
    dotClass = 'bg-amber-400';
    Icon = WifiOff;
  }

  return (
    <button
      type="button"
      onClick={onReconnect}
      title="اضغط لإعادة الاتصال أو تحديث البيانات"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition hover:brightness-110 active:scale-[0.98] ${toneClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {!compact && <Icon className={`h-3 w-3 ${status === 'reconnecting' || status === 'connecting' ? 'animate-spin' : ''}`} />}
      <span>{label}</span>
    </button>
  );
}
