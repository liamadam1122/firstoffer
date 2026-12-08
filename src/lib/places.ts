export type KnownCity = {
  lat: number;
  lng: number;
  label: string;
};

const NEW_YORK: KnownCity = {
  lat: 40.7128,
  lng: -74.006,
  label: "New York",
};

const AMSTERDAM: KnownCity = {
  lat: 52.3676,
  lng: 4.9041,
  label: "Amsterdam",
};

/** A couple of cities the geocoder sometimes misses as a phrase. */
export function knownCity(input: string): KnownCity | null {
  const s = input.toLowerCase().replace(/\./g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;
  if (/\bamsterdam\b/.test(s)) return AMSTERDAM;
  if (/\b(new york city|new york|nyc)\b/.test(s)) return NEW_YORK;
  if (s === "ny") return NEW_YORK;
  return null;
}

const NOT_A_PLACE =
  /^(remote|anywhere|see posting|various|multiple locations|worldwide|global|hybrid|onsite|on-site|in office|united states|usa|u\.s\.a?\.?|us|europe|emea|apac|uk|u\.k\.|united kingdom|netherlands|the netherlands|germany|ireland|canada|mexico|india|singapore|luxembourg|serbia|denmark|france|spain|australia|england|scotland|wales)$/i;

/**
 * Place names a posting actually prints.
 * A country on its own, or "see posting", is not a workplace.
 */
export function placeQueries(location: string): string[] {
  const cleaned = location
    .replace(/\b(hybrid|on-?site|in[- ]office)\b\s*[-–—:]+\s*/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || NOT_A_PLACE.test(cleaned)) return [];
  if (/\bremote\b|work from home|online[-\s]?only/i.test(location)) return [];

  const parts = cleaned
    .split(/\s*(?:•|·|\||;|\/)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  const out: string[] = [];
  const countryish =
    /\b(united kingdom|united states|netherlands|germany|canada|ireland|england|scotland|uk|usa|mexico|india|singapore|serbia|denmark|france|spain|australia)\b/i;

  for (const part of parts) {
    if (!part || NOT_A_PLACE.test(part)) continue;
    const bits = part
      .split(",")
      .map((bit) => bit.trim())
      .filter(Boolean);
    if (bits.length >= 3 && !countryish.test(part)) {
      for (const bit of bits) {
        const city = bit.replace(/\s+HQ$/i, "").trim();
        if (city.length > 2 && !NOT_A_PLACE.test(city)) out.push(city);
      }
    } else {
      const city = part.replace(/\s+HQ$/i, "").trim();
      if (city.length > 2 && !NOT_A_PLACE.test(city)) out.push(city);
    }
  }

  return [...new Set(out)];
}
