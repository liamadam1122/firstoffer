import { FIRST_JOB_FALLBACKS } from "@/data/first-jobs";
import { statedEffort } from "@/lib/effort";
import {
  classifyTitle,
  companyAccent,
  type Job,
} from "@/lib/job";
import { haversineKm, reverseGeocode } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { extractListItems, extractStatedPay, stripHtml } from "@/lib/pay";
import { isHelpPosting } from "@/lib/score";
import {
  jobMatchesPlace,
  knownCity,
  minutesForKm,
  placeChip,
  placeKey,
  type PlaceKey,
} from "@/lib/places";

const GREENHOUSE_BOARDS = [
  "figma",
  "coinbase",
  "robinhood",
  "stripe",
  "duolingo",
  "databricks",
  "blankstreet",
] as const;

const BLOCK =
  /\b(senior|staff|principal|director|head of|manager|phd|doctoral|teamleider|team lead|\blead\b|counsel|attorney|lawyer)\b/i;
const FIRST =
  /\b(intern(?:ship)?s?|new[\s-]?grad|junior|trainee|apprentice|barista|winkelmedewerker|fietskoerier|bezorger|bijbaan|\bbbl\b|stagiair|werkstudent|working student)\b/i;
const VOLUNTEER = /volunteer|vrijwillig/i;

export type JobsPayload = {
  jobs: Job[];
  sources: string[];
  live: boolean;
  note: string;
  place: string;
};

type GhJob = {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string };
  company_name?: string;
};

type GhDetail = {
  content?: string;
  company_name?: string;
  absolute_url?: string;
};

type LeverJob = {
  id: string;
  text: string;
  hostedUrl: string;
  description?: string;
  descriptionPlain?: string;
  categories?: { location?: string };
};

type AshbyJob = {
  id: string;
  title: string;
  location?: string;
  jobUrl?: string;
  applyUrl?: string;
  descriptionPlain?: string;
  descriptionHtml?: string;
  isListed?: boolean;
};

export function isFirstJobTitle(title: string): boolean {
  if (VOLUNTEER.test(title)) return false;
  if (BLOCK.test(title)) return false;
  return FIRST.test(title);
}

function tagsFromTitle(title: string): string[] {
  const t = title.toLowerCase();
  const tags = new Set<string>();
  if (/barista|food|kitchen|cafe|coffee/.test(t)) tags.add("food");
  if (/fiets|courier|bezorg|delivery|bike/.test(t)) tags.add("bikes");
  if (/winkel|retail|shop|store|sales|bbl/.test(t)) tags.add("shops");
  if (/design/.test(t)) tags.add("design");
  if (/engineer|software|developer|ios|frontend|qa\b/.test(t)) tags.add("code");
  if (/financ|analyst|accounting|capital|treasury|audit|data|product/.test(t)) {
    tags.add("numbers");
  }
  if (/people|support|partner|comms|communication/.test(t)) tags.add("people");
  if (/intern/.test(t)) tags.add("intern");
  return [...tags];
}

function titleRank(title: string): number {
  let score = 0;
  if (/barista|winkel|fiets|bijbaan|\bbbl\b|bezorg/i.test(title)) score += 3;
  if (/intern/i.test(title)) score += 1;
  return score;
}

async function fetchJson<T>(
  url: string,
  opts?: { cache?: boolean },
): Promise<T | null> {
  try {
    const init: RequestInit & { next?: { revalidate?: number } } = {
      headers: { "User-Agent": "FirstOffer/0.1 (first job inventory)" },
    };
    if (opts?.cache === false) init.cache = "no-store";
    else init.next = { revalidate: 60 * 60 * 6 };
    const res = await fetchRetry(url, init, 10000);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function asJob(input: {
  id: string;
  company: string;
  title: string;
  location: string;
  url: string;
  sourceName: string;
  html: string;
  lat?: number;
  lng?: number;
}): Job | null {
  if (!isFirstJobTitle(input.title)) return null;
  if (VOLUNTEER.test(input.title) || VOLUNTEER.test(input.location)) return null;
  const plain = stripHtml(input.html);
  const pay = extractStatedPay(input.html) || extractStatedPay(plain);
  const help = isHelpPosting(input.title, plain);
  const { effort, statedHoursMax } = statedEffort(input.title, plain);
  const company = input.company.trim();
  return {
    id: input.id,
    company,
    title: input.title.trim(),
    location: input.location.trim() || "See posting",
    remote: /remote/i.test(input.location),
    payBand: pay,
    type: classifyTitle(input.title),
    kind: help ? "help-wanted" : "role",
    tags: tagsFromTitle(input.title),
    effort,
    statedHoursMax,
    matchWhy: effort || "first job",
    deadline: "see posting",
    snippet: plain.slice(0, 280) || `${input.title} at ${company}.`,
    requirements: extractListItems(input.html).slice(0, 4).length
      ? extractListItems(input.html).slice(0, 4)
      : ["See the posting"],
    applyUrl: input.url,
    sourceUrl: input.url,
    sourceName: input.sourceName,
    accent: companyAccent(company),
    lat: input.lat,
    lng: input.lng,
    verifiedAt: new Date().toISOString().slice(0, 10),
  };
}

async function loadGreenhouse(key: PlaceKey, label: string): Promise<Job[]> {
  const lists = await Promise.all(
    GREENHOUSE_BOARDS.map(async (board) => {
      const data = await fetchJson<{ jobs?: GhJob[] }>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`,
      );
      return (data?.jobs || [])
        .filter(
          (job) =>
            isFirstJobTitle(job.title) &&
            jobMatchesPlace(job.location?.name || "", key, label),
        )
        .map((job) => ({ board, job }));
    }),
  );
  const hits = lists
    .flat()
    .sort((a, b) => titleRank(b.job.title) - titleRank(a.job.title))
    .slice(0, 12);

  const detailed = await Promise.all(
    hits.map(async ({ board, job }) => {
      const detail = await fetchJson<GhDetail>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${job.id}`,
      );
      const company =
        detail?.company_name || job.company_name || board;
      return asJob({
        id: `gh-${board}-${job.id}`,
        company: company.charAt(0).toUpperCase() + company.slice(1),
        title: job.title,
        location: job.location?.name || "See posting",
        url: detail?.absolute_url || job.absolute_url,
        sourceName: company.charAt(0).toUpperCase() + company.slice(1),
        html: detail?.content || "",
      });
    }),
  );
  return detailed.filter((job): job is Job => Boolean(job));
}

async function loadPalantir(key: PlaceKey, label: string): Promise<Job[]> {
  if (key === "amsterdam") return [];
  const jobs = await fetchJson<LeverJob[]>(
    "https://api.lever.co/v0/postings/palantir?mode=json",
    { cache: false },
  );
  if (!jobs) return [];
  return jobs
    .filter(
      (job) =>
        isFirstJobTitle(job.text) &&
        jobMatchesPlace(job.categories?.location || "", key, label),
    )
    .slice(0, 4)
    .map((job) =>
      asJob({
        id: `lever-palantir-${job.id}`,
        company: "Palantir",
        title: job.text,
        location: job.categories?.location || "See posting",
        url: job.hostedUrl,
        sourceName: "Palantir",
        html: job.descriptionPlain || job.description || "",
      }),
    )
    .filter((job): job is Job => Boolean(job));
}

async function loadNotion(key: PlaceKey, label: string): Promise<Job[]> {
  if (key === "amsterdam") return [];
  const data = await fetchJson<{ jobs?: AshbyJob[] }>(
    "https://api.ashbyhq.com/posting-api/job-board/notion?includeCompensation=true",
  );
  return (data?.jobs || [])
    .filter((job) => job.isListed !== false && isFirstJobTitle(job.title || ""))
    .filter((job) => jobMatchesPlace(job.location || "", key, label))
    .slice(0, 4)
    .map((job) =>
      asJob({
        id: `ashby-notion-${job.id}`,
        company: "Notion",
        title: job.title,
        location: job.location || "See posting",
        url: job.jobUrl || job.applyUrl || "https://jobs.ashbyhq.com/notion",
        sourceName: "Notion",
        html: job.descriptionHtml || job.descriptionPlain || "",
      }),
    )
    .filter((job): job is Job => Boolean(job));
}

type SrList = {
  totalFound?: number;
  content?: {
    id: string;
    name?: string;
    location?: { city?: string };
  }[];
};

type SrSection = { title?: string; text?: string };

type SrDetail = {
  id?: string;
  name?: string;
  postingUrl?: string;
  location?: {
    city?: string;
    address?: string;
    latitude?: string;
    longitude?: string;
  };
  jobAd?: { sections?: SrSection[] | Record<string, SrSection> };
};

function srBody(detail: SrDetail): string {
  const sections = detail.jobAd?.sections;
  if (!sections) return "";
  const list = Array.isArray(sections) ? sections : Object.values(sections);
  return list
    .map((section) => `${section?.title || ""}\n${section?.text || ""}`)
    .join("\n");
}

async function loadCoolblue(key: PlaceKey): Promise<Job[]> {
  if (key === "new-york") return [];
  const rows: { id: string; name: string; city: string }[] = [];
  for (let offset = 0; offset < 400; offset += 100) {
    const page = await fetchJson<SrList>(
      `https://api.smartrecruiters.com/v1/companies/Coolblue/postings?limit=100&offset=${offset}`,
    );
    const content = page?.content || [];
    if (!content.length) break;
    for (const row of content) {
      const city = row.location?.city || "";
      const name = row.name || "";
      if (!/amsterdam/i.test(city) && !/amsterdam/i.test(name)) continue;
      if (!isFirstJobTitle(name)) continue;
      rows.push({ id: row.id, name, city });
    }
    if (offset + 100 >= (page?.totalFound || 0)) break;
  }

  const detailed = await Promise.all(
    rows.slice(0, 8).map(async (row) => {
      const detail = await fetchJson<SrDetail>(
        `https://api.smartrecruiters.com/v1/companies/Coolblue/postings/${row.id}`,
      );
      const loc = detail?.location;
      const lat = loc?.latitude ? Number(loc.latitude) : undefined;
      const lng = loc?.longitude ? Number(loc.longitude) : undefined;
      const location = [loc?.address?.trim(), loc?.city || row.city]
        .filter(Boolean)
        .join(", ");
      return asJob({
        id: `sr-coolblue-${row.id}`,
        company: "Coolblue",
        title: detail?.name || row.name,
        location: location || row.city,
        url:
          detail?.postingUrl ||
          `https://jobs.smartrecruiters.com/Coolblue/${row.id}`,
        sourceName: "Coolblue",
        html: detail ? srBody(detail) : "",
        lat: Number.isFinite(lat) ? lat : undefined,
        lng: Number.isFinite(lng) ? lng : undefined,
      });
    }),
  );
  return detailed.filter((job): job is Job => Boolean(job));
}

function annotate(
  job: Job,
  origin: { lat: number; lng: number } | null,
  key: PlaceKey,
  maxMinutes: number | null,
): Job | null {
  let distanceKm: number | undefined;
  let travelLabel = placeChip(job.location, key);
  if (
    origin &&
    typeof job.lat === "number" &&
    typeof job.lng === "number"
  ) {
    distanceKm =
      Math.round(haversineKm(origin.lat, origin.lng, job.lat, job.lng) * 10) /
      10;
    const minutes = minutesForKm(distanceKm);
    if (maxMinutes != null && minutes > maxMinutes) return null;
    travelLabel = `~${minutes} min`;
  }
  return { ...job, distanceKm, travelLabel };
}

const ONLINE_ONLY =
  /\b(fully remote|100% remote|remote[- ]only|online[- ]only|work from home|telecommut)/i;

function inPerson(job: Job): boolean {
  if (job.remote) return false;
  if (/\bremote\b/i.test(job.title) || /\bremote\b/i.test(job.location)) return false;
  return !ONLINE_ONLY.test(
    `${job.title}\n${job.location}\n${job.snippet.slice(0, 500)}`,
  );
}

function dedupe(jobs: Job[]): Job[] {
  const seen = new Set<string>();
  const out: Job[] = [];
  for (const job of jobs) {
    const key = `${job.company}|${job.title}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(job);
  }
  return out;
}

export async function loadFirstJobs(opts: {
  city?: string;
  lat?: number;
  lng?: number;
  maxMinutes?: number;
}): Promise<JobsPayload> {
  const maxMinutes =
    typeof opts.maxMinutes === "number" && Number.isFinite(opts.maxMinutes)
      ? Math.min(180, Math.max(1, Math.round(opts.maxMinutes)))
      : null;

  let label = (opts.city || "").trim();
  let lat = Number.isFinite(opts.lat) ? opts.lat : undefined;
  let lng = Number.isFinite(opts.lng) ? opts.lng : undefined;
  const named = label ? knownCity(label) : null;
  if (named) {
    label = named.label;
    if (lat == null || lng == null) {
      lat = named.lat;
      lng = named.lng;
    }
  }
  if ((lat == null || lng == null) && label) {
    // City string that isn't New York or Amsterdam still needs a pin for distance.
  }
  if (lat != null && lng != null && !label) {
    const geo = await reverseGeocode(lat, lng);
    label = geo.city || geo.label;
    const again = knownCity(label);
    if (again) label = again.label;
  }

  const key = placeKey(label || "");
  const origin =
    lat != null && lng != null ? { lat, lng } : null;

  const sources: string[] = [];
  let live: Job[] = [];
  if (label || origin) {
    const [gh, lever, notion, coolblue] = await Promise.all([
      loadGreenhouse(key, label),
      loadPalantir(key, label),
      loadNotion(key, label),
      loadCoolblue(key),
    ]);
    if (gh.length) sources.push("Greenhouse");
    if (lever.length) sources.push("Lever");
    if (notion.length) sources.push("Ashby");
    if (coolblue.length) sources.push("SmartRecruiters");
    live = [...gh, ...coolblue, ...notion, ...lever];
  }

  const saved = FIRST_JOB_FALLBACKS.filter((job) =>
    jobMatchesPlace(job.location, key, label),
  );
  const savedById = new Map(saved.map((job) => [job.id, job]));
  const filled = live.map((job) => {
    const prior = savedById.get(job.id);
    if (!prior) return job;
    return {
      ...job,
      payBand: job.payBand || prior.payBand,
      effort: job.effort || prior.effort,
      statedHoursMax: job.statedHoursMax ?? prior.statedHoursMax,
      lat: job.lat ?? prior.lat,
      lng: job.lng ?? prior.lng,
    };
  });
  const liveIds = new Set(filled.map((job) => job.id));
  const merged = dedupe([
    ...filled,
    ...saved.filter((job) => !liveIds.has(job.id)),
  ]).filter((job) => jobMatchesPlace(job.location, key, label));

  const jobs = merged
    .filter(inPerson)
    .map((job) => annotate(job, origin, key, maxMinutes))
    .filter((job): job is Job => Boolean(job))
    .slice(0, 24);

  const place = label || "that city";
  if (!jobs.length) {
    return {
      jobs: [],
      sources,
      live: false,
      place,
      note: `Nothing in range for ${place}.`,
    };
  }

  return {
    jobs,
    sources,
    live: live.length > 0,
    place,
    note: live.length
      ? "From their career pages."
      : "Saved postings from their career pages.",
  };
}
