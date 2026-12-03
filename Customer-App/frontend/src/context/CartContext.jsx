import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import { useNetwork } from './NetworkContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  restaurant: null,
  items: [],
  summary: {
    totalCount: 0,
    itemTotal: 0,
    deliveryFee: 0,
    platformFee: 0,
    taxes: 0,
    grandTotal: 0,
  },
};

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useNetwork();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loadingCart, setLoadingCart] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [conflictPrompt, setConflictPrompt] = useState(null);
  const [activeSheetItem, setActiveSheetItem] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoadingCart(true);
    try {
      const res = await api.getCart();
      setCart(res.cart || EMPTY_CART);
    } catch {
      // handled gracefully
    } finally {
      setLoadingCart(false);
    }
  }, [isAuthenticated]);

  const refreshActiveOrderAndNotifs = useCallback(async () => {
    if (!isAuthenticated) {
      setActiveOrder(null);
      setUnreadNotifications(0);
      return;
    }
    try {
      const [ordersRes, notifsRes] = await Promise.all([api.listOrders(), api.listNotifications()]);
      const ongoing = (ordersRes.orders || []).find((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED');
      setActiveOrder(ongoing || null);
      setUnreadNotifications(notifsRes.unreadCount || 0);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
    refreshActiveOrderAndNotifs();
  }, [refreshCart, refreshActiveOrderAndNotifs]);

  // Revalidate coupon whenever itemTotal changes
  useEffect(() => {
    if (!appliedCoupon || !isAuthenticated) return;
    if (cart.summary.itemTotal === 0) {
      setAppliedCoupon(null);
      setCouponDiscount(0);
      return;
    }
    api
      .validateCoupon(appliedCoupon.code)
      .then((res) => {
        setCouponDiscount(res.discount);
      })
      .catch(() => {
        setAppliedCoupon(null);
        setCouponDiscount(0);
      });
  }, [cart.summary.itemTotal, appliedCoupon?.code, isAuthenticated]);

  // Socket.IO listeners for real-time order updates and notifications
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    const socket = getSocket();
    socket.emit('join_user', user.id);

    const onOrderCreated = ({ order }) => {
      setActiveOrder(order);
    };

    const onOrderStatus = ({ order }) => {
      if (!order) return;
      if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
        setActiveOrder((prev) => (prev?.id === order.id ? null : prev));
      } else {
        setActiveOrder(order);
      }
    };

    const onNewNotif = (notif) => {
      setUnreadNotifications((c) => c + 1);
      if (notif?.title) {
        showToast(notif.title, 'info');
      }
    };

    const onReconnect = () => {
      socket.emit('join_user', user.id);
      refreshCart();
      refreshActiveOrderAndNotifs();
    };

    const orderEvents = [
      'order:confirmed',
      'order:preparing',
      'order:ready',
      'order:picked_up',
      'order:out_for_delivery',
      'order:delivered',
      'order:cancelled',
      'order:status',
    ];

    socket.on('connect', onReconnect);
    socket.on('order:created', onOrderCreated);
    orderEvents.forEach((ev) => socket.on(ev, onOrderStatus));
    socket.on('notification:received', onNewNotif);
    socket.on('notification:new', onNewNotif);

    return () => {
      socket.off('connect', onReconnect);
      socket.off('order:created', onOrderCreated);
      orderEvents.forEach((ev) => socket.off(ev, onOrderStatus));
      socket.off('notification:received', onNewNotif);
      socket.off('notification:new', onNewNotif);
    };
  }, [isAuthenticated, user?.id, showToast, refreshCart, refreshActiveOrderAndNotifs]);

  const addItem = async (menuItem, quantity = 1, customizations = [], replaceCart = false) => {
    try {
      const res = await api.addToCart({
        menu_item_id: menuItem.id,
        quantity,
        customizations,
        replaceCart,
      });
      setCart(res.cart);
      setConflictPrompt(null);
      setActiveSheetItem(null);
      showToast(`${menuItem.name} added to cart`, 'success');
      return true;
    } catch (err) {
      if (err.status === 409 && err.data?.code === 'RESTAURANT_CONFLICT') {
        setConflictPrompt({
          currentRestaurantName: err.data.currentRestaurantName,
          pendingItem: menuItem,
          quantity,
          customizations,
        });
        return false;
      }
      showToast(err.message || 'Could not add item to cart', 'error');
      return false;
    }
  };

  const confirmReplaceCart = async () => {
    if (!conflictPrompt) return;
    const { pendingItem, quantity, customizations } = conflictPrompt;
    setAppliedCoupon(null);
    setCouponDiscount(0);
    await addItem(pendingItem, quantity, customizations, true);
  };

  const updateQuantity = async (cartItemId, quantity) => {
    try {
      const res = await api.updateCartItem(cartItemId, quantity);
      setCart(res.cart);
    } catch (err) {
      showToast(err.message || 'Failed to update cart', 'error');
    }
  };

  const removeItem = async (cartItemId) => {
    try {
      const res = await api.removeCartItem(cartItemId);
      setCart(res.cart);
    } catch (err) {
      showToast(err.message || 'Failed to remove item', 'error');
    }
  };

  const clearCart = async () => {
    try {
      const res = await api.clearCart();
      setCart(res.cart);
      setAppliedCoupon(null);
      setCouponDiscount(0);
    } catch (err) {
      showToast(err.message || 'Failed to clear cart', 'error');
    }
  };

  const applyCoupon = async (code) => {
    const res = await api.validateCoupon(code);
    setAppliedCoupon(res.coupon);
    setCouponDiscount(res.discount);
    return res;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
  };

  const finalPayable = Math.max(0, cart.summary.grandTotal - couponDiscount);

  return (
    <CartContext.Provider
      value={{
        cart,
        loadingCart,
        appliedCoupon,
        couponDiscount,
        finalPayable,
        conflictPrompt,
        setConflictPrompt,
        confirmReplaceCart,
        activeSheetItem,
        setActiveSheetItem,
        activeOrder,
        setActiveOrder,
        unreadNotifications,
        setUnreadNotifications,
        deliveryInstructions,
        setDeliveryInstructions,
        refreshCart,
        refreshActiveOrderAndNotifs,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}

