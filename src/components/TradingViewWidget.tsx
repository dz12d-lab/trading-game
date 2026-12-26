import { useEffect, useRef } from 'react';
import { WifiOff } from 'lucide-react';
import { getPairBySymbol, getTimeframeMeta } from '../data/markets';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Timeframe } from '../types/trading';

interface TradingViewWidgetProps {
  symbol: string;
  timeframe: Timeframe;
  height?: number;
}

export function TradingViewWidget({
  symbol,
  timeframe,
  height = 380,
}: TradingViewWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isOnline = useOnlineStatus();
  const pair = getPairBySymbol(symbol);
  const tfMeta = getTimeframeMeta(timeframe);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isOnline) return;

    container.innerHTML = '';

    const widgetHost = document.createElement('div');
    widgetHost.className = 'tradingview-widget-container__widget';
    widgetHost.style.height = '100%';
    widgetHost.style.width = '100%';
    container.appendChild(widgetHost);

    const script = document.createElement('script');
    script.src =
      'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: pair.tvSymbol,
      interval: tfMeta.tvInterval,
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'ar_AE',
      backgroundColor: '#0B111E',
      gridColor: 'rgba(148, 163, 184, 0.08)',
      allow_symbol_change: false,
      save_image: false,
      hide_top_toolbar: false,
      hide_side_toolbar: true,
      calendar: false,
      support_host: 'https://www.tradingview.com',
    });

    container.appendChild(script);

    return () => {
      container.innerHTML = '';
    };
  }, [isOnline, pair.tvSymbol, tfMeta.tvInterval]);

  if (!isOnline) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-amber-500/25 bg-[#0B111E] px-6 text-center"
        style={{ height }}
      >
        <WifiOff className="h-8 w-8 text-amber-400" />
        <p className="text-sm font-semibold text-slate-100">
          شارت TradingView المباشر يحتاج اتصالاً بالإنترنت
        </p>
        <p className="max-w-sm text-xs leading-relaxed text-slate-400">
          بدّل إلى «الشارت التفاعلي» لمواصلة التداول ودراسة إشارات المدارس التحليلية عبر المحاكاة المحلية.
        </p>
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      className="tradingview-widget-container relative w-full overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B111E]"
      style={{ height }}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
