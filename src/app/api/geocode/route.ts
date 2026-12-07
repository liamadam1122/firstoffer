import { NextResponse } from "next/server";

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
  return [hit.name, hit.admin1, hit.country].filter(Boolean).join(", ");
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 80) {
    return NextResponse.json({ error: "Type a city name." }, { status: 400 });
  }
  if (/^(remote|anywhere|near me|flexible|hybrid|onsite)$/i.test(q)) {
    return NextResponse.json(
      { error: "That’s not a city. Type a city, or share location." },
      { status: 400 },
    );
  }

  try {
    const url =
      "https://geocoding-api.open-meteo.com/v1/search" +
      `?name=${encodeURIComponent(q)}&count=5&language=en&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "FirstOffer/0.1" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Couldn’t look up that city just now." },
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
        { error: "Couldn’t find that city." },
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
      { error: "Couldn’t look up that city just now." },
      { status: 502 },
    );
  }
}
