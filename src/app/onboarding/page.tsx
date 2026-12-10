"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";

/** Account replaced the old step form. Keep this path for old links. */
export default function OnboardingRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/account");
  }, [router]);

  return (
    <AppShell showNav={false}>
      <p className="py-24 text-[var(--muted)]">Opening your account…</p>
    </AppShell>
  );
}
