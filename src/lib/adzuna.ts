import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import { haversineKm, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";

/**
 * Real job ads from Adzuna's public API (https://developer.adzuna.com).
 * Off unless ADZUNA_APP_ID and ADZUNA_APP_KEY are set. Adzuna only covers some
 * countries; anywhere else the request fails and we simply return nothing.
 */

type AdzunaResult = {
  id?: string | number;
  title?: string;
  description?: string;
  redirect_url?: string;
  latitude?: number;
  longitude?: number;
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: string | number;
  contract_time?: string;
  created?: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
};

/** First-job words per country, in the language the ads are written in. */
const WORDS: Record<string, string> = {
  es: "camarero camarera dependiente dependienta cajero cajera barista reponedor ayudante friegaplatos heladero panadero",
  fr: "serveur serveuse vendeur vendeuse caissier caissiere barista equipier",
  de: "kellner kellnerin verkaufer verkauferin kassierer barista aushilfe minijob",
  it: "cameriere cameriera commesso commessa cassiere barista",
  nl: "bediening horeca winkelmedewerker kassamedewerker vakkenvuller barista bijbaan",
  pl: "kelner kelnerka sprzedawca sprzedawczyni kasjer kasjerka barista",
  br: "garçom garçonete atendente balconista vendedor vendedora caixa barista repositor",
  mx: "mesero mesera vendedor vendedora cajero cajera barista ayudante",
};
// Same language as a neighbour.
WORDS.at = WORDS.de;
WORDS.ch = WORDS.de;
WORDS.be = `${WORDS.fr} ${WORDS.nl}`;
const ENGLISH = "barista cashier server waiter waitress host busser dishwasher stocker bagger crew retail grocery bakery";

const CURRENCY: Record<string, string> = {
  gb: "£",
  us: "$",
  ca: "$",
  au: "$",
  es: "€",
  fr: "€",
  de: "€",
  it: "€",
  nl: "€",
  at: "€",
  be: "€",
  ch: "CHF ",
  pl: "zł ",
  br: "R$",
  mx: "MX$",
};

function money(n: number, symbol: string): string {
  return `${symbol}${Math.round(n).toLocaleString("en-US")}`;
}

/** Pay only when the employer stated it. Adzuna's estimated salaries are skipped. */
function statedPay(hit: AdzunaResult, country: string): string | undefined {
  const predicted = String(hit.salary_is_predicted ?? "1") !== "0";
  if (predicted) return undefined;
  const symbol = CURRENCY[country] || "";
  const lo = Number(hit.salary_min);
  const hi = Number(hit.salary_max);
  if (!Number.isFinite(lo) || lo <= 0) return undefined;
  // Adzuna normalises stated pay to a yearly figure.
  if (Number.isFinite(hi) && hi > lo) return `${money(lo, symbol)}–${money(hi, symbol)} / yr`;
  return `${money(lo, symbol)} / yr`;
}

function validDate(raw?: string): string | undefined {
  const t = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined;
}

export async function loadAdzuna(opts: {
  origin: Pin;
  maxKm: number;
  place: string;
  countryCode?: string;
  /** Result pages of 50. Subscribers get two. */
  pages?: number;
}): Promise<Job[]> {
  const id = process.env.ADZUNA_APP_ID;
  const key = process.env.ADZUNA_APP_KEY;
  const country = (opts.countryCode || process.env.ADZUNA_COUNTRY || "").toLowerCase();
  if (!id || !key || !/^[a-z]{2}$/.test(country) || !opts.place) return [];

  const params = new URLSearchParams({
    app_id: id,
    app_key: key,
    results_per_page: "50",
    what_or: WORDS[country] || ENGLISH,
    where: opts.place,
    distance: String(Math.max(1, Math.round(opts.maxKm))),
    max_days_old: "30",
    sort_by: "date",
    "content-type": "application/json",
  });
  const fetchPage = async (page: number): Promise<AdzunaResult[]> => {
    try {
      const res = await fetchRetry(
        `${process.env.ADZUNA_API_BASE || "https://api.adzuna.com"}/v1/api/jobs/${country}/search/${page}?${params}`,
        { headers: { Accept: "application/json" }, next: { revalidate: 60 * 60 } },
        9000,
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { results?: AdzunaResult[] };
      return Array.isArray(data.results) ? data.results : [];
    } catch {
      return [];
    }
  };
  let results = await fetchPage(1);
  // Page two only when page one was full, so quiet towns cost one call.
  if ((opts.pages ?? 1) > 1 && results.length >= 50) results = [...results, ...(await fetchPage(2))];
  if (!results.length) return [];

  const jobs: Job[] = [];
  for (const hit of results) {
    const title = (hit.title || "").replace(/<[^>]+>/g, "").trim();
    const company = (hit.company?.display_name || "").trim();
    const url = (hit.redirect_url || "").trim();
    const lat = Number(hit.latitude);
    const lng = Number(hit.longitude);
    if (!title || !company || !/^https:\/\//.test(url)) continue;
    // Distance is only ever shown from two real coordinates.
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const distanceKm = haversineKm(opts.origin.lat, opts.origin.lng, lat, lng);
    if (distanceKm > opts.maxKm) continue;
    const snippet = (hit.description || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!isFirstJobTitle(title, company)) continue;
    if (isUnpaidText(`${title}\n${snippet.slice(0, 400)}`)) continue;
    const effort =
      hit.contract_time === "part_time"
        ? "Part-time"
        : hit.contract_time === "full_time"
          ? "Full-time"
          : undefined;
    jobs.push({
      id: `adzuna-${country}-${hit.id ?? url}`,
      company,
      title,
      location: hit.location?.display_name || opts.place,
      remote: false,
      payBand: statedPay(hit, country),
      type: "entry",
      kind: "role",
      tags: /cafe|café|barista|camarer|cocina|kitchen|food|restaurant|panader|heladero|bakery/i.test(title)
        ? ["food"]
        : ["shops"],
      effort,
      matchWhy: effort || "It’s a first job.",
      deadline: "see posting",
      snippet: snippet.slice(0, 280) || `${title} at ${company}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Adzuna",
      postedAt: validDate(hit.created),
      accent: companyAccent(company),
      lat,
      lng,
      distanceKm: Math.round(distanceKm * 10) / 10,
      verifiedAt: new Date().toISOString().slice(0, 10),
    });
  }
  return jobs;
}
