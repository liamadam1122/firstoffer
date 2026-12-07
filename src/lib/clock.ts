import { fetchRetry } from "@/lib/net";

let offsetMs = 0;
let syncing: Promise<void> | null = null;

/** ISO time from the server clock. Falls back only if that route never answers. */
export function serverNowISO(): string {
  return new Date(Date.now() + offsetMs).toISOString();
}

export function syncServerClock(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (!syncing) {
    syncing = (async () => {
      try {
        const res = await fetchRetry("/api/time", { cache: "no-store" }, 8000);
        if (!res.ok) return;
        const data = (await res.json()) as { now?: string };
        const ms = data.now ? Date.parse(data.now) : NaN;
        if (Number.isFinite(ms)) offsetMs = ms - Date.now();
      } catch {
        syncing = null;
      }
    })();
  }
  return syncing;
}

if (typeof window !== "undefined") {
  void syncServerClock();
}
