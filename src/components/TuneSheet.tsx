"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@/components/Icons";
import { TastePicker } from "@/components/TastePicker";
import { forgetTaste, setTaste } from "@/lib/store";
import { FACETS, type Facet, type Lang, type Taste } from "@/lib/taste";
import type { Profile } from "@/lib/types";

const NOUN = new Map(FACETS.map((facet) => [facet.id, facet.label]));

function Learned({ taste }: { taste: Taste }) {
  const rows = [...taste.learned.entries()]
    .filter(([, row]) => row.saves + row.skips >= 1.5 && Math.abs(row.lean) >= 0.2)
    .sort((a, b) => Math.abs(b[1].lean) - Math.abs(a[1].lean))
    .slice(0, 5);
  if (!rows.length) {
    return (
      <p className="mt-2 text-sm text-[var(--muted)]">
        Nothing yet. Every save and skip teaches it a little, so the deck sharpens as you go.
      </p>
    );
  }
  return (
    <ul className="tune-learned">
      {rows.map(([facet, row]) => (
        <li key={facet}>
          <span>
            {row.lean > 0 ? "More " : "Less "}
            {NOUN.get(facet) ?? facet}
          </span>
          <span>
            {Math.round(row.saves)} saved · {Math.round(row.skips)} skipped
          </span>
        </li>
      ))}
    </ul>
  );
}

function Heard({ taste }: { taste: Taste }) {
  const words = [...taste.signals.values()].filter((signal) => signal.source !== "picked");
  if (!words.length) return null;
  return (
    <p className="mt-3 text-sm text-[var(--ink-soft)]">
      From what you wrote:{" "}
      {words
        .map((signal) => `${signal.word} → ${NOUN.get(signal.facet) ?? signal.facet}`)
        .join(", ")}
      .{" "}
      <Link href="/account" className="underline underline-offset-2">
        Edit
      </Link>
    </p>
  );
}

export function TuneSheet({
  open,
  onClose,
  profile,
  taste,
}: {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  taste: Taste | undefined;
}) {
  const [into, setInto] = useState<Facet[]>(profile.into ?? []);
  const [languages, setLanguages] = useState<Lang[]>(profile.languages ?? []);
  const [forgot, setForgot] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Fresh copy of their answers each time it opens.
  const [openedFor, setOpenedFor] = useState(false);
  if (open && !openedFor) {
    setOpenedFor(true);
    setInto(profile.into ?? []);
    setLanguages(profile.languages ?? []);
    setForgot(false);
  } else if (!open && openedFor) {
    setOpenedFor(false);
  }

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function save() {
    setTaste({ into, languages });
    onClose();
  }

  if (typeof document === "undefined") return null;
  // On <body>, so the page's own layers (the tab bar, the deck) can't sit on top of it.
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="tune-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            className="tune-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tune-title"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            <div className="tune-grip" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">your deck</p>
                <h2
                  id="tune-title"
                  className="mt-1 font-display text-[1.7rem] font-bold leading-none tracking-[-0.03em]"
                >
                  Tune it <em>to you</em>
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-[1.5px] border-[var(--ink)] bg-[var(--panel)]"
                aria-label="Close"
                onClick={onClose}
              >
                <IconX size={16} />
              </button>
            </div>

            <div className="mt-5">
              <TastePicker
                idPrefix="tune"
                into={into}
                languages={languages}
                onInto={setInto}
                onLanguages={setLanguages}
              />
              {taste && <Heard taste={taste} />}
            </div>

            <div className="account-section mt-7">
              <p className="field-label">What it learned from your swipes</p>
              {taste && !forgot ? (
                <Learned taste={taste} />
              ) : (
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Cleared. It starts learning again from your next swipe.
                </p>
              )}
              {taste && !forgot && taste.learned.size > 0 && (
                <button
                  type="button"
                  className="btn-text mt-3 text-sm"
                  onClick={() => {
                    forgetTaste();
                    setForgot(true);
                  }}
                >
                  Forget what it learned
                </button>
              )}
              <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
                The ranking is worked out on your device. Employers never see it, and nothing is
                sold or shared. The search only sends the kinds of place you like (for example
                “books”), never your own words. When you’re logged in, your answers and swipes
                are saved to your account so your phone and laptop show the same deck.
              </p>
            </div>

            <div className="mt-7 flex items-center justify-end gap-4">
              <button type="button" className="btn-text" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="btn-pop min-w-36" onClick={save}>
                Save
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
