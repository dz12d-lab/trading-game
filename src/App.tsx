import { useEffect, useMemo, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { TRADING_PUZZLES } from './data/puzzles';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePriceFeed } from './hooks/usePriceFeed';
import { calculatePositionPnl, useTradingStore } from './hooks/useTradingStore';
import { isStandaloneMode, type BeforeInstallPromptEvent } from './services/pwa';
import type { AppTab, Timeframe } from './types/trading';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BottomNavigation, DesktopSidebar } from './components/Navigation';
import { TopHeader } from './components/TopHeader';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { TradePage } from './pages/TradePage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { NewsPage } from './pages/NewsPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const TAB_TITLES: Record<AppTab, string> = {
  trade: 'لعبة التداول — المحاكي',
  puzzles: 'ألغاز الشموع اليابانية',
  news: 'الأخبار والمفكرة الاقتصادية',
  history: 'السجل والإحصائيات',
  settings: 'الإعدادات وحالة النظام',
};

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('trade');
  const [reviewMistakesOnly, setReviewMistakesOnly] = useState<boolean>(false);
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('5m');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [swReady, setSwReady] = useState<boolean>(false);

  const isOnline = useOnlineStatus();
  const store = useTradingStore();
  const { snapshot, reconnect } = usePriceFeed(
    selectedSymbol,
    selectedTimeframe,
    store.state.settings.feedMode,
    store.state.settings.forexProvider,
    store.state.settings.forexApiKey
  );

  useEffect(() => {
    if (snapshot.currentPrice > 0) {
      store.checkRiskTriggers(snapshot.symbol, snapshot.currentPrice);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.symbol, snapshot.currentPrice]);

  useEffect(() => {
    try {
      const updateSW = registerSW({
        immediate: true,
        onOfflineReady() {
          setSwReady(true);
        },
        onNeedRefresh() {
          void updateSW(true);
        },
      });
    } catch {
      // Safe no-op in dev or unsupported WebViews
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      // Ignore cancellation
    } finally {
      setInstallPrompt(null);
    }
  };

  const { unrealizedPnl, totalLockedMargin } = useMemo(() => {
    let pnlSum = 0;
    let marginSum = 0;
    for (const pos of store.state.positions) {
      marginSum += pos.margin;
      const mark = pos.symbol === selectedSymbol ? snapshot.currentPrice : pos.entryPrice;
      pnlSum += calculatePositionPnl(pos, mark).pnl;
    }
    return { unrealizedPnl: pnlSum, totalLockedMargin: marginSum };
  }, [selectedSymbol, snapshot.currentPrice, store.state.positions]);

  const equity = store.state.balance + totalLockedMargin + unrealizedPnl;
  const solvedPuzzlesCount = useMemo(
    () =>
      Object.values(store.state.puzzleAttempts).filter((a) => a.isCorrect).length,
    [store.state.puzzleAttempts]
  );

  return (
    <div className="flex min-h-screen w-full bg-[#090D16] text-slate-100">
      <DesktopSidebar
        activeTab={activeTab}
        onChange={setActiveTab}
        openPositionsCount={store.state.positions.length}
        solvedPuzzlesCount={solvedPuzzlesCount}
        totalPuzzlesCount={TRADING_PUZZLES.length}
        levelInfo={store.levelInfo}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          titleAr={TAB_TITLES[activeTab]}
          equity={equity}
          unrealizedPnl={unrealizedPnl}
          status={snapshot.status}
          reconnectAttempt={snapshot.reconnectAttempt}
          onReconnect={reconnect}
        />

        <PwaInstallBanner
          canInstall={installPrompt !== null && !isStandaloneMode()}
          isOffline={!isOnline}
          onInstall={() => void handleInstallPwa()}
        />

        <main className="flex-1 bottom-nav-spacer lg:pb-8">
          <ErrorBoundary
            key={activeTab}
            scope="section"
            fallbackTitleAr="حدث خطأ في هذه الشاشة"
          >
            {activeTab === 'trade' && (
              <TradePage
                selectedSymbol={selectedSymbol}
                selectedTimeframe={selectedTimeframe}
                onSelectSymbol={setSelectedSymbol}
                onSelectTimeframe={setSelectedTimeframe}
                snapshot={snapshot}
                balance={store.state.balance}
                positions={store.state.positions}
                settings={store.state.settings}
                onUpdateSettings={store.updateSettings}
                onOpenPosition={store.openPosition}
                onClosePosition={(id, price) =>
                  store.closePosition(id, price, 'manual')
                }
                onReconnect={reconnect}
              />
            )}

            {activeTab === 'puzzles' && (
              <PuzzlesPage
                puzzleAttempts={store.state.puzzleAttempts}
                reviewMistakesOnly={reviewMistakesOnly}
                onExitReviewMistakes={() => setReviewMistakesOnly(false)}
                onEnterReviewMistakes={() => setReviewMistakesOnly(true)}
                onSubmitAnswer={store.submitPuzzleAnswer}
              />
            )}

            {activeTab === 'news' && <NewsPage />}

            {activeTab === 'history' && (
              <HistoryPage
                trades={store.state.trades}
                puzzleAttempts={store.state.puzzleAttempts}
                puzzleLog={store.state.puzzleLog}
                levelInfo={store.levelInfo}
                onExportJson={store.exportHistoryJson}
                onStartMistakeReview={() => {
                  setReviewMistakesOnly(true);
                  setActiveTab('puzzles');
                }}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsPage
                settings={store.state.settings}
                snapshot={snapshot}
                isOffline={!isOnline}
                canInstallPwa={installPrompt !== null}
                isStandalone={isStandaloneMode()}
                swReady={swReady}
                onUpdateSettings={store.updateSettings}
                onReconnect={reconnect}
                onInstallPwa={() => void handleInstallPwa()}
                onResetAccount={store.resetAccount}
              />
            )}
          </ErrorBoundary>
        </main>
      </div>

      <BottomNavigation
        activeTab={activeTab}
        onChange={setActiveTab}
        openPositionsCount={store.state.positions.length}
      />

      {store.toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6"
        >
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-xl backdrop-blur-md ${
              store.toast.tone === 'bull'
                ? 'border-emerald-500/35 bg-[#0B1917]/95 text-emerald-300'
                : store.toast.tone === 'bear'
                  ? 'border-rose-500/35 bg-[#1B0E14]/95 text-rose-300'
                  : 'border-slate-700 bg-[#0F1623]/95 text-slate-100'
            }`}
          >
            {store.toast.messageAr}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
