import { useCallback, useEffect, useRef, useState } from 'react';
import { PriceFeedService } from '../services/priceFeed';
import type {
  FeedMode,
  ForexApiProvider,
  PriceFeedSnapshot,
  Timeframe,
} from '../types/trading';

export function usePriceFeed(
  symbol: string,
  timeframe: Timeframe,
  mode: FeedMode,
  forexProvider: ForexApiProvider,
  forexApiKey: string
): {
  snapshot: PriceFeedSnapshot;
  reconnect: () => void;
} {
  const serviceRef = useRef<PriceFeedService | null>(null);

  if (!serviceRef.current) {
    serviceRef.current = new PriceFeedService({
      symbol,
      timeframe,
      mode,
      forexProvider,
      forexApiKey,
    });
  }

  const [snapshot, setSnapshot] = useState<PriceFeedSnapshot>(() => ({
    symbol,
    timeframe,
    candles: [],
    currentPrice: 0,
    change24hPercent: 0,
    highPrice: 0,
    lowPrice: 0,
    status: mode === 'simulated' ? 'simulated' : 'connecting',
    reconnectAttempt: 0,
    lastUpdatedAt: null,
    sourceLabelAr: mode === 'simulated' ? 'محاكاة محلية' : 'جارٍ الاتصال...',
    errorMessageAr: null,
  }));

  useEffect(() => {
    const service = serviceRef.current;
    if (!service) return;
    const unsubscribe = service.subscribe(setSnapshot);
    service.start();
    return () => {
      unsubscribe();
      service.destroy();
      serviceRef.current = null;
    };
    // Intentionally initialize once; reconfigurations run in effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!serviceRef.current) {
      const recreated = new PriceFeedService({
        symbol,
        timeframe,
        mode,
        forexProvider,
        forexApiKey,
      });
      serviceRef.current = recreated;
      const unsubscribe = recreated.subscribe(setSnapshot);
      recreated.start();
      return () => {
        unsubscribe();
      };
    }
    serviceRef.current.reconfigure({
      symbol,
      timeframe,
      mode,
      forexProvider,
      forexApiKey,
    });
  }, [symbol, timeframe, mode, forexProvider, forexApiKey]);

  const reconnect = useCallback(() => {
    serviceRef.current?.forceReconnect();
  }, []);

  return { snapshot, reconnect };
}
