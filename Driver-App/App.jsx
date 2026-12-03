import React from 'react';
import { NetworkProvider } from '@hooks/useNetworkStatus';
import { DriverAuthProvider } from '@hooks/useDriverAuth';
import { OrderRequestsProvider } from '@hooks/useOrderRequests';
import { NavigationProvider } from '@navigation/NavigationContext';
import ScreenRouter from '@navigation/ScreenRouter';

export default function App() {
  return (
    <NetworkProvider>
      <DriverAuthProvider>
        <OrderRequestsProvider>
          <NavigationProvider>
            <ScreenRouter />
          </NavigationProvider>
        </OrderRequestsProvider>
      </DriverAuthProvider>
    </NetworkProvider>
  );
}

