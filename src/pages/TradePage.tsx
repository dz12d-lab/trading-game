import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CandlestickChart as ChartIcon,
  ExternalLink,
  Layers,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  MARKET_CATEGORIES,
  TIMEFRAMES,
  TRADING_PAIRS,
  formatPercent,
  formatPrice,
  formatUsd,
  getPairBySymbol,
} from '../data/markets';
import {
  calculatePositionPnl,
  type OpenOrderInput,
  type OpenOrderResult,
} from '../hooks/useTradingStore';
import { SIGNAL_SCHOOL_META, runSignalEngine } from '../services/signalEngine';
import type {
  AppSettings,
  AssetCategory,
  EducationalSignal,
  Position,
  PriceFeedSnapshot,
  Timeframe,
  TradeSide,
} from '../types/trading';
import { CandlestickChart, type ChartPriceLine } from '../components/CandlestickChart';
import { TradingViewWidget } from '../components/TradingViewWidget';
import { SignalDetailModal } from '../components/SignalDetailModal';
import { ErrorBoundary } from '../components/ErrorBoundary';

interface TradePageProps {
  selectedSymbol: string;
  selectedTimeframe: Timeframe;
  onSelectSymbol: (symbol: string) => void;
  onSelectTimeframe: (tf: Timeframe) => void;
  snapshot: PriceFeedSnapshot;
  balance: number;
  positions: readonly Position[];
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenPosition: (input: OpenOrderInput) => OpenOrderResult;
  onClosePosition: (positionId: string, exitPrice: number) => void;
  onReconnect: () => void;
}

const MARGIN_PERCENTAGES = [10, 25, 50, 100] as const;
const LEVERAGE_PRESETS = [1, 3, 5, 10, 20] as const;

export function TradePage({
  selectedSymbol,
  selectedTimeframe,
  onSelectSymbol,
  onSelectTimeframe,
  snapshot,
  balance,
  positions,
  settings,
  onUpdateSettings,
  onOpenPosition,
  onClosePosition,
}: TradePageProps) {
  const pair = getPairBySymbol(selectedSymbol);
  const [category, setCategory] = useState<AssetCategory>(pair.category);
  const [pairSearch, setPairSearch] = useState('');
  const [side, setSide] = useState<TradeSide>('long');
  const [marginInput, setMarginInput] = useState<string>('250');
  const [leverage, setLeverage] = useState<number>(settings.defaultLeverage);
  const [stopLossInput, setStopLossInput] = useState<string>('');
  const [takeProfitInput, setTakeProfitInput] = useState<string>('');
  const [orderError, setOrderError] = useState<string | null>(null);
  const [selectedSignal, setSelectedSignal] = useState<EducationalSignal | null>(null);

  const visiblePairs = useMemo(() => {
    const query = pairSearch.trim().toLowerCase();
    return TRADING_PAIRS.filter((item) => {
      if (query.length > 0) {
        return (
          item.display.toLowerCase().includes(query) ||
          item.nameAr.includes(query) ||
          item.baseAsset.toLowerCase().includes(query)
        );
      }
      return item.category === category;
    });
  }, [category, pairSearch]);

  // Run educational signal engine smoothly on the active candle series
  const signalOutput = useMemo(
    () => runSignalEngine(snapshot.candles, settings.signalSchool, selectedSymbol),
    [selectedSymbol, settings.signalSchool, snapshot.candles]
  );

  const symbolPositions = useMemo(
    () => positions.filter((p) => p.symbol === selectedSymbol),
    [positions, selectedSymbol]
  );

  const chartPriceLines = useMemo<ChartPriceLine[]>(() => {
    const lines: ChartPriceLine[] = signalOutput.zoneLines.map((z) => ({ ...z }));
    for (const pos of symbolPositions) {
      lines.push({
        id: `${pos.id}-entry`,
        price: pos.entryPrice,
        color: pos.side === 'long' ? '#10B981' : '#F43F5E',
        title: pos.side === 'long' ? `شراء ${pos.leverage}x` : `بيع ${pos.leverage}x`,
      });
      if (pos.stopLoss !== undefined) {
        lines.push({
          id: `${pos.id}-sl`,
          price: pos.stopLoss,
          color: '#F59E0B',
          title: 'وقف خسارة',
          dashed: true,
        });
      }
      if (pos.takeProfit !== undefined) {
        lines.push({
          id: `${pos.id}-tp`,
          price: pos.takeProfit,
          color: '#38BDF8',
          title: 'جني أرباح',
          dashed: true,
        });
      }
    }
    return lines;
  }, [signalOutput.zoneLines, symbolPositions]);

  const parsedMargin = Number(marginInput);
  const estimatedSize = Number.isFinite(parsedMargin) && parsedMargin > 0 ? parsedMargin * leverage : 0;
  const estLiquidation = useMemo(() => {
    if (snapshot.currentPrice <= 0 || leverage <= 1) return null;
    const move = 0.98 / leverage;
    return side === 'long'
      ? snapshot.currentPrice * (1 - move)
      : snapshot.currentPrice * (1 + move);
  }, [leverage, side, snapshot.currentPrice]);

  const handlePercentClick = (pct: number) => {
    const amount = Math.floor(balance * (pct / 100) * 100) / 100;
    setMarginInput(amount > 0 ? String(amount) : '0');
    setOrderError(null);
  };

  const handleSubmitOrder = () => {
    setOrderError(null);
    const margin = Number(marginInput);
    const sl = stopLossInput.trim() === '' ? undefined : Number(stopLossInput);
    const tp = takeProfitInput.trim() === '' ? undefined : Number(takeProfitInput);

    if (sl !== undefined && (!Number.isFinite(sl) || sl <= 0)) {
      setOrderError('قيمة وقف الخسارة غير صالحة.');
      return;
    }
    if (tp !== undefined && (!Number.isFinite(tp) || tp <= 0)) {
      setOrderError('قيمة جني الأرباح غير صالحة.');
      return;
    }

    const result = onOpenPosition({
      symbol: selectedSymbol,
      side,
      entryPrice: snapshot.currentPrice,
      margin,
      leverage,
      stopLoss: sl,
      takeProfit: tp,
    });

    if (!result.ok) {
      setOrderError(result.errorAr ?? 'تعذر فتح الصفقة.');
      return;
    }
    setStopLossInput('');
    setTakeProfitInput('');
  };

  const isPositive = snapshot.change24hPercent >= 0;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-3.5 py-4 sm:px-5">
      {/* Market Category Tabs + Search */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#090D16] p-1">
            {MARKET_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setPairSearch('');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  category === cat.id && pairSearch.trim() === ''
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {cat.labelAr}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={pairSearch}
              onChange={(e) => setPairSearch(e.target.value)}
              placeholder="ابحث (BTC، الذهب، EUR)..."
              className="w-full rounded-xl border border-slate-800 bg-[#090D16] py-1.5 pr-8 pl-3 text-xs text-slate-100 outline-none transition focus:border-emerald-500/60"
            />
          </div>
        </div>

        {/* Pair selector pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {visiblePairs.map((item) => {
            const active = item.symbol === selectedSymbol;
            return (
              <button
                key={item.symbol}
                type="button"
                onClick={() => {
                  onSelectSymbol(item.symbol);
                  setCategory(item.category);
                }}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-right transition ${
                  active
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-slate-100'
                    : 'border-slate-800/90 bg-[#090D16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="num block text-[11px] font-semibold">{item.display}</span>
                <span className="block text-[10px] opacity-80">{item.nameAr}</span>
              </button>
            );
          })}
          {visiblePairs.length === 0 && (
            <span className="py-2 text-xs text-slate-500">لا توجد نتائج مطابقة للبحث.</span>
          )}
        </div>
      </div>

      {/* Main layout: Chart + Order panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Chart Card */}
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-3 sm:p-4 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="num text-base font-bold text-slate-100 sm:text-lg">
                  {pair.display}
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                  {pair.nameAr}
                </span>
                <span className="rounded-md border border-slate-700/70 bg-[#090D16] px-2 py-0.5 text-[10px] text-slate-400">
                  {pair.category === 'crypto'
                    ? 'Binance WS'
                    : pair.category === 'gold'
                      ? 'معادن ثمينة'
                      : 'فوركس'}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span className="num text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
                  ${formatPrice(snapshot.currentPrice, selectedSymbol)}
                </span>
                <span
                  className={`num inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                    isPositive
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {isPositive ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {formatPercent(snapshot.change24hPercent)}
                </span>
              </div>
            </div>

            {/* Quick toggle: Native Chart vs TradingView Live Widget */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#090D16] p-1">
              <button
                type="button"
                id="btn-chart-native"
                onClick={() => onUpdateSettings({ chartViewMode: 'native' })}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  settings.chartViewMode === 'native'
                    ? 'bg-slate-800 text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ChartIcon className="h-3.5 w-3.5" />
                الشارت الذكي
              </button>
              <button
                type="button"
                id="btn-chart-tv"
                onClick={() => onUpdateSettings({ chartViewMode: 'tradingview' })}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  settings.chartViewMode === 'tradingview'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                TradingView مباشر
              </button>
            </div>
          </div>

          {/* Timeframe & Indicator controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-[#090D16] p-1">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.value}
                  type="button"
                  onClick={() => onSelectTimeframe(tf.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    selectedTimeframe === tf.value
                      ? 'bg-slate-800 text-emerald-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tf.labelAr}
                </button>
              ))}
            </div>

            {settings.chartViewMode === 'native' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showEma: !settings.showEma })}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    settings.showEma
                      ? 'border-sky-500/35 bg-sky-500/12 text-sky-300'
                      : 'border-slate-800 bg-[#090D16] text-slate-400'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  EMA 20
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showVolume: !settings.showVolume })}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    settings.showVolume
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-800 bg-[#090D16] text-slate-400'
                  }`}
                >
                  <BarChart3 className="h-3 w-3" />
                  الحجم
                </button>
              </div>
            )}
          </div>

          {/* Analytical School Selector (Educational Signal Engine) */}
          {settings.chartViewMode === 'native' && (
            <div className="flex flex-col gap-2 rounded-xl border border-slate-800/80 bg-[#090D16] p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  محرك الإشارات التعليمية:
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {SIGNAL_SCHOOL_META.map((school) => {
                    const active = settings.signalSchool === school.id;
                    return (
                      <button
                        key={school.id}
                        type="button"
                        onClick={() => onUpdateSettings({ signalSchool: school.id })}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                            : 'border-slate-800 bg-[#0F1623] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {school.shortAr}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic indicator snapshot strip */}
              {settings.signalSchool === 'classic' && signalOutput.activeRsi !== null && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span>
                    RSI(14):{' '}
                    <strong
                      className={`num ${
                        signalOutput.activeRsi > 70
                          ? 'text-rose-400'
                          : signalOutput.activeRsi < 30
                            ? 'text-emerald-400'
                            : 'text-slate-200'
                      }`}
                    >
                      {signalOutput.activeRsi.toFixed(1)}
                    </strong>
                  </span>
                  {signalOutput.activeMacd && (
                    <span>
                      MACD:{' '}
                      <strong
                        className={`num ${
                          signalOutput.activeMacd.histogram >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {signalOutput.activeMacd.histogram.toFixed(pair.precision > 3 ? 4 : 2)}
                      </strong>
                    </span>
                  )}
                </div>
              )}

              {settings.signalSchool === 'smc' && signalOutput.fibLevels && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span>مستويات OTE:</span>
                  <span className="num text-sky-300">
                    0.618: {formatPrice(signalOutput.fibLevels.level618, selectedSymbol)}
                  </span>
                  <span className="num text-amber-300">
                    0.705: {formatPrice(signalOutput.fibLevels.level705, selectedSymbol)}
                  </span>
                  <span className="num text-slate-300">
                    0.786: {formatPrice(signalOutput.fibLevels.level786, selectedSymbol)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Chart Body */}
          <ErrorBoundary scope="section" fallbackTitleAr="تعذر رسم الشارت مؤقتاً">
            {settings.chartViewMode === 'tradingview' ? (
              <TradingViewWidget
                symbol={selectedSymbol}
                timeframe={selectedTimeframe}
                height={380}
              />
            ) : (
              <CandlestickChart
                candles={snapshot.candles}
                precision={pair.precision}
                showVolume={settings.showVolume}
                showEma={settings.showEma}
                height={350}
                priceLines={chartPriceLines}
                signals={signalOutput.signals}
                onSelectSignal={setSelectedSignal}
                fitKey={`${selectedSymbol}-${selectedTimeframe}`}
              />
            )}
          </ErrorBoundary>

          {/* Clickable Educational Signals Strip */}
          {settings.chartViewMode === 'native' &&
            settings.signalSchool !== 'none' &&
            signalOutput.signals.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="text-[11px] text-slate-400">
                  اضغط على أي علامة على الشارت أو من القائمة أدناه لمعرفة سبب ظهور الإشارة:
                </p>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {[...signalOutput.signals].reverse().map((sig) => {
                    const isLong = sig.side === 'long';
                    return (
                      <button
                        key={sig.id}
                        type="button"
                        onClick={() => setSelectedSignal(sig)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition hover:brightness-110 active:scale-[0.98] ${
                          isLong
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {isLong ? (
                          <TrendingUp className="h-3.5 w-3.5" />
                        ) : (
                          <TrendingDown className="h-3.5 w-3.5" />
                        )}
                        <span>{sig.titleAr}</span>
                        <span className="num text-[10px] opacity-80">
                          {formatPrice(sig.price, selectedSymbol)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>المصدر: {snapshot.sourceLabelAr}</span>
            {snapshot.errorMessageAr && (
              <span className="text-amber-300">{snapshot.errorMessageAr}</span>
            )}
          </div>
        </section>

        {/* Order Execution Panel */}
        <section className="flex flex-col gap-3.5 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4 xl:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100">تنفيذ صفقة ورقية</h2>
            <span className="text-[11px] text-slate-400">
              المتاح: <span className="num font-semibold text-slate-200">{formatUsd(balance)}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#090D16] p-1">
            <button
              type="button"
              id="btn-side-long"
              onClick={() => {
                setSide('long');
                setOrderError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition ${
                side === 'long'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              شراء (صعود)
            </button>
            <button
              type="button"
              id="btn-side-short"
              onClick={() => {
                setSide('short');
                setOrderError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition ${
                side === 'short'
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingDown className="h-4 w-4" />
              بيع (هبوط)
            </button>
          </div>

          <div>
            <label htmlFor="order-margin-input" className="mb-1.5 block text-xs text-slate-400">
              المبلغ المخصص (الهامش USD)
            </label>
            <div className="relative">
              <input
                id="order-margin-input"
                type="number"
                inputMode="decimal"
                min={10}
                step="any"
                value={marginInput}
                onChange={(e) => {
                  setMarginInput(e.target.value);
                  setOrderError(null);
                }}
                placeholder="250"
                className="num w-full rounded-xl border border-slate-700/80 bg-[#090D16] py-2.5 pr-3 pl-9 text-sm font-semibold text-slate-100 outline-none transition focus:border-emerald-500"
              />
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs text-slate-500">
                $
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {MARGIN_PERCENTAGES.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handlePercentClick(pct)}
                  className="num rounded-lg border border-slate-800 bg-[#090D16] py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">الرافعة المالية</span>
              <span className="num font-bold text-amber-300">{leverage}x</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {LEVERAGE_PRESETS.map((lev) => (
                <button
                  key={lev}
                  type="button"
                  onClick={() => {
                    setLeverage(lev);
                    onUpdateSettings({ defaultLeverage: lev });
                  }}
                  className={`num rounded-lg border py-1.5 text-xs font-semibold transition ${
                    leverage === lev
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      : 'border-slate-800 bg-[#090D16] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lev}x
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="order-sl-input" className="mb-1 block text-[11px] text-slate-400">
                وقف الخسارة (اختياري)
              </label>
              <input
                id="order-sl-input"
                type="number"
                inputMode="decimal"
                step="any"
                value={stopLossInput}
                onChange={(e) => {
                  setStopLossInput(e.target.value);
                  setOrderError(null);
                }}
                placeholder="SL"
                className="num w-full rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label htmlFor="order-tp-input" className="mb-1 block text-[11px] text-slate-400">
                جني الأرباح (اختياري)
              </label>
              <input
                id="order-tp-input"
                type="number"
                inputMode="decimal"
                step="any"
                value={takeProfitInput}
                onChange={(e) => {
                  setTakeProfitInput(e.target.value);
                  setOrderError(null);
                }}
                placeholder="TP"
                className="num w-full rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl bg-[#090D16] p-3 text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span>حجم الصفقة الفعلي</span>
              <span className="num font-semibold text-slate-100">{formatUsd(estimatedSize)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>سعر الدخول التقديري</span>
              <span className="num text-slate-200">
                ${formatPrice(snapshot.currentPrice, selectedSymbol)}
              </span>
            </div>
            {estLiquidation !== null && (
              <div className="flex items-center justify-between text-slate-400">
                <span>سعر التصفية التقريبي</span>
                <span className="num text-rose-400">
                  ${formatPrice(estLiquidation, selectedSymbol)}
                </span>
              </div>
            )}
          </div>

          {orderError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{orderError}</span>
            </div>
          )}

          <button
            type="button"
            id="btn-submit-order"
            onClick={handleSubmitOrder}
            className={`w-full rounded-xl py-3 text-sm font-bold transition active:scale-[0.98] ${
              side === 'long'
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-rose-500 text-white hover:bg-rose-400'
            }`}
          >
            {side === 'long' ? `فتح شراء ${pair.baseAsset}` : `فتح بيع ${pair.baseAsset}`}
          </button>
        </section>
      </div>

      {/* Open Positions */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0F1623] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100">
            الصفقات المفتوحة ({positions.length})
          </h2>
          {positions.some((p) => p.symbol !== selectedSymbol) && (
            <span className="text-[11px] text-slate-400">
              يُحدّث الربح اللحظي للزوج النشط على الشارت
            </span>
          )}
        </div>

        {positions.length === 0 ? (
          <p className="rounded-xl bg-[#090D16] py-8 text-center text-xs text-slate-400">
            لا توجد صفقات مفتوحة حالياً. اختر الاتجاه والهامش ثم نفّذ أول صفقة ورقية.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {positions.map((pos) => {
              const isCurrent = pos.symbol === selectedSymbol;
              const markPrice = isCurrent ? snapshot.currentPrice : pos.entryPrice;
              const { pnl, pnlPercent } = calculatePositionPnl(pos, markPrice);
              const posPair = getPairBySymbol(pos.symbol);

              return (
                <article
                  key={pos.id}
                  className="flex flex-col gap-2.5 rounded-xl border border-slate-800/90 bg-[#090D16] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          pos.side === 'long'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {pos.side === 'long' ? 'شراء' : 'بيع'} {pos.leverage}x
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSymbol(pos.symbol);
                          setCategory(posPair.category);
                        }}
                        className="num text-xs font-semibold text-slate-100 hover:text-emerald-400"
                      >
                        {posPair.display}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onClosePosition(pos.id, markPrice)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/20 hover:text-rose-200"
                    >
                      <X className="h-3 w-3" />
                      إغلاق
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="block text-slate-500">الدخول</span>
                      <span className="num text-slate-200">
                        ${formatPrice(pos.entryPrice, pos.symbol)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">الهامش</span>
                      <span className="num text-slate-200">{formatUsd(pos.margin)}</span>
                    </div>
                    <div className="text-left">
                      <span className="block text-slate-500">
                        {isCurrent ? 'الربح / الخسارة' : 'بدّل للزوج للتحديث'}
                      </span>
                      <span
                        className={`num font-semibold ${
                          pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatUsd(pnl, true)} ({formatPercent(pnlPercent)})
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Educational Signal Explanation Popup */}
      <SignalDetailModal
        signal={selectedSignal}
        symbol={selectedSymbol}
        onClose={() => setSelectedSignal(null)}
      />
    </div>
  );
}
