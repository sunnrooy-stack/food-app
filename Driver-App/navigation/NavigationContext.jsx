import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { SCREENS } from '@utils/constants';

const NavigationContext = createContext(null);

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
    setStack((prev) => (prev.length <= 1 ? prev : prev.slice(0, -1)));
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && stack.length > 1) goBack();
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

