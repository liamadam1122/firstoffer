import { companyAccent, firstJobRole, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import { closestPin, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { isoDate, plain, tagsFor, tooOld } from "@/lib/sources/shared";

/**
 * "We're hiring" ads that shops, cafés and supermarkets pay to show on Instagram
 * and Facebook, from Meta's own Ad Library API (the EU Digital Services Act makes
 * Meta publish every ad shown in the EU, searchable by words and country).
 * https://www.facebook.com/ads/library/api
 *
 * Off unless META_AD_LIBRARY_TOKEN is set: a user access token from a Meta
 * developer app, after identity confirmation at facebook.com/ID. Long-lived user
 * tokens last about 60 days, then need renewing.
 *
 * Only ads that target a city (or a region whose center is in range) are used:
 * an ad aimed at a whole country isn't "near you".
 */

const BASE = process.env.META_GRAPH_BASE || "https://graph.facebook.com";

/** EU countries plus the UK (Meta fills targeting for both). */
const COVERED = new Set(
  "at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl pt ro sk si es se gb is li no".split(" "),
);

const PHRASES: Record<string, string[]> = {
  es: ["estamos contratando", "buscamos personal", "se busca camarero", "oferta de empleo", "únete a nuestro equipo"],
  en: ["we're hiring", "now hiring", "join our team", "staff wanted"],
  de: ["wir suchen", "verstärkung gesucht", "wir stellen ein"],
  fr: ["on recrute", "nous recrutons"],
  it: ["cerchiamo personale", "stiamo assumendo"],
  nl: ["wij zoeken", "wij zijn op zoek naar"],
  pt: ["estamos a recrutar", "procuramos"],
  pl: ["zatrudnimy", "szukamy pracowników"],
  sv: ["vi söker", "vi anställer"],
  da: ["vi søger"],
};
const LANG: Record<string, string> = {
  es: "es", gb: "en", ie: "en", mt: "en", de: "de", at: "de", li: "de", fr: "fr", lu: "fr", be: "fr",
  it: "it", nl: "nl", pt: "pt", pl: "pl", se: "sv", dk: "da",
};

/** The ad must actually ask for people, in its own words. */
const HIRING =
  /(hiring|join (?:our|the) team|staff wanted|apply now|contratando|buscamos|se busca|oferta de empleo|únete|unete|incorporamos|wir suchen|gesucht|stellen ein|bewirb|recrut|embauche|cerchiamo|assumendo|zoeken|vacature|recrutar|procuramos|zatrudni|szukamy|söker|anställer|søger)/i;

type MetaLocation = { name?: string; type?: string; excluded?: boolean };
type MetaAd = {
  id?: string;
  page_name?: string;
  ad_creative_bodies?: string[];
  ad_creative_link_titles?: string[];
  ad_delivery_start_time?: string;
  publisher_platforms?: string[];
  target_locations?: MetaLocation[];
};

export function metaAdsConfigured(): boolean {
  return Boolean(process.env.META_AD_LIBRARY_TOKEN?.trim());
}

async function search(token: string, country: string, phrase: string): Promise<MetaAd[]> {
  const params = new URLSearchParams({
    access_token: token,
    ad_type: "ALL",
    ad_active_status: "ACTIVE",
    ad_reached_countries: JSON.stringify([country.toUpperCase()]),
    search_terms: phrase,
    search_type: "KEYWORD_EXACT_PHRASE",
    fields:
      "id,page_name,ad_creative_bodies,ad_creative_link_titles,ad_delivery_start_time,publisher_platforms,target_locations",
    limit: "200",
  });
  try {
    const res = await fetchRetry(
      `${BASE}/ads_archive?${params}`,
      // Country-wide results, shared by everyone in that country: cache 3 hours.
      { headers: { Accept: "application/json" }, next: { revalidate: 60 * 60 * 3 } },
      12000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: MetaAd[] };
    return Array.isArray(data.data) ? data.data : [];
  } catch {
    return [];
  }
}

const LOCAL_TYPES = /city|subcity|neighborhood|zip|postal|place|address|town|region|county|province/i;

export async function loadMetaAds(opts: {
  origin: Pin;
  maxKm: number;
  countryCode?: string;
}): Promise<Job[]> {
  const token = process.env.META_AD_LIBRARY_TOKEN?.trim();
  const country = (opts.countryCode || "").toLowerCase();
  if (!token || !COVERED.has(country)) return [];
  const phrases = PHRASES[LANG[country] || "en"] ?? PHRASES.en;
  const batches = await Promise.all(phrases.map((phrase) => search(token, country, phrase)));

  const pins = new Map<string, ReturnType<typeof closestPin>>();
  const pinFor = (name: string) => {
    const k = name.toLowerCase();
    if (!pins.has(k)) pins.set(k, closestPin(name, opts.origin));
    return pins.get(k)!;
  };

  const seen = new Set<string>();
  const candidates: { ad: MetaAd; body: string; role: string; places: MetaLocation[] }[] = [];
  for (const ad of batches.flat()) {
    const id = String(ad.id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const body = plain([...(ad.ad_creative_link_titles ?? []), ...(ad.ad_creative_bodies ?? [])].join("\n"));
    const company = plain(ad.page_name);
    if (!body || !company || !HIRING.test(body) || isUnpaidText(body)) continue;
    const role = firstJobRole(body);
    if (!role || !isFirstJobTitle(role, company)) continue;
    const places = (ad.target_locations ?? []).filter(
      (loc) => !loc.excluded && loc.name && LOCAL_TYPES.test(loc.type || ""),
    );
    if (!places.length) continue; // whole-country ads aren't local
    candidates.push({ ad, body, role, places });
    if (candidates.length >= 120) break;
  }

  const jobs = await Promise.all(
    candidates.map(async ({ ad, body, role, places }): Promise<Job | null> => {
      let best: { name: string; lat: number; lng: number; km: number } | null = null;
      for (const loc of places.slice(0, 6)) {
        const spot = await pinFor(loc.name!);
        if (spot && (!best || spot.distanceKm < best.km)) {
          best = { name: loc.name!.split(",")[0].trim(), lat: spot.lat, lng: spot.lng, km: spot.distanceKm };
        }
      }
      if (!best || best.km > opts.maxKm) return null;
      // The ad is running right now, so it's still hiring even if it started long ago.
      const started = isoDate(ad.ad_delivery_start_time);
      const postedAt = started && !tooOld(started) ? started : undefined;
      const company = plain(ad.page_name);
      const onInstagram = (ad.publisher_platforms ?? []).some((p) => /instagram/i.test(p));
      // Meta's public Ad Library page for this ad: anyone can open it, no login.
      const url = `https://www.facebook.com/ads/library/?id=${encodeURIComponent(String(ad.id))}`;
      return {
        id: `meta-${ad.id}`,
        company,
        title: role,
        location: best.name,
        remote: false,
        type: "help",
        kind: "help-wanted",
        tags: tagsFor(`${role} ${body.slice(0, 200)}`),
        matchWhy: "They’re advertising that they’re hiring.",
        deadline: "see the ad",
        snippet: body.slice(0, 280),
        requirements: ["The ad has the details."],
        applyUrl: url,
        sourceUrl: url,
        sourceName: onInstagram ? "Instagram ad" : "Facebook ad",
        postedAt,
        accent: companyAccent(company),
        lat: best.lat,
        lng: best.lng,
        distanceKm: Math.round(best.km * 10) / 10,
        verifiedAt: new Date().toISOString().slice(0, 10),
      };
    }),
  );
  return jobs.filter((job): job is Job => job !== null);
}
