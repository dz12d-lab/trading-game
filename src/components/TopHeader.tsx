import { Wallet } from 'lucide-react';
import { formatUsd } from '../data/markets';
import type { ConnectionStatus } from '../types/trading';
import { ConnectionBadge } from './ConnectionBadge';

interface TopHeaderProps {
  titleAr: string;
  equity: number;
  unrealizedPnl: number;
  status: ConnectionStatus;
  reconnectAttempt: number;
  onReconnect: () => void;
}

export function TopHeader({
  titleAr,
  equity,
  unrealizedPnl,
  status,
  reconnectAttempt,
  onReconnect,
}: TopHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090D16]/92 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-5 lg:h-16">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="./icons/icon-192x192.png"
            alt="لعبة التداول"
            className="h-8 w-8 rounded-lg border border-slate-700/60 object-cover lg:hidden"
          />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-slate-100 sm:text-base">
              {titleAr}
            </h1>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              محفظة ورقية آمنة — بدون مخاطر حقيقية
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ConnectionBadge
            status={status}
            reconnectAttempt={reconnectAttempt}
            onReconnect={onReconnect}
            compact
          />

          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0F1623] px-2.5 py-1.5 sm:px-3">
            <Wallet className="hidden h-4 w-4 text-emerald-400 sm:block" />
            <div className="leading-tight">
              <span className="num block text-xs font-semibold text-slate-100 sm:text-sm">
                {formatUsd(equity)}
              </span>
              {Math.abs(unrealizedPnl) >= 0.01 && (
                <span
                  className={`num block text-[10px] font-medium ${
                    unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatUsd(unrealizedPnl, true)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
