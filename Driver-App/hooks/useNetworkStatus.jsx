import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getDriverSocket } from '@services/socket';

const NetworkContext = createContext(null);

export function NetworkProvider({ children }) {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [reconnectTick, setReconnectTick] = useState(0);
  const [toasts, setToasts] = useState([]);

  const retryConnection = useCallback(() => {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsOnline(online);
    if (online) {
      const sock = getDriverSocket();
      if (!sock.connected) sock.connect();
      setReconnectTick((c) => c + 1);
    }
  }, []);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      const sock = getDriverSocket();
      if (!sock.connected) sock.connect();
      setReconnectTick((c) => c + 1);
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3400) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <NetworkContext.Provider
      value={{ isOnline, socketConnected, setSocketConnected, reconnectTick, retryConnection, toasts, showToast, dismissToast }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetworkStatus() {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetworkStatus must be used inside NetworkProvider');
  return ctx;
}
