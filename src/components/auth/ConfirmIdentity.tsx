"use client";

import { useRef, useState } from "react";
import type { User } from "firebase/auth";
import { appShell } from "@/lib/auth/app-login";
import { firebaseAuth, friendlyAuthError } from "@/lib/auth/firebase-client";
import type { Account } from "@/lib/auth/account";

/**
 * "Confirm it's you" before a sensitive change. Signs in to Firebase again
 * (password or Google) and has the server check it's the same account as the
 * session, then hands the fresh Firebase user to the caller.
 */
export function ConfirmIdentity({
  account,
  actionLabel,
  onConfirmed,
}: {
  account: Account;
  actionLabel: string;
  onConfirmed: (user: User) => Promise<void> | void;
}) {
  const google = account.provider === "google.com";
  const [usePassword, setUsePassword] = useState(!google);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const inApp = typeof window !== "undefined" && appShell() != null;

  async function confirm(kind: "google" | "password") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const auth = await firebaseAuth();
      if (!auth) throw new Error("Sign-in isn’t switched on yet.");
      const fb = await import("firebase/auth");
      let user: User;
      if (kind === "google") {
        const provider = new fb.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account", login_hint: account.email });
        user = (await fb.signInWithPopup(auth, provider)).user;
      } else {
        user = (await fb.signInWithEmailAndPassword(auth, account.email, password)).user;
      }
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ action: "verify", idToken: await user.getIdToken(true) }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await fb.signOut(auth).catch(() => undefined);
        throw new Error(data.error || "We couldn’t confirm it’s you.");
      }
      setPassword("");
      await onConfirmed(user);
    } catch (e) {
      const msg = e instanceof Error && !("code" in e) ? e.message : friendlyAuthError(e);
      if (msg) setError(msg);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="confirm-box">
      <p className="text-sm font-bold text-[var(--ink)]">First, confirm it’s you</p>
      <p className="mt-1 text-sm text-[var(--muted)]">
        So nobody with your unlocked phone or laptop can {actionLabel}.
      </p>
      {!usePassword ? (
        inApp ? (
          <p className="notice mt-3 text-sm">
            Google sign-in can’t open inside the app. Do this on firstoffer in your browser, or use
            your password if you’ve added one.{" "}
            <button type="button" className="login-link" onClick={() => setUsePassword(true)}>
              Use password
            </button>
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              className="btn-google !w-auto !min-h-0 px-4 py-2 text-sm"
              disabled={busy}
              onClick={() => void confirm("google")}
            >
              {busy ? "Opening Google…" : "Confirm with Google"}
            </button>
            <button type="button" className="login-link text-sm" onClick={() => setUsePassword(true)}>
              Use password instead
            </button>
          </div>
        )
      ) : (
        <form
          className="mt-3 flex flex-wrap items-stretch gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void confirm("password");
          }}
        >
          <label className="sr-only" htmlFor="confirm-password">
            Current password
          </label>
          <input
            id="confirm-password"
            className="field min-w-0 flex-1 !py-2"
            type="password"
            autoComplete="current-password"
            placeholder="Current password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary !w-auto !min-h-0 shrink-0 !px-4 !py-2 text-sm" disabled={busy || !password}>
            {busy ? "Checking…" : "Confirm"}
          </button>
          {google && (
            <button type="button" className="login-link basis-full text-left text-sm" onClick={() => setUsePassword(false)}>
              Use Google instead
            </button>
          )}
        </form>
      )}
      {error && (
        <p className="login-error mt-3" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
