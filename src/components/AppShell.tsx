"use client";

import { MotionConfig } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "./BrandMark";
import { AccountDock } from "./auth/AccountDock";
import { Avatar } from "./auth/Avatar";
import { useAccount } from "@/lib/auth/account";
import { IconBookmark, IconCards, IconUser } from "./Icons";

function useNavItems() {
  const pathname = usePathname();
  return [
    { href: "/stack", label: "Swipe", Icon: IconCards, active: pathname.startsWith("/stack") },
    {
      href: "/tracker",
      label: "Saved",
      Icon: IconBookmark,
      active: pathname.startsWith("/tracker") || pathname.startsWith("/docs"),
    },
    {
      href: "/account",
      label: "Account",
      Icon: IconUser,
      active:
        pathname.startsWith("/account") ||
        pathname.startsWith("/billing") ||
        pathname.startsWith("/download") ||
        pathname.startsWith("/feedback"),
    },
  ];
}

function HeaderNav() {
  const items = useNavItems();

  return (
    <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`nav-link nav-pill text-sm font-bold ${
            item.active ? "is-active" : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function BottomNav() {
  const items = useNavItems();
  const { user } = useAccount();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line-strong)] bg-[color-mix(in_srgb,var(--panel)_94%,transparent)] backdrop-blur-md sm:hidden"
      aria-label="Main"
      style={{ paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-3">
        {items.map(({ href, label, Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`nav-link tabbar-link flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[0.74rem] font-bold ${
              active ? "is-active" : "text-[var(--muted)]"
            }`}
          >
            <span className={`tabbar-icon ${href === "/account" && user ? "tabbar-avatar" : ""}`}>
              {href === "/account" && user ? <Avatar user={user} size={22} /> : <Icon size={19} />}
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function AppShell({
  children,
  showNav = true,
  bleed = false,
  flush = false,
  headerAction,
}: {
  children: React.ReactNode;
  showNav?: boolean;
  bleed?: boolean;
  /** Landing: no inset, sections set their own spacing. */
  flush?: boolean;
  /** Shown on the right of the header when the nav is hidden. */
  headerAction?: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative z-10 flex min-h-dvh flex-1 flex-col">
        <header className="relative z-20" style={{ paddingTop: "env(safe-area-inset-top)" }}>
          <div
            className={`mx-auto flex w-full items-center justify-between px-5 py-3.5 sm:px-8 sm:py-4 ${
              bleed || flush ? "max-w-6xl" : "max-w-5xl"
            }`}
          >
            <Link href="/" aria-label="firstoffer home" className="rounded-md">
              <BrandMark size="sm" />
            </Link>
            {showNav ? (
              <Suspense fallback={<div className="hidden h-8 w-60 sm:block" />}>
                <HeaderNav />
              </Suspense>
            ) : (
              headerAction
            )}
          </div>
        </header>

        <main
          className={`page-enter relative z-10 mx-auto flex w-full flex-1 flex-col ${
            flush
              ? showNav
                ? "px-0 pb-28 pt-0 sm:pb-10"
                : "px-0 pb-0 pt-0"
              : showNav
                ? "px-5 pb-28 pt-4 sm:px-8 sm:pb-12 sm:pt-8"
                : "px-5 pb-10 pt-4 sm:px-8 sm:pb-12 sm:pt-6"
          } ${bleed || flush ? "max-w-6xl" : "max-w-5xl"}`}
        >
          {children}
        </main>

        {showNav && (
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
        )}
        {showNav && (
          <Suspense fallback={null}>
            <AccountDock />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
