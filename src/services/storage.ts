import type {
  AppSettings,
  ChartViewMode,
  ForexApiProvider,
  PersistedState,
  Position,
  PuzzleAction,
  PuzzleAttempt,
  PuzzleLogEntry,
  PuzzleSchool,
  SignalSchool,
  TradeRecord,
} from '../types/trading';

export const STORAGE_KEY = 'trading_game_state_v1';
export const INITIAL_BALANCE = 10_000;

export const DEFAULT_SETTINGS: AppSettings = {
  feedMode: 'auto',
  soundEnabled: true,
  showEma: true,
  showVolume: true,
  defaultLeverage: 5,
  forexProvider: 'twelvedata',
  forexApiKey: '',
  signalSchool: 'classic',
  chartViewMode: 'native',
};

export function createInitialState(): PersistedState {
  return {
    version: 3,
    balance: INITIAL_BALANCE,
    positions: [],
    trades: [],
    puzzleAttempts: {},
    puzzleLog: [],
    xp: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPuzzleAction(value: unknown): value is PuzzleAction {
  return value === 'long' || value === 'short' || value === 'wait';
}

function isPuzzleSchool(value: unknown): value is PuzzleSchool {
  return (
    value === 'classic' ||
    value === 'smc' ||
    value === 'supply_demand' ||
    value === 'fundamental'
  );
}

function sanitizePosition(raw: unknown): Position | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<Position>;
  if (
    typeof p.id !== 'string' ||
    typeof p.symbol !== 'string' ||
    (p.side !== 'long' && p.side !== 'short') ||
    !isFiniteNumber(p.entryPrice) ||
    p.entryPrice <= 0 ||
    !isFiniteNumber(p.margin) ||
    p.margin <= 0 ||
    !isFiniteNumber(p.leverage) ||
    p.leverage < 1 ||
    !isFiniteNumber(p.notional) ||
    !isFiniteNumber(p.openedAt)
  ) {
    return null;
  }

  return {
    id: p.id,
    symbol: p.symbol,
    side: p.side,
    entryPrice: p.entryPrice,
    margin: p.margin,
    leverage: p.leverage,
    notional: p.notional,
    stopLoss: isFiniteNumber(p.stopLoss) && p.stopLoss > 0 ? p.stopLoss : undefined,
    takeProfit: isFiniteNumber(p.takeProfit) && p.takeProfit > 0 ? p.takeProfit : undefined,
    openedAt: p.openedAt,
  };
}

function sanitizeTrade(raw: unknown): TradeRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Partial<TradeRecord>;
  if (
    typeof t.id !== 'string' ||
    typeof t.symbol !== 'string' ||
    (t.side !== 'long' && t.side !== 'short') ||
    !isFiniteNumber(t.entryPrice) ||
    !isFiniteNumber(t.exitPrice) ||
    !isFiniteNumber(t.margin) ||
    !isFiniteNumber(t.leverage) ||
    !isFiniteNumber(t.pnl) ||
    !isFiniteNumber(t.pnlPercent) ||
    !isFiniteNumber(t.openedAt) ||
    !isFiniteNumber(t.closedAt)
  ) {
    return null;
  }
  const validReason =
    t.reason === 'manual' ||
    t.reason === 'stop_loss' ||
    t.reason === 'take_profit' ||
    t.reason === 'liquidation'
      ? t.reason
      : 'manual';

  return {
    id: t.id,
    symbol: t.symbol,
    side: t.side,
    entryPrice: t.entryPrice,
    exitPrice: t.exitPrice,
    margin: t.margin,
    leverage: t.leverage,
    pnl: t.pnl,
    pnlPercent: t.pnlPercent,
    reason: validReason,
    openedAt: t.openedAt,
    closedAt: t.closedAt,
  };
}

function sanitizeAttempts(raw: unknown): Record<string, PuzzleAttempt> {
  const result: Record<string, PuzzleAttempt> = {};
  if (!raw || typeof raw !== 'object') return result;

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const a = value as Partial<PuzzleAttempt>;
    if (
      typeof a.puzzleId === 'string' &&
      isPuzzleAction(a.chosenAction) &&
      typeof a.isCorrect === 'boolean' &&
      isFiniteNumber(a.xpEarned) &&
      isFiniteNumber(a.completedAt)
    ) {
      const wrongCount = isFiniteNumber(a.wrongCount) && a.wrongCount >= 0
        ? Math.floor(a.wrongCount)
        : a.isCorrect
          ? 0
          : 1;
      const attemptsCount = isFiniteNumber(a.attemptsCount) && a.attemptsCount >= 1
        ? Math.floor(a.attemptsCount)
        : Math.max(1, wrongCount);
      result[key] = {
        puzzleId: a.puzzleId,
        chosenAction: a.chosenAction,
        isCorrect: a.isCorrect,
        xpEarned: a.xpEarned,
        completedAt: a.completedAt,
        attemptsCount,
        wrongCount,
        everWrong: typeof a.everWrong === 'boolean' ? a.everWrong : wrongCount > 0,
      };
    }
  }
  return result;
}

function sanitizePuzzleLog(raw: unknown): PuzzleLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: PuzzleLogEntry[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Partial<PuzzleLogEntry>;
    if (
      typeof e.id === 'string' &&
      typeof e.puzzleId === 'string' &&
      isPuzzleSchool(e.school) &&
      isPuzzleAction(e.chosenAction) &&
      isPuzzleAction(e.correctAction) &&
      typeof e.isCorrect === 'boolean' &&
      isFiniteNumber(e.xpEarned) &&
      isFiniteNumber(e.timestamp)
    ) {
      entries.push({
        id: e.id,
        puzzleId: e.puzzleId,
        school: e.school,
        chosenAction: e.chosenAction,
        correctAction: e.correctAction,
        isCorrect: e.isCorrect,
        xpEarned: e.xpEarned,
        timestamp: e.timestamp,
      });
    }
  }

  return entries.slice(0, 200);
}

function sanitizeForexProvider(value: unknown): ForexApiProvider {
  return value === 'finnhub' ? 'finnhub' : 'twelvedata';
}

function sanitizeSignalSchool(value: unknown): SignalSchool {
  if (
    value === 'none' ||
    value === 'classic' ||
    value === 'smc' ||
    value === 'supply_demand'
  ) {
    return value;
  }
  return DEFAULT_SETTINGS.signalSchool;
}

function sanitizeChartViewMode(value: unknown): ChartViewMode {
  return value === 'tradingview' ? 'tradingview' : 'native';
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createInitialState();

    const data = parsed as Partial<PersistedState>;
    const positions = Array.isArray(data.positions)
      ? data.positions.map(sanitizePosition).filter((item): item is Position => item !== null)
      : [];
    const trades = Array.isArray(data.trades)
      ? data.trades
          .map(sanitizeTrade)
          .filter((item): item is TradeRecord => item !== null)
          .slice(0, 200)
      : [];

    const rawSettings = (data.settings ?? {}) as Partial<AppSettings>;
    const settings: AppSettings = {
      feedMode: rawSettings.feedMode === 'simulated' ? 'simulated' : 'auto',
      soundEnabled:
        typeof rawSettings.soundEnabled === 'boolean'
          ? rawSettings.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      showEma:
        typeof rawSettings.showEma === 'boolean'
          ? rawSettings.showEma
          : DEFAULT_SETTINGS.showEma,
      showVolume:
        typeof rawSettings.showVolume === 'boolean'
          ? rawSettings.showVolume
          : DEFAULT_SETTINGS.showVolume,
      defaultLeverage:
        isFiniteNumber(rawSettings.defaultLeverage) &&
        rawSettings.defaultLeverage >= 1 &&
        rawSettings.defaultLeverage <= 20
          ? Math.round(rawSettings.defaultLeverage)
          : DEFAULT_SETTINGS.defaultLeverage,
      forexProvider: sanitizeForexProvider(rawSettings.forexProvider),
      forexApiKey: typeof rawSettings.forexApiKey === 'string' ? rawSettings.forexApiKey.trim() : '',
      signalSchool: sanitizeSignalSchool(rawSettings.signalSchool),
      chartViewMode: sanitizeChartViewMode(rawSettings.chartViewMode),
    };

    return {
      version: 3,
      balance:
        isFiniteNumber(data.balance) && data.balance >= 0 ? data.balance : INITIAL_BALANCE,
      positions,
      trades,
      puzzleAttempts: sanitizeAttempts(data.puzzleAttempts),
      puzzleLog: sanitizePuzzleLog(data.puzzleLog),
      xp: isFiniteNumber(data.xp) && data.xp >= 0 ? Math.floor(data.xp) : 0,
      settings,
    };
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
