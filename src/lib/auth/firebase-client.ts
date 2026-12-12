"use client";

import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";

/**
 * Firebase is loaded only on the sign-in screens, so the rest of the app
 * stays light. The config below is public by design (it identifies the
 * project; it grants nothing).
 */

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
      ? `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.firebaseapp.com`
      : undefined),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || undefined,
};

const EMULATOR = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL;

export function firebaseClientConfigured(): boolean {
  return Boolean(config.apiKey && config.projectId);
}

let pending: Promise<Auth | null> | null = null;

export function firebaseAuth(): Promise<Auth | null> {
  if (!firebaseClientConfigured()) return Promise.resolve(null);
  pending ??= (async () => {
    const [{ initializeApp, getApps }, authMod] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
    ]);
    const app: FirebaseApp = getApps()[0] ?? initializeApp(config);
    const auth = authMod.getAuth(app);
    auth.useDeviceLanguage();
    if (EMULATOR && !(auth as Auth & { emulatorConfig?: unknown }).emulatorConfig) {
      authMod.connectAuthEmulator(auth, EMULATOR, { disableWarnings: true });
    }
    return auth;
  })();
  return pending;
}

/** Plain-English messages for Firebase's error codes. */
export function friendlyAuthError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "That email and password don’t match. Try again, or reset your password.";
    case "auth/email-already-in-use":
      return "There’s already an account with that email. Sign in instead.";
    case "auth/invalid-email":
      return "That doesn’t look like an email address.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Pick a longer password: at least 8 characters.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes, or reset your password.";
    case "auth/network-request-failed":
      return "Couldn’t reach the sign-in server. Check your connection.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google window. Allow pop-ups for this site and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return "";
    case "auth/account-exists-with-different-credential":
      return "That email already signs in another way. Use email and password.";
    case "auth/user-disabled":
      return "This account has been switched off. Reply to any firstoffer email for help.";
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
    case "auth/invalid-api-key":
      return "Sign-in isn’t fully set up yet. Try again later.";
    case "auth/web-storage-unsupported":
      return "This browser blocks the storage sign-in needs. Try another browser.";
    default:
      return "Something went wrong signing in. Try again.";
  }
}
