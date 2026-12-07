"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "./BrandMark";

function useNavItems() {
  const pathname = usePathname();
  const params = useSearchParams();
  const onStack = pathname === "/stack";
  const nearby = onStack && params.get("view") === "nearby";

  return [
    { href: "/stack", label: "swipe", active: onStack && !nearby },
    { href: "/stack?view=nearby", label: "nearby", active: nearby },
    { href: "/tracker", label: "tracker", active: pathname.startsWith("/tracker") },
    { href: "/billing", label: "upgrade", active: pathname.startsWith("/billing") },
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
            item.active
              ? "text-[var(--pop)]"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--paper)] sm:hidden"
      aria-label="Main"
      style={{ paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`nav-link px-1 py-3 text-center text-[0.92rem] font-semibold ${
              item.active ? "text-[var(--pop)]" : "text-[var(--muted)]"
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
}: {
  children: React.ReactNode;
  showNav?: boolean;
  bleed?: boolean;
}) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <div className="wash" />

      <header className="relative z-20 border-b border-[var(--line)]">
        <div
          className={`mx-auto flex w-full items-center justify-between px-5 py-4 sm:px-8 ${
            bleed ? "max-w-6xl" : "max-w-5xl"
          }`}
        >
          <Link href="/">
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
          showNav
            ? "px-5 pb-28 pt-8 sm:px-8 sm:py-10"
            : "px-5 py-8 sm:px-8 sm:py-10"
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
