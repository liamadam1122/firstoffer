"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "./BrandMark";

const NAV = [
  { href: "/stack", label: "swipe" },
  { href: "/tracker", label: "tracker" },
  { href: "/billing", label: "upgrade" },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-5">
      {NAV.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`text-sm font-semibold tracking-[0.01em] transition ${
              active
                ? "text-[var(--pop)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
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
            <Suspense fallback={<div className="h-5 w-28" />}>
              <NavLinks />
            </Suspense>
          )}
        </div>
      </header>

      <main
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col px-5 py-8 sm:px-8 sm:py-10 ${
          bleed ? "max-w-6xl" : "max-w-5xl"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
