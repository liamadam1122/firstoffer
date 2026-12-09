import { NextResponse } from "next/server";
import { requireIdentity } from "../../../../cursor/identity";
import { sql } from "@/lib/db";

type AccountRow = {
  viewer_sub: string;
  email: string;
  display_name: string;
  state_json: unknown;
  updated_at: string;
};

function asState(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as Record<string, unknown>;
}

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return NextResponse.json({ error: "Sign in as a person." }, { status: 403 });
  }

  try {
    const rows = await sql<AccountRow>(
      `select viewer_sub, email, display_name, state_json, updated_at
       from accounts where viewer_sub = $1 limit 1`,
      [identity.sub],
    );
    const row = rows[0];
    return NextResponse.json(
      {
        ok: true,
        hasAccount: Boolean(row),
        email: row?.email || identity.email || "",
        name: row?.display_name || identity.name || "",
        state: row ? asState(row.state_json) : null,
        updatedAt: row?.updated_at || null,
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Couldn’t read the saved account." },
      { status: 500, headers: { "cache-control": "private, no-store" } },
    );
  }
}

export async function PUT(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return NextResponse.json({ error: "Sign in as a person." }, { status: 403 });
  }

  let body: { state?: unknown } = {};
  try {
    body = (await request.json()) as { state?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Bad body." }, { status: 400 });
  }

  const state = asState(body.state);
  const encoded = JSON.stringify(state);
  if (encoded.length > 450_000) {
    return NextResponse.json(
      { ok: false, error: "Account data is too large to save." },
      { status: 413 },
    );
  }

  const email = identity.email || "";
  const name =
    (typeof state.profile === "object" &&
    state.profile &&
    typeof (state.profile as { name?: unknown }).name === "string"
      ? (state.profile as { name: string }).name
      : identity.name) || "";

  try {
    await sql(
      `insert into accounts (viewer_sub, email, display_name, state_json, updated_at)
       values ($1, $2, $3, $4::jsonb, now())
       on conflict (viewer_sub) do update set
         email = excluded.email,
         display_name = excluded.display_name,
         state_json = excluded.state_json,
         updated_at = now()`,
      [identity.sub, email.slice(0, 200), name.slice(0, 120), encoded],
    );
    return NextResponse.json(
      { ok: true },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Couldn’t save the account." },
      { status: 500, headers: { "cache-control": "private, no-store" } },
    );
  }
}
