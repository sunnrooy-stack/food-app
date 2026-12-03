# CrimsonBite Enterprise — Admin Panel

Enterprise-grade Food Delivery Admin Dashboard built with **React 19, Vite, Tailwind CSS, and Socket.IO Client**, connected to the shared `Backend/` API & database alongside `Customer-App/` and `Driver-App/`.

## Folder Structure
```text
Admin-Panel/
├── frontend/     # Vite entry (index.html, main.jsx, App.jsx, index.css)
├── components/   # KpiCard, StatusBadge, RevenueChart, Modal, ProtectedDocPreview, ToastContainer
├── pages/        # 14 full-featured enterprise operations & analytics modules
├── layouts/      # Responsive collapsible sidebar DashboardLayout
├── services/     # Socket.IO client & CSV export service
├── api/          # Authenticated Admin HTTP client & endpoints
├── hooks/        # AdminAuth & Toast hooks
├── assets/       # Brand SVG logo
├── utils/        # Page constants & formatters
└── README.md
```

## Implemented Modules
1. **Admin Authentication & RBAC** (`AdminLoginPage`) — Email + salted scrypt password, mandatory security OTP, forgot/reset password, Super Admin & Staff roles.
2. **Main Dashboard** (`DashboardPage`) — Real-time KPIs (orders, revenue, customers, online/offline drivers, pending approvals/KYC), daily/monthly charts, live deliveries, recent orders & audit activities.
3. **Order Management** (`OrdersPage`) — Status filters, full order/customer/restaurant/driver inspection, manual driver assignment, status updates (synced via Socket.IO), and refund processing.
4. **Driver Management** (`DriversPage`) — Driver directory, status/availability filters, profile & earnings inspection, account activation/suspension.
5. **Driver KYC Management** (`DriverKycPage`) — DigiLocker Aadhaar consent/masked verification view (no photo), PAN provider verification view (no photo), protected Driving Licence & Bike RC photo inspection, and Approve / Reject / Request Resubmission actions.
6. **Restaurant & Menu Management** (`RestaurantsPage`, `FoodMenuPage`) — Restaurant onboarding/approvals, commissions, hours, categories, and food item publish/unpublish/bestseller/stock controls.
7. **Customer Management** (`CustomersPage`) — Customer profiles, addresses, order history, and block/unblock controls.
8. **Payments & Finance** (`FinancePage`) — Revenue, online/COD/Razorpay ledger, refunds, restaurant commission settlements, and driver payouts.
9. **Live Map** (`LiveMapPage`) — Real-time driver GPS & active order route map.
10. **Offers & Promotions** (`PromotionsPage`) — Coupons & promotional banners.
11. **Notifications & Support** (`SupportNotificationsPage`) — Broadcast push notifications to Customers/Drivers/Restaurants and reply to support tickets.
12. **Reports & CSV Export** (`ReportsPage`) — Daily/monthly/annual revenue, top restaurants, driver performance, and one-click CSV download.
13. **System Settings & Audit Logs** (`SettingsPage`) — Delivery fees, commission %, taxes, Razorpay mode, staff RBAC management (Super Admin gated), and security audit logs.

## Running Locally
1. Start the shared backend (`Backend/` on port `5000`):
   ```bash
   cd ../Backend
   npm run start
   ```
2. Start the Admin Panel (`Admin-Panel/` on port `5175`):
   ```bash
   cd ../Admin-Panel
   npm install
   npm run dev
   ```
3. Open `http://localhost:5175`.
   - **Super Admin**: `admin@crimsonbite.in` / `Admin@123`
   - **Operations Staff**: `staff@crimsonbite.in` / `Staff@123`

