import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Bike,
  ShieldCheck,
  Store,
  UtensilsCrossed,
  Users,
  Wallet,
  MapPinned,
  Tag,
  BellRing,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Wifi,
} from 'lucide-react';
import adminLogo from '@assets/admin-logo.svg';
import { PAGES } from '@utils/constants';
import { useAdminAuth } from '@hooks/useAdminAuth';

const NAV_ITEMS = [
  { id: PAGES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { id: PAGES.ORDERS, label: 'Orders', icon: ShoppingBag },
  { id: PAGES.DRIVERS, label: 'Drivers', icon: Bike },
  { id: PAGES.DRIVER_KYC, label: 'Driver KYC', icon: ShieldCheck },
  { id: PAGES.RESTAURANTS, label: 'Restaurants', icon: Store },
  { id: PAGES.FOOD_MENU, label: 'Food & Menu', icon: UtensilsCrossed },
  { id: PAGES.CUSTOMERS, label: 'Customers', icon: Users },
  { id: PAGES.FINANCE, label: 'Payments & Finance', icon: Wallet },
  { id: PAGES.LIVE_MAP, label: 'Live Map', icon: MapPinned },
  { id: PAGES.PROMOTIONS, label: 'Incentives & Promos', icon: Tag },
  { id: PAGES.SUPPORT_NOTIFICATIONS, label: 'Support & Alerts', icon: BellRing },
  { id: PAGES.REPORTS, label: 'Reports & CSV', icon: BarChart3 },
  { id: PAGES.SETTINGS, label: 'System Settings', icon: Settings },
];

export default function DashboardLayout({ activePage, onNavigate, socketOnline, children }) {
  const { admin, logout } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentItem = NAV_ITEMS.find((i) => i.id === activePage) || NAV_ITEMS[0];

  const handleSelect = (id) => {
    onNavigate(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F8] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-neutral-200/80 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={adminLogo} alt="CrimsonBite" className="w-9 h-9 rounded-xl shadow-sm" />
            <div>
              <h1 className="font-display font-extrabold text-base text-[#171717] leading-tight">
                Crimson<span className="text-[#E53935]">Admin</span>
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Enterprise Suite
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-neutral-100 text-neutral-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'crimson-gradient text-white shadow-md shadow-[#E53935]/20'
                    : 'text-neutral-600 hover:bg-red-50/60 hover:text-[#B71C1C]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-neutral-100 space-y-2">
          <div className="bg-neutral-50 rounded-2xl p-3 border border-neutral-100">
            <p className="font-display font-bold text-xs text-[#171717] truncate">{admin?.name}</p>
            <p className="text-[11px] text-neutral-500 truncate">{admin?.email}</p>
            <span className="inline-block mt-1.5 text-[10px] font-extrabold uppercase tracking-wider bg-red-50 text-[#B71C1C] px-2 py-0.5 rounded-full">
              {admin?.role?.replace('_', ' ')}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full py-2.5 px-3 rounded-xl border border-red-200 text-[#B71C1C] hover:bg-red-50 font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" /> Secure Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80 px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl bg-neutral-100 text-[#171717]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-lg text-[#171717] truncate">
                {currentItem.label}
              </h2>
              <p className="text-xs text-neutral-500 hidden sm:block">
                Real-time operations control across Customer App & Driver Fleet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                socketOnline
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              {socketOnline ? 'LIVE SYNC' : 'CONNECTING'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-7 max-w-[1440px] w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}

