import type { AssetCategory, Timeframe, TradingPair } from '../types/trading';

export const TRADING_PAIRS: readonly TradingPair[] = [
  // --- Top 20 Cryptocurrencies via Binance WebSocket ---
  {
    symbol: 'BTCUSDT',
    display: 'BTC/USDT',
    nameAr: 'بيتكوين',
    baseAsset: 'BTC',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 94250,
    precision: 2,
    volatility: 0.0022,
    tvSymbol: 'BINANCE:BTCUSDT',
  },
  {
    symbol: 'ETHUSDT',
    display: 'ETH/USDT',
    nameAr: 'إيثيريوم',
    baseAsset: 'ETH',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 3320,
    precision: 2,
    volatility: 0.0028,
    tvSymbol: 'BINANCE:ETHUSDT',
  },
  {
    symbol: 'SOLUSDT',
    display: 'SOL/USDT',
    nameAr: 'سولانا',
    baseAsset: 'SOL',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 198.4,
    precision: 2,
    volatility: 0.0038,
    tvSymbol: 'BINANCE:SOLUSDT',
  },
  {
    symbol: 'BNBUSDT',
    display: 'BNB/USDT',
    nameAr: 'بينانس كوين',
    baseAsset: 'BNB',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 685.5,
    precision: 2,
    volatility: 0.0025,
    tvSymbol: 'BINANCE:BNBUSDT',
  },
  {
    symbol: 'XRPUSDT',
    display: 'XRP/USDT',
    nameAr: 'ريبل',
    baseAsset: 'XRP',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 2.345,
    precision: 4,
    volatility: 0.0042,
    tvSymbol: 'BINANCE:XRPUSDT',
  },
  {
    symbol: 'DOGEUSDT',
    display: 'DOGE/USDT',
    nameAr: 'دوجكوين',
    baseAsset: 'DOGE',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 0.342,
    precision: 5,
    volatility: 0.0046,
    tvSymbol: 'BINANCE:DOGEUSDT',
  },
  {
    symbol: 'ADAUSDT',
    display: 'ADA/USDT',
    nameAr: 'كاردانو',
    baseAsset: 'ADA',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 0.912,
    precision: 4,
    volatility: 0.004,
    tvSymbol: 'BINANCE:ADAUSDT',
  },
  {
    symbol: 'TRXUSDT',
    display: 'TRX/USDT',
    nameAr: 'ترون',
    baseAsset: 'TRX',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 0.258,
    precision: 4,
    volatility: 0.003,
    tvSymbol: 'BINANCE:TRXUSDT',
  },
  {
    symbol: 'AVAXUSDT',
    display: 'AVAX/USDT',
    nameAr: 'أفالانش',
    baseAsset: 'AVAX',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 38.6,
    precision: 2,
    volatility: 0.0041,
    tvSymbol: 'BINANCE:AVAXUSDT',
  },
  {
    symbol: 'LINKUSDT',
    display: 'LINK/USDT',
    nameAr: 'تشين لينك',
    baseAsset: 'LINK',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 22.8,
    precision: 3,
    volatility: 0.0039,
    tvSymbol: 'BINANCE:LINKUSDT',
  },
  {
    symbol: 'SUIUSDT',
    display: 'SUI/USDT',
    nameAr: 'سوي',
    baseAsset: 'SUI',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 4.18,
    precision: 3,
    volatility: 0.0048,
    tvSymbol: 'BINANCE:SUIUSDT',
  },
  {
    symbol: 'DOTUSDT',
    display: 'DOT/USDT',
    nameAr: 'بولكادوت',
    baseAsset: 'DOT',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 7.45,
    precision: 3,
    volatility: 0.0036,
    tvSymbol: 'BINANCE:DOTUSDT',
  },
  {
    symbol: 'LTCUSDT',
    display: 'LTC/USDT',
    nameAr: 'لايتكوين',
    baseAsset: 'LTC',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 108.5,
    precision: 2,
    volatility: 0.0031,
    tvSymbol: 'BINANCE:LTCUSDT',
  },
  {
    symbol: 'BCHUSDT',
    display: 'BCH/USDT',
    nameAr: 'بيتكوين كاش',
    baseAsset: 'BCH',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 468.2,
    precision: 2,
    volatility: 0.0033,
    tvSymbol: 'BINANCE:BCHUSDT',
  },
  {
    symbol: 'UNIUSDT',
    display: 'UNI/USDT',
    nameAr: 'يونيسواب',
    baseAsset: 'UNI',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 13.85,
    precision: 3,
    volatility: 0.004,
    tvSymbol: 'BINANCE:UNIUSDT',
  },
  {
    symbol: 'NEARUSDT',
    display: 'NEAR/USDT',
    nameAr: 'نير بروتوكول',
    baseAsset: 'NEAR',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 5.42,
    precision: 3,
    volatility: 0.0044,
    tvSymbol: 'BINANCE:NEARUSDT',
  },
  {
    symbol: 'ATOMUSDT',
    display: 'ATOM/USDT',
    nameAr: 'كوزموس',
    baseAsset: 'ATOM',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 6.95,
    precision: 3,
    volatility: 0.0037,
    tvSymbol: 'BINANCE:ATOMUSDT',
  },
  {
    symbol: 'APTUSDT',
    display: 'APT/USDT',
    nameAr: 'أبتوس',
    baseAsset: 'APT',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 9.8,
    precision: 3,
    volatility: 0.0045,
    tvSymbol: 'BINANCE:APTUSDT',
  },
  {
    symbol: 'ARBUSDT',
    display: 'ARB/USDT',
    nameAr: 'أربيتروم',
    baseAsset: 'ARB',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 0.84,
    precision: 4,
    volatility: 0.0046,
    tvSymbol: 'BINANCE:ARBUSDT',
  },
  {
    symbol: 'OPUSDT',
    display: 'OP/USDT',
    nameAr: 'أوبتمزم',
    baseAsset: 'OP',
    quoteAsset: 'USDT',
    category: 'crypto',
    seedPrice: 1.92,
    precision: 4,
    volatility: 0.0045,
    tvSymbol: 'BINANCE:OPUSDT',
  },

  // --- Precious Metals (Gold & Silver) ---
  {
    symbol: 'XAUUSD',
    display: 'XAU/USD',
    nameAr: 'الذهب',
    baseAsset: 'XAU',
    quoteAsset: 'USD',
    category: 'gold',
    seedPrice: 2742.5,
    precision: 2,
    volatility: 0.0014,
    tvSymbol: 'OANDA:XAUUSD',
    twelveDataSymbol: 'XAU/USD',
    finnhubSymbol: 'OANDA:XAU_USD',
  },
  {
    symbol: 'XAGUSD',
    display: 'XAG/USD',
    nameAr: 'الفضة',
    baseAsset: 'XAG',
    quoteAsset: 'USD',
    category: 'gold',
    seedPrice: 31.45,
    precision: 3,
    volatility: 0.0022,
    tvSymbol: 'OANDA:XAGUSD',
    twelveDataSymbol: 'XAG/USD',
    finnhubSymbol: 'OANDA:XAG_USD',
  },

  // --- Major Forex Pairs ---
  {
    symbol: 'EURUSD',
    display: 'EUR/USD',
    nameAr: 'يورو / دولار',
    baseAsset: 'EUR',
    quoteAsset: 'USD',
    category: 'forex',
    seedPrice: 1.0485,
    precision: 5,
    volatility: 0.0008,
    tvSymbol: 'FX:EURUSD',
    twelveDataSymbol: 'EUR/USD',
    finnhubSymbol: 'OANDA:EUR_USD',
  },
  {
    symbol: 'GBPUSD',
    display: 'GBP/USD',
    nameAr: 'إسترليني / دولار',
    baseAsset: 'GBP',
    quoteAsset: 'USD',
    category: 'forex',
    seedPrice: 1.258,
    precision: 5,
    volatility: 0.001,
    tvSymbol: 'FX:GBPUSD',
    twelveDataSymbol: 'GBP/USD',
    finnhubSymbol: 'OANDA:GBP_USD',
  },
  {
    symbol: 'USDJPY',
    display: 'USD/JPY',
    nameAr: 'دولار / ين',
    baseAsset: 'USD',
    quoteAsset: 'JPY',
    category: 'forex',
    seedPrice: 156.42,
    precision: 3,
    volatility: 0.0009,
    tvSymbol: 'FX:USDJPY',
    twelveDataSymbol: 'USD/JPY',
    finnhubSymbol: 'OANDA:USD_JPY',
  },
  {
    symbol: 'USDCHF',
    display: 'USD/CHF',
    nameAr: 'دولار / فرنك',
    baseAsset: 'USD',
    quoteAsset: 'CHF',
    category: 'forex',
    seedPrice: 0.8965,
    precision: 5,
    volatility: 0.0008,
    tvSymbol: 'FX:USDCHF',
    twelveDataSymbol: 'USD/CHF',
    finnhubSymbol: 'OANDA:USD_CHF',
  },
  {
    symbol: 'AUDUSD',
    display: 'AUD/USD',
    nameAr: 'أسترالي / دولار',
    baseAsset: 'AUD',
    quoteAsset: 'USD',
    category: 'forex',
    seedPrice: 0.6295,
    precision: 5,
    volatility: 0.001,
    tvSymbol: 'FX:AUDUSD',
    twelveDataSymbol: 'AUD/USD',
    finnhubSymbol: 'OANDA:AUD_USD',
  },
  {
    symbol: 'USDCAD',
    display: 'USD/CAD',
    nameAr: 'دولار / كندي',
    baseAsset: 'USD',
    quoteAsset: 'CAD',
    category: 'forex',
    seedPrice: 1.434,
    precision: 5,
    volatility: 0.0008,
    tvSymbol: 'FX:USDCAD',
    twelveDataSymbol: 'USD/CAD',
    finnhubSymbol: 'OANDA:USD_CAD',
  },
  {
    symbol: 'NZDUSD',
    display: 'NZD/USD',
    nameAr: 'نيوزيلندي / دولار',
    baseAsset: 'NZD',
    quoteAsset: 'USD',
    category: 'forex',
    seedPrice: 0.568,
    precision: 5,
    volatility: 0.0011,
    tvSymbol: 'FX:NZDUSD',
    twelveDataSymbol: 'NZD/USD',
    finnhubSymbol: 'OANDA:NZD_USD',
  },
] as const;

export const MARKET_CATEGORIES: readonly { id: AssetCategory; labelAr: string }[] = [
  { id: 'crypto', labelAr: 'الكريبتو (20)' },
  { id: 'gold', labelAr: 'الذهب والمعادن' },
  { id: 'forex', labelAr: 'الفوركس' },
] as const;

export const TIMEFRAMES: readonly {
  value: Timeframe;
  labelAr: string;
  seconds: number;
  twelveDataInterval: string;
  finnhubResolution: string;
  tvInterval: string;
}[] = [
  { value: '1m', labelAr: '1د', seconds: 60, twelveDataInterval: '1min', finnhubResolution: '1', tvInterval: '1' },
  { value: '5m', labelAr: '5د', seconds: 300, twelveDataInterval: '5min', finnhubResolution: '5', tvInterval: '5' },
  { value: '15m', labelAr: '15د', seconds: 900, twelveDataInterval: '15min', finnhubResolution: '15', tvInterval: '15' },
  { value: '1h', labelAr: '1س', seconds: 3600, twelveDataInterval: '1h', finnhubResolution: '60', tvInterval: '60' },
  { value: '4h', labelAr: '4س', seconds: 14400, twelveDataInterval: '4h', finnhubResolution: '240', tvInterval: '240' },
] as const;

export const DEFAULT_PAIR: TradingPair = TRADING_PAIRS[0]!;

export function getPairBySymbol(symbol: string): TradingPair {
  return TRADING_PAIRS.find((p) => p.symbol === symbol) ?? DEFAULT_PAIR;
}

export function getPairsByCategory(category: AssetCategory): TradingPair[] {
  return TRADING_PAIRS.filter((p) => p.category === category);
}

export function getTimeframeMeta(timeframe: Timeframe) {
  return TIMEFRAMES.find((t) => t.value === timeframe) ?? TIMEFRAMES[1]!;
}

export function getTimeframeSeconds(timeframe: Timeframe): number {
  return getTimeframeMeta(timeframe).seconds;
}

export function formatPrice(price: number, symbol: string): string {
  const pair = getPairBySymbol(symbol);
  if (!Number.isFinite(price)) return '0.00';
  return price.toLocaleString('en-US', {
    minimumFractionDigits: pair.precision,
    maximumFractionDigits: pair.precision,
  });
}

export function formatUsd(amount: number, showSign = false): string {
  if (!Number.isFinite(amount)) return '$0.00';
  const sign = showSign ? (amount > 0 ? '+' : amount < 0 ? '-' : '') : amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPercent(value: number, showSign = true): string {
  if (!Number.isFinite(value)) return '0.00%';
  const sign = showSign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}
