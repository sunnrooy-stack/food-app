import React, { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, Bike, Percent } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';
import { useAuth } from '@frontend/context/AuthContext';
import { useCart } from '@frontend/context/CartContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function NotificationsScreen() {
  const { isAuthenticated } = useAuth();
  const { setUnreadNotifications } = useCart();
  const { navigate } = useNavigation();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.listNotifications();
      setItems(res.items || []);
      setUnreadNotifications(res.unreadCount || 0);
    } catch (err) {
      setError(err.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, setUnreadNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAll = async () => {
    try {
      const res = await api.markAllNotificationsRead();
      setItems(res.items || []);
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  };

  const handleTap = async (notif) => {
    if (!notif.is_read) {
      try {
        const res = await api.markNotificationRead(notif.id);
        setItems(res.items || []);
        setUnreadNotifications(res.unreadCount || 0);
      } catch {
        // ignore
      }
    }
    if (notif.order_id) {
      navigate(SCREENS.LIVE_TRACKING, { orderId: notif.order_id });
    } else if (notif.type === 'OFFER') {
      navigate(SCREENS.OFFERS_COUPONS);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title="Notifications"
        rightAction={
          items.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#E53935]"
            >
              <CheckCheck className="w-4 h-4" /> Mark all read
            </button>
          )
        }
      />

      <div className="p-4 space-y-3">
        {!isAuthenticated ? (
          <EmptyState
            icon={Bell}
            title="Login for live alerts"
            description="Sign in to receive real-time order tracking alerts and exclusive offers."
            actionLabel="Login Now"
            onAction={() => navigate(SCREENS.LOGIN)}
          />
        ) : loading ? (
          <>
            <SkeletonCard variant="row" />
            <SkeletonCard variant="row" />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up!"
            description="Order status updates and fresh food deals will appear here."
          />
        ) : (
          items.map((n) => {
            const Icon = n.type === 'OFFER' ? Percent : Bike;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleTap(n)}
                className={`w-full text-left rounded-3xl p-4 border flex items-start gap-3 transition shadow-xs ${
                  n.is_read
                    ? 'bg-white border-neutral-100'
                    : 'bg-red-50/50 border-red-200'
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
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

