import { useEffect, useRef } from 'react';
import {
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type CandlestickData,
  type HistogramData,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type LineData,
  type MouseEventParams,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { CandlePoint, EducationalSignal } from '../types/trading';

export interface ChartPriceLine {
  id: string;
  price: number;
  color: string;
  title: string;
  dashed?: boolean;
}

interface CandlestickChartProps {
  candles: readonly CandlePoint[];
  precision?: number;
  showVolume?: boolean;
  showEma?: boolean;
  height?: number;
  priceLines?: readonly ChartPriceLine[];
  signals?: readonly EducationalSignal[];
  onSelectSignal?: (signal: EducationalSignal) => void;
  fitKey?: string;
}

function computeEma(candles: readonly CandlePoint[], period = 20): LineData[] {
  if (candles.length < 2) return [];
  const k = 2 / (period + 1);
  const result: LineData[] = [];
  let ema = candles[0]!.close;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i]!;
    ema = i === 0 ? c.close : c.close * k + ema * (1 - k);
    result.push({
      time: c.time as UTCTimestamp,
      value: ema,
    });
  }
  return result;
}

export function CandlestickChart({
  candles,
  precision = 2,
  showVolume = true,
  showEma = true,
  height = 360,
  priceLines = [],
  signals = [],
  onSelectSignal,
  fitKey = '',
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const emaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const activeLinesRef = useRef<IPriceLine[]>([]);
  const lastFitKeyRef = useRef<string>('');
  const signalsRef = useRef<readonly EducationalSignal[]>(signals);
  const onSelectSignalRef = useRef<((signal: EducationalSignal) => void) | undefined>(
    onSelectSignal
  );

  signalsRef.current = signals;
  onSelectSignalRef.current = onSelectSignal;

  // Create chart once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: Math.max(container.clientWidth, 240),
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#0B111E' },
        textColor: '#94A3B8',
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.06)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.06)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: 'rgba(56, 189, 248, 0.45)',
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: '#1E293B',
        },
        horzLine: {
          color: 'rgba(56, 189, 248, 0.45)',
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: '#1E293B',
        },
      },
      rightPriceScale: {
        borderColor: 'rgba(148, 163, 184, 0.14)',
        scaleMargins: {
          top: 0.12,
          bottom: showVolume ? 0.25 : 0.12,
        },
      },
      timeScale: {
        borderColor: 'rgba(148, 163, 184, 0.14)',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 6,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10B981',
      downColor: '#F43F5E',
      borderUpColor: '#10B981',
      borderDownColor: '#F43F5E',
      wickUpColor: '#34D399',
      wickDownColor: '#FB7185',
      priceFormat: {
        type: 'price',
        precision,
        minMove: 1 / 10 ** precision,
      },
    });

    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
      visible: showVolume,
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });

    const emaSeries = chart.addLineSeries({
      color: '#38BDF8',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
      visible: showEma,
    });

    const handleClick = (param: MouseEventParams<Time>) => {
      const cb = onSelectSignalRef.current;
      if (!cb || typeof param.time !== 'number') return;
      const clickedTime = param.time;
      const matched = signalsRef.current.find((s) => s.time === clickedTime);
      if (matched) {
        cb(matched);
      }
    };
    chart.subscribeClick(handleClick);

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;
    emaSeriesRef.current = emaSeries;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.floor(entry.contentRect.width);
      if (nextWidth > 0) {
        chart.applyOptions({ width: nextWidth });
      }
    });
    resizeObserver.observe(container);

    return () => {
      chart.unsubscribeClick(handleClick);
      resizeObserver.disconnect();
      activeLinesRef.current = [];
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      emaSeriesRef.current = null;
    };
    // Recreate chart only when structural height changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  // Update visual options dynamically
  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    const volumeSeries = volumeSeriesRef.current;
    const emaSeries = emaSeriesRef.current;
    if (!chart || !candleSeries || !volumeSeries || !emaSeries) return;

    try {
      candleSeries.applyOptions({
        priceFormat: {
          type: 'price',
          precision,
          minMove: 1 / 10 ** precision,
        },
      });
      volumeSeries.applyOptions({ visible: showVolume });
      emaSeries.applyOptions({ visible: showEma });
      chart.priceScale('right').applyOptions({
        scaleMargins: {
          top: 0.12,
          bottom: showVolume ? 0.25 : 0.12,
        },
      });
    } catch {
      // Safe guard
    }
  }, [precision, showVolume, showEma]);

  // Update series data
  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    const volumeSeries = volumeSeriesRef.current;
    const emaSeries = emaSeriesRef.current;
    if (!chart || !candleSeries || !volumeSeries || !emaSeries || candles.length === 0) {
      return;
    }

    try {
      const candleData: CandlestickData[] = candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }));

      const volumeData: HistogramData[] = candles.map((c) => ({
        time: c.time as UTCTimestamp,
        value: c.volume,
        color:
          c.close >= c.open
            ? 'rgba(16, 185, 129, 0.28)'
            : 'rgba(244, 63, 94, 0.28)',
      }));

      candleSeries.setData(candleData);
      volumeSeries.setData(volumeData);
      emaSeries.setData(computeEma(candles, 20));

      if (lastFitKeyRef.current !== fitKey) {
        chart.timeScale().fitContent();
        lastFitKeyRef.current = fitKey;
      }
    } catch (err) {
      console.warn('[CandlestickChart] Data update skipped:', err);
    }
  }, [candles, fitKey]);

  // Render educational Buy/Sell signal markers on the chart
  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    try {
      const sorted = [...signals].sort((a, b) => a.time - b.time);
      const markers: SeriesMarker<Time>[] = sorted.map((sig) => ({
        time: sig.time as UTCTimestamp,
        position: sig.side === 'long' ? 'belowBar' : 'aboveBar',
        color: sig.side === 'long' ? '#10B981' : '#F43F5E',
        shape: sig.side === 'long' ? 'arrowUp' : 'arrowDown',
        text: sig.side === 'long' ? 'شراء' : 'بيع',
        size: 1,
      }));
      candleSeries.setMarkers(markers);
    } catch {
      // Safe fallback
    }
  }, [signals]);

  // Render entry / SL / TP / zone / Fibonacci price lines
  useEffect(() => {
    const candleSeries = candleSeriesRef.current;
    if (!candleSeries) return;

    for (const line of activeLinesRef.current) {
      try {
        candleSeries.removePriceLine(line);
      } catch {
        // Ignore stale line
      }
    }
    activeLinesRef.current = [];

    for (const cfg of priceLines) {
      if (!Number.isFinite(cfg.price) || cfg.price <= 0) continue;
      try {
        const created = candleSeries.createPriceLine({
          price: cfg.price,
          color: cfg.color,
          lineWidth: 1,
          lineStyle: cfg.dashed ? LineStyle.Dashed : LineStyle.Solid,
          axisLabelVisible: true,
          title: cfg.title,
        });
        activeLinesRef.current.push(created);
      } catch {
        // Ignore line creation error safely
      }
    }
  }, [priceLines]);

  return (
    <div
      dir="ltr"
      className="relative w-full overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B111E]"
      style={{ height }}
    >
      <div ref={containerRef} className="h-full w-full" />
      {candles.length === 0 && (
        <div
          dir="rtl"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0B111E]/90 text-sm text-slate-400"
        >
          جارٍ تجهيز الرسم البياني...
        </div>
      )}
    </div>
  );
}
