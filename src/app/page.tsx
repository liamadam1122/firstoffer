"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { useAppState, useHasHydrated } from "@/lib/store";
import { profileReady } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const ready = profileReady(state.profile);

  useEffect(() => {
    if (!hydrated || !ready) return;
    router.replace("/stack");
  }, [hydrated, ready, router]);

  if (!hydrated || ready) {
    return (
      <AppShell showNav={false}>
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell showNav={false}>
      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-8">
        <h1 className="page-title">First jobs near you.</h1>
        <p className="page-lede mt-4">
          A few questions, then you swipe the ones you want.
        </p>
        <Link href="/onboarding" className="btn-primary mt-8 w-fit">
          let’s start
        </Link>
      </section>
    </AppShell>
  );
}
