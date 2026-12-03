# CrimsonBite — Customer Food Delivery App

A production-ready, mobile-first Food Delivery Customer Application built with **React 19, Vite, Tailwind CSS, Socket.IO Client**, backed by an **Express + Socket.IO + SQLite** API server (`../Backend`).

## Design & Theme
- **Primary Color**: `#E53935` (Premium Red)
- **Secondary Color**: `#B71C1C` (Deep Red)
- **Background**: `#FFFFFF` (Pure White)
- **Text**: `#171717` (Dark Black)

## Folder Structure
```text
Customer-App/
├── frontend/          # App entry (index.html, main.jsx, App.jsx, contexts, API & Socket services, styles)
├── components/        # Reusable UI & domain components (cards, sheets, modals, navbars, states)
├── screens/           # All 23 complete customer workflow screens
├── assets/            # Brand & fallback SVG assets
└── README.md
```

## Implemented Screens (23/23)
1. `SplashScreen` — Animated brand intro & persistent session routing
2. `OnboardingScreen` — 3-step interactive intro carousel
3. `LoginScreen` — Mobile number login (+91 OTP)
4. `OtpVerificationScreen` — 4-digit OTP input, paste support & resend timer
5. `LocationPermissionScreen` — Browser GPS detection & saved/quick area selector
6. `HomeScreen` — Location bar, animated search bar, banners, categories, popular restaurants, recommended dishes, bestsellers, offers, recently ordered items, bottom nav
7. `SearchScreen` — Real-time API search for dishes & restaurants with filters
8. `CategoriesScreen` — Food category explorer
9. `RestaurantListingScreen` — Filterable & sortable restaurant directory
10. `RestaurantDetailsScreen` — Hero banner, restaurant info, coupons, in-menu search, veg toggle, categorized menu
11. `FoodDetailsScreen` — Dish details, nutrition/prep info & customizations
12. `AddToCartScreen` — Confirmation summary screen (+ `AddToCartSheet` quick modal)
13. `CartScreen` — Quantity management, instructions, coupon application, bill breakdown
14. `AddressManagementScreen` — Create, edit, delete & set default delivery addresses
15. `CheckoutScreen` — Address confirmation, delivery preferences & order summary
16. `PaymentMethodsScreen` — UPI verification, Razorpay checkout modal (HMAC verified on backend), Cash on Delivery
17. `OrderSuccessScreen` — Order confirmation & live tracking shortcut
18. `LiveOrderTrackingScreen` — Real-time Socket.IO status timeline & live animated rider route map
19. `OrderHistoryScreen` — Past & ongoing orders, reorder & star rating
20. `CustomerProfileScreen` — Editable customer profile & navigation hub
21. `OffersCouponsScreen` — Active coupons with one-tap apply
22. `HelpSupportScreen` — FAQs & persistent support tickets
23. `NotificationsScreen` — Real-time Socket.IO & database-backed notifications

## Running Locally

### 1. Start the Backend API & Socket.IO Server
```bash
cd ../Backend
npm install
npm run dev
```
The server runs on `http://localhost:5000` and automatically initializes & seeds `Backend/data/food_delivery.db`.

### 2. Start the Customer App
```bash
cd ../Customer-App
npm install
npm run dev
```
Open `http://localhost:5173` in your browser (or mobile device emulator).

> **Note:** Payment secrets (`RAZORPAY_KEY_SECRET`, `JWT_SECRET`) reside strictly in `Backend/.env` and are never exposed to frontend code.

