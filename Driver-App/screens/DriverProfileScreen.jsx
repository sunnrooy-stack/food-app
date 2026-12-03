import React from 'react';
import {
  ShieldCheck,
  Bike,
  Wallet,
  Bell,
  HelpCircle,
  Settings,
  LogOut,
  ChevronRight,
  Power,
  Flame,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import BottomNav from '@components/BottomNav';
import StatusPill from '@components/StatusPill';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { SCREENS } from '@utils/constants';
import { formatPhone } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function DriverProfileScreen() {
  const { driver, logout } = useDriverAuth();
  const { unreadNotifications } = useOrderRequests();
  const { showToast } = useNetworkStatus();
  const { navigate, resetTo } = useNavigation();

  const handleLogout = () => {
    logout();
    showToast('Signed out of Partner account', 'info');
    resetTo(SCREENS.MOBILE_LOGIN);
  };

  const rows = [
    {
      icon: ShieldCheck,
      label: 'KYC & Documents',
      sub: `Status: ${driver?.kyc_status || 'PENDING'}`,
      screen: SCREENS.KYC_VERIFICATION,
    },
    {
      icon: Bike,
      label: 'Vehicle & Licence Details',
      sub: driver?.vehicle_number || 'Add vehicle registration',
      screen: SCREENS.VEHICLE_DETAILS,
    },
    {
      icon: Power,
      label: 'Admin Approval & Availability',
      sub: driver?.is_online ? 'Online' : 'Offline',
      screen: SCREENS.ADMIN_APPROVAL_STATUS,
    },
    {
      icon: Wallet,
      label: 'Payouts & Bank History',
      sub: 'Settlements & instant transfers',
      screen: SCREENS.PAYMENT_HISTORY,
    },
    {
      icon: Flame,
      label: 'Incentives & Bonuses',
      sub: 'Daily & weekly bonus targets',
      screen: SCREENS.INCENTIVES_BONUSES,
    },
    {
      icon: Bell,
      label: 'Notifications',
      sub: unreadNotifications > 0 ? `${unreadNotifications} unread` : 'All alerts',
      badge: unreadNotifications,
      screen: SCREENS.NOTIFICATIONS,
    },
    {
      icon: HelpCircle,
      label: 'Support & Help',
      sub: 'FAQs & partner care',
      screen: SCREENS.SUPPORT_HELP,
    },
    {
      icon: Settings,
      label: 'App Settings',
      sub: 'Navigation, alerts & language',
      screen: SCREENS.SETTINGS,
    },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader title="Partner Profile" />

      <div className="p-4 space-y-4">
        <div className="crimson-gradient text-white rounded-3xl p-5 shadow-lg shadow-[#E53935]/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center font-display font-extrabold text-2xl shrink-0">
              {driver?.full_name?.[0]?.toUpperCase() || 'D'}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-lg truncate">{driver?.full_name}</h2>
              <p className="text-xs text-red-100">{formatPhone(driver?.phone)}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <StatusPill status={driver?.kyc_status} />
                <span className="text-[11px] font-bold text-red-100">
                  ★ {driver?.rating || 4.9} • {driver?.total_deliveries || 0} trips
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-neutral-100 divide-y divide-neutral-100 overflow-hidden shadow-xs">
          {rows.map((r) => {
            const Icon = r.icon;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => navigate(r.screen)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-[#171717]">{r.label}</p>
                    <p className="text-xs text-neutral-500 truncate">{r.sub}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {r.badge > 0 && (
                    <span className="crimson-gradient text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                      {r.badge}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full bg-white border border-red-200 text-[#B71C1C] font-bold text-sm py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-50 transition"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      <BottomNav />
    </div>
  );
}

