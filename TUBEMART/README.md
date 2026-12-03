# TUBEMART – Food Delivery Android Applications

Two separate, production-structured native Android applications (Kotlin + Jetpack Compose + Material 3 + MVVM + Hilt + Retrofit + Socket.IO) connecting to the shared **CrimsonBite / TUBEMART** Node.js + Express + MongoDB + Socket.IO backend.

## Applications
1. **TUBEMART Customer** (`com.tubemart.customer`) -> `TUBEMART/CustomerApp`
2. **TUBEMART Partner** (`com.tubemart.driver`) -> `TUBEMART/DriverApp`

## Theme
- Primary Red: `#E53935`
- Deep Red: `#B71C1C`
- White: `#FFFFFF`
- Dark Text: `#171717`

## Build Instructions (Android Studio / Gradle)
1. Install **JDK 17** and **Android Studio** (with Android SDK 34).
2. Open `TUBEMART/CustomerApp` in Android Studio, sync Gradle, and run:
   ```bash
   ./gradlew assembleDebug
   ./gradlew assembleRelease
   ```
   Output APK: `app/build/outputs/apk/debug/TUBEMART-Customer.apk`
3. Open `TUBEMART/DriverApp` in Android Studio, sync Gradle, and run:
   ```bash
   ./gradlew assembleDebug
   ./gradlew assembleRelease
   ```
   Output APK: `app/build/outputs/apk/debug/TUBEMART-Driver.apk`

## Backend & Environment Configuration
- Shared Backend URL: `http://10.0.2.2:5000/api/` (Android Emulator) or your LAN/production HTTPS URL.
- Socket.IO URL: `http://10.0.2.2:5000`
- Google Maps API Key: Fetched dynamically from `/api/public/integrations` or configured in `local.properties` (`MAPS_API_KEY=...`). Never commit private secrets into source code.

## Pending External Integrations
- SMS OTP Provider (`TWILIO_*` or `MSG91_*` in `Backend/.env`)
- DigiLocker OAuth (`DIGILOCKER_CLIENT_ID / SECRET / REDIRECT_URI`)
- PAN Verification API (`PAN_API_URL / PAN_API_KEY`)
- Firebase Cloud Messaging (`google-services.json` + `FIREBASE_*`)
