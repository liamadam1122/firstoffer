"use client";

import { useEffect, useState } from "react";
import { fetchRetry } from "@/lib/net";
import { setBilling, useAppState, useHasHydrated } from "@/lib/store";

/** Ask Stripe before treating this browser as paid. No keys means unpaid. */
export function useStripeBilling(): boolean {
  const hydrated = useHasHydrated();
  const { billing, clientRef } = useAppState();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    let cancel = false;
    const sessionId = billing.sessionId;
    const params = new URLSearchParams();
    if (sessionId) params.set("session_id", sessionId);
    if (clientRef) params.set("client_ref", clientRef);
    const q = params.toString() ? `?${params.toString()}` : "";
    (async () => {
      try {
        const res = await fetchRetry(
          `/api/billing/status${q}`,
          { cache: "no-store" },
          10000,
        );
        const data = (await res.json()) as {
          configured?: boolean;
          active?: boolean;
          plan?: "weekly" | "monthly" | null;
          dev?: boolean;
        };
        if (cancel) return;
        if (
          data.configured &&
          data.active &&
          (data.plan === "weekly" || data.plan === "monthly")
        ) {
          setBilling({ plan: data.plan, active: true, sessionId, dev: data.dev === true });
          return;
        }
        if (billing.active) setBilling({ plan: "free", active: false });
      } catch {
        // Fail closed: a network error must not keep a local paid flag.
        if (!cancel && billing.active) setBilling({ plan: "free", active: false });
      } finally {
        if (!cancel) setReady(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [hydrated, billing.active, billing.sessionId, clientRef]);

  return ready;
}
