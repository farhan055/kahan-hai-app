# Kahan Hai? Android setup

## What is in this branch

The Android Studio project is in `android/`, with Capacitor 9.2.1 and package ID `com.kahanhai.app`. It loads the existing hosted Kahan Hai? Next.js app at `https://v0-kahanhai.vercel.app`; no static export or second database is created. A branded local HTML shell is packaged, but this build sets Capacitor `server.url` to the hosted site, so an offline cold-start fallback is not guaranteed. Existing service-worker/offline behavior needs device testing.

The native shell includes the original launcher/splash artwork, Android status/keyboard settings, back navigation, external-link handling, an OAuth custom-scheme callback and notification-channel setup. The Capacitor Push Notifications and Camera plugins are installed; authenticated token registration and native camera/gallery bridging are still pending. Google Services Gradle wiring is already configured for `com.kahanhai.app`; the ignored `android/app/google-services.json` is the only Firebase Android config file needed in this checkout. Adaptive banner ads use Google's Android test application/unit IDs, UMP consent gating, and only the Home, Categories, Rooms, Favourites, Recent, and Search screens. The app shell and bottom tab bar reserve measured banner space; banners hide on all other routes and while the app is backgrounded.

## Android Studio and build

1. Install Android Studio and its Android SDK components, then open this repository's `android/` folder in Android Studio.
2. Keep `android/app/google-services.json` out of source control. The root `.gitignore` already ignores it and common signing-key formats.
3. To refresh native plugin wiring after dependency/config changes, run `pnpm install` and `pnpm android:sync` from the repository root.
4. For a debug APK, use Android Studio's **Build > Build Bundle(s) / APK(s) > Build APK(s)**, or run `pnpm android:debug`. The Gradle output is `android/app/build/outputs/apk/debug/app-debug.apk`.
5. For Google Play, configure a private release signing key in Android Studio's **Build > Generate Signed Bundle / APK > Android App Bundle** flow. Do not commit the keystore or passwords. The resulting signed AAB is under `android/app/build/outputs/bundle/release/`.

The `pnpm android:release` script runs Gradle's `bundleRelease`; it does not create or store a signing key. Release signing must be configured privately in Android Studio/Gradle before using that task.

## Firebase Cloud Messaging — manual setup and remaining backend work

1. On Firebase's free Spark plan, create a Firebase Android app with package ID `com.kahanhai.app` and place its `google-services.json` at `android/app/google-services.json`.
2. Keep Firebase service-account credentials server-side only. They must never go in the Android project, a public environment variable, or the APK.
3. The plugin, Android 13+ notification permission declaration, and app channel are present. Authenticated token registration, logout deactivation, preference checks, and server-side FCM delivery are not yet wired. The workspace's Supabase MCP is not confirmed to target this production project, so do not write app code against an assumed table or apply a migration yet.
4. A review-only minimum schema proposal is saved at `supabase/review/device-push-tokens.sql`. It stores one Android FCM token per install, references `auth.users`, cascades on account deletion, enables RLS, and grants table access only to `service_role`. It has not been applied. After the correct Supabase MCP is connected, inspect the live schema for an existing equivalent and show the reconciled migration for approval before applying it. The planned server contract verifies the Supabase session with `auth.getUser()`, derives `user_id` only from that verified identity, validates the token/platform, and scopes token upsert/deletion by both user and token. Never expose service-role or Firebase Admin credentials to the Android app or browser; do not return token rows to clients. FCM delivery must also honor the app's saved notification preferences. Test permission grant/denial, foreground/background/cold-start delivery, and logout on physical Android devices after the backend is approved and connected.

The Android 13+ permission is declared in the manifest. The native runtime creates the `kahanhai_updates` notification channel; the plugin requires the Firebase config file before FCM token registration can work.

## AdMob and privacy

- Google's Android test application ID and test banner unit ID are configured. Keep these test IDs for all development and QA; do not replace them with production IDs while testing.
- UMP consent is checked before an ad request. The Settings screen exposes Google's privacy-options form only when UMP reports that an entry point is required. Google must have the appropriate consent message configured before production ads are requested.
- No production AdMob IDs are included. Before release, create the app/ad units in AdMob, configure consent messages and replace test IDs through a reviewed release configuration.
- The rewarded-ad SDK is installed, but no reward is offered or granted: the product currently has no defined reward. Per the product requirements, do not invent one. Choose an optional, non-essential reward before wiring a user-initiated rewarded flow; use server-side verification if the reward has account value.

## Authentication and links

Google OAuth now opens in an Android Custom Tab and returns to `com.kahanhai.app://auth/callback`. Add that exact URI to the existing Supabase Auth redirect allow-list. The app forwards only the callback's recognized auth parameters back to the existing `/auth/callback` route, which continues to exchange the Supabase authorization code server-side.

Verified HTTPS App Links need the final signing certificate SHA-256 fingerprint and a matching `/.well-known/assetlinks.json` served by the web domain. That certificate and domain association are not available here. Email verification and password-recovery link routing still need a device-level end-to-end test after the production auth project's allowed redirects are confirmed.

## Hosted-content deployment note

Capacitor's `server.url` is intentionally set to the existing production site to preserve the hosted Next.js UI and server workflows. Capacitor documents this setting primarily for live-reload/development use. Before distributing this remote-content build, review the Android/WebView security and store-policy implications: native plugins are reachable by JavaScript loaded from that trusted origin, so the domain and its deployment pipeline must remain tightly controlled. The current workspace cannot test the WebView bridge against a signed Android build.
