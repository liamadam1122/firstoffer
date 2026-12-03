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
      <div className="flex flex-1 flex-col items-center justify-center rounded-[2rem] border border-dashed border-white/15 bg-white/5 px-6 py-16 text-center">
        <p className="font-display text-2xl text-white">stack cleared</p>
        <p className="mt-2 max-w-sm text-white/60">
          You burned through the seed roles. Check Tracker for anything you liked, or refresh prefs later.
        </p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col">
      <div className="relative min-h-[28rem] flex-1">
        {jobs.slice(0, 3).map((job, index) => (
          <div
            key={job.id}
            className="absolute inset-0"
            style={{
              zIndex: 10 - index,
              transform:
                index === 0
                  ? undefined
                  : `scale(${1 - index * 0.04}) translateY(${index * 14}px)`,
              opacity: index === 0 ? 1 : 0.55 - index * 0.1,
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

      <div className="mt-6 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => {
            setExitDir("left");
            window.setTimeout(() => {
              onSkip(current);
              setExitDir(null);
            }, 220);
          }}
          className="h-14 w-14 rounded-full border border-white/15 bg-[var(--coral)]/15 text-xl text-[var(--coral)] transition hover:bg-[var(--coral)]/25 active:scale-95"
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
          className="h-14 w-14 rounded-full border border-[var(--lime)]/30 bg-[var(--lime)] text-xl text-[var(--ink)] shadow-[0_0_40px_rgba(184,255,60,0.35)] transition hover:brightness-110 active:scale-95"
          aria-label="Like and tailor docs"
        >
          →
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-white/45">
        drag the card · left skip · right unlock tailored docs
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
  const rotate = useTransform(x, [-200, 200], [-12, 12]);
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
        initial={{ scale: 0.96, opacity: 0.6 }}
        animate={
          exitDir === "left"
            ? { x: -420, opacity: 0, rotate: -18 }
            : exitDir === "right"
              ? { x: 420, opacity: 0, rotate: 18 }
              : { scale: 1, opacity: 1, x: 0 }
        }
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
      >
        <JobCardStatic job={job}>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute left-5 top-5 rounded-md border-2 border-[var(--lime)] px-3 py-1 font-display text-sm font-bold uppercase tracking-widest text-[var(--lime)]"
          >
            apply
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="pointer-events-none absolute right-5 top-5 rounded-md border-2 border-[var(--coral)] px-3 py-1 font-display text-sm font-bold uppercase tracking-widest text-[var(--coral)]"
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
    <article className="relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[var(--panel)] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
      <div
        className="relative h-36 shrink-0"
        style={{
          background: `linear-gradient(145deg, ${job.accent}cc, #0b0d12 70%)`,
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.25),transparent_45%)]" />
        <div className="absolute bottom-4 left-5 right-5">
          <p className="text-xs uppercase tracking-[0.2em] text-white/70">
            {job.type.replace("-", " ")}
          </p>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {job.company}
          </h2>
        </div>
        {children}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-lg font-semibold text-white">{job.title}</h3>
          <p className="mt-1 text-sm text-white/55">
            {job.location}
            {job.remote ? " · remote ok" : ""}
            {job.payBand ? ` · ${job.payBand}` : ""}
          </p>
        </div>

        <p className="text-sm leading-relaxed text-white/80">{job.matchWhy}</p>

        <div className="mt-auto flex flex-wrap gap-2">
          {job.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-white/70"
            >
              {tag}
            </span>
          ))}
        </div>

        <p className="text-xs text-white/40">{job.deadline}</p>
      </div>
    </article>
  );
}
