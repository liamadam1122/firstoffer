export type DistanceUnit = "mi" | "km";

const MILES_TO_KM = 1.609344;

export function toKm(distance: number, unit: DistanceUnit): number {
  return unit === "mi" ? distance * MILES_TO_KM : distance;
}

export function readDistance(input: string): number | null {
  const text = input.trim();
  if (!text) return null;
  const match = text.match(
    /^(\d{1,3})(?:\s*(?:mi|mile|miles|km|kilometer|kilometers|kilometre|kilometres))?$/i,
  );
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n) || n < 1 || n > 100) return null;
  return n;
}

export function readUnit(value: unknown): DistanceUnit | undefined {
  if (value === "mi" || value === "km") return value;
  return undefined;
}

export function unitWord(n: number, unit: DistanceUnit): string {
  if (unit === "mi") return n === 1 ? "mile" : "miles";
  return n === 1 ? "kilometer" : "kilometers";
}

/** Short label for a card. A city-center pin under half a unit stays honest. */
export function formatDistance(km: number, unit: DistanceUnit): string {
  const n = unit === "mi" ? km / MILES_TO_KM : km;
  if (!Number.isFinite(n) || n < 0) return unit === "mi" ? "under 1 mi" : "under 1 km";
  if (n < 0.5) return unit === "mi" ? "under 1 mi" : "under 1 km";
  const rounded = n < 10 ? Math.round(n * 10) / 10 : Math.round(n);
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return unit === "mi" ? `${text} mi` : `${text} km`;
}
