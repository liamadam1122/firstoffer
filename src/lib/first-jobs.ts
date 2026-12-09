import { FIRST_JOB_FALLBACKS } from "@/data/first-jobs";
import { formatDistance, toKm, type DistanceUnit } from "@/lib/distance";
import { statedEffort } from "@/lib/effort";
import { loadHelpPosts } from "@/lib/help-posts";
import {
  classifyTitle,
  companyAccent,
  isFirstJobTitle,
  isUnpaidText,
  type Job,
} from "@/lib/job";
import { closestPin, geocodePlace, reverseGeocode, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { extractListItems, extractStatedPay, stripHtml } from "@/lib/pay";
import { knownCity } from "@/lib/places";
import { isHelpPosting } from "@/lib/score";

const GREENHOUSE_BOARDS = [
  "figma",
  "coinbase",
  "robinhood",
  "stripe",
  "duolingo",
  "databricks",
  "blankstreet",
] as const;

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
  if (/barista|cashier|server|waiter|waitress|host|grocery|supermarket|retail|winkel|bijbaan|\bbbl\b/i.test(title)) {
    score += 3;
  }
  if (/cafe|café|coffee|bakery|kitchen|crew member|team member|fiets|bezorg/i.test(title)) {
    score += 2;
  }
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
  place?: string;
}): Job | null {
  if (!isFirstJobTitle(input.title)) return null;
  const plain = stripHtml(input.html);
  if (isUnpaidText(`${input.title}\n${input.location}\n${plain.slice(0, 400)}`)) return null;
  const where = input.place || input.location;
  const pay = extractStatedPay(input.html, where) || extractStatedPay(plain, where);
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
    matchWhy: effort || "",
    deadline: "see posting",
    snippet: plain.slice(0, 280) || `${input.title} at ${company}.`,
    requirements: extractListItems(input.html).slice(0, 4).length
      ? extractListItems(input.html).slice(0, 4)
      : ["The posting has the details."],
    applyUrl: input.url,
    sourceUrl: input.url,
    sourceName: input.sourceName,
    accent: companyAccent(company),
    lat: input.lat,
    lng: input.lng,
    verifiedAt: new Date().toISOString().slice(0, 10),
  };
}

function defined<T>(value: T | null): value is T {
  return value != null;
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      out[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  if (workers > 0) {
    await Promise.all(Array.from({ length: workers }, () => worker()));
  }
  return out;
}

async function keptPin(
  location: string,
  origin: Pin,
  maxKm: number,
  posted?: { lat?: number; lng?: number },
): Promise<{ lat: number; lng: number; distanceKm: number; place: string } | null> {
  const spot = await closestPin(location, origin, posted);
  if (!spot || spot.distanceKm > maxKm) return null;
  return {
    lat: spot.lat,
    lng: spot.lng,
    distanceKm: Math.round(spot.distanceKm * 10) / 10,
    place: spot.place,
  };
}

async function loadGreenhouse(origin: Pin, maxKm: number): Promise<Job[]> {
  const lists = await Promise.all(
    GREENHOUSE_BOARDS.map(async (board) => {
      const data = await fetchJson<{ jobs?: GhJob[] }>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`,
      );
      return (data?.jobs || [])
        .filter((job) => isFirstJobTitle(job.title))
        .map((job) => ({ board, job }));
    }),
  );
  const placed = (
    await mapPool(lists.flat(), 8, async ({ board, job }) => {
      const spot = await keptPin(job.location?.name || "", origin, maxKm);
      return spot ? { board, job, spot } : null;
    })
  ).filter((row): row is NonNullable<typeof row> => Boolean(row));
  placed.sort((a, b) => a.spot.distanceKm - b.spot.distanceKm || titleRank(b.job.title) - titleRank(a.job.title));

  const detailed = await Promise.all(
    placed.slice(0, 30).map(async ({ board, job, spot }) => {
      const detail = await fetchJson<GhDetail>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${job.id}`,
      );
      const company = detail?.company_name || job.company_name || board;
      const built = asJob({
        id: `gh-${board}-${job.id}`,
        company: company.charAt(0).toUpperCase() + company.slice(1),
        title: job.title,
        location: spot.place || job.location?.name || "",
        place: spot.place,
        url: detail?.absolute_url || job.absolute_url,
        sourceName: company.charAt(0).toUpperCase() + company.slice(1),
        html: detail?.content || "",
      });
      return built ? { ...built, distanceKm: spot.distanceKm } : null;
    }),
  );
  return detailed.filter(defined);
}

async function loadPalantir(origin: Pin, maxKm: number): Promise<Job[]> {
  const jobs = await fetchJson<LeverJob[]>(
    "https://api.lever.co/v0/postings/palantir?mode=json",
    { cache: false },
  );
  if (!jobs) return [];
  const placed = (
    await mapPool(
      jobs.filter((job) => isFirstJobTitle(job.text)),
      8,
      async (job) => {
        const spot = await keptPin(job.categories?.location || "", origin, maxKm);
        return spot ? { job, spot } : null;
      },
    )
  ).filter((row): row is NonNullable<typeof row> => Boolean(row));
  return placed
    .sort((a, b) => a.spot.distanceKm - b.spot.distanceKm)
    .slice(0, 4)
    .map(({ job, spot }) => {
      const built = asJob({
        id: `lever-palantir-${job.id}`,
        company: "Palantir",
        title: job.text,
        location: spot.place || job.categories?.location || "",
        place: spot.place,
        url: job.hostedUrl,
        sourceName: "Palantir",
        html: job.descriptionPlain || job.description || "",
      });
      return built ? { ...built, distanceKm: spot.distanceKm } : null;
    })
    .filter(defined);
}

async function loadNotion(origin: Pin, maxKm: number): Promise<Job[]> {
  const data = await fetchJson<{ jobs?: AshbyJob[] }>(
    "https://api.ashbyhq.com/posting-api/job-board/notion?includeCompensation=true",
  );
  const listed = (data?.jobs || []).filter(
    (job) => job.isListed !== false && isFirstJobTitle(job.title || ""),
  );
  const placed = (
    await mapPool(listed, 8, async (job) => {
      const spot = await keptPin(job.location || "", origin, maxKm);
      return spot ? { job, spot } : null;
    })
  ).filter((row): row is NonNullable<typeof row> => Boolean(row));
  return placed
    .sort((a, b) => a.spot.distanceKm - b.spot.distanceKm)
    .slice(0, 4)
    .map(({ job, spot }) => {
      const built = asJob({
        id: `ashby-notion-${job.id}`,
        company: "Notion",
        title: job.title,
        location: spot.place || job.location || "",
        place: spot.place,
        url: job.jobUrl || job.applyUrl || "https://jobs.ashbyhq.com/notion",
        sourceName: "Notion",
        html: job.descriptionHtml || job.descriptionPlain || "",
      });
      return built ? { ...built, distanceKm: spot.distanceKm } : null;
    })
    .filter(defined);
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

async function loadCoolblue(origin: Pin, maxKm: number): Promise<Job[]> {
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
      if (!city || !isFirstJobTitle(name)) continue;
      rows.push({ id: row.id, name, city });
    }
    if (offset + 100 >= (page?.totalFound || 0)) break;
  }

  const near = (
    await mapPool(rows, 6, async (row) => {
      const spot = await closestPin(row.city, origin);
      if (!spot || spot.distanceKm > maxKm + 25) return null;
      return { row, spot };
    })
  ).filter((row): row is NonNullable<typeof row> => Boolean(row));
  near.sort((a, b) => a.spot.distanceKm - b.spot.distanceKm);

  const detailed = await Promise.all(
    near.slice(0, 8).map(async ({ row, spot }) => {
      const detail = await fetchJson<SrDetail>(
        `https://api.smartrecruiters.com/v1/companies/Coolblue/postings/${row.id}`,
      );
      const loc = detail?.location;
      const lat = loc?.latitude ? Number(loc.latitude) : undefined;
      const lng = loc?.longitude ? Number(loc.longitude) : undefined;
      const hasPin = Number.isFinite(lat) && Number.isFinite(lng);
      const distanceKm = hasPin
        ? Math.round(
            (await keptPin(row.city, origin, maxKm, { lat, lng }))?.distanceKm ??
              Number.POSITIVE_INFINITY,
          )
        : spot.distanceKm;
      if (!Number.isFinite(distanceKm) || distanceKm > maxKm) return null;
      const location = [loc?.address?.trim(), loc?.city || row.city].filter(Boolean).join(", ");
      const built = asJob({
        id: `sr-coolblue-${row.id}`,
        company: "Coolblue",
        title: detail?.name || row.name,
        location: location || row.city,
        place: row.city,
        url: detail?.postingUrl || `https://jobs.smartrecruiters.com/Coolblue/${row.id}`,
        sourceName: "Coolblue",
        html: detail ? srBody(detail) : "",
        lat: hasPin ? lat : undefined,
        lng: hasPin ? lng : undefined,
      });
      return built ? { ...built, distanceKm } : null;
    }),
  );
  return detailed.filter(defined);
}

function labelDistance(job: Job, unit: DistanceUnit): Job | null {
  if (typeof job.distanceKm !== "number" || !Number.isFinite(job.distanceKm)) {
    return null;
  }
  // A city name pinned on the city center is not a measured trip — leave it out.
  const cityOnly = !/\d/.test(job.location);
  if (cityOnly && job.distanceKm < 2) return null;
  return { ...job, travelLabel: formatDistance(job.distanceKm, unit) };
}

const ONLINE_ONLY =
  /\b(fully remote|100% remote|remote[- ]only|online[- ]only|work from home|telecommut)/i;

function inPerson(job: Job): boolean {
  if (job.remote) return false;
  if (/\bremote\b/i.test(job.title) || /\bremote\b/i.test(job.location)) return false;
  if (/\bonline\b/i.test(job.title)) return false;
  return !ONLINE_ONLY.test(`${job.title}\n${job.location}\n${job.snippet.slice(0, 500)}`);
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

async function placeSaved(origin: Pin, maxKm: number): Promise<Job[]> {
  const placed = await mapPool(FIRST_JOB_FALLBACKS, 6, async (job) => {
    const spot = await keptPin(job.location, origin, maxKm, { lat: job.lat, lng: job.lng });
    if (!spot) return null;
    return { ...job, distanceKm: spot.distanceKm };
  });
  return placed.filter(defined);
}

export async function loadFirstJobs(opts: {
  city?: string;
  lat?: number;
  lng?: number;
  distance?: number;
  unit?: DistanceUnit;
}): Promise<JobsPayload> {
  const unit = opts.unit === "km" || opts.unit === "mi" ? opts.unit : undefined;
  const distance =
    typeof opts.distance === "number" && Number.isFinite(opts.distance)
      ? Math.min(100, Math.max(1, Math.round(opts.distance)))
      : null;
  const maxKm = unit && distance ? toKm(distance, unit) : null;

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
  let countryCode: string | undefined;
  if (lat != null && lng != null) {
    const geo = await reverseGeocode(lat, lng);
    countryCode = geo.countryCode;
    if (!label) {
      label = geo.city || geo.label;
      const again = knownCity(label);
      if (again) label = again.label;
    }
  } else if (label) {
    const pin = await geocodePlace(label);
    if (pin) {
      lat = pin.lat;
      lng = pin.lng;
      const geo = await reverseGeocode(lat, lng);
      countryCode = geo.countryCode;
    }
  }

  const place = (label.split(",")[0]?.trim() || label || "there");
  if (lat == null || lng == null || maxKm == null || !unit) {
    return {
      jobs: [],
      sources: [],
      live: false,
      place,
      note:
        lat == null || lng == null
          ? "Share where you are, or type a city."
          : "Set how far you’ll go, in miles or kilometers.",
    };
  }

  const origin = { lat, lng };
  const sources: string[] = [];
  const [gh, lever, notion, coolblue, help, saved] = await Promise.all([
    loadGreenhouse(origin, maxKm),
    loadPalantir(origin, maxKm),
    loadNotion(origin, maxKm),
    loadCoolblue(origin, maxKm),
    loadHelpPosts({ origin, maxKm, countryCode, place }),
    placeSaved(origin, maxKm),
  ]);
  if (gh.length) sources.push("Greenhouse");
  if (lever.length) sources.push("Lever");
  if (notion.length) sources.push("Ashby");
  if (coolblue.length) sources.push("SmartRecruiters");
  if (help.length) sources.push("Craigslist");

  const live = [...gh, ...coolblue, ...notion, ...lever, ...help];
  const savedById = new Map(saved.map((job) => [job.id, job]));
  const filled = live.map((job) => {
    const prior = savedById.get(job.id);
    if (!prior) return job;
    return {
      ...job,
      payBand: job.payBand,
      effort: job.effort || prior.effort,
      statedHoursMax: job.statedHoursMax ?? prior.statedHoursMax,
      lat: job.lat ?? prior.lat,
      lng: job.lng ?? prior.lng,
      distanceKm: job.distanceKm ?? prior.distanceKm,
    };
  });
  const liveIds = new Set(filled.map((job) => job.id));
  const jobs = dedupe([...filled, ...saved.filter((job) => !liveIds.has(job.id))])
    .filter(inPerson)
    .filter((job) => isFirstJobTitle(job.title))
    .filter(
      (job) =>
        typeof job.distanceKm === "number" &&
        Number.isFinite(job.distanceKm) &&
        job.distanceKm <= maxKm,
    )
    .map((job) => labelDistance(job, unit))
    .filter(defined)
    .sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    .slice(0, 40);

  if (!jobs.length) {
    return {
      jobs: [],
      sources,
      live: false,
      place,
      note: `Nothing within that distance of ${place}.`,
    };
  }

  return {
    jobs,
    sources,
    live: live.length > 0,
    place,
    note: live.length
      ? "These are from public postings."
      : "Saved from their career pages.",
  };
}
