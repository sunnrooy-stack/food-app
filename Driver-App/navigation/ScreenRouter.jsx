import React from 'react';
import { SCREENS } from '@utils/constants';
import { useNavigation } from './NavigationContext';

import OfflineBanner from '@components/OfflineBanner';
import ToastNotification from '@components/ToastNotification';
import ActiveDeliveryBar from '@components/ActiveDeliveryBar';
import OrderRequestModal from '@components/OrderRequestModal';

import SplashScreen from '@screens/SplashScreen';
import OnboardingScreen from '@screens/OnboardingScreen';
import DriverRegistrationScreen from '@screens/DriverRegistrationScreen';
import MobileLoginScreen from '@screens/MobileLoginScreen';
import OtpVerificationScreen from '@screens/OtpVerificationScreen';
import DriverProfileSetupScreen from '@screens/DriverProfileSetupScreen';
import KycVerificationScreen from '@screens/KycVerificationScreen';
import DocumentUploadScreen from '@screens/DocumentUploadScreen';
import VehicleDetailsScreen from '@screens/VehicleDetailsScreen';
import AdminApprovalStatusScreen from '@screens/AdminApprovalStatusScreen';
import DriverHomeDashboardScreen from '@screens/DriverHomeDashboardScreen';
import OnlineOfflineToggleScreen from '@screens/OnlineOfflineToggleScreen';
import NewDeliveryRequestScreen from '@screens/NewDeliveryRequestScreen';
import AcceptRejectOrderScreen from '@screens/AcceptRejectOrderScreen';
import PickupLocationScreen from '@screens/PickupLocationScreen';
import RestaurantNavigationScreen from '@screens/RestaurantNavigationScreen';
import OrderPickupConfirmationScreen from '@screens/OrderPickupConfirmationScreen';
import CustomerDeliveryLocationScreen from '@screens/CustomerDeliveryLocationScreen';
import LiveGpsNavigationScreen from '@screens/LiveGpsNavigationScreen';
import DeliveryOtpVerificationScreen from '@screens/DeliveryOtpVerificationScreen';
import OrderCompletedScreen from '@screens/OrderCompletedScreen';
import EarningsDashboardScreen from '@screens/EarningsDashboardScreen';
import PeriodEarningsScreen from '@screens/PeriodEarningsScreen';
import PaymentHistoryScreen from '@screens/PaymentHistoryScreen';
import DeliveryHistoryScreen from '@screens/DeliveryHistoryScreen';
import IncentivesBonusesScreen from '@screens/IncentivesBonusesScreen';
import NotificationsScreen from '@screens/NotificationsScreen';
import SupportHelpScreen from '@screens/SupportHelpScreen';
import DriverProfileScreen from '@screens/DriverProfileScreen';
import SettingsScreen from '@screens/SettingsScreen';
import PermissionsScreen from '@screens/PermissionsScreen';

const PRE_AUTH_SCREENS = new Set([
  SCREENS.SPLASH,
  SCREENS.ONBOARDING,
  SCREENS.DRIVER_REGISTRATION,
  SCREENS.MOBILE_LOGIN,
  SCREENS.OTP_VERIFICATION,
]);

export default function ScreenRouter() {
  const { screen } = useNavigation();

  const renderScreen = () => {
    switch (screen) {
      case SCREENS.SPLASH:
        return <SplashScreen />;
      case SCREENS.ONBOARDING:
        return <OnboardingScreen />;
      case SCREENS.DRIVER_REGISTRATION:
        return <DriverRegistrationScreen />;
      case SCREENS.MOBILE_LOGIN:
        return <MobileLoginScreen />;
      case SCREENS.OTP_VERIFICATION:
        return <OtpVerificationScreen />;
      case SCREENS.PROFILE_SETUP:
        return <DriverProfileSetupScreen />;
      case SCREENS.KYC_VERIFICATION:
        return <KycVerificationScreen />;
      case SCREENS.DOCUMENT_UPLOAD:
        return <DocumentUploadScreen />;
      case SCREENS.VEHICLE_DETAILS:
        return <VehicleDetailsScreen />;
      case SCREENS.ADMIN_APPROVAL_STATUS:
        return <AdminApprovalStatusScreen />;
      case SCREENS.HOME_DASHBOARD:
        return <DriverHomeDashboardScreen />;
      case SCREENS.ONLINE_OFFLINE_TOGGLE:
        return <OnlineOfflineToggleScreen />;
      case SCREENS.NEW_DELIVERY_REQUEST:
        return <NewDeliveryRequestScreen />;
      case SCREENS.ACCEPT_REJECT_ORDER:
        return <AcceptRejectOrderScreen />;
      case SCREENS.PICKUP_LOCATION:
        return <PickupLocationScreen />;
      case SCREENS.RESTAURANT_NAVIGATION:
        return <RestaurantNavigationScreen />;
      case SCREENS.ORDER_PICKUP_CONFIRMATION:
        return <OrderPickupConfirmationScreen />;
      case SCREENS.CUSTOMER_DELIVERY_LOCATION:
        return <CustomerDeliveryLocationScreen />;
      case SCREENS.LIVE_GPS_NAVIGATION:
        return <LiveGpsNavigationScreen />;
      case SCREENS.DELIVERY_OTP_VERIFICATION:
        return <DeliveryOtpVerificationScreen />;
      case SCREENS.ORDER_COMPLETED:
        return <OrderCompletedScreen />;
      case SCREENS.EARNINGS_DASHBOARD:
        return <EarningsDashboardScreen />;
      case SCREENS.PERIOD_EARNINGS:
        return <PeriodEarningsScreen />;
      case SCREENS.PAYMENT_HISTORY:
        return <PaymentHistoryScreen />;
      case SCREENS.DELIVERY_HISTORY:
        return <DeliveryHistoryScreen />;
      case SCREENS.INCENTIVES_BONUSES:
        return <IncentivesBonusesScreen />;
      case SCREENS.NOTIFICATIONS:
        return <NotificationsScreen />;
      case SCREENS.SUPPORT_HELP:
        return <SupportHelpScreen />;
      case SCREENS.DRIVER_PROFILE:
        return <DriverProfileScreen />;
      case SCREENS.SETTINGS:
        return <SettingsScreen />;
      case SCREENS.PERMISSIONS:
        return <PermissionsScreen />;
      default:
        return <DriverHomeDashboardScreen />;
    }
  };

  const showLiveOverlays = !PRE_AUTH_SCREENS.has(screen);

  return (
    <div className="min-h-screen bg-neutral-100 flex justify-center">
      <div className="w-full max-w-[480px] min-h-screen bg-white shadow-[0_0_48px_rgba(0,0,0,0.08)] relative overflow-x-hidden">
        <OfflineBanner />
        <ToastNotification />
        {renderScreen()}
        {showLiveOverlays && (
          <>
            <ActiveDeliveryBar />
            <OrderRequestModal />
          </>
        )}
      </div>
    </div>
  );
}

