// Story formats with an illustrated person (liam 2026-12-20: "add a person", "really mix up the ideas").
// Lucia: "POV: tengo 16 y quiero mi propio dinero" mini vlog, first job hunt in 24h, using the real app footage.
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import rmsLU from "../public/concepts/LU_rms.json";
import "./fonts";

const FPS = 60;
const s2f = (s: number) => Math.round(s * FPS);
const INK = "#17302a";
const POP = "#ee7a3a";
const PAPER = "#f3efe6";
const sp = (f: number, at: number, damping = 13, stiffness = 200) => spring({ frame: f - at, fps: FPS, config: { damping, stiffness } });

type Mood = "talk" | "happy" | "wow";

/** Illustrated teen (Lucia). Mouth follows voice loudness; blinks; mood changes eyes/brows. */
export type Style = { hair?: string; hoodie?: string; skin?: string; short?: boolean; cap?: string; glasses?: boolean; earrings?: boolean };
export function Teen({ f, level, mood = "talk", look = 0, st = {} }: { f: number; level: number; mood?: Mood; look?: number; st?: Style }) {
  const HAIR = st.hair ?? "#3b2418", HOOD = st.hoodie ?? "#5d8f7c", SKIN = st.skin ?? "#f0bd98";
  const blink = f % 210 > 202 || (f % 470 > 463);
  const open = Math.min(1, level * 1.4);
  const bob = Math.sin(f / 14) * 4 + open * 6;
  const happy = mood === "happy";
  const wow = mood === "wow";
  const eyeY = 365;
  const ex = look * 6;
  return (
    <svg width={760} height={1000} viewBox="0 0 760 1000" style={{ overflow: "visible" }}>
      <g transform={`translate(0 ${bob})`}>
        {/* back hair */}
        {!st.short && <path d="M150 360 C130 170 300 90 390 92 C520 95 640 190 610 380 L640 640 C560 690 220 690 130 640 Z" fill={HAIR} />}
        {/* hoodie */}
        <path d="M120 1000 C120 800 230 700 380 700 C530 700 640 800 640 1000 Z" fill={HOOD} />
        <path d="M300 700 C320 770 440 770 460 700" fill="none" stroke="rgba(0,0,0,.22)" strokeWidth={14} strokeLinecap="round" />
        <line x1={345} y1={745} x2={335} y2={860} stroke={PAPER} strokeWidth={8} strokeLinecap="round" />
        <line x1={415} y1={745} x2={425} y2={860} stroke={PAPER} strokeWidth={8} strokeLinecap="round" />
        {/* neck */}
        <rect x={335} y={590} width={90} height={130} rx={40} fill={SKIN} /><rect x={335} y={590} width={90} height={130} rx={40} fill="#000" opacity={0.08} />
        {/* face */}
        <ellipse cx={380} cy={400} rx={200} ry={225} fill={SKIN} />
        {/* ears + earrings */}
        <ellipse cx={182} cy={410} rx={26} ry={40} fill={SKIN} stroke="rgba(0,0,0,.06)" strokeWidth={6} />
        <ellipse cx={578} cy={410} rx={26} ry={40} fill={SKIN} stroke="rgba(0,0,0,.06)" strokeWidth={6} />
        {st.earrings !== false && !st.short && <><circle cx={180} cy={458} r={9} fill={POP} /><circle cx={580} cy={458} r={9} fill={POP} /></>}
        {/* fringe */}
        {st.short
          ? <path d="M178 360 C160 200 300 150 390 152 C500 155 610 210 584 360 C560 290 520 250 470 240 C400 262 300 250 230 280 C200 300 186 330 178 360 Z" fill={HAIR} />
          : <path d="M180 330 C200 190 330 150 420 160 C530 170 600 250 590 340 C520 270 430 240 330 260 C270 270 220 300 180 330 Z" fill={HAIR} />}
        {st.cap && <g><path d="M165 312 C140 100 620 100 595 312 Z" fill={st.cap} /><path d="M380 290 C470 270 600 270 660 300 C600 318 470 312 380 300 Z" fill={st.cap} stroke="rgba(0,0,0,.25)" strokeWidth={6} /></g>}
        {/* brows */}
        <path d={`M262 ${wow ? 292 : 305} Q300 ${wow ? 272 : 290} 338 ${wow ? 292 : 303}`} stroke={HAIR} strokeWidth={13} fill="none" strokeLinecap="round" />
        <path d={`M422 ${wow ? 292 : 303} Q460 ${wow ? 272 : 290} 498 ${wow ? 292 : 305}`} stroke={HAIR} strokeWidth={13} fill="none" strokeLinecap="round" />
        {/* eyes */}
        {happy ? (
          <>
            <path d={`M268 ${eyeY + 6} Q300 ${eyeY - 26} 332 ${eyeY + 6}`} stroke={INK} strokeWidth={12} fill="none" strokeLinecap="round" />
            <path d={`M428 ${eyeY + 6} Q460 ${eyeY - 26} 492 ${eyeY + 6}`} stroke={INK} strokeWidth={12} fill="none" strokeLinecap="round" />
          </>
        ) : blink ? (
          <>
            <line x1={272} y1={eyeY} x2={328} y2={eyeY} stroke={INK} strokeWidth={10} strokeLinecap="round" />
            <line x1={432} y1={eyeY} x2={488} y2={eyeY} stroke={INK} strokeWidth={10} strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx={300} cy={eyeY} rx={30} ry={wow ? 40 : 34} fill="#fff" />
            <ellipse cx={460} cy={eyeY} rx={30} ry={wow ? 40 : 34} fill="#fff" />
            <circle cx={300 + ex} cy={eyeY + 4} r={19} fill={INK} />
            <circle cx={460 + ex} cy={eyeY + 4} r={19} fill={INK} />
            <circle cx={307 + ex} cy={eyeY - 4} r={6} fill="#fff" />
            <circle cx={467 + ex} cy={eyeY - 4} r={6} fill="#fff" />
          </>
        )}
        {st.glasses && <g fill="none" stroke={INK} strokeWidth={9}><rect x={248} y={325} width={108} height={84} rx={30} /><rect x={404} y={325} width={108} height={84} rx={30} /><line x1={356} y1={360} x2={404} y2={360} /></g>}
        {/* cheeks + freckles */}
        <ellipse cx={252} cy={455} rx={34} ry={20} fill="#ee9a8a" opacity={0.55} />
        <ellipse cx={508} cy={455} rx={34} ry={20} fill="#ee9a8a" opacity={0.55} />
        {[[240, 430], [262, 440], [500, 440], [522, 430]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.5} fill="#b97a5a" />)}
        {/* nose */}
        <path d="M380 395 Q372 440 386 448" stroke="#cf8f6c" strokeWidth={8} fill="none" strokeLinecap="round" />
        {/* mouth */}
        {happy && open < 0.15 ? (
          <path d="M320 500 Q380 560 440 500" stroke={INK} strokeWidth={11} fill="none" strokeLinecap="round" />
        ) : (
          <g>
            <ellipse cx={380} cy={512} rx={wow ? 34 : 46 - open * 8} ry={6 + open * 34 + (wow ? 14 : 0)} fill="#7a2b2b" />
            <ellipse cx={380} cy={512 + 3 + open * 18} rx={24} ry={4 + open * 10} fill="#e86f6f" opacity={open > 0.2 ? 1 : 0} />
          </g>
        )}
      </g>
    </svg>
  );
}

export function Phone({ children, w = 400 }: { children: React.ReactNode; w?: number }) {
  return (
    <div style={{ width: w, height: w * 2.05, borderRadius: w * 0.13, background: "#0d1210", padding: w * 0.035, boxShadow: "0 40px 90px rgba(0,0,0,.35)" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: w * 0.1, overflow: "hidden", background: "#000", position: "relative" }}>{children}</div>
    </div>
  );
}

export function Chip({ text, f, at, bg = "#fff", color = INK, size = 34 }: { text: string; f: number; at: number; bg?: string; color?: string; size?: number }) {
  if (f < at) return null;
  const a = sp(f, at, 12, 220);
  return (
    <span style={{ display: "inline-block", whiteSpace: "nowrap", background: bg, color, fontFamily: "Manrope", fontWeight: 800, fontSize: size, padding: "10px 22px", borderRadius: 14, border: `3px solid ${INK}`, transform: `scale(${0.6 + 0.4 * a})`, opacity: Math.min(1, a * 2) }}>{text}</span>
  );
}

const SUBS: [number, number, string][] = [
  [0.2, 2.7, "tengo 16 y quiero mi propio dinero 💸"],
  [2.9, 5.6, "abro firstoffer → trabajos cerca de mí"],
  [5.7, 7.5, "guardo la cafetería y el cine"],
  [7.6, 10.3, "me escribe el email. solo le doy a enviar"],
  [12.0, 14.3, "¡me llaman para una entrevista! 😭"],
];

export const Lucia: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const level = rmsLU[Math.min(rmsLU.length - 1, f)] ?? 0;
  const phoneIn = t >= 2.75 && t < 10.4;
  const pa = phoneIn ? sp(f, s2f(2.75), 14, 160) : 0;
  const skip = t >= 10.4 && t < 12.0;
  const mood: Mood = t >= 12 ? "happy" : t >= 11.9 ? "wow" : "talk";
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const clock = t < 10.4 ? `09:${String(Math.min(59, Math.floor(t * 1.4))).padStart(2, "0")}` : "10:30";
  const jump = t >= 12 ? Math.abs(Math.sin((t - 12) * 6)) * Math.max(0, 1 - (t - 12) / 1.6) * 60 : 0;
  const endAt = s2f(14.5);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#f6d9b8 0%,#f3c9a4 55%,#e9b892 100%)" }}>
      <Audio src={staticFile("concepts/LU.wav")} />
      {/* room: window + poster + fairy lights */}
      <div style={{ position: "absolute", left: 70, top: 260, width: 330, height: 420, borderRadius: 18, background: "linear-gradient(#9fc6d9,#cfe3ea)", border: "14px solid #fff7ee" }} />
      <div style={{ position: "absolute", right: 80, top: 300, width: 240, height: 320, background: POP, transform: "rotate(4deg)", borderRadius: 10, display: "grid", placeItems: "center", fontFamily: "Fraunces", fontWeight: 800, fontSize: 70, color: "#fff" }}>16</div>
      {Array.from({ length: 11 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 40 + i * 95, top: 215 + Math.sin(i) * 14, width: 20, height: 20, borderRadius: 99, background: ["#ffd36b", "#ff9b6b", "#fff1b0"][i % 3], boxShadow: `0 0 ${18 + 10 * Math.sin(f / 9 + i)}px #ffd36b` }} />
      ))}
      {/* top labels */}
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 24, letterSpacing: "0.18em", color: "rgba(23,48,42,.55)" }}>HISTORIA DE EJEMPLO · APP REAL</div>
      <div style={{ position: "absolute", top: 120, left: 60 }}>
        <span style={{ fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 40, background: INK, color: PAPER, padding: "8px 18px", borderRadius: 12 }}>● {clock}</span>
      </div>
      <div style={{ position: "absolute", top: 118, right: 60 }}><Chip f={f} at={2} text="POV: Lucía, 16" size={38} /></div>
      {/* character */}
      <div style={{ position: "absolute", left: phoneIn ? interpolate(pa, [0, 1], [160, -120]) : 160, top: 700 - jump, transform: `scale(${phoneIn ? interpolate(pa, [0, 1], [1, 0.92]) : 1})`, transformOrigin: "50% 100%" }}>
        <Teen f={f} level={level} mood={mood} look={phoneIn ? 1 : 0} />
      </div>
      {/* phone with real app footage */}
      {phoneIn && (
        <div style={{ position: "absolute", left: 620, top: interpolate(pa, [0, 1], [1950, 640]), transform: `rotate(${interpolate(pa, [0, 1], [14, 4])}deg)` }}>
          <Phone w={400}>
            {t < 7.6 ? (
              <Sequence from={s2f(2.75)}>
                <OffthreadVideo src={staticFile("footage/swipe.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Sequence>
            ) : (
              <Sequence from={s2f(7.6)}>
                <OffthreadVideo src={staticFile("footage/email.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Sequence>
            )}
          </Phone>
          <div style={{ position: "absolute", left: -40, top: 120 }}><Chip f={f} at={s2f(6.3)} text="☕ guardado" bg={POP} color="#fff" /></div>
          <div style={{ position: "absolute", left: -20, top: 220 }}><Chip f={f} at={s2f(6.9)} text="🍿 guardado" bg={POP} color="#fff" /></div>
          <div style={{ position: "absolute", left: -60, top: 620 }}><Chip f={f} at={s2f(8.6)} text="✉️ email listo" /></div>
        </div>
      )}
      {/* time skip */}
      {skip && (
        <AbsoluteFill style={{ background: INK, display: "grid", placeItems: "center", opacity: interpolate(t, [10.4, 10.6, 11.8, 12.0], [0, 1, 1, 0]) }}>
          <div style={{ fontFamily: "Fraunces", fontWeight: 800, fontStyle: "italic", fontSize: 110, color: PAPER, textAlign: "center", lineHeight: 1.05 }}>al día<br />siguiente…</div>
        </AbsoluteFill>
      )}
      {/* notification */}
      {t >= 11.95 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: interpolate(sp(f, s2f(11.95), 13, 220), [0, 1], [-260, 240]), background: "rgba(255,255,255,.96)", borderRadius: 34, padding: "26px 30px", boxShadow: "0 20px 50px rgba(0,0,0,.18)", display: "flex", gap: 22, alignItems: "center" }}>
          <div style={{ width: 84, height: 84, borderRadius: 20, background: "#6b4b3a", display: "grid", placeItems: "center", fontSize: 46 }}>☕</div>
          <div style={{ fontFamily: "Manrope" }}>
            <div style={{ fontWeight: 800, fontSize: 32, color: INK }}>Café Brasa</div>
            <div style={{ fontWeight: 600, fontSize: 28, color: "rgba(23,48,42,.75)" }}>¡Hola Lucía! ¿Te viene bien una entrevista el jueves?</div>
          </div>
        </div>
      )}
      {/* subtitles */}
      {sub && f < endAt && (
        <div style={{ position: "absolute", bottom: 150, left: 50, right: 50, textAlign: "center" }}>
          <span style={{ background: "#fff", color: "#111", fontFamily: "Manrope", fontWeight: 800, fontSize: 50, lineHeight: 1.45, padding: "6px 18px", borderRadius: 12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{sub[2]}</span>
        </div>
      )}
      {/* end card */}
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
