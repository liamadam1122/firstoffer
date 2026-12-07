"use client";

import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { useState } from "react";
import type { Job } from "@/lib/job";

type Props = {
  jobs: Job[];
  onSkip: (job: Job) => void;
  onLike: (job: Job) => void;
  emptyTitle?: string;
  emptyBody?: string;
};

export function SwipeDeck({
  jobs,
  onSkip,
  onLike,
  emptyTitle = "stack cleared",
  emptyBody = "that’s the pile for now. check tracker for anything you unlocked.",
}: Props) {
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const current = jobs[0];

  if (!current) {
    return (
      <div className="empty-state">
        <p className="page-title">{emptyTitle}</p>
        <p className="page-lede mt-3">{emptyBody}</p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-[22rem] flex-col sm:mx-0 sm:max-w-md">
      <div className="relative">
        {jobs.slice(0, 2).map((job, index) => (
          <div
            key={job.id}
            className={index === 0 ? "relative z-10" : "absolute inset-0 z-0"}
            style={{
              transform: index === 0 ? undefined : "translate(10px, 10px)",
              opacity: index === 0 ? 1 : 0.35,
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
                  }, 200);
                }}
                onLike={() => {
                  setExitDir("right");
                  window.setTimeout(() => {
                    onLike(job);
                    setExitDir(null);
                  }, 200);
                }}
              />
            ) : (
              <JobCardStatic job={job} />
            )}
          </div>
        ))}
      </div>

      <div className="btn-pair mt-7 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setExitDir("left");
            window.setTimeout(() => {
              onSkip(current);
              setExitDir(null);
            }, 200);
          }}
          className="btn-ghost h-12 flex-1"
          aria-label="Skip"
        >
          skip
        </button>
        <button
          type="button"
          onClick={() => {
            setExitDir("right");
            window.setTimeout(() => {
              onLike(current);
              setExitDir(null);
            }, 200);
          }}
          className="btn-primary h-12 flex-[1.35]"
          aria-label="Like and tailor docs"
        >
          unlock docs →
        </button>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">
        or drag the card left / right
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
  const rotate = useTransform(x, [-200, 200], [-8, 8]);
  const likeOpacity = useTransform(x, [40, 120], [0, 1]);
  const nopeOpacity = useTransform(x, [-120, -40], [1, 0]);

  return (
    <AnimatePresence>
      <motion.div
        key={job.id}
        style={{ x, rotate }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.85}
        onDragEnd={(_, info) => {
          if (info.offset.x > 120 || info.velocity.x > 700) onLike();
          else if (info.offset.x < -120 || info.velocity.x < -700) onSkip();
        }}
        animate={
          exitDir === "left"
            ? { x: -420, opacity: 0, rotate: -12 }
            : exitDir === "right"
              ? { x: 420, opacity: 0, rotate: 12 }
              : { x: 0, opacity: 1 }
        }
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="relative cursor-grab active:cursor-grabbing"
      >
        <JobCardStatic job={job}>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute left-4 top-4 rounded-[0.4rem] border border-[var(--pop)] bg-[var(--paper)] px-2.5 py-1 text-xs font-semibold tracking-[0.06em] text-[var(--pop)]"
          >
            apply
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="pointer-events-none absolute right-4 top-4 rounded-[0.4rem] border border-[var(--ink)] bg-[var(--paper)] px-2.5 py-1 text-xs font-semibold tracking-[0.06em] text-[var(--ink)]"
          >
            skip
          </motion.div>
        </JobCardStatic>
      </motion.div>
    </AnimatePresence>
  );
}

export function JobCardStatic({
  job,
  children,
  locked,
}: {
  job: Job;
  children?: React.ReactNode;
  locked?: boolean;
}) {
  return (
    <article className="sample-card relative flex h-full flex-col">
      <div className="sample-card-top relative h-28 shrink-0 sm:h-32">
        <div className="absolute bottom-4 left-5 right-5">
          <p className="eyebrow">
            {job.kind === "role" ? job.type.replace("-", " ") : job.kind.replace("-", " ")}
            {job.demoOnly ? " · sample" : ""}
          </p>
          <h2 className="mt-1 font-display text-[1.7rem] font-semibold text-[var(--ink)] sm:text-[1.9rem]">
            {job.company}
          </h2>
        </div>
        {children}
      </div>

      <div
        className={`flex flex-1 flex-col gap-3.5 p-5 ${locked ? "select-none blur-[2.5px]" : ""}`}
      >
        <div>
          <h3 className="text-[1.05rem] font-semibold leading-snug text-[var(--ink)]">
            {job.title}
          </h3>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            {job.location}
            {job.remote ? " · remote ok" : ""}
            {job.distanceKm != null ? ` · ~${job.distanceKm} km` : ""}
            {job.payBand ? ` · ${job.payBand}` : ""}
          </p>
        </div>

        <p className="card-copy text-sm leading-relaxed text-[var(--ink-soft)]">
          {job.matchWhy}
        </p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {job.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--line)] px-2.5 py-0.5 text-xs text-[var(--muted)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <p className="text-xs text-[var(--muted)]">
          source: {job.sourceName}
          {job.deadline ? ` · ${job.deadline}` : ""}
        </p>
      </div>

      {locked && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-28 flex items-end bg-[linear-gradient(180deg,transparent,var(--paper))] p-5">
          <p className="text-sm font-semibold text-[var(--ink)]">
            more nearby unlocks with weekly / monthly
          </p>
        </div>
      )}
    </article>
  );
}
