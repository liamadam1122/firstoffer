"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "./BrandMark";

const NAV = [
  { href: "/stack", label: "Swipe" },
  { href: "/tracker", label: "Tracker" },
];

function NavPills() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-0.5 rounded-full border border-[var(--line)] bg-[var(--ink-soft)]/80 p-1 backdrop-blur-md">
      {NAV.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              active
                ? "bg-[var(--lime)] text-[var(--ink)]"
                : "text-[var(--muted)] hover:text-[var(--cream)]"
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
}: {
  children: React.ReactNode;
  showNav?: boolean;
}) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="atmosphere-blob atmosphere-blob-a" />
        <div className="atmosphere-blob atmosphere-blob-b" />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="group">
          <BrandMark size="sm" />
        </Link>
        {showNav && (
          <Suspense
            fallback={
              <div className="h-9 w-36 rounded-full border border-[var(--line)] bg-[var(--ink-soft)]/80" />
            }
          >
            <NavPills />
          </Suspense>
        )}
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pb-12 sm:px-8">
        {children}
      </main>
    </div>
  );
}
