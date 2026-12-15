"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Job } from "@/lib/job";
import { isNew } from "@/lib/rank";
import { fallbackUrl, lookupParams, type MapsTarget } from "@/lib/maps-link";
import { outOfTen, type CardScore } from "@/lib/score";
import {
  IconChat,
  IconClock,
  IconExternal,
  IconHeart,
  IconMail,
  IconPin,
  IconUndo,
  IconX,
} from "./Icons";

/** Nearby places: the town from "street, town", never the street or the name. */
function placeTown(location: string): string {
  const parts = location.split(",").map((part) => part.trim()).filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 1] : "";
}

/** What to look up on Google Maps for this card, or null when there's nothing to find. */
export function mapsTarget(job: { company: string; location: string; lat?: number; lng?: number; localPlace?: boolean }): MapsTarget | null {
  const name = job.company.trim();
  if (!name) return null;
  if (job.localPlace) {
    // Map places carry their own coordinates; "street, town" when OSM has an address.
    return { name, address: job.location.includes(",") ? job.location : "", lat: job.lat, lng: job.lng };
  }
  // Job ads only know the town, and their coordinates are the town's centre.
  return cardPlace(job.location) ? { name, address: job.location } : null;
}

const placeLinks = new Map<string, string | null>();

/** Link to the business on Google Maps: the exact place once /api/maps finds it. */
function usePlaceLink(target: MapsTarget | null, enabled: boolean): string | null {
  const params = target ? lookupParams(target) : "";
  const fallback = target ? fallbackUrl(target) : null;
  const [found, setFound] = useState<{ params: string; url: string | null } | null>(() =>
    placeLinks.has(params) ? { params, url: placeLinks.get(params) ?? null } : null,
  );
  useEffect(() => {
    if (!enabled || !params || placeLinks.has(params)) return;
    const ac = new AbortController();
    fetch(`/api/maps?${params}`, { signal: ac.signal })
      .then((res) => (res.ok ? res.json() : { url: null }))
      .then((data: { url?: unknown }) => {
        const url = typeof data.url === "string" && data.url.startsWith("https://www.google.com/maps/") ? data.url : null;
        placeLinks.set(params, url);
        setFound({ params, url });
      })
      .catch(() => {});
    return () => ac.abort();
  }, [enabled, params]);
  const exact = found?.params === params ? found.url : placeLinks.get(params);
  return exact || fallback;
}

function cardPlace(location: string): string {
  const first = location.split(/[•|·]/)[0]?.split(",")[0]?.trim() ?? "";
  if (!first || /see posting/i.test(first)) return "";
  return first;
}

type Dir = "left" | "right";

type Props = {
  jobs: Job[];
  onSkip: (job: Job) => void;
  onLike: (job: Job) => void;
  /** Take back the last swipe. Return false when it couldn't be undone. */
  onUndo?: (job: Job) => boolean;
  wantedIds?: string[];
  onWant?: (job: Job) => void;
  scoreFor?: (job: Job) => CardScore;
  /** Keyboard shortcuts only fire while the deck is on screen. */
  keyboard?: boolean;
  /** Cards left, shown under the deck. */
  remaining?: number;
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: React.ReactNode;
};

const SWIPE_DISTANCE = 120;
const SWIPE_VELOCITY = 650;

export function SwipeDeck({
  jobs,
  onSkip,
  onLike,
  onUndo,
  wantedIds = [],
  onWant,
  scoreFor,
  keyboard = true,
  remaining,
  emptyTitle = "That’s every job near you",
  emptyBody = "New ones show up as places post them. Check back tomorrow.",
  emptyAction,
}: Props) {
  // Direction the last card left in. Drives the exit animation of the card being removed.
  const [leaving, setLeaving] = useState<Dir>("right");
  const [last, setLast] = useState<{ job: Job; dir: Dir } | null>(null);
  const [returning, setReturning] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const busy = useRef(false);
  const current = jobs[0];

  const flash = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const go = useCallback(
    (job: Job, dir: Dir) => {
      // One swipe per frame: a double-tap must not skip two cards.
      if (busy.current) return;
      busy.current = true;
      window.requestAnimationFrame(() => {
        busy.current = false;
      });
      setLeaving(dir);
      setReturning(null);
      setLast({ job, dir });
      if (dir === "left") {
        onSkip(job);
        flash("Skipped");
      } else {
        onLike(job);
        flash("Saved to your list");
      }
    },
    [onLike, onSkip, flash],
  );

  const undo = useCallback(() => {
    if (!last || !onUndo) return;
    if (onUndo(last.job)) {
      setReturning(last.job.id);
      setLeaving(last.dir);
      flash("Back on top");
    } else {
      flash("That one has a note now, so it stays saved");
    }
    setLast(null);
  }, [last, onUndo, flash]);

  useEffect(() => {
    if (!keyboard) return;
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
        return;
      }
      if (event.key === "ArrowLeft" && current) {
        event.preventDefault();
        go(current, "left");
      } else if (event.key === "ArrowRight" && current) {
        event.preventDefault();
        go(current, "right");
      } else if ((event.key === "z" || event.key === "Backspace") && last) {
        event.preventDefault();
        undo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, current, last, go, undo]);

  const visible = jobs.slice(0, 3);

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col">
      <div className="relative grid min-h-[21rem] sm:min-h-[23rem]">
        {!current && (
          <motion.div
            className="empty-state items-start [grid-area:1/1]"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow">all caught up</p>
            <p className="page-title mt-2 text-[1.9rem]">{emptyTitle}</p>
            <p className="page-lede mt-3">{emptyBody}</p>
            {emptyAction ? <div className="mt-6">{emptyAction}</div> : null}
          </motion.div>
        )}

        <AnimatePresence custom={leaving} initial={false}>
          {visible
            .map((job, depth) => (
              <DeckCard
                key={job.id}
                job={job}
                depth={depth}
                returning={returning === job.id}
                score={depth === 0 ? (scoreFor?.(job) ?? null) : null}
                wanted={wantedIds.includes(job.id)}
                onSkip={() => go(job, "left")}
                onLike={() => go(job, "right")}
                onWant={onWant ? () => onWant(job) : undefined}
              />
            ))
            .reverse()}
        </AnimatePresence>
      </div>

      <div className="mt-5 flex items-end justify-center gap-6 sm:mt-7">
        <button
          type="button"
          className="deck-btn"
          onClick={() => current && go(current, "left")}
          disabled={!current}
          aria-label="Skip this job"
        >
          <span className="deck-btn-face">
            <IconX size={24} strokeWidth={2.4} />
          </span>
          Skip
        </button>
        <button
          type="button"
          className="deck-btn"
          data-tone="small"
          onClick={undo}
          disabled={!last || !onUndo}
          aria-label="Undo last swipe"
        >
          <span className="deck-btn-face">
            <IconUndo size={18} />
          </span>
          Undo
        </button>
        <button
          type="button"
          className="deck-btn"
          data-tone="save"
          onClick={() => current && go(current, "right")}
          disabled={!current}
          aria-label="Save this job"
        >
          <span className="deck-btn-face">
            <IconHeart size={28} strokeWidth={2.2} />
          </span>
          Save
        </button>
      </div>

      {remaining != null && remaining > 0 ? (
        <p className="mt-4 text-center font-mono text-xs text-[var(--muted)]">
          {remaining} {remaining === 1 ? "job" : "jobs"} left
        </p>
      ) : null}

      <div className="mt-3 hidden items-center justify-center gap-4 text-xs text-[var(--muted)] sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <kbd>←</kbd> skip
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd>→</kbd> save
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd>Z</kbd> undo
        </span>
      </div>

      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.4rem+env(safe-area-inset-bottom))] z-40 flex justify-center sm:bottom-8"
        aria-live="polite"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast + (last?.job.id ?? "")}
              className="toast pointer-events-auto"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
            >
              {toast}
              {last && onUndo ? (
                <button type="button" onClick={undo}>
                  Undo
                </button>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const exitVariants = {
  exit: (dir: Dir) => ({
    x: dir === "left" ? -560 : 560,
    y: 40,
    rotate: dir === "left" ? -22 : 22,
    opacity: 0,
    transition: { duration: 0.38, ease: [0.32, 0, 0.67, 0] as const },
  }),
};

function DeckCard({
  job,
  depth,
  returning,
  score,
  wanted,
  onSkip,
  onLike,
  onWant,
}: {
  job: Job;
  depth: number;
  returning: boolean;
  score: CardScore | null;
  wanted: boolean;
  onSkip: () => void;
  onLike: () => void;
  onWant?: () => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 0, 260], [-14, 0, 14]);
  const saveOpacity = useTransform(x, [24, 110], [0, 1]);
  const skipOpacity = useTransform(x, [-110, -24], [1, 0]);
  const saveScale = useTransform(x, [24, 110], [1.25, 1]);
  const skipScale = useTransform(x, [-110, -24], [1, 1.25]);
  const top = depth === 0;

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) onLike();
    else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) onSkip();
  }

  return (
    <motion.div
      variants={exitVariants}
      className={`relative [grid-area:1/1] ${top ? "cursor-grab touch-pan-y active:cursor-grabbing" : "pointer-events-none"}`}
      style={{ x, rotate, zIndex: 10 - depth, transformOrigin: "50% 90%" }}
      initial={
        returning
          ? { x: -40, y: -30, scale: 1.04, opacity: 0, rotate: -6 }
          : { scale: 0.9, y: 28, opacity: 0 }
      }
      animate={{
        scale: 1 - depth * 0.045,
        y: depth * 14,
        opacity: depth > 1 ? 0.55 : 1,
        rotate: 0,
        x: 0,
      }}
      exit="exit"
      transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.9 }}
      drag={top ? "x" : false}
      dragSnapToOrigin
      dragElastic={0.9}
      onDragEnd={top ? onDragEnd : undefined}
      whileDrag={{ scale: 1.02 }}
      aria-hidden={top ? undefined : true}
    >
      <JobCardStatic job={job} score={score} wanted={wanted} onWant={top ? onWant : undefined}>
        {top && (
          <>
            <motion.div
              className="stamp stamp-save"
              style={{ opacity: saveOpacity, scale: saveScale }}
            >
              Save
            </motion.div>
            <motion.div
              className="stamp stamp-skip"
              style={{ opacity: skipOpacity, scale: skipScale }}
            >
              Skip
            </motion.div>
          </>
        )}
      </JobCardStatic>
    </motion.div>
  );
}

function ScoreMeter({ value }: { value: number }) {
  return (
    <span className="score-meter" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} data-on={i < value} />
      ))}
    </span>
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
  // A nearby place has no posting, so it never "asked for help".
  const help = job.localPlace ? null : (score?.help ?? null);
  const place = (job.localPlace ? placeTown(job.location) : cardPlace(job.location)) || "Nearby";
  const maps = usePlaceLink(mapsTarget(job), !locked);
  const total = score ? outOfTen(score.total) : null;

  return (
    <article className="sample-card relative flex min-h-[21rem] min-w-0 select-none flex-col sm:min-h-[23rem]">
      {children}
      <div className="sample-card-top">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow inline-flex items-center gap-1.5 text-[var(--ink-soft)]">
            <IconPin size={14} />
            {place}
          </p>
          <div className="flex items-center gap-3">
            {job.travelLabel && (
              <p className="font-mono text-sm font-semibold text-[var(--ink)]">
                {job.travelLabel}
              </p>
            )}
            {!locked && (
              <a
                href={job.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-[var(--ink)] bg-[var(--panel)] text-[var(--ink)] transition-colors hover:bg-[var(--pop)]"
                aria-label={job.localPlace ? `See ${job.company} on the map` : `Read the full posting from ${job.company}`}
                title={job.localPlace ? "See it on the map" : "Read the full posting"}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <IconExternal size={15} />
              </a>
            )}
          </div>
        </div>
        <h2 className="break-anywhere mt-2.5 font-display text-[1.75rem] font-bold leading-[0.98] text-[var(--ink)] sm:mt-3 sm:text-[2rem]">
          {job.company}
        </h2>
        {maps && !locked && (
          <a
            href={maps}
            target="_blank"
            rel="noopener noreferrer"
            className="maps-link"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <IconPin size={13} />
            Open in Google Maps
          </a>
        )}
        {job.title && job.title !== job.company ? (
          <p className="break-anywhere mt-2 text-[1.02rem] font-semibold leading-snug text-[var(--ink-soft)]">
            {job.title}
          </p>
        ) : null}
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col gap-3.5 px-5 pb-4 pt-5 sm:gap-4 sm:px-6 sm:pb-5 sm:pt-6">
        {score?.why.length ? (
          <div className="why-stub">
            <p className="why-stub-label">picked for you</p>
            <ul>
              {score.why.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {help ? <p className="help-line">{help}</p> : null}
        {job.localPlace ? (
          <p className="notice py-2! text-sm leading-snug">
            <span className="sm:hidden">No job ad online. A nearby spot that may be hiring.</span>
            <span className="hidden sm:inline">
              No help-wanted ad online. This is a nearby spot that may be hiring: walk in
              or send a short note.
            </span>
          </p>
        ) : null}

        <div className={`flex flex-col gap-3 ${locked ? "select-none blur-[3px]" : ""}`}>
          {job.payBand ? (
            <p>
              <span className="pay-stamp break-anywhere">{job.payBand}</span>
            </p>
          ) : null}
          {job.contact?.email || job.contact?.phone ? (
            <p className="inline-flex items-center gap-2 text-[0.92rem] font-semibold leading-snug text-[var(--ink)]">
              {job.contact.email ? (
                <IconMail size={18} className="shrink-0 text-[var(--muted)]" />
              ) : (
                <IconChat size={18} className="shrink-0 text-[var(--muted)]" />
              )}
              {job.contact.email
                ? "Email listed: apply straight from the app"
                : "Phone listed: message them from the app"}
            </p>
          ) : null}
          {job.effort && (
            <p className="break-anywhere inline-flex items-start gap-2 text-[0.98rem] font-semibold leading-snug text-[var(--ink)]">
              <IconClock size={18} className="mt-0.5 shrink-0 text-[var(--muted)]" />
              {job.effort}
            </p>
          )}
          {(postedLabel(job.postedAt) || (!job.localPlace && job.sourceName)) && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.8rem] uppercase tracking-[0.06em] text-[var(--muted)]">
              {isNew(job) && <span className="new-stamp">new</span>}
              {postedLabel(job.postedAt)}
              {!job.localPlace && job.sourceName && (
                <span className="normal-case tracking-normal">
                  {postedLabel(job.postedAt) ? "· " : ""}via {job.sourceName}
                </span>
              )}
            </p>
          )}
        </div>

        {score && total != null && (
          <div>
            <div className="flex items-center gap-3">
              {job.localPlace ? (
                <p className="font-mono text-[0.78rem] font-semibold uppercase leading-tight tracking-[0.06em] text-[var(--ink-soft)]">
                  Fit {total}/10
                  <span className="block text-[var(--muted)]">hiring: unknown</span>
                </p>
              ) : (
                <p className="score-num text-[1.15rem]" data-score={total}>
                  {total}/10
                </p>
              )}
              <ScoreMeter value={total} />
              <button
                type="button"
                className="scores-btn ml-auto"
                aria-expanded={open}
                aria-controls={`score-${job.id}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  setOpenId(open ? null : job.id);
                }}
              >
                {open ? "hide" : "why this score?"}
              </button>
            </div>
            <AnimatePresence initial={false}>
              {open && (
                <motion.ul
                  id={`score-${job.id}`}
                  className="score-parts overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  {job.localPlace && (
                    <li className="pt-2">
                      Hiring: unknown. We found no job ad or hiring post from them, so this
                      number is not a chance of getting hired.
                    </li>
                  )}
                  <li className={job.localPlace ? "" : "pt-2"}>
                    Fits what you like: {outOfTen(score.fit)}/10
                  </li>
                  <li>
                    Pay:{" "}
                    {score.pay == null
                      ? job.localPlace
                        ? "unknown"
                        : "not listed"
                      : `${outOfTen(score.pay)}/10`}
                  </li>
                  <li>
                    Distance: {score.distance == null ? "unknown" : `${outOfTen(score.distance)}/10`}
                  </li>
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}

        <div className="mt-auto pt-1">
          {onWant && (
            <button
              type="button"
              className="btn-primary w-full"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onWant();
              }}
            >
              {job.contact?.phone && !job.contact.email ? (
                <>
                  <IconChat size={18} />
                  {wanted ? "Open your message" : "Write my message"}
                </>
              ) : (
                <>
                  <IconMail size={18} />
                  {wanted ? "Open your email" : "Write my application"}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** "Posted today", "Posted 3 days ago": only when the job board gave a date. */
function postedLabel(postedAt?: string): string | null {
  const t = postedAt ? Date.parse(postedAt) : NaN;
  if (!Number.isFinite(t)) return null;
  const days = Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
  if (days === 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 7) return `Posted ${days} days ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? "Posted 1 week ago" : `Posted ${weeks} weeks ago`;
}
