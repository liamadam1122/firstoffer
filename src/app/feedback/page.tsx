"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { hasBlockedLanguage, withoutBlockedLanguage } from "@/lib/language";
import { useAppState, useHasHydrated } from "@/lib/store";

const FEEDBACK_KEY = "firstoffer-feedback-v1";

type SavedNote = {
  text: string;
  email?: string;
  at: string;
};

export default function FeedbackPage() {
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedNote | null>(null);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const raw = window.localStorage.getItem(FEEDBACK_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedNote;
      if (typeof parsed.text === "string" && parsed.text.trim()) {
        setSaved(parsed);
      }
    } catch {
      // ignore bad drafts
    }
  }, [hydrated]);

  function take(value: string) {
    if (hasBlockedLanguage(value)) {
      setText(withoutBlockedLanguage(value));
      setNote("That language isn’t allowed. I removed it.");
      return;
    }
    setNote(null);
    setText(value);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) {
      setNote("Write a short note first.");
      return;
    }
    if (hasBlockedLanguage(clean)) {
      setNote("That language isn’t allowed. I removed it.");
      return;
    }
    const entry: SavedNote = {
      text: clean.slice(0, 2000),
      email: state.profile?.email,
      at: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(entry));
      setSaved(entry);
      setText("");
      setNote(null);
      setComposing(false);
    } catch {
      setNote("I couldn’t save that on this phone. Try again.");
    }
  }

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">Loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-lg">
        <p className="eyebrow">feedback</p>
        <h1 className="page-title mt-2">What should we <em>fix</em>?</h1>
        <p className="page-lede mt-3">
          Tell us what felt easy, what felt off, or what you want next. It stays on
          this phone for now.
        </p>

        {saved && !composing ? (
          <div className="notice mt-8" role="status">
            <p className="font-semibold">Got it. Thanks.</p>
            <p className="mt-2 text-[var(--ink-soft)]">{saved.text}</p>
            <button
              type="button"
              className="btn-text mt-4 text-sm"
              onClick={() => {
                setComposing(true);
                setText("");
                setNote(null);
              }}
            >
              Write another note
            </button>
          </div>
        ) : (
          <form className="mt-8 flex flex-col gap-4" onSubmit={submit}>
            <label className="field-label" htmlFor="feedback-text">
              Your note
            </label>
            <textarea
              id="feedback-text"
              className="field min-h-40"
              value={text}
              maxLength={2000}
              placeholder="What’s working, and what isn’t?"
              onChange={(event) => take(event.target.value)}
            />
            {state.profile?.email && (
              <p className="text-sm text-[var(--muted)]">
                From your account: {state.profile.email}
              </p>
            )}
            {note && (
              <p className="notice" role="alert">
                {note}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              {saved && composing && (
                <button
                  type="button"
                  className="btn-text text-sm"
                  onClick={() => {
                    setComposing(false);
                    setText("");
                    setNote(null);
                  }}
                >
                  Keep the last note
                </button>
              )}
              <button type="submit" className="btn-primary w-fit" disabled={!text.trim()}>
                Save note
              </button>
            </div>
          </form>
        )}
      </section>
    </AppShell>
  );
}
