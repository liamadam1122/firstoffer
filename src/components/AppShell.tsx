"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "./BrandMark";

function useNavItems() {
  const pathname = usePathname();
  return [
    { href: "/", label: "home", active: pathname === "/" },
    { href: "/stack", label: "swipe", active: pathname.startsWith("/stack") },
    { href: "/tracker", label: "saved", active: pathname.startsWith("/tracker") },
    { href: "/account", label: "account", active: pathname.startsWith("/account") },
    { href: "/feedback", label: "feedback", active: pathname.startsWith("/feedback") },
  ];
}

function HeaderNav() {
  const items = useNavItems();

  return (
    <nav className="hidden items-center gap-5 sm:flex" aria-label="Main">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`nav-link text-sm font-semibold ${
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

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_92%,white)] sm:hidden"
      aria-label="Main"
      style={{ paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`nav-link px-0.5 py-3 text-center text-[0.8rem] font-semibold ${
              item.active ? "is-active" : "text-[var(--muted)]"
            }`}
          >
            {item.label}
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
}: {
  children: React.ReactNode;
  showNav?: boolean;
  bleed?: boolean;
  /** Home hero: fill the space under the header with no top inset. */
  flush?: boolean;
}) {
  return (
    <div className="relative flex min-h-dvh flex-1 flex-col">
      <div className="wash" />

      <header className="relative z-20 border-b border-[var(--line)]">
        <div
          className={`mx-auto flex w-full items-center justify-between px-5 sm:px-8 ${
            showNav ? "py-3.5 sm:py-4" : "py-2.5 sm:py-2.5"
          } ${bleed ? "max-w-6xl" : "max-w-5xl"}`}
        >
          <Link href="/" aria-label="FirstOffer home">
            <BrandMark size="sm" />
          </Link>
          {showNav && (
            <Suspense fallback={<div className="hidden h-5 w-52 sm:block" />}>
              <HeaderNav />
            </Suspense>
          )}
        </div>
      </header>

      <main
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col ${
          flush
            ? showNav
              ? "px-0 pb-28 pt-0 sm:px-0 sm:pb-10 sm:pt-0"
              : "px-0 pb-0 pt-0"
            : showNav
              ? "px-5 pb-28 pt-7 sm:px-8 sm:py-10"
              : "px-5 pb-8 pt-6 sm:px-8 sm:pb-10 sm:pt-5"
        } ${bleed ? "max-w-6xl" : "max-w-5xl"}`}
      >
        {children}
      </main>

      {showNav && (
        <Suspense fallback={null}>
          <BottomNav />
        </Suspense>
      )}
    </div>
  );
}
