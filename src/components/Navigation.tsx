import {
  CandlestickChart,
  History,
  Newspaper,
  Puzzle,
  Settings,
} from 'lucide-react';
import type { AppTab } from '../types/trading';
import type { LevelInfo } from '../hooks/useTradingStore';

interface NavItem {
  id: AppTab;
  labelAr: string;
  descriptionAr: string;
  Icon: typeof CandlestickChart;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'trade',
    labelAr: 'التداول',
    descriptionAr: 'محاكي وإشارات',
    Icon: CandlestickChart,
  },
  {
    id: 'puzzles',
    labelAr: 'الألغاز',
    descriptionAr: 'تعمل دون إنترنت',
    Icon: Puzzle,
  },
  {
    id: 'news',
    labelAr: 'الأخبار',
    descriptionAr: 'المفكرة الاقتصادية',
    Icon: Newspaper,
  },
  {
    id: 'history',
    labelAr: 'السجل',
    descriptionAr: 'الأداء والصفقات',
    Icon: History,
  },
  {
    id: 'settings',
    labelAr: 'الإعدادات',
    descriptionAr: 'API و PWA',
    Icon: Settings,
  },
];

interface NavigationProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  openPositionsCount: number;
  solvedPuzzlesCount: number;
  totalPuzzlesCount: number;
  levelInfo: LevelInfo;
}

export function BottomNavigation({
  activeTab,
  onChange,
  openPositionsCount,
}: Pick<NavigationProps, 'activeTab' | 'onChange' | 'openPositionsCount'>) {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/90 bg-[#0B111E]/95 backdrop-blur-lg pb-safe lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
        {NAV_ITEMS.map(({ id, labelAr, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              id={`nav-mobile-${id}`}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 transition active:scale-95 ${
                isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} />
                {id === 'trade' && openPositionsCount > 0 && (
                  <span className="num absolute -top-1.5 -left-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950">
                    {openPositionsCount}
                  </span>
                )}
              </span>
              <span className={`text-[10px] leading-none sm:text-[11px] ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {labelAr}
              </span>
              {isActive && (
                <span className="absolute top-0 h-0.5 w-7 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function DesktopSidebar({
  activeTab,
  onChange,
  openPositionsCount,
  solvedPuzzlesCount,
  totalPuzzlesCount,
  levelInfo,
}: NavigationProps) {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-l lg:border-slate-800/80 lg:bg-[#0B111E] lg:p-4">
      <div className="mb-6 flex items-center gap-3 px-2 pt-1">
        <img
          src="./icons/icon-192x192.png"
          alt="شعار لعبة التداول"
          className="h-10 w-10 rounded-xl border border-slate-700/60 object-cover"
        />
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-slate-100">لعبة التداول</p>
          <p className="truncate text-[11px] text-slate-400">محاكي وتحديات احترافية</p>
        </div>
      </div>

      <nav aria-label="القائمة الجانبية" className="flex flex-1 flex-col gap-1.5">
        {NAV_ITEMS.map(({ id, labelAr, descriptionAr, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              id={`nav-desktop-${id}`}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-right transition ${
                isActive
                  ? 'border border-emerald-500/20 bg-emerald-500/12 text-emerald-400'
                  : 'border border-transparent text-slate-300 hover:bg-slate-800/50 hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                <span>
                  <span className="block text-sm font-semibold">{labelAr}</span>
                  <span className="block text-[11px] text-slate-400">{descriptionAr}</span>
                </span>
              </span>

              {id === 'trade' && openPositionsCount > 0 && (
                <span className="num rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  {openPositionsCount}
                </span>
              )}
              {id === 'puzzles' && (
                <span className="num text-[11px] text-slate-400">
                  {solvedPuzzlesCount}/{totalPuzzlesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-4 rounded-2xl border border-slate-800/80 bg-[#0F1623] p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">{levelInfo.titleAr}</span>
          <span className="num rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
            LV {levelInfo.level}
          </span>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-500"
            style={{ width: `${levelInfo.progressPercent}%` }}
          />
        </div>
        <p className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
          <span>نقاط الخبرة</span>
          <span className="num text-slate-300">
            {levelInfo.currentXp} / {levelInfo.nextLevelXp} XP
          </span>
        </p>
      </div>
    </aside>
  );
}
