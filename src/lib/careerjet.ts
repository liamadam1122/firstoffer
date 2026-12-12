import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import { closestPin, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";

/**
 * Real job ads from Careerjet's search API (https://www.careerjet.com/partners/api).
 * One free key covers every country Careerjet runs; we use it for Europe and the
 * Americas, where Adzuna is missing or thin. Off unless CAREERJET_API_KEY is set.
 * Careerjet requires the visitor's IP and user agent on every call.
 */

/** Country (ISO 3166 alpha-2, lower case) -> Careerjet locale and local search words. */
const MARKETS: Record<string, { locale: string; words: string[] }> = {};

const WORDS = {
  en: ["waiter", "cashier", "barista"],
  es: ["camarero", "dependiente", "cajero"],
  esLatam: ["mesero", "vendedor", "cajero"],
  ptPT: ["empregado de mesa", "operador de caixa", "barista"],
  ptBR: ["garçom", "atendente", "operador de caixa"],
  fr: ["serveur", "vendeur", "caissier"],
  de: ["Kellner", "Verkäufer", "Aushilfe"],
  it: ["cameriere", "commesso", "cassiere"],
  nl: ["bediening", "winkelmedewerker", "vakkenvuller"],
  pl: ["kelner", "sprzedawca", "kasjer"],
  sv: ["servitör", "butiksbiträde", "kassabiträde"],
  da: ["tjener", "butiksassistent", "opvasker"],
  no: ["servitør", "butikkmedarbeider", "kassamedarbeider"],
  fi: ["tarjoilija", "myyjä", "kassa"],
  cs: ["číšník", "prodavač", "pokladní"],
  sk: ["čašník", "predavač", "pokladník"],
  hu: ["pincér", "eladó", "pénztáros"],
  uk: ["офіціант", "продавець", "касир"],
};

function add(countries: string[], locale: string, words: string[]) {
  for (const c of countries) MARKETS[c] = { locale, words };
}
// Europe and the UK
add(["gb"], "en_GB", WORDS.en);
add(["ie"], "en_IE", WORDS.en);
add(["es"], "es_ES", WORDS.es);
add(["pt"], "pt_PT", WORDS.ptPT);
add(["fr"], "fr_FR", WORDS.fr);
add(["lu"], "fr_LU", WORDS.fr);
add(["be"], "fr_BE", WORDS.fr);
add(["de"], "de_DE", WORDS.de);
add(["at"], "de_AT", WORDS.de);
add(["ch"], "de_CH", WORDS.de);
add(["it"], "it_IT", WORDS.it);
add(["nl"], "nl_NL", WORDS.nl);
add(["pl"], "pl_PL", WORDS.pl);
add(["se"], "sv_SE", WORDS.sv);
add(["dk"], "da_DK", WORDS.da);
add(["no"], "no_NO", WORDS.no);
add(["fi"], "fi_FI", WORDS.fi);
add(["cz"], "cs_CZ", WORDS.cs);
add(["sk"], "sk_SK", WORDS.sk);
add(["hu"], "hu_HU", WORDS.hu);
add(["ua"], "uk_UA", WORDS.uk);
// The Americas
add(["us"], "en_US", WORDS.en);
add(["ca"], "en_CA", WORDS.en);
add(["br"], "pt_BR", WORDS.ptBR);
add(["mx"], "es_MX", WORDS.esLatam);
add(["ar"], "es_AR", WORDS.esLatam);
add(["cl"], "es_CL", WORDS.esLatam);
add(["co"], "es_CO", WORDS.esLatam);
add(["pe"], "es_PE", WORDS.esLatam);
add(["ec"], "es_EC", WORDS.esLatam);
add(["uy"], "es_UY", WORDS.esLatam);
add(["py"], "es_PY", WORDS.esLatam);
add(["bo"], "es_BO", WORDS.esLatam);
add(["ve"], "es_VE", WORDS.esLatam);
add(["cr"], "es_CR", WORDS.esLatam);
add(["pa"], "es_PA", WORDS.esLatam);
add(["gt"], "es_GT", WORDS.esLatam);
add(["do"], "es_DO", WORDS.esLatam);
add(["pr"], "es_PR", WORDS.esLatam);

export function careerjetCovers(countryCode?: string): boolean {
  return Boolean(countryCode && MARKETS[countryCode.toLowerCase()]);
}

type CjJob = {
  title?: string;
  company?: string;
  date?: string;
  description?: string;
  locations?: string;
  salary?: string;
  salary_currency_code?: string;
  salary_min?: number;
  salary_max?: number;
  salary_type?: string;
  url?: string;
};

/** Ads older than this are dropped: first jobs fill fast. */
const MAX_AGE_DAYS = 30;

function postedAt(raw?: string): string | undefined {
  const t = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined;
}

const PER: Record<string, string> = { H: "hr", D: "day", W: "wk", M: "mo", Y: "yr" };

function statedPay(job: CjJob): string | undefined {
  const lo = Number(job.salary_min);
  const hi = Number(job.salary_max);
  const per = PER[(job.salary_type || "").toUpperCase()];
  if (!per || !Number.isFinite(lo) || lo <= 0) return undefined;
  const cur = (job.salary_currency_code || "").toUpperCase();
  const fmt = (n: number) => {
    try {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency: cur || "EUR",
        maximumFractionDigits: n < 100 ? 2 : 0,
      }).format(n);
    } catch {
      return String(n);
    }
  };
  if (!cur) return undefined;
  if (Number.isFinite(hi) && hi > lo) return `${fmt(lo)}–${fmt(hi)} / ${per}`;
  return `${fmt(lo)} / ${per}`;
}

async function search(
  key: string,
  locale: string,
  keywords: string,
  location: string,
  radiusKm: number,
  client: { ip: string; userAgent: string },
): Promise<CjJob[]> {
  const params = new URLSearchParams({
    locale_code: locale,
    keywords,
    location,
    radius: String(Math.max(1, Math.round(radiusKm))),
    page_size: "50",
    sort: "date",
    fragment_size: "280",
    user_ip: client.ip,
    user_agent: client.userAgent,
  });
  try {
    const res = await fetchRetry(
      `${process.env.CAREERJET_API_BASE || "https://search.api.careerjet.net"}/v4/query?${params}`,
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
    const data = (await res.json()) as { type?: string; jobs?: CjJob[] };
    return data.type === "JOBS" && Array.isArray(data.jobs) ? data.jobs : [];
  } catch {
    return [];
  }
}

export async function loadCareerjet(opts: {
  origin: Pin;
  maxKm: number;
  place: string;
  countryCode?: string;
  client?: { ip: string; userAgent: string };
  /** Most ads kept before geocoding. */
  limit?: number;
}): Promise<Job[]> {
  const key = process.env.CAREERJET_API_KEY;
  const market = opts.countryCode ? MARKETS[opts.countryCode.toLowerCase()] : undefined;
  if (!key || !market || !opts.client?.ip || !opts.client.userAgent || !opts.place) return [];

  const batches = await Promise.all(
    market.words.map((word) =>
      search(key, market.locale, word, opts.place, opts.maxKm, opts.client!),
    ),
  );

  // One geocode per distinct place name, not per ad.
  const pins = new Map<string, Promise<Awaited<ReturnType<typeof closestPin>>>>();
  const pinFor = (location: string) => {
    const k = location.trim().toLowerCase();
    if (!pins.has(k)) pins.set(k, closestPin(location, opts.origin));
    return pins.get(k)!;
  };

  const seen = new Set<string>();
  const out: Job[] = [];
  for (const hit of batches.flat()) {
    const title = (hit.title || "").replace(/<[^>]+>/g, "").trim();
    const company = (hit.company || "").trim();
    const url = (hit.url || "").trim();
    const location = (hit.locations || "").split(/\s*[;|]\s*/)[0]?.trim() || "";
    if (!title || !company || !location || !/^https:\/\//.test(url)) continue;
    const dedupeKey = `${company}|${title}|${location}`.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    const snippet = (hit.description || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!isFirstJobTitle(title, company)) continue;
    if (isUnpaidText(`${title}\n${snippet.slice(0, 400)}`)) continue;
    const posted = postedAt(hit.date);
    if (posted && Date.now() - Date.parse(posted) > MAX_AGE_DAYS * 86_400_000) continue;
    out.push({
      id: `careerjet-${market.locale}-${Buffer.from(url).toString("base64url").slice(-24)}`,
      company,
      title,
      location,
      remote: false,
      payBand: statedPay(hit),
      type: "entry",
      kind: "role",
      tags: /caf|barist|camarer|meser|garç|serveu|kellner|cameri|kelner|servit|tjener|tarjoil|číšn|čašn|pincér|офіці|cook|cocin|food|restaur|bak|panad/i.test(
        title,
      )
        ? ["food"]
        : ["shops"],
      matchWhy: "It’s a first job.",
      deadline: "see posting",
      snippet: snippet.slice(0, 280) || `${title} at ${company}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Careerjet",
      postedAt: posted,
      accent: companyAccent(company),
    });
    if (out.length >= (opts.limit ?? 60)) break;
  }

  // Distance only from a real place on the map: the ad's town, geocoded.
  const placed = await Promise.all(
    out.map(async (job): Promise<Job | null> => {
      const spot = await pinFor(job.location);
      if (!spot || spot.distanceKm > opts.maxKm) return null;
      return {
        ...job,
        lat: spot.lat,
        lng: spot.lng,
        distanceKm: Math.round(spot.distanceKm * 10) / 10,
      };
    }),
  );
  return placed.filter((job): job is Job => job !== null);
}
