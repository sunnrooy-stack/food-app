import React, { useState, useEffect, useCallback } from 'react';
import { Flame, CheckCircle2 } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SkeletonCard from '@components/SkeletonCard';
import ErrorState from '@components/ErrorState';
import { driverApi } from '@api/driverApi';
import { formatCurrency } from '@utils/formatters';

export default function IncentivesBonusesScreen() {
  const [incentives, setIncentives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await driverApi.getIncentives();
      setIncentives(res.incentives || []);
    } catch (err) {
      setError(err.message || 'Unable to load incentives');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Incentives & Bonuses" subtitle="Hit targets to unlock extra payouts" />

      <div className="p-4 space-y-3.5">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          incentives.map((inc) => (
            <div
              key={inc.id}
              className={`bg-white rounded-3xl p-4 border shadow-xs space-y-3 ${
                inc.unlocked ? 'border-emerald-300 bg-emerald-50/20' : 'border-neutral-100'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl crimson-gradient text-white flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B71C1C] bg-red-50 px-2 py-0.5 rounded-md">
                      {inc.badge_text} • {inc.period_type}
                    </span>
                    <h3 className="font-display font-bold text-sm text-[#171717] mt-1">
                      {inc.title}
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">{inc.description}</p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-base text-[#B71C1C] shrink-0">
                  +{formatCurrency(inc.bonus_amount)}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-neutral-600">
                    {inc.current_deliveries} / {inc.target_deliveries} trips
                  </span>
                  <span className={inc.unlocked ? 'text-emerald-700 inline-flex items-center gap-1' : 'text-[#E53935]'}>
                    {inc.unlocked ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked!
                      </>
                    ) : (
                      `${inc.progress_pct}%`
                    )}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      inc.unlocked ? 'bg-emerald-600' : 'crimson-gradient'
                    }`}
                    style={{ width: `${inc.progress_pct}%` }}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

