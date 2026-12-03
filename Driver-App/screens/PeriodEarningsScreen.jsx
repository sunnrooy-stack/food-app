import React, { useState, useEffect, useCallback } from 'react';
import { Wallet } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { driverApi } from '@api/driverApi';
import { normalizeEarnings } from '@models/earningsModel';
import { formatCurrency, formatDateTime, formatDistance } from '@utils/formatters';

export default function PeriodEarningsScreen() {
  const [period, setPeriod] = useState('daily');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await driverApi.getEarnings(period);
      setData(normalizeEarnings(res));
    } catch (err) {
      setError(err.message || 'Unable to load earnings');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Earnings Breakdown" subtitle="Daily • Weekly • Monthly" />

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border border-neutral-100">
          {[
            { id: 'daily', label: 'Daily' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'monthly', label: 'Monthly' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                period === tab.id ? 'crimson-gradient text-white shadow-sm' : 'text-neutral-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonCard />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-neutral-400">
                  {period} Total
                </span>
                <span className="font-display font-extrabold text-2xl text-[#B71C1C]">
                  {formatCurrency(data.summary.total_earnings)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-neutral-100 text-center">
                <div>
                  <p className="text-[10px] text-neutral-400 uppercase font-bold">Trips</p>
                  <p className="font-bold text-sm text-[#171717]">{data.summary.deliveries}</p>
                </div>
                <div>
                  <p className="text-[10px] text-neutral-400 uppercase font-bold">Distance Bonus</p>
                  <p className="font-bold text-sm text-[#171717]">{formatCurrency(data.summary.distance_bonus)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-neutral-400 uppercase font-bold">Incentives</p>
                  <p className="font-bold text-sm text-emerald-700">{formatCurrency(data.summary.incentives)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display font-bold text-sm text-[#171717] px-1">
                Per-Order Earnings ({data.orders.length})
              </h3>
              {data.orders.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title={`No ${period} earnings yet`}
                  description="Complete deliveries to see per-order payout breakdowns here."
                />
              ) : (
                data.orders.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl p-4 border border-neutral-100 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#171717] truncate">
                        {item.restaurant_name}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        {item.order_number} • {formatDistance(item.distance_km)} • {formatDateTime(item.created_at)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display font-extrabold text-sm text-[#B71C1C]">
                        +{formatCurrency(item.total_earning)}
                      </p>
                      <span className="text-[10px] font-bold text-emerald-700">{item.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

