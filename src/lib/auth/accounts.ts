import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { redis, redisConfigured } from "@/lib/redis";
import type { SessionUser } from "./session";

/**
 * firstoffer's own email + password accounts.
 *
 * Passwords are never stored: only a salted scrypt hash (the same family of
 * slow hash that password managers use), in Upstash Redis. Records are keyed
 * by a hash of the email, so the store never lists addresses in its keys.
 */

const PREFIX = "fo:acct:v1";
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;
const KEYLEN = 32;
/** After this many wrong passwords for one email, wait LOCK_S before trying again. */
const MAX_FAILS = 8;
const LOCK_S = 15 * 60;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export type StoredAccount = {
  uid: string;
  email: string;
  name: string;
  hash: string;
  createdAt: string;
  passwordChangedAt?: string;
};

export function accountsConfigured(): boolean {
  return redisConfigured();
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

export function normalizeName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80) return null;
  return name;
}

export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string" || password.length < PASSWORD_MIN) {
    return `Pick a password with at least ${PASSWORD_MIN} characters.`;
  }
  if (password.length > PASSWORD_MAX) return `Keep the password under ${PASSWORD_MAX} characters.`;
  return null;
}

function scrypt(password: string, salt: Buffer, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, KEYLEN, opts, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** "scrypt$N$r$p$salt$hash", base64url. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT);
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (![N, r, p].every((n) => Number.isInteger(n) && n > 0) || N > 1 << 17) return false;
  const salt = Buffer.from(parts[4], "base64url");
  const want = Buffer.from(parts[5], "base64url");
  const got = await scrypt(password, salt, { N, r, p, maxmem: SCRYPT.maxmem });
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Spent on unknown emails too, so response time doesn't reveal who has an account. */
let dummyHash: Promise<string> | null = null;
function dummy(): Promise<string> {
  dummyHash ??= hashPassword(randomBytes(12).toString("base64url"));
  return dummyHash;
}

function emailKey(kind: "user" | "fails", email: string): string {
  const h = createHash("sha256").update(`firstoffer-account\u0000${email}`).digest("hex");
  return `${PREFIX}:${kind}:${h}`;
}

export function sessionUserFor(account: StoredAccount): SessionUser {
  return { uid: account.uid, email: account.email, name: account.name, picture: null, provider: "password" };
}

function parse(raw: unknown): StoredAccount | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const a = JSON.parse(raw) as StoredAccount;
    return a && typeof a.uid === "string" && typeof a.hash === "string" && typeof a.email === "string" ? a : null;
  } catch {
    return null;
  }
}

export async function findAccount(email: string): Promise<StoredAccount | null> {
  return parse(await redis(["GET", emailKey("user", email)]));
}

/** Creates the account, or returns null if that email already has one. */
export async function createAccount(email: string, name: string, password: string): Promise<StoredAccount | null> {
  const account: StoredAccount = {
    uid: `u_${randomBytes(15).toString("base64url")}`,
    email,
    name,
    hash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  // NX: two sign-ups racing for one email can't both win.
  const ok = await redis(["SET", emailKey("user", email), JSON.stringify(account), "NX"]);
  return ok === "OK" ? account : null;
}

export type SignInResult =
  | { ok: true; account: StoredAccount }
  | { ok: false; reason: "wrong" | "locked" };

export async function checkSignIn(email: string, password: string): Promise<SignInResult> {
  const fails = Number(await redis(["GET", emailKey("fails", email)])) || 0;
  if (fails >= MAX_FAILS) return { ok: false, reason: "locked" };
  const account = await findAccount(email);
  const good = await verifyPassword(password, account?.hash ?? (await dummy()));
  if (account && good) {
    if (fails) await redis(["DEL", emailKey("fails", email)]);
    return { ok: true, account };
  }
  const key = emailKey("fails", email);
  const n = Number(await redis(["INCR", key])) || 1;
  if (n === 1) await redis(["EXPIRE", key, LOCK_S]);
  return { ok: false, reason: n >= MAX_FAILS ? "locked" : "wrong" };
}

/** The stored account behind a session, checked against its uid. */
export async function accountForSession(user: SessionUser): Promise<StoredAccount | null> {
  const account = await findAccount(user.email);
  return account && account.uid === user.uid ? account : null;
}

export async function changePassword(account: StoredAccount, next: string): Promise<void> {
  const updated: StoredAccount = {
    ...account,
    hash: await hashPassword(next),
    passwordChangedAt: new Date().toISOString(),
  };
  await redis(["SET", emailKey("user", account.email), JSON.stringify(updated)]);
}

export async function deleteAccount(account: StoredAccount): Promise<void> {
  await redis(["DEL", emailKey("user", account.email), emailKey("fails", account.email)]);
}
