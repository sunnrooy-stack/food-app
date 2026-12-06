import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { driverApi } from '@api/driverApi';
import { getDriverToken, setDriverToken } from '@api/client';
import { getDriverSocket, disconnectDriverSocket } from '@services/socket';
import { normalizeDriver } from '@models/driverModel';
import { mapKycState } from '@models/kycModel';
import { useNetworkStatus } from './useNetworkStatus';

const DriverAuthContext = createContext(null);

export function DriverAuthProvider({ children }) {
  const { setSocketConnected, showToast } = useNetworkStatus();
  const [driver, setDriver] = useState(null);
  const [kyc, setKyc] = useState(mapKycState(null));
  const [settings, setSettings] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = getDriverToken();
    if (!token) {
      setDriver(null);
      setKyc(mapKycState(null));
      setInitializing(false);
      return null;
    }
    try {
      const res = await driverApi.getMe();
      const drv = normalizeDriver(res.driver);
      setDriver(drv);
      setKyc(mapKycState(res.kyc));
      setSettings(res.settings || null);

      const sock = getDriverSocket();
      sock.emit('join_driver', drv.id);
      if (drv.is_online && drv.kyc_status === 'APPROVED') {
        sock.emit('driver_online', drv.id);
      }
      return drv;
    } catch (err) {
      if (err.status === 401) {
        setDriverToken('');
        setDriver(null);
      }
      return null;
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (!driver?.id) return;
    const sock = getDriverSocket();
    setSocketConnected(sock.connected);

    const onConnect = () => {
      setSocketConnected(true);
      sock.emit('join_driver', driver.id);
      if (driver.is_online && driver.kyc_status === 'APPROVED') {
        sock.emit('driver_online', driver.id);
      }
    };
    const onDisconnect = () => setSocketConnected(false);
    const onKycUpdated = ({ driver: nextDrv, kyc: nextKyc }) => {
      if (nextDrv) setDriver(normalizeDriver(nextDrv));
      if (nextKyc) setKyc(mapKycState(nextKyc));
      showToast(
        nextDrv?.kyc_status === 'APPROVED'
          ? 'KYC Approved! You can now Go Online.'
          : 'KYC status updated.',
        nextDrv?.kyc_status === 'APPROVED' ? 'success' : 'info'
      );
    };

    sock.on('connect', onConnect);
    sock.on('disconnect', onDisconnect);
    sock.on('driver:kyc_updated', onKycUpdated);

    return () => {
      sock.off('connect', onConnect);
      sock.off('disconnect', onDisconnect);
      sock.off('driver:kyc_updated', onKycUpdated);
    };
  }, [driver?.id, driver?.is_online, driver?.kyc_status, setSocketConnected, showToast]);

  const sendOtp = (phone) => driverApi.sendOtp(phone);

  const verifyOtp = async (payload) => {
    const res = await driverApi.verifyOtp(payload);
    setDriverToken(res.token);
    const drv = normalizeDriver(res.driver);
    setDriver(drv);
    setKyc(mapKycState(res.kyc));
    const sock = getDriverSocket();
    sock.emit('join_driver', drv.id);
    return res;
  };

  const registerWithPassword = async (payload) => {
    const res = await driverApi.registerWithPassword(payload);
    setDriverToken(res.token);
    const drv = normalizeDriver(res.driver);
    setDriver(drv);
    setKyc(mapKycState(res.kyc));
    const sock = getDriverSocket();
    sock.emit('join_driver', drv.id);
    return res;
  };

  const loginWithPassword = async (payload) => {
    const res = await driverApi.loginWithPassword(payload);
    setDriverToken(res.token);
    const drv = normalizeDriver(res.driver);
    setDriver(drv);
    setKyc(mapKycState(res.kyc));
    const sock = getDriverSocket();
    sock.emit('join_driver', drv.id);
    return res;
  };

  const toggleOnline = async (nextOnline, locationPayload = null) => {
    const res = await driverApi.toggleOnline(nextOnline, locationPayload);
    const drv = normalizeDriver(res.driver);
    setDriver(drv);
    const sock = getDriverSocket();
    if (drv.is_online) {
      sock.emit('driver_online', drv.id);
    } else {
      sock.emit('driver_offline');
    }
    return res;
  };

  const logout = () => {
    setDriverToken('');
    setDriver(null);
    setKyc(mapKycState(null));
    disconnectDriverSocket();
  };

  return (
    <DriverAuthContext.Provider
      value={{
        driver,
        setDriver,
        kyc,
        setKyc: (raw) => setKyc(mapKycState(raw)),
        settings,
        setSettings,
        isAuthenticated: Boolean(driver),
        initializing,
        sendOtp,
        verifyOtp,
        registerWithPassword,
        loginWithPassword,
        toggleOnline,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </DriverAuthContext.Provider>
  );
}

export function useDriverAuth() {
  const ctx = useContext(DriverAuthContext);
  if (!ctx) throw new Error('useDriverAuth must be used inside DriverAuthProvider');
  return ctx;
}
