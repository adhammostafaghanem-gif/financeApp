import type { ReactNode } from 'react';
import {
  Home,
  List,
  PiggyBank,
  Plus,
  Settings,
} from 'lucide-react';
import type { TabId } from '../types/finance';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onQuickAdd: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'activity', label: 'Activity', icon: List },
  { id: 'goals', label: 'Goals', icon: PiggyBank },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<TabId, string> = {
  home: 'Adham Finance',
  activity: 'Activity',
  goals: 'Savings Goals',
  settings: 'Settings',
};

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickAdd,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-[#101B19] text-[#F0F7F1] flex">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 bg-[#17231F] border-r border-[#30453B] px-4 py-6 z-30">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="text-left px-2 mb-6 whitespace-nowrap shrink-0"
        >
          <span className="text-lg font-bold font-display tracking-tight text-[#F0F7F1]">
            Adham Finance
          </span>
        </button>

        <button
          type="button"
          onClick={onQuickAdd}
          className="w-full min-h-[48px] px-4 mb-6 rounded-xl bg-[#69D99D] text-[#101B19] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#7de0ab] active:scale-[0.98] transition-all whitespace-nowrap"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          New Entry
        </button>

        <nav className="space-y-1 flex-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#253831] text-[#69D99D]'
                    : 'text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#1C2C27]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.85} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <p className="px-2 pt-4 text-xs text-[#A7B7AE]/75">
          Local device storage only
        </p>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        {/* Compact Mobile Top Bar (48px + safe area) */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#101B19]/95 backdrop-blur-sm border-b border-[#30453B]/70 pt-safe">
          <div className="h-12 px-4 flex items-center justify-between gap-4">
            <h1 className="text-[17px] font-bold font-display tracking-tight text-[#F0F7F1] truncate whitespace-nowrap">
              {PAGE_TITLES[activeTab]}
            </h1>
            {activeTab !== 'home' && (
              <button
                type="button"
                onClick={onQuickAdd}
                className="min-w-[40px] min-h-[40px] -mr-2 inline-flex items-center justify-center rounded-xl text-[#69D99D] hover:bg-[#1C2C27] transition-colors"
                aria-label="Add transaction"
              >
                <Plus className="w-5 h-5" strokeWidth={2.4} />
              </button>
            )}
          </div>
        </header>

        {/* Desktop Page Header */}
        <header className="hidden lg:flex items-center justify-between px-8 pt-7 pb-2 max-w-5xl w-full mx-auto">
          <h1 className="text-2xl font-bold font-display tracking-tight text-[#F0F7F1]">
            {activeTab === 'home' ? 'Overview' : PAGE_TITLES[activeTab]}
          </h1>
        </header>

        {/* Main Scrollable Content */}
        <main
          className="flex-1 w-full max-w-5xl mx-auto px-4 pt-4 lg:px-8 lg:pt-4 lg:pb-10"
          style={{
            paddingBottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (64px + safe area) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#17231F]/98 backdrop-blur-sm border-t border-[#30453B] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {/* Home */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'home' ? 'text-[#69D99D]' : 'text-[#A7B7AE]'
            }`}
          >
            <Home className="w-[21px] h-[21px]" strokeWidth={activeTab === 'home' ? 2.2 : 1.75} />
            <span className="text-[10px] font-medium leading-none">Home</span>
          </button>

          {/* Activity */}
          <button
            type="button"
            onClick={() => onSelectTab('activity')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'activity' ? 'text-[#69D99D]' : 'text-[#A7B7AE]'
            }`}
          >
            <List className="w-[21px] h-[21px]" strokeWidth={activeTab === 'activity' ? 2.2 : 1.75} />
            <span className="text-[10px] font-medium leading-none">Activity</span>
          </button>

          {/* Prominent Center Quick-Add Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onQuickAdd}
              className="w-12 h-12 rounded-2xl bg-[#69D99D] text-[#101B19] inline-flex items-center justify-center hover:bg-[#7de0ab] active:scale-95 transition-transform shadow-md shadow-black/25"
              aria-label="Add transaction"
            >
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </button>
          </div>

          {/* Goals */}
          <button
            type="button"
            onClick={() => onSelectTab('goals')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'goals' ? 'text-[#69D99D]' : 'text-[#A7B7AE]'
            }`}
          >
            <PiggyBank className="w-[21px] h-[21px]" strokeWidth={activeTab === 'goals' ? 2.2 : 1.75} />
            <span className="text-[10px] font-medium leading-none">Goals</span>
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'settings' ? 'text-[#69D99D]' : 'text-[#A7B7AE]'
            }`}
          >
            <Settings className="w-[21px] h-[21px]" strokeWidth={activeTab === 'settings' ? 2.2 : 1.75} />
            <span className="text-[10px] font-medium leading-none">Settings</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
