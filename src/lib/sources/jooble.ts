import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import { closestPin, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { statedWage } from "@/lib/pay";
import { cached, isoDate, plain, tagsFor, tooOld } from "@/lib/sources/shared";

/**
 * Jooble's REST API (https://jooble.org/api/about): one of the largest job
 * aggregators in Europe and the Americas. Free keys, one per country site.
 *
 * Set JOOBLE_API_KEYS="es:KEY,gb:KEY,us:KEY" (country = the jooble site the key
 * came from). JOOBLE_API_KEY alone is used for every country without its own.
 * The free tier allows 100 calls a day per key, so results are cached for 3 hours
 * and only two searches run per place.
 */

const BASE = process.env.JOOBLE_API_BASE || "https://jooble.org";

const WORDS: Record<string, string[]> = {
  es: ["camarero dependiente", "cajero barista reponedor"],
  mx: ["mesero vendedor", "cajero barista"],
  ar: ["mesero vendedor", "cajero barista"],
  co: ["mesero vendedor", "cajero barista"],
  cl: ["garzón vendedor", "cajero barista"],
  pe: ["mozo vendedor", "cajero barista"],
  br: ["garçom atendente", "operador de caixa balconista"],
  pt: ["empregado de mesa", "operador de caixa"],
  fr: ["serveur vendeur", "caissier équipier"],
  be: ["serveur vendeur", "bediening verkoper"],
  de: ["Kellner Verkäufer", "Aushilfe Kassierer"],
  at: ["Kellner Verkäufer", "Aushilfe Kassierer"],
  ch: ["Kellner Verkäufer", "Aushilfe serveur"],
  it: ["cameriere commesso", "cassiere barista"],
  nl: ["bediening winkelmedewerker", "kassamedewerker vakkenvuller"],
  pl: ["kelner sprzedawca", "kasjer barista"],
};
const ENGLISH = ["waiter server cashier", "barista retail assistant crew member"];

/** Jooble only accepts these radius steps (km). */
const RADII = [4, 8, 16, 26, 40, 80];

function keyFor(country: string): string | undefined {
  const list = process.env.JOOBLE_API_KEYS || "";
  for (const part of list.split(",")) {
    const [cc, key] = part.split(":").map((s) => s?.trim());
    if (cc?.toLowerCase() === country && key) return key;
  }
  return process.env.JOOBLE_API_KEY?.trim() || undefined;
}

export function joobleConfigured(): boolean {
  return Boolean(process.env.JOOBLE_API_KEYS?.trim() || process.env.JOOBLE_API_KEY?.trim());
}

type JbHit = {
  id?: string | number;
  title?: string;
  location?: string;
  snippet?: string;
  salary?: string;
  source?: string;
  type?: string;
  link?: string;
  company?: string;
  updated?: string;
};

async function search(key: string, keywords: string, place: string, km: number): Promise<JbHit[]> {
  const radius = RADII.find((r) => r >= km) ?? 80;
  return cached(`jooble|${key.slice(0, 6)}|${keywords}|${place.toLowerCase()}|${radius}`, 3 * 3600_000, async () => {
    try {
      const res = await fetchRetry(
        `${BASE}/api/${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            keywords,
            location: place,
            radius: String(radius),
            page: "1",
            ResultOnPage: "50",
            companysearch: "false",
          }),
          cache: "no-store",
        },
        9000,
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { jobs?: JbHit[] };
      return Array.isArray(data.jobs) ? data.jobs : [];
    } catch {
      return [];
    }
  });
}

export async function loadJooble(opts: {
  origin: Pin;
  maxKm: number;
  place: string;
  countryCode?: string;
}): Promise<Job[]> {
  const country = (opts.countryCode || "").toLowerCase();
  const key = country ? keyFor(country) : undefined;
  if (!key || !opts.place) return [];
  const words = WORDS[country] || ENGLISH;
  const batches = await Promise.all(words.map((w) => search(key, w, opts.place, opts.maxKm)));

  const pins = new Map<string, ReturnType<typeof closestPin>>();
  const pinFor = (location: string) => {
    const k = location.trim().toLowerCase();
    if (!pins.has(k)) pins.set(k, closestPin(location, opts.origin));
    return pins.get(k)!;
  };

  const seen = new Set<string>();
  const rows: Job[] = [];
  for (const hit of batches.flat()) {
    const title = plain(hit.title);
    const company = plain(hit.company);
    const url = (hit.link || "").trim();
    const location = plain(hit.location);
    const id = String(hit.id ?? url);
    if (!title || !company || !location || !/^https:\/\//.test(url) || seen.has(id)) continue;
    seen.add(id);
    const snippet = plain(hit.snippet);
    if (!isFirstJobTitle(title, company) || isUnpaidText(`${title}\n${snippet.slice(0, 400)}`)) continue;
    const postedAt = isoDate(hit.updated);
    if (tooOld(postedAt)) continue;
    const type = (hit.type || "").toLowerCase();
    rows.push({
      id: `jooble-${country}-${id}`,
      company,
      title,
      location,
      remote: false,
      payBand: statedWage(hit.salary) || (hit.salary && /\d/.test(hit.salary) ? plain(hit.salary).slice(0, 40) : undefined),
      type: "entry",
      kind: "role",
      tags: tagsFor(title),
      effort: /part/.test(type) ? "Part-time" : /full/.test(type) ? "Full-time" : undefined,
      matchWhy: "It’s a first job.",
      deadline: "see posting",
      snippet: snippet.slice(0, 280) || `${title} at ${company}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Jooble",
      postedAt,
      accent: companyAccent(company),
    });
    if (rows.length >= 80) break;
  }

  // Distance only from a real place on the map: the ad's town, geocoded.
  const placed = await Promise.all(
    rows.map(async (job): Promise<Job | null> => {
      const spot = await pinFor(job.location);
      if (!spot || spot.distanceKm > opts.maxKm) return null;
      return { ...job, lat: spot.lat, lng: spot.lng, distanceKm: Math.round(spot.distanceKm * 10) / 10 };
    }),
  );
  return placed.filter((job): job is Job => job !== null);
}
