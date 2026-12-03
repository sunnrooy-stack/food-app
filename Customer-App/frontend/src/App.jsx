import React from 'react';
import { NavigationProvider, SCREENS, useNavigation } from './context/NavigationContext';
import { NetworkProvider } from './context/NetworkContext';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { CartProvider } from './context/CartContext';

import OfflineBanner from '@components/OfflineBanner';
import ToastNotification from '@components/ToastNotification';
import FloatingCartBar from '@components/FloatingCartBar';
import ActiveOrderBanner from '@components/ActiveOrderBanner';
import AddToCartSheet from '@components/AddToCartSheet';
import ConflictModal from '@components/ConflictModal';

import SplashScreen from '@screens/SplashScreen';
import OnboardingScreen from '@screens/OnboardingScreen';
import LoginScreen from '@screens/LoginScreen';
import OtpVerificationScreen from '@screens/OtpVerificationScreen';
import LocationPermissionScreen from '@screens/LocationPermissionScreen';
import HomeScreen from '@screens/HomeScreen';
import SearchScreen from '@screens/SearchScreen';
import CategoriesScreen from '@screens/CategoriesScreen';
import RestaurantListingScreen from '@screens/RestaurantListingScreen';
import RestaurantDetailsScreen from '@screens/RestaurantDetailsScreen';
import FoodDetailsScreen from '@screens/FoodDetailsScreen';
import AddToCartScreen from '@screens/AddToCartScreen';
import CartScreen from '@screens/CartScreen';
import AddressManagementScreen from '@screens/AddressManagementScreen';
import CheckoutScreen from '@screens/CheckoutScreen';
import PaymentMethodsScreen from '@screens/PaymentMethodsScreen';
import OrderSuccessScreen from '@screens/OrderSuccessScreen';
import LiveOrderTrackingScreen from '@screens/LiveOrderTrackingScreen';
import OrderHistoryScreen from '@screens/OrderHistoryScreen';
import CustomerProfileScreen from '@screens/CustomerProfileScreen';
import OffersCouponsScreen from '@screens/OffersCouponsScreen';
import HelpSupportScreen from '@screens/HelpSupportScreen';
import NotificationsScreen from '@screens/NotificationsScreen';

const BOTTOM_TAB_SCREENS = new Set([
  SCREENS.HOME,
  SCREENS.SEARCH,
  SCREENS.ORDER_HISTORY,
  SCREENS.PROFILE,
]);

const PRE_APP_SCREENS = new Set([
  SCREENS.SPLASH,
  SCREENS.ONBOARDING,
  SCREENS.LOGIN,
  SCREENS.OTP,
  SCREENS.LOCATION_PERMISSION,
]);

function ScreenRouter() {
  const { screen } = useNavigation();

  const renderScreen = () => {
    switch (screen) {
      case SCREENS.SPLASH:
        return <SplashScreen />;
      case SCREENS.ONBOARDING:
        return <OnboardingScreen />;
      case SCREENS.LOGIN:
        return <LoginScreen />;
      case SCREENS.OTP:
        return <OtpVerificationScreen />;
      case SCREENS.LOCATION_PERMISSION:
        return <LocationPermissionScreen />;
      case SCREENS.HOME:
        return <HomeScreen />;
      case SCREENS.SEARCH:
        return <SearchScreen />;
      case SCREENS.CATEGORIES:
        return <CategoriesScreen />;
      case SCREENS.RESTAURANT_LISTING:
        return <RestaurantListingScreen />;
      case SCREENS.RESTAURANT_DETAILS:
        return <RestaurantDetailsScreen />;
      case SCREENS.FOOD_DETAILS:
        return <FoodDetailsScreen />;
      case SCREENS.ADD_TO_CART:
        return <AddToCartScreen />;
      case SCREENS.CART:
        return <CartScreen />;
      case SCREENS.ADDRESS_MANAGEMENT:
        return <AddressManagementScreen />;
      case SCREENS.CHECKOUT:
        return <CheckoutScreen />;
      case SCREENS.PAYMENT_METHODS:
        return <PaymentMethodsScreen />;
      case SCREENS.ORDER_SUCCESS:
        return <OrderSuccessScreen />;
      case SCREENS.LIVE_TRACKING:
        return <LiveOrderTrackingScreen />;
      case SCREENS.ORDER_HISTORY:
        return <OrderHistoryScreen />;
      case SCREENS.PROFILE:
        return <CustomerProfileScreen />;
      case SCREENS.OFFERS_COUPONS:
        return <OffersCouponsScreen />;
      case SCREENS.HELP_SUPPORT:
        return <HelpSupportScreen />;
      case SCREENS.NOTIFICATIONS:
        return <NotificationsScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const showFloatingBars = !PRE_APP_SCREENS.has(screen);
  const hasBottomNav = BOTTOM_TAB_SCREENS.has(screen);

  return (
    <div className="min-h-screen bg-neutral-100 flex justify-center">
      <div className="w-full max-w-[480px] min-h-screen bg-white shadow-[0_0_48px_rgba(0,0,0,0.08)] relative overflow-x-hidden">
        <OfflineBanner />
        <ToastNotification />
        {renderScreen()}
        {showFloatingBars && (
          <>
            <ActiveOrderBanner />
            <FloatingCartBar hasBottomNav={hasBottomNav} />
          </>
        )}
        <AddToCartSheet />
        <ConflictModal />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <NetworkProvider>
      <AuthProvider>
        <LocationProvider>
          <CartProvider>
            <NavigationProvider>
              <ScreenRouter />
            </NavigationProvider>
          </CartProvider>
        </LocationProvider>
      </AuthProvider>
    </NetworkProvider>
  );
}

