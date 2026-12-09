"use client";

import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import type { Job } from "@/lib/job";
import { outOfTen, type CardScore } from "@/lib/score";

function cardPlace(location: string): string {
  const first = location.split(/[•|·]/)[0]?.split(",")[0]?.trim() ?? "";
  if (!first || /see posting/i.test(first)) return "";
  return first;
}

type Props = {
  jobs: Job[];
  onSkip: (job: Job) => void;
  onLike: (job: Job) => void;
  wantedIds?: string[];
  onWant?: (job: Job) => void;
  scoreFor?: (job: Job) => CardScore;
  emptyTitle?: string;
  emptyBody?: string;
};

export function SwipeDeck({
  jobs,
  onSkip,
  onLike,
  wantedIds = [],
  onWant,
  scoreFor,
  emptyTitle = "that’s the end of the pile",
  emptyBody = "nothing else here for now.",
}: Props) {
  const [exit, setExit] = useState<{ id: string; dir: "left" | "right" } | null>(
    null,
  );
  const leaving = useRef(false);
  const current = jobs[0];

  function go(job: Job, dir: "left" | "right") {
    if (leaving.current) return;
    leaving.current = true;
    setExit({ id: job.id, dir });
    window.setTimeout(() => {
      if (dir === "left") onSkip(job);
      else onLike(job);
      setExit(null);
      leaving.current = false;
    }, 180);
  }

  if (!current) {
    return (
      <div className="empty-state">
        <p className="page-title">{emptyTitle}</p>
        <p className="page-lede mt-3">{emptyBody}</p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col">
      <div className="relative">
        <SwipeCard
          job={current}
          score={scoreFor?.(current) ?? null}
          wanted={wantedIds.includes(current.id)}
          exitDir={exit?.id === current.id ? exit.dir : null}
          onSkip={() => go(current, "left")}
          onLike={() => go(current, "right")}
          onWant={() => onWant?.(current)}
        />
      </div>

      <div className="btn-pair mt-4 flex items-center gap-3 sm:mt-7">
        <button
          type="button"
          onClick={() => go(current, "left")}
          className="btn-ghost h-12 flex-1 text-sm"
          aria-label="Not for me"
        >
          not for me
        </button>
        <button
          type="button"
          onClick={() => go(current, "right")}
          className="btn-primary h-12 flex-[1.2] text-sm"
          aria-label="More like this"
        >
          more like this
        </button>
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <a
          href={current.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-text text-sm"
        >
          {current.localPlace ? "open the map" : "open the posting"}
        </a>
          <p className="text-sm text-[var(--muted)]">or drag the card</p>
      </div>
    </div>
  );
}

function SwipeCard({
  job,
  score,
  wanted,
  onSkip,
  onLike,
  onWant,
  exitDir,
}: {
  job: Job;
  score: CardScore | null;
  wanted: boolean;
  onSkip: () => void;
  onLike: () => void;
  onWant: () => void;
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
          if (info.offset.x > 150 || info.velocity.x > 900) onLike();
          else if (info.offset.x < -150 || info.velocity.x < -900) onSkip();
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
        <JobCardStatic
          job={job}
          score={score}
          wanted={wanted}
          onWant={onWant}
        >
          <motion.div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute bottom-24 left-4 border-2 border-[var(--ink)] bg-[var(--pop)] px-2 py-1 text-xs font-semibold text-[var(--ink)]"
          >
            yes
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="pointer-events-none absolute bottom-24 right-4 border-2 border-[var(--ink)] bg-[var(--paper)] px-2 py-1 text-xs font-semibold text-[var(--ink)]"
          >
            no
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
  wanted = false,
  onWant,
  score = null,
}: {
  job: Job;
  children?: React.ReactNode;
  locked?: boolean;
  wanted?: boolean;
  onWant?: () => void;
  score?: CardScore | null;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId === job.id;
  const help = score?.help ?? null;

  return (
    <article className="sample-card relative flex h-full min-h-[22rem] min-w-0 flex-col">
      <div className="relative flex min-w-0 flex-1 flex-col gap-4 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="eyebrow">{cardPlace(job.location) || "nearby"}</p>
          {job.travelLabel && (
            <p className="font-mono text-sm font-semibold text-[var(--ink)]">
              {job.travelLabel}
            </p>
          )}
        </div>
        {help ? <p className="help-line">{help}</p> : null}
        {job.localPlace ? (
          <p className="notice text-sm leading-snug">
            No public help-wanted poster found. Nearby place that might hire — ask
            them.
          </p>
        ) : null}
        {children}
        <div className="card-title min-w-0">
          <h2 className="break-anywhere font-display text-[1.7rem] font-semibold leading-none text-[var(--ink)]">
            {job.company}
          </h2>
          {job.title && job.title !== job.company ? (
            <h3 className="break-anywhere mt-2 text-[1.05rem] font-semibold leading-snug text-[var(--ink)]">
              {job.title}
            </h3>
          ) : null}
        </div>
        {score && (
          <div className="flex items-baseline gap-3">
            <p className="score-num text-[1.25rem]" data-score={outOfTen(score.total)}>
              {outOfTen(score.total)}/10
            </p>
            <button
              type="button"
              className="scores-btn"
              aria-expanded={open}
              aria-controls={`score-${job.id}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                setOpenId(open ? null : job.id);
              }}
            >
              why this number
            </button>
          </div>
        )}
        {score && open && (
          <ul id={`score-${job.id}`} className="score-parts">
            <li>how it fits {outOfTen(score.fit)}/10</li>
            <li>pay {score.pay == null ? "isn’t listed" : `${outOfTen(score.pay)}/10`}</li>
            <li>how close {score.distance == null ? "—" : `${outOfTen(score.distance)}/10`}</li>
          </ul>
        )}
        <div className={locked ? "select-none blur-[2px]" : ""}>
          {job.payBand ? (
            <p className="pay-stamp break-anywhere">{job.payBand}</p>
          ) : null}
          {job.effort && (
            <p className="break-anywhere mt-3 text-base font-semibold leading-snug text-[var(--ink)]">
              {job.effort}
            </p>
          )}
        </div>
        {onWant && (
          <button
            type="button"
            className="btn-primary mt-auto w-full"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onWant();
            }}
          >
            {wanted ? "the note’s ready" : "write a note"}
          </button>
        )}
      </div>
      {locked && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,var(--paper))] p-5">
          <p className="text-sm font-semibold text-[var(--ink)]">
            the free ones are done. weekly or monthly keeps going
          </p>
        </div>
      )}
    </article>
  );
}
