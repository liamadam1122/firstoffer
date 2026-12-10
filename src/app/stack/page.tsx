"use client";

import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { StackScreen } from "./stack-screen";

export default function StackPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="py-24 text-[var(--muted)]">Loading your jobs…</p>
        </AppShell>
      }
    >
      <StackScreen />
    </Suspense>
  );
}
