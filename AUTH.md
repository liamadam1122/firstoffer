# Sign-in

firstoffer has its **own accounts: name, email and password**. Nothing to set up at Google.

- Passwords are never stored. Only a salted **scrypt** hash is kept, in Upstash Redis (the same store as device sync), keyed by a hash of the email.
- 8 wrong passwords for one email locks it for 15 minutes; 30 tries per IP per 10 minutes. Unknown emails get the same answer as wrong passwords.
- New passwords are checked against known data leaks (Have I Been Pwned, k-anonymity).
- After sign-in the server sets its own signed, httpOnly cookie (`fo_session`, 30 days, renewed while used). Changing the password signs out every other device; deleting the account removes it, cancels the plan and unlinks Stripe.
- The **€5 plan belongs to the account**: the Stripe customer is tagged with the account id (metadata `firebase_uid`, the name is historical) and email.
- Not yet: password reset by email (needs an email sender such as Resend) and email confirmation.

## Setup (once, 2 minutes): add the store

1. Open https://vercel.com, sign in, click the **firstoffer** project.
2. Click the **Storage** tab, then **Create Database**.
3. Pick **Upstash for Redis**, click **Continue**.
4. Plan **Free**, region **Frankfurt (eu-central-1)**, click **Create**.
5. When it asks which projects to connect, keep **firstoffer** with all environments ticked, click **Connect**.
6. **Deployments** tab, open the top deployment, **⋯ > Redeploy**.

That adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`. The cookie key comes from `AUTH_SECRET` if set, else from the Stripe secret key, else from the Redis token.

## Optional: Google sign-in (Firebase)

Google sign-in stays built in and shows up only once Firebase is configured as below. Email + password always uses firstoffer's own accounts.

### Firebase setup (about 10 minutes)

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
