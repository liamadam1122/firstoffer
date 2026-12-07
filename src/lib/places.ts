export type PlaceKey = "new-york" | "amsterdam" | "other";

export type KnownCity = {
  lat: number;
  lng: number;
  label: string;
  key: PlaceKey;
};

const NEW_YORK: KnownCity = {
  lat: 40.7128,
  lng: -74.006,
  label: "New York",
  key: "new-york",
};

const AMSTERDAM: KnownCity = {
  lat: 52.3676,
  lng: 4.9041,
  label: "Amsterdam",
  key: "amsterdam",
};

/** Cities the deck has to resolve even if the geocoder is down. */
export function knownCity(input: string): KnownCity | null {
  const s = input.toLowerCase().replace(/\./g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;
  if (/\bamsterdam\b/.test(s)) return AMSTERDAM;
  if (/\b(new york city|new york|nyc)\b/.test(s)) return NEW_YORK;
  if (s === "ny") return NEW_YORK;
  return null;
}

export function placeKey(label: string): PlaceKey {
  return knownCity(label)?.key ?? "other";
}

export function jobMatchesPlace(
  location: string,
  key: PlaceKey,
  label: string,
): boolean {
  const loc = location.toLowerCase();
  if (/volunteer|vrijwillig/.test(loc)) return false;
  if (key === "new-york") {
    return /new york|\bnyc\b|manhattan|brooklyn|bronx|queens/.test(loc);
  }
  if (key === "amsterdam") return /amsterdam/.test(loc);
  const city = label.split(",")[0]?.trim().toLowerCase() ?? "";
  return city.length > 2 && loc.includes(city);
}

/** Bike-speed estimate. Only used when both points are real coordinates. */
export function minutesForKm(km: number): number {
  return Math.max(1, Math.round((km / 15) * 60));
}

export function placeChip(location: string, key: PlaceKey): string {
  if (key === "new-york") {
    if (/brooklyn/i.test(location)) return "Brooklyn";
    if (/manhattan/i.test(location)) return "Manhattan";
    if (/bronx/i.test(location)) return "Bronx";
    if (/queens/i.test(location)) return "Queens";
    if (/new york|\bnyc\b/i.test(location)) return "New York";
  }
  if (key === "amsterdam" && /amsterdam/i.test(location)) return "Amsterdam";
  const first = location.split(/[•|]/)[0]?.trim() || location;
  return first.length > 32 ? `${first.slice(0, 30)}…` : first;
}
