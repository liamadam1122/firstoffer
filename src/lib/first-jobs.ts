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
import { loadAdzuna } from "@/lib/adzuna";
import { loadCareerjet } from "@/lib/careerjet";
import { contactFromText } from "@/lib/contact";
import { loadLocalPlaces } from "@/lib/local-places";
import { closestPin, geocodePlace, reverseGeocode, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { extractListItems, extractStatedPay, stripHtml } from "@/lib/pay";
import { knownCity } from "@/lib/places";
import { isHelpPosting } from "@/lib/score";
import { adScore, companyKey, mergeDuplicates, varied } from "@/lib/rank";
import { loadArbeitsagentur } from "@/lib/sources/arbeitsagentur";
import { loadJobtech } from "@/lib/sources/jobtech";
import { loadJooble } from "@/lib/sources/jooble";
import { loadReed } from "@/lib/sources/reed";
import { loadMetaAds } from "@/lib/sources/meta-ads";

const GREENHOUSE_BOARDS = ["blankstreet", "sweetgreen", "lush", "everlane"] as const;

export type JobsPayload = {
  jobs: Job[];
  sources: string[];
  live: boolean;
  note: string;
  place: string;
  /**
   * Subscribers: real job ads a little past their distance (up to `beyondKm`
   * further), kept out of the deck and offered with "want to see it?".
   */
  beyond?: Job[];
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
}): Job | null {
  if (!isFirstJobTitle(input.title, input.company)) return null;
  const plain = stripHtml(input.html);
  if (isUnpaidText(`${input.title}\n${input.location}\n${plain.slice(0, 400)}`)) return null;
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
    matchWhy: effort || "It’s a first job.",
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
): Promise<{ lat: number; lng: number; distanceKm: number } | null> {
  const spot = await closestPin(location, origin, posted);
  if (!spot || spot.distanceKm > maxKm) return null;
  return {
    lat: spot.lat,
    lng: spot.lng,
    distanceKm: Math.round(spot.distanceKm * 10) / 10,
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
    placed.slice(0, 14).map(async ({ board, job, spot }) => {
      const detail = await fetchJson<GhDetail>(
        `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${job.id}`,
      );
      const company = detail?.company_name || job.company_name || board;
      const built = asJob({
        id: `gh-${board}-${job.id}`,
        company: company.charAt(0).toUpperCase() + company.slice(1),
        title: job.title,
        location: job.location?.name || "",
        url: detail?.absolute_url || job.absolute_url,
        sourceName: company.charAt(0).toUpperCase() + company.slice(1),
        html: detail?.content || "",
      });
      return built ? { ...built, distanceKm: spot.distanceKm } : null;
    }),
  );
  return detailed.filter(defined);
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
  // An ad that only names your own town was pinned on the town center: that's not
  // a measured trip, so the card says the town instead of a made-up distance.
  // (These used to be dropped, which hid most aggregator ads in big cities.)
  const cityOnly = !/\d/.test(job.location);
  if (cityOnly && job.distanceKm < 2) {
    const town = job.location.split(",")[0].trim();
    return { ...job, travelLabel: town.length <= 18 ? `in ${town}` : "in town" };
  }
  return { ...job, travelLabel: formatDistance(job.distanceKm, unit) };
}

const ONLINE_ONLY =
  /\b(fully remote|100% remote|remote[- ]only|online[- ]only|work from home|telecommut)/i;

/** Days since the ad was posted; ads without a date count as this week's (live boards drop old ones). */
function ageDays(job: Job): number {
  const t = job.postedAt ? Date.parse(job.postedAt) : NaN;
  return Number.isFinite(t) ? (Date.now() - t) / 86_400_000 : 0;
}

/** First jobs fill fast: drop ads older than 30 days. */
function fresh(job: Job): boolean {
  return ageDays(job) <= 30;
}

function inPerson(job: Job): boolean {
  if (job.remote) return false;
  if (/\bremote\b/i.test(job.title) || /\bremote\b/i.test(job.location)) return false;
  if (/\bonline\b/i.test(job.title)) return false;
  return !ONLINE_ONLY.test(`${job.title}\n${job.location}\n${job.snippet.slice(0, 500)}`);
}

async function placeSaved(origin: Pin, maxKm: number): Promise<Job[]> {
  const placed = await mapPool(FIRST_JOB_FALLBACKS, 6, async (job) => {
    const spot = await keptPin(job.location, origin, maxKm, { lat: job.lat, lng: job.lng });
    if (!spot || !isFirstJobTitle(job.title, job.company)) return null;
    return { ...job, distanceKm: spot.distanceKm };
  });
  return placed.filter(defined);
}

/**
 * One slow feed must never hold the whole deck: each gets a deadline and counts
 * as empty if it misses it. Timings go to the server log to find slow feeds.
 */
async function inTime<T>(name: string, work: Promise<T>, ms: number, empty: T): Promise<T> {
  const started = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`[jobs] ${name} missed its ${ms} ms deadline`);
      resolve(empty);
    }, ms);
  });
  try {
    return await Promise.race([work.catch(() => empty), late]);
  } finally {
    clearTimeout(timer);
    const took = Date.now() - started;
    if (took > 4000) console.info(`[jobs] ${name} took ${took} ms`);
  }
}

/** Top the deck up with nearby places until it holds at least this many cards. */
const PLACES_TARGET = 20;

export async function loadFirstJobs(opts: {
  city?: string;
  lat?: number;
  lng?: number;
  distance?: number;
  unit?: DistanceUnit;
  /** The visitor's IP and user agent; Careerjet requires them. */
  client?: { ip: string; userAgent: string };
  /** Subscribers: interest ids, so nearby places include the kinds they like. */
  prefer?: string[];
  /** Subscribers: every ad in range and every kind of place; the device ranks them. */
  everything?: boolean;
  /** Subscribers: also look this many km past their distance for job ads. */
  beyondKm?: number;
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

  const place = label || "there";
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
  const beyondKm =
    typeof opts.beyondKm === "number" && opts.beyondKm > 0 ? Math.min(opts.beyondKm, 20) : 0;
  // Ads are searched a little wider; places stay inside their distance.
  const searchKm = maxKm + beyondKm;
  const FEED_MS = 16000;
  const none: Job[] = [];
  const loadPlaces = () =>
    inTime(
      "places",
      loadLocalPlaces(
        origin,
        maxKm,
        unit,
        opts.prefer ?? [],
        Boolean(opts.everything),
        countryCode,
      ),
      22000,
      none,
    );
  // Everyone gets places now, so start the map lookup alongside the job feeds.
  const earlyPlaces = opts.everything ? loadPlaces() : null;
  const [gh, coolblue, help, saved, adzuna, careerjet, ba, jobtech, jooble, reed, meta] = await Promise.all([
    inTime("greenhouse", loadGreenhouse(origin, searchKm), FEED_MS, none),
    inTime("smartrecruiters", loadCoolblue(origin, searchKm), FEED_MS, none),
    inTime("craigslist", loadHelpPosts({ origin, maxKm: searchKm, countryCode, place }), FEED_MS, none),
    inTime("saved", placeSaved(origin, searchKm), FEED_MS, none),
    inTime(
      "adzuna",
      loadAdzuna({ origin, maxKm: searchKm, place, countryCode, pages: opts.everything ? 2 : 1 }),
      FEED_MS,
      none,
    ),
    inTime(
      "careerjet",
      loadCareerjet({
        origin,
        maxKm: searchKm,
        place,
        countryCode,
        client: opts.client,
        limit: opts.everything ? 150 : 60,
      }),
      FEED_MS,
      none,
    ),
    inTime("arbeitsagentur", loadArbeitsagentur({ origin, maxKm: searchKm, place, countryCode }), FEED_MS, none),
    inTime("jobtech", loadJobtech({ origin, maxKm: searchKm, countryCode }), FEED_MS, none),
    inTime("jooble", loadJooble({ origin, maxKm: searchKm, place, countryCode }), FEED_MS, none),
    inTime("reed", loadReed({ origin, maxKm: searchKm, place, countryCode }), FEED_MS, none),
    inTime("meta", loadMetaAds({ origin, maxKm: searchKm, countryCode }), FEED_MS, none),
  ]);
  if (gh.length) sources.push("Greenhouse");
  if (coolblue.length) sources.push("SmartRecruiters");
  if (help.length) sources.push("Craigslist");
  if (adzuna.length) sources.push("Adzuna");
  if (careerjet.length) sources.push("Careerjet");
  if (ba.length) sources.push("Arbeitsagentur");
  if (jobtech.length) sources.push("Platsbanken");
  if (jooble.length) sources.push("Jooble");
  if (reed.length) sources.push("Reed");
  if (meta.length) sources.push("Meta Ad Library");

  const live = [...gh, ...coolblue, ...help, ...ba, ...jobtech, ...reed, ...meta, ...adzuna, ...careerjet, ...jooble];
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
      distanceKm: job.distanceKm ?? prior.distanceKm,
    };
  });
  const liveIds = new Set(filled.map((job) => job.id));
  // The same job on two boards becomes one card (the richest copy).
  const found = mergeDuplicates([...filled, ...saved.filter((job) => !liveIds.has(job.id))])
    .filter(inPerson)
    .filter(fresh)
    .filter((job) => isFirstJobTitle(job.title, job.company))
    .filter(
      (job) =>
        typeof job.distanceKm === "number" &&
        Number.isFinite(job.distanceKm) &&
        job.distanceKm <= searchKm,
    )
    .map((job) => labelDistance(job, unit))
    .filter(defined)
    .map((job) => {
      if (job.contact) return job;
      // An email or phone written in the ad itself means they can be messaged directly.
      const contact = contactFromText(
        [job.snippet, ...(job.requirements || [])].join("\n"),
        countryCode,
      );
      return contact ? { ...job, contact } : job;
    });
  const posted = found.filter((job) => (job.distanceKm ?? 0) <= maxKm);
  const beyond = beyondKm
    ? found
        .filter((job) => (job.distanceKm ?? 0) > maxKm)
        .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
        .slice(0, 12)
    : [];

  // Never an empty deck: when postings are thin, add the cafés, bars, restaurants
  // and shops around them from OpenStreetMap, labeled as places that may hire.
  const local =
    opts.everything || posted.length < PLACES_TARGET
      ? await (earlyPlaces ?? loadPlaces())
      : [];
  if (local.length) sources.push("OpenStreetMap");

  const postedIds = new Set(posted.map((job) => job.id));
  const byDistance = (a: Job, b: Job) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
  // Places they'd like come first in `local`, so this trim keeps them.
  const localExtra = local
    .filter((job) => !postedIds.has(job.id))
    .slice(0, opts.everything ? undefined : Math.max(0, PLACES_TARGET - posted.length) + 10);
  // Real postings first, best first: near, fresh and complete, with no run of
  // one employer. Then the places from the map.
  const postedOrder = varied(
    posted.map((job) => ({
      item: job,
      score: adScore(job, maxKm),
      group: companyKey(job.company),
    })),
  );
  const jobs = [...postedOrder, ...localExtra.sort(byDistance)].slice(
    0,
    opts.everything ? 400 : 40,
  );

  if (!jobs.length) {
    return {
      jobs: [],
      sources,
      live: false,
      place,
      note: `Nothing within that distance of ${place}.`,
      beyond,
    };
  }

  const localOnly = posted.length === 0 && localExtra.length > 0;
  return {
    jobs,
    sources,
    live: live.length > 0 || localExtra.length > 0,
    place,
    note: localOnly
      ? "No job ads posted near you right now, so these are the cafés, bars, restaurants and shops around you. They may be hiring: ask them."
      : live.length
        ? localExtra.length
          ? "Public postings first, then nearby places from the map (no public help-wanted poster found for those)."
          : "These are from public postings."
        : "Saved from their career pages.",
    beyond,
  };
}
