"use client";

import { useSyncExternalStore } from "react";

/** The signed-in account as this page knows it. The httpOnly cookie is the truth. */
export type Account = {
  email: string;
  name: string | null;
  picture: string | null;
  provider: string;
};

type Snapshot = {
  ready: boolean;
  configured: boolean;
  /** firstoffer's own email + password accounts are on. */
  accounts: boolean;
  /** Google sign-in (Firebase) is on. */
  google: boolean;
  user: Account | null;
};

let snapshot: Snapshot = { ready: false, configured: true, accounts: false, google: false, user: null };
const listeners = new Set<() => void>();
let inflight: Promise<Snapshot> | null = null;

function emit(next: Snapshot) {
  snapshot = next;
  for (const l of listeners) l();
}

export function refreshAccount(): Promise<Snapshot> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" });
      const data = (await res.json()) as {
        configured?: boolean;
        accounts?: boolean;
        google?: boolean;
        user?: Account | null;
      };
      emit({
        ready: true,
        configured: data.configured !== false,
        accounts: data.accounts === true,
        google: data.google === true,
        user: data.user ?? null,
      });
    } catch {
      // Offline: keep what we knew, but stop showing a spinner.
      emit({ ...snapshot, ready: true });
    } finally {
      inflight = null;
    }
    return snapshot;
  })();
  return inflight;
}

export function setAccount(user: Account | null) {
  emit({ ...snapshot, ready: true, user });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!snapshot.ready && !inflight) void refreshAccount();
  return () => listeners.delete(listener);
}

const SERVER: Snapshot = { ready: false, configured: true, accounts: false, google: false, user: null };

export function useAccount(): Snapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER,
  );
}

export async function signOut(): Promise<void> {
  await fetch("/api/auth/session", {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
  }).catch(() => undefined);
  try {
    const { firebaseAuth } = await import("./firebase-client");
    const auth = await firebaseAuth();
    if (auth) await (await import("firebase/auth")).signOut(auth);
  } catch {
    // Firebase not configured or offline: the cookie is gone, that's what counts.
  }
  setAccount(null);
}

/** Only same-site paths, so ?next= can't bounce someone to another site. */
export function safeNext(value: string | null | undefined, fallback = "/stack"): string {
  if (!value || typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/login") || value.startsWith("/api/")) return fallback;
  return value.slice(0, 300);
}
