import { lookup } from "node:dns/promises";
import {
  emailsIn,
  pickPublicEmails,
  type AddressHit,
} from "@/lib/public-email";

export type FoundAddress = {
  to: string;
  foundOn: string;
};

const cache = new Map<string, { at: number; hits: FoundAddress[] }>();
const TTL_MS = 10 * 60 * 1000;

const SKIP_HOST =
  /(?:^|\.)(?:linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|youtube\.com|tiktok\.com|google\.com|gstatic\.com|googleapis\.com|doubleclick\.net|smartrecruiters\.com|greenhouse\.io|lever\.co|ashbyhq\.com|cloudfront\.net|sentry\.io|schema\.org|w3\.org|apple\.com|microsoft\.com|gravatar\.com)$/i;

function privateIp(ip: string): boolean {
  const mapped = ip.toLowerCase().startsWith("::ffff:") ? ip.slice(7) : ip;
  const v4 = mapped.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  const n = ip.toLowerCase();
  if (n === "::1" || n === "::") return true;
  if (n.startsWith("fc") || n.startsWith("fd") || n.startsWith("fe80")) return true;
  return false;
}

export async function isPublicHttps(raw: string): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "443") return false;
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return false;
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) {
    return !privateIp(host);
  }
  try {
    const records = await lookup(host, { all: true, verbatim: true });
    if (!records.length) return false;
    return records.every((record) => !privateIp(record.address));
  } catch {
    return false;
  }
}

function slug(company: string): string {
  return company
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
}

function mentions(text: string, company: string): boolean {
  const needle = company.trim().toLowerCase().replace(/\s+/g, " ");
  if (needle.length < 2) return false;
  return text.toLowerCase().replace(/\s+/g, " ").includes(needle);
}

function postingMirrors(sourceUrl: string): string[] {
  let url: URL;
  try {
    url = new URL(sourceUrl);
  } catch {
    return [];
  }
  const host = url.hostname.toLowerCase();
  const gh = url.pathname.match(/^\/([^/]+)\/jobs\/(\d+)/);
  if (gh && host.endsWith("greenhouse.io")) {
    return [`https://boards-api.greenhouse.io/v1/boards/${gh[1]}/jobs/${gh[2]}`];
  }
  const lever = url.pathname.match(/^\/([^/]+)\/([0-9a-f-]{8,})/i);
  if (lever && host.endsWith("lever.co")) {
    return [`https://api.lever.co/v0/postings/${lever[1]}/${lever[2]}`];
  }
  const sr = url.pathname.match(/^\/([^/]+)\/(\d+)/);
  if (sr && host.endsWith("smartrecruiters.com")) {
    return [
      `https://api.smartrecruiters.com/v1/companies/${sr[1]}/postings/${sr[2]}`,
    ];
  }
  return [];
}

function linkScore(url: string): number {
  const path = url.toLowerCase();
  if (/sollic|vacature|career|werkenbij|\/jobs?(?:\/|$|\?)|hiring/.test(path)) return 3;
  if (/contact/.test(path)) return 2;
  if (/\/about(?:\/|$)/.test(path)) return 1;
  return 0;
}

function linksFrom(html: string, base: string): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    try {
      const url = new URL(match[1], base);
      if (url.protocol !== "https:") continue;
      url.hash = "";
      if (SKIP_HOST.test(url.hostname)) continue;
      if (/\.(?:png|jpe?g|gif|svg|webp|css|js|woff2?|pdf|zip)$/i.test(url.pathname)) {
        continue;
      }
      out.push(url.toString());
    } catch {
      // skip a bad href
    }
  }
  return out;
}

async function pull(raw: string, depth = 0): Promise<{ finalUrl: string; text: string } | null> {
  if (depth > 4) return null;
  if (!(await isPublicHttps(raw))) return null;
  let res: Response;
  try {
    res = await fetch(raw, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: "text/html,application/json;q=0.9,*/*;q=0.1",
        "User-Agent": "FirstOffer/0.1 (public contact lookup)",
      },
    });
  } catch {
    return null;
  }
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (!loc) return null;
    try {
      return pull(new URL(loc, raw).toString(), depth + 1);
    } catch {
      return null;
    }
  }
  if (!res.ok || !res.body) return null;
  const type = res.headers.get("content-type") || "";
  if (type && !/text\/|json|xml|html/i.test(type)) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < 1_500_000) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.byteLength;
    }
  } catch {
    return null;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  const text = new TextDecoder().decode(
    chunks.length === 1 ? chunks[0] : concat(chunks, total),
  );
  return { finalUrl: raw, text };
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(Math.min(total, 1_500_000));
  let offset = 0;
  for (const chunk of chunks) {
    const take = Math.min(chunk.byteLength, out.byteLength - offset);
    out.set(chunk.subarray(0, take), offset);
    offset += take;
    if (offset >= out.byteLength) break;
  }
  return out;
}

function addHits(
  hits: AddressHit[],
  text: string,
  foundOn: string,
  onPosting: boolean,
) {
  for (const email of emailsIn(text)) {
    hits.push({ email, foundOn, onPosting });
  }
}

async function loadPages(
  urls: string[],
): Promise<{ finalUrl: string; text: string }[]> {
  const pages = await Promise.all(urls.map((url) => pull(url)));
  const out: { finalUrl: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    if (!page || seen.has(page.finalUrl)) continue;
    seen.add(page.finalUrl);
    out.push(page);
  }
  return out;
}

export async function findPublicEmails(
  sourceUrl: string,
  company: string,
): Promise<FoundAddress[]> {
  const key = `${sourceUrl}\n${company.trim().toLowerCase()}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.hits;

  const companyName = company.trim().slice(0, 80);
  const hits: AddressHit[] = [];
  const posting = await pull(sourceUrl);
  const mirrors = await loadPages(postingMirrors(sourceUrl));
  if (posting) addHits(hits, posting.text, posting.finalUrl, true);
  for (const mirror of mirrors) addHits(hits, mirror.text, mirror.finalUrl, true);

  const companySlug = slug(companyName);
  const seeds = new Set<string>();
  if (companySlug.length >= 4) {
    for (const host of [
      `https://www.${companySlug}.com/`,
      `https://${companySlug}.com/`,
      `https://www.${companySlug}.nl/`,
      `https://${companySlug}.nl/`,
    ]) {
      seeds.add(host);
    }
  }
  const postingLinks = [
    ...(posting ? linksFrom(posting.text, posting.finalUrl) : []),
    ...mirrors.flatMap((mirror) => linksFrom(mirror.text, mirror.finalUrl)),
  ];
  for (const link of postingLinks) {
    try {
      const host = new URL(link).hostname.toLowerCase();
      if (companySlug.length >= 4 && host.replace(/^www\./, "").includes(companySlug)) {
        seeds.add(`https://${host}/`);
      }
    } catch {
      // skip
    }
  }

  const companyPages = (
    await loadPages([...seeds].slice(0, 6))
  ).filter((page) => mentions(page.text, companyName));

  const allowedHosts = new Set(
    companyPages.map((page) => {
      try {
        return new URL(page.finalUrl).hostname.toLowerCase().replace(/^www\./, "");
      } catch {
        return "";
      }
    }),
  );
  const more = new Set<string>();
  const pool = [...(posting ? [posting] : []), ...companyPages];
  for (const page of pool) {
    for (const link of linksFrom(page.text, page.finalUrl)) {
      if (linkScore(link) < 1) continue;
      try {
        const host = new URL(link).hostname.toLowerCase().replace(/^www\./, "");
        const same = [...allowedHosts].some(
          (item) => item && (host === item || host.endsWith(`.${item}`) || item.endsWith(`.${host}`)),
        );
        const named = companySlug.length >= 4 && host.includes(companySlug);
        if (!same && !named) continue;
      } catch {
        continue;
      }
      more.add(link);
    }
  }
  const extra = [...more]
    .sort((a, b) => linkScore(b) - linkScore(a))
    .slice(0, 4);
  const extraPages = await loadPages(extra);

  for (const page of [...companyPages, ...extraPages]) {
    addHits(hits, page.text, page.finalUrl, false);
  }

  const picked = pickPublicEmails(hits)
    .map((hit) => ({
      to: hit.email,
      foundOn: hit.foundOn,
    }))
    .sort((a, b) => hostRank(a, companySlug) - hostRank(b, companySlug));
  cache.set(key, { at: Date.now(), hits: picked });
  return picked;
}

/** Prefer the address on the company site we set out to read. A sibling country site stays behind it. */
function hostRank(item: FoundAddress, companySlug: string): number {
  let foundHost = "";
  try {
    foundHost = new URL(item.foundOn).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    foundHost = "";
  }
  const mailHost = item.to.split("@")[1] ?? "";
  const prefs = [`${companySlug}.nl`, `${companySlug}.com`];
  for (let i = 0; i < prefs.length; i++) {
    const host = prefs[i];
    if (foundHost === host || foundHost.endsWith(`.${host}`) || mailHost === host) return i;
  }
  return prefs.length + 1;
}
