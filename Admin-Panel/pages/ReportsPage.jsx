import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { adminApi } from '@api/adminApi';
import { exportToCsv } from '@services/exportService';
import { formatCurrency } from '@utils/formatters';

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [tab, setTab] = useState('daily');

  useEffect(() => {
    adminApi.getReports().then((res) => setReports(res.reports));
  }, []);

  if (!reports) return <div className="text-xs text-neutral-400">Loading analytics reports...</div>;

  const revenueRows = reports[tab] || [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {['daily', 'monthly', 'annual'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize ${
                  tab === t ? 'crimson-gradient text-white' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {t} Revenue
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => exportToCsv(`crimsonbite_${tab}_revenue.csv`, revenueRows)}
            className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-2.5">Period</th>
                <th className="px-4 py-2.5">Orders</th>
                <th className="px-4 py-2.5">Cancelled</th>
                <th className="px-4 py-2.5">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {revenueRows.map((r) => (
                <tr key={r.period}>
                  <td className="px-4 py-2.5 font-mono font-bold">{r.period}</td>
                  <td className="px-4 py-2.5">{r.orders}</td>
                  <td className="px-4 py-2.5">{r.cancelled || 0}</td>
                  <td className="px-4 py-2.5 font-extrabold text-[#B71C1C]">{formatCurrency(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">Most Popular Restaurants</h3>
            <button
              type="button"
              onClick={() => exportToCsv('top_restaurants.csv', reports.topRestaurants)}
              className="text-xs font-bold text-[#E53935] inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
          <div className="divide-y divide-neutral-100 text-xs">
            {reports.topRestaurants.map((r) => (
              <div key={r.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-bold">{r.name}</p>
                  <p className="text-neutral-500">{r.total_orders} orders • ★ {r.rating}</p>
                </div>
                <span className="font-extrabold text-[#B71C1C]">{formatCurrency(r.revenue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">Driver Performance</h3>
            <button
              type="button"
              onClick={() => exportToCsv('driver_performance.csv', reports.driverPerformance)}
              className="text-xs font-bold text-[#E53935] inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
          <div className="divide-y divide-neutral-100 text-xs">
            {reports.driverPerformance.map((d) => (
              <div key={d.id} className="py-2.5 flex justify-between">
                <div>
                  <p className="font-bold">{d.full_name}</p>
                  <p className="text-neutral-500">{d.total_deliveries} trips • ★ {d.rating}</p>
                </div>
                <span className="font-extrabold text-[#171717]">{formatCurrency(d.total_earnings)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

