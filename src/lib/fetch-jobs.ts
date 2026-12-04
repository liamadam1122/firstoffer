import { FALLBACK_JOBS } from "@/data/jobs";
import {
  classifyTitle,
  companyAccent,
  isEarlyCareerTitle,
  looksRemote,
  type Job,
} from "@/lib/job";
import { extractListItems, extractStatedPay, stripHtml } from "@/lib/pay";

const GREENHOUSE_BOARDS = [
  "stripe",
  "figma",
  "coinbase",
  "robinhood",
  "duolingo",
  "datadog",
  "airbnb",
] as const;

const LEVER_COMPANIES = ["palantir"] as const;

const EARLY_LIMIT = 24;
const DETAIL_BUDGET = 14;

type GhJob = {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string };
  company_name?: string;
  updated_at?: string;
};

type LeverJob = {
  id: string;
  text: string;
  hostedUrl: string;
  description?: string;
  descriptionPlain?: string;
  categories?: { location?: string; commitment?: string };
  lists?: { text?: string; content?: string }[];
};

async function fetchJson<T>(
  url: string,
  opts?: { revalidate?: number | false },
): Promise<T | null> {
  try {
    const init: RequestInit & { next?: { revalidate?: number } } = {
      headers: { "User-Agent": "FirstOffer/0.1 (honest job inventory)" },
    };
    if (opts?.revalidate === false) {
      init.cache = "no-store";
    } else {
      init.next = { revalidate: opts?.revalidate ?? 60 * 60 * 6 };
    }
    const res = await fetch(url, init);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function tagsFromTitle(title: string, extra: string[] = []): string[] {
  const t = title.toLowerCase();
  const tags = new Set<string>(extra);
  if (/design/.test(t)) tags.add("design");
  if (/product|pm\b|apm/.test(t)) tags.add("product");
  if (/data|analyst|analytics|scientist/.test(t)) tags.add("data");
  if (/market/.test(t)) tags.add("marketing");
  if (/engineer|software|swe|qa|developer/.test(t)) tags.add("engineering");
  if (/financ|business|ops|operator|strategist/.test(t)) tags.add("business");
  if (/ml|machine learning|ai\b/.test(t)) tags.add("ai");
  if (tags.size === 0) tags.add("ops");
  return [...tags];
}

function toGhJob(board: string, job: GhJob, detail?: { content?: string; company_name?: string }): Job {
  const content = detail?.content || "";
  const location = job.location?.name || "See posting";
  const pay = extractStatedPay(content);
  const text = stripHtml(content);
  const company = detail?.company_name || job.company_name || board;
  const reqs = extractListItems(content);
  return {
    id: `gh-${board}-${job.id}`,
    company: company.charAt(0).toUpperCase() + company.slice(1),
    title: job.title.trim(),
    location,
    remote: looksRemote(location),
    payBand: pay,
    type: classifyTitle(job.title),
    kind: "role",
    tags: tagsFromTitle(job.title),
    matchWhy: pay
      ? `from ${company}'s public board — pay shown only because the posting states it.`
      : `from ${company}'s public board — posting doesn't state pay, so we don't either.`,
    deadline: "see posting",
    snippet:
      text.slice(0, 280) ||
      `Open role on ${company}'s official careers board. Read the full posting before you apply.`,
    requirements: reqs.length ? reqs : ["See official posting for requirements"],
    applyUrl: job.absolute_url,
    sourceUrl: job.absolute_url,
    sourceName: `${company} Greenhouse`,
    accent: companyAccent(company),
    verifiedAt: new Date().toISOString().slice(0, 10),
  };
}

function toLeverJob(company: string, job: LeverJob): Job {
  const location = job.categories?.location || "See posting";
  const body = job.descriptionPlain || job.description || "";
  const pay = extractStatedPay(body);
  const text = stripHtml(body);
  const reqs: string[] = [];
  for (const list of job.lists || []) {
    const label = (list.text || "").toLowerCase();
    if (/qualif|require|what you|need/.test(label)) {
      reqs.push(...extractListItems(list.content || ""));
    }
  }
  return {
    id: `lever-${company}-${job.id}`,
    company: company.charAt(0).toUpperCase() + company.slice(1),
    title: job.text.trim(),
    location,
    remote: looksRemote(location),
    payBand: pay,
    type: classifyTitle(job.text),
    kind: "role",
    tags: tagsFromTitle(job.text),
    matchWhy: pay
      ? `from ${company}'s Lever board — pay copied from the posting.`
      : `from ${company}'s Lever board — no pay line stated publicly.`,
    deadline: "see posting",
    snippet:
      text.slice(0, 280) ||
      `Open role on ${company}'s Lever board. Apply on their site.`,
    requirements: reqs.length ? reqs.slice(0, 4) : ["See official posting for requirements"],
    applyUrl: job.hostedUrl,
    sourceUrl: job.hostedUrl,
    sourceName: `${company} Lever`,
    accent: companyAccent(company),
    verifiedAt: new Date().toISOString().slice(0, 10),
  };
}

async function loadGreenhouse(): Promise<Job[]> {
  const listHits: { board: string; job: GhJob }[] = [];

  await Promise.all(
    GREENHOUSE_BOARDS.map(async (board) => {
      const data = await fetchJson<{ jobs: GhJob[] }>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`,
      );
      for (const job of data?.jobs || []) {
        if (!isEarlyCareerTitle(job.title)) continue;
        // Drop "Internal Tools" style false positives already handled by isEarlyCareerTitle
        listHits.push({ board, job });
      }
    }),
  );

  // Prefer US-ish + diversity across boards
  listHits.sort((a, b) => {
    const score = (x: { board: string; job: GhJob }) => {
      const loc = x.job.location?.name || "";
      let s = 0;
      if (/united states|new york|san francisco|seattle|pittsburgh|toronto|remote/i.test(loc))
        s += 2;
      if (/intern/i.test(x.job.title)) s += 1;
      return s;
    };
    return score(b) - score(a);
  });

  const picked = listHits.slice(0, DETAIL_BUDGET);
  const detailed = await Promise.all(
    picked.map(async ({ board, job }) => {
      const detail = await fetchJson<{ content?: string; company_name?: string }>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${job.id}`,
      );
      return toGhJob(board, job, detail || undefined);
    }),
  );

  return detailed;
}

async function loadLever(): Promise<Job[]> {
  const out: Job[] = [];
  for (const company of LEVER_COMPANIES) {
    // Lever list payloads can exceed Next's 2MB data cache — skip caching.
    const jobs = await fetchJson<LeverJob[]>(
      `https://api.lever.co/v0/postings/${company}?mode=json`,
      { revalidate: false },
    );
    if (!jobs) continue;
    const early = jobs.filter((j) => isEarlyCareerTitle(j.text)).slice(0, 6);
    for (const job of early) {
      const detail = await fetchJson<LeverJob>(
        `https://api.lever.co/v0/postings/${company}/${job.id}`,
        { revalidate: false },
      );
      out.push(toLeverJob(company, detail || job));
    }
  }
  return out;
}

async function loadRemotive(): Promise<Job[]> {
  const data = await fetchJson<{
    jobs: {
      id: number;
      url: string;
      title: string;
      company_name: string;
      category: string;
      tags?: string[];
      job_type?: string;
      candidate_required_location?: string;
      salary?: string;
      description?: string;
    }[];
  }>("https://remotive.com/api/remote-jobs?limit=50");

  if (!data?.jobs) return [];

  return data.jobs
    .filter((j) => isEarlyCareerTitle(j.title) || /junior|entry|associate/i.test(j.title))
    .slice(0, 8)
    .map((j) => {
      const location = j.candidate_required_location || "Remote";
      const stated = (j.salary || "").trim();
      const pay = stated && !/^n\/?a$/i.test(stated) ? stated : undefined;
      const text = stripHtml(j.description);
      return {
        id: `remotive-${j.id}`,
        company: j.company_name,
        title: j.title,
        location,
        remote: true,
        payBand: pay,
        type: classifyTitle(j.title),
        kind: "role" as const,
        tags: tagsFromTitle(j.title, [j.category.toLowerCase().split(" ")[0] || "ops"]),
        matchWhy: pay
          ? "Remotive listing — salary shown only if Remotive includes it."
          : "Remotive listing — no salary field, so we leave pay blank.",
        deadline: "see posting",
        snippet:
          text.slice(0, 280) ||
          `Remote role via Remotive. Source: remotive.com (link back required by their API terms).`,
        requirements: extractListItems(j.description).slice(0, 4).length
          ? extractListItems(j.description)
          : ["See Remotive posting for requirements"],
        applyUrl: j.url,
        sourceUrl: j.url,
        sourceName: "Remotive",
        accent: companyAccent(j.company_name),
        verifiedAt: new Date().toISOString().slice(0, 10),
      } satisfies Job;
    });
}

export type JobsPayload = {
  jobs: Job[];
  sources: string[];
  live: boolean;
  note: string;
};

export async function loadHonestJobs(): Promise<JobsPayload> {
  const sources: string[] = [];
  let liveJobs: Job[] = [];

  try {
    const [gh, lever, remotive] = await Promise.all([
      loadGreenhouse(),
      loadLever(),
      loadRemotive(),
    ]);
    if (gh.length) sources.push("Greenhouse public boards");
    if (lever.length) sources.push("Lever public boards");
    if (remotive.length) sources.push("Remotive API");
    liveJobs = [...gh, ...lever, ...remotive];
  } catch {
    // fall through to verified fallbacks
  }

  const dedup = new Map<string, Job>();
  for (const job of liveJobs) {
    const key = `${job.company}|${job.title}|${job.location}`.toLowerCase();
    if (!dedup.has(key)) dedup.set(key, job);
  }

  const jobs = [...dedup.values()].slice(0, EARLY_LIMIT);

  if (jobs.length >= 4) {
    return {
      jobs,
      sources,
      live: true,
      note: "Live from public career boards. Pay only when the posting states it.",
    };
  }

  return {
    jobs: FALLBACK_JOBS,
    sources: ["Verified Greenhouse/Lever snapshots (fallback)"],
    live: false,
    note: "Live boards were thin or unreachable — showing verified fallback postings with source URLs. Still no invented pay.",
  };
}
