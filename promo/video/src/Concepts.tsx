// Three short concept Reels for the Instagram A/B test (2026-12-12).
// A: group-chat skit. B: original mascot "Offi". C: Spanish kinetic typography.
// Voices: Kokoro (Apache-2.0) run locally; mixes built by promo/concepts/mix.py.
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "./fonts";
import rmsB from "../public/concepts/B_rms.json";

const INK = "#17302a";
const PAPER = "#f3efe6";
const POP = "#ee7a3a";
const FPS = 60;
const s2f = (s: number) => Math.round(s * FPS);
const mono: React.CSSProperties = { fontFamily: "IBM Plex Mono", fontWeight: 600 };

function useSpring(at: number, cfg = { damping: 14, stiffness: 170 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: cfg });
}

/* ---------- shared bits ---------- */

function Paper({ dots = true }: { dots?: boolean }) {
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {dots && (
        <AbsoluteFill
          style={{
            backgroundImage: "radial-gradient(rgba(23,48,42,.14) 2.2px, transparent 2.6px)",
            backgroundSize: "46px 46px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 45%, #000 20%, transparent 85%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 45%, #000 20%, transparent 85%)",
          }}
        />
      )}
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: 0.28, mixBlendMode: "multiply" }}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" seed={4} /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0.55 0" /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
}

function Label({ text, color = "rgba(23,48,42,.55)" }: { text: string; color?: string }) {
  return <div style={{ ...mono, position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", fontSize: 24, letterSpacing: "0.18em", color }}>{text}</div>;
}

/** Flat phone showing a footage clip. */
function Phone({ src, start, w = 520, rot = 0, x = 540, y = 960, scale = 1 }: { src: string; start: number; w?: number; rot?: number; x?: number; y?: number; scale?: number }) {
  const h = w * (2532 / 1170);
  const bez = w * 0.035;
  return (
    <div style={{ position: "absolute", left: x - w / 2 - bez, top: y - h / 2 - bez, width: w + bez * 2, height: h + bez * 2, borderRadius: w * 0.14, background: "#0f1714", padding: bez, transform: `rotate(${rot}deg) scale(${scale})`, boxShadow: "0 40px 80px rgba(23,48,42,.35)" }}>
      <div style={{ width: w, height: h, borderRadius: w * 0.11, overflow: "hidden", background: PAPER }}>
        <OffthreadVideo src={staticFile(`footage/${src}.mp4`)} startFrom={s2f(start)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    </div>
  );
}

function Logo({ size = 168, at = 0 }: { size?: number; at?: number }) {
  const a = useSpring(at, { damping: 13, stiffness: 150 });
  return (
    <div style={{ fontFamily: "Fraunces", fontWeight: 700, fontSize: size, letterSpacing: "-0.04em", color: INK, transform: `translateY(${(1 - a) * 90}px) scale(${0.85 + 0.15 * a})`, opacity: Math.min(1, a * 1.5) }}>
      first
      <span style={{ display: "inline-block", marginLeft: "0.12em", transform: `rotate(${interpolate(a, [0, 1], [-22, -3])}deg)`, borderRadius: "0.22em", border: `0.06em solid ${INK}`, background: POP, padding: "0 0.16em 0.04em", boxShadow: `0 0.07em 0 ${INK}` }}>offer</span>
    </div>
  );
}

const chip: React.CSSProperties = { whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 14, background: "#fffdf7", border: `3px solid ${INK}`, borderRadius: 999, padding: "16px 30px", fontFamily: "Manrope", fontWeight: 700, fontSize: 36, color: INK, boxShadow: `0 6px 0 ${INK}` };

function EndCard({ line1, line2, free, bio }: { line1: string; line2: string; free: string; bio: string }) {
  const b = useSpring(18, { damping: 16, stiffness: 140 });
  const c = useSpring(34, { damping: 16, stiffness: 140 });
  return (
    <AbsoluteFill>
      <Paper />
      <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center" }}>
        <Logo at={4} />
        <div style={{ fontFamily: "Fraunces", fontWeight: 600, fontSize: 64, color: INK, lineHeight: 1.12, marginTop: 40, transform: `translateY(${(1 - b) * 50}px)`, opacity: b }}>
          {line1}
          <br />
          <span style={{ fontStyle: "italic", color: POP }}>{line2}</span>
        </div>
        <div style={{ marginTop: 50, opacity: c, transform: `translateY(${(1 - c) * 40}px)` }}><span style={chip}>{free}</span></div>
        <div style={{ ...mono, marginTop: 34, fontSize: 30, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(23,48,42,.6)", opacity: c }}>{bio}</div>
      </div>
    </AbsoluteFill>
  );
}

/* ---------- A: group chat skit ---------- */

type Msg = { at: number; me: boolean; text?: string; video?: { src: string; start: number } };
const MSGS_EN: Msg[] = [
  { at: 0.5, me: false, text: "where are you even finding all these jobs?" },
  { at: 3.0, me: true, text: "this app. it shows first jobs near you" },
  { at: 5.4, me: true, video: { src: "swipe", start: 1.0 }, text: "swipe right and it writes the email for you" },
  { at: 8.0, me: false, text: "wait. send it. right now 😭" },
];
const MSGS_ES: Msg[] = [
  { at: 0.5, me: false, text: "¿pero de dónde sacas tantas ofertas?" },
  { at: 3.0, me: true, text: "de esta app. te enseña trabajos cerca de ti" },
  { at: 5.7, me: true, video: { src: "swipe", start: 1.0 }, text: "deslizas a la derecha y te escribe el email" },
  { at: 8.5, me: false, text: "espera. mándamelo. ya 😭" },
];
const msgH = (m: Msg) => (m.video ? 860 : m.text && m.text.length > 30 ? 200 : 130);

function Typing({ me }: { me: boolean }) {
  const f = useCurrentFrame();
  return (
    <div style={{ alignSelf: me ? "flex-end" : "flex-start", background: me ? POP : "#e6e0d2", borderRadius: 44, padding: "30px 36px", display: "flex", gap: 14 }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: me ? "#fff" : INK, opacity: 0.35 + 0.65 * Math.max(0, Math.sin((f / 6) - i * 0.9)) }} />
      ))}
    </div>
  );
}

function Bubble({ m }: { m: Msg }) {
  const f = useCurrentFrame();
  const s = useSpring(s2f(m.at), { damping: 12, stiffness: 200 });
  return (
    <div style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: 760, transform: `scale(${0.6 + 0.4 * s})`, transformOrigin: m.me ? "100% 100%" : "0% 100%", opacity: Math.min(1, s * 2) }}>
      {m.video && (
        <div style={{ width: 400, height: 400 * (2532 / 1170) * 0.76, borderRadius: 40, overflow: "hidden", border: `6px solid ${POP}`, marginBottom: 12, marginLeft: "auto", background: PAPER }}>
          <Sequence from={s2f(m.at)} layout="none"><OffthreadVideo src={staticFile(`footage/${m.video.src}.mp4`)} startFrom={s2f(m.video.start)} muted style={{ width: "100%", objectFit: "cover", objectPosition: "top" }} /></Sequence>
        </div>
      )}
      {m.text && (
        <div style={{ background: m.me ? POP : "#e6e0d2", color: m.me ? "#fff" : INK, borderRadius: 44, borderBottomRightRadius: m.me ? 12 : 44, borderBottomLeftRadius: m.me ? 44 : 12, padding: "28px 38px", fontFamily: "Manrope", fontWeight: 700, fontSize: 50, lineHeight: 1.18 }}>{m.text}</div>
      )}
    </div>
  );
}

export const ChatSkit: React.FC<{ es?: boolean }> = ({ es = false }) => {
  const f = useCurrentFrame();
  const END = s2f(es ? 10.1 : 9.6);
  const MSGS = es ? MSGS_ES : MSGS_EN;
  return (
    <AbsoluteFill style={{ background: "#fbf8f1" }}>
      <Audio src={staticFile(es ? "concepts/D.wav" : "concepts/A.wav")} />
      <Label text={es ? "SKETCH · APP REAL · EMPLEOS DE EJEMPLO" : "SKIT · REAL APP · EXAMPLE LISTINGS"} />
      {/* header */}
      <div style={{ position: "absolute", top: 130, left: 0, right: 0, height: 170, borderBottom: "2px solid rgba(23,48,42,.1)", display: "flex", alignItems: "center", gap: 26, padding: "0 60px" }}>
        <div style={{ width: 96, height: 96, borderRadius: 48, background: "#d9e7df", display: "grid", placeItems: "center", fontFamily: "Fraunces", fontWeight: 700, fontSize: 48, color: INK }}>M</div>
        <div>
          <div style={{ fontFamily: "Manrope", fontWeight: 800, fontSize: 46, color: INK }}>{es ? "lucía 🌻" : "maya 🌻"}</div>
          <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 30, color: "rgba(23,48,42,.5)" }}>{es ? "en línea" : "online"}</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 50, right: 50, bottom: 140, top: 320, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", gap: 26 }}>
          {MSGS.map((m, i) => {
            const show = f >= s2f(m.at);
            const typing = !show && f >= s2f(m.at) - 26 && f > 4;
            if (!show && !typing) return null;
            return <React.Fragment key={i}>{show ? <Bubble m={m} /> : <Typing me={m.me} />}</React.Fragment>;
          })}
        </div>
      </div>
      {/* input bar */}
      <div style={{ position: "absolute", left: 50, right: 50, bottom: 40, height: 84, borderRadius: 42, border: "2px solid rgba(23,48,42,.15)", fontFamily: "Manrope", fontSize: 34, color: "rgba(23,48,42,.35)", display: "flex", alignItems: "center", paddingLeft: 36 }}>{es ? "mensaje…" : "message…"}</div>
      <Sequence from={END}>
        <EndCardWipe>
          {es ? <EndCard line1="Tu primer trabajo," line2="a la vuelta de la esquina." free="Gratis · sin tarjeta" bio="link en la bio" /> : <EndCard line1="Your first job is" line2="around the corner." free="Free · no card, no catch" bio="link in bio" />}
        </EndCardWipe>
      </Sequence>
    </AbsoluteFill>
  );
};

function EndCardWipe({ children }: { children: React.ReactNode }) {
  const s = useSpring(0, { damping: 20, stiffness: 120 });
  return <AbsoluteFill style={{ clipPath: `circle(${s * 120}% at 50% 100%)` }}>{children}</AbsoluteFill>;
}

/* ---------- B: Offi the mascot ---------- */

const OFFI_LINES: { at: number; dur: number; words: string[]; pop?: number }[] = [
  { at: 0.4, dur: 1.2, words: ["Hi!", "I'm", "Offi."], pop: 2 },
  { at: 1.8, dur: 1.9, words: ["I", "find", "first", "jobs", "near", "you."], pop: 2 },
  { at: 4.0, dur: 2.1, words: ["You", "swipe", "right.", "I", "write", "the", "email."], pop: 6 },
  { at: 6.3, dur: 1.9, words: ["You", "just", "hit", "send.", "Easy."], pop: 4 },
];

function Offi({ size = 1, wink = false }: { size?: number; wink?: boolean }) {
  const f = useCurrentFrame();
  const r = rmsB[Math.min(rmsB.length - 1, f)] ?? 0;
  const blink = f % 150 > 142 || wink;
  const look = Math.sin(f / 40) * 8;
  const bob = Math.sin(f / 9) * 6 * (0.4 + r);
  const mouth = 8 + r * 64;
  const arm = Math.sin(f / 7) * 18 * (0.3 + r);
  return (
    <svg width={520 * size} height={640 * size} viewBox="0 0 520 640" style={{ overflow: "visible", transform: `translateY(${-bob}px) scaleY(${1 + r * 0.05})`, transformOrigin: "50% 100%" }}>
      {/* arms */}
      <path d={`M60 360 Q 0 ${330 - arm} 10 ${270 - arm}`} stroke={INK} strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d={`M460 360 Q 520 ${330 + arm} 510 ${270 + arm}`} stroke={INK} strokeWidth="16" fill="none" strokeLinecap="round" />
      {/* legs */}
      <path d="M190 560 L 180 620 L 150 620" stroke={INK} strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M330 560 L 340 620 L 370 620" stroke={INK} strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* body: a job card */}
      <rect x="60" y="80" width="400" height="500" rx="60" fill={INK} transform="translate(0 14)" />
      <rect x="60" y="80" width="400" height="500" rx="60" fill={POP} stroke={INK} strokeWidth="12" />
      <rect x="60" y="80" width="400" height="140" rx="60" fill="#fbe2d0" stroke={INK} strokeWidth="12" />
      <rect x="66" y="170" width="388" height="50" fill="#fbe2d0" />
      <line x1="60" y1="220" x2="460" y2="220" stroke={INK} strokeWidth="12" strokeDasharray="22 14" />
      <text x="260" y="170" textAnchor="middle" fontFamily="IBM Plex Mono" fontWeight="600" fontSize="44" fill={INK}>0.6 km</text>
      {/* eyes */}
      {[190, 330].map((x, i) => (
        <g key={x}>
          {blink && (!wink || i === 1) ? (
            <path d={`M${x - 34} 320 Q ${x} 344 ${x + 34} 320`} stroke={INK} strokeWidth="12" fill="none" strokeLinecap="round" />
          ) : (
            <>
              <ellipse cx={x} cy="320" rx="40" ry="48" fill="#fffdf7" stroke={INK} strokeWidth="10" />
              <circle cx={x + look} cy="326" r="18" fill={INK} />
              <circle cx={x + look + 6} cy="318" r="6" fill="#fff" />
            </>
          )}
        </g>
      ))}
      {/* cheeks + mouth */}
      <ellipse cx="140" cy="400" rx="26" ry="14" fill="#f6b48c" />
      <ellipse cx="380" cy="400" rx="26" ry="14" fill="#f6b48c" />
      <path d={`M220 400 Q 260 ${400 + mouth} 300 400 Z`} fill={INK} stroke={INK} strokeWidth="10" strokeLinejoin="round" />
    </svg>
  );
}

function WordCaption({ words, at, popIdx, y = 1560, size = 92 }: { words: string[]; at: number; popIdx?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = s2f(at);
  return (
    <div style={{ position: "absolute", top: y, left: 60, right: 60, textAlign: "center", fontFamily: "Fraunces", fontWeight: 700, fontSize: size, lineHeight: 1.08, color: INK }}>
      {words.map((w, i) => {
        const s = spring({ frame: f - start - i * 7, fps, config: { damping: 12, stiffness: 220 } });
        const pop = popIdx !== undefined && i >= popIdx;
        return (
          <span key={i} style={{ display: "inline-block", marginRight: "0.25em", transform: `translateY(${(1 - s) * 40}px) scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 2), color: pop ? POP : INK, fontStyle: pop ? "italic" : "normal" }}>{w}</span>
        );
      })}
    </div>
  );
}

const MINI = [
  { t: "Café · 0.6 km", x: 180, y: 430, r: -8, d: 0 },
  { t: "Shop · 1.8 km", x: 880, y: 560, r: 7, d: 10 },
  { t: "Hotel · 1.1 km", x: 210, y: 1180, r: 6, d: 20 },
];

export const OffiReel: React.FC = () => {
  const f = useCurrentFrame();
  const END = s2f(8.3);
  const toSide = useSpring(s2f(3.9), { damping: 18, stiffness: 120 });
  const back = useSpring(s2f(6.2), { damping: 18, stiffness: 120 });
  const side = toSide * (1 - back);
  const phoneIn = side;
  const line = [...OFFI_LINES].reverse().find((l) => f >= s2f(l.at) - 2);
  const sent = useSpring(s2f(7.15), { damping: 10, stiffness: 220 });
  return (
    <AbsoluteFill>
      <Audio src={staticFile("concepts/B.wav")} />
      <Paper />
      <Label text="REAL APP · EXAMPLE LISTINGS" />
      {/* job chips orbiting while Offi talks about jobs */}
      {f > s2f(1.9) && f < s2f(4.1) && MINI.map((m) => {
        const s = spring({ frame: f - s2f(2.0) - m.d, fps: FPS, config: { damping: 11, stiffness: 180 } });
        const out = spring({ frame: f - s2f(3.85), fps: FPS, config: { damping: 20, stiffness: 160 } });
        return (
          <div key={m.t} style={{ position: "absolute", left: m.x, top: m.y + Math.sin(f / 13 + m.d) * 10, transform: `translate(-50%,-50%) rotate(${m.r}deg) scale(${s * (1 - out)})` }}>
            <span style={chip}>{m.t}</span>
          </div>
        );
      })}
      {/* phone slides in for the swipe/email lines */}
      {phoneIn > 0.01 && (
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${(1 - phoneIn) * 700}px)` }}>
          <Sequence from={s2f(3.9)} layout="none">
            {f < s2f(5.6) ? <Phone src="swipe" start={0.7} w={440} rot={4} x={700} y={820} /> : <Phone src="email" start={0.0} w={440} rot={4} x={700} y={820} />}
          </Sequence>
        </div>
      )}
      <div style={{ position: "absolute", left: interpolate(side, [0, 1], [540, 250]), top: interpolate(side, [0, 1], [880, 1040]), transform: `translate(-50%,-50%) scale(${interpolate(side, [0, 1], [1, 0.62])})` }}>
        <Offi wink={f > s2f(7.4) && f < s2f(7.9)} />
      </div>
      {f >= s2f(1.0) && f < s2f(3.9) && (
        <div style={{ position: "absolute", left: 540, top: 470, transform: `translate(-50%,-50%) rotate(-4deg) scale(${useSpringVal(f, s2f(1.0))})` }}><span style={{ ...chip, background: POP }}><span style={mono}>hi, i'm offi</span></span></div>
      )}
      {f >= s2f(7.15) && f < END && (
        <div style={{ position: "absolute", left: 540, top: 470, transform: `translate(-50%,-50%) rotate(-8deg) scale(${sent})`, ...mono, fontSize: 110, color: POP, border: `10px solid ${POP}`, borderRadius: 24, padding: "4px 36px", background: "rgba(255,253,247,.9)" }}>SENT ✓</div>
      )}
      {line && f < END && <WordCaption key={line.at} words={line.words} at={line.at} popIdx={line.pop} />}
      <Sequence from={END}>
        <EndCardWipe>
          <EndCard line1="Your first job is" line2="around the corner." free="Free · no card, no catch" bio="link in bio" />
          <div style={{ position: "absolute", left: 540, top: 1500, transform: "translate(-50%,-50%)" }}><Offi size={0.55} /></div>
        </EndCardWipe>
      </Sequence>
    </AbsoluteFill>
  );
};

function useSpringVal(f: number, at: number) {
  return spring({ frame: f - at, fps: FPS, config: { damping: 11, stiffness: 200 } });
}

/* ---------- C: Spanish kinetic typography ---------- */

type Beat = { from: number; to: number; bg: string; fg: string; words: { t: string; at: number; pop?: boolean }[]; phone?: { src: string; start: number; rot: number }; size?: number };
const BEATS: Beat[] = [
  { from: 0, to: 2.25, bg: INK, fg: PAPER, words: [{ t: "¿Buscas tu", at: 0.3 }, { t: "primer trabajo?", at: 0.95, pop: true }], size: 150 },
  { from: 2.25, to: 2.98, bg: POP, fg: INK, words: [{ t: "Cafeterías.", at: 2.3 }], phone: { src: "swipe", start: 0.7, rot: -6 } },
  { from: 2.98, to: 3.5, bg: PAPER, fg: INK, words: [{ t: "Tiendas.", at: 3.0 }], phone: { src: "swipe", start: 6.3, rot: 5 } },
  { from: 3.5, to: 4.0, bg: INK, fg: PAPER, words: [{ t: "Hoteles.", at: 3.5 }], phone: { src: "swipe", start: 7.15, rot: -4 } },
  { from: 4.0, to: 4.95, bg: POP, fg: INK, words: [{ t: "Cerca", at: 4.0 }, { t: "de ti.", at: 4.3, pop: true }], size: 200 },
  { from: 4.95, to: 6.1, bg: PAPER, fg: INK, words: [{ t: "Desliza,", at: 5.0 }, { t: "guarda,", at: 5.55, pop: true }], phone: { src: "swipe", start: 1.0, rot: 0 } },
  { from: 6.1, to: 7.6, bg: INK, fg: PAPER, words: [{ t: "y te escribe", at: 6.15 }, { t: "el email.", at: 6.7, pop: true }], phone: { src: "email", start: 0.6, rot: 0 } },
];

function BeatView({ b }: { b: Beat }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hasPhone = !!b.phone;
  const zoom = interpolate(f, [s2f(b.from), s2f(b.to)], [1.06, 1.0]);
  return (
    <AbsoluteFill style={{ background: b.bg, transform: `scale(${zoom})` }}>
      {b.phone && (
        <Sequence from={s2f(b.from)} layout="none">
          <Phone src={b.phone.src} start={b.phone.start} w={hasPhone && b.words.length > 1 ? 470 : 520} rot={b.phone.rot} x={540} y={1180} />
        </Sequence>
      )}
      <div style={{ position: "absolute", top: hasPhone ? 190 : 640, left: 50, right: 50, textAlign: "center" }}>
        {b.words.map((w, i) => {
          const s = spring({ frame: f - s2f(w.at), fps, config: { damping: 13, stiffness: 260 } });
          if (f < s2f(w.at)) return null;
          return (
            <div key={i} style={{ fontFamily: "Fraunces", fontWeight: 800, fontSize: b.size ?? (hasPhone ? 128 : 170), lineHeight: 1.02, letterSpacing: "-0.03em", color: w.pop ? POP === b.bg ? PAPER : POP : b.fg, fontStyle: w.pop ? "italic" : "normal", transform: `scale(${interpolate(s, [0, 1], [1.7, 1])})`, opacity: Math.min(1, s * 3) }}>{w.t}</div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

export const KineticES: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const b = BEATS.find((x) => t >= x.from && t < x.to);
  const dark = b && b.bg === INK;
  return (
    <AbsoluteFill>
      <Audio src={staticFile("concepts/C.wav")} />
      {b && <BeatView b={b} />}
      {b && <Label text="APP REAL · EMPLEOS DE EJEMPLO" color={dark ? "rgba(243,239,230,.6)" : "rgba(23,48,42,.55)"} />}
      <Sequence from={s2f(7.6)}>
        <EndCard line1="Tu primer trabajo," line2="a la vuelta de la esquina." free="Gratis · sin tarjeta" bio="link en la bio" />
      </Sequence>
    </AbsoluteFill>
  );
};
