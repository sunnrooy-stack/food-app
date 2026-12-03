# CrimsonBite Partner — Food Delivery Driver App

A production-ready, mobile-first Delivery Partner App inspired by Uber Driver, Swiggy Delivery Partner, and Zomato Delivery Partner, built with **React 19, Vite, Tailwind CSS, and Socket.IO Client** connected to the shared `Backend/` API & Socket.IO server.

## Project Structure
```text
Driver-App/
├── screens/       # All 30 delivery partner workflow screens
├── components/    # Reusable cards, maps, switches, request modal & navigation bars
├── navigation/    # Stack navigation context & 30-screen router
├── services/      # Socket.IO client, GPS/Google Maps service, audio alerts & storage
├── api/           # Authenticated HTTP client & driver endpoints
├── models/        # Driver, Order, Earnings & KYC normalizers
├── hooks/         # Auth, GPS tracking, order requests, network & countdown hooks
├── assets/        # Partner SVG illustrations
├── utils/         # Brand constants, currency/distance/maps formatters & validators
└── README.md
```

## Implemented Screens (30/30)
1. `SplashScreen`
2. `OnboardingScreen`
3. `DriverRegistrationScreen`
4. `MobileLoginScreen`
5. `OtpVerificationScreen`
6. `DriverProfileSetupScreen`
7. `KycVerificationScreen`
8. `DocumentUploadScreen`
9. `VehicleDetailsScreen`
10. `AdminApprovalStatusScreen`
11. `DriverHomeDashboardScreen`
12. `OnlineOfflineToggleScreen`
13. `NewDeliveryRequestScreen`
14. `AcceptRejectOrderScreen`
15. `PickupLocationScreen`
16. `RestaurantNavigationScreen`
17. `OrderPickupConfirmationScreen`
18. `CustomerDeliveryLocationScreen`
19. `LiveGpsNavigationScreen`
20. `DeliveryOtpVerificationScreen`
21. `OrderCompletedScreen`
22. `EarningsDashboardScreen`
23. `PeriodEarningsScreen`
24. `PaymentHistoryScreen`
25. `DeliveryHistoryScreen`
26. `IncentivesBonusesScreen`
27. `NotificationsScreen`
28. `SupportHelpScreen`
29. `DriverProfileScreen`
30. `SettingsScreen`

## Running Locally
1. Ensure the shared backend is running on port `5000`:
   ```bash
   cd ../Backend
   npm install
   npm run start
   ```
2. Install & start the Driver App on port `5174`:
   ```bash
   cd ../Driver-App
   npm install
   npm run dev
   ```
3. Open `http://localhost:5174`.
   - Use **Approved Demo Partner `9000011111`** for instant approved access, or register a new mobile number to walk through **Registration → KYC Document Upload → Admin Approval → Go Online → Accept → Pickup → Live Navigation → Delivery OTP → Earnings**.

