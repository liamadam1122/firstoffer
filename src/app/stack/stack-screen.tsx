"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { SwipeDeck } from "@/components/SwipeDeck";
import { Paywall } from "@/components/Paywall";
import { useStripeBilling } from "@/lib/billing-sync";
import { serverNowISO } from "@/lib/clock";
import { entitlementsFor } from "@/lib/entitlements";
import type { Job } from "@/lib/job";
import { fetchRetry } from "@/lib/net";
import { cardScore } from "@/lib/score";
import {
  readAppState,
  rememberJobs,
  rightSwipeJob,
  saveWantedEmail,
  setProfile,
  skipJob,
  useAppState,
  useHasHydrated,
} from "@/lib/store";
import { isEmail, tidyEmail } from "@/lib/email";
import {
  LETTER_BLANKS,
  contactFromBody,
  mailtoHref,
  openBlanks,
  withEmailInBody,
  writeLetter,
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
  if (!profile.maxDistance || !profile.distanceUnit) missing.push("how far");
  if (!profile.locationPref.trim() && !profile.geo) missing.push("city");
  return missing;
}

function writeEmail(profile: Profile, job: Job): WantedEmail {
  const letter = writeLetter(profile, job);
  return {
    jobId: job.id,
    to: "",
    subject: letter.subject,
    body: letter.body,
  };
}

function EmailForm({
  draft,
  profile,
  looking,
  sending,
  note,
  onChange,
  onFromEmail,
  onSend,
}: {
  draft: WantedEmail | null;
  profile: Profile | null;
  looking: boolean;
  sending: boolean;
  note: string | null;
  onChange: (next: WantedEmail) => void;
  onFromEmail: (email: string) => void;
  onSend: () => void;
}) {
  const [fromEmail, setFromEmail] = useState(profile?.email || "");
  useEffect(() => {
    setFromEmail(profile?.email || "");
  }, [profile?.email]);
  const missing = profile ? emptyFields(profile) : [];
  const blanks = draft ? openBlanks(draft.body) : [];

  if (!draft) {
    return (
      <div className="empty-state">
        <p className="page-title">no email yet</p>
        <p className="page-lede mt-3">
          Hit write a note on a job. A formal draft shows up here for you to finish
          and open in your email.
        </p>
      </div>
    );
  }

  return (
    <form
      className="email-form mx-auto flex w-full max-w-md flex-col gap-4"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="page-lede">
        This draft only keeps experience that fits the job. Fill every{" "}
        <span className="blank-mark">[bracket]</span>, then open it in your email.
      </p>

      {missing.length > 0 && (
        <p className="notice">
          You haven’t added{" "}
          {missing.length === 1
            ? missing[0]
            : `${missing.slice(0, -1).join(", ")} or ${missing.at(-1)}`}{" "}
          yet.
        </p>
      )}

      <div className="blank-guide" aria-label="Parts to fill in">
        <p className="text-sm font-semibold text-[var(--ink)]">Fill these in</p>
        <ul className="mt-2 space-y-2">
          {LETTER_BLANKS.map((blank) => {
            const open = draft.body.includes(blank.token);
            return (
              <li key={blank.token} className="text-sm leading-snug text-[var(--ink-soft)]">
                <span className={open ? "blank-mark" : "blank-done"}>
                  {open ? blank.token : `✓ ${blank.label}`}
                </span>
                <span className="mt-0.5 block text-[var(--muted)]">{blank.hint}</span>
              </li>
            );
          })}
        </ul>
        {blanks.length > 0 && (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Still open: {blanks.join(", ")}.
          </p>
        )}
      </div>

      <div>
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-from">
          from your account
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
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-to">
          to
        </label>
        <input
          id="email-to"
          className="field mt-2"
          value={draft.to}
          autoComplete="email"
          onChange={(event) =>
            onChange({ ...draft, to: event.target.value, sentAt: undefined })
          }
        />
        {looking && (
          <p className="mt-2 text-sm text-[var(--muted)]">Looking for an email on the posting…</p>
        )}
        {draft.foundOn && (
          <p className="mt-2 break-anywhere text-sm text-[var(--muted)]">
            This address is on{" "}
            <a
              href={draft.foundOn}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              their site
            </a>
            .
          </p>
        )}
      </div>
      <div>
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-subject">
          subject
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
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-body">
          email
        </label>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Replace each <span className="blank-mark">[bracket]</span> with your own
          words. Unrelated hobbies are already left out.
        </p>
        {profile?.photo ? (
          <p className="mt-2 text-sm text-[var(--muted)]">
            Attach your photo in your mail app if you want it on the letter.
          </p>
        ) : null}
        <textarea
          id="email-body"
          className="field mt-2 min-h-64"
          style={{ height: emailBoxHeight(draft.body) }}
          value={draft.body}
          onChange={(event) =>
            onChange({ ...draft, body: event.target.value, sentAt: undefined })
          }
        />
      </div>
      {note && (
        <p className="notice" role="status">
          {note}
        </p>
      )}
      <div className="send-bar">
        <button
          type="button"
          className="btn-primary w-full sm:w-fit"
          disabled={looking || sending}
          onClick={onSend}
        >
          {sending ? "opening your email…" : "open in your email"}
        </button>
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
  const billingReady = useStripeBilling();
  const entitlements = entitlementsFor(
    billingReady && state.billing.active ? state.billing.plan : "free",
    billingReady && state.billing.active,
  );
  const [jobs, setJobs] = useState<Job[]>([]);
  const [note, setNote] = useState("looking…");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<"swipe" | "email">("swipe");
  const [emailJobId, setEmailJobId] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [sending, setSending] = useState(false);
  const [mailNote, setMailNote] = useState<string | null>(null);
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
      ].join("|")
    : "";

  useEffect(() => {
    if (!hydrated) return;
    if (!profileReady(profile)) {
      router.replace(profile ? "/onboarding" : "/");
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
    setReady(false);
    setError(null);
    const where = profile.locationPref ? cityName(profile.locationPref) : "";
    setNote(where ? `looking in ${where}…` : "looking…");
    (async () => {
      try {
        const res = await fetchRetry(`/api/jobs?${params}`, { signal: ac.signal }, 20000);
        const data = (await res.json()) as {
          jobs?: Job[];
          note?: string;
          error?: string;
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

  const ranked = useMemo(() => {
    if (!profile) return [];
    const likeCount = (job: Job) =>
      job.tags.reduce((count, tag) => count + (likedTags.has(tag) ? 1 : 0), 0);
    return [...jobs]
      .filter((job) => !seen.has(job.id))
      .sort((a, b) => {
        const liked = likeCount(b) - likeCount(a);
        if (liked) return liked;
        const diff =
          cardScore(b, profile, likedTags, skippedTags).total -
          cardScore(a, profile, likedTags, skippedTags).total;
        if (diff) return diff;
        return a.id < b.id ? -1 : 1;
      });
  }, [jobs, seen, profile, likedTags, skippedTags]);

  const freeLeft = entitlements.active
    ? ranked.length
    : Math.max(0, entitlements.browseCards - seen.size);
  const queue = ranked.slice(0, freeLeft);
  const browsedPastFree =
    !entitlements.active && freeLeft === 0 && ranked.length > 0;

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
    const existing = state.wanted.find((item) => item.jobId === job.id);
    let draft = existing ?? writeEmail(filled, job);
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
    const gen = ++lookupGen.current;
    setLooking(true);
    void (async () => {
      try {
        const res = await fetchRetry(
          "/api/email/find",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sourceUrl: job.sourceUrl, company: job.company }),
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
    const email = isEmail(next) ? next.toLowerCase() : undefined;
    setProfile({ ...profile, email });
    const draft =
      readAppState().wanted.find((item) => item.jobId === openDraft?.jobId) ?? openDraft;
    if (!draft || !emailJob) return;
    let body = draft.body;
    if (email) {
      body = withEmailInBody(body, email);
    } else {
      body = body.replace(/^Email:\s*\S.*$/m, "Email: [your email address]");
    }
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
    const to = tidyEmail(draft.to);
    if (!isEmail(to)) {
      setMailNote("Add the employer’s email in “to” first.");
      return;
    }
    if (!isEmail(profile.email || "")) {
      setMailNote("Add your email under “from your account” first.");
      return;
    }
    const body = withEmailInBody(draft.body, profile.email || "");
    const left = openBlanks(body);
    if (left.length) {
      setMailNote(
        `Fill the brackets first: ${left.join(", ")}. Then open it in your email.`,
      );
      return;
    }
    setSending(true);
    try {
      const href = mailtoHref({
        to,
        subject: draft.subject,
        body,
      });
      window.location.href = href;
      rememberFilledContacts(body);
      saveWantedEmail(
        {
          ...draft,
          body,
          to,
          sentAt: serverNowISO(),
          foundOn: draft.foundOn,
        },
        emailJob,
      );
      setMailNote("Your email app should open with this letter.");
    } catch {
      setMailNote("I couldn’t open your email app. Copy the letter and send it yourself.");
    } finally {
      setSending(false);
    }
  }

  if (!hydrated || !profile || !profileReady(profile)) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-base font-semibold text-[var(--ink)]">{profile.name}</p>
          <h1 className="page-title break-anywhere mt-1">
            {profile?.locationPref ? cityName(profile.locationPref) : "swipe"}
          </h1>
        </div>
        {!entitlements.active && (
          <Link href="/billing" className="btn-text text-sm">
            the rest of the jobs, $4 a week
          </Link>
        )}
      </div>

      <div className="mb-5 flex gap-2" role="tablist" aria-label="Swipe or email">
        <button
          type="button"
          className="chip"
          role="tab"
          aria-selected={tab === "swipe"}
          data-active={tab === "swipe"}
          onClick={() => setTab("swipe")}
        >
          swipe
        </button>
        <button
          type="button"
          className="chip"
          role="tab"
          aria-selected={tab === "email"}
          data-active={tab === "email"}
          onClick={() => setTab("email")}
        >
          email
        </button>
      </div>

      {tab === "email" && (
        <EmailForm
          draft={openDraft}
          profile={profile}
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
                tidyEmail(previous.to) !== tidyEmail(next.to))
            ) {
              setMailNote(null);
            }
            if (previous && previous.body !== next.body) {
              rememberFilledContacts(next.body);
            }
            saveWantedEmail(next, emailJob ?? undefined);
          }}
          onFromEmail={saveFromEmail}
          onSend={() => void sendOpenLetter()}
        />
      )}

      {tab === "swipe" && !ready && (
        <p className="text-[var(--muted)]">{note || "looking…"}</p>
      )}

      {tab === "swipe" && ready && error && (
        <div className="empty-state">
          <p className="page-title">couldn’t load the jobs</p>
          <p className="page-lede mt-3">{error}</p>
          <button
            type="button"
            className="btn-primary mt-6 w-fit"
            onClick={() => setReloadKey((n) => n + 1)}
          >
            try again
          </button>
        </div>
      )}

      {tab === "swipe" && ready && !error && browsedPastFree && (
        <Paywall
          clientRef={state.clientRef}
          hook="The free cards are done."
          title="want to keep going?"
          body="A week is $4. A month is $12. Both open the rest of the jobs. Stripe takes the payment."
        />
      )}

      {tab === "swipe" && ready && !error && !browsedPastFree && queue.length === 0 && (
        <div className="empty-state">
          <p className="page-title">nothing close enough</p>
          <p className="page-lede mt-3">
            {note || `Nothing within that distance of ${profile?.locationPref}.`}
          </p>
          <Link href="/onboarding" className="btn-primary mt-6 w-fit">
            change the city or how far
          </Link>
        </div>
      )}

      {tab === "swipe" && ready && !error && !browsedPastFree && queue.length > 0 && (
        <SwipeDeck
          jobs={queue}
          wantedIds={wantedIds}
          scoreFor={(job) => cardScore(job, profile, likedTags, skippedTags)}
          onWant={openWant}
          onSkip={(job) => skipJob(job.id, job)}
          onLike={(job) => rightSwipeJob(job.id, likeDocs(profile, job), job)}
          emptyTitle="that’s the end of the pile"
          emptyBody="nothing else here for now."
        />
      )}
    </AppShell>
  );
}
