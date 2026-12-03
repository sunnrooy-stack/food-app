import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Navigation } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import BottomNav from '@components/BottomNav';
import StatusPill from '@components/StatusPill';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { driverApi } from '@api/driverApi';
import { SCREENS } from '@utils/constants';
import { formatCurrency, formatDistance, formatDateTime } from '@utils/formatters';
import { useNavigation } from '@navigation/NavigationContext';

export default function DeliveryHistoryScreen() {
  const { navigate } = useNavigation();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await driverApi.getDeliveryHistory();
      setDeliveries(res.deliveries || []);
    } catch (err) {
      setError(err.message || 'Unable to load delivery history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader title="Delivery History" subtitle="All assigned & completed trips" />

      <div className="p-4 space-y-3">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : deliveries.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No deliveries yet"
            description="Go Online and accept your first order to build your trip history."
            actionLabel="Go to Dashboard"
            onAction={() => navigate(SCREENS.HOME_DASHBOARD)}
          />
        ) : (
          deliveries.map((d) => (
            <div key={d.id} className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono text-neutral-500">{d.order_number}</p>
                  <h3 className="font-display font-bold text-sm text-[#171717]">
                    {d.restaurant_name}
                  </h3>
                </div>
                <StatusPill status={d.status} />
              </div>

              <p className="text-xs text-neutral-500 truncate">To: {d.customer_address}</p>

              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-neutral-600 font-semibold">
                  <Navigation className="w-3.5 h-3.5 text-[#E53935]" /> {formatDistance(d.distance_km)} •{' '}
                  {formatDateTime(d.created_at)}
                </span>
                <span className="font-display font-extrabold text-sm text-[#B71C1C]">
                  {formatCurrency(d.driver_earning)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  );
}

