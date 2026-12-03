import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { driverApi } from '@api/driverApi';
import { getDriverSocket } from '@services/socket';
import { notificationService } from '@services/notificationService';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { normalizeOrderRequest } from '@models/orderModel';
import { useDriverAuth } from './useDriverAuth';
import { useNetworkStatus } from './useNetworkStatus';

const OrderRequestsContext = createContext(null);

export function OrderRequestsProvider({ children }) {
  const { driver, isAuthenticated, settings } = useDriverAuth();
  const { showToast, reconnectTick } = useNetworkStatus();

  const [dashboard, setDashboard] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  const refreshDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setDashboard(null);
      setActiveOrder(null);
      setIncomingRequests([]);
      return;
    }
    setLoadingDashboard(true);
    try {
      const [dashRes, availRes, notifRes] = await Promise.all([
        driverApi.getDashboard(),
        driverApi.getAvailableOrders(),
        driverApi.getNotifications().catch(() => ({ unreadCount: 0 })),
      ]);
      const d = dashRes.dashboard;
      setDashboard(d);
      setActiveOrder(d.activeOrder ? normalizeOrderRequest(d.activeOrder) : null);
      setIncomingRequests((availRes.requests || []).map(normalizeOrderRequest));
      setUnreadNotifications(notifRes.unreadCount || 0);
    } catch {
      // handled gracefully in screens
    } finally {
      setLoadingDashboard(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard, driver?.is_online, driver?.kyc_status, reconnectTick]);

  useEffect(() => {
    if (!isAuthenticated || !driver?.id) return;
    const sock = getDriverSocket();

    const onNewOrder = (orderPayload) => {
      if (!driver.is_online || driver.kyc_status !== 'APPROVED') return;
      const normalized = normalizeOrderRequest(orderPayload);
      setIncomingRequests((prev) => {
        if (prev.some((o) => o.id === normalized.id)) return prev;
        return [normalized, ...prev];
      });
      if (settings?.sound_alerts !== false) {
        notificationService.playAlertTone();
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(`New Delivery Request • ${normalized.restaurant_name}`, {
            body: `Order ${normalized.order_number} • Earn ₹${normalized.driver_earning}`,
          });
        } catch {}
      }
      showToast(`New delivery request from ${normalized.restaurant_name}!`, 'info');
    };

    const onAssigned = ({ order }) => {
      if (!order) return;
      setActiveOrder(normalizeOrderRequest(order));
      androidPermissionsService.enqueueBackgroundSync('ORDER_ASSIGNED').catch(() => null);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(`Order Assigned: ${order.order_number}`, {
            body: `Head to ${order.restaurant_name} to pick up items.`,
          });
        } catch {}
      }
      showToast(`Order ${order.order_number} assigned to you`, 'success');
    };

    const onCancelled = ({ orderId, order_number }) => {
      setActiveOrder((prev) => (prev && Number(prev.id) === Number(orderId) ? null : prev));
      setIncomingRequests((prev) => prev.filter((o) => Number(o.id) !== Number(orderId)));
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(`Order Cancelled: ${order_number || orderId}`, {
            body: 'Tracking paused for cancelled delivery.',
          });
        } catch {}
      }
      showToast(`Order ${order_number || orderId} was cancelled`, 'info');
    };

    const onOrderClaimed = ({ orderId }) => {
      setIncomingRequests((prev) => prev.filter((o) => Number(o.id) !== Number(orderId)));
    };

    const onEarning = ({ earning }) => {
      refreshDashboard();
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && earning) {
        try {
          new Notification('Payment & Earnings Credited', {
            body: `₹${earning.total_earning} added to your partner earnings.`,
          });
        } catch {}
      }
    };

    const onDriverNotif = (notif) => {
      setUnreadNotifications((c) => c + 1);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && notif?.title) {
        try {
          new Notification(notif.title, { body: notif.message || '' });
        } catch {}
      }
      if (notif?.title) showToast(notif.title, 'info');
    };

    const onReconnect = () => refreshDashboard();

    sock.on('connect', onReconnect);
    sock.on('driver:order_request', onNewOrder);
    sock.on('driver:new_order', onNewOrder);
    sock.on('driver:order_assigned', onAssigned);
    sock.on('driver:order_cancelled', onCancelled);
    sock.on('driver:order_claimed', onOrderClaimed);
    sock.on('driver:earning_updated', onEarning);
    sock.on('driver:notification', onDriverNotif);

    return () => {
      sock.off('connect', onReconnect);
      sock.off('driver:order_request', onNewOrder);
      sock.off('driver:new_order', onNewOrder);
      sock.off('driver:order_assigned', onAssigned);
      sock.off('driver:order_cancelled', onCancelled);
      sock.off('driver:order_claimed', onOrderClaimed);
      sock.off('driver:earning_updated', onEarning);
      sock.off('driver:notification', onDriverNotif);
    };
  }, [isAuthenticated, driver?.id, driver?.is_online, driver?.kyc_status, settings?.sound_alerts, showToast, refreshDashboard]);

  const acceptOrder = async (orderId) => {
    const res = await driverApi.acceptOrder(orderId);
    const normalized = normalizeOrderRequest(res.order);
    setActiveOrder(normalized);
    setIncomingRequests((prev) => prev.filter((o) => o.id !== Number(orderId)));
    return normalized;
  };

  const rejectOrder = async (orderId) => {
    await driverApi.rejectOrder(orderId);
    setIncomingRequests((prev) => prev.filter((o) => o.id !== Number(orderId)));
  };

  const confirmPickup = async (orderId) => {
    const res = await driverApi.confirmPickup(orderId);
    const normalized = normalizeOrderRequest(res.order);
    setActiveOrder(normalized);
    return normalized;
  };

  const completeDelivery = async (orderId, otp) => {
    const res = await driverApi.completeDelivery(orderId, otp);
    setActiveOrder(null);
    if (!driver?.is_online) {
      await androidPermissionsService.stopLocationService().catch(() => null);
    }
    await androidPermissionsService.enqueueBackgroundSync('DELIVERY_COMPLETED').catch(() => null);
    await refreshDashboard();
    return res;
  };

  return (
    <OrderRequestsContext.Provider
      value={{
        dashboard,
        activeOrder,
        setActiveOrder,
        incomingRequests,
        unreadNotifications,
        setUnreadNotifications,
        loadingDashboard,
        refreshDashboard,
        acceptOrder,
        rejectOrder,
        confirmPickup,
        completeDelivery,
      }}
    >
      {children}
    </OrderRequestsContext.Provider>
  );
}

export function useOrderRequests() {
  const ctx = useContext(OrderRequestsContext);
  if (!ctx) throw new Error('useOrderRequests must be used inside OrderRequestsProvider');
  return ctx;
}
