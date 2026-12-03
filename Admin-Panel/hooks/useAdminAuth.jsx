import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminApi } from '@api/adminApi';
import { getAdminToken, setAdminToken } from '@api/client';
import { disconnectAdminSocket } from '@services/socket';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setAdmin(null);
      setInitializing(false);
      return;
    }
    try {
      const res = await adminApi.getMe();
      setAdmin(res.admin);
    } catch (err) {
      if (err.status === 401) {
        setAdminToken('');
        setAdmin(null);
      }
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const completeLogin = (token, adminObj) => {
    setAdminToken(token);
    setAdmin(adminObj);
  };

  const logout = () => {
    setAdminToken('');
    setAdmin(null);
    disconnectAdminSocket();
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        isSuperAdmin: admin?.role === 'SUPER_ADMIN',
        initializing,
        completeLogin,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}

