import React from 'react';
import { Home, Search, ReceiptText, User } from 'lucide-react';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const TABS = [
  { id: SCREENS.HOME, label: 'Home', icon: Home },
  { id: SCREENS.SEARCH, label: 'Search', icon: Search },
  { id: SCREENS.ORDER_HISTORY, label: 'Orders', icon: ReceiptText },
  { id: SCREENS.PROFILE, label: 'Profile', icon: User },
];

export default function BottomNav() {
  const { screen, navigate } = useNavigation();

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-white/95 backdrop-blur-lg border-t border-neutral-100 shadow-[0_-6px_24px_rgba(0,0,0,0.06)] px-3 py-2"
    >
      <div className="grid grid-cols-4 gap-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all duration-200 ${
                active
                  ? 'text-[#E53935] bg-red-50/80'
                  : 'text-neutral-500 hover:text-[#171717]'
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform duration-200 ${active ? 'scale-110 stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className={`text-[11px] mt-0.5 font-medium ${active ? 'font-bold text-[#B71C1C]' : ''}`}>
                {tab.label}
              </span>
              {active && (
                <span className="absolute -top-2 w-6 h-1 rounded-full crimson-gradient" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

