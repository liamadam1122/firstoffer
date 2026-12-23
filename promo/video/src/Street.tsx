// Format 2 (liam 2026-12-20 "really mix up the ideas"): fake street interview, "¿cuál fue tu primer trabajo?".
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import rmsSI from "../public/concepts/SI_rms.json";
import { Teen, Phone, Chip, Style } from "./Story";
import "./fonts";

const FPS = 60;
const s2f = (s: number) => Math.round(s * FPS);
const INK = "#17302a";
const POP = "#ee7a3a";
const PAPER = "#f3efe6";
const sp = (f: number, at: number, d = 13, k = 200) => spring({ frame: f - at, fps: FPS, config: { damping: d, stiffness: k } });

// interviewer lines (off camera): mouth of the person on screen stays shut
const ASK: [number, number][] = [[0.15, 1.95], [9.75, 10.42], [15.0, 15.95]];
type Cut = { from: number; to: number; name: string; st: Style; sky: string; wall: string; tag?: string };
const CUTS: Cut[] = [
  { from: 0, to: 2.0, name: "", st: { hair: "#2a1a12", hoodie: "#e0b43c", short: true, cap: "#2f4a8a" }, sky: "#bfe0f0", wall: "#e8cfa9" },
  { from: 2.0, to: 4.4, name: "Marc, 17", st: { hair: "#2a1a12", hoodie: "#e0b43c", short: true, cap: "#2f4a8a", skin: "#d9a07a" }, sky: "#bfe0f0", wall: "#e8cfa9", tag: "💸 3€/hora" },
  { from: 4.4, to: 7.25, name: "Paula, 18", st: { hair: "#8a4a22", hoodie: "#c85a7c", glasses: true }, sky: "#f6d6c2", wall: "#cfd9c4", tag: "👶 niñera" },
  { from: 7.25, to: 9.75, name: "Iker, 16", st: { hair: "#111", hoodie: "#3d3d4a", short: true, skin: "#b9805c", earrings: false }, sky: "#d6d2ee", wall: "#e9c4b8", tag: "🤷 ninguno" },
  { from: 9.75, to: 17.6, name: "Nora, 17", st: { hair: "#e3b45a", hoodie: "#5d8f7c" }, sky: "#c6e7df", wall: "#f0d6a8", tag: "🍦 heladería" },
];
const SUBS: [number, number, string][] = [
  [0.15, 1.95, "¿cuál fue tu primer trabajo? 🎤"],
  [2.05, 4.3, "repartir folletos. 3€ la hora"],
  [4.45, 7.15, "cuidar al hijo de mi vecina. lloré yo más que él"],
  [7.3, 9.65, "todavía ninguno. no sé ni dónde buscar"],
  [9.75, 10.42, "¿y tú?"],
  [10.45, 12.6, "en una heladería, este verano"],
  [12.6, 14.95, "lo encontré en firstoffer y me escribió el email"],
  [15.0, 15.95, "¿firstoffer?"],
  [16.0, 17.5, "sí. es gratis. búscalo"],
];

function Street({ c, f }: { c: Cut; f: number }) {
  const pan = (f - s2f(c.from)) * 0.35;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${c.sky} 0%, ${c.sky} 45%, #fff 46%)` }}>
      {/* blurred street: shop fronts */}
      <div style={{ position: "absolute", left: -200 - pan, top: 330, display: "flex", gap: 40, filter: "blur(5px)" }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{ width: 360, height: 900, background: i % 2 ? c.wall : "#fff6ea", borderRadius: "30px 30px 0 0", position: "relative" }}>
            <div style={{ position: "absolute", left: 40, right: 40, top: 80, height: 70, borderRadius: 14, background: ["#ee7a3a", "#5d8f7c", "#2f4a8a", "#c85a7c"][i % 4], opacity: 0.85 }} />
            <div style={{ position: "absolute", left: 40, right: 40, top: 200, height: 330, borderRadius: 18, background: "rgba(40,70,90,.25)" }} />
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 380, background: "#cfc6b8", filter: "blur(3px)" }} />
    </AbsoluteFill>
  );
}

function Mic({ f }: { f: number }) {
  const wob = Math.sin(f / 11) * 3;
  return (
    <div style={{ position: "absolute", right: 70, top: 1250 + wob, transform: "rotate(-30deg)", transformOrigin: "50% 100%" }}>
      <div style={{ width: 150, height: 150, borderRadius: 99, background: "radial-gradient(circle at 40% 35%, #555 0%, #222 70%)", margin: "0 auto" }} />
      <div style={{ width: 120, height: 86, background: POP, border: `5px solid ${INK}`, borderRadius: 14, margin: "-14px auto 0", display: "grid", placeItems: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 54, color: "#fff" }}>1ª</div>
      <div style={{ width: 54, height: 560, background: "linear-gradient(90deg,#1a1a1a,#444,#1a1a1a)", margin: "0 auto", borderRadius: 10 }} />
    </div>
  );
}

export const StreetInterview: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const asking = ASK.some(([a, b]) => t >= a && t < b);
  const level = asking ? 0 : rmsSI[Math.min(rmsSI.length - 1, f)] ?? 0;
  const c = CUTS.find((x) => t >= x.from && t < x.to) ?? CUTS[CUTS.length - 1];
  const ci = CUTS.indexOf(c);
  const cutIn = sp(f, s2f(c.from), 16, 260);
  const zoom = 1 + (t - c.from) * 0.012;
  const nora = ci === 4;
  const phoneOn = nora && t >= 12.3 && t < 15.0;
  const pa = phoneOn ? sp(f, s2f(12.3), 14, 170) : 0;
  const mood = nora && t >= 15.95 ? "happy" : ci === 3 ? "talk" : t >= 15 && t < 16 ? "wow" : "talk";
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const endAt = s2f(17.6);
  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <Audio src={staticFile("concepts/SI.wav")} />
      <AbsoluteFill style={{ transform: `scale(${zoom * (0.94 + 0.06 * cutIn)})` }}>
        <Street c={c} f={f} />
        <div style={{ position: "absolute", left: phoneOn ? interpolate(pa, [0, 1], [160, -60]) : 160, top: 640 }}>
          <Teen f={f + ci * 97} level={level} mood={mood} look={phoneOn ? 1 : ci === 3 ? -0.6 : 0} st={c.st} />
        </div>
        {phoneOn && (
          <div style={{ position: "absolute", left: 640, top: interpolate(pa, [0, 1], [1950, 700]), transform: `rotate(${interpolate(pa, [0, 1], [14, 5])}deg)` }}>
            <Phone w={360}>
              <Sequence from={s2f(12.3)}>
                <OffthreadVideo src={staticFile("footage/email.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Sequence>
            </Phone>
            <div style={{ position: "absolute", left: -70, top: 560 }}><Chip f={f} at={s2f(13.4)} text="✉️ email escrito" /></div>
          </div>
        )}
        {!phoneOn && <Mic f={f} />}
      </AbsoluteFill>
      {/* hook title */}
      {t < 2.0 && (
        <div style={{ position: "absolute", top: 250, left: 50, right: 50, textAlign: "center", transform: `scale(${0.7 + 0.3 * sp(f, 0, 11, 240)})` }}>
          <span style={{ fontFamily: "Fraunces", fontWeight: 800, fontSize: 96, lineHeight: 1.3, color: INK, background: "#fff", padding: "14px 26px", borderRadius: 18, border: `5px solid ${INK}`, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>¿tu primer<br />trabajo? 🎤</span>
        </div>
      )}
      {/* labels */}
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 24, letterSpacing: "0.18em", color: "rgba(23,48,42,.6)" }}>ENTREVISTA DE EJEMPLO · APP REAL</div>
      <div style={{ position: "absolute", top: 120, left: 60 }}>
        <span style={{ fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 34, background: "#d33", color: "#fff", padding: "6px 16px", borderRadius: 10, opacity: Math.floor(f / 30) % 2 ? 1 : 0.75 }}>● REC</span>
      </div>
      {c.name && (
        <div style={{ position: "absolute", top: 560, left: 60, display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-start" }}>
          <Chip f={f} at={s2f(c.from) + 6} text={c.name} size={40} bg={INK} color={PAPER} />
          {c.tag && <Chip f={f} at={s2f(c.from) + 30} text={c.tag} size={34} bg={POP} color="#fff" />}
        </div>
      )}
      {/* progress: 4 people */}
      <div style={{ position: "absolute", top: 128, right: 60, display: "flex", gap: 10 }}>
        {[1, 2, 3, 4].map((i) => <div key={i} style={{ width: 46, height: 12, borderRadius: 6, background: i <= ci ? POP : "rgba(23,48,42,.2)" }} />)}
      </div>
      {sub && f < endAt && (
        <div style={{ position: "absolute", bottom: 210, left: 50, right: 50, textAlign: "center" }}>
          <span style={{ background: ASK.some(([a, b]) => sub[0] >= a && sub[0] < b) ? INK : "#fff", color: ASK.some(([a, b]) => sub[0] >= a && sub[0] < b) ? PAPER : "#111", fontFamily: "Manrope", fontWeight: 800, fontSize: 50, lineHeight: 1.45, padding: "6px 18px", borderRadius: 12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{sub[2]}</span>
        </div>
      )}
      {f >= endAt && (
        <AbsoluteFill style={{ background: PAPER, clipPath: `circle(${sp(f, endAt, 20, 120) * 120}% at 50% 100%)`, display: "grid", placeItems: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "Fraunces", fontWeight: 700, fontSize: 150, letterSpacing: "-0.04em", color: INK }}>
              first<span style={{ display: "inline-block", marginLeft: "0.12em", transform: "rotate(-3deg)", borderRadius: "0.22em", border: `0.06em solid ${INK}`, background: POP, padding: "0 0.16em 0.04em" }}>offer</span>
            </div>
            <div style={{ marginTop: 50 }}><Chip f={f} at={endAt + 20} text="Gratis · sin tarjeta" size={40} /></div>
            <div style={{ marginTop: 30, fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 30, letterSpacing: "0.14em", color: "rgba(23,48,42,.6)" }}>LINK EN LA BIO</div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
