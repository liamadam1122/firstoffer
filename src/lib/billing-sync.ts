"use client";

import { useEffect, useState } from "react";
import { useAccount } from "@/lib/auth/account";
import { fetchRetry } from "@/lib/net";
import { readAppState, setBilling, useAppState, useHasHydrated } from "@/lib/store";

type Status = {
  configured?: boolean;
  signedIn?: boolean;
  active?: boolean;
  plan?: "weekly" | "monthly" | null;
  dev?: boolean;
  endsAt?: number | null;
};

async function fetchStatus(fresh = false): Promise<Status> {
  const res = await fetchRetry(`/api/billing/status${fresh ? "?fresh=1" : ""}`, { cache: "no-store" }, 10000);
  return (await res.json()) as Status;
}

/**
 * Plans from before accounts were tied to one browser. Once that browser is
 * signed in, move the plan onto the account (server checks it's really theirs).
 */
async function claimOldBrowserPlan(): Promise<boolean> {
  const { billing, clientRef } = readAppState();
  if (!billing.sessionId || !clientRef) return false;
  try {
    const res = await fetchRetry("/api/billing/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: billing.sessionId, clientRef }),
    });
    const data = (await res.json()) as { ok?: boolean; code?: string };
    // Done with the old id either way, unless Stripe was just unreachable.
    if (data.ok || ["nothing", "taken", "has-own"].includes(data.code || "")) {
      setBilling({ ...readAppState().billing, sessionId: undefined });
    }
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

/** Ask the server before treating this device as paid. No keys means unpaid. */
export function useStripeBilling(): boolean {
  const hydrated = useHasHydrated();
  const { ready: accountReady, user } = useAccount();
  const { billing } = useAppState();
  const [ready, setReady] = useState(false);
  const email = user?.email ?? null;

  useEffect(() => {
    if (!hydrated || !accountReady) return;
    let cancel = false;
    (async () => {
      try {
        let data = await fetchStatus();
        if (cancel) return;
        if (data.configured && data.signedIn && !data.active && (await claimOldBrowserPlan())) {
          data = await fetchStatus(true);
          if (cancel) return;
        }
        if (data.configured && data.active && (data.plan === "weekly" || data.plan === "monthly")) {
          setBilling({
            plan: data.plan,
            active: true,
            dev: data.dev === true,
            endsAt: typeof data.endsAt === "number" ? data.endsAt : undefined,
          });
          return;
        }
        if (readAppState().billing.active) {
          setBilling({ plan: "free", active: false, sessionId: readAppState().billing.sessionId });
        }
      } catch {
        // Fail closed: a network error must not keep a local paid flag.
        if (!cancel && readAppState().billing.active) {
          setBilling({ plan: "free", active: false, sessionId: readAppState().billing.sessionId });
        }
      } finally {
        if (!cancel) setReady(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [hydrated, accountReady, email, billing.active]);

  return ready;
}
