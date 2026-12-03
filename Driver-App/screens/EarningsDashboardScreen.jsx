import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, TrendingUp, Landmark, Flame, ChevronRight, Bike } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import BottomNav from '@components/BottomNav';
import StatCard from '@components/StatCard';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import { driverApi } from '@api/driverApi';
import { normalizeEarnings } from '@models/earningsModel';
import { SCREENS } from '@utils/constants';
import { formatCurrency, formatDistance } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function EarningsDashboardScreen() {
  const { navigate } = useNavigation();
  const [data, setData] = useState(null);
  const [payouts, setPayouts] = useState({ pendingSettlement: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [eRes, pRes] = await Promise.all([
        driverApi.getEarnings('weekly'),
        driverApi.getPayouts(),
      ]);
      setData(normalizeEarnings(eRes));
      setPayouts(pRes);
    } catch (err) {
      setError(err.message || 'Could not load earnings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader title="Earnings Dashboard" subtitle="Track trips, bonuses & payouts" />

      <div className="p-4 space-y-4">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="crimson-gradient text-white rounded-3xl p-5 shadow-xl shadow-[#E53935]/25 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-red-100 font-bold">
                    Weekly Earnings (Last 7 Days)
                  </p>
                  <h2 className="font-display font-extrabold text-3xl mt-1">
                    {formatCurrency(data.summary.total_earnings)}
                  </h2>
                  <p className="text-xs text-red-100 mt-1">
                    {data.summary.deliveries} deliveries • {formatDistance(data.summary.total_distance)}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Wallet className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white/15 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold text-red-100">Available for Payout</p>
                  <p className="font-display font-extrabold text-lg">
                    {formatCurrency(payouts.pendingSettlement)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(SCREENS.PAYMENT_HISTORY)}
                  className="bg-white text-[#B71C1C] font-extrabold text-xs px-3.5 py-2 rounded-xl shadow"
                >
                  Payouts →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <StatCard
                icon={Bike}
                label="Base Trip Pay"
                value={formatCurrency(data.summary.base_pay)}
                sublabel="Per-order base"
              />
              <StatCard
                icon={Flame}
                label="Incentives"
                value={formatCurrency(data.summary.incentives)}
                sublabel="Bonuses earned"
              />
            </div>

            <div className="bg-white rounded-3xl border border-neutral-100 divide-y divide-neutral-100 overflow-hidden shadow-xs">
              {[
                {
                  icon: TrendingUp,
                  title: 'Daily / Weekly / Monthly Earnings',
                  sub: 'Full breakdown & per-order earnings',
                  screen: SCREENS.PERIOD_EARNINGS,
                },
                {
                  icon: Landmark,
                  title: 'Payment & Settlement History',
                  sub: 'Instant bank transfers & payout receipts',
                  screen: SCREENS.PAYMENT_HISTORY,
                },
                {
                  icon: Flame,
                  title: 'Incentives & Bonuses',
                  sub: 'Active surge & daily trip milestones',
                  screen: SCREENS.INCENTIVES_BONUSES,
                },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.title}
                    type="button"
                    onClick={() => navigate(row.screen)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-neutral-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-[#171717]">{row.title}</p>
                        <p className="text-xs text-neutral-500 truncate">{row.sub}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

