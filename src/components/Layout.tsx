import React from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  ChefHat,
  ReceiptText,
  UtensilsCrossed,
} from 'lucide-react';
import type { NavTab } from '../types';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  cartCount: number;
  upcomingPakwanCount: number;
  pendingBillsCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'pos', label: 'New Bill (POS)', shortLabel: 'New Bill', icon: ShoppingBag },
  { id: 'pakwan', label: 'Pakwan Bookings', shortLabel: 'Pakwan', icon: ChefHat },
  { id: 'ledgers', label: 'Bills & Ledgers', shortLabel: 'Ledgers', icon: ReceiptText },
  { id: 'menu', label: 'Menu & Custom Items', shortLabel: 'Menu', icon: UtensilsCrossed },
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  cartCount,
  upcomingPakwanCount,
  pendingBillsCount,
  children,
}) => {
  const getBadge = (id: NavTab) => {
    if (id === 'pos' && cartCount > 0) return { count: cartCount, color: 'bg-[#D9821B] text-white' };
    if (id === 'pakwan' && upcomingPakwanCount > 0)
      return { count: upcomingPakwanCount, color: 'bg-emerald-600 text-white' };
    if (id === 'ledgers' && pendingBillsCount > 0)
      return { count: pendingBillsCount, color: 'bg-rose-600 text-white' };
    return null;
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F4F0] text-[#1A1A1D]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 bg-[#1A1A1D] text-white shadow-2xl z-30 no-print">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <img
              src="/zauq-logo.jpg"
              alt="Zauq Logo"
              className="w-14 h-14 rounded-xl object-cover border border-[#D9821B]/50 shadow-md bg-black shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight text-white leading-tight">
                Zauq — Biryani &amp; Catering Center
              </h1>
              <p className="text-[11px] font-medium text-[#D9821B] mt-0.5 truncate">
                Biryani &amp; Catering Center for Aala Zauq
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = getBadge(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl font-semibold text-sm transition-all cursor-pointer ${
                  active
                    ? 'bg-[#D9821B] text-white shadow-lg shadow-[#D9821B]/25'
                    : 'text-zinc-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badge && (
                  <span
                    className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                      active ? 'bg-white text-[#1A1A1D]' : badge.color
                    }`}
                  >
                    {badge.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-zinc-400">
          <div className="flex items-center justify-between">
            <span>Unlimited Daily Sales</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Ready
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Top Brand Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-gradient-to-r from-[#141416] via-[#1A1A1D] to-[#232328] text-white px-4 pt-[max(0.65rem,env(safe-area-inset-top))] pb-3 shadow-lg border-b border-white/10 no-print">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <img
                src="/zauq-logo.jpg"
                alt="Zauq Logo"
                className="w-11 h-11 rounded-2xl object-cover border-2 border-[#D9821B]/70 bg-black shadow-md"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#1A1A1D]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[15px] font-extrabold tracking-tight text-white truncate leading-tight">
                Zauq — Biryani &amp; Catering
              </h1>
              <p className="text-[11px] text-[#F59E0B] font-semibold truncate mt-0.5">
                Biryani &amp; Catering Center for Aala Zauq
              </p>
            </div>
          </div>
          <button
            onClick={() => onTabChange('pos')}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#D9821B] to-[#E6932B] active:scale-95 text-white text-xs font-extrabold shadow-md shadow-[#D9821B]/30 cursor-pointer transition-transform"
          >
            + New Bill
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-72 pb-28 lg:pb-8 min-w-0">
        <div className="max-w-7xl mx-auto p-3.5 sm:p-5 lg:p-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#141416]/95 backdrop-blur-md border-t border-white/10 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.28)] no-print">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = getBadge(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all active:scale-95 cursor-pointer ${
                  active
                    ? 'text-[#F59E0B] bg-white/10 shadow-inner'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {active && (
                  <span className="absolute top-0.5 w-6 h-0.5 rounded-full bg-[#D9821B]" />
                )}
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                  {badge && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center text-[10px] font-extrabold rounded-full shadow ${badge.color}`}
                    >
                      {badge.count}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-extrabold mt-1 leading-none truncate max-w-full">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
