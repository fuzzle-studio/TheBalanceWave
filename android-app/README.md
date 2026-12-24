# The Balance Wave – Android (Capacitor)

Separate Android wrapper for the web build of The Balance Wave (Tactical Bio-Rhythm).
Nothing here is shared with SquirrelTimer: own folder, own applicationId, own keystore, no RevenueCat / PostHog / GA4.

| | |
|---|---|
| appId / applicationId | `com.fuzzlestudios.balancewave` |
| App name | The Balance Wave |
| versionCode / versionName | `1` / `0.1.0-closed` |
| Keystore | `keystore/balancewave-release.jks`, alias `balancewave_release` (created by you, see below) |
| Languages | English / Hebrew. The EN/HE switch is on the home screen (top-left) and translates the whole app. The choice is remembered. |
| Orientation | landscape (the game is a landscape experience) |
| Privacy policy | https://fuzzle-studio.github.io/GetTheBalanceWave/privacy-balance-wave.html (About the game → "Privacy policy", directly above Next; opens in the phone's browser) |

## One-time setup (Windows / macOS / Linux)
Needs: Node 22+, JDK 21 (Android Studio's bundled JBR is fine, set `JAVA_HOME` to it), Android SDK (install Android Studio once; it creates `android/local.properties` or set `ANDROID_HOME`).

```
npm install
npm run keystore        # creates the Balance Wave keystore + keystore.properties. BACK THEM UP, never commit them.
```

## Build
```
npm run android:debug     # quick test APK  -> android/app/build/outputs/apk/debug/app-debug.apk
npm run android:release   # signed AAB      -> android/app/build/outputs/bundle/release/app-release.aab
```
Install the debug APK: `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`

The web part is built from `src/app.jsx` (all game code and the EN/HE texts) and `src/template.html` (styles, soundtrack, artwork) by `scripts/build-web.mjs`. Nothing is loaded from a CDN: React, compiled Tailwind and fonts (Latin + Hebrew) are bundled, so the game works offline.
To change the game or a translation, edit `src/app.jsx` (Hebrew texts are in the `HE` table at the top and in `pagesHe`) and run a build again.

## Before uploading to Play (Closed testing)
- Upload `app-release.aab`; enrol in Play App Signing when asked (your keystore becomes the upload key).
- Store icon: `store-assets/play-store-icon-512.png` (placeholder, replace with final art).
- Data safety: the app collects no data and has no analytics/ads SDKs. The only network use is the optional share link (WhatsApp) and the privacy-policy link, both opened outside the app.

## Build with GitHub Actions (no local setup)
Workflow: `.github/workflows/android-aab.yml` (Actions tab → "Build Android (The Balance Wave)" → Run workflow). It produces two downloadable artifacts: `TheBalanceWave-debug-apk` and `TheBalanceWave-release-aab`.

The release job signs with the Balance Wave keystore stored in repository secrets. It never creates a keystore. Add these 4 secrets once (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the keystore file, base64 encoded |
| `ANDROID_KEYSTORE_PASSWORD` | `storePassword` from `keystore.properties` |
| `ANDROID_KEY_ALIAS` | `balancewave_release` |
| `ANDROID_KEY_PASSWORD` | `keyPassword` from `keystore.properties` |

Create the keystore once on your computer (`npm run keystore` inside `android-app`), then encode it:
- Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("keystore\balancewave-release.jks")) | Set-Clipboard`
- macOS / Linux: `base64 -w0 keystore/balancewave-release.jks`
