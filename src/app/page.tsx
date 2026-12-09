"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { BrandMark } from "@/components/BrandMark";
import { useAppState, useHasHydrated } from "@/lib/store";
import { profileReady } from "@/lib/types";

export default function HomePage() {
  const hydrated = useHasHydrated();
  const state = useAppState();
  const ready = hydrated && profileReady(state.profile);

  return (
    <AppShell showNav={ready} flush>
      <section className="hero-stage flex w-full flex-1 flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <BrandMark size="hero" as="h1" />
        </motion.div>

        <motion.p
          className="mt-6 max-w-xl font-display text-[1.55rem] leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-[1.9rem]"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          First jobs near you, ready to swipe.
        </motion.p>

        <motion.p
          className="page-lede mt-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.22 }}
        >
          Cafe and shop jobs near you. Save the ones you want, then email them
          yourself.
        </motion.p>

        <motion.div
          className="btn-row mt-9 flex flex-wrap items-center gap-3"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.34 }}
        >
          {ready ? (
            <>
              <Link href="/stack" className="btn-primary w-fit">
                see the jobs
              </Link>
              <Link href="/login" className="btn-ghost w-fit">
                your login
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-primary w-fit">
                open your account
              </Link>
              <Link href="/account" className="btn-ghost w-fit">
                set up without restore
              </Link>
            </>
          )}
        </motion.div>
      </section>
    </AppShell>
  );
}
