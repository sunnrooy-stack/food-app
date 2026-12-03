import React, { useState, useEffect, useCallback } from 'react';
import { ReceiptText, RotateCcw, Star, Bike, ChevronRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import BottomNav from '@components/BottomNav';
import SmartImage from '@components/SmartImage';
import SkeletonCard from '@components/SkeletonCard';
import EmptyState from '@components/EmptyState';
import ErrorState from '@components/ErrorState';
import { api } from '@frontend/services/api';
import { useAuth } from '@frontend/context/AuthContext';
import { useCart } from '@frontend/context/CartContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function OrderHistoryScreen() {
  const { isAuthenticated } = useAuth();
  const { refreshCart } = useCart();
  const { showToast } = useNetwork();
  const { navigate, resetTo } = useNavigation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reorderingId, setReorderingId] = useState(null);

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.listOrders();
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Unable to load your orders.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleReorder = async (orderId) => {
    setReorderingId(orderId);
    try {
      await api.reorder(orderId);
      await refreshCart();
      showToast('Items added to your cart!', 'success');
      navigate(SCREENS.CART);
    } catch (err) {
      showToast(err.message || 'Could not reorder', 'error');
    } finally {
      setReorderingId(null);
    }
  };

  const handleRate = async (orderId, rating) => {
    try {
      const res = await api.rateOrder(orderId, rating);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      showToast('Thanks for your rating!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit rating', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader title="Your Orders" subtitle="Track active & past deliveries" />

      <div className="p-4 space-y-4">
        {!isAuthenticated ? (
          <EmptyState
            icon={ReceiptText}
            title="Login to view orders"
            description="Sign in with your mobile number to track live orders and reorder your favorites."
            actionLabel="Login Now"
            onAction={() => navigate(SCREENS.LOGIN)}
          />
        ) : loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No orders yet"
            description="Your delicious food journey starts with your first order!"
            actionLabel="Browse Restaurants"
            onAction={() => resetTo(SCREENS.HOME)}
          />
        ) : (
          orders.map((order) => {
            const isOngoing = order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl p-4 border border-neutral-100 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <SmartImage
                      src={order.restaurant_image_url}
                      alt={order.restaurant_name}
                      className="w-12 h-12 rounded-2xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-sm text-[#171717] truncate">
                        {order.restaurant_name}
                      </h3>
                      <p className="text-[11px] text-neutral-500 font-mono">{order.order_number}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                      isOngoing
                        ? 'crimson-gradient text-white'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="border-t border-b border-neutral-100 py-2.5 space-y-1 text-xs text-neutral-600">
                  {order.items?.map((item, idx) => (
                    <p key={idx} className="truncate">
                      {item.quantity} × {item.name}
                    </p>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-neutral-400">
                      {new Date(order.created_at).toLocaleDateString()} • {order.payment_method}
                    </p>
                    <p className="font-display font-extrabold text-base text-[#171717]">
                      ₹{order.total_amount}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isOngoing ? (
                      <button
                        type="button"
                        onClick={() => navigate(SCREENS.LIVE_TRACKING, { orderId: order.id })}
                        className="crimson-gradient text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <Bike className="w-3.5 h-3.5" /> Track Live
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={reorderingId === order.id}
                        onClick={() => handleReorder(order.id)}
                        className="bg-red-50 text-[#B71C1C] hover:bg-[#E53935] hover:text-white text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {reorderingId === order.id ? 'Adding...' : 'Reorder'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(SCREENS.LIVE_TRACKING, { orderId: order.id })}
                      aria-label="Order details"
                      className="w-8 h-8 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {order.status === 'DELIVERED' && (
                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-500">
                      {order.rating_given ? 'Your Rating:' : 'Rate this meal:'}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleRate(order.id, star)}
                          className="p-0.5"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= (order.rating_given || 0)
                                ? 'fill-[#E53935] text-[#E53935]'
                                : 'text-neutral-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <BottomNav />
    </div>
  );
}

