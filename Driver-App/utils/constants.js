export const BRAND = {
  PRIMARY: '#E53935',
  SECONDARY: '#B71C1C',
  BG: '#FFFFFF',
  TEXT: '#171717',
};

export const SCREENS = {
  SPLASH: 'splash',
  ONBOARDING: 'onboarding',
  DRIVER_REGISTRATION: 'driver_registration',
  MOBILE_LOGIN: 'mobile_login',
  OTP_VERIFICATION: 'otp_verification',
  PROFILE_SETUP: 'profile_setup',
  KYC_VERIFICATION: 'kyc_verification',
  DOCUMENT_UPLOAD: 'document_upload',
  VEHICLE_DETAILS: 'vehicle_details',
  ADMIN_APPROVAL_STATUS: 'admin_approval_status',
  HOME_DASHBOARD: 'home_dashboard',
  ONLINE_OFFLINE_TOGGLE: 'online_offline_toggle',
  NEW_DELIVERY_REQUEST: 'new_delivery_request',
  ACCEPT_REJECT_ORDER: 'accept_reject_order',
  PICKUP_LOCATION: 'pickup_location',
  RESTAURANT_NAVIGATION: 'restaurant_navigation',
  ORDER_PICKUP_CONFIRMATION: 'order_pickup_confirmation',
  CUSTOMER_DELIVERY_LOCATION: 'customer_delivery_location',
  LIVE_GPS_NAVIGATION: 'live_gps_navigation',
  DELIVERY_OTP_VERIFICATION: 'delivery_otp_verification',
  ORDER_COMPLETED: 'order_completed',
  EARNINGS_DASHBOARD: 'earnings_dashboard',
  PERIOD_EARNINGS: 'period_earnings',
  PAYMENT_HISTORY: 'payment_history',
  DELIVERY_HISTORY: 'delivery_history',
  INCENTIVES_BONUSES: 'incentives_bonuses',
  NOTIFICATIONS: 'notifications',
  SUPPORT_HELP: 'support_help',
  DRIVER_PROFILE: 'driver_profile',
  SETTINGS: 'settings',
  PERMISSIONS: 'permissions',
};

export const KYC_DOC_META = [
  {
    type: 'AADHAAR',
    mode: 'DIGILOCKER',
    stepNumber: 1,
    title: 'Aadhaar – DigiLocker',
    subtitle: 'Consent-based verification via official DigiLocker (no photo upload)',
    placeholder: '12-digit Aadhaar Number (Optional)',
  },
  {
    type: 'PAN',
    mode: 'PAN_NUMBER',
    stepNumber: 2,
    title: 'PAN Card Verification',
    subtitle: 'Instant number-based verification matched with your name (no photo upload)',
    placeholder: 'e.g. ABCDE1234F',
  },
  {
    type: 'DRIVING_LICENSE',
    mode: 'PHOTO_ONLY',
    stepNumber: 3,
    title: 'Driving Licence (DL)',
    subtitle: 'Capture or upload a clear photo of your Driving Licence',
    placeholder: 'e.g. KA0320200049123 (Optional)',
  },
  {
    type: 'VEHICLE_RC',
    mode: 'PHOTO_ONLY',
    stepNumber: 4,
    title: 'Bike Registration Certificate (RC)',
    subtitle: 'Capture or upload a clear photo of your Bike RC',
    placeholder: 'e.g. KA03RC20248812 (Optional)',
  },
];

export const ORDER_REQUEST_TIMEOUT_SEC = 30;

