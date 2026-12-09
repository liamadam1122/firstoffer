import { NextResponse } from "next/server";
import { fetchRetry } from "@/lib/net";
import { reverseGeocode } from "@/lib/nearby";
import { clientIp } from "@/lib/paid-access";
import { knownCity } from "@/lib/places";
import { takeToken } from "@/lib/rate-limit";

type Hit = {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  population?: number;
  feature_code?: string;
};

function label(hit: Hit) {
  return hit.name;
}

export async function GET(req: Request) {
  const ip = clientIp(req);
  if (!(await takeToken(`geocode:ip:${ip}`, 30, 60_000))) {
    return NextResponse.json(
      { error: "Too many city lookups. Wait a minute." },
      { status: 429 },
    );
  }

  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  if (
    params.has("lat") &&
    params.has("lng") &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  ) {
    const geo = await reverseGeocode(lat, lng);
    const known = knownCity(geo.city || geo.label);
    return NextResponse.json({
      lat,
      lng,
      label: known?.label || geo.city || geo.label,
    });
  }

  const q = params.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 80) {
    return NextResponse.json({ error: "Type a city." }, { status: 400 });
  }
  if (/^(remote|anywhere|near me|flexible|hybrid|onsite)$/i.test(q)) {
    return NextResponse.json(
      { error: "That isn’t a city. Type one, or share where you are." },
      { status: 400 },
    );
  }

  const known = knownCity(q);
  if (known) {
    return NextResponse.json({
      lat: known.lat,
      lng: known.lng,
      label: known.label,
    });
  }

  try {
    const url =
      "https://geocoding-api.open-meteo.com/v1/search" +
      `?name=${encodeURIComponent(q)}&count=5&language=en&format=json`;
    const res = await fetchRetry(
      url,
      {
        headers: { "User-Agent": "FirstOffer/0.1" },
        next: { revalidate: 86400 },
      },
      10000,
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: "I couldn’t look that city up just now." },
        { status: 502 },
      );
    }
    const data = (await res.json()) as { results?: Hit[] };
    const hits = data.results ?? [];
    const places = hits.filter((hit) =>
      (hit.feature_code || "").startsWith("PPL"),
    );
    const pool = places.length ? places : hits;
    const hit = [...pool].sort(
      (a, b) => (b.population ?? 0) - (a.population ?? 0),
    )[0];
    if (
      !hit ||
      !Number.isFinite(hit.latitude) ||
      !Number.isFinite(hit.longitude)
    ) {
      return NextResponse.json(
        { error: "I couldn’t find that city." },
        { status: 404 },
      );
    }
    return NextResponse.json({
      lat: hit.latitude,
      lng: hit.longitude,
      label: label(hit),
    });
  } catch {
    return NextResponse.json(
      { error: "I couldn’t look that city up just now." },
      { status: 502 },
    );
  }
}
