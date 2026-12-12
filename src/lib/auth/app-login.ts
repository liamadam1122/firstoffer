"use client";

/**
 * Google blocks its sign-in page inside app windows (embedded webviews), so
 * the desktop and Android apps send it to the person's normal browser:
 *
 *  1. The app makes a secret verifier, keeps it in its own storage and opens
 *     /login/app?c=<SHA-256 of it> in the system browser.
 *  2. After Google, the browser gets a one-time code and opens
 *     firstoffer://auth?code=..., which brings the app back to the front.
 *  3. The app loads /login/finish?code=..., which sends the code with the
 *     verifier. Only the window that started can finish, so a stolen code or
 *     a link someone else started is useless.
 */

const KEY = "fo_app_login";
const MAX_AGE_MS = 15 * 60 * 1000;

declare global {
  interface Window {
    __FIRSTOFFER_APP__?: string;
    __FIRSTOFFER_APP_LOGIN__?: number;
  }
}

export type AppShell = "desktop" | "android" | null;

export function appShell(): AppShell {
  if (typeof window === "undefined") return null;
  if (window.__FIRSTOFFER_APP__ === "desktop") return "desktop";
  if (/firstofferApp\/android/.test(navigator.userAgent)) return "android";
  return null;
}

/** App builds that can catch firstoffer://auth links. Older ones fall back to email. */
export function appCanUseBrowserLogin(): boolean {
  const shell = appShell();
  if (shell === "desktop") return window.__FIRSTOFFER_APP_LOGIN__ === 1;
  if (shell === "android") return /firstofferLogin\/1/.test(navigator.userAgent);
  return false;
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function challengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(digest));
}

/** Opens the system browser on the sign-in page. */
export async function startBrowserLogin(next: string): Promise<void> {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = await challengeOf(verifier);
  localStorage.setItem(KEY, JSON.stringify({ verifier, next, at: Date.now() }));
  const target = new URL("/login/app", location.origin);
  target.searchParams.set("c", challenge);
  // Both app shells hand firstoffer-open: links to the operating system.
  location.href = `firstoffer-open:${encodeURIComponent(target.href)}`;
}

export function pendingBrowserLogin(): { verifier: string; next: string } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { verifier?: unknown; next?: unknown; at?: unknown };
    if (typeof data.verifier !== "string" || typeof data.at !== "number") return null;
    if (Date.now() - data.at > MAX_AGE_MS) return null;
    return { verifier: data.verifier, next: typeof data.next === "string" ? data.next : "/stack" };
  } catch {
    return null;
  }
}

export function clearBrowserLogin() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Only codes our server makes: h1.<base64url>. */
export function validHandoffCode(code: string | null): code is string {
  return typeof code === "string" && /^h1\.[A-Za-z0-9_-]{40,2900}$/.test(code);
}
