import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createInitialState,
  loadPersistedState,
  savePersistedState,
} from '../services/storage';
import {
  playLossSound,
  playOrderOpenSound,
  playProfitSound,
} from '../services/sound';
import type {
  AppSettings,
  PersistedState,
  Position,
  PuzzleAction,
  PuzzleLogEntry,
  TradeRecord,
  TradeSide,
  TradingPuzzle,
} from '../types/trading';

export interface OpenOrderInput {
  symbol: string;
  side: TradeSide;
  entryPrice: number;
  margin: number;
  leverage: number;
  stopLoss?: number;
  takeProfit?: number;
}

export interface OpenOrderResult {
  ok: boolean;
  errorAr?: string;
}

export interface LevelInfo {
  level: number;
  titleAr: string;
  currentXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export function calculatePositionPnl(position: Position, markPrice: number): {
  pnl: number;
  pnlPercent: number;
} {
  if (!Number.isFinite(markPrice) || markPrice <= 0 || position.entryPrice <= 0) {
    return { pnl: 0, pnlPercent: 0 };
  }
  const direction = position.side === 'long' ? 1 : -1;
  const priceDeltaRatio = (markPrice - position.entryPrice) / position.entryPrice;
  const rawPnl = direction * priceDeltaRatio * position.notional;
  // Cap maximum loss at margin (isolated margin simulation)
  const pnl = Math.max(-position.margin, rawPnl);
  const pnlPercent = position.margin > 0 ? (pnl / position.margin) * 100 : 0;
  return { pnl, pnlPercent };
}

export function computeLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / 300) + 1;
  const baseXp = (level - 1) * 300;
  const nextLevelXp = level * 300;
  const progressPercent = Math.min(100, Math.max(0, ((safeXp - baseXp) / 300) * 100));

  let titleAr = 'متداول مبتدئ';
  if (level >= 6) titleAr = 'صانع سوق';
  else if (level >= 4) titleAr = 'متداول محترف';
  else if (level >= 3) titleAr = 'محلل فني';
  else if (level >= 2) titleAr = 'قارئ شموع';

  return { level, titleAr, currentXp: safeXp, nextLevelXp, progressPercent };
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useTradingStore() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [toast, setToast] = useState<{
    id: number;
    messageAr: string;
    tone: 'bull' | 'bear' | 'neutral';
  } | null>(null);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const notify = useCallback(
    (messageAr: string, tone: 'bull' | 'bear' | 'neutral' = 'neutral') => {
      setToast({ id: Date.now(), messageAr, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openPosition = useCallback(
    (input: OpenOrderInput): OpenOrderResult => {
      if (!Number.isFinite(input.entryPrice) || input.entryPrice <= 0) {
        return { ok: false, errorAr: 'السعر غير جاهز حالياً، يرجى الانتظار لحظة.' };
      }
      if (!Number.isFinite(input.margin) || input.margin < 10) {
        return { ok: false, errorAr: 'الحد الأدنى لفتح الصفقة هو $10.' };
      }
      const leverage = Math.min(20, Math.max(1, Math.round(input.leverage)));

      if (input.stopLoss !== undefined) {
        if (input.side === 'long' && input.stopLoss >= input.entryPrice) {
          return { ok: false, errorAr: 'وقف الخسارة للشراء يجب أن يكون أقل من سعر الدخول.' };
        }
        if (input.side === 'short' && input.stopLoss <= input.entryPrice) {
          return { ok: false, errorAr: 'وقف الخسارة للبيع يجب أن يكون أعلى من سعر الدخول.' };
        }
      }

      if (input.takeProfit !== undefined) {
        if (input.side === 'long' && input.takeProfit <= input.entryPrice) {
          return { ok: false, errorAr: 'جني الأرباح للشراء يجب أن يكون أعلى من سعر الدخول.' };
        }
        if (input.side === 'short' && input.takeProfit >= input.entryPrice) {
          return { ok: false, errorAr: 'جني الأرباح للبيع يجب أن يكون أقل من سعر الدخول.' };
        }
      }

      if (input.margin > state.balance + 0.001) {
        return { ok: false, errorAr: 'الرصيد المتاح لا يكفي لفتح هذه الصفقة.' };
      }

      const safeMargin = Math.min(state.balance, Math.round(input.margin * 100) / 100);
      const position: Position = {
        id: makeId('pos'),
        symbol: input.symbol,
        side: input.side,
        entryPrice: input.entryPrice,
        margin: safeMargin,
        leverage,
        notional: safeMargin * leverage,
        stopLoss: input.stopLoss,
        takeProfit: input.takeProfit,
        openedAt: Date.now(),
      };

      setState((prev) => {
        if (safeMargin > prev.balance + 0.001) return prev;
        return {
          ...prev,
          balance: Math.max(0, Math.round((prev.balance - safeMargin) * 100) / 100),
          positions: [position, ...prev.positions],
        };
      });

      playOrderOpenSound(state.settings.soundEnabled);
      notify(
        input.side === 'long'
          ? `تم فتح صفقة شراء (${leverage}x) بنجاح`
          : `تم فتح صفقة بيع (${leverage}x) بنجاح`,
        input.side === 'long' ? 'bull' : 'bear'
      );
      return { ok: true };
    },
    [notify, state.balance, state.settings.soundEnabled]
  );

  const closePosition = useCallback(
    (
      positionId: string,
      exitPrice: number,
      reason: TradeRecord['reason'] = 'manual'
    ) => {
      if (!Number.isFinite(exitPrice) || exitPrice <= 0) return;

      const target = state.positions.find((p) => p.id === positionId);
      if (!target) return;

      const { pnl: closedPnl, pnlPercent } = calculatePositionPnl(target, exitPrice);
      const record: TradeRecord = {
        id: makeId('trd'),
        symbol: target.symbol,
        side: target.side,
        entryPrice: target.entryPrice,
        exitPrice,
        margin: target.margin,
        leverage: target.leverage,
        pnl: Math.round(closedPnl * 100) / 100,
        pnlPercent: Math.round(pnlPercent * 100) / 100,
        reason,
        openedAt: target.openedAt,
        closedAt: Date.now(),
      };
      const returnedFunds = Math.max(0, target.margin + closedPnl);
      const xpGain = closedPnl > 0 ? 25 : 5;

      setState((prev) => {
        if (!prev.positions.some((p) => p.id === positionId)) return prev;
        return {
          ...prev,
          balance: Math.round((prev.balance + returnedFunds) * 100) / 100,
          positions: prev.positions.filter((p) => p.id !== positionId),
          trades: [record, ...prev.trades].slice(0, 200),
          xp: prev.xp + xpGain,
        };
      });

      if (closedPnl >= 0) {
        playProfitSound(state.settings.soundEnabled);
      } else {
        playLossSound(state.settings.soundEnabled);
      }

      const reasonLabel =
        reason === 'take_profit'
          ? 'جني الأرباح'
          : reason === 'stop_loss'
            ? 'وقف الخسارة'
            : reason === 'liquidation'
              ? 'تصفية الهامش'
              : 'إغلاق الصفقة';
      const sign = closedPnl >= 0 ? '+' : '-';
      notify(
        `${reasonLabel}: ${sign}$${Math.abs(closedPnl).toFixed(2)}`,
        closedPnl >= 0 ? 'bull' : 'bear'
      );
    },
    [notify, state.positions, state.settings.soundEnabled]
  );

  // Automatic SL / TP / Liquidation monitor for active symbol
  const checkRiskTriggers = useCallback(
    (symbol: string, markPrice: number) => {
      if (!Number.isFinite(markPrice) || markPrice <= 0) return;

      const toClose: Array<{
        id: string;
        price: number;
        reason: TradeRecord['reason'];
      }> = [];

      for (const p of state.positions) {
        if (p.symbol !== symbol) continue;
        const { pnl } = calculatePositionPnl(p, markPrice);

        if (pnl <= -p.margin * 0.995) {
          toClose.push({ id: p.id, price: markPrice, reason: 'liquidation' });
          continue;
        }
        if (p.stopLoss !== undefined) {
          if (
            (p.side === 'long' && markPrice <= p.stopLoss) ||
            (p.side === 'short' && markPrice >= p.stopLoss)
          ) {
            toClose.push({ id: p.id, price: markPrice, reason: 'stop_loss' });
            continue;
          }
        }
        if (p.takeProfit !== undefined) {
          if (
            (p.side === 'long' && markPrice >= p.takeProfit) ||
            (p.side === 'short' && markPrice <= p.takeProfit)
          ) {
            toClose.push({ id: p.id, price: markPrice, reason: 'take_profit' });
          }
        }
      }

      for (const item of toClose) {
        closePosition(item.id, item.price, item.reason);
      }
    },
    [closePosition, state.positions]
  );

  const submitPuzzleAnswer = useCallback(
    (puzzle: TradingPuzzle, action: PuzzleAction): { isCorrect: boolean; xpEarned: number } => {
      const isCorrect = action === puzzle.correctAction;
      const previous = state.puzzleAttempts[puzzle.id];
      const alreadySolved = previous?.isCorrect === true;
      let xpEarned = 0;

      if (isCorrect && !alreadySolved) {
        xpEarned = puzzle.xpReward;
      } else if (!isCorrect && !previous) {
        xpEarned = 15;
      }

      const now = Date.now();
      const logEntry: PuzzleLogEntry = {
        id: makeId('plog'),
        puzzleId: puzzle.id,
        school: puzzle.school,
        chosenAction: action,
        correctAction: puzzle.correctAction,
        isCorrect,
        xpEarned,
        timestamp: now,
      };

      setState((prev) => {
        const latestPrev = prev.puzzleAttempts[puzzle.id];
        const latestSolved = latestPrev?.isCorrect === true;
        const attemptsCount = (latestPrev?.attemptsCount ?? 0) + 1;
        const wrongCount = (latestPrev?.wrongCount ?? 0) + (isCorrect ? 0 : 1);
        const everWrong = (latestPrev?.everWrong ?? false) || !isCorrect;

        return {
          ...prev,
          xp: prev.xp + xpEarned,
          puzzleAttempts: {
            ...prev.puzzleAttempts,
            [puzzle.id]: {
              puzzleId: puzzle.id,
              chosenAction: action,
              isCorrect: isCorrect || latestSolved,
              xpEarned: (latestPrev?.xpEarned ?? 0) + xpEarned,
              completedAt: now,
              attemptsCount,
              wrongCount,
              everWrong,
            },
          },
          puzzleLog: [logEntry, ...prev.puzzleLog].slice(0, 200),
        };
      });

      if (isCorrect) {
        playProfitSound(state.settings.soundEnabled);
        notify(
          !alreadySolved && previous?.everWrong
            ? `أتقنت الخطأ السابق! ${puzzle.patternAr}`
            : `إجابة صحيحة! ${puzzle.patternAr}`,
          'bull'
        );
      } else {
        playLossSound(state.settings.soundEnabled);
        notify('تم تسجيل الخطأ في السجل لمراجعته لاحقاً', 'bear');
      }

      return { isCorrect, xpEarned };
    },
    [notify, state.puzzleAttempts, state.settings.soundEnabled]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetAccount = useCallback(() => {
    const fresh = createInitialState();
    setState((prev) => ({
      ...fresh,
      settings: prev.settings,
    }));
    notify('تمت إعادة تعيين المحفظة الافتراضية إلى $10,000', 'neutral');
  }, [notify]);

  const exportHistoryJson = useCallback(() => {
    try {
      const payload = JSON.stringify(
        {
          app: 'لعبة التداول (Trading Game)',
          exportedAt: new Date().toISOString(),
          balance: state.balance,
          xp: state.xp,
          trades: state.trades,
          puzzleAttempts: state.puzzleAttempts,
          puzzleLog: state.puzzleLog,
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `trading-game-history-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      notify('تم تصدير السجل بنجاح', 'bull');
    } catch {
      notify('تعذر تصدير الملف على هذا الجهاز', 'bear');
    }
  }, [notify, state.balance, state.puzzleAttempts, state.puzzleLog, state.trades, state.xp]);

  const levelInfo = useMemo(() => computeLevelInfo(state.xp), [state.xp]);

  return {
    state,
    toast,
    levelInfo,
    openPosition,
    closePosition,
    checkRiskTriggers,
    submitPuzzleAnswer,
    updateSettings,
    resetAccount,
    exportHistoryJson,
  };
}
