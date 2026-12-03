import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const NavigationContext = createContext(null);

export const SCREENS = {
  SPLASH: 'splash',
  ONBOARDING: 'onboarding',
  LOGIN: 'login',
  OTP: 'otp',
  LOCATION_PERMISSION: 'location_permission',
  HOME: 'home',
  SEARCH: 'search',
  CATEGORIES: 'categories',
  RESTAURANT_LISTING: 'restaurant_listing',
  RESTAURANT_DETAILS: 'restaurant_details',
  FOOD_DETAILS: 'food_details',
  ADD_TO_CART: 'add_to_cart',
  CART: 'cart',
  ADDRESS_MANAGEMENT: 'address_management',
  CHECKOUT: 'checkout',
  PAYMENT_METHODS: 'payment_methods',
  ORDER_SUCCESS: 'order_success',
  LIVE_TRACKING: 'live_tracking',
  ORDER_HISTORY: 'order_history',
  PROFILE: 'profile',
  OFFERS_COUPONS: 'offers_coupons',
  HELP_SUPPORT: 'help_support',
  NOTIFICATIONS: 'notifications',
};

export function NavigationProvider({ children }) {
  const [stack, setStack] = useState([{ screen: SCREENS.SPLASH, params: {} }]);

  const current = stack[stack.length - 1];

  const navigate = useCallback((screen, params = {}) => {
    setStack((prev) => [...prev, { screen, params }]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const replace = useCallback((screen, params = {}) => {
    setStack((prev) => [...prev.slice(0, -1), { screen, params }]);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const resetTo = useCallback((screen, params = {}) => {
    setStack([{ screen, params }]);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const goBack = useCallback(() => {
    setStack((prev) => {
      if (prev.length <= 1) return prev;
      return prev.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && stack.length > 1) {
        goBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stack.length, goBack]);

  return (
    <NavigationContext.Provider
      value={{
        screen: current.screen,
        params: current.params || {},
        canGoBack: stack.length > 1,
        stack,
        navigate,
        replace,
        resetTo,
        goBack,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used inside NavigationProvider');
  return ctx;
}

