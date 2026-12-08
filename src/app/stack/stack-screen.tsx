"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
  rememberJobs,
  rightSwipeJob,
  saveWantedEmail,
  skipJob,
  useAppState,
  useHasHydrated,
} from "@/lib/store";
import { tidyEmail } from "@/lib/email";
import {
  profileReady,
  type Profile,
  type TailoredDocs,
  type WantedEmail,
} from "@/lib/types";

function emailBoxHeight(body: string): string {
  const rows = body.split("\n").reduce(
    (count, line) => count + Math.max(1, Math.ceil(line.length / 46)),
    0,
  );
  return `${Math.max(16, rows * 1.75 + 2)}rem`;
}

function paragraph(text: string): string {
  const value = text.trim().replace(/\s+/g, " ");
  if (!value) return "";
  const first = value.charAt(0);
  const lead = first >= "a" && first <= "z" ? first.toUpperCase() + value.slice(1) : value;
  return /[.!?]$/.test(lead) ? lead : `${lead}.`;
}

function emptyFields(profile: Profile): string[] {
  const missing: string[] = [];
  if (!profile.name.trim()) missing.push("name");
  if (!profile.photo) missing.push("photo");
  if (!profile.hobbies?.trim()) missing.push("hobbies");
  if (!profile.resumeText.trim()) missing.push("what you’ve done");
  if (!profile.maxMinutes) missing.push("how far");
  if (!profile.locationPref.trim() && !profile.geo) missing.push("city");
  return missing;
}

function writeEmail(profile: Profile, job: Job): WantedEmail {
  const name = profile.name.trim();
  const hobbies = paragraph(profile.hobbies || "");
  const done = paragraph(profile.resumeText || "");
  const blocks: string[] = ["Hi,", ""];
  blocks.push(
    name
      ? `I’m ${name}. I’m applying for the ${job.title} job at ${job.company}.`
      : `I’m applying for the ${job.title} job at ${job.company}.`,
    "",
  );
  if (hobbies) blocks.push(`Hobbies: ${hobbies}`, "");
  if (done) blocks.push(`What I’ve done: ${done}`, "");
  const travel = profile.maxMinutes
    ? `I can travel about ${profile.maxMinutes} minutes.`
    : "";
  const where = profile.locationPref.trim() ? `I’m in ${profile.locationPref.trim()}.` : "";
  const place = [travel, where].filter(Boolean).join(" ");
  if (place) blocks.push(place, "");
  if (job.sourceUrl) blocks.push(job.sourceUrl, "");
  if (name) blocks.push(name);
  const address = job.snippet.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return {
    jobId: job.id,
    to: tidyEmail(address?.[0] ?? ""),
    subject: `${job.title} at ${job.company}`,
    body: blocks.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
  };
}

function EmailForm({
  draft,
  profile,
  onChange,
}: {
  draft: WantedEmail | null;
  profile: Profile | null;
  onChange: (next: WantedEmail) => void;
}) {
  if (!draft) {
    return (
      <div className="empty-state">
        <p className="page-title">email</p>
        <p className="page-lede mt-3">Use Want this one? on a card.</p>
      </div>
    );
  }

  const missing = profile ? emptyFields(profile) : [];

  return (
    <form
      className="mx-auto flex w-full max-w-md flex-col gap-4"
      onSubmit={(event) => event.preventDefault()}
    >
      {missing.length > 0 && (
        <p className="notice">Still empty: {missing.join(", ")}.</p>
      )}
      {profile?.photo ? (
        <div className="photo-slot">
          <img
            src={profile.photo}
            alt={profile.name.trim() ? `${profile.name.trim()} photo` : "photo"}
          />
        </div>
      ) : null}
      <div>
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-to">
          to
        </label>
        <input
          id="email-to"
          className="field mt-2"
          value={draft.to}
          autoComplete="email"
          onChange={(event) => onChange({ ...draft, to: event.target.value })}
        />
      </div>
      <div>
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-subject">
          subject
        </label>
        <input
          id="email-subject"
          className="field mt-2"
          value={draft.subject}
          onChange={(event) => onChange({ ...draft, subject: event.target.value })}
        />
      </div>
      <div>
        <label className="text-sm font-semibold text-[var(--ink)]" htmlFor="email-body">
          email
        </label>
        <textarea
          id="email-body"
          className="field mt-2 min-h-64"
          style={{ height: emailBoxHeight(draft.body) }}
          value={draft.body}
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
        />
      </div>
    </form>
  );
}

function likeDocs(): TailoredDocs {
  return {
    resume: "",
    coverLetter: "",
    checklist: ["Open the posting.", "Apply on their site."],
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
  const [note, setNote] = useState("pulling jobs…");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<"swipe" | "email">("swipe");
  const [emailJobId, setEmailJobId] = useState<string | null>(null);

  const profile = state.profile;
  const profileKey = profile
    ? [
        profile.locationPref,
        profile.maxMinutes ?? "",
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
    if (profile.maxMinutes) params.set("maxMinutes", String(profile.maxMinutes));
    setReady(false);
    setError(null);
    setNote("pulling jobs…");
    (async () => {
      try {
        const res = await fetchRetry(`/api/jobs?${params}`, { signal: ac.signal }, 10000);
        const data = (await res.json()) as {
          jobs?: Job[];
          note?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setJobs([]);
          setError(data.error || "couldn’t load jobs.");
          return;
        }
        setJobs(data.jobs || []);
        rememberJobs(data.jobs || []);
        setNote(data.note || "");
      } catch {
        if (cancelled) return;
        setJobs([]);
        setError("couldn’t load jobs.");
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
    return [...jobs]
      .filter((job) => !seen.has(job.id))
      .sort((a, b) => {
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
  const openDraft =
    state.wanted.find((item) => item.jobId === emailJobId) ??
    state.wanted[0] ??
    null;

  function openWant(job: Job) {
    const existing = state.wanted.find((item) => item.jobId === job.id);
    if (!existing && profile) saveWantedEmail(writeEmail(profile, job), job);
    else if (existing) saveWantedEmail(existing, job);
    setEmailJobId(job.id);
    setTab("email");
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
          <p className="eyebrow">first jobs</p>
          <h1 className="page-title break-anywhere mt-1">
            {profile?.locationPref || "swipe"}
          </h1>
        </div>
        {!entitlements.active && (
          <Link href="/billing" className="btn-text text-sm">
            weekly $4 · monthly $12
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
          onChange={(next) => saveWantedEmail(next)}
        />
      )}

      {tab === "swipe" && !ready && (
        <p className="text-[var(--muted)]">{note || "pulling jobs…"}</p>
      )}

      {tab === "swipe" && ready && error && (
        <div className="empty-state">
          <p className="page-title">couldn’t load jobs</p>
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
          hook="you already know which ones feel like a first job."
          title="want the rest?"
          body="weekly is $4. monthly is $12. Stripe runs the checkout."
        />
      )}

      {tab === "swipe" && ready && !error && !browsedPastFree && queue.length === 0 && (
        <div className="empty-state">
          <p className="page-title">nothing in range</p>
          <p className="page-lede mt-3">
            {note || `nothing close enough in ${profile?.locationPref}.`}
          </p>
          <Link href="/onboarding" className="btn-primary mt-6 w-fit">
            change city or distance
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
          onLike={(job) => rightSwipeJob(job.id, likeDocs(), job)}
          emptyTitle="caught up"
          emptyBody="that’s the pile for now."
        />
      )}
    </AppShell>
  );
}
