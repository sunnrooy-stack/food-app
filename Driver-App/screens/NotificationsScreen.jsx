import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, ShieldCheck, Wallet, Bike } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { driverApi } from '@api/driverApi';
import { useOrderRequests } from '@hooks/useOrderRequests';
import { formatDateTime } from '@utils/formatters';

export default function NotificationsScreen() {
  const { setUnreadNotifications } = useOrderRequests();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await driverApi.getNotifications();
      setItems(res.items || []);
      setUnreadNotifications(res.unreadCount || 0);
    } catch (err) {
      setError(err.message || 'Unable to load notifications');
    } finally {
      setLoading(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAll = async () => {
    try {
      const res = await driverApi.markAllNotificationsRead();
      setItems(res.items || []);
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  };

  const handleTap = async (n) => {
    if (!n.is_read) {
      try {
        const res = await driverApi.markNotificationRead(n.id);
        setItems(res.items || []);
        setUnreadNotifications(res.unreadCount || 0);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title="Partner Alerts"
        rightAction={
          items.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#E53935]"
            >
              <CheckCheck className="w-4 h-4" /> Read All
            </button>
          )
        }
      />

      <div className="p-4 space-y-3">
        {loading ? (
          <SkeletonCard />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="KYC updates, trip payouts, and surge alerts will appear here."
          />
        ) : (
          items.map((n) => {
            const Icon = n.type === 'KYC' ? ShieldCheck : n.type === 'EARNING' ? Wallet : Bike;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleTap(n)}
                className={`w-full text-left rounded-3xl p-4 border flex items-start gap-3 transition ${
                  n.is_read ? 'bg-white border-neutral-100' : 'bg-red-50/50 border-red-200'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    n.is_read ? 'bg-neutral-100 text-neutral-600' : 'crimson-gradient text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-[#171717] truncate">
                      {n.title}
                    </h3>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#E53935] shrink-0" />}
                  </div>
                  <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-neutral-400 mt-1">{formatDateTime(n.created_at)}</p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

