import { NextResponse } from "next/server";
import { NO_STORE } from "@/lib/auth/responses";
import { sameOrigin, sessionUser } from "@/lib/auth/session";
import { SYNC_MAX_BYTES } from "@/lib/sync-blob";
import { deleteSync, readSync, syncConfigured, writeSync } from "@/lib/sync-store";

/**
 * Device sync for the signed-in account. Only ever reads or writes the copy
 * that belongs to the session's own uid; there is no way to name another one.
 */

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function GET(req: Request) {
  if (!syncConfigured()) return json({ configured: false });
  const user = sessionUser(req);
  if (!user) return json({ configured: true, error: "Sign in to sync." }, 401);
  try {
    const saved = await readSync(user.uid);
    return json({ configured: true, blob: saved?.blob ?? null, savedAt: saved?.savedAt ?? null });
  } catch {
    return json({ configured: true, error: "Sync is unavailable right now." }, 503);
  }
}

export async function PUT(req: Request) {
  if (!syncConfigured()) return json({ configured: false });
  if (!sameOrigin(req)) return json({ error: "Wrong origin." }, 403);
  const user = sessionUser(req);
  if (!user) return json({ configured: true, error: "Sign in to sync." }, 401);
  const text = await req.text();
  if (text.length > SYNC_MAX_BYTES) return json({ error: "Too big to sync." }, 413);
  let body: { blob?: unknown };
  try {
    body = JSON.parse(text) as { blob?: unknown };
  } catch {
    return json({ error: "Bad data." }, 400);
  }
  const blob = body.blob;
  if (!blob || typeof blob !== "object" || (blob as { v?: unknown }).v !== 1) {
    return json({ error: "Bad data." }, 400);
  }
  try {
    const savedAt = await writeSync(user.uid, blob);
    return json({ configured: true, savedAt });
  } catch {
    return json({ configured: true, error: "Sync is unavailable right now." }, 503);
  }
}

/** "Delete my synced data": removes the account's copy. This device keeps its own. */
export async function DELETE(req: Request) {
  if (!syncConfigured()) return json({ configured: false });
  if (!sameOrigin(req)) return json({ error: "Wrong origin." }, 403);
  const user = sessionUser(req);
  if (!user) return json({ configured: true, error: "Sign in to sync." }, 401);
  try {
    await deleteSync(user.uid);
    return json({ configured: true, deleted: true });
  } catch {
    return json({ configured: true, error: "Sync is unavailable right now." }, 503);
  }
}
