"use client";

import { motion } from "framer-motion";
import { toKm, type DistanceUnit } from "@/lib/distance";
import type { Job } from "@/lib/job";
import { IconArrowRight, IconPin, IconX } from "@/components/Icons";

function past(job: Job, max: number, unit: DistanceUnit): string {
  const km = (job.distanceKm ?? 0) - toKm(max, unit);
  const n = unit === "mi" ? km / 1.609344 : km;
  const shown = n < 1 ? "under 1" : String(Math.round(n));
  return `${shown} ${unit}`;
}

/**
 * "There's an open job 3 km outside your range. Want to see it?"
 * Only real job ads, never "may be hiring" places.
 */
export function BeyondNotice({
  jobs,
  maxDistance,
  unit,
  onShow,
  onDismiss,
}: {
  jobs: Job[];
  maxDistance: number;
  unit: DistanceUnit;
  onShow: () => void;
  onDismiss: () => void;
}) {
  if (!jobs.length) return null;
  const nearest = jobs[0];
  const one = jobs.length === 1;
  return (
    <motion.div
      className="beyond-notice mx-auto mb-3 w-full max-w-md sm:mb-4"
      role="status"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
    >
      <span className="beyond-pin" aria-hidden="true">
        <IconPin size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="beyond-title">
          {one
            ? `An open job ${past(nearest, maxDistance, unit)} outside your range`
            : `${jobs.length} open jobs just outside your range`}
        </p>
        <p className="beyond-sub break-anywhere">
          {one
            ? `${nearest.title} at ${nearest.company}, ${nearest.travelLabel ?? ""} away. Want to see it?`
            : `The closest is ${past(nearest, maxDistance, unit)} past your ${maxDistance} ${unit}. Want to see them?`}
        </p>
        <button type="button" className="btn-text beyond-show mt-1.5" onClick={onShow}>
          {one ? "Show me" : "Show them"}
          <IconArrowRight size={16} className="btn-arrow" />
        </button>
      </div>
      <button
        type="button"
        className="beyond-close"
        aria-label="Not now"
        title="Not now"
        onClick={onDismiss}
      >
        <IconX size={14} />
      </button>
    </motion.div>
  );
}

/** Shown on top of the deck while looking at the ones outside the range. */
export function BeyondBar({ count, onBack }: { count: number; onBack: () => void }) {
  return (
    <div className="mx-auto mb-3 flex w-full max-w-md items-center justify-between gap-3 sm:mb-4">
      <p className="font-mono text-[0.78rem] uppercase tracking-[0.08em] text-[var(--pop-deep)]">
        Outside your range · {count}
      </p>
      <button type="button" className="tune-btn" onClick={onBack}>
        Back to my deck
      </button>
    </div>
  );
}
