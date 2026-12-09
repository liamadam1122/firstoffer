import {
  companyAccent,
  isFirstJobTitle,
  isSeniorTitle,
  isUnpaidText,
  type Job,
} from "@/lib/job";
import { geocodePlace, haversineKm, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";

const QUERIES = ["barista", "server", "cashier", "supermarket", "grocery", "crew member"];

type ClData = {
  items?: unknown[];
  decode?: { locationDescriptions?: unknown[] };
};

let socialChecked = false;

/** Facebook and Instagram. If the page isn't a public post we can read, skip it. */
async function skipBlockedSocial(): Promise<void> {
  if (socialChecked) return;
  socialChecked = true;
  await Promise.all(
    [
      "https://www.facebook.com/search/posts/?q=help%20wanted",
      "https://www.instagram.com/explore/tags/helpwanted/",
    ].map(async (url) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      try {
        const res = await fetch(url, {
          redirect: "follow",
          signal: ctrl.signal,
          headers: { "User-Agent": "Mozilla/5.0 (compatible; FirstOffer/0.1)" },
        });
        if (!res.ok || /login|checkpoint/i.test(res.url)) return;
        const text = (await res.text()).slice(0, 4000);
        if (/log in|login/i.test(text) && !/help[\s-]?wanted/i.test(text)) return;
        // A login wall or a page without a post we can place is not a source.
      } catch {
        // Blocked, timed out, or unreachable. Skip.
      } finally {
        clearTimeout(timer);
      }
    }),
  );
}

function pinFrom(raw: string): Pin | null {
  const match = raw.match(/~(-?\d+(?:\.\d+)?)~(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

function fields(item: unknown[]): Record<number, string> {
  const out: Record<number, string> = {};
  for (const part of item) {
    if (
      Array.isArray(part) &&
      typeof part[0] === "number" &&
      typeof part[1] === "string"
    ) {
      out[part[0]] = part[1];
    }
  }
  return out;
}

function statedPay(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const chunk = text.split("|")[0]?.trim() ?? "";
  const match = chunk.match(
    /[$£€]\s?\d[\d,.]*(?:\s*[-–+]\s*[$£€]?\s?\d[\d,.]*)?(?:\s*(?:\/\s*hr|\/hr|\+|an hour|per hour))?/i,
  );
  if (!match) return undefined;
  const value = match[0].trim();
  if (value.length > 40) return undefined;
  return value;
}

function statedPlace(name: string): string | null {
  const text = name.replace(/\s+/g, " ").trim();
  if (text.length < 3 || text.length > 48) return null;
  if (/[\/|]/.test(text)) return null;
  if (/\b(all of|metro|new england|north shore|south shore|northwest|merrimack)\b/i.test(text)) {
    return null;
  }
  if (/^(ma|us|usa|uk|gb|eng)$/i.test(text)) return null;
  return text;
}

function placeIndex(raw: string): number | null {
  const match = raw.match(/^(\d+):(\d+)~/);
  if (!match) return null;
  return Number(match[2]);
}

function notInPerson(title: string): boolean {
  return /\b(remote|online|work from home|wfh)\b/i.test(title);
}

async function searchCraigslist(
  origin: Pin,
  miles: number,
  countryCode: string,
  query: string,
): Promise<Job[]> {
  const params = new URLSearchParams({
    batch: "12-0-360-1-0",
    cc: countryCode,
    lang: "en",
    searchPath: "jjj",
    lat: String(origin.lat),
    lon: String(origin.lng),
    search_distance: String(miles),
    query,
  });
  const res = await fetchRetry(
    `https://sapi.craigslist.org/web/v8/postings/search/full?${params}`,
    {
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; FirstOffer/0.1)",
      },
      next: { revalidate: 60 * 30 },
    },
    8000,
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { data?: ClData };
  const items = data.data?.items || [];
  const descriptions = data.data?.decode?.locationDescriptions || [];
  const jobs: Job[] = [];
  for (const raw of items) {
    if (!Array.isArray(raw)) continue;
    const title = [...raw].reverse().find((part) => typeof part === "string" && !part.includes("~"));
    if (typeof title !== "string" || !title.trim()) continue;
    if (isSeniorTitle(title) || isUnpaidText(title) || notInPerson(title)) continue;
    const meta = fields(raw);
    if (!isFirstJobTitle(title, meta[8] || "")) continue;
    const slug = meta[6];
    const token = meta[13];
    if (!slug || !token) continue;
    const located = raw.find((part) => typeof part === "string" && part.includes("~"));
    if (typeof located !== "string") continue;
    const named = descriptions[placeIndex(located) ?? -1];
    const place = typeof named === "string" ? statedPlace(named) : null;
    if (!place) continue;
    const pin = pinFrom(located);
    const ownPin =
      pin && haversineKm(origin.lat, origin.lng, pin.lat, pin.lng) > 1.5 ? pin : null;
    const employer = meta[8]?.trim();
    const distanceKm = ownPin
      ? Math.round(haversineKm(origin.lat, origin.lng, ownPin.lat, ownPin.lng) * 10) / 10
      : undefined;
    jobs.push({
      id: `cl-${token}`,
      company: employer || title.trim(),
      title: title.trim(),
      location: place,
      remote: false,
      payBand: statedPay(meta[7]),
      type: "help",
      kind: "help-wanted",
      tags: [],
      matchWhy: "They’re asking for help.",
      deadline: "see posting",
      snippet: title.trim(),
      requirements: ["The posting has the details."],
      applyUrl: `https://www.craigslist.org/view/d/${slug}/${token}`,
      sourceUrl: `https://www.craigslist.org/view/d/${slug}/${token}`,
      sourceName: "Craigslist",
      accent: companyAccent(employer || title.trim()),
      lat: ownPin?.lat,
      lng: ownPin?.lng,
      distanceKm,
      verifiedAt: new Date().toISOString().slice(0, 10),
    });
  }
  return jobs;
}

/**
 * Public help-wanted posts inside the range.
 * A site that won't show the post is skipped. Nothing here is filled in.
 */
export async function loadHelpPosts(opts: {
  origin: Pin;
  maxKm: number;
  countryCode?: string;
  place: string;
}): Promise<Job[]> {
  const miles = Math.min(100, Math.max(1, Math.ceil(opts.maxKm / 1.609344)));
  const [posts] = await Promise.all([
    opts.countryCode
      ? Promise.all(
          QUERIES.map((query) =>
            searchCraigslist(opts.origin, miles, opts.countryCode as string, query).catch(
              () => [] as Job[],
            ),
          ),
        ).then((groups) => groups.flat())
      : Promise.resolve([] as Job[]),
    skipBlockedSocial(),
  ]);

  const seen = new Set<string>();
  const unique = posts.filter((job) => {
    if (seen.has(job.id)) return false;
    seen.add(job.id);
    return true;
  });
  const placed = await Promise.all(
    unique.map(async (job) => {
      const namedInTitle = job.title.match(/\bin ([A-Za-z][A-Za-z .'-]{1,40}?,\s*[A-Z]{2})\b/);
      const placeName = namedInTitle ? namedInTitle[1].trim() : job.location;
      if (!namedInTitle && typeof job.distanceKm === "number" && job.lat != null && job.lng != null) {
        return job.distanceKm <= opts.maxKm ? { ...job, location: placeName } : null;
      }
      const pin = await geocodePlace(placeName, `${placeName}, ${opts.place}`);
      if (!pin) return null;
      const distanceKm = Math.round(haversineKm(opts.origin.lat, opts.origin.lng, pin.lat, pin.lng) * 10) / 10;
      if (distanceKm > opts.maxKm) return null;
      const company = job.company === job.title ? placeName : job.company;
      return { ...job, company, location: placeName, lat: pin.lat, lng: pin.lng, distanceKm };
    }),
  );
  return placed
    .filter((job): job is Job => Boolean(job))
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
    .slice(0, 8);
}
