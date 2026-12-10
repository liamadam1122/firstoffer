/** Where the installable apps live and how to tell which one fits this device. */

export const RELEASES_REPO = "liamadam1122/firstoffer";
export const RELEASES_PAGE = `https://github.com/${RELEASES_REPO}/releases/latest`;
const LATEST_API = `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;

/** File names the release workflow uploads. Keep in sync with .github/workflows/apps.yml. */
export const APP_FILES = {
  mac: "firstoffer-mac.dmg",
  windows: "firstoffer-windows-setup.exe",
  android: "firstoffer-android.apk",
  linux: "firstoffer-linux.AppImage",
} as const;

export type AppPlatform = keyof typeof APP_FILES | "ios";

export function downloadUrl(platform: keyof typeof APP_FILES) {
  return `https://github.com/${RELEASES_REPO}/releases/latest/download/${APP_FILES[platform]}`;
}

/**
 * True inside our own app wrappers: the desktop app sets window.__FIRSTOFFER_APP__,
 * the Android app adds "firstofferApp/android" to its user agent.
 */
export function inWrapperApp(): boolean {
  if (typeof window === "undefined") return false;
  const flagged = Boolean((window as Window & { __FIRSTOFFER_APP__?: string }).__FIRSTOFFER_APP__);
  return flagged || /firstofferApp\//.test(navigator.userAgent);
}

/** True when already running as an installed app of any kind. */
export function runningInstalled(): boolean {
  if (typeof window === "undefined") return false;
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(standalone) || inWrapperApp();
}

export function detectPlatform(): AppPlatform | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as a Mac; touch points give it away.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/.test(ua)) return "android";
  if (/Macintosh|Mac OS X/.test(ua)) return "mac";
  if (/Windows/.test(ua)) return "windows";
  if (/Linux|X11/.test(ua)) return "linux";
  return null;
}

export type ReleaseInfo = {
  version: string;
  /** File name -> size in bytes, only for files that are really attached. */
  files: Record<string, number>;
};

/** Reads the latest GitHub release so we only show buttons for files that exist. */
export async function fetchLatestRelease(signal?: AbortSignal): Promise<ReleaseInfo | null> {
  try {
    const res = await fetch(LATEST_API, {
      signal,
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      tag_name?: string;
      assets?: { name: string; size: number }[];
    };
    const files: Record<string, number> = {};
    for (const asset of data.assets ?? []) files[asset.name] = asset.size;
    return { version: data.tag_name ?? "", files };
  } catch {
    return null;
  }
}

export function formatSize(bytes: number) {
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}
