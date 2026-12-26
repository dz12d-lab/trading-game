import { getPairBySymbol, getTimeframeMeta, getTimeframeSeconds } from '../data/markets';
import type {
  CandlePoint,
  ConnectionStatus,
  FeedMode,
  ForexApiProvider,
  PriceFeedSnapshot,
  Timeframe,
} from '../types/trading';

const BINANCE_REST_BASE = 'https://api.binance.com/api/v3/klines';
const BINANCE_WS_BASE = 'wss://stream.binance.com:9443/ws';
const TWELVE_DATA_REST_BASE = 'https://api.twelvedata.com/time_series';
const TWELVE_DATA_WS_BASE = 'wss://ws.twelvedata.com/v1/quotes/price';
const FINNHUB_REST_BASE = 'https://finnhub.io/api/v1/forex/candle';
const FINNHUB_WS_BASE = 'wss://ws.finnhub.io';

const CANDLE_LIMIT = 120;
const STALE_TIMEOUT_MS = 20_000;
const BASE_RECONNECT_MS = 1_500;
const MAX_RECONNECT_MS = 30_000;
const SIMULATOR_TICK_MS = 1_200;

interface BinanceKlineMessage {
  k?: {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
  };
}

interface TwelveDataSeriesResponse {
  status?: string;
  message?: string;
  values?: Array<{
    datetime: string;
    open: string;
    high: string;
    low: string;
    close: string;
    volume?: string;
  }>;
}

interface TwelveDataWsMessage {
  event?: string;
  price?: number | string;
  timestamp?: number;
}

interface FinnhubCandleResponse {
  s?: string;
  t?: number[];
  o?: number[];
  h?: number[];
  l?: number[];
  c?: number[];
  v?: number[];
}

interface FinnhubWsMessage {
  type?: string;
  data?: Array<{
    p: number;
    t: number;
    v?: number;
  }>;
}

export interface PriceFeedConfig {
  symbol: string;
  timeframe: Timeframe;
  mode: FeedMode;
  forexProvider: ForexApiProvider;
  forexApiKey: string;
}

function roundTo(value: number, precision: number): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

/**
 * Generates deterministic-looking realistic historical OHLCV candles
 * so charts always render immediately with zero blank state or freezing.
 */
export function generateSimulatedCandles(
  symbol: string,
  timeframe: Timeframe,
  count = CANDLE_LIMIT
): CandlePoint[] {
  const pair = getPairBySymbol(symbol);
  const stepSec = getTimeframeSeconds(timeframe);
  const nowSec = Math.floor(Date.now() / 1000 / stepSec) * stepSec;
  const candles: CandlePoint[] = [];

  let price = pair.seedPrice * (0.985 + Math.random() * 0.03);

  for (let i = count; i > 0; i--) {
    const time = nowSec - i * stepSec;
    const waveBias = Math.sin(i / 8) * pair.volatility * 0.45;
    const drift = (Math.random() - 0.495) * pair.volatility * 2.2 + waveBias;
    const open = roundTo(price, pair.precision);
    const close = roundTo(Math.max(open * 0.5, open * (1 + drift)), pair.precision);
    const wickUp = Math.random() * pair.volatility * 1.35;
    const wickDown = Math.random() * pair.volatility * 1.35;
    const high = roundTo(Math.max(open, close) * (1 + wickUp), pair.precision);
    const low = roundTo(Math.min(open, close) * Math.max(0.5, 1 - wickDown), pair.precision);
    const volume = Math.round((80 + Math.random() * 420) * (1 + Math.abs(drift) * 90));

    candles.push({ time, open, high, low, close, volume });
    price = close;
  }

  return candles;
}

function parseBinanceKlines(data: unknown, precision: number): CandlePoint[] {
  if (!Array.isArray(data)) return [];
  const candles: CandlePoint[] = [];

  for (const row of data) {
    if (!Array.isArray(row) || row.length < 6) continue;
    const openTimeMs = Number(row[0]);
    const open = Number(row[1]);
    const high = Number(row[2]);
    const low = Number(row[3]);
    const close = Number(row[4]);
    const volume = Number(row[5]);

    if (
      !Number.isFinite(openTimeMs) ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      !Number.isFinite(volume)
    ) {
      continue;
    }

    candles.push({
      time: Math.floor(openTimeMs / 1000),
      open: roundTo(open, precision),
      high: roundTo(high, precision),
      low: roundTo(low, precision),
      close: roundTo(close, precision),
      volume: Math.max(0, Math.round(volume * 100) / 100),
    });
  }

  return candles;
}

function parseTwelveDataCandles(json: TwelveDataSeriesResponse, precision: number): CandlePoint[] {
  if (!Array.isArray(json.values) || json.values.length === 0) return [];
  const candles: CandlePoint[] = [];

  for (const item of json.values) {
    const parsedTime = Math.floor(Date.parse(item.datetime.replace(' ', 'T') + 'Z') / 1000);
    const open = Number(item.open);
    const high = Number(item.high);
    const low = Number(item.low);
    const close = Number(item.close);
    const volume = item.volume ? Number(item.volume) : 100;

    if (
      !Number.isFinite(parsedTime) ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close)
    ) {
      continue;
    }

    candles.push({
      time: parsedTime,
      open: roundTo(open, precision),
      high: roundTo(high, precision),
      low: roundTo(low, precision),
      close: roundTo(close, precision),
      volume: Number.isFinite(volume) ? Math.max(0, Math.round(volume)) : 100,
    });
  }

  // Twelve Data returns newest-first; sort ascending by time
  return candles.sort((a, b) => a.time - b.time);
}

function parseFinnhubCandles(json: FinnhubCandleResponse, precision: number): CandlePoint[] {
  if (
    json.s !== 'ok' ||
    !Array.isArray(json.t) ||
    !Array.isArray(json.o) ||
    !Array.isArray(json.h) ||
    !Array.isArray(json.l) ||
    !Array.isArray(json.c)
  ) {
    return [];
  }

  const candles: CandlePoint[] = [];
  for (let i = 0; i < json.t.length; i++) {
    const time = json.t[i];
    const open = json.o[i];
    const high = json.h[i];
    const low = json.l[i];
    const close = json.c[i];
    const vol = json.v?.[i] ?? 100;

    if (
      time === undefined ||
      open === undefined ||
      high === undefined ||
      low === undefined ||
      close === undefined ||
      !Number.isFinite(time) ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close)
    ) {
      continue;
    }

    candles.push({
      time,
      open: roundTo(open, precision),
      high: roundTo(high, precision),
      low: roundTo(low, precision),
      close: roundTo(close, precision),
      volume: Number.isFinite(vol) ? Math.max(0, Math.round(vol)) : 100,
    });
  }
  return candles;
}

function computeStats(candles: CandlePoint[]): {
  currentPrice: number;
  change24hPercent: number;
  highPrice: number;
  lowPrice: number;
} {
  if (candles.length === 0) {
    return { currentPrice: 0, change24hPercent: 0, highPrice: 0, lowPrice: 0 };
  }
  const first = candles[0]!;
  const last = candles[candles.length - 1]!;
  let highPrice = first.high;
  let lowPrice = first.low;

  for (const c of candles) {
    if (c.high > highPrice) highPrice = c.high;
    if (c.low < lowPrice) lowPrice = c.low;
  }

  const change24hPercent =
    first.open > 0 ? ((last.close - first.open) / first.open) * 100 : 0;

  return {
    currentPrice: last.close,
    change24hPercent,
    highPrice,
    lowPrice,
  };
}

/**
 * Multi-Source Resilient Price Feed Service:
 * - Crypto (Top 20): Binance REST + WebSocket
 * - Gold & Forex: Twelve Data or Finnhub (when user configures free API key in Settings)
 * - Automatic Exponential Backoff + Jitter Auto-Reconnect on drop or stale stream
 * - Seamless zero-freeze Simulated Live Feed fallback whenever offline or no API key is configured
 */
export class PriceFeedService {
  private symbol: string;
  private timeframe: Timeframe;
  private mode: FeedMode;
  private forexProvider: ForexApiProvider;
  private forexApiKey: string;

  private candles: CandlePoint[] = [];
  private status: ConnectionStatus = 'connecting';
  private reconnectAttempt = 0;
  private lastUpdatedAt: number | null = null;
  private errorMessageAr: string | null = null;
  private activeSourceAr = 'محاكاة محلية';

  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private staleTimer: number | null = null;
  private simTimer: number | null = null;
  private abortController: AbortController | null = null;
  private destroyed = false;
  private listeners = new Set<(snapshot: PriceFeedSnapshot) => void>();
  private lastLiveMessageMs = 0;

  private readonly handleOnline = () => {
    if (this.destroyed || this.mode === 'simulated') return;
    this.reconnectAttempt = 0;
    this.errorMessageAr = null;
    void this.connectLive();
  };

  private readonly handleOffline = () => {
    if (this.destroyed) return;
    this.clearSocketAndTimers();
    this.status = this.mode === 'simulated' ? 'simulated' : 'offline';
    this.activeSourceAr = 'محاكاة محلية (Offline Ready)';
    this.errorMessageAr = 'لا يوجد اتصال بالإنترنت — تم تفعيل المحاكاة المحلية تلقائياً';
    this.startSimulator();
    this.emit();
  };

  constructor(config: PriceFeedConfig) {
    this.symbol = config.symbol;
    this.timeframe = config.timeframe;
    this.mode = config.mode;
    this.forexProvider = config.forexProvider;
    this.forexApiKey = config.forexApiKey.trim();
    this.candles = generateSimulatedCandles(this.symbol, this.timeframe);
    this.lastUpdatedAt = Date.now();
  }

  public subscribe(listener: (snapshot: PriceFeedSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public start(): void {
    this.destroyed = false;
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
    }
    this.activateCurrentConfig();
  }

  public reconfigure(config: PriceFeedConfig): void {
    const cleanKey = config.forexApiKey.trim();
    const pairChanged =
      config.symbol !== this.symbol || config.timeframe !== this.timeframe;
    const providerChanged =
      config.mode !== this.mode ||
      config.forexProvider !== this.forexProvider ||
      cleanKey !== this.forexApiKey;

    if (!pairChanged && !providerChanged) return;

    this.symbol = config.symbol;
    this.timeframe = config.timeframe;
    this.mode = config.mode;
    this.forexProvider = config.forexProvider;
    this.forexApiKey = cleanKey;
    this.reconnectAttempt = 0;
    this.errorMessageAr = null;

    this.clearSocketAndTimers();
    if (pairChanged) {
      this.candles = generateSimulatedCandles(this.symbol, this.timeframe);
      this.lastUpdatedAt = Date.now();
    }

    this.activateCurrentConfig();
  }

  public forceReconnect(): void {
    if (this.destroyed) return;
    if (this.mode === 'simulated') {
      this.candles = generateSimulatedCandles(this.symbol, this.timeframe);
      this.lastUpdatedAt = Date.now();
      this.emit();
      return;
    }
    this.reconnectAttempt = 0;
    this.errorMessageAr = null;
    this.clearSocketAndTimers();
    this.activateCurrentConfig();
  }

  public destroy(): void {
    this.destroyed = true;
    this.clearSocketAndTimers();
    this.stopSimulator();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
    }
    this.listeners.clear();
  }

  private activateCurrentConfig(): void {
    const pair = getPairBySymbol(this.symbol);

    if (this.mode === 'simulated') {
      this.status = 'simulated';
      this.activeSourceAr = 'محاكاة محلية';
      this.errorMessageAr = null;
      this.startSimulator();
      this.emit();
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.status = 'offline';
      this.activeSourceAr = 'محاكاة محلية (Offline Ready)';
      this.errorMessageAr = 'أنت غير متصل — تعمل الأسعار حالياً بوضع المحاكاة المحلية';
      this.startSimulator();
      this.emit();
      return;
    }

    // Gold / Forex requires an optional free API key (otherwise fall back smoothly to simulator + TradingView Widget tip)
    if (pair.category !== 'crypto' && this.forexApiKey.length < 8) {
      this.status = 'simulated';
      this.activeSourceAr = 'محاكاة محلية للذهب/الفوركس';
      this.errorMessageAr =
        'أضف مفتاح Twelve Data أو Finnhub المجاني في الإعدادات للأسعار الحية، أو فعّل شارت TradingView المباشر.';
      this.startSimulator();
      this.emit();
      return;
    }

    this.startSimulator();
    void this.connectLive();
  }

  private getSnapshot(): PriceFeedSnapshot {
    const stats = computeStats(this.candles);
    return {
      symbol: this.symbol,
      timeframe: this.timeframe,
      candles: this.candles,
      currentPrice: stats.currentPrice,
      change24hPercent: stats.change24hPercent,
      highPrice: stats.highPrice,
      lowPrice: stats.lowPrice,
      status: this.status,
      reconnectAttempt: this.reconnectAttempt,
      lastUpdatedAt: this.lastUpdatedAt,
      sourceLabelAr: this.activeSourceAr,
      errorMessageAr: this.errorMessageAr,
    };
  }

  private emit(): void {
    if (this.destroyed) return;
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  private clearSocketAndTimers(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.staleTimer !== null) {
      window.clearInterval(this.staleTimer);
      this.staleTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
  }

  private startSimulator(): void {
    if (this.simTimer !== null) return;
    this.simTimer = window.setInterval(() => {
      if (this.destroyed || this.status === 'live') return;
      this.applySimulatedTick();
    }, SIMULATOR_TICK_MS);
  }

  private stopSimulator(): void {
    if (this.simTimer !== null) {
      window.clearInterval(this.simTimer);
      this.simTimer = null;
    }
  }

  private applyPriceTick(nextPrice: number, volumeInc = 1, precision = 2): void {
    if (!Number.isFinite(nextPrice) || nextPrice <= 0 || this.candles.length === 0) return;
    const stepSec = getTimeframeSeconds(this.timeframe);
    const nowBucket = Math.floor(Date.now() / 1000 / stepSec) * stepSec;
    const last = this.candles[this.candles.length - 1]!;
    const rounded = roundTo(nextPrice, precision);

    if (nowBucket > last.time) {
      const nextCandle: CandlePoint = {
        time: nowBucket,
        open: last.close,
        high: Math.max(last.close, rounded),
        low: Math.min(last.close, rounded),
        close: rounded,
        volume: Math.max(1, Math.round(volumeInc)),
      };
      this.candles = [...this.candles.slice(-(CANDLE_LIMIT - 1)), nextCandle];
    } else {
      const updated: CandlePoint = {
        ...last,
        high: Math.max(last.high, rounded),
        low: Math.min(last.low, rounded),
        close: rounded,
        volume: Math.round((last.volume + volumeInc) * 100) / 100,
      };
      this.candles = [...this.candles.slice(0, -1), updated];
    }
    this.lastUpdatedAt = Date.now();
    this.emit();
  }

  private applySimulatedTick(): void {
    if (this.candles.length === 0) return;
    const pair = getPairBySymbol(this.symbol);
    const last = this.candles[this.candles.length - 1]!;
    const delta = (Math.random() - 0.498) * pair.volatility * 0.9;
    const nextClose = Math.max(last.close * 0.5, last.close * (1 + delta));
    this.applyPriceTick(nextClose, 1 + Math.random() * 14, pair.precision);
  }

  private isStaleConfig(targetSymbol: string, targetTimeframe: Timeframe): boolean {
    return (
      this.destroyed ||
      this.mode !== 'auto' ||
      targetSymbol !== this.symbol ||
      targetTimeframe !== this.timeframe
    );
  }

  private async connectLive(): Promise<void> {
    const pair = getPairBySymbol(this.symbol);
    if (pair.category === 'crypto') {
      await this.connectBinance(pair.symbol, this.timeframe, pair.precision);
    } else if (this.forexProvider === 'twelvedata') {
      await this.connectTwelveData(pair.symbol, pair.twelveDataSymbol ?? pair.display, this.timeframe, pair.precision);
    } else {
      await this.connectFinnhub(pair.symbol, pair.finnhubSymbol ?? `OANDA:${pair.baseAsset}_${pair.quoteAsset}`, this.timeframe, pair.precision);
    }
  }

  private async connectBinance(
    targetSymbol: string,
    targetTimeframe: Timeframe,
    precision: number
  ): Promise<void> {
    this.status = this.reconnectAttempt === 0 ? 'connecting' : 'reconnecting';
    this.activeSourceAr =
      this.status === 'reconnecting'
        ? 'محاكاة مؤقتة — إعادة اتصال Binance'
        : 'جارٍ الاتصال ببث Binance...';
    this.emit();

    this.abortController = new AbortController();
    const timeoutId = window.setTimeout(() => this.abortController?.abort(), 5000);
    try {
      const url = `${BINANCE_REST_BASE}?symbol=${encodeURIComponent(targetSymbol)}&interval=${encodeURIComponent(targetTimeframe)}&limit=${CANDLE_LIMIT}`;
      const res = await fetch(url, { signal: this.abortController.signal });
      if (res.ok && !this.isStaleConfig(targetSymbol, targetTimeframe)) {
        const json: unknown = await res.json();
        const parsed = parseBinanceKlines(json, precision);
        if (parsed.length > 20) {
          this.candles = parsed;
          this.lastUpdatedAt = Date.now();
          this.emit();
        }
      }
    } catch {
      // Fallback smoothly to WS or simulator
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (this.isStaleConfig(targetSymbol, targetTimeframe)) return;

    try {
      const streamUrl = `${BINANCE_WS_BASE}/${targetSymbol.toLowerCase()}@kline_${targetTimeframe}`;
      const ws = new WebSocket(streamUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (this.destroyed || ws !== this.ws) return;
        this.reconnectAttempt = 0;
        this.status = 'live';
        this.activeSourceAr = 'بث مباشر (Binance WebSocket)';
        this.errorMessageAr = null;
        this.lastLiveMessageMs = Date.now();
        this.stopSimulator();
        this.startStaleWatchdog();
        this.emit();
      };

      ws.onmessage = (event: MessageEvent<string>) => {
        if (this.destroyed || ws !== this.ws) return;
        this.lastLiveMessageMs = Date.now();
        try {
          const msg = JSON.parse(event.data) as BinanceKlineMessage;
          const k = msg.k;
          if (!k) return;

          const candle: CandlePoint = {
            time: Math.floor(k.t / 1000),
            open: roundTo(Number(k.o), precision),
            high: roundTo(Number(k.h), precision),
            low: roundTo(Number(k.l), precision),
            close: roundTo(Number(k.c), precision),
            volume: Math.max(0, Math.round(Number(k.v) * 100) / 100),
          };
          if (!Number.isFinite(candle.time) || !Number.isFinite(candle.close)) return;

          const last = this.candles[this.candles.length - 1];
          if (!last || candle.time > last.time) {
            this.candles = [...this.candles.slice(-(CANDLE_LIMIT - 1)), candle];
          } else if (candle.time === last.time) {
            this.candles = [...this.candles.slice(0, -1), candle];
          }
          this.lastUpdatedAt = Date.now();
          this.emit();
        } catch {
          // Safe ignore
        }
      };

      ws.onerror = () => {
        // Delegated to onclose
      };

      ws.onclose = () => {
        if (this.destroyed || ws !== this.ws) return;
        this.ws = null;
        this.scheduleReconnect('انقطع بث Binance — تمت المتابعة بالمحاكاة مؤقتاً');
      };
    } catch {
      this.scheduleReconnect('تعذر فتح بث Binance — تعمل المحاكاة المحلية');
    }
  }

  private async connectTwelveData(
    targetSymbol: string,
    providerSymbol: string,
    targetTimeframe: Timeframe,
    precision: number
  ): Promise<void> {
    const tfMeta = getTimeframeMeta(targetTimeframe);
    this.status = this.reconnectAttempt === 0 ? 'connecting' : 'reconnecting';
    this.activeSourceAr = 'جارٍ الاتصال بـ Twelve Data...';
    this.emit();

    this.abortController = new AbortController();
    const timeoutId = window.setTimeout(() => this.abortController?.abort(), 7000);
    try {
      const url = `${TWELVE_DATA_REST_BASE}?symbol=${encodeURIComponent(providerSymbol)}&interval=${encodeURIComponent(tfMeta.twelveDataInterval)}&outputsize=${CANDLE_LIMIT}&apikey=${encodeURIComponent(this.forexApiKey)}`;
      const res = await fetch(url, { signal: this.abortController.signal });
      if (res.ok && !this.isStaleConfig(targetSymbol, targetTimeframe)) {
        const json = (await res.json()) as TwelveDataSeriesResponse;
        if (json.status === 'error') {
          this.errorMessageAr = `Twelve Data: ${json.message ?? 'تحقق من صحة مفتاح API'}`;
        } else {
          const parsed = parseTwelveDataCandles(json, precision);
          if (parsed.length > 10) {
            this.candles = parsed;
            this.lastUpdatedAt = Date.now();
            this.emit();
          }
        }
      }
    } catch {
      // Fallback smoothly
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (this.isStaleConfig(targetSymbol, targetTimeframe)) return;

    try {
      const ws = new WebSocket(`${TWELVE_DATA_WS_BASE}?apikey=${encodeURIComponent(this.forexApiKey)}`);
      this.ws = ws;

      ws.onopen = () => {
        if (this.destroyed || ws !== this.ws) return;
        ws.send(JSON.stringify({ action: 'subscribe', params: { symbols: providerSymbol } }));
        this.reconnectAttempt = 0;
        this.status = 'live';
        this.activeSourceAr = 'بث مباشر (Twelve Data)';
        this.errorMessageAr = null;
        this.lastLiveMessageMs = Date.now();
        this.stopSimulator();
        this.startStaleWatchdog();
        this.emit();
      };

      ws.onmessage = (event: MessageEvent<string>) => {
        if (this.destroyed || ws !== this.ws) return;
        this.lastLiveMessageMs = Date.now();
        try {
          const msg = JSON.parse(event.data) as TwelveDataWsMessage;
          if (msg.event === 'price' && msg.price !== undefined) {
            this.applyPriceTick(Number(msg.price), 8, precision);
          }
        } catch {
          // Ignore malformed payload
        }
      };

      ws.onerror = () => {
        // Delegated to onclose
      };

      ws.onclose = () => {
        if (this.destroyed || ws !== this.ws) return;
        this.ws = null;
        this.scheduleReconnect('انقطع بث Twelve Data — تعمل المحاكاة مؤقتاً');
      };
    } catch {
      this.scheduleReconnect('تعذر فتح بث Twelve Data — تعمل المحاكاة المحلية');
    }
  }

  private async connectFinnhub(
    targetSymbol: string,
    providerSymbol: string,
    targetTimeframe: Timeframe,
    precision: number
  ): Promise<void> {
    const tfMeta = getTimeframeMeta(targetTimeframe);
    this.status = this.reconnectAttempt === 0 ? 'connecting' : 'reconnecting';
    this.activeSourceAr = 'جارٍ الاتصال بـ Finnhub...';
    this.emit();

    const nowSec = Math.floor(Date.now() / 1000);
    const fromSec = nowSec - tfMeta.seconds * CANDLE_LIMIT;

    this.abortController = new AbortController();
    const timeoutId = window.setTimeout(() => this.abortController?.abort(), 7000);
    try {
      const url = `${FINNHUB_REST_BASE}?symbol=${encodeURIComponent(providerSymbol)}&resolution=${encodeURIComponent(tfMeta.finnhubResolution)}&from=${fromSec}&to=${nowSec}&token=${encodeURIComponent(this.forexApiKey)}`;
      const res = await fetch(url, { signal: this.abortController.signal });
      if (res.ok && !this.isStaleConfig(targetSymbol, targetTimeframe)) {
        const json = (await res.json()) as FinnhubCandleResponse;
        const parsed = parseFinnhubCandles(json, precision);
        if (parsed.length > 10) {
          this.candles = parsed;
          this.lastUpdatedAt = Date.now();
          this.emit();
        }
      }
    } catch {
      // Fallback smoothly
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (this.isStaleConfig(targetSymbol, targetTimeframe)) return;

    try {
      const ws = new WebSocket(`${FINNHUB_WS_BASE}?token=${encodeURIComponent(this.forexApiKey)}`);
      this.ws = ws;

      ws.onopen = () => {
        if (this.destroyed || ws !== this.ws) return;
        ws.send(JSON.stringify({ type: 'subscribe', symbol: providerSymbol }));
        this.reconnectAttempt = 0;
        this.status = 'live';
        this.activeSourceAr = 'بث مباشر (Finnhub)';
        this.errorMessageAr = null;
        this.lastLiveMessageMs = Date.now();
        this.stopSimulator();
        this.startStaleWatchdog();
        this.emit();
      };

      ws.onmessage = (event: MessageEvent<string>) => {
        if (this.destroyed || ws !== this.ws) return;
        this.lastLiveMessageMs = Date.now();
        try {
          const msg = JSON.parse(event.data) as FinnhubWsMessage;
          if (msg.type === 'trade' && Array.isArray(msg.data) && msg.data.length > 0) {
            const latest = msg.data[msg.data.length - 1]!;
            this.applyPriceTick(latest.p, latest.v ?? 5, precision);
          }
        } catch {
          // Ignore malformed payload
        }
      };

      ws.onerror = () => {
        // Delegated to onclose
      };

      ws.onclose = () => {
        if (this.destroyed || ws !== this.ws) return;
        this.ws = null;
        this.scheduleReconnect('انقطع بث Finnhub — تعمل المحاكاة مؤقتاً');
      };
    } catch {
      this.scheduleReconnect('تعذر فتح بث Finnhub — تعمل المحاكاة المحلية');
    }
  }

  private startStaleWatchdog(): void {
    if (this.staleTimer !== null) {
      window.clearInterval(this.staleTimer);
    }
    this.staleTimer = window.setInterval(() => {
      if (this.destroyed || this.status !== 'live') return;
      if (Date.now() - this.lastLiveMessageMs > STALE_TIMEOUT_MS) {
        this.clearSocketAndTimers();
        this.scheduleReconnect('تأخر وصول الأسعار — جارٍ إعادة الاتصال تلقائياً');
      }
    }, 5_000);
  }

  private scheduleReconnect(reasonAr: string): void {
    if (this.destroyed || this.mode !== 'auto') return;

    this.reconnectAttempt += 1;
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    this.status = isOffline ? 'offline' : 'reconnecting';
    this.activeSourceAr = isOffline
      ? 'محاكاة محلية (Offline Ready)'
      : 'محاكاة مؤقتة — جارٍ إعادة الاتصال';
    this.errorMessageAr = isOffline
      ? 'لا يوجد اتصال بالإنترنت — تعمل المحاكاة المحلية حالياً'
      : reasonAr;

    this.startSimulator();
    this.emit();

    if (isOffline) return;

    const expDelay = Math.min(
      MAX_RECONNECT_MS,
      BASE_RECONNECT_MS * 2 ** Math.min(this.reconnectAttempt - 1, 5)
    );
    const jitter = Math.random() * 600;
    const waitMs = Math.round(expDelay + jitter);

    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      void this.connectLive();
    }, waitMs);
  }
}
