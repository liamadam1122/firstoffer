# Sign-in

firstoffer accounts use **Firebase Authentication** (Google's sign-in service, free):

- **Continue with Google** (main button), or **email + password**.
- Email accounts must click a confirmation link before they can sign in.
- New passwords are checked against known data leaks (Have I Been Pwned, k-anonymity: only 5 characters of a hash leave the device).
- After sign-in the server sets its own signed, httpOnly cookie (`fo_session`, 30 days, renewed while used). Pages can't read or forge it.
- The **€5 plan belongs to the account**, not the browser: the Stripe customer is tagged `firebase_uid` and carries the account email. Sign in on any device and it's unlocked. A plan bought on a browser before accounts existed moves to the account the first time that browser signs in.

Why Firebase: it works on `firstoffer.vercel.app` without owning a domain (Clerk needs one), it sends the confirmation and reset emails itself, and the server only needs the public project id to check sign-ins, so there is no private key to leak.

## Setup (once, about 10 minutes)

1. Go to https://console.firebase.google.com, **Create a project** (name it `firstoffer`; Google Analytics off).
2. **Build > Authentication > Get started > Sign-in method**: enable **Google** (pick your support email) and **Email/Password**.
3. **Authentication > Settings > Authorized domains > Add domain**: `firstoffer.vercel.app`.
4. **Project settings** (gear icon) **> General**:
   - set **Public-facing name** to `firstoffer` (this is the name in the Google pop-up and the emails);
   - under **Your apps**, click the web icon `</>`, register an app called `firstoffer web` (no Hosting). Note `apiKey`, `projectId` and `appId`.
5. In **Vercel > firstoffer > Settings > Environment Variables** (Production), add:
   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_FIREBASE_API_KEY` | the `apiKey` |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | the `projectId` |
   | `NEXT_PUBLIC_FIREBASE_APP_ID` | the `appId` |
   | `AUTH_SECRET` | a long random string, e.g. from a password manager's generator (48+ characters) |
6. **Redeploy** (the `NEXT_PUBLIC_` values are built into the page).

Do this **before** merging the sign-in PR: once it's live, checkout needs an account, so without these values nobody can pay.

If Google ever shows "This app isn't verified" or only lets test users in: Google Cloud console > APIs & Services > OAuth consent screen > **Publish app** (email + profile only, so no review is needed).

## In the desktop and Android apps

Google blocks its sign-in inside app windows. So in the apps, **Continue with Google** opens the system browser on `/login/app`, and after sign-in the browser opens `firstoffer://auth?code=...`, which brings the app back and signs it in.

- The app keeps a secret verifier; the browser only sees its SHA-256 (like OAuth PKCE). The code is encrypted, works once, for 5 minutes, and only in the app window that started, so a link someone else sends you or a stolen code can't sign anyone in.
- Needs app builds with the `firstoffer://` link (desktop: Tauri deep-link + single-instance plugins; Android: intent filter + a tiny `OpenOutside` plugin). Older installed apps still sign in with email and are told to update for Google.
- Email + password works inside the apps directly.

## Local testing

Use the Firebase Auth emulator (`npx firebase-tools emulators:start --only auth --project demo-firstoffer`) with
`NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` and `FIREBASE_ALLOW_EMULATOR=1`.
Emulator tokens are unsigned, so they are accepted only with all of those set **and** never on Vercel. `STRIPE_API_BASE` points Stripe at a local fake.
