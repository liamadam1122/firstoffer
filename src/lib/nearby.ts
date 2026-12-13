import { fetchRetry } from "@/lib/net";
import { knownCity, placeQueries } from "@/lib/places";

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export type Pin = { lat: number; lng: number };

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<{ city?: string; region?: string; countryCode?: string; label: string }> {
  try {
    const url = `${process.env.REVERSE_GEOCODE_BASE || "https://api.bigdatacloud.net"}/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    const res = await fetchRetry(
      url,
      {
        headers: { "User-Agent": "FirstOffer/0.1" },
        next: { revalidate: 86400 },
      },
      10000,
    );
    if (!res.ok) return { label: `${lat.toFixed(2)}, ${lng.toFixed(2)}` };
    const data = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
      countryCode?: string;
    };
    const city = data.city || data.locality;
    const region = data.principalSubdivision;
    const label = [city, region, data.countryName].filter(Boolean).join(", ");
    const countryCode = data.countryCode?.trim().toUpperCase() || undefined;
    return {
      city,
      region,
      countryCode,
      label: label || `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
    };
  } catch {
    return { label: `${lat.toFixed(2)}, ${lng.toFixed(2)}` };
  }
}

type GeoHit = {
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  country_code?: string;
  population?: number;
  feature_code?: string;
};

const geoCache = new Map<string, Pin | null>();
const geoFlight = new Map<string, Promise<Pin | null>>();

function pickHit(bias: string, hits: GeoHit[]): Pin | null {
  const places = hits.filter(
    (hit) =>
      /^PPL/i.test(hit.feature_code || "") &&
      Number.isFinite(hit.latitude) &&
      Number.isFinite(hit.longitude),
  );
  if (!places.length) return null;
  let pool = places;
  if (/\b(uk|u\.k\.|united kingdom|england|scotland|wales)\b/i.test(bias)) {
    const uk = places.filter((hit) => /united kingdom|^gb$/i.test(`${hit.country} ${hit.country_code}`));
    if (uk.length) pool = uk;
  } else if (/\b(usa|u\.s\.|united states)\b/i.test(bias) || /,\s*[A-Z]{2}\b/.test(bias)) {
    const us = places.filter((hit) => /united states|^us$/i.test(`${hit.country} ${hit.country_code}`));
    if (us.length) pool = us;
  } else if (/\b(netherlands|holland)\b/i.test(bias)) {
    const nl = places.filter((hit) => /netherlands|^nl$/i.test(`${hit.country} ${hit.country_code}`));
    if (nl.length) pool = nl;
  }
  const named = pool.filter((hit) =>
    bias.toLowerCase().includes((hit.name || "").toLowerCase()),
  );
  const use = named.length ? named : pool;
  const hit = [...use].sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
  if (!hit || hit.latitude == null || hit.longitude == null) return null;
  return { lat: hit.latitude, lng: hit.longitude };
}

async function fetchHits(query: string): Promise<GeoHit[]> {
  const url =
    `${process.env.GEOCODE_BASE || "https://geocoding-api.open-meteo.com"}/v1/search` +
    `?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const res = await fetchRetry(
    url,
    { headers: { "User-Agent": "FirstOffer/0.1" }, next: { revalidate: 86400 } },
    8000,
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: GeoHit[] };
  return data.results ?? [];
}

/** Turn a place name the posting printed into a pin. No pin when it isn't a place. */
export function geocodePlace(query: string, bias = query): Promise<Pin | null> {
  const key = `${bias.toLowerCase()}|${query.toLowerCase()}`.replace(/\s+/g, " ").trim();
  if (!query.trim()) return Promise.resolve(null);
  const known = knownCity(query);
  if (known) return Promise.resolve({ lat: known.lat, lng: known.lng });
  const cached = geoCache.get(key);
  if (cached !== undefined) return Promise.resolve(cached);
  const pending = geoFlight.get(key);
  if (pending) return pending;
  const run = (async () => {
    try {
      const direct = pickHit(bias, await fetchHits(query));
      if (direct) return direct;
      const city = query.split(",")[0]?.trim() ?? "";
      if (city.length < 3 || city.toLowerCase() === query.trim().toLowerCase()) return null;
      return pickHit(bias, await fetchHits(city));
    } catch {
      return null;
    }
  })().then((pin) => {
    geoCache.set(key, pin);
    geoFlight.delete(key);
    return pin;
  });
  geoFlight.set(key, run);
  return run;
}

/**
 * The closest public place on a posting.
 * Nothing comes back when the posting doesn't name a place we can pin.
 */
export async function closestPin(
  location: string,
  origin: Pin,
  posted?: { lat?: number; lng?: number },
): Promise<(Pin & { distanceKm: number; place: string }) | null> {
  if (
    posted &&
    typeof posted.lat === "number" &&
    typeof posted.lng === "number" &&
    Number.isFinite(posted.lat) &&
    Number.isFinite(posted.lng)
  ) {
    return {
      lat: posted.lat,
      lng: posted.lng,
      distanceKm: haversineKm(origin.lat, origin.lng, posted.lat, posted.lng),
      place: location.trim(),
    };
  }
  const queries = placeQueries(location);
  if (!queries.length) return null;
  const pins = await Promise.all(queries.map((query) => geocodePlace(query, query)));
  let best: (Pin & { distanceKm: number; place: string }) | null = null;
  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i];
    if (!pin) continue;
    const distanceKm = haversineKm(origin.lat, origin.lng, pin.lat, pin.lng);
    if (!best || distanceKm < best.distanceKm) {
      best = { ...pin, distanceKm, place: queries[i] };
    }
  }
  return best;
}
