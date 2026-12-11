"use client";

import { useState } from "react";
import type { Account } from "@/lib/auth/account";

/** Profile picture from Google, or a stamped initial. */
export function Avatar({ user, size = 36, className = "" }: { user: Account | null; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  const initial = user ? (user.name || user.email).trim().charAt(0).toUpperCase() : "";
  return (
    <span
      className={`account-avatar ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.44 }}
      aria-hidden="true"
    >
      {user?.picture && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : user ? (
        initial
      ) : (
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="12" cy="8" r="3.6" />
          <path d="M5 20c1.2-3.6 4-5.4 7-5.4s5.8 1.8 7 5.4" />
        </svg>
      )}
    </span>
  );
}
