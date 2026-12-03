import React from 'react';
import {
  Bell,
  Wallet,
  Bike,
  Flame,
  Navigation,
  ChevronRight,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import OnlineSwitch from '@components/OnlineSwitch';
import StatCard from '@components/StatCard';
import BottomNav from '@components/BottomNav';
import SkeletonCard from '@components/SkeletonCard';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { SCREENS } from '@utils/constants';
import { formatCurrency, formatDistance } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function DriverHomeDashboardScreen() {
  const { driver } = useDriverAuth();
  const {
    dashboard,
    activeOrder,
    incomingRequests,
    unreadNotifications,
    loadingDashboard,
  } = useOrderRequests();
  const { navigate } = useNavigation();

  const today = {
    earnings: dashboard?.todayEarnings ?? dashboard?.today?.earnings ?? 0,
    deliveries: dashboard?.todayDeliveries ?? dashboard?.today?.deliveries ?? 0,
    incentives: dashboard?.todayIncentives ?? dashboard?.today?.incentives ?? 0,
    distance_km: dashboard?.todayDistanceKm ?? dashboard?.today?.distance_km ?? 0,
  };
  const weekly = dashboard?.weeklyPerformance || [];
  const maxWeeklyEarning = Math.max(100, ...weekly.map((w) => Number(w.earnings) || 0));

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      {/* Top Partner Header */}
      <div className="crimson-gradient text-white px-4 pt-5 pb-6 rounded-b-[32px] shadow-lg shadow-[#E53935]/20">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(SCREENS.DRIVER_PROFILE)}
            className="flex items-center gap-3 text-left min-w-0"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center font-display font-extrabold text-lg shrink-0">
              {driver?.full_name?.[0]?.toUpperCase() || 'D'}
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-base truncate uppercase">
                {driver?.full_name || 'Delivery Partner'}
              </h1>
              <p className="text-[11px] text-red-100 truncate">
                {driver?.city} • ★ {driver?.rating || 4.9}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <OnlineSwitch compact />
            <button
              type="button"
              onClick={() => navigate(SCREENS.NOTIFICATIONS)}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-white text-[#B71C1C] text-[10px] font-extrabold flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 space-y-4">
        {/* Online/Offline Switch Card */}
        <OnlineSwitch />

        {/* Active Delivery Card */}
        {activeOrder && (
          <button
            type="button"
            onClick={() =>
              navigate(
                activeOrder.status === 'OUT_FOR_DELIVERY'
                  ? SCREENS.CUSTOMER_DELIVERY_LOCATION
                  : SCREENS.PICKUP_LOCATION,
                { orderId: activeOrder.id }
              )
            }
            className="w-full bg-[#171717] text-white rounded-3xl p-4 shadow-lg flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl crimson-gradient flex items-center justify-center shrink-0">
                <Bike className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">
                  Active Delivery • {activeOrder.status.replace(/_/g, ' ')}
                </span>
                <h3 className="font-display font-bold text-sm truncate mt-0.5">
                  {activeOrder.restaurant_name} → {activeOrder.customer_name}
                </h3>
                <p className="text-xs text-neutral-400">
                  Order {activeOrder.order_number} • Earn {formatCurrency(activeOrder.driver_earning)}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-red-400 shrink-0" />
          </button>
        )}

        {/* Today's KPI Grid */}
        {loadingDashboard && !dashboard ? (
          <div className="grid grid-cols-2 gap-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              highlight
              icon={Wallet}
              label="Today's Earnings"
              value={formatCurrency(today.earnings)}
              sublabel="Tap for breakdown"
              onClick={() => navigate(SCREENS.EARNINGS_DASHBOARD)}
            />
            <StatCard
              icon={Bike}
              label="Completed Trips"
              value={String(today.deliveries)}
              sublabel={`${driver?.total_deliveries || 0} lifetime trips`}
              onClick={() => navigate(SCREENS.DELIVERY_HISTORY)}
            />
            <StatCard
              icon={Flame}
              label="Today's Incentives"
              value={formatCurrency(today.incentives)}
              sublabel="View bonus targets"
              onClick={() => navigate(SCREENS.INCENTIVES_BONUSES)}
            />
            <StatCard
              icon={Navigation}
              label="Total Distance"
              value={formatDistance(today.distance_km)}
              sublabel="Today's route"
              onClick={() => navigate(SCREENS.ONLINE_OFFLINE_TOGGLE)}
            />
          </div>
        )}

        {/* Incoming Delivery Requests Section */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-extrabold text-sm text-[#171717] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#E53935]" />
              Delivery Requests ({incomingRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => navigate(SCREENS.NEW_DELIVERY_REQUEST)}
              className="text-xs font-bold text-[#E53935]"
            >
              View All
            </button>
          </div>

          {!driver?.is_online ? (
            <p className="text-xs text-neutral-500 py-2">
              You are currently offline. Switch Online above to start receiving real delivery requests.
            </p>
          ) : incomingRequests.length === 0 ? (
            <div className="py-4 text-center space-y-1">
              <p className="text-xs font-semibold text-neutral-600">
                No delivery requests available yet
              </p>
              <p className="text-[11px] text-neutral-400">
                Stay online — new customer orders stream here live via Socket.IO.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {incomingRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => navigate(SCREENS.ACCEPT_REJECT_ORDER, { request: req })}
                  className="w-full text-left p-3.5 rounded-2xl bg-red-50/50 border border-red-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-[#171717] truncate">
                      {req.restaurant_name}
                    </p>
                    <p className="text-xs text-neutral-600 truncate">
                      {formatDistance(req.distance_km)} • {req.payment_method}
                    </p>
                  </div>
                  <span className="crimson-gradient text-white text-xs font-extrabold px-3 py-1.5 rounded-xl shrink-0">
                    {formatCurrency(req.driver_earning)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Weekly Performance */}
        <div className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-extrabold text-sm text-[#171717] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#E53935]" />
              Weekly Performance
            </h2>
            <button
              type="button"
              onClick={() => navigate(SCREENS.PERIOD_EARNINGS)}
              className="text-xs font-bold text-[#E53935]"
            >
              Details
            </button>
          </div>

          {weekly.length === 0 ? (
            <p className="text-xs text-neutral-500 py-2">
              Complete deliveries this week to visualize your daily earnings trend.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-24 pt-2">
              {weekly.map((w) => {
                const pct = Math.max(15, Math.round((Number(w.earnings) / maxWeeklyEarning) * 100));
                return (
                  <div key={w.day} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-[#B71C1C]">₹{w.earnings}</span>
                    <div className="w-full bg-red-50 rounded-t-xl h-14 flex items-end overflow-hidden">
                      <div
                        className="w-full crimson-gradient rounded-t-xl transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-neutral-500 font-medium">
                      {w.day.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}

