"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { IconDownload, IconExternal, IconPlusSquare, IconShare } from "@/components/Icons";
import {
  APP_FILES,
  RELEASES_PAGE,
  chromeIntentUrl,
  detectInAppBrowser,
  detectPlatform,
  iosBrowserName,
  safariUrl,
  downloadUrl,
  fetchLatestRelease,
  formatSize,
  runningInstalled,
  type AppPlatform,
  type InAppBrowser,
  type ReleaseInfo,
} from "@/lib/app-downloads";
import { canPromptInstall, promptInstall, subscribeInstallPrompt } from "@/lib/install-prompt";

const noop = () => () => {};

const ORDER: AppPlatform[] = ["ios", "android", "mac", "windows", "linux"];

const NAMES: Record<AppPlatform, string> = {
  ios: "iPhone & iPad",
  android: "Android",
  mac: "Mac",
  windows: "Windows",
  linux: "Linux",
};

type ReleaseState = { status: "loading" } | { status: "done"; release: ReleaseInfo | null };

/** `bio`: the short link from Instagram and other bios (/get). Same installs, a warmer hello. */
export function DownloadScreen({ bio = false }: { bio?: boolean }) {
  const platform = useSyncExternalStore(noop, detectPlatform, () => null);
  const inApp = useSyncExternalStore(noop, detectInAppBrowser, () => null);
  const installed = useSyncExternalStore(noop, runningInstalled, () => false);
  const canInstall = useSyncExternalStore(subscribeInstallPrompt, canPromptInstall, () => false);
  const [release, setRelease] = useState<ReleaseState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchLatestRelease(controller.signal).then((info) => {
      if (!controller.signal.aborted) setRelease({ status: "done", release: info });
    });
    return () => controller.abort();
  }, []);

  const ordered = platform ? [platform, ...ORDER.filter((p) => p !== platform)] : ORDER;

  return (
    <AppShell>
      <section className="mx-auto w-full max-w-lg">
        <p className="eyebrow">{bio ? "firstoffer · free" : "get the app"}</p>
        <h1 className="page-title mt-2">
          {bio ? (
            <>
              Your first job, <em>one tap away.</em>
            </>
          ) : (
            <>
              Keep it <em>one tap away.</em>
            </>
          )}
        </h1>
        <p className="page-lede mt-3">
          {bio
            ? "Swipe real jobs near you and send a short note in a minute. Free, no card. Install it below, it takes 20 seconds."
            : "Same deck, same saved jobs. It gets its own icon, opens full screen and skips the browser bar."}
        </p>

        {inApp && (platform === "ios" || platform === "android") && !installed && (
          <LeaveInAppBrowser app={inApp} platform={platform} />
        )}

        {installed && (
          <p className="notice mt-6" role="status">
            You’re already using the app. Nothing else to install here.
          </p>
        )}

        <ol className="mt-8 flex flex-col gap-4">
          {ordered.map((p) => (
            <li key={p}>
              <PlatformTicket
                platform={p}
                mine={p === platform}
                canInstall={canInstall}
                release={release}
              />
            </li>
          ))}
        </ol>

        <p className="mt-8 text-sm text-[var(--muted)]">
          {release.status === "done" && release.release?.version
            ? `Desktop and Android apps: ${release.release.version}. `
            : ""}
          All files come from{" "}
          <a className="btn-text text-sm" href={RELEASES_PAGE} target="_blank" rel="noreferrer">
            our GitHub releases
          </a>
          .{" "}
          {bio ? (
            <Link href="/" className="btn-text text-sm">
              Or just use it in the browser
            </Link>
          ) : (
            <Link href="/account" className="btn-text text-sm">
              Back to account
            </Link>
          )}
        </p>
      </section>
    </AppShell>
  );
}

function PlatformTicket({
  platform,
  mine,
  canInstall,
  release,
}: {
  platform: AppPlatform;
  mine: boolean;
  canInstall: boolean;
  release: ReleaseState;
}) {
  return (
    <article className={`app-ticket ${mine ? "is-mine" : ""}`}>
      <header className="app-ticket-head">
        <h2 className="font-display text-[1.45rem] font-bold tracking-[-0.03em]">
          {NAMES[platform]}
        </h2>
        {mine && <span className="app-ticket-stamp">this device</span>}
      </header>
      <div className="app-ticket-body">
        {platform === "ios" ? (
          <IosSteps />
        ) : (
          <FileDownload
            platform={platform}
            mine={mine}
            canInstall={platform === "android" && mine && canInstall}
            release={release}
          />
        )}
      </div>
    </article>
  );
}

function IosSteps() {
  const browser = useSyncExternalStore(noop, iosBrowserName, () => null);
  const notSafari = browser && browser !== "Safari";
  return (
    <>
      <ol className="app-steps">
        <li>
          {notSafari ? (
            <>
              In <b>{browser}</b>, tap <IconShare size={18} className="app-steps-icon" />{" "}
              <b>Share</b> (top right or bottom).
            </>
          ) : (
            <>
              In <b>Safari</b>, tap <IconShare size={18} className="app-steps-icon" />{" "}
              <b>Share</b>. On iOS 26, tap <b>•••</b> first.
            </>
          )}
        </li>
        <li>
          Scroll and tap <IconPlusSquare size={18} className="app-steps-icon" />{" "}
          <b>Add to Home Screen</b>.
        </li>
        <li>
          Keep <b>Open as Web App</b> on, then tap <b>Add</b>. firstoffer is on your Home Screen.
        </li>
      </ol>
      <p className="mt-3 text-sm text-[var(--muted)]">
        No App Store, no account needed. It opens full screen and updates by itself.
      </p>
    </>
  );
}

const IN_APP_MENU: Record<InAppBrowser, string> = {
  Instagram: "tap ••• (top right), then “Open in external browser”",
  Threads: "tap ••• (top right), then “Open in browser”",
  Facebook: "tap ••• (top right), then “Open in external browser”",
  TikTok: "tap ••• (top right), then “Open in browser”",
  Snapchat: "tap ••• (top right), then “Open in browser”",
  LinkedIn: "tap ••• (top right), then “Open in browser”",
  X: "tap the share icon, then “Open in browser”",
};

/**
 * Inside Instagram (or TikTok, Facebook…) the page runs in their mini browser,
 * where iPhones can't add to Home Screen. One tap hands it to Safari or Chrome.
 */
function LeaveInAppBrowser({ app, platform }: { app: InAppBrowser; platform: "ios" | "android" }) {
  const here = typeof window === "undefined" ? "" : window.location.href.split("#")[0];
  const href = here ? (platform === "ios" ? safariUrl(here) : chromeIntentUrl(here)) : "#";
  const target = platform === "ios" ? "Safari" : "Chrome";
  return (
    <div className="leave-in-app mt-6" role="note">
      <p className="font-semibold text-[var(--ink)]">
        You’re in {app}’s built-in browser. Open this page in {target} to install.
      </p>
      <a className="btn-primary mt-3 w-full" href={href}>
        <IconExternal size={18} />
        Open in {target}
      </a>
      <p className="mt-3 text-sm text-[var(--muted)]">Didn’t open? In {app}, {IN_APP_MENU[app]}.</p>
    </div>
  );
}

const FILE_LABEL: Record<keyof typeof APP_FILES, string> = {
  mac: "Download for Mac",
  windows: "Download for Windows",
  android: "Download the APK",
  linux: "Download AppImage",
};

const FILE_NOTE: Record<keyof typeof APP_FILES, React.ReactNode> = {
  mac: (
    <>
      Works on Apple silicon and Intel. Open the .dmg and drag firstoffer into Applications. If
      macOS says it can’t check the app, open <b>System Settings → Privacy &amp; Security</b> and
      click <b>Open Anyway</b>.
    </>
  ),
  windows: (
    <>
      Run the installer. If Windows shows “Windows protected your PC”, click <b>More info</b>, then{" "}
      <b>Run anyway</b>.
    </>
  ),
  android: (
    <>
      Open the file when it finishes. If Android asks, allow installs from your browser, then tap{" "}
      <b>Install</b>.
    </>
  ),
  linux: <>Make it executable (chmod +x), then open it.</>,
};

function FileDownload({
  platform,
  mine,
  canInstall,
  release,
}: {
  platform: keyof typeof APP_FILES;
  mine: boolean;
  canInstall: boolean;
  release: ReleaseState;
}) {
  const file = APP_FILES[platform];
  const size = release.status === "done" ? release.release?.files[file] : undefined;
  // If GitHub can't be reached we still offer the link; if it answered without the file, we don't.
  const available =
    release.status === "loading" || release.release === null || size !== undefined;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {canInstall && (
          <button type="button" className="btn-pop" onClick={() => void promptInstall()}>
            <IconPlusSquare size={18} />
            Install app
          </button>
        )}
        {available ? (
          <a
            className={mine && !canInstall ? "btn-primary" : "btn-ghost"}
            href={downloadUrl(platform)}
            rel="noreferrer"
          >
            <IconDownload size={18} />
            {FILE_LABEL[platform]}
          </a>
        ) : (
          <a className="btn-ghost" href={RELEASES_PAGE} target="_blank" rel="noreferrer">
            Coming in the next release
            <IconExternal size={16} />
          </a>
        )}
        {size !== undefined && (
          <span className="font-mono text-sm text-[var(--muted)]">{formatSize(size)}</span>
        )}
      </div>
      {available && <p className="mt-3 text-sm text-[var(--muted)]">{FILE_NOTE[platform]}</p>}
    </>
  );
}
