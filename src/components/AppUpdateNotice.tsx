"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchLatestRelease } from "@/lib/app-downloads";

const CHECKED_KEY = "firstoffer-app-update-checked";
const DAY_MS = 24 * 60 * 60 * 1000;

function newer(latest: string, current: string): boolean {
  const a = latest.replace(/^v/, "").split(".").map(Number);
  const b = current.replace(/^v/, "").split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

/**
 * Inside the desktop app only: once a day, check GitHub for a newer app shell.
 * Everything you see in the app already updates by itself; this only covers
 * the rare change to the window around it.
 */
export function AppUpdateNotice() {
  const [latest, setLatest] = useState<string | null>(null);

  useEffect(() => {
    const w = window as Window & { __FIRSTOFFER_APP_VERSION__?: string };
    const current = w.__FIRSTOFFER_APP_VERSION__;
    if (!current) return;
    const last = Number(window.localStorage.getItem(CHECKED_KEY) || 0);
    if (Date.now() - last < DAY_MS) return;
    const controller = new AbortController();
    fetchLatestRelease(controller.signal).then((release) => {
      if (!release?.version) return;
      window.localStorage.setItem(CHECKED_KEY, String(Date.now()));
      if (newer(release.version, current)) setLatest(release.version);
    });
    return () => controller.abort();
  }, []);

  if (!latest) return null;
  return (
    <div className="app-update" role="status">
      <span>A new firstoffer app ({latest}) is ready.</span>
      <Link href="/download" className="btn-text text-sm" onClick={() => setLatest(null)}>
        Get it
      </Link>
      <button type="button" className="app-update-close" aria-label="Not now" onClick={() => setLatest(null)}>
        ×
      </button>
    </div>
  );
}
