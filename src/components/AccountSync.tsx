"use client";

import { useEffect, useRef } from "react";
import { useAccount } from "@/lib/auth/account";
import { applySyncBlob, exportSyncBlob, subscribeAppState, useHasHydrated } from "@/lib/store";
import { mergeSync, readSyncBlob, syncFingerprint, type SyncBlob } from "@/lib/sync-blob";

/** Wait this long after the last change before sending, so a swipe streak is one upload. */
const PUSH_DELAY_MS = 2500;

type Pulled = { configured: boolean; blob: SyncBlob | null } | null;

async function pull(): Promise<Pulled> {
  try {
    const res = await fetch("/api/sync", { cache: "no-store", credentials: "same-origin" });
    const data = (await res.json()) as { configured?: boolean; blob?: unknown };
    if (data.configured === false) return { configured: false, blob: null };
    if (!res.ok) return null;
    return { configured: true, blob: readSyncBlob(data.blob) };
  } catch {
    return null;
  }
}

async function push(blob: SyncBlob): Promise<boolean> {
  try {
    const res = await fetch("/api/sync", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blob }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Keeps this device and the signed-in account in step. Invisible.
 * On sign-in and whenever the app comes back to the front: fetch the account's
 * copy and merge it in. After local changes: merge with the latest account copy
 * and send it back. Signed out, it does nothing and nothing leaves the device.
 */
export function AccountSync() {
  const hydrated = useHasHydrated();
  const { ready, user } = useAccount();
  const signedIn = ready && Boolean(user);
  const email = user?.email ?? "";
  const lastSent = useRef("");
  const busy = useRef(false);
  const again = useRef(false);
  const off = useRef(false);

  useEffect(() => {
    if (!hydrated || !signedIn) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    off.current = false;
    lastSent.current = "";

    // Pull, merge, write locally, push if the account copy is behind. One at a time.
    async function syncNow() {
      if (stopped || off.current) return;
      if (busy.current) {
        again.current = true;
        return;
      }
      busy.current = true;
      try {
        const remote = await pull();
        if (stopped || !remote) return;
        if (!remote.configured) {
          off.current = true;
          return;
        }
        const local = exportSyncBlob();
        const merged = remote.blob ? mergeSync(local, remote.blob) : local;
        const mergedPrint = syncFingerprint(merged);
        if (mergedPrint !== syncFingerprint(local)) applySyncBlob(merged);
        // Re-read: the store cleans what it was given, send exactly what it kept.
        const kept = exportSyncBlob();
        const keptPrint = syncFingerprint(kept);
        const remotePrint = remote.blob ? syncFingerprint(remote.blob) : "";
        if (keptPrint !== remotePrint && keptPrint !== lastSent.current) {
          if (await push(kept)) lastSent.current = keptPrint;
        } else {
          lastSent.current = keptPrint;
        }
      } finally {
        busy.current = false;
        if (again.current && !stopped) {
          again.current = false;
          schedule();
        }
      }
    }

    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void syncNow(), PUSH_DELAY_MS);
    }

    const unsubscribe = subscribeAppState(() => {
      if (off.current) return;
      if (syncFingerprint(exportSyncBlob()) === lastSent.current) return;
      schedule();
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") void syncNow();
      else if (timer) {
        // Leaving the app: send now rather than lose the last swipes.
        clearTimeout(timer);
        timer = null;
        void syncNow();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    void syncNow();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hydrated, signedIn, email]);

  return null;
}
