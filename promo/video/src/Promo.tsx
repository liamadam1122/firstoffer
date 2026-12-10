import React from "react";
import {
  AbsoluteFill,
  Easing,
  Freeze,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Camera, cameraAt, poseVelocity } from "./camera";

const INK = "#17302a";
const PAPER = "#f3efe6";
const POP = "#ee7a3a";
const FPS = 60;

// Real app footage, one clip per scene. `start` is the second in the clip to begin at.
export const SCENES = [
  { id: "hero", src: "hero", from: 0, dur: 168, start: 0.2 },
  { id: "swipe", src: "swipe", from: 168, dur: 336, start: 0.7 },
  { id: "flick", src: "swipe", from: 504, dur: 204, start: 7.5 },
  { id: "email", src: "email", from: 708, dur: 300, start: 0.45 },
  { id: "saved", src: "saved", from: 1008, dur: 150, start: 0.55 },
] as const;
export const END_FROM = 1158;
export const TOTAL = 1398;

import "./fonts";

/* ---------- Captions ---------- */

type Tok = { t: string; pop?: boolean };
type Caption = { from: number; to: number; lines: Tok[][]; kicker?: string; underline?: number };

const w = (s: string, pop = false): Tok[] => s.split(" ").map((t) => ({ t, pop }));

const CAPTIONS: Caption[] = [
  { from: 14, to: 160, lines: [w("Need your"), w("first job?", true)], underline: 1 },
  { from: 190, to: 376, lines: [w("Swipe right"), [...w("to"), ...w("save it.", true)]] },
  { from: 384, to: 500, lines: [w("Swipe left"), [...w("to"), ...w("skip it.", true)]] },
  { from: 720, to: 1000, lines: [w("It writes the"), w("email for you.", true)], underline: 1 },
  { from: 1018, to: 1152, lines: [w("Every job you save,"), [...w("in"), ...w("one list.", true)]] },
];

// One word per card while the deck flicks past, synced to the footage.
const FLICK_WORDS: [number, string][] = [
  [510, "Shops."],
  [546, "Hotels."],
  [579, "Cinemas."],
  [615, "Supermarkets."],
  [651, "Summer camps."],
  [687, "Delivery."],
];

function FlickWords() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = FLICK_WORDS.findIndex(([f], i) => frame >= f && (i === FLICK_WORDS.length - 1 || frame < FLICK_WORDS[i + 1][0]));
  if (idx < 0 || frame > 706) return null;
  const [f, word] = FLICK_WORDS[idx];
  const s = spring({ frame: frame - f, fps, config: { damping: 11, stiffness: 260, mass: 0.5 } });
  const last = false;
  return (
    <div style={{ position: "absolute", top: 236, left: 40, right: 40, textAlign: "center", fontFamily: "Fraunces", fontWeight: 600, fontSize: last ? 112 : 136, letterSpacing: "-0.03em", lineHeight: 1 }}>
      <span style={{ display: "inline-block", transform: `scale(${0.7 + 0.3 * s}) rotate(${(1 - s) * (idx % 2 ? 6 : -6)}deg)`, opacity: Math.min(1, s * 2), color: last ? POP : INK, fontStyle: last ? "italic" : "normal" }}>
        {word}
      </span>
    </div>
  );
}


function Word({ tok, delay, from, to }: { tok: Tok; delay: number; from: number; to: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - from - delay, fps, config: { damping: 15, stiffness: 170, mass: 0.7 } });
  const out = interpolate(frame, [to - 14, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return (
    <span
      style={{
        display: "inline-block",
        marginRight: "0.22em",
        transform: `translateY(${(1 - s) * 70 - out * 40}px) rotate(${(1 - s) * 5}deg)`,
        opacity: Math.min(1, s * 1.6) * (1 - out),
        filter: `blur(${(1 - Math.min(1, s * 1.3)) * 8 + out * 6}px)`,
        fontStyle: tok.pop ? "italic" : "normal",
        color: tok.pop ? POP : INK,
      }}
    >
      {tok.t}
    </span>
  );
}

function Underline({ from, delay }: { from: number; delay: number }) {
  const frame = useCurrentFrame();
  const p = interpolate(frame - from - delay, [0, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  if (p < 0.02) return null;
  return (
    <svg viewBox="0 0 400 30" style={{ position: "absolute", left: "8%", right: "8%", bottom: -18, width: "84%", height: 34, overflow: "visible" }} preserveAspectRatio="none">
      <path
        d="M4 20 C 90 6, 200 4, 396 14"
        fill="none"
        stroke={POP}
        strokeWidth={9}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
    </svg>
  );
}

function CaptionBlock({ c }: { c: Caption }) {
  const frame = useCurrentFrame();
  if (frame < c.from - 2 || frame > c.to + 2) return null;
  let i = 0;
  const kickIn = interpolate(frame, [c.from, c.from + 14, c.to - 12, c.to], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 210, left: 50, right: 50, textAlign: "center", fontFamily: "Fraunces", fontWeight: 600, fontSize: 116, lineHeight: 1.04, letterSpacing: "-0.025em" }}>
      {c.kicker && (
        <div style={{ fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 30, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(23,48,42,.62)", marginBottom: 22, opacity: kickIn }}>
          {c.kicker}
        </div>
      )}
      {c.lines.map((line, li) => (
        <div key={li} style={{ position: "relative", display: "block" }}>
          <span style={{ position: "relative", display: "inline-block" }}>
            {line.map((tok, ti) => {
              const d = i++ * 4;
              return <Word key={ti} tok={tok} delay={d} from={c.from} to={c.to} />;
            })}
            {c.underline === li && frame < c.to - 12 && <Underline from={c.from} delay={i * 4 + 4} />}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Phone ---------- */

const SCREEN_W = 640;
const SCREEN_H = Math.round((SCREEN_W * 2532) / 1170);
const BEZEL = 20;
const PHONE_W = SCREEN_W + BEZEL * 2;
const PHONE_H = SCREEN_H + BEZEL * 2;

function ScreenContent() {
  return (
    <>
      {SCENES.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} layout="none">
          <OffthreadVideo
            src={staticFile(`footage/${s.src}.mp4`)}
            startFrom={Math.round(s.start * FPS)}
            muted
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
        </Sequence>
      ))}
      <Sequence from={END_FROM} layout="none">
        <Freeze frame={Math.round(0.3 * FPS)}>
          <OffthreadVideo src={staticFile("footage/swipe.mp4")} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        </Freeze>
      </Sequence>
    </>
  );
}

function Phone({ cam }: { cam: Camera }) {
  const layers = [];
  for (let z = 2; z <= 22; z += 2.5) {
    layers.push(
      <div key={z} style={{ position: "absolute", inset: 0, borderRadius: 96, background: z > 20 ? "#0b100e" : "#3a403c", transform: `translateZ(${-z}px)` }} />,
    );
  }
  const glareX = 30 + cam.ry * 2.2 + cam.rx * 0.6;
  return (
    <div style={{ position: "absolute", width: PHONE_W, height: PHONE_H, left: -PHONE_W / 2, top: -PHONE_H / 2, transformStyle: "preserve-3d" }}>
      {layers}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 96,
          background: "linear-gradient(145deg, #4a524d 0%, #1d2421 22%, #121816 70%, #39413c 100%)",
          boxShadow: "inset 0 0 0 2px rgba(255,255,255,.16), inset 0 0 0 7px #0d1210",
        }}
      />
      <div style={{ position: "absolute", left: BEZEL, top: BEZEL, width: SCREEN_W, height: SCREEN_H, borderRadius: 76, overflow: "hidden", background: PAPER, transform: "translateZ(0.5px)" }}>
        <ScreenContent />
        <div style={{ position: "absolute", left: "50%", top: 22, width: 190, height: 56, marginLeft: -95, borderRadius: 40, background: "#0a0d0c" }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(118deg, rgba(255,255,255,0) ${glareX - 18}%, rgba(255,255,255,.13) ${glareX}%, rgba(255,255,255,0) ${glareX + 16}%)`,
            mixBlendMode: "screen",
          }}
        />
      </div>
    </div>
  );
}

/* ---------- Floating 3D bits (live in the phone's space for parallax) ---------- */

function pop(frame: number, from: number, to: number, fps: number) {
  const s = spring({ frame: frame - from, fps, config: { damping: 12, stiffness: 190, mass: 0.6 } });
  const o = interpolate(frame, [to - 12, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return { s, o, on: frame >= from - 1 && frame <= to + 1 };
}

function Float({ from, to, x, y, z, rot = 0, children }: { from: number; to: number; x: number; y: number; z: number; rot?: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { s, o, on } = pop(frame, from, to, fps);
  if (!on) return null;
  const bob = Math.sin((frame - from) / 22) * 6;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + bob,
        transform: `translate(-50%,-50%) translateZ(${z * s + o * 80}px) rotate(${rot * s}deg) scale(${0.4 + 0.6 * s - o * 0.15})`,
        opacity: Math.min(1, s * 2) * (1 - o),
        transformStyle: "preserve-3d",
      }}
    >
      {children}
    </div>
  );
}

const chip: React.CSSProperties = {
  fontFamily: "Manrope",
  fontWeight: 700,
  fontSize: 34,
  color: INK,
  background: "#fbf8f1",
  border: `3px solid ${INK}`,
  borderRadius: 22,
  padding: "16px 26px",
  boxShadow: `0 6px 0 ${INK}, 0 30px 50px rgba(23,48,42,.28)`,
  whiteSpace: "nowrap",
  display: "flex",
  alignItems: "center",
  gap: 14,
};
const mono: React.CSSProperties = { fontFamily: "IBM Plex Mono", fontWeight: 600 };

function Stamp({ text, color }: { text: string; color: string }) {
  return (
    <div
      style={{
        fontFamily: "Fraunces",
        fontWeight: 800,
        fontSize: 104,
        letterSpacing: "0.02em",
        color,
        border: `9px solid ${color}`,
        borderRadius: 22,
        padding: "0 30px",
        lineHeight: 1.15,
        background: "rgba(251,248,241,.92)",
        boxShadow: "0 30px 60px rgba(23,48,42,.3)",
      }}
    >
      {text}
    </div>
  );
}

const Pin = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="2.4"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
const Check = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={POP} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5L20 6.5" /></svg>
);

function Floats() {
  // Coordinates are in phone space: (0,0) is the phone's top-left.
  const swipeAt = (clipSec: number) => 216 + Math.round((clipSec - 0.4) * FPS);
  return (
    <>
      <Float from={62} to={160} x={170} y={1010} z={190} rot={-6}>
        <div style={chip}><Pin /><span>jobs near you</span></div>
      </Float>
      <Float from={88} to={160} x={PHONE_W - 170} y={600} z={240} rot={5}>
        <div style={{ ...chip, background: POP }}><span style={mono}>swipe · save · send</span></div>
      </Float>

      <Float from={246} to={360} x={PHONE_W - 170} y={250} z={260} rot={-12}>
        <Stamp text="SAVE" color={POP} />
      </Float>
      <Float from={462} to={500} x={170} y={260} z={260} rot={10}>
        <Stamp text="SKIP" color={INK} />
      </Float>

      <Float from={770} to={1000} x={170} y={330} z={200} rot={-5}>
        <div style={chip}><Check /><span>Draft ready</span></div>
      </Float>
      <Float from={820} to={1000} x={PHONE_W - 210} y={820} z={230} rot={4}>
        <div style={{ ...chip, background: POP }}><span>Sent from your own email</span></div>
      </Float>

      <Float from={1040} to={1152} x={PHONE_W - 230} y={560} z={230} rot={-4}>
        <div style={chip}><span style={mono}>sent → interview → offer</span></div>
      </Float>
    </>
  );
}

/* ---------- Background ---------- */

function Paper({ cam }: { cam: Camera }) {
  const px = -cam.ry * 6 - cam.x * 0.25;
  const py = cam.rx * 4 - cam.y * 0.15;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(23,48,42,.16) 2.2px, transparent 2.6px)",
          backgroundSize: "46px 46px",
          backgroundPosition: `${px}px ${py}px`,
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 45%, #000 20%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 50% 45%, #000 20%, transparent 85%)",
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 50% at 50% 62%, rgba(255,253,247,.85), rgba(255,253,247,0) 70%)" }} />
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: 0.32, mixBlendMode: "multiply" }}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" seed={4} /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0.55 0" /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
}

/* ---------- End card ---------- */

function EndCard() {
  const frame = useCurrentFrame() - END_FROM;
  const { fps } = useVideoConfig();
  if (frame < 0) return null;
  const a = spring({ frame: frame - 8, fps, config: { damping: 13, stiffness: 150 } });
  const b = spring({ frame: frame - 26, fps, config: { damping: 16, stiffness: 140 } });
  const c = spring({ frame: frame - 44, fps, config: { damping: 16, stiffness: 140 } });
  const tagRot = interpolate(a, [0, 1], [-22, -3]);
  return (
    <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center" }}>
      <div
        style={{
          fontFamily: "Fraunces",
          fontWeight: 700,
          fontSize: 168,
          letterSpacing: "-0.04em",
          color: INK,
          transform: `translateY(${(1 - a) * 90}px) scale(${0.85 + 0.15 * a})`,
          opacity: Math.min(1, a * 1.5),
        }}
      >
        first
        <span
          style={{
            display: "inline-block",
            marginLeft: "0.12em",
            transform: `rotate(${tagRot}deg)`,
            borderRadius: "0.22em",
            border: `0.06em solid ${INK}`,
            background: POP,
            padding: "0 0.16em 0.04em",
            boxShadow: `0 0.07em 0 ${INK}`,
          }}
        >
          offer
        </span>
      </div>
      <div style={{ fontFamily: "Fraunces", fontWeight: 600, fontSize: 64, color: INK, lineHeight: 1.12, marginTop: 40, transform: `translateY(${(1 - b) * 50}px)`, opacity: b }}>
        Your first job is
        <br />
        <span style={{ fontStyle: "italic", color: POP }}>around the corner.</span>
      </div>
      <div style={{ marginTop: 46, transform: `translateY(${(1 - c) * 40}px)`, opacity: c, display: "inline-flex", gap: 18, alignItems: "center" }}>
        <span style={{ ...chip, boxShadow: `0 6px 0 ${INK}`, fontSize: 36 }}>$5/month · cancel anytime</span>
      </div>
      <div style={{ ...mono, marginTop: 34, fontSize: 30, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(23,48,42,.6)", opacity: c }}>link in bio</div>
    </div>
  );
}

/* ---------- Main ---------- */

export const Promo: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = cameraAt(frame);
  const v = poseVelocity(frame);
  const blur = Math.min(7, Math.max(0, v - 1.2) * 0.9);
  const centerX = 540 + cam.x;
  const centerY = 1265 + cam.y;
  const disclaimerOn = interpolate(frame, [30, 50, END_FROM - 10, END_FROM + 4], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily: "Fraunces", overflow: "hidden" }}>
      <Paper cam={cam} />

      {/* soft floor shadow, follows the phone */}
      <div
        style={{
          position: "absolute",
          left: centerX - 420 + cam.ry * 9,
          top: centerY + 330 - cam.rx * 3,
          width: 840,
          height: 520,
          borderRadius: "50%",
          background: "radial-gradient(closest-side, rgba(23,48,42,.34), rgba(23,48,42,0))",
          filter: "blur(30px)",
          transform: `scale(${cam.s})`,
          opacity: 0.85,
        }}
      />

      <div style={{ position: "absolute", inset: 0, perspective: 2300, perspectiveOrigin: "50% 40%" }}>
        <div
          style={{
            position: "absolute",
            left: centerX,
            top: centerY,
            transformStyle: "preserve-3d",
            transform: `scale(${cam.s}) rotateX(${cam.rx}deg) rotateY(${cam.ry}deg) rotateZ(${cam.rz}deg)`,
            filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
          }}
        >
          <Phone cam={cam} />
          <div style={{ position: "absolute", left: -PHONE_W / 2, top: -PHONE_H / 2, width: PHONE_W, height: PHONE_H, transformStyle: "preserve-3d" }}>
            <Floats />
          </div>
        </div>
      </div>

      {/* light fade at the very top so captions always read */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(243,239,230,.92) 0%, rgba(243,239,230,.6) 22%, rgba(243,239,230,0) 34%)", pointerEvents: "none" }} />

      {CAPTIONS.map((c, i) => (
        <CaptionBlock key={i} c={c} />
      ))}
      <FlickWords />

      <EndCard />

      <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", ...mono, fontWeight: 500, fontSize: 24, letterSpacing: "0.08em", color: "rgba(23,48,42,.5)", opacity: disclaimerOn }}>
        REAL APP · EXAMPLE LISTINGS
      </div>
    </AbsoluteFill>
  );
};
