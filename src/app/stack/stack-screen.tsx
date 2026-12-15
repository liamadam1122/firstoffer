"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { IconArrowRight, IconChat, IconLock, IconMail, IconTune } from "@/components/Icons";
import { Paywall } from "@/components/Paywall";
import { SwipeDeck } from "@/components/SwipeDeck";
import { serverNowISO } from "@/lib/clock";
import type { Job } from "@/lib/job";
import { fetchRetry } from "@/lib/net";
import { companyKey, feedBoost, varied } from "@/lib/rank";
import { bestChannel, canReach, gmailHref, smsHref, telHref, whatsappHref, type Channel } from "@/lib/contact";
import { deckShowSnapshot, setDeckShow, subscribeDeckShow, type DeckShow } from "@/lib/deck-show";
import { cardScore } from "@/lib/score";
import {
  buildTaste,
  preferParam,
  preferredFacets,
  profileSignals,
} from "@/lib/taste";
import { TuneSheet } from "@/components/TuneSheet";
import { BeyondBar, BeyondNotice } from "@/components/BeyondNotice";
import {
  readAppState,
  rememberJobs,
  rightSwipeJob,
  saveWantedEmail,
  setProfile,
  skipJob,
  undoSwipe,
  useAppState,
  useHasHydrated,
} from "@/lib/store";
import { isEmail, tidyEmail } from "@/lib/email";
import {
  LETTER_BLANKS,
  MESSAGE_BLANKS,
  contactFromBody,
  mailtoHref,
  openBlanks,
  withEmailInBody,
  writeLetter,
  writeMessage,
} from "@/lib/letter";
import {
  profileReady,
  type Profile,
  type TailoredDocs,
  type WantedEmail,
} from "@/lib/types";

function rememberedProfile(profile: Profile, wanted: WantedEmail[]): Profile {
  let next = { ...profile };
  if (!next.email || !next.phone || !next.availability) {
    for (const note of wanted) {
      const found = contactFromBody(note.body);
      if (!next.email && found.email) next = { ...next, email: found.email };
      if (!next.phone && found.phone) next = { ...next, phone: found.phone };
      if (!next.availability && found.availability) {
        next = { ...next, availability: found.availability };
      }
      if (next.email && next.phone && next.availability) break;
    }
  }
  return next;
}

function emailBoxHeight(body: string): string {
  const rows = body.split("\n").reduce(
    (count, line) => count + Math.max(1, Math.ceil(line.length / 46)),
    0,
  );
  return `${Math.max(16, rows * 1.75 + 2)}rem`;
}

function cityName(label: string): string {
  return label.split(",")[0]?.trim() || label;
}

function emptyFields(profile: Profile): string[] {
  const missing: string[] = [];
  if (!profile.name.trim()) missing.push("a name");
  if (!profile.email?.trim()) missing.push("your email");
  if (!profile.phone?.trim()) missing.push("your phone");
  if (!profile.maxDistance || !profile.distanceUnit) missing.push("how far");
  if (!profile.locationPref.trim() && !profile.geo) missing.push("city");
  return missing;
}

function writeEmail(profile: Profile, job: Job): WantedEmail {
  const letter = writeLetter(profile, job);
  const contact = job.contact;
  return {
    jobId: job.id,
    to: contact?.email || "",
    subject: letter.subject,
    body: letter.body,
    foundOn: contact?.email && /^https:/.test(job.sourceUrl) ? job.sourceUrl : undefined,
    channel: bestChannel(contact),
    phone: contact?.phone,
    message: writeMessage(profile, job),
  };
}

/** A draft written before the job had contact details gets them now. */
function withContact(draft: WantedEmail, profile: Profile, job: Job): WantedEmail {
  const contact = job.contact;
  let next = draft;
  if (!next.message) next = { ...next, message: writeMessage(profile, job) };
  if (!contact || next.sentAt) return next;
  if (contact.email && !next.to) next = { ...next, to: contact.email };
  if (contact.phone && !next.phone) next = { ...next, phone: contact.phone };
  if (!next.channel) next = { ...next, channel: bestChannel(contact) };
  return next;
}

function isApple(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
}

const CHANNELS: { id: Channel; label: string }[] = [
  { id: "email", label: "Email" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "sms", label: "SMS" },
];

function EmailForm({
  draft,
  profile,
  looking,
  sending,
  note,
  contactFrom,
  onChange,
  onFromEmail,
  onSend,
  onBack,
}: {
  draft: WantedEmail | null;
  profile: Profile | null;
  contactFrom?: "posting" | "map";
  looking: boolean;
  sending: boolean;
  note: string | null;
  onChange: (next: WantedEmail) => void;
  onFromEmail: (email: string) => void;
  onSend: () => void;
  onBack: () => void;
}) {
  const [fromEmail, setFromEmail] = useState(profile?.email || "");
  useEffect(() => {
    setFromEmail(profile?.email || "");
  }, [profile?.email]);
  const missing = profile ? emptyFields(profile) : [];

  if (!draft) {
    return (
      <div className="empty-state items-start">
        <span className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-[var(--ink)] bg-[var(--pop)]">
          <IconMail size={22} />
        </span>
        <p className="page-title mt-4">No emails yet</p>
        <p className="page-lede mt-3">
          Tap “Write my application” on a job you like. We’ll draft a proper email for
          you to finish here.
        </p>
        <button type="button" className="btn-primary mt-6 w-fit" onClick={onBack}>
          Back to the jobs
        </button>
      </div>
    );
  }

  const channel: Channel = draft.channel ?? "email";
  const byPhone = channel !== "email" && Boolean(draft.phone);
  const text = byPhone ? (draft.message ?? "") : draft.body;
  const guide = byPhone ? MESSAGE_BLANKS : LETTER_BLANKS;
  const openNow = openBlanks(text);
  const totalBlanks = guide.length;
  const filled = guide.filter((blank) => !text.includes(blank.token)).length;

  return (
    <form
      className="email-form mx-auto flex w-full max-w-xl flex-col gap-5"
      onSubmit={(event) => event.preventDefault()}
    >
      <div>
        <p className="page-lede">
          {byPhone
            ? "They list a phone number, so this goes straight to them as a message. "
            : draft.to && contactFrom
              ? "They list an email, so this goes straight to them. "
              : ""}
          We only kept the experience that fits this job. Fill in each{" "}
          <span className="blank-mark">[bracket]</span>, then send it from your own{" "}
          {byPhone ? "phone" : "email"}.
        </p>
      </div>

      {draft.phone && (
        <div className="show-switch w-full" role="radiogroup" aria-label="Send it by">
          {CHANNELS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={channel === id}
              className="show-switch-option"
              onClick={() => onChange({ ...draft, channel: id, sentAt: undefined })}
            >
              {channel === id && (
                <motion.span
                  layoutId="send-by-pill"
                  className="show-switch-pill"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                />
              )}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
      )}

      {missing.length > 0 && (
        <p className="notice">
          Your account is missing{" "}
          {missing.length === 1
            ? missing[0]
            : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`}
          . Add it once and every email gets it.
        </p>
      )}

      <div className="blank-guide" aria-label="Parts to fill in">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-[var(--ink)]">Fill these in</p>
          <p className="font-mono text-xs font-semibold text-[var(--ink-soft)]">
            {filled}/{totalBlanks} done
          </p>
        </div>
        <div className="progress-track mt-2" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ width: `${totalBlanks ? (filled / totalBlanks) * 100 : 100}%` }}
          />
        </div>
        <ul className="mt-3 space-y-2.5">
          {guide.map((blank) => {
            const open = text.includes(blank.token);
            return (
              <li key={blank.token} className="text-sm leading-snug text-[var(--ink-soft)]">
                <span className={open ? "blank-mark" : "blank-done"}>
                  {open ? blank.token : `✓ ${blank.label}`}
                </span>
                {open ? (
                  <span className="mt-0.5 block text-[var(--muted)]">{blank.hint}</span>
                ) : null}
              </li>
            );
          })}
        </ul>
        {openNow.length > 0 && (
          <p className="mt-3 text-sm text-[var(--muted)]">Still open: {openNow.join(", ")}.</p>
        )}
      </div>

      {byPhone && draft.phone ? (
        <>
          <div>
            <p className="field-label">To</p>
            <p className="mt-2 font-mono text-base font-semibold text-[var(--ink)]">
              {draft.phone}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {contactFrom === "posting" ? "From the job ad" : "From their public map listing"}.{" "}
              {channel === "whatsapp"
                ? "If WhatsApp says the number isn’t on WhatsApp, switch to SMS or "
                : "Prefer talking? "}
              <a href={telHref(draft.phone)} className="underline underline-offset-2">
                call them
              </a>
              .
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="message-body">
              Message
            </label>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Shorter than the email, so it reads well on a phone. Swap each{" "}
              <span className="blank-mark">[bracket]</span> for your own words.
            </p>
            <textarea
              id="message-body"
              className="field mt-2 min-h-64 font-[450]"
              style={{ height: emailBoxHeight(text) }}
              value={text}
              onChange={(event) =>
                onChange({ ...draft, message: event.target.value, sentAt: undefined })
              }
            />
          </div>
        </>
      ) : (
        <>

      <div>
        <label className="field-label" htmlFor="email-from">
          From (your email)
        </label>
        <input
          id="email-from"
          className="field mt-2"
          type="email"
          value={fromEmail}
          autoComplete="email"
          name="email"
          inputMode="email"
          placeholder="you@gmail.com"
          onChange={(event) => {
            const value = event.target.value;
            setFromEmail(value);
            if (isEmail(value) || value.trim() === "") onFromEmail(value);
          }}
          onBlur={() => onFromEmail(fromEmail)}
        />
      </div>

      <div>
        <label className="field-label" htmlFor="email-to">
          To
        </label>
        <input
          id="email-to"
          className="field mt-2"
          value={draft.to}
          autoComplete="off"
          placeholder={looking ? "Looking for their email…" : "their hiring email"}
          onChange={(event) =>
            onChange({ ...draft, to: event.target.value, sentAt: undefined })
          }
        />
        {looking && (
          <p className="loading-line mt-2 text-sm" role="status">
            <span className="loading-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Checking the posting and their website for an email…
          </p>
        )}
        {draft.foundOn && (
          <p className="mt-2 break-anywhere text-sm text-[var(--muted)]">
            Found on{" "}
            <a
              href={draft.foundOn}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              {contactFrom === "map"
                ? "their map listing"
                : contactFrom === "posting"
                  ? "the job ad"
                  : "their website"}
            </a>
            .
          </p>
        )}
      </div>
      <div>
        <label className="field-label" htmlFor="email-subject">
          Subject
        </label>
        <textarea
          id="email-subject"
          className="field mt-2 min-h-14"
          rows={2}
          value={draft.subject}
          onChange={(event) =>
            onChange({ ...draft, subject: event.target.value, sentAt: undefined })
          }
        />
      </div>
      <div>
        <label className="field-label" htmlFor="email-body">
          Email
        </label>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Swap each <span className="blank-mark">[bracket]</span> for your own words.
          {profile?.photo ? " Attach your photo in your mail app if you want to include it." : ""}
        </p>
        <textarea
          id="email-body"
          className="field mt-2 min-h-64 font-[450]"
          style={{ height: emailBoxHeight(draft.body) }}
          value={draft.body}
          onChange={(event) =>
            onChange({ ...draft, body: event.target.value, sentAt: undefined })
          }
        />
      </div>
        </>
      )}
      {note && (
        <p className="notice" role="status">
          {note}
        </p>
      )}
      <div className="send-bar">
        <button
          type="button"
          className="btn-pop w-full sm:w-fit"
          disabled={looking || sending}
          onClick={onSend}
        >
          {sending ? (
            byPhone ? "Opening…" : "Opening your email…"
          ) : byPhone ? (
            <>
              <IconChat size={18} />
              {channel === "whatsapp"
                ? draft.sentAt
                  ? "Open in WhatsApp again"
                  : "Send on WhatsApp"
                : draft.sentAt
                  ? "Open in Messages again"
                  : "Send as a text"}
              <IconArrowRight size={18} className="btn-arrow" />
            </>
          ) : (
            <>
              <IconMail size={18} />
              {draft.sentAt ? "Send again from my email" : "Send from my email"}
              <IconArrowRight size={18} className="btn-arrow" />
            </>
          )}
        </button>
        {!byPhone && !looking && openNow.length === 0 && (
          <a
            className="mt-3 block text-sm text-[var(--ink-soft)] underline underline-offset-2 sm:ml-4 sm:mt-0 sm:inline-block"
            href={gmailHref({ to: draft.to, subject: draft.subject, body: draft.body })}
            target="_blank"
            rel="noopener noreferrer"
          >
            No mail app? Open it in Gmail
          </a>
        )}
      </div>
    </form>
  );
}

function likeDocs(profile: Profile, job: Job): TailoredDocs {
  const letter = writeLetter(profile, job);
  const wrote = [profile.resumeText.trim(), profile.hobbies?.trim()]
    .filter(Boolean)
    .join("\n\n");
  return {
    resume: wrote,
    coverLetter: letter.body,
    checklist: [
      "Read the posting.",
      "If the note sounds like you, send it from the email tab.",
    ],
    generatedAt: serverNowISO(),
  };
}

export function StackScreen() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [jobs, setJobs] = useState<Job[]>([]);
  // Ads a little past their distance, offered with "want to see it?".
  const [beyond, setBeyond] = useState<Job[]>([]);
  const [peek, setPeek] = useState(false);
  const [beyondDismissed, setBeyondDismissed] = useState(false);
  const [note, setNote] = useState("Looking for jobs…");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Coming back to the deck after a while (app in the background, tab hidden):
  // load again so new openings show up. Job boards are re-checked every 30–60 min.
  const loadedAt = useRef(0);
  useEffect(() => {
    const STALE_MS = 30 * 60 * 1000;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (loadedAt.current && Date.now() - loadedAt.current > STALE_MS) {
        setReloadKey((n) => n + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  const [locked, setLocked] = useState(0);
  const [lockedPlaces, setLockedPlaces] = useState(0);
  const [forceLocked, setForceLocked] = useState(false);
  const [paid, setPaid] = useState(false);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"swipe" | "email">("swipe");
  const [emailJobId, setEmailJobId] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [sending, setSending] = useState(false);
  const [mailNote, setMailNote] = useState<string | null>(null);
  const [tuneOpen, setTuneOpen] = useState(false);
  const toDirty = useRef(false);
  const lookupGen = useRef(0);

  const profile = state.profile;
  const profileKey = profile
    ? [
        profile.locationPref,
        profile.maxDistance ?? "",
        profile.distanceUnit ?? "",
        profile.geo?.lat ?? "",
        profile.geo?.lng ?? "",
        [...profileSignals(profile).keys()].sort().join(","),
      ].join("|")
    : "";

  useEffect(() => {
    if (!hydrated) return;
    if (!profileReady(profile)) {
      router.replace(profile ? "/account" : "/");
    }
  }, [hydrated, profile, router]);

  useEffect(() => {
    if (!hydrated || !profileReady(profile) || !profile) return;
    let cancelled = false;
    const ac = new AbortController();
    const params = new URLSearchParams();
    if (profile.locationPref) params.set("city", profile.locationPref);
    if (profile.geo) {
      params.set("lat", String(profile.geo.lat));
      params.set("lng", String(profile.geo.lng));
    }
    if (profile.maxDistance && profile.distanceUnit) {
      params.set("distance", String(profile.maxDistance));
      params.set("unit", profile.distanceUnit);
    }
    const billing = readAppState().billing;
    const clientRef = readAppState().clientRef;
    if (clientRef) params.set("client_ref", clientRef);
    if (billing.sessionId) params.set("session_id", billing.sessionId);
    // Kinds of place they like, so the map picks bookshops for a reader, not only cafés.
    // Ids only (like "books"), never their own words. The server ignores it without a plan.
    const prefer = preferParam(preferredFacets(buildTaste(readAppState())));
    if (prefer) params.set("prefer", prefer);
    setReady(false);
    setError(null);
    const where = profile.locationPref ? cityName(profile.locationPref) : "";
    setNote(where ? `Looking for jobs near ${where}…` : "Looking for jobs…");
    (async () => {
      try {
        const res = await fetchRetry(`/api/jobs?${params}`, { signal: ac.signal }, 20000);
        loadedAt.current = Date.now();
        const data = (await res.json()) as {
          jobs?: Job[];
          note?: string;
          error?: string;
          locked?: number;
          lockedPlaces?: number;
          paid?: boolean;
          beyond?: Job[];
        };
        if (cancelled) return;
        if (!res.ok) {
          setJobs([]);
          setError(data.error || "I couldn’t load the jobs.");
          return;
        }
        setJobs(data.jobs || []);
        rememberJobs(data.jobs || []);
        setNote(data.note || "");
        setLocked(typeof data.locked === "number" && data.locked > 0 ? data.locked : 0);
        setLockedPlaces(
          typeof data.lockedPlaces === "number" && data.lockedPlaces > 0 ? data.lockedPlaces : 0,
        );
        setPaid(Boolean(data.paid));
        const past = Array.isArray(data.beyond) ? data.beyond : [];
        setBeyond(past);
        if (past.length) rememberJobs(past);
        setPeek(false);
        setBeyondDismissed(false);
      } catch {
        if (cancelled) return;
        setJobs([]);
        setError("I couldn’t load the jobs.");
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [hydrated, profileKey, reloadKey]);

  const seen = useMemo(
    () =>
      new Set([
        ...state.skippedIds,
        ...state.applications.map((app) => app.jobId),
      ]),
    [state.skippedIds, state.applications],
  );

  const likedTags = useMemo(() => {
    const tags = new Set<string>();
    for (const app of state.applications) {
      for (const tag of state.jobCatalog[app.jobId]?.tags || []) tags.add(tag);
    }
    return tags;
  }, [state.applications, state.jobCatalog]);

  const skippedTags = useMemo(() => {
    const tags = new Set<string>();
    for (const id of state.skippedIds) {
      for (const tag of state.jobCatalog[id]?.tags || []) {
        if (!likedTags.has(tag)) tags.add(tag);
      }
    }
    return tags;
  }, [state.skippedIds, state.jobCatalog, likedTags]);

  // Subscribers: ranked by what they told us and how they swipe. Preview: as before.
  const taste = useMemo(
    () =>
      paid && profile
        ? buildTaste({
            profile,
            applications: state.applications,
            skippedIds: state.skippedIds,
            jobCatalog: state.jobCatalog,
            tasteFrom: state.tasteFrom,
            tasteSkipsFrom: state.tasteSkipsFrom,
          })
        : undefined,
    [
      paid,
      profile,
      state.applications,
      state.skippedIds,
      state.jobCatalog,
      state.tasteFrom,
      state.tasteSkipsFrom,
    ],
  );

  const scoreFor = useMemo(() => {
    if (!profile) return null;
    const cache = new Map<string, ReturnType<typeof cardScore>>();
    return (job: Job) => {
      let hit = cache.get(job.id);
      if (!hit) {
        hit = cardScore(job, profile, likedTags, skippedTags, taste);
        cache.set(job.id, hit);
      }
      return hit;
    };
  }, [profile, likedTags, skippedTags, taste]);

  const beyondOpen = useMemo(() => beyond.filter((job) => !seen.has(job.id)), [beyond, seen]);
  // Swiped through the ones outside the range: back to the normal deck by itself.
  const peeking = peek && beyondOpen.length > 0;

  const show = useSyncExternalStore(subscribeDeckShow, deckShowSnapshot, () => "reach" as DeckShow);
  const openCounts = useMemo(() => {
    let hiring = 0;
    let places = 0;
    let everHiring = 0;
    let reach = 0;
    let everReach = 0;
    for (const job of jobs) {
      if (!job.localPlace) everHiring++;
      if (canReach(job)) everReach++;
      if (seen.has(job.id)) continue;
      if (canReach(job)) reach++;
      if (job.localPlace) places++;
      else hiring++;
    }
    return { hiring, places, everHiring, reach, everReach };
  }, [jobs, seen]);

  const ranked = useMemo(() => {
    if (!profile || !scoreFor) return [];
    const open = (peeking ? beyond : jobs).filter(
      (job) =>
        !seen.has(job.id) &&
        (show === "both" || (show === "hiring" ? !job.localPlace : canReach(job))),
    );
    const order = (list: Job[]): Job[] => {
      if (taste) {
        // Stable input order so ties keep the server's order (fresh ads first).
        return varied(
          list.map((job) => {
            const score = scoreFor(job);
            return {
              item: job,
              score: score.total + feedBoost(job),
              kind: score.kind,
              group: job.localPlace ? null : companyKey(job.company),
            };
          }),
        );
      }
      const likeCount = (job: Job) =>
        job.tags.reduce((count, tag) => count + (likedTags.has(tag) ? 1 : 0), 0);
      return [...list].sort((a, b) => {
        const liked = likeCount(b) - likeCount(a);
        if (liked) return liked;
        const diff = scoreFor(b).total + feedBoost(b) - (scoreFor(a).total + feedBoost(a));
        if (diff) return diff;
        return a.id < b.id ? -1 : 1;
      });
    };
    // Every real hiring post comes before any place that only might hire.
    return [
      ...order(open.filter((job) => !job.localPlace)),
      ...order(open.filter((job) => job.localPlace)),
    ];
  }, [jobs, beyond, peeking, seen, profile, likedTags, taste, scoreFor, show]);

  // An undone card goes back on top, wherever the ranking would put it.
  const queue = useMemo(() => {
    if (!pinnedId) return ranked;
    const pinned = ranked.find((job) => job.id === pinnedId);
    if (!pinned) return ranked;
    return [pinned, ...ranked.filter((job) => job.id !== pinnedId)];
  }, [ranked, pinnedId]);

  const wantedIds = useMemo(
    () => state.wanted.map((item) => item.jobId),
    [state.wanted],
  );
  const openDraft = emailJobId
    ? (state.wanted.find((item) => item.jobId === emailJobId) ?? null)
    : (state.wanted[0] ?? null);
  const emailJob = openDraft
    ? (state.jobCatalog[openDraft.jobId] ?? jobs.find((job) => job.id === openDraft.jobId) ?? null)
    : null;

  useEffect(() => {
    if (!hydrated || !profile || !openDraft || !emailJob) return;
    const mail = profile.email?.trim();
    if (!mail || !isEmail(mail)) return;
    if (!openDraft.body.includes("[your email address]")) return;
    saveWantedEmail(
      { ...openDraft, body: withEmailInBody(openDraft.body, mail), sentAt: undefined },
      emailJob,
    );
  }, [hydrated, profile?.email, openDraft?.jobId, openDraft?.body, emailJob?.id]);

  function openWant(job: Job) {
    if (!profile) return;
    const filled = rememberedProfile(profile, state.wanted);
    if (
      filled.email !== profile.email ||
      filled.phone !== profile.phone ||
      filled.availability !== profile.availability
    ) {
      setProfile(filled);
    }
    // Writing a note also keeps the job in Saved.
    if (!state.applications.some((app) => app.jobId === job.id)) {
      rightSwipeJob(job.id, likeDocs(filled, job), job);
    }
    const existing = state.wanted.find((item) => item.jobId === job.id);
    let draft = existing ? withContact(existing, filled, job) : writeEmail(filled, job);
    if (!existing && filled.email) {
      draft = { ...draft, body: withEmailInBody(draft.body, filled.email) };
    } else if (existing && filled.email && draft.body.includes("[your email address]")) {
      draft = { ...draft, body: withEmailInBody(draft.body, filled.email) };
    }
    saveWantedEmail(draft, job);
    setEmailJobId(job.id);
    setTab("email");
    toDirty.current = false;
    setMailNote(draft.sentAt ? "It’s sent." : null);
    // Email or phone already public: nothing to look up.
    if (draft.to || draft.phone) {
      ++lookupGen.current;
      setLooking(false);
      return;
    }
    lookUpEmail(job);
  }

  /** Look for a public email on the posting and their website. */
  function lookUpEmail(job: Job) {
    const gen = ++lookupGen.current;
    setLooking(true);
    void (async () => {
      try {
        const res = await fetchRetry(
          "/api/email/find",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sourceUrl: job.sourceUrl,
              company: job.company,
              clientRef: readAppState().clientRef,
              sessionId: readAppState().billing.sessionId,
            }),
          },
          45000,
        );
        const data = (await res.json()) as {
          to?: string;
          foundOn?: string;
          message?: string;
        };
        if (gen !== lookupGen.current) return;
        const current = readAppState().wanted.find((item) => item.jobId === job.id);
        if (!current) return;
        const to = typeof data.to === "string" ? data.to : "";
        const foundOn = typeof data.foundOn === "string" ? data.foundOn : "";
        if (!toDirty.current && !current.sentAt) {
          saveWantedEmail(
            { ...current, to, foundOn: foundOn || undefined },
            job,
          );
        }
        if (!current.sentAt) {
          setMailNote(
            to ? null : data.message || "I couldn’t find a public email on the posting or their site.",
          );
        }
      } catch {
        if (gen !== lookupGen.current) return;
        const current = readAppState().wanted.find((item) => item.jobId === job.id);
        if (!current?.sentAt) setMailNote("I couldn’t check their site just now.");
      } finally {
        if (gen === lookupGen.current) setLooking(false);
      }
    })();
  }

  function saveFromEmail(raw: string) {
    if (!profile) return;
    const next = tidyEmail(raw).slice(0, 120);
    if (!next) {
      // Explicit clear only.
      setProfile({ ...profile, email: undefined });
      const draft =
        readAppState().wanted.find((item) => item.jobId === openDraft?.jobId) ?? openDraft;
      if (!draft || !emailJob) return;
      const body = draft.body.replace(/^Email:\s*\S.*$/m, "Email: [your email address]");
      if (body !== draft.body) {
        saveWantedEmail({ ...draft, body, sentAt: undefined }, emailJob);
      }
      return;
    }
    if (!isEmail(next)) {
      // Keep the last good account email while they are still typing.
      return;
    }
    const email = next.toLowerCase();
    setProfile({ ...profile, email });
    const draft =
      readAppState().wanted.find((item) => item.jobId === openDraft?.jobId) ?? openDraft;
    if (!draft || !emailJob) return;
    const body = withEmailInBody(draft.body, email);
    if (body !== draft.body) {
      saveWantedEmail({ ...draft, body, sentAt: undefined }, emailJob);
    }
  }

  function rememberFilledContacts(body: string) {
    if (!profile) return;
    const found = contactFromBody(body);
    const phone = found.phone || profile.phone;
    const availability = found.availability || profile.availability;
    const email = found.email || profile.email;
    if (
      phone === profile.phone &&
      availability === profile.availability &&
      email === profile.email
    ) {
      return;
    }
    setProfile({ ...profile, phone, availability, email });
  }

  function sendOpenLetter() {
    const draft =
      readAppState().wanted.find((item) => item.jobId === openDraft?.jobId) ?? openDraft;
    if (!draft || !emailJob || !profile) return;
    setMailNote(null);
    const channel = draft.channel ?? "email";
    if (channel !== "email" && draft.phone) {
      const text = draft.message ?? writeMessage(profile, emailJob);
      const open = openBlanks(text);
      if (open.length) {
        setMailNote(`Fill in the brackets first: ${open.join(", ")}.`);
        return;
      }
      const href =
        channel === "whatsapp"
          ? whatsappHref(draft.phone, text)
          : smsHref(draft.phone, text, isApple());
      if (channel === "whatsapp") {
        const tab = window.open(href, "_blank", "noopener,noreferrer");
        if (!tab) window.location.href = href;
      } else {
        window.location.href = href;
      }
      saveWantedEmail({ ...draft, message: text, sentAt: serverNowISO() }, emailJob);
      setMailNote(
        channel === "whatsapp"
          ? "WhatsApp should open with your message ready. Tap send there."
          : "Your messages app should open with the text ready. Tap send there.",
      );
      return;
    }
    if (!isEmail(profile.email || "")) {
      setMailNote("Add your email in the “From” box first.");
      return;
    }
    const body = withEmailInBody(draft.body, profile.email || "");
    const left = openBlanks(body);
    if (left.length) {
      setMailNote(
        `Fill in the brackets first: ${left.join(", ")}.`,
      );
      return;
    }
    const to = tidyEmail(draft.to);
    const hasTo = isEmail(to);
    setSending(true);
    try {
      const href = mailtoHref({
        to: hasTo ? to : "",
        subject: draft.subject,
        body,
      });
      window.location.href = href;
      rememberFilledContacts(body);
      saveWantedEmail(
        {
          ...draft,
          body,
          to: hasTo ? to : draft.to,
          sentAt: serverNowISO(),
          foundOn: draft.foundOn,
        },
        emailJob,
      );
      setMailNote(
        hasTo
          ? "Your email app should open with this letter."
          : "Your email app should open. Add their address there, because none was public on the posting.",
      );
    } catch {
      setMailNote("I couldn’t open your email app. Copy the letter and send it yourself.");
    } finally {
      setSending(false);
    }
  }

  if (!hydrated || !profile || !profileReady(profile)) {
    return (
      <AppShell>
        <DeckSkeleton />
      </AppShell>
    );
  }

  const where = profile.locationPref ? cityName(profile.locationPref) : "you";
  const reach =
    profile.maxDistance && profile.distanceUnit
      ? `${profile.maxDistance} ${profile.distanceUnit === "mi" ? "mi" : "km"}`
      : "";
  const firstName = profile.name.trim().split(/\s+/)[0] || "";
  const draftCount = state.wanted.filter((item) => !item.sentAt).length;
  // Unpaid: swipe the free preview first, then the paywall with the real count.
  const showLocked = ready && !error && !paid && (queue.length === 0 || forceLocked);
  const showPreview = ready && !error && !paid && !showLocked;

  return (
    <AppShell>
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-6">
        <div className="min-w-0">
          <p className="eyebrow hidden flex-wrap items-center gap-x-2 sm:flex">
            <span>{firstName ? `Hi ${firstName}` : "Your jobs"}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <Link href="/account" className="hidden underline sm:inline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--ink)]">
              change area
            </Link>
          </p>
          <h1 className="page-title break-anywhere text-[1.6rem] sm:mt-1 sm:text-[2.3rem]">
            {where}
            {reach ? (
              <span className="ml-2 align-middle font-mono text-[0.8rem] font-medium tracking-[-0.02em] text-[var(--muted)] sm:text-[0.95rem]">
                {reach}
              </span>
            ) : null}
          </h1>
        </div>
        {paid && (
          <div className="mode-tabs isolate shrink-0" role="tablist" aria-label="Jobs or application emails">
            {(["swipe", "email"] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="mode-tab"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {tab === id && (
                  <motion.span
                    layoutId="mode-tab-pill"
                    className="mode-tab-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                {id === "swipe" ? "Jobs" : "Emails"}
                {id === "email" && draftCount > 0 ? (
                  <span className="count-badge">{draftCount}</span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "email" && paid && (
        <EmailForm
          draft={openDraft}
          profile={profile}
          contactFrom={emailJob?.contact?.from}
          looking={looking}
          sending={sending}
          note={mailNote}
          onChange={(next) => {
            const previous = readAppState().wanted.find((item) => item.jobId === next.jobId);
            if (previous && tidyEmail(previous.to) !== tidyEmail(next.to)) {
              toDirty.current = true;
            }
            if (
              previous &&
              (previous.subject !== next.subject ||
                previous.body !== next.body ||
                previous.message !== next.message ||
                previous.channel !== next.channel ||
                tidyEmail(previous.to) !== tidyEmail(next.to))
            ) {
              setMailNote(null);
            }
            if (previous && previous.body !== next.body) {
              rememberFilledContacts(next.body);
            }
            saveWantedEmail(next, emailJob ?? undefined);
            if (
              emailJob &&
              previous?.channel !== "email" &&
              next.channel === "email" &&
              !tidyEmail(next.to) &&
              !looking
            ) {
              lookUpEmail(emailJob);
            }
          }}
          onFromEmail={saveFromEmail}
          onSend={() => void sendOpenLetter()}
          onBack={() => setTab("swipe")}
        />
      )}

      {tab === "swipe" && !ready && (
        <div>
          <DeckSkeleton />
          <p className="loading-line mt-6 w-full justify-center text-sm" role="status">
            <span className="loading-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            {note || "Looking for jobs…"}
          </p>
        </div>
      )}

      {ready && error && (
        <div className="empty-state items-start">
          <p className="eyebrow">something went wrong</p>
          <p className="page-title mt-2">Couldn’t load the jobs</p>
          <p className="page-lede mt-3">{error}</p>
          <button
            type="button"
            className="btn-primary mt-6 w-fit"
            onClick={() => setReloadKey((n) => n + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {showLocked && (
        <LockedDeck
          count={locked}
          places={lockedPlaces}
          where={where}
          reach={reach}
          clientRef={state.clientRef}
        />
      )}

      {showPreview && (
        <>
          <div className="mx-auto mb-3 flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[var(--ink)] bg-[var(--pop-wash)] px-4 py-2 sm:mb-4 sm:py-2.5">
            <p className="text-sm font-semibold leading-snug text-[var(--ink)]">
              Free preview · {queue.length} of {queue.length + locked}
              <span className="hidden text-xs font-medium text-[var(--ink-soft)] sm:block">
                The closest {locked === 1 ? "one unlocks" : "ones unlock"} with the plan
              </span>
            </p>
            <button
              type="button"
              className="btn-text shrink-0 text-sm"
              onClick={() => setForceLocked(true)}
            >
              Unlock all
            </button>
          </div>
          <SwipeDeck
            jobs={queue}
            wantedIds={wantedIds}
            scoreFor={scoreFor ?? undefined}
            onWant={() => setForceLocked(true)}
            onSkip={(job) => {
              setPinnedId(null);
              skipJob(job.id, job);
            }}
            onLike={(job) => {
              setPinnedId(null);
              rightSwipeJob(job.id, likeDocs(profile, job), job);
            }}
            onUndo={(job) => {
              const undone = undoSwipe(job.id);
              if (undone) setPinnedId(job.id);
              return undone;
            }}
          />
        </>
      )}

      {tab === "swipe" &&
        ready &&
        !error &&
        paid &&
        !peeking &&
        !beyondDismissed &&
        beyondOpen.length > 0 &&
        profile.maxDistance &&
        profile.distanceUnit && (
          <BeyondNotice
            jobs={beyondOpen}
            maxDistance={profile.maxDistance}
            unit={profile.distanceUnit}
            onShow={() => {
              setPinnedId(null);
              setPeek(true);
            }}
            onDismiss={() => setBeyondDismissed(true)}
          />
        )}

      {tab === "swipe" && ready && !error && paid && jobs.length === 0 && !peeking && (
        <div className="empty-state items-start">
          <p className="eyebrow">nothing yet</p>
          <p className="page-title mt-2">No jobs within {reach || "that distance"} right now</p>
          <p className="page-lede mt-3">
            {note || `Nothing within that distance of ${profile.locationPref}.`} A wider
            distance usually finds more.
          </p>
          <Link href="/account" className="btn-primary mt-6 w-fit">
            Change city or distance
          </Link>
        </div>
      )}

      {tab === "swipe" && ready && !error && paid && (jobs.length > 0 || peeking) && (
        <>
          {peeking ? (
            <BeyondBar
              count={beyondOpen.length}
              onBack={() => {
                setPinnedId(null);
                setPeek(false);
              }}
            />
          ) : (
          <>
          <div
            className="show-switch mx-auto mb-3 w-full max-w-md"
            role="radiogroup"
            aria-label="What to show"
          >
            {(
              [
                ["reach", "Can message", openCounts.reach],
                ["hiring", "Hiring now", openCounts.hiring],
                ["both", "All", openCounts.hiring + openCounts.places],
              ] as const
            ).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={show === id}
                className="show-switch-option"
                onClick={() => {
                  setPinnedId(null);
                  setDeckShow(id);
                }}
              >
                {show === id && (
                  <motion.span
                    layoutId="show-switch-pill"
                    className="show-switch-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">{label}</span>
                <span className="show-switch-count relative">{count}</span>
              </button>
            ))}
          </div>
          <div className="mx-auto mb-3 flex w-full max-w-md items-center justify-between gap-3 sm:mb-4">
            <p className="font-mono text-[0.78rem] uppercase tracking-[0.08em] text-[var(--muted)]">
              {show === "reach"
                ? "Email or phone known"
                : show === "both"
                ? "Hiring posts first"
                : taste && (taste.signals.size > 0 || taste.learned.size > 0)
                  ? "Ranked for you"
                  : "Only real hiring posts"}
            </p>
            <button type="button" className="tune-btn" onClick={() => setTuneOpen(true)}>
              <IconTune size={16} />
              Tune my deck
            </button>
          </div>
          </>
          )}
          <SwipeDeck
            key={peeking ? "beyond" : "deck"}
            jobs={queue}
            wantedIds={wantedIds}
            scoreFor={scoreFor ?? undefined}
            onWant={openWant}
            onSkip={(job) => {
              setPinnedId(null);
              skipJob(job.id, job);
            }}
            onLike={(job) => {
              setPinnedId(null);
              rightSwipeJob(job.id, likeDocs(profile, job), job);
            }}
            onUndo={(job) => {
              const undone = undoSwipe(job.id);
              if (undone) setPinnedId(job.id);
              return undone;
            }}
            keyboard={tab === "swipe"}
            remaining={queue.length}
            emptyTitle={
              show === "reach"
                ? openCounts.everReach === 0
                  ? "No one near you lists an email or phone yet"
                  : "That’s everyone you can message directly"
                : show === "hiring" && openCounts.places > 0
                ? openCounts.everHiring === 0
                  ? "No one near you is advertising right now"
                  : "That’s every hiring post near you"
                : "That’s every job near you"
            }
            emptyBody={
              show === "reach"
                ? `${plural(openCounts.hiring + openCounts.places, "more job")} near you ${openCounts.hiring + openCounts.places === 1 ? "has" : "have"} no public email or phone. We look for one when you write to them.`
                : show === "hiring" && openCounts.places > 0
                ? `${plural(openCounts.places, "nearby place")} could still be hiring without posting it. Switch to “Both” to see them.`
                : "Places post new jobs all the time. Meanwhile, send an application to the ones you saved."
            }
            emptyAction={
              show === "reach" && openCounts.hiring + openCounts.places > 0 ? (
                <button type="button" className="btn-primary" onClick={() => setDeckShow("both")}>
                  Show all jobs
                </button>
              ) : show === "hiring" && openCounts.places > 0 ? (
                <button type="button" className="btn-primary" onClick={() => setDeckShow("both")}>
                  Show places that may hire
                </button>
              ) : (
                <Link href="/tracker" className="btn-primary">
                  See my saved jobs
                </Link>
              )
            }
          />
        </>
      )}
      {paid && profile && (
        <TuneSheet
          open={tuneOpen}
          onClose={() => setTuneOpen(false)}
          profile={profile}
          taste={taste}
        />
      )}
    </AppShell>
  );
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

function DeckSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md" aria-hidden="true">
      <div className="skeleton-card flex h-[23rem] flex-col p-6">
        <div className="skeleton-bar h-3 w-24" />
        <div className="skeleton-bar mt-5 h-8 w-3/4" />
        <div className="skeleton-bar mt-3 h-4 w-1/2" />
        <div className="skeleton-bar mt-10 h-8 w-40" />
        <div className="skeleton-bar mt-4 h-4 w-2/3" />
        <div className="skeleton-bar mt-auto h-12 w-full" />
      </div>
    </div>
  );
}

function LockedDeck({
  count,
  places,
  where,
  reach,
  clientRef,
}: {
  count: number;
  places: number;
  where: string;
  reach: string;
  clientRef: string;
}) {
  const found = count > 0;
  const ads = Math.max(0, count - places);
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1fr] lg:gap-x-14 lg:gap-y-6">
      <div
        className="relative mx-auto w-full max-w-[13rem] pt-2 sm:max-w-[16rem] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-sm"
        aria-hidden="true"
      >
        {[2, 1, 0].map((depth) => (
          <motion.div
            key={depth}
            className={`${depth === 0 ? "relative" : "absolute inset-x-0 top-2"} sample-card px-4 pb-5 pt-4 lg:px-5 lg:pb-6 lg:pt-5`}
            style={{ zIndex: 3 - depth }}
            initial={{ opacity: 0, y: 30 }}
            animate={{
              opacity: depth === 2 ? 0.5 : 1,
              y: depth * 14,
              scale: 1 - depth * 0.05,
            }}
            transition={{ delay: 0.1 + (2 - depth) * 0.08, type: "spring", stiffness: 260, damping: 26 }}
          >
            <div className="select-none blur-[5px]">
              <div className="skeleton-bar h-3 w-24" />
              <div className="mt-4 h-7 w-3/4 rounded-md bg-[var(--ink)] opacity-80" />
              <div className="skeleton-bar mt-3 h-4 w-1/2" />
              <div className="mt-6 h-7 w-28 rounded-md bg-[var(--pop)]" />
              <div className="skeleton-bar mt-4 h-4 w-2/3" />
              <div className="skeleton-bar mt-7 h-10 w-full lg:mt-10 lg:h-12" />
            </div>
            {depth === 0 && (
              <div className="absolute inset-0 grid place-items-center">
                <motion.div
                  className="grid h-16 w-16 place-items-center rounded-full lg:h-20 lg:w-20 border-[1.5px] border-[var(--ink)] bg-[var(--panel)] shadow-[0_4px_0_var(--ink)]"
                  initial={{ scale: 0.6, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ delay: 0.45, type: "spring", stiffness: 420, damping: 18 }}
                >
                  <IconLock size={30} strokeWidth={2.2} />
                </motion.div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <div className="order-first lg:order-none lg:col-start-2 lg:row-start-1">
        {found ? (
          <>
            <p className="eyebrow">ready when you are</p>
            <h2 className="page-title mt-2">
              <motion.span
                className="display-em not-italic"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                {ads > 0 ? plural(ads, "job") : plural(places, "place")}
              </motion.span>{" "}
              {ads > 0
                ? `near ${where} ${ads === 1 ? "is" : "are"} waiting for you.`
                : `near ${where} might be hiring.`}
            </h2>
            {ads > 0 && places > 0 ? (
              <p className="page-lede mt-3">
                Plus {plural(places, "café, bar or shop", "cafés, bars and shops")} nearby that may be
                hiring, ready to ask.
              </p>
            ) : ads === 0 ? (
              <p className="page-lede mt-3">
                No job ads are posted near you right now, so we lined up the cafés, bars,
                restaurants and shops within your distance. Most hire by people walking in
                or emailing, and we write that email for you.
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p className="eyebrow">before you pay</p>
            <h2 className="page-title mt-2">
              We didn’t find jobs within {reach || "that distance"} of {where} yet.
            </h2>
            <p className="page-lede mt-3">
              Try a wider distance first. We’d rather you didn’t pay for an empty deck.
            </p>
            <Link href="/account" className="btn-primary mt-5 w-fit">
              Change city or distance
            </Link>
          </>
        )}
      </div>
      {found && (
        <div className="lg:col-start-2 lg:row-start-2">
          <Paywall
            compact
            clientRef={clientRef}
            title="Unlock your deck"
            hook={
              <>
                {count} {count === 1 ? "card" : "cards"} within {reach || "your distance"},
                ready to swipe the second you’re in.
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
