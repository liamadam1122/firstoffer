"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { IconDownload, IconExternal, IconPlusSquare, IconShare } from "@/components/Icons";
import {
  APP_FILES,
  RELEASES_PAGE,
  detectPlatform,
  downloadUrl,
  fetchLatestRelease,
  formatSize,
  runningInstalled,
  type AppPlatform,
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

export function DownloadScreen() {
  const platform = useSyncExternalStore(noop, detectPlatform, () => null);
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
        <p className="eyebrow">get the app</p>
        <h1 className="page-title mt-2">
          Keep it <em>one tap away.</em>
        </h1>
        <p className="page-lede mt-3">
          Same deck, same saved jobs, same plan. It gets its own icon, opens full screen and
          skips the browser bar.
        </p>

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
          <Link href="/account" className="btn-text text-sm">
            Back to account
          </Link>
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
  return (
    <>
      <ol className="app-steps">
        <li>
          Open <b>firstoffer</b> in Safari.
        </li>
        <li>
          Tap <IconShare size={18} className="app-steps-icon" /> <b>Share</b>.
        </li>
        <li>
          Tap <IconPlusSquare size={18} className="app-steps-icon" /> <b>Add to Home Screen</b>,
          then <b>Add</b>.
        </li>
      </ol>
      <p className="mt-3 text-sm text-[var(--muted)]">
        No App Store needed. It updates by itself.
      </p>
    </>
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
