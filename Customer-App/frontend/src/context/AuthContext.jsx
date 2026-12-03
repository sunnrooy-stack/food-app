import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setInitializing(false);
      return;
    }
    try {
      const res = await api.getMe();
      setUser(res.user);
      const socket = getSocket();
      socket.emit('join_user', res.user.id);
    } catch (err) {
      if (err.status === 401) {
        setStoredToken('');
        setUser(null);
      }
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleInvalidated = (msg) => {
      setStoredToken('');
      setUser(null);
      disconnectSocket();
      alert(msg || 'Your account has been logged in on another device. Please log in again.');
    };

    const onWindowInvalidated = (e) => {
      handleInvalidated(e?.detail?.message);
    };

    window.addEventListener('cb:session-invalidated', onWindowInvalidated);
    const socket = getSocket();
    const onSocketInvalidated = (payload) => {
      handleInvalidated(payload?.message);
    };
    socket.on('session:invalidated', onSocketInvalidated);

    return () => {
      window.removeEventListener('cb:session-invalidated', onWindowInvalidated);
      socket.off('session:invalidated', onSocketInvalidated);
    };
  }, []);

  const sendOtp = async (phone) => {
    return api.sendOtp(phone);
  };

  const verifyOtp = async (phone, otp) => {
    const res = await api.verifyOtp(phone, otp);
    setStoredToken(res.token);
    setUser(res.user);
    const socket = getSocket();
    socket.emit('join_user', res.user.id);
    return res;
  };

  const registerWithPassword = async (payload) => {
    const res = await api.registerWithPassword(payload);
    setStoredToken(res.token);
    setUser(res.user);
    const socket = getSocket();
    socket.emit('join_user', res.user.id);
    return res;
  };

  const loginWithPassword = async (payload) => {
    const res = await api.loginWithPassword(payload);
    setStoredToken(res.token);
    setUser(res.user);
    const socket = getSocket();
    socket.emit('join_user', res.user.id);
    return res;
  };

  const updateProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    setUser(res.user);
    return res;
  };

  const logout = () => {
    setStoredToken('');
    setUser(null);
    disconnectSocket();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        initializing,
        sendOtp,
        verifyOtp,
        registerWithPassword,
        loginWithPassword,
        updateProfile,
        refreshUser: loadSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

