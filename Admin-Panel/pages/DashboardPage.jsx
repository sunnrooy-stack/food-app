import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Wallet,
  Users,
  Bike,
  Store,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Activity,
  RefreshCw,
} from 'lucide-react';
import KpiCard from '@components/KpiCard';
import StatusBadge from '@components/StatusBadge';
import RevenueChart from '@components/RevenueChart';
import { adminApi } from '@api/adminApi';
import { getAdminSocket } from '@services/socket';
import { PAGES } from '@utils/constants';
import { formatCurrency, formatDateTime } from '@utils/formatters';

export default function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [integrations, setIntegrations] = useState(null);
  const [chartTab, setChartTab] = useState('daily');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getDashboard();
      setData(res.dashboard);
      if (res.integrations) setIntegrations(res.integrations);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const sock = getAdminSocket();
    const refresh = () => load();
    const events = [
      'connect',
      'admin:new_order',
      'admin:order_updated',
      'admin:new_customer',
      'admin:new_driver',
      'admin:new_restaurant',
      'admin:payment_updated',
      'admin:kyc_submitted',
      'admin:kyc_updated',
    ];
    events.forEach((ev) => sock.on(ev, refresh));
    return () => events.forEach((ev) => sock.off(ev, refresh));
  }, [load]);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
        ))}
      </div>
    );
  }

  const k = data?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-base text-[#171717]">Real-Time Platform Overview</h3>
          <p className="text-xs text-neutral-500">Live database metrics across orders, fleet, restaurants & customers</p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-bold hover:border-[#E53935] transition"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#E53935]" /> Refresh
        </button>
      </div>

      {/* All 13 Required KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          highlight
          title="Total Revenue"
          value={formatCurrency(k.totalRevenue)}
          subtitle={`Today's Revenue: ${formatCurrency(k.todayRevenue)}`}
          icon={Wallet}
          onClick={() => onNavigate(PAGES.FINANCE)}
        />
        <KpiCard
          title="Total Orders"
          value={k.totalOrders}
          subtitle={`Today: ${k.todayOrders} • Completed: ${k.completedOrders}`}
          icon={ShoppingBag}
          onClick={() => onNavigate(PAGES.ORDERS)}
        />
        <KpiCard
          title="Total Customers"
          value={k.totalCustomers}
          subtitle="Registered consumer accounts"
          icon={Users}
          onClick={() => onNavigate(PAGES.CUSTOMERS)}
        />
        <KpiCard
          title="Active Drivers"
          value={k.activeDrivers}
          subtitle={`Online: ${k.onlineDrivers} • Offline: ${k.offlineDrivers}`}
          icon={Bike}
          onClick={() => onNavigate(PAGES.DRIVERS)}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Total Restaurants"
          value={k.totalRestaurants}
          icon={Store}
          onClick={() => onNavigate(PAGES.RESTAURANTS)}
        />
        <KpiCard
          title="Pending Restaurants"
          value={k.pendingRestaurantApprovals}
          icon={Store}
          onClick={() => onNavigate(PAGES.RESTAURANTS)}
        />
        <KpiCard
          title="Pending Driver KYC"
          value={k.pendingDriverKyc}
          icon={ShieldAlert}
          onClick={() => onNavigate(PAGES.DRIVER_KYC)}
        />
        <KpiCard
          title="Completed Orders"
          value={k.completedOrders}
          icon={CheckCircle2}
          onClick={() => onNavigate(PAGES.ORDERS)}
        />
        <KpiCard
          title="Cancelled Orders"
          value={k.cancelledOrders}
          icon={XCircle}
          onClick={() => onNavigate(PAGES.ORDERS)}
        />
      </div>

      {/* Charts + Live Delivery Monitoring */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2">
            {['daily', 'monthly'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setChartTab(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition ${
                  chartTab === tab
                    ? 'crimson-gradient text-white shadow-sm'
                    : 'bg-white border border-neutral-200 text-neutral-600'
                }`}
              >
                {tab} Report
              </button>
            ))}
          </div>
          <RevenueChart
            data={data?.charts?.[chartTab] || []}
            title={chartTab === 'daily' ? 'Daily Revenue & Order Trends (Last 7 Days)' : 'Monthly Revenue Analytics'}
          />
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#171717] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#E53935]" /> Live Delivery Monitoring
            </h3>
            <button
              type="button"
              onClick={() => onNavigate(PAGES.LIVE_MAP)}
              className="text-xs font-bold text-[#E53935]"
            >
              Open Map →
            </button>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {data?.activeDeliveries?.length === 0 ? (
              <p className="text-xs text-neutral-400 py-8 text-center">No active deliveries right now.</p>
            ) : (
              data?.activeDeliveries?.map((d) => (
                <div key={d.id} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs text-[#171717]">{d.order_number}</span>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="text-xs font-semibold text-neutral-700 truncate">{d.restaurant_name}</p>
                  <p className="text-[11px] text-neutral-500 truncate">
                    Driver: {d.driver_name || 'Awaiting assignment'} • ETA {d.eta_minutes}m
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders & Audit Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#171717]">Recent Orders</h3>
            <button
              type="button"
              onClick={() => onNavigate(PAGES.ORDERS)}
              className="text-xs font-bold text-[#E53935]"
            >
              Manage All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data?.recentOrders?.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#171717]">{o.order_number}</td>
                    <td className="px-4 py-3">{o.customer_name}</td>
                    <td className="px-4 py-3">{o.restaurant_name}</td>
                    <td className="px-4 py-3 font-bold text-[#B71C1C]">{formatCurrency(o.total_amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
                {!data?.recentOrders?.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-neutral-400">
                      No orders placed yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs space-y-3">
          <h3 className="font-display font-bold text-sm text-[#171717]">Recent Admin Activities</h3>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {data?.recentActivities?.map((a) => (
              <div key={a.id} className="text-xs p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
                <p className="font-bold text-[#171717]">{a.action.replace(/_/g, ' ')}</p>
                <p className="text-[11px] text-neutral-500 truncate">
                  {a.entity_type} #{a.entity_id} • {a.admin_email}
                </p>
                <p className="text-[10px] text-neutral-400 mt-0.5">{formatDateTime(a.created_at)}</p>
              </div>
            ))}
            {!data?.recentActivities?.length && (
              <p className="text-xs text-neutral-400 py-6 text-center">No admin activity logs yet.</p>
            )}
          </div>
        </div>
      </div>

      {integrations && (
        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-xs space-y-3">
          <h3 className="font-display font-bold text-sm text-[#171717]">Third-Party Service Status</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {Object.entries(integrations).map(([key, info]) => (
              <div key={key} className="p-3 rounded-xl border border-neutral-100 bg-neutral-50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-[#171717] capitalize">{key}</p>
                  <p className="text-[10px] text-neutral-500 truncate">{info.detail}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${info.configured ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                  {info.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

