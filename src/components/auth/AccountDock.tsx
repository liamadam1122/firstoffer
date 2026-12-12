"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useAccount } from "@/lib/auth/account";
import { readAppState, setBilling, setProfile, useAppState } from "@/lib/store";
import { PAYWALL_ON } from "@/lib/paywall";
import { Avatar } from "./Avatar";

/**
 * Bottom-right account button (desktop): your picture, and a menu with your
 * account, plan and sign out. Also keeps the profile's name and email in step
 * with the signed-in account, since applications are signed with them.
 */
export function AccountDock() {
  const { ready, user } = useAccount();
  const { billing } = useAppState();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useIdentitySync();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close on navigation.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [pathname]);

  if (!ready || pathname.startsWith("/login")) return null;

  if (!user) {
    return (
      <div className="account-dock hidden lg:block">
        <Link href={`/login?next=${encodeURIComponent(pathname || "/stack")}`} className="account-dock-button">
          <Avatar user={null} size={30} />
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="account-dock hidden lg:block" ref={root}>
      <AnimatePresence>
        {open && (
          <motion.div
            className="account-menu"
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="account-menu-head">
              <Avatar user={user} size={40} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--ink)]">{user.name || "Your account"}</p>
                <p className="truncate font-mono text-[0.72rem] text-[var(--muted)]">{user.email}</p>
                {(PAYWALL_ON || (billing.active && !billing.dev)) && (
                  <p className="mt-0.5 text-[0.72rem] font-semibold text-[var(--ink-soft)]">
                    {billing.active ? (
                      <>
                        <span className="status-dot mr-1.5 !h-[0.45rem] !w-[0.45rem]" />
                        {billing.dev ? "Full access" : "Plan active"}
                      </>
                    ) : (
                      "No plan yet"
                    )}
                  </p>
                )}
              </div>
            </div>
            <div className="account-menu-list">
              <Link href="/account/settings" role="menuitem">
                Account settings
              </Link>
              <Link href="/account" role="menuitem">
                Your details and search
              </Link>
              {(PAYWALL_ON || (billing.active && !billing.dev)) && (
                <Link href="/billing" role="menuitem">
                  Plan and billing
                </Link>
              )}
              <Link href="/download" role="menuitem">
                Get the app
              </Link>
              <Link href="/feedback" role="menuitem">
                Send feedback
              </Link>
              <div className="account-menu-sep" />
              <button
                type="button"
                role="menuitem"
                onClick={async () => {
                  await signOut();
                  const b = readAppState().billing;
                  if (b.active && !b.dev) setBilling({ plan: "free", active: false });
                  window.location.assign("/");
                }}
              >
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        className="account-dock-button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar user={user} size={30} />
        <span className="truncate">{user.name?.split(" ")[0] || "Account"}</span>
      </button>
    </div>
  );
}

/** Signed-in account's name and email replace whatever the profile had. */
function useIdentitySync() {
  const { user } = useAccount();
  const { profile } = useAppState();
  useEffect(() => {
    if (!user || !profile) return;
    const name = user.name || profile.name;
    if (profile.email === user.email && profile.name === name) return;
    setProfile({ ...profile, email: user.email, name });
  }, [user, profile]);
}
