export type AppTab = 'trade' | 'puzzles' | 'news' | 'history' | 'settings';

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h';

export type TradeSide = 'long' | 'short';

export type AssetCategory = 'crypto' | 'gold' | 'forex';

export type FeedMode = 'auto' | 'simulated';

export type ForexApiProvider = 'twelvedata' | 'finnhub';

export type ChartViewMode = 'native' | 'tradingview';

export type SignalSchool = 'none' | 'classic' | 'smc' | 'supply_demand';

export type ConnectionStatus =
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'simulated'
  | 'offline';

export interface TradingPair {
  symbol: string;            // Internal unique key, e.g. BTCUSDT, XAUUSD, EURUSD
  display: string;           // e.g. BTC/USDT, XAU/USD, EUR/USD
  nameAr: string;            // e.g. بيتكوين, الذهب, يورو / دولار
  baseAsset: string;         // e.g. BTC, XAU, EUR
  quoteAsset: string;        // e.g. USDT, USD
  category: AssetCategory;
  seedPrice: number;         // Realistic fallback price for offline simulation
  precision: number;         // Decimal places for price display
  volatility: number;        // Per-tick volatility factor for simulator
  tvSymbol: string;          // TradingView embed widget symbol
  twelveDataSymbol?: string; // e.g. XAU/USD, EUR/USD
  finnhubSymbol?: string;    // e.g. OANDA:XAU_USD, OANDA:EUR_USD
}

export interface CandlePoint {
  time: number;              // Unix timestamp in seconds (required by lightweight-charts)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface EducationalSignal {
  id: string;
  time: number;              // Matches candle.time
  price: number;             // Price where marker occurred
  side: TradeSide;           // 'long' (buy) | 'short' (sell)
  school: Exclude<SignalSchool, 'none'>;
  titleAr: string;           // Short badge title, e.g. "كسر سيولة + OB"
  summaryAr: string;         // Main educational explanation ("لماذا ظهرت؟")
  technicalConditionsAr: string[];
  fundamentalContextAr: string;
  confidence: 'high' | 'medium' | 'educational';
  suggestedInvalidation?: number;
  suggestedTarget?: number;
}

export interface SignalZoneLine {
  id: string;
  price: number;
  color: string;
  title: string;
  dashed?: boolean;
}

export interface SignalEngineOutput {
  signals: EducationalSignal[];
  zoneLines: SignalZoneLine[];
  activeRsi: number | null;
  activeMacd: { macd: number; signal: number; histogram: number } | null;
  fibLevels: {
    level618: number;
    level705: number;
    level786: number;
    direction: 'bullish' | 'bearish';
  } | null;
}

export interface Position {
  id: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  margin: number;            // USD collateral
  leverage: number;          // 1x to 20x
  notional: number;          // margin * leverage
  stopLoss?: number;
  takeProfit?: number;
  openedAt: number;          // Epoch ms
}

export interface TradeRecord {
  id: string;
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  exitPrice: number;
  margin: number;
  leverage: number;
  pnl: number;
  pnlPercent: number;
  reason: 'manual' | 'stop_loss' | 'take_profit' | 'liquidation';
  openedAt: number;
  closedAt: number;
}

export type PuzzleDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type PuzzleAction = 'long' | 'short' | 'wait';

export type PuzzleSchool = 'classic' | 'smc' | 'supply_demand' | 'fundamental';

export interface TradingPuzzle {
  id: string;
  titleAr: string;
  patternAr: string;
  school: PuzzleSchool;
  difficulty: PuzzleDifficulty;
  symbolLabel: string;
  timeframeLabel: string;
  promptAr: string;
  hintAr: string;
  correctAction: PuzzleAction;
  explanationAr: string;
  mistakeLessonAr: string;
  xpReward: number;
  setupCandles: CandlePoint[];
  revealCandles: CandlePoint[];
  keyLevel?: {
    price: number;
    labelAr: string;
    color: string;
  };
}

export interface PuzzleAttempt {
  puzzleId: string;
  chosenAction: PuzzleAction;
  isCorrect: boolean;
  xpEarned: number;
  completedAt: number;
  attemptsCount: number;
  wrongCount: number;
  everWrong: boolean;
}

export interface PuzzleLogEntry {
  id: string;
  puzzleId: string;
  school: PuzzleSchool;
  chosenAction: PuzzleAction;
  correctAction: PuzzleAction;
  isCorrect: boolean;
  xpEarned: number;
  timestamp: number;
}

export type NewsImpactLevel = 'high' | 'medium' | 'low';

export type NewsSentiment = 'bullish' | 'bearish' | 'neutral';

export type NewsStatus = 'upcoming' | 'released';

export interface NewsAssetImpact {
  asset: string;          // e.g. XAUUSD, BTC, USD, EUR/USD
  labelAr: string;        // e.g. الذهب, بيتكوين, الدولار
  sentiment: NewsSentiment;
  noteAr: string;
}

export interface EconomicNewsEvent {
  id: string;
  titleAr: string;
  currency: string;       // USD, EUR, GBP, JPY, CRYPTO
  category: AssetCategory;
  impactLevel: NewsImpactLevel;
  status: NewsStatus;
  dateLabelAr: string;    // Readable Arabic date/time
  timeIso: string;        // ISO timestamp for sorting
  previous: string;
  forecast: string;
  actual: string | null;  // null when upcoming
  outcomeTagAr: string;   // e.g. "أعلى من المتوقع", "قيد الانتظار"
  explanationAr: string;  // Clear educational explanation comparing Actual vs Forecast
  scenarioIfHigherAr: string;
  scenarioIfLowerAr: string;
  assetImpacts: NewsAssetImpact[];
}

export interface AppSettings {
  feedMode: FeedMode;
  soundEnabled: boolean;
  showEma: boolean;
  showVolume: boolean;
  defaultLeverage: number;
  forexProvider: ForexApiProvider;
  forexApiKey: string;
  signalSchool: SignalSchool;
  chartViewMode: ChartViewMode;
}

export interface PersistedState {
  version: number;
  balance: number;
  positions: Position[];
  trades: TradeRecord[];
  puzzleAttempts: Record<string, PuzzleAttempt>;
  puzzleLog: PuzzleLogEntry[];
  xp: number;
  settings: AppSettings;
}

export interface PriceFeedSnapshot {
  symbol: string;
  timeframe: Timeframe;
  candles: CandlePoint[];
  currentPrice: number;
  change24hPercent: number;
  highPrice: number;
  lowPrice: number;
  status: ConnectionStatus;
  reconnectAttempt: number;
  lastUpdatedAt: number | null;
  sourceLabelAr: string;
  errorMessageAr: string | null;
}
