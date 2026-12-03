"use client";

import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { useState } from "react";
import type { Job } from "@/data/jobs";

type Props = {
  jobs: Job[];
  onSkip: (job: Job) => void;
  onLike: (job: Job) => void;
};

export function SwipeDeck({ jobs, onSkip, onLike }: Props) {
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const current = jobs[0];

  if (!current) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-[1.6rem] border border-dashed border-[var(--line-strong)] bg-[var(--panel)]/50 px-6 py-16 text-center">
        <p className="page-title">stack cleared</p>
        <p className="page-lede mx-auto mt-3">
          You burned through the seed roles. Check Tracker for anything you liked, or refresh prefs later.
        </p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-[22rem] flex-1 flex-col sm:max-w-md">
      <div className="relative min-h-[26rem] flex-1 sm:min-h-[28rem]">
        {jobs.slice(0, 3).map((job, index) => (
          <div
            key={job.id}
            className="absolute inset-0"
            style={{
              zIndex: 10 - index,
              transform:
                index === 0
                  ? undefined
                  : `scale(${1 - index * 0.035}) translateY(${index * 12}px)`,
              opacity: index === 0 ? 1 : 0.5 - index * 0.12,
            }}
          >
            {index === 0 ? (
              <SwipeCard
                job={job}
                exitDir={exitDir}
                onSkip={() => {
                  setExitDir("left");
                  window.setTimeout(() => {
                    onSkip(job);
                    setExitDir(null);
                  }, 220);
                }}
                onLike={() => {
                  setExitDir("right");
                  window.setTimeout(() => {
                    onLike(job);
                    setExitDir(null);
                  }, 220);
                }}
              />
            ) : (
              <JobCardStatic job={job} />
            )}
          </div>
        ))}
      </div>

      <div className="mt-7 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => {
            setExitDir("left");
            window.setTimeout(() => {
              onSkip(current);
              setExitDir(null);
            }, 220);
          }}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--panel)] text-lg text-[var(--coral)] transition hover:bg-[rgba(232,122,98,0.12)] active:scale-95"
          aria-label="Skip"
        >
          ✕
        </button>
        <button
          type="button"
          onClick={() => {
            setExitDir("right");
            window.setTimeout(() => {
              onLike(current);
              setExitDir(null);
            }, 220);
          }}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--lime)] text-lg text-[var(--ink)] transition hover:brightness-105 active:scale-95"
          aria-label="Like and tailor docs"
        >
          →
        </button>
      </div>
      <p className="mt-4 text-center text-sm text-[var(--muted)]">
        drag · left skip · right unlock docs
      </p>
    </div>
  );
}

function SwipeCard({
  job,
  onSkip,
  onLike,
  exitDir,
}: {
  job: Job;
  onSkip: () => void;
  onLike: () => void;
  exitDir: "left" | "right" | null;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const likeOpacity = useTransform(x, [40, 120], [0, 1]);
  const nopeOpacity = useTransform(x, [-120, -40], [1, 0]);

  return (
    <AnimatePresence>
      <motion.div
        key={job.id}
        style={{ x, rotate }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDragEnd={(_, info) => {
          if (info.offset.x > 120 || info.velocity.x > 700) onLike();
          else if (info.offset.x < -120 || info.velocity.x < -700) onSkip();
        }}
        initial={{ scale: 0.97, opacity: 0.7 }}
        animate={
          exitDir === "left"
            ? { x: -420, opacity: 0, rotate: -16 }
            : exitDir === "right"
              ? { x: 420, opacity: 0, rotate: 16 }
              : { scale: 1, opacity: 1, x: 0 }
        }
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
      >
        <JobCardStatic job={job}>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute left-5 top-5 rounded-lg border border-[var(--lime)] bg-[var(--ink)]/40 px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--lime)] backdrop-blur-sm"
          >
            apply
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="pointer-events-none absolute right-5 top-5 rounded-lg border border-[var(--coral)] bg-[var(--ink)]/40 px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--coral)] backdrop-blur-sm"
          >
            skip
          </motion.div>
        </JobCardStatic>
      </motion.div>
    </AnimatePresence>
  );
}

function JobCardStatic({
  job,
  children,
}: {
  job: Job;
  children?: React.ReactNode;
}) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-[var(--line)] bg-[var(--panel)] shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
      <div
        className="relative h-32 shrink-0 sm:h-36"
        style={{
          background: `linear-gradient(150deg, ${job.accent}99, var(--panel) 72%)`,
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(255,255,255,0.16),transparent_48%)]" />
        <div className="absolute bottom-4 left-5 right-5 sm:bottom-5 sm:left-6">
          <p className="eyebrow uppercase tracking-[0.14em]">
            {job.type.replace("-", " ")}
          </p>
          <h2 className="mt-1 font-display text-[1.65rem] font-bold text-[var(--cream)] sm:text-[1.85rem]">
            {job.company}
          </h2>
        </div>
        {children}
      </div>

      <div className="flex flex-1 flex-col gap-3.5 p-5 sm:p-6">
        <div>
          <h3 className="text-[1.05rem] font-semibold leading-snug text-[var(--cream)]">
            {job.title}
          </h3>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            {job.location}
            {job.remote ? " · remote ok" : ""}
            {job.payBand ? ` · ${job.payBand}` : ""}
          </p>
        </div>

        <p className="text-sm leading-relaxed text-[rgba(238,241,246,0.76)]">
          {job.matchWhy}
        </p>

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {job.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs text-[var(--muted)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <p className="text-xs text-[var(--muted)]">{job.deadline}</p>
      </div>
    </article>
  );
}
