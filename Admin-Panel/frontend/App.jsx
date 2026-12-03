import React, { useState, useEffect } from 'react';
import { ToastProvider } from '@hooks/useToast';
import { AdminAuthProvider, useAdminAuth } from '@hooks/useAdminAuth';
import ToastContainer from '@components/ToastContainer';
import DashboardLayout from '@layouts/DashboardLayout';
import { getAdminSocket } from '@services/socket';
import { PAGES } from '@utils/constants';

import AdminLoginPage from '@pages/AdminLoginPage';
import DashboardPage from '@pages/DashboardPage';
import OrdersPage from '@pages/OrdersPage';
import DriversPage from '@pages/DriversPage';
import DriverKycPage from '@pages/DriverKycPage';
import RestaurantsPage from '@pages/RestaurantsPage';
import FoodMenuPage from '@pages/FoodMenuPage';
import CustomersPage from '@pages/CustomersPage';
import FinancePage from '@pages/FinancePage';
import LiveMapPage from '@pages/LiveMapPage';
import PromotionsPage from '@pages/PromotionsPage';
import SupportNotificationsPage from '@pages/SupportNotificationsPage';
import ReportsPage from '@pages/ReportsPage';
import SettingsPage from '@pages/SettingsPage';

function AdminPortal() {
  const { isAuthenticated, initializing } = useAdminAuth();
  const [activePage, setActivePage] = useState(PAGES.DASHBOARD);
  const [kycDriverId, setKycDriverId] = useState(null);
  const [menuRestaurantId, setMenuRestaurantId] = useState('');
  const [socketOnline, setSocketOnline] = useState(false);
  const [networkOnline, setNetworkOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const onOnline = () => {
      setNetworkOnline(true);
      const sock = getAdminSocket();
      if (!sock.connected) sock.connect();
      setRefreshTick((t) => t + 1);
    };
    const onOffline = () => setNetworkOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const sock = getAdminSocket();
    setSocketOnline(sock.connected);
    const onConn = () => {
      setSocketOnline(true);
      setRefreshTick((t) => t + 1);
    };
    const onDisc = () => setSocketOnline(false);
    sock.on('connect', onConn);
    sock.on('disconnect', onDisc);
    return () => {
      sock.off('connect', onConn);
      sock.off('disconnect', onDisc);
    };
  }, [isAuthenticated]);

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#F7F7F8] flex items-center justify-center text-sm font-bold text-neutral-500">
        Loading CrimsonBite Admin Control Center...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case PAGES.DASHBOARD:
        return <DashboardPage onNavigate={setActivePage} />;
      case PAGES.ORDERS:
        return <OrdersPage />;
      case PAGES.DRIVERS:
        return (
          <DriversPage
            onNavigateKyc={(driverId) => {
              setKycDriverId(driverId);
              setActivePage(PAGES.DRIVER_KYC);
            }}
          />
        );
      case PAGES.DRIVER_KYC:
        return <DriverKycPage initialDriverId={kycDriverId} />;
      case PAGES.RESTAURANTS:
        return (
          <RestaurantsPage
            onOpenMenu={(restId) => {
              setMenuRestaurantId(String(restId));
              setActivePage(PAGES.FOOD_MENU);
            }}
          />
        );
      case PAGES.FOOD_MENU:
        return <FoodMenuPage initialRestaurantId={menuRestaurantId} />;
      case PAGES.CUSTOMERS:
        return <CustomersPage />;
      case PAGES.FINANCE:
        return <FinancePage />;
      case PAGES.LIVE_MAP:
        return <LiveMapPage />;
      case PAGES.PROMOTIONS:
        return <PromotionsPage />;
      case PAGES.SUPPORT_NOTIFICATIONS:
        return <SupportNotificationsPage />;
      case PAGES.REPORTS:
        return <ReportsPage />;
      case PAGES.SETTINGS:
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <DashboardLayout
      activePage={activePage}
      onNavigate={(page) => {
        if (page !== PAGES.DRIVER_KYC) setKycDriverId(null);
        if (page !== PAGES.FOOD_MENU) setMenuRestaurantId('');
        setActivePage(page);
      }}
      socketOnline={socketOnline && networkOnline}
    >
      {!networkOnline && (
        <div className="mb-4 p-3.5 rounded-2xl bg-red-600 text-white text-xs flex items-center justify-between gap-3">
          <span>No internet connection. Live updates and API calls are paused.</span>
          <button
            type="button"
            onClick={() => {
              if (navigator.onLine) {
                setNetworkOnline(true);
                getAdminSocket().connect();
                setRefreshTick((t) => t + 1);
              }
            }}
            className="px-3 py-1 rounded-lg bg-white text-[#B71C1C] font-bold"
          >
            Retry
          </button>
        </div>
      )}
      <div key={refreshTick}>{renderPage()}</div>
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AdminAuthProvider>
        <ToastContainer />
        <AdminPortal />
      </AdminAuthProvider>
    </ToastProvider>
  );
}

