# firstoffer apps

firstoffer ships in four ways. All of them run the **live website**, so a deploy
updates every app at once and the Stripe paywall works the same everywhere.

| Where | What people get | How |
| --- | --- | --- |
| iPhone / iPad | Home-screen app (own icon, full screen, launch screen, works offline for saved jobs) | Safari → Share → Add to Home Screen. Steps are on `/download`. |
| Android | `firstoffer-android.apk` | GitHub release, or Chrome's own "Install app" (same PWA) |
| Mac | `firstoffer-mac.dmg` (Apple silicon + Intel) | GitHub release |
| Windows | `firstoffer-windows-setup.exe` | GitHub release |
| Linux | `firstoffer-linux.AppImage` | GitHub release |

The `/download` page shows the right one first for each device and links straight
to the newest files (`…/releases/latest/download/<file>`).

## Make a release (the normal way)

1. The apps open the live site, **https://firstoffer.vercel.app**. To move them to your own domain later, add the repo variable `FIRSTOFFER_URL` (Settings → Secrets and variables → Actions → Variables) and make a new release.
2. Bump `"version"` in `package.json` (e.g. `0.3.0`), merge to `main`.
3. **Releases → Draft a new release**, tag `v0.3.0` (must match `vX.Y.Z`), **Publish**.
4. The **Apps** workflow builds everything (about 15 minutes) and attaches the four files to that release.

Pull requests that touch the app shells run the same builds as a check (files kept as
workflow artifacts, nothing is published).

## Warnings people will see (and how to remove them)

Apps outside the stores are "unsigned" unless you pay for signing. They still work:

- **Mac:** "Apple could not verify firstoffer…". Fix for users: **System Settings → Privacy & Security → Open Anyway** (shown on `/download`).  
  Remove it for good: Apple Developer Program ($99/year), then add these repo **secrets** and the workflow signs and notarizes automatically:
  `APPLE_CERTIFICATE` (base64 of a "Developer ID Application" .p12), `APPLE_CERTIFICATE_PASSWORD`,
  `APPLE_SIGNING_IDENTITY` (e.g. `Developer ID Application: Name (TEAMID)`), `APPLE_ID`,
  `APPLE_PASSWORD` (an app-specific password), `APPLE_TEAM_ID`.
  Guide: https://v2.tauri.app/distribute/sign/macos/
- **Windows:** SmartScreen "Windows protected your PC" → **More info → Run anyway**. It fades as more people download it; a code-signing certificate removes it immediately.
- **Android:** "Install unknown apps" → allow for the browser. Normal for any APK outside Google Play.

### Android signing key (do this before many people install it)

Without a key, each release is signed with a throwaway debug key and Android refuses to
update over it (people must uninstall first). Make one key and keep it forever:

```bash
# needs Java (comes with Android Studio, or: brew install openjdk)
keytool -genkeypair -v -keystore firstoffer-release.keystore -alias firstoffer \
  -keyalg RSA -keysize 2048 -validity 10000
base64 -i firstoffer-release.keystore | pbcopy   # Mac: copies it
```

Repo secrets: `ANDROID_KEYSTORE_BASE64` (paste), `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` = `firstoffer`, `ANDROID_KEY_PASSWORD` (same password if you pressed Enter).
**Back the .keystore file up.** Losing it means a new app identity for every Android user.

## How it's built

- `src/app/manifest.ts`, `public/sw.js`, `public/offline.html`, `public/icons`, `public/splash`: the installable web app. The service worker never touches `/api` and caches only build files and visited pages.
- `src-tauri/`: Mac/Windows/Linux app ([Tauri 2](https://v2.tauri.app)). Opens `FIRSTOFFER_URL/stack` in a native window. Links to other sites and `mailto:` emails open in the normal browser/mail app; Stripe checkout stays in the window.
- `android/` + `capacitor.config.ts`: Android app ([Capacitor](https://capacitorjs.com)), same idea. Location permission is declared for "Use my location".
- Both apps register the `firstoffer://auth` link so Google sign-in can finish in the system browser and come back (see AUTH.md).
- `assets/`: source art for icons and splash. `.github/workflows/apps.yml`: the release builds.

Local builds: `FIRSTOFFER_URL=https://… npm run app:desktop` (needs Rust), or
`FIRSTOFFER_URL=https://… npx cap sync android` then open `android/` in Android Studio.

## App Store / Google Play later

The same shells can go to the stores. While firstoffer is free none of this applies; if the paid plan comes back, store rules decide how the €5/month is paid:

- **Apple, US storefront:** linking out to Stripe is allowed with no Apple fee (court order, under appeal; may change in 2027).
- **Apple, EU (Spain):** link-out to Stripe needs Apple's StoreKit External Purchase entitlement, monthly reporting, and a **10–15% commission to Apple** (10% for small businesses). Users under 18 must pass a parental gate before the link, and under-13s can't be linked out at all, which matters because firstoffer is for teens.
- **Apple, other countries:** subscriptions must use Apple in-app purchase (15% for small businesses).
- **Google Play (US/EEA/UK):** linking out to Stripe is allowed; Google takes a 10% service fee on subscriptions.
- A thin website wrapper is often rejected by Apple (guideline 4.2), so the iOS app will need some native touches first.
- Publishing under someone else's developer account makes them the legal seller shown on the store page and the one Apple bills for commissions. Use an account in the name of whoever owns the Stripe account, or plan an App Store "app transfer" later.

Sideloaded apps (GitHub) and the home-screen app have none of these rules: Stripe, 0% store fee.
