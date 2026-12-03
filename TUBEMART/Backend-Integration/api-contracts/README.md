# TUBEMART Shared Backend API Contracts

Base URL: `/api`

## Customer Endpoints (`com.tubemart.customer`)
- `POST /auth/send-otp` — Request 4-digit OTP for mobile number
- `POST /auth/verify-otp` — Verify OTP, enforce single active device session (`sessionId`), return JWT + user
- `GET /auth/me` — Get authenticated customer profile
- `GET /restaurants` — List restaurants
- `GET /restaurants/:id` — Restaurant details & menu
- `GET /customer/addresses` — List saved addresses
- `POST /customer/addresses` — Create address (with lat, lng, house_flat_no, floor_no, block_tower, building_name, landmark, delivery_instructions)
- `PUT /customer/addresses/:id` — Update address
- `DELETE /customer/addresses/:id` — Delete address
- `PATCH /customer/addresses/:id/default` — Set default address
- `GET /customer/cart` / `POST /customer/cart` — Cart management
- `POST /customer/orders` — Place order (COD or Razorpay)
- `GET /customer/orders` — Order history
- `GET /orders/:id` — Live order tracking

## Driver Endpoints (`com.tubemart.driver`)
- `POST /driver/auth/send-otp` — Request OTP
- `POST /driver/auth/verify-otp` — Verify OTP & check existing driver/KYC status
- `GET /driver/account/check` — Check account & KYC status
- `GET /driver/profile` / `PUT /driver/profile` — Driver profile
- `GET /driver/kyc/status` — Fetch DigiLocker, PAN, DL, RC verification status
- `POST /driver/kyc/digilocker/authorize` & `POST /driver/kyc/digilocker/callback` — DigiLocker Aadhaar verification
- `POST /driver/kyc/pan/verify` — Number-based PAN verification
- `POST /driver/kyc/documents` — Upload DL / Bike RC photo
- `POST /driver/kyc/submit` & `PATCH /driver/kyc/resubmit` — Submit / resubmit rejected KYC
- `PATCH /driver/availability` — Go Online / Offline (requires `kyc_status == APPROVED`)
- `GET /driver/orders/available` / `POST /driver/orders/:id/accept` / `POST /driver/orders/:id/reject`
- `POST /driver/orders/:id/pickup` / `POST /driver/orders/:id/deliver`
- `GET /driver/earnings` — Daily, weekly, monthly earnings
