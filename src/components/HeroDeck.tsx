"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { IconClock, IconHeart, IconPin, IconX } from "./Icons";

/** Made-up example cards for the landing page. Labeled as examples on screen. */
const EXAMPLES = [
  {
    place: "Rosie’s Bakery",
    role: "Counter help",
    pay: "$15 / hr",
    hours: "Weekends, 10–15 hrs",
    trip: "0.6 mi",
    dir: "right" as const,
  },
  {
    place: "Harbor Scoops",
    role: "Ice cream scooper",
    pay: "$14–$16 / hr",
    hours: "Evenings, summer",
    trip: "1.2 mi",
    dir: "left" as const,
  },
  {
    place: "Little Fig Café",
    role: "Barista, no experience needed",
    pay: "$16 / hr + tips",
    hours: "2–3 shifts a week",
    trip: "0.9 mi",
    dir: "right" as const,
  },
  {
    place: "Main St. Market",
    role: "Cashier",
    pay: "$15.50 / hr",
    hours: "After school, 12 hrs",
    trip: "2.1 mi",
    dir: "right" as const,
  },
];

const heroExit = {
  exit: (dir: "left" | "right") => ({
    x: dir === "right" ? 420 : -420,
    rotate: dir === "right" ? 20 : -20,
    opacity: 0,
    transition: { duration: 0.45, ease: [0.32, 0, 0.67, 0] as const },
  }),
};

export function HeroDeck() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [stamp, setStamp] = useState<"left" | "right" | null>(null);

  useEffect(() => {
    if (reduce) return;
    let stampTimer = 0;
    const cycle = window.setTimeout(() => {
      setStamp(EXAMPLES[index % EXAMPLES.length].dir);
      stampTimer = window.setTimeout(() => {
        setStamp(null);
        setIndex((n) => n + 1);
      }, 650);
    }, 2600);
    return () => {
      window.clearTimeout(cycle);
      window.clearTimeout(stampTimer);
    };
  }, [index, reduce]);

  const cards = [0, 1, 2].map((offset) => {
    const n = index + offset;
    return { key: n, data: EXAMPLES[n % EXAMPLES.length], depth: offset };
  });
  const leavingDir = EXAMPLES[(index + EXAMPLES.length - 1) % EXAMPLES.length].dir;

  return (
    <div className="relative mx-auto w-full max-w-[22rem]" aria-hidden="true">
      <div className="relative h-[23rem]">
        <AnimatePresence initial={false} custom={leavingDir}>
          {cards
            .map(({ key, data, depth }) => (
              <motion.div
                key={key}
                className="absolute inset-x-0 top-0"
                style={{ zIndex: 10 - depth, transformOrigin: "50% 90%" }}
                initial={{ scale: 0.86, y: 36, opacity: 0 }}
                animate={{
                  scale: 1 - depth * 0.05,
                  y: depth * 16,
                  opacity: depth > 1 ? 0.5 : 1,
                  x: depth === 0 && stamp ? (stamp === "right" ? 26 : -26) : 0,
                  rotate: depth === 0 && stamp ? (stamp === "right" ? 4 : -4) : 0,
                }}
                variants={heroExit}
                exit="exit"
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
              >
                <article className="sample-card relative">
                  {depth === 0 && (
                    <>
                      <motion.div
                        className="stamp stamp-save"
                        animate={{ opacity: stamp === "right" ? 1 : 0, scale: stamp === "right" ? 1 : 1.3 }}
                        transition={{ duration: 0.2 }}
                      >
                        Save
                      </motion.div>
                      <motion.div
                        className="stamp stamp-skip"
                        animate={{ opacity: stamp === "left" ? 1 : 0, scale: stamp === "left" ? 1 : 1.3 }}
                        transition={{ duration: 0.2 }}
                      >
                        Skip
                      </motion.div>
                    </>
                  )}
                  <div className="sample-card-top">
                    <div className="flex items-center justify-between">
                      <p className="eyebrow inline-flex items-center gap-1.5 text-[var(--ink-soft)]">
                        <IconPin size={13} /> near you
                      </p>
                      <p className="font-mono text-sm font-semibold">{data.trip}</p>
                    </div>
                    <p className="mt-3 font-display text-[1.75rem] font-bold leading-none">
                      {data.place}
                    </p>
                    <p className="mt-2 font-semibold text-[var(--ink-soft)]">{data.role}</p>
                  </div>
                  <div className="flex flex-col gap-3 px-5 pb-5 pt-6">
                    <p>
                      <span className="pay-stamp">{data.pay}</span>
                    </p>
                    <p className="inline-flex items-center gap-2 font-semibold">
                      <IconClock size={17} className="text-[var(--muted)]" />
                      {data.hours}
                    </p>
                    <div className="mt-2 flex items-center justify-between border-t border-dashed border-[var(--line-strong)] pt-4">
                      <span className="deck-btn-face h-11! w-11! shadow-none!">
                        <IconX size={18} strokeWidth={2.4} />
                      </span>
                      <span className="text-xs font-semibold text-[var(--muted)]">
                        swipe or tap
                      </span>
                      <span className="deck-btn-face h-11! w-11! bg-[var(--pop)]! shadow-none!">
                        <IconHeart size={20} strokeWidth={2.2} />
                      </span>
                    </div>
                  </div>
                </article>
              </motion.div>
            ))
            .reverse()}
        </AnimatePresence>
      </div>
      <p className="mt-10 text-center font-mono text-[0.7rem] uppercase tracking-[0.08em] text-[var(--muted)]">
        Example cards
      </p>
    </div>
  );
}
