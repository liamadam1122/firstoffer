// Records real app footage shot-by-shot with CDP screencast at DPR 3 (sharp for 2.5D zooms).
// Usage: node record.mjs <baseUrl> <outDir> [shot...]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { mockRoutes, seed } from "./mock.mjs";

const BASE = process.argv[2] || "http://localhost:3100";
const OUT = process.argv[3] || "../footage";
const ONLY = process.argv.slice(4);
const FPS = 60;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Finger dot so viewers see the touches.
const FINGER = () => {
  addEventListener("DOMContentLoaded", () => {
    const d = document.createElement("div");
    d.id = "__finger";
    Object.assign(d.style, { position: "fixed", left: "0", top: "0", width: "44px", height: "44px", margin: "-22px 0 0 -22px",
      borderRadius: "50%", background: "rgba(23,48,42,.22)", border: "2px solid rgba(255,255,255,.85)",
      boxShadow: "0 4px 14px rgba(0,0,0,.18)", pointerEvents: "none", zIndex: "2147483647", opacity: "0",
      transition: "opacity .18s, transform .14s", transform: "scale(1)" });
    document.body.appendChild(d);
    window.__finger = (x, y, down, show) => { d.style.left = x + "px"; d.style.top = y + "px"; d.style.opacity = show ? "1" : "0"; d.style.transform = down ? "scale(.78)" : "scale(1)"; };
  });
};

async function finger(p, x, y, down, show = true) { await p.evaluate(([x, y, d, s]) => window.__finger?.(x, y, d, s), [x, y, down, show]); }
async function tap(p, loc) {
  const b = await loc.boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await finger(p, x, y, false); await sleep(260); await finger(p, x, y, true); await p.mouse.move(x, y); await p.mouse.down(); await sleep(110);
  await p.mouse.up(); await finger(p, x, y, false); await sleep(200); await finger(p, x, y, false, false);
}
async function drag(p, x0, y0, dx, dy, ms) {
  await finger(p, x0, y0, false); await sleep(250); await finger(p, x0, y0, true);
  await p.mouse.move(x0, y0); await p.mouse.down();
  const steps = Math.round(ms / 16);
  for (let i = 1; i <= steps; i++) { const t = ease(i / steps); const x = x0 + dx * t, y = y0 + dy * t; await p.mouse.move(x, y); await finger(p, x, y, true); await sleep(16); }
  await p.mouse.up(); await finger(p, x0 + dx, y0 + dy, false, false);
}
async function smoothScroll(p, by, ms) {
  await p.evaluate(([by, ms]) => new Promise((res) => { const s = scrollY, t0 = performance.now();
    const e = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const f = (now) => { const t = Math.min(1, (now - t0) / ms); scrollTo(0, s + by * e(t)); t < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }), [by, ms]);
}

const SHOTS = {
  // Landing hero: hand-drawn underline animates in, then a gentle scroll to the demo deck.
  async hero(p) { await p.goto(BASE + "/"); return async () => { await sleep(2600); await smoothScroll(p, 330, 1800); await sleep(900); }; },
  // Deck: drag-save, drag-skip, button-save, undo.
  async swipe(p) {
    await p.goto(BASE + "/stack"); await p.waitForSelector("text=Write my application"); await sleep(600);
    return async () => {
      await sleep(700);
      await drag(p, 200, 330, 230, 30, 900); await sleep(1100);
      await drag(p, 210, 330, -240, 25, 750); await sleep(1000);
      // Quick flicks through the rest of the deck to show the variety of jobs.
      for (let i = 0; i < 6; i++) { await p.keyboard.press("ArrowRight"); await sleep(560); }
      await sleep(900);
    };
  },
  // Application email gets written for you.
  async email(p) {
    await p.goto(BASE + "/stack"); await p.waitForSelector("text=Write my application"); await sleep(600);
    return async () => {
      await sleep(500); await tap(p, p.getByRole("button", { name: /Write my application/ }));
      await sleep(1500); await smoothScroll(p, 1050, 2600); await sleep(1400);
    };
  },
  async saved(p, ctx) {
    await p.goto(BASE + "/stack"); await p.waitForSelector("text=Write my application"); await sleep(400);
    for (let i = 0; i < 7; i++) { await p.keyboard.press(i === 1 ? "ArrowLeft" : "ArrowRight"); await sleep(650); }
    await p.goto(BASE + "/tracker"); await p.waitForSelector("text=Saved jobs"); await sleep(300); await p.evaluate(() => scrollTo(0, 0));
    await p.goto(BASE + "/stack"); await p.waitForSelector("text=/jobs? left/"); await sleep(500);
    return async () => { await sleep(500); await tap(p, p.getByRole("link", { name: /saved/i }).last()); await sleep(1300); await smoothScroll(p, 420, 1600); await sleep(700); };
  },
};

const b = await chromium.launch();
for (const [name, shot] of Object.entries(SHOTS)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: false, locale: "en-GB", timezoneId: "Europe/Madrid" });
  await seed(ctx); await ctx.addInitScript(FINGER);
  const p = await ctx.newPage(); await mockRoutes(p);
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const run = await shot(p, ctx);
  const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(p); const frames = [];
  cdp.on("Page.screencastFrame", async (f) => { frames.push({ ts: f.metadata.timestamp, data: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 1170, maxHeight: 2532, everyNthFrame: 1 });
  await sleep(400);
  const tStart = Date.now() / 1000;
  await run();
  const tEnd = Date.now() / 1000;
  await cdp.send("Page.stopScreencast");
  // Resample to constant FPS: for each output tick take the latest frame at or before it.
  const n = Math.round((tEnd - tStart) * FPS); let j = 0;
  frames.sort((a, b) => a.ts - b.ts);
  for (let i = 0; i < n; i++) {
    const t = tStart + i / FPS; while (j + 1 < frames.length && frames[j + 1].ts <= t) j++;
    fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, "0")}.jpg`), Buffer.from(frames[j].data, "base64"));
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "f%05d.jpg"),
    "-vf", "scale=1170:2532:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-crf", "12", "-preset", "slow", path.join(OUT, `${name}.mp4`)]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${name}: ${(tEnd - tStart).toFixed(2)}s, ${frames.length} source frames (${(frames.length / (tEnd - tStart)).toFixed(1)} fps captured)`, errs.length ? "ERRORS: " + errs.join(" | ") : "");
  await ctx.close();
}
await b.close();
