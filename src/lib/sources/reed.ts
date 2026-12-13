import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import { closestPin, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { plain, tagsFor, tooOld } from "@/lib/sources/shared";

/**
 * Reed (https://www.reed.co.uk/developers/jobseeker), the UK's largest job site.
 * Free key, HTTP Basic with the key as user name. Off unless REED_API_KEY is set.
 */

const BASE = process.env.REED_API_BASE || "https://www.reed.co.uk";
const WORDS = ["waiter", "retail assistant", "barista", "cashier", "kitchen porter"];

type ReedHit = {
  jobId?: number;
  employerName?: string;
  jobTitle?: string;
  locationName?: string;
  minimumSalary?: number | null;
  maximumSalary?: number | null;
  currency?: string | null;
  date?: string;
  jobDescription?: string;
  jobUrl?: string;
};

export function reedConfigured(): boolean {
  return Boolean(process.env.REED_API_KEY?.trim());
}

/** Reed dates are dd/mm/yyyy. */
function reedDate(raw?: string): string | undefined {
  const m = raw?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return undefined;
  const t = Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined;
}

function pay(hit: ReedHit): string | undefined {
  const lo = Number(hit.minimumSalary);
  const hi = Number(hit.maximumSalary);
  if (!Number.isFinite(lo) || lo <= 0) return undefined;
  // Reed gives hourly figures as small numbers and yearly ones as salaries.
  const per = lo < 100 ? "hr" : "yr";
  const f = (n: number) => `£${n < 100 ? n.toFixed(2).replace(/\.00$/, "") : Math.round(n).toLocaleString("en-GB")}`;
  return Number.isFinite(hi) && hi > lo ? `${f(lo)}–${f(hi)} / ${per}` : `${f(lo)} / ${per}`;
}

async function search(key: string, word: string, place: string, miles: number): Promise<ReedHit[]> {
  const params = new URLSearchParams({
    keywords: word,
    locationName: place,
    distanceFromLocation: String(miles),
    resultsToTake: "100",
  });
  try {
    const res = await fetchRetry(
      `${BASE}/api/1.0/search?${params}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
        },
        next: { revalidate: 60 * 30 },
      },
      9000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: ReedHit[] };
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  }
}

export async function loadReed(opts: {
  origin: Pin;
  maxKm: number;
  place: string;
  countryCode?: string;
}): Promise<Job[]> {
  const key = process.env.REED_API_KEY?.trim();
  if (!key || opts.countryCode?.toLowerCase() !== "gb" || !opts.place) return [];
  const miles = Math.max(1, Math.ceil(opts.maxKm / 1.609344));
  const batches = await Promise.all(WORDS.map((w) => search(key, w, opts.place, miles)));

  const pins = new Map<string, ReturnType<typeof closestPin>>();
  const pinFor = (location: string) => {
    const k = location.trim().toLowerCase();
    if (!pins.has(k)) pins.set(k, closestPin(`${location}, UK`, opts.origin));
    return pins.get(k)!;
  };

  const seen = new Set<number>();
  const rows: Job[] = [];
  for (const hit of batches.flat()) {
    const id = Number(hit.jobId);
    const title = plain(hit.jobTitle);
    const company = plain(hit.employerName);
    const location = plain(hit.locationName);
    const url = (hit.jobUrl || "").trim();
    if (!Number.isFinite(id) || seen.has(id) || !title || !company || !location) continue;
    if (!/^https:\/\//.test(url)) continue;
    seen.add(id);
    const snippet = plain(hit.jobDescription);
    if (!isFirstJobTitle(title, company) || isUnpaidText(`${title}\n${snippet.slice(0, 400)}`)) continue;
    const postedAt = reedDate(hit.date);
    if (tooOld(postedAt)) continue;
    rows.push({
      id: `reed-${id}`,
      company,
      title,
      location,
      remote: false,
      payBand: pay(hit),
      type: "entry",
      kind: "role",
      tags: tagsFor(title),
      effort: /part[- ]?time/i.test(`${title} ${snippet}`) ? "Part-time" : undefined,
      matchWhy: "It’s a first job.",
      deadline: "see posting",
      snippet: snippet.slice(0, 280) || `${title} at ${company}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Reed",
      postedAt,
      accent: companyAccent(company),
    });
    if (rows.length >= 100) break;
  }

  const placed = await Promise.all(
    rows.map(async (job): Promise<Job | null> => {
      const spot = await pinFor(job.location);
      if (!spot || spot.distanceKm > opts.maxKm) return null;
      return { ...job, lat: spot.lat, lng: spot.lng, distanceKm: Math.round(spot.distanceKm * 10) / 10 };
    }),
  );
  return placed.filter((job): job is Job => job !== null);
}
