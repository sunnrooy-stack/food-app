import React, { useState, useEffect, useCallback } from 'react';
import { Landmark, ArrowDownToLine } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import StatusPill from '@components/StatusPill';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { driverApi } from '@api/driverApi';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { formatCurrency, formatDateTime } from '@utils/formatters';

export default function PaymentHistoryScreen() {
  const { showToast } = useNetworkStatus();
  const [data, setData] = useState({ payouts: [], pendingSettlement: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await driverApi.getPayouts();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load payouts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      const res = await driverApi.requestWithdrawal();
      setData(res);
      showToast(res.message || 'Payout transferred!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not withdraw right now', 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader title="Payment History" subtitle="Bank settlements & instant transfers" />

      <div className="p-4 space-y-4">
        {loading ? (
          <SkeletonCard />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="crimson-gradient text-white rounded-3xl p-5 shadow-lg shadow-[#E53935]/20 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-red-100 font-bold">
                  Pending Settlement
                </p>
                <h2 className="font-display font-extrabold text-2xl mt-0.5">
                  {formatCurrency(data.pendingSettlement)}
                </h2>
              </div>
              <button
                type="button"
                disabled={withdrawing || data.pendingSettlement <= 0}
                onClick={handleWithdraw}
                className="bg-white text-[#B71C1C] font-extrabold text-xs px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 disabled:opacity-50 shadow"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                {withdrawing ? 'Settling...' : 'Withdraw'}
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="font-display font-bold text-sm text-[#171717] px-1">
                Settlement History ({data.payouts.length})
              </h3>
              {data.payouts.length === 0 ? (
                <EmptyState
                  icon={Landmark}
                  title="No settlements yet"
                  description="Your completed weekly & instant payouts will appear here."
                />
              ) : (
                data.payouts.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl p-4 border border-neutral-100 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-display font-bold text-sm text-[#171717]">
                          {formatCurrency(p.amount)}
                        </p>
                        <StatusPill status={p.status} />
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {p.method} •••• {p.bank_last4}
                      </p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">
                        {p.payout_ref} • {formatDateTime(p.created_at)}
                      </p>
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

