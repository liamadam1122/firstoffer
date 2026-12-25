// Real-people reel (liam 2026-12-25: no more drawn characters; human, polished, strong hook + payoff, real app footage).
// Stock clips: Mixkit free licence (assets.mixkit.co ids 43832, 25575, 8745), cropped to 9:16.
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing } from "remotion";
import "./fonts";

const FPS = 60;
const s2f = (s: number) => Math.round(s * FPS);
const INK = "#17302a";
const POP = "#ee7a3a";
const PAPER = "#f3efe6";
const sp = (f: number, at: number, d = 13, k = 200) => spring({ frame: f - at, fps: FPS, config: { damping: d, stiffness: k } });

// word-timed captions (start, end, text, highlight word index)
const CAP: [number, number, string][] = [
  [0.05, 2.7, "me llamaron para una entrevista. sin experiencia"],
  [2.8, 5.17, "antes: 20 currículums. 0 respuestas"],
  [5.3, 9.1, "luego encontré firstoffer. trabajos cerca de ti"],
  [9.2, 11.1, "deslizas y te escribe el email"],
  [11.3, 12.55, "2 días después…"],
  [13.7, 14.85, "por eso esta cara 😂"],
];
const PUNCH = [0.9, 12.2, 13.65];

function Caption({ t }: { t: number }) {
  const c = CAP.find(([a, b]) => t >= a && t < b + 0.1);
  if (!c) return null;
  const words = c[2].split(" ");
  const k = Math.min(words.length - 1, Math.floor(((t - c[0]) / (c[1] - c[0])) * words.length));
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: t >= 5.2 && t < 11.2 ? 1500 : 1240, textAlign: "center", lineHeight: 1.15 }}>
      {words.map((w, i) => (
        <span key={i} style={{ display: "inline-block", margin: "0 10px", fontFamily: "Manrope", fontWeight: 800, fontSize: 74, color: i === k ? POP : "#fff", opacity: i <= k ? 1 : 0.0, transform: `scale(${i === k ? 1.08 : 1})`, WebkitTextStroke: "10px #111", paintOrder: "stroke fill", textShadow: "0 6px 18px rgba(0,0,0,.55)" }}>{w}</span>
      ))}
    </div>
  );
}

function Clip({ src, from, start, dur }: { src: string; from: number; start: number; dur: number }) {
  return (
    <Sequence from={s2f(from)} durationInFrames={s2f(dur)}>
      <OffthreadVideo src={staticFile(src)} startFrom={Math.round(start * 30)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </Sequence>
  );
}

function Phone3D({ f, t }: { f: number; t: number }) {
  const local = t - 5.2;
  const inA = sp(f, s2f(5.2), 16, 120);
  const ry = interpolate(local, [0, 1.2, 3.9, 4.6, 6], [-38, -16, -8, 14, 8], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const rx = 8 + Math.sin(f / 50) * 2;
  const y = interpolate(inA, [0, 1], [1400, 0]) + Math.sin(f / 35) * 10;
  const W = 520, H = W * 2.164;
  const gloss = 30 + ry * 2.2;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 230, height: 1400, perspective: 2200, display: "flex", justifyContent: "center" }}>
      {/* floor shadow */}
      <div style={{ position: "absolute", top: H + 40, width: W * 0.9, height: 80, borderRadius: "50%", background: "rgba(0,0,0,.45)", filter: "blur(30px)", transform: `translateY(${y * 0.3}px) scaleX(${1 - Math.abs(ry) / 120})` }} />
      <div style={{ position: "relative", width: W, height: H, transformStyle: "preserve-3d", transform: `translateY(${y}px) rotateX(${rx}deg) rotateY(${ry}deg)` }}>
        {/* thickness */}
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", inset: 0, borderRadius: 86, background: i < 2 ? "#2a2f2d" : "#4d5552", transform: `translateZ(${-i * 2.2}px)` }} />
        ))}
        <div style={{ position: "absolute", inset: 0, borderRadius: 86, background: "linear-gradient(135deg,#3a403d,#0e1211 40%,#2b302e)", padding: 18, transform: "translateZ(1px)", boxShadow: "inset 0 0 0 3px rgba(255,255,255,.12)" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 70, overflow: "hidden", background: "#000", position: "relative" }}>
            {t < 9.1 ? (
              <Sequence from={s2f(5.2)}><OffthreadVideo src={staticFile("footage/swipe.mp4")} startFrom={30} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></Sequence>
            ) : (
              <Sequence from={s2f(9.1)}><OffthreadVideo src={staticFile("footage/email.mp4")} startFrom={20} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></Sequence>
            )}
            <div style={{ position: "absolute", top: 18, left: "50%", width: 150, height: 42, marginLeft: -75, borderRadius: 30, background: "#000" }} />
            {/* glass reflection */}
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${115}deg, rgba(255,255,255,0) ${gloss}%, rgba(255,255,255,.22) ${gloss + 8}%, rgba(255,255,255,0) ${gloss + 22}%)`, pointerEvents: "none" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Tag({ f, at, text, x, y, rot = 0 }: { f: number; at: number; text: string; x: number; y: number; rot?: number }) {
  if (f < s2f(at)) return null;
  const a = sp(f, s2f(at), 11, 240);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) scale(${a})`, background: "#fff", color: INK, fontFamily: "Manrope", fontWeight: 800, fontSize: 40, padding: "16px 26px", borderRadius: 22, boxShadow: "0 18px 40px rgba(0,0,0,.35)", whiteSpace: "nowrap" }}>{text}</div>
  );
}

export const RealPeople: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const punch = PUNCH.reduce((acc, p) => acc + (t >= p ? Math.max(0, 1 - (t - p) / 0.25) * 0.06 : 0), 0);
  const cuts = [2.7, 5.2, 11.2, 13.6];
  const flash = cuts.reduce((m, c) => Math.max(m, t >= c && t < c + 0.08 ? 1 - (t - c) / 0.08 : 0), 0);
  const endAt = s2f(15.0);
  const stock = t < 5.2 || (t >= 11.2 && t < 15.0);
  const zoom = 1.04 + punch + (t < 2.7 ? t * 0.03 : 0);
  return (
    <AbsoluteFill style={{ background: "#0d1f1a", overflow: "hidden" }}>
      <Audio src={staticFile("concepts/RP.wav")} />
      {/* real people */}
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <Clip src="stock/shock.mp4" from={0} start={0.3} dur={2.7} />
        <Clip src="stock/frustrated.mp4" from={2.7} start={0.4} dur={2.5} />
        <Clip src="stock/phone_gasp.mp4" from={11.2} start={1.0} dur={2.4} />
        <Clip src="stock/shock.mp4" from={13.6} start={1.9} dur={1.4} />
      </AbsoluteFill>
      {stock && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)" }} />}
      {t >= 2.7 && t < 5.2 && <AbsoluteFill style={{ background: "rgba(20,30,60,.18)", mixBlendMode: "multiply" }} />}
      {/* phone scene */}
      {t >= 5.2 && t < 11.2 && (
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, #2e6b58 0%, #143a31 45%, #08130f 100%)" }}>
          <div style={{ position: "absolute", left: 540 - 420, top: 500, width: 840, height: 840, borderRadius: "50%", background: POP, opacity: 0.35, filter: "blur(160px)" }} />
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: (i * 173) % 1080, top: 200 + ((i * 397) % 1500) - ((f * (0.3 + (i % 3) * 0.2)) % 300), width: 40 + (i % 4) * 30, height: 40 + (i % 4) * 30, borderRadius: "50%", background: i % 2 ? "rgba(255,255,255,.08)" : "rgba(238,122,58,.18)", filter: "blur(8px)" }} />
          ))}
          <Phone3D f={f} t={t} />
          <Tag f={f} at={6.4} text="📍 a 5 min de casa" x={40} y={420} rot={-5} />
          <Tag f={f} at={7.6} text="🙌 sin experiencia" x={590} y={720} rot={4} />
          <Tag f={f} at={10.0} text="✉️ email escrito" x={70} y={1000} rot={-3} />
        </AbsoluteFill>
      )}
      {/* hook */}
      {t < 2.7 && (
        <div style={{ position: "absolute", left: 50, right: 50, top: 250, textAlign: "center", transform: `scale(${0.6 + 0.4 * sp(f, 0, 10, 260)}) rotate(-2deg)` }}>
          <div style={{ display: "inline-block", background: "#fff", color: "#111", fontFamily: "Manrope", fontWeight: 800, fontSize: 70, lineHeight: 1.12, padding: "22px 34px", borderRadius: 26, boxShadow: "0 20px 50px rgba(0,0,0,.4)" }}>
            0 experiencia…<br />y me llamaron 😳
          </div>
          <div style={{ marginTop: 26, opacity: f > 30 ? 1 : 0 }}>
            <span style={{ background: POP, color: "#fff", fontFamily: "Manrope", fontWeight: 800, fontSize: 40, padding: "10px 22px", borderRadius: 16 }}>mira el final 👀</span>
          </div>
        </div>
      )}
      {t >= 2.7 && t < 5.2 && <Tag f={f} at={3.0} text="📄 20 CVs → 0 respuestas 💀" x={110} y={300} rot={-3} />}
      {/* notification */}
      {t >= 12.0 && t < 15.0 && (
        <div style={{ position: "absolute", left: 50, right: 50, top: interpolate(sp(f, s2f(12.0), 14, 230), [0, 1], [-300, 200]), background: "rgba(245,245,245,.88)", backdropFilter: "blur(20px)", borderRadius: 40, padding: "28px 30px", boxShadow: "0 24px 60px rgba(0,0,0,.35)", display: "flex", gap: 24, alignItems: "center" }}>
          <div style={{ width: 96, height: 96, borderRadius: 24, background: "#6b4b3a", display: "grid", placeItems: "center", fontSize: 54 }}>☕</div>
          <div style={{ fontFamily: "Manrope", flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ fontWeight: 800, fontSize: 36, color: "#111" }}>Café Brasa</span><span style={{ fontWeight: 600, fontSize: 28, color: "#777" }}>ahora</span></div>
            <div style={{ fontWeight: 600, fontSize: 32, color: "#333" }}>¡Hola! ¿Puedes venir a una entrevista el jueves? 🙂</div>
          </div>
        </div>
      )}
      <Caption t={t} />
      {/* label + progress */}
      <div style={{ position: "absolute", top: 40, left: 40, right: 40, height: 8, borderRadius: 4, background: "rgba(255,255,255,.25)" }}>
        <div style={{ width: `${Math.min(100, (t / 15) * 100)}%`, height: "100%", borderRadius: 4, background: "#fff" }} />
      </div>
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 22, letterSpacing: "0.18em", color: "rgba(255,255,255,.75)" }}>HISTORIA DE EJEMPLO · APP REAL</div>
      {flash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.7 }} />}
      {f >= endAt && (
        <AbsoluteFill style={{ background: PAPER, clipPath: `circle(${sp(f, endAt, 20, 120) * 120}% at 50% 50%)`, display: "grid", placeItems: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "Fraunces", fontWeight: 700, fontSize: 150, letterSpacing: "-0.04em", color: INK }}>
              first<span style={{ display: "inline-block", marginLeft: "0.12em", transform: "rotate(-3deg)", borderRadius: "0.22em", border: `0.06em solid ${INK}`, background: POP, padding: "0 0.16em 0.04em" }}>offer</span>
            </div>
            <div style={{ marginTop: 40, fontFamily: "Manrope", fontWeight: 800, fontSize: 48, color: INK }}>tu primer trabajo, cerca de ti</div>
            <div style={{ marginTop: 34, display: "inline-block", background: INK, color: PAPER, fontFamily: "Manrope", fontWeight: 800, fontSize: 40, padding: "14px 30px", borderRadius: 18, transform: `scale(${sp(f, endAt + 25, 10, 220)})` }}>Gratis · link en la bio</div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
