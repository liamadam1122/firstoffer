// Trend-format Reels with firstoffer as the subject (2026-12-12).
// TierList: "ranking first jobs" tier board. Study: "a study I just made up". MoneyTaps: "where did your money come from" taps.
// NotesFix: problem-solution, struggling to write the email in a notes app, then the app drafts it.
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "./fonts";

const INK = "#17302a";
const PAPER = "#f3efe6";
const POP = "#ee7a3a";
const MINT = "#dcebe3";
const FPS = 60;
const s2f = (s: number) => Math.round(s * FPS);
const mono: React.CSSProperties = { fontFamily: "IBM Plex Mono", fontWeight: 600 };

function sp(f: number, at: number, damping = 13, stiffness = 200) {
  return spring({ frame: f - at, fps: FPS, config: { damping, stiffness } });
}

function Label({ text, color = "rgba(23,48,42,.55)", top = 70 }: { text: string; color?: string; top?: number }) {
  return <div style={{ ...mono, position: "absolute", top, left: 0, right: 0, textAlign: "center", fontSize: 24, letterSpacing: "0.18em", color }}>{text}</div>;
}

/** Job card drawn in the app's style. */
function JobCard({ place, role, meta, w = 300 }: { place: string; role: string; meta: string; w?: number }) {
  const k = w / 300;
  return (
    <div style={{ width: w, borderRadius: 22 * k, border: `${3 * k}px solid ${INK}`, background: "#fffdf7", overflow: "hidden", boxShadow: `0 ${6 * k}px 0 ${INK}` }}>
      <div style={{ background: MINT, padding: `${14 * k}px ${18 * k}px`, borderBottom: `${3 * k}px dashed ${INK}` }}>
        <div style={{ ...mono, fontSize: 15 * k, color: "rgba(23,48,42,.6)" }}>{meta}</div>
        <div style={{ fontFamily: "Fraunces", fontWeight: 700, fontSize: 34 * k, color: INK, lineHeight: 1.05 }}>{place}</div>
      </div>
      <div style={{ padding: `${12 * k}px ${18 * k}px`, fontFamily: "Manrope", fontWeight: 700, fontSize: 21 * k, color: INK }}>{role}</div>
    </div>
  );
}

function Logo({ size = 150, f, at }: { size?: number; f: number; at: number }) {
  const a = sp(f, at, 13, 150);
  return (
    <div style={{ fontFamily: "Fraunces", fontWeight: 700, fontSize: size, letterSpacing: "-0.04em", color: INK, transform: `translateY(${(1 - a) * 80}px) scale(${0.85 + 0.15 * a})`, opacity: Math.min(1, a * 1.5), display: "inline-block" }}>
      first
      <span style={{ display: "inline-block", marginLeft: "0.12em", transform: `rotate(${interpolate(a, [0, 1], [-22, -3])}deg)`, borderRadius: "0.22em", border: `0.06em solid ${INK}`, background: POP, padding: "0 0.16em 0.04em", boxShadow: `0 0.07em 0 ${INK}` }}>offer</span>
    </div>
  );
}

function EndCard({ from, sub = "Free · no card, no catch", note = "link in bio" }: { from: number; sub?: string; note?: string }) {
  const f = useCurrentFrame();
  const r = sp(f, from, 20, 120);
  if (f < from) return null;
  const c = sp(f, from + 26, 16, 140);
  return (
    <AbsoluteFill style={{ background: PAPER, clipPath: `circle(${r * 120}% at 50% 100%)` }}>
      <div style={{ position: "absolute", top: 700, left: 0, right: 0, textAlign: "center" }}>
        <Logo f={f} at={from + 6} />
        <div style={{ marginTop: 56, opacity: c, transform: `translateY(${(1 - c) * 40}px)` }}>
          <span style={{ whiteSpace: "nowrap", display: "inline-block", background: "#fffdf7", border: `3px solid ${INK}`, borderRadius: 999, padding: "16px 30px", fontFamily: "Manrope", fontWeight: 700, fontSize: 38, color: INK, boxShadow: `0 6px 0 ${INK}` }}>{sub}</span>
        </div>
        <div style={{ ...mono, marginTop: 34, fontSize: 30, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(23,48,42,.6)", opacity: c }}>{note}</div>
      </div>
    </AbsoluteFill>
  );
}

/** Social-style caption box (white box, black text), the way people type text on Reels. */
function TextBox({ lines, size = 54, f, at }: { lines: string[]; size?: number; f: number; at: number }) {
  const a = sp(f, at, 15, 220);
  if (f < at) return null;
  return (
    <div style={{ textAlign: "center", transform: `scale(${0.9 + 0.1 * a})`, opacity: Math.min(1, a * 2) }}>
      {lines.map((l, i) => (
        <div key={i}><span style={{ display: "inline", background: "#fff", color: "#111", fontFamily: "Manrope", fontWeight: 800, fontSize: size, lineHeight: 1.42, padding: "4px 16px", borderRadius: 10, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{l}</span></div>
      ))}
    </div>
  );
}

/* ---------- 1. Tier list ---------- */

const TIERS = [
  { t: "S", c: "#ee7a3a" },
  { t: "A", c: "#f2a65e" },
  { t: "B", c: "#e8cf7d" },
  { t: "C", c: "#b9c9b2" },
];
const DROPS = [
  { at: 4.3, tier: 0, slot: 0, place: "Cine Avenida", role: "Cinema usher", meta: "GRAN VÍA", quip: "free movies 🍿" },
  { at: 6.0, tier: 1, slot: 0, place: "Café Brasa", role: "Weekend barista", meta: "MALASAÑA", quip: "free coffee ☕" },
  { at: 8.15, tier: 1, slot: 1, place: "Campamento", role: "Summer camp", meta: "SIERRA", quip: "outside all day ☀️" },
  { at: 10.55, tier: 2, slot: 0, place: "Moda Norte", role: "Shop assistant", meta: "CHAMBERÍ", quip: "staff discount 🛍️" },
  { at: 12.6, tier: 3, slot: 0, place: "Rueda Express", role: "Bike delivery", meta: "LAVAPIÉS", quip: "in the rain? 🌧️" },
];
const PREVIEW = [2.5, 4.8, 6.5, 8.65, 11.05];

const DROPS_ES = [
  { ...DROPS[0], role: "Acomodador de cine", quip: "pelis gratis 🍿" },
  { ...DROPS[1], role: "Barista de finde", quip: "café gratis ☕" },
  { ...DROPS[2], role: "Monitor de campamento", quip: "todo el día fuera ☀️" },
  { ...DROPS[3], role: "Dependienta", quip: "¡descuentos! 🛍️" },
  { ...DROPS[4], role: "Reparto en bici", quip: "¿con lluvia? 🌧️" },
];

export const TierList: React.FC<{ es?: boolean }> = ({ es = false }) => {
  const f = useCurrentFrame();
  const DROPS_ = es ? DROPS_ES : DROPS;
  const t = f / FPS;
  const rowH = 250, top = 470;
  const current = DROPS_.findIndex((d, i) => t >= PREVIEW[i] && t < d.at + 0.05);
  return (
    <AbsoluteFill style={{ background: "#14211d" }}>
      <Audio src={staticFile(es ? "concepts/TES.wav" : "concepts/T.wav")} />
      <Label text={es ? "EMPLEOS DE EJEMPLO" : "EXAMPLE LISTINGS"} color="rgba(243,239,230,.5)" />
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 84, color: PAPER, lineHeight: 1.0, transform: `scale(${0.9 + 0.1 * sp(f, 8)})` }}>
        {es ? "ranking de trabajos" : "ranking first jobs"}<br /><span style={{ color: POP, fontStyle: "italic" }}>{es ? "que puedes tener con 16" : "you can get at 16"}</span>
      </div>
      {TIERS.map((tr, i) => (
        <div key={tr.t} style={{ position: "absolute", left: 40, right: 40, top: top + i * (rowH + 14), height: rowH, display: "flex", borderRadius: 18, overflow: "hidden", background: "rgba(243,239,230,.07)", transform: `translateX(${(1 - sp(f, 10 + i * 6)) * -1100}px)` }}>
          <div style={{ width: 170, background: tr.c, display: "grid", placeItems: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 130, color: INK }}>{tr.t}</div>
        </div>
      ))}
      {DROPS_.map((d, i) => {
        const appear = s2f(PREVIEW[i]);
        if (f < appear) return null;
        const land = sp(f, s2f(d.at), 11, 260);
        const hover = f < s2f(d.at);
        const tx = 250 + d.slot * 400;
        const ty = top + d.tier * (rowH + 14) + 24;
        const x = hover ? 540 - 190 : interpolate(land, [0, 1], [540 - 190, tx]);
        const y = hover ? 1660 : interpolate(land, [0, 1], [1660, ty]);
        const s = hover ? 1.25 * sp(f, appear, 12, 220) : interpolate(land, [0, 1], [1.25, 1]);
        const rot = hover ? Math.sin(f / 9) * 3 : interpolate(land, [0, 1], [4, 0]);
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, transform: `scale(${s}) rotate(${rot}deg)`, transformOrigin: "50% 50%" }}>
            <JobCard place={d.place} role={d.role} meta={d.meta} w={340} />
          </div>
        );
      })}
      {current >= 0 && (
        <div style={{ position: "absolute", top: 1880 - 70, left: 0, right: 0, textAlign: "center" }} />
      )}
      {current >= 0 && (
        <div style={{ position: "absolute", top: 1600, left: 600, transform: `rotate(-4deg) scale(${sp(f, s2f(PREVIEW[current]) + 20, 11, 220)})` }}>
          <span style={{ whiteSpace: "nowrap", background: POP, color: "#fff", fontFamily: "Manrope", fontWeight: 800, fontSize: 40, padding: "12px 24px", borderRadius: 14, border: `3px solid ${INK}` }}>{DROPS_[current].quip}</span>
        </div>
      )}
      {t >= 13.1 && (
        <div style={{ position: "absolute", top: 1640, left: 0, right: 0, textAlign: "center", opacity: sp(f, s2f(13.1)) }}>
          <TextBox f={f} at={s2f(13.1)} lines={[es ? "búscalos cerca de ti 👇" : "find them near you 👇"]} size={56} />
        </div>
      )}
      <EndCard from={s2f(15.5)} {...(es ? { sub: "Gratis · sin tarjeta", note: "link en la bio" } : {})} />
    </AbsoluteFill>
  );
};

/* ---------- 2. A study I just made up ---------- */

export const Study: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#0f1714" }}>
      <Audio src={staticFile("concepts/S.wav")} />
      <AbsoluteFill style={{ transform: `scale(${interpolate(f, [0, 530], [1.18, 1.05])}) translateY(${interpolate(f, [0, 530], [60, -40])}px)` }}>
        <OffthreadVideo src={staticFile("footage/email.mp4")} startFrom={s2f(1.4)} muted style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "rgba(0,0,0,.28)" }} />
      <Label text="REAL APP · EXAMPLE LISTING" color="rgba(255,255,255,.75)" top={60} />
      <div style={{ position: "absolute", top: 300, left: 60, right: 60 }}>
        <TextBox f={f} at={4} size={58} lines={["teens who send their first", "job application before", "January are 87% more likely", "to be the main character"]} />
      </div>
      <div style={{ position: "absolute", top: 760, left: 60, right: 60 }}>
        <TextBox f={f} at={s2f(6.7)} size={40} lines={["according to a study I just made up"]} />
      </div>
      <EndCard from={s2f(8.8)} sub="It writes the email for you. Free." />
    </AbsoluteFill>
  );
};

/* ---------- 3. Where my money came from (taps) ---------- */

const TAPS = [
  { at: 2.9, place: "Café Brasa", role: "Weekend barista", meta: "SAT–SUN MORNINGS" },
  { at: 3.9, place: "Cine Avenida", role: "Cinema usher", meta: "FRI + SAT NIGHTS" },
  { at: 4.9, place: "Moda Norte", role: "Shop assistant", meta: "SATURDAYS" },
  { at: 5.9, place: "Hostal Lumbre", role: "Reception helper", meta: "WEEKEND MORNINGS" },
  { at: 6.9, place: "Campamento", role: "Summer camp", meta: "JULY" },
];

function Terminal({ f, tapAt }: { f: number; tapAt: number }) {
  const ok = f >= s2f(tapAt) && f < s2f(tapAt) + 40;
  return (
    <div style={{ position: "absolute", left: 540 - 230, top: 1180, width: 460, height: 560, borderRadius: 56, background: "#222a27", boxShadow: "0 40px 80px rgba(0,0,0,.35), inset 0 0 0 6px #343d39" }}>
      <div style={{ margin: "48px auto 0", width: 360, height: 200, borderRadius: 22, background: ok ? "#2e7d54" : "#0c1210", display: "grid", placeItems: "center", color: "#e9fff3", fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 44 }}>{ok ? "✓ SAVED" : "TAP"}</div>
      <svg width="140" height="140" viewBox="0 0 24 24" style={{ display: "block", margin: "50px auto 0", opacity: 0.6 }} fill="none" stroke="#e9fff3" strokeWidth="1.6" strokeLinecap="round"><path d="M8.5 8.5a5 5 0 0 1 0 7" /><path d="M12 6a8.5 8.5 0 0 1 0 12" /><path d="M15.5 3.5a12 12 0 0 1 0 17" /></svg>
    </div>
  );
}

export const MoneyTaps: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const idx = TAPS.findIndex((x, i) => t >= x.at - 0.75 && (i === TAPS.length - 1 ? t < 8.4 : t < TAPS[i + 1].at - 0.75));
  const last = [...TAPS].reverse().find((x) => t >= x.at - 0.75) ?? TAPS[0];
  return (
    <AbsoluteFill style={{ background: "#7a1f1f" }}>
      <Audio src={staticFile("concepts/M.wav")} />
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.12) 3px, transparent 3.5px)", backgroundSize: "60px 60px", backgroundPosition: `0 ${f * 1.2}px` }} />
      <Label text="EXAMPLE LISTINGS" color="rgba(255,255,255,.6)" />
      <div style={{ position: "absolute", top: 180, left: 60, right: 60 }}>
        <TextBox f={f} at={4} size={56} lines={["how to pay for everyone's", "christmas gifts at 16 🎄"]} />
      </div>
      {idx >= 0 && (() => {
        const tap = TAPS[idx];
        const start = s2f(tap.at - 0.75);
        const into = sp(f, start, 14, 200);
        const hit = sp(f, s2f(tap.at) - 8, 10, 300);
        const away = sp(f, s2f(tap.at) + 14, 18, 200);
        const y = interpolate(into, [0, 1], [1900, 720]) + hit * 360 - away * 1400;
        return (
          <div key={idx} style={{ position: "absolute", left: 540 - 220, top: y, transform: `rotate(${(1 - into) * 12 - away * 10}deg)`, zIndex: 3 }}>
            <JobCard place={tap.place} role={tap.role} meta={tap.meta} w={440} />
          </div>
        );
      })()}
      <Terminal f={f} tapAt={last.at} />
      <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", ...mono, fontSize: 34, color: "rgba(255,255,255,.85)" }}>{t > 2.2 && t < 8.4 ? `${Math.min(5, TAPS.filter((x) => t >= x.at).length)} / 5 jobs saved` : ""}</div>
      <EndCard from={s2f(8.4)} sub="Find first jobs near you. Free." />
    </AbsoluteFill>
  );
};

/* ---------- 4. Notes app problem → solution ---------- */

const DRAFT1 = "Dear Sir or Madam, I am writing to express my sincere interest in the position of";
const DRAFT2 = "hiii so i'm 16 and i really need a job lol";

function typed(text: string, f: number, from: number, to: number, delFrom?: number, delTo?: number) {
  let n = Math.round(interpolate(f, [s2f(from), s2f(to)], [0, text.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  if (delFrom !== undefined && delTo !== undefined && f >= s2f(delFrom)) n = Math.round(interpolate(f, [s2f(delFrom), s2f(delTo)], [text.length, 0], { extrapolateRight: "clamp" }));
  return text.slice(0, n);
}

export const NotesFix: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const caret = Math.floor(f / 30) % 2 === 0;
  const body = t < 3.65 ? typed(DRAFT1, f, 0.6, 2.9, 3.0, 3.6) : typed(DRAFT2, f, 3.9, 5.4, 5.5, 5.95);
  const solved = t >= 6.9;
  const tilt = sp(f, s2f(6.9), 16, 140);
  return (
    <AbsoluteFill style={{ background: "#fbf7ea" }}>
      <Audio src={staticFile("concepts/N.wav")} />
      {!solved && (
        <AbsoluteFill>
          <div style={{ position: "absolute", top: 150, left: 70, right: 70, display: "flex", justifyContent: "space-between", fontFamily: "Manrope", fontWeight: 700, fontSize: 38, color: "#c58a1a" }}>
            <span>‹ All notes</span><span>Done</span>
          </div>
          <div style={{ position: "absolute", top: 250, left: 70, ...mono, fontSize: 26, color: "rgba(0,0,0,.35)" }}>Today 23:47</div>
          <div style={{ position: "absolute", top: 310, left: 70, right: 70, fontFamily: "Manrope", fontWeight: 800, fontSize: 64, color: "#111" }}>job application (FINAL)</div>
          <div style={{ position: "absolute", top: 430, left: 70, right: 70, fontFamily: "Manrope", fontWeight: 500, fontSize: 50, lineHeight: 1.35, color: "#222" }}>
            {body}<span style={{ display: "inline-block", width: 4, height: 58, background: "#c58a1a", marginLeft: 3, verticalAlign: "-10px", opacity: caret ? 1 : 0 }} />
          </div>
          <div style={{ position: "absolute", top: 1180, left: 60, right: 60 }}>
            <TextBox f={f} at={6} size={52} lines={["me trying to write my first", "job application for 2 hours"]} />
          </div>
          {t >= 6.1 && (
            <div style={{ position: "absolute", top: 1480, left: 0, right: 0, textAlign: "center", fontFamily: "Fraunces", fontStyle: "italic", fontWeight: 700, fontSize: 130, color: POP, transform: `scale(${sp(f, s2f(6.1), 10, 220)})` }}>or…</div>
          )}
        </AbsoluteFill>
      )}
      {solved && (
        <AbsoluteFill style={{ background: PAPER }}>
          <Label text="REAL APP · EXAMPLE LISTING" />
          <div style={{ position: "absolute", top: 150, left: 60, right: 60 }}>
            <TextBox f={f} at={s2f(7.0)} size={54} lines={["tap once. it writes it for you."]} />
          </div>
          <div style={{ position: "absolute", left: 540 - 260 - 18, top: 330, width: 520 + 36, height: 520 * 2.164 + 36, borderRadius: 74, background: "#0f1714", padding: 18, transform: `perspective(2000px) rotateX(${(1 - tilt) * 25}deg) translateY(${(1 - tilt) * 400}px)`, boxShadow: "0 40px 80px rgba(23,48,42,.35)" }}>
            <div style={{ width: 520, height: 520 * 2.164, borderRadius: 58, overflow: "hidden" }}>
              <Sequence from={s2f(6.9)} layout="none">
                <OffthreadVideo src={staticFile("footage/email.mp4")} startFrom={s2f(0.3)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Sequence>
            </div>
          </div>
          {t >= 8.2 && (
            <div style={{ position: "absolute", left: 120, top: 560, transform: `rotate(-6deg) scale(${sp(f, s2f(8.2), 10, 240)})`, whiteSpace: "nowrap", background: "#fffdf7", border: `3px solid ${INK}`, borderRadius: 999, padding: "14px 28px", fontFamily: "Manrope", fontWeight: 800, fontSize: 40, color: INK, boxShadow: `0 6px 0 ${INK}` }}>✓ Draft ready</div>
          )}
        </AbsoluteFill>
      )}
      <EndCard from={s2f(10.3)} />
    </AbsoluteFill>
  );
};

/* ---------- 5. Countdown: first jobs ranked worst to best ---------- */

const COUNT = [
  { n: 5, at: 2.95, place: "Rueda Express", role: "Bike delivery", meta: "LAVAPIÉS", quip: "in the rain? 🌧️", c: "#b9c9b2" },
  { n: 4, at: 5.45, place: "Moda Norte", role: "Shop assistant", meta: "CHAMBERÍ", quip: "staff discount 🛍️", c: "#e8cf7d" },
  { n: 3, at: 8.15, place: "Campamento", role: "Summer camp", meta: "SIERRA", quip: "outside all day ☀️", c: "#f2c38e" },
  { n: 2, at: 10.55, place: "Café Brasa", role: "Weekend barista", meta: "MALASAÑA", quip: "free coffee ☕", c: "#f2a65e" },
  { n: 1, at: 13.55, place: "Cine Avenida", role: "Cinema usher", meta: "GRAN VÍA", quip: "free movies 🍿", c: "#ee7a3a" },
];

const COUNT_ES = [
  { ...COUNT[0], role: "Reparto en bici", quip: "¿con lluvia? 🌧️" },
  { ...COUNT[1], role: "Dependienta", quip: "¡descuentos! 🛍️" },
  { ...COUNT[2], role: "Monitor de campamento", quip: "todo el día fuera ☀️" },
  { ...COUNT[3], role: "Barista de finde", quip: "café gratis ☕" },
  { ...COUNT[4], role: "Acomodador de cine", quip: "pelis gratis 🍿" },
];

export const Countdown: React.FC<{ es?: boolean }> = ({ es = false }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const COUNT_ = es ? COUNT_ES : COUNT;
  const cur = [...COUNT_].reverse().find((x) => t >= x.at);
  return (
    <AbsoluteFill style={{ background: "#14211d" }}>
      <Audio src={staticFile(es ? "concepts/CDES.wav" : "concepts/CD.wav")} />
      <Label text={es ? "EMPLEOS DE EJEMPLO" : "EXAMPLE LISTINGS"} color="rgba(243,239,230,.5)" />
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 84, color: PAPER, lineHeight: 1.0, transform: `scale(${0.9 + 0.1 * sp(f, 4)})` }}>
        {es ? "trabajos con 16" : "first jobs at 16"}<br /><span style={{ color: POP, fontStyle: "italic" }}>{es ? "del peor al mejor" : "ranked worst → best"}</span>
      </div>
      {!cur && (
        <>
          <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 420, lineHeight: 1, color: POP, transform: `scale(${(0.6 + 0.4 * sp(f, 2, 9, 200)) * (1 + 0.04 * Math.sin(f / 6))}) rotate(${Math.sin(f / 11) * 4}deg)` }}>#?</div>
          <div style={{ position: "absolute", top: 1080, left: 60, right: 60 }}><TextBox f={f} at={30} size={58} lines={[es ? "¿adivinas el #1? 👀" : "guess what's #1 👀"]} /></div>
        </>
      )}
      {cur && (() => {
        const a = sp(f, s2f(cur.at), 10, 240);
        const b = sp(f, s2f(cur.at) + 12, 12, 200);
        const big = cur.n === 1;
        return (
          <>
            <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: big ? 460 : 400, lineHeight: 1, color: cur.c, transform: `scale(${interpolate(a, [0, 1], [2.2, 1])})`, opacity: Math.min(1, a * 2) }}>
              #{cur.n}
            </div>
            <div style={{ position: "absolute", top: 1010, left: 540 - 230, transform: `translateY(${(1 - b) * 500}px) rotate(${interpolate(b, [0, 1], [8, -2])}deg)` }}>
              <JobCard place={cur.place} role={cur.role} meta={cur.meta} w={460} />
            </div>
            <div style={{ position: "absolute", top: 1430, left: 0, right: 0, textAlign: "center", transform: `rotate(-3deg) scale(${sp(f, s2f(cur.at) + 24, 11, 220)})` }}>
              <span style={{ whiteSpace: "nowrap", background: POP, color: "#fff", fontFamily: "Manrope", fontWeight: 800, fontSize: 52, padding: "14px 30px", borderRadius: 16, border: `3px solid ${INK}` }}>{cur.quip}</span>
            </div>
          </>
        );
      })()}
      <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18 }}>
        {[5, 4, 3, 2, 1].map((n) => {
          const done = COUNT_.find((x) => x.n === n)!;
          const on = t >= done.at;
          return <div key={n} style={{ width: 70, height: 70, borderRadius: 999, display: "grid", placeItems: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 36, background: on ? done.c : "rgba(243,239,230,.08)", color: on ? INK : "rgba(243,239,230,.3)" }}>{n}</div>;
        })}
      </div>
      <EndCard from={s2f(16.5)} {...(es ? { sub: "Gratis · sin tarjeta", note: "link en la bio" } : {})} />
    </AbsoluteFill>
  );
};
