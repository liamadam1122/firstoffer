// Format 3 (liam 2026-12-20 "really mix up the ideas"): texting-with-mum skit, split screen (teen on top, chat below).
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import rmsMU from "../public/concepts/MU_rms.json";
import { Teen, Phone, Chip } from "./Story";
import "./fonts";

const FPS = 60;
const s2f = (s: number) => Math.round(s * FPS);
const INK = "#17302a";
const POP = "#ee7a3a";
const PAPER = "#f3efe6";
const sp = (f: number, at: number, d = 13, k = 200) => spring({ frame: f - at, fps: FPS, config: { damping: d, stiffness: k } });

const TEEN_TALK: [number, number][] = [[0.1, 2.15], [6.6, 8.0], [8.25, 11.6]];
type Msg = { at: number; me: boolean; text?: string; shot?: boolean };
const MSGS: Msg[] = [
  { at: 2.2, me: true, text: "mamá necesito 20€" },
  { at: 3.2, me: false, text: "¿para qué?" },
  { at: 4.3, me: true, text: "para cosas 👀" },
  { at: 5.2, me: false, text: "busca trabajo 🙂" },
  { at: 11.7, me: true, shot: true },
  { at: 12.6, me: false, text: "¿¿tú?? ¿¿sin que te lo diga dos veces??" },
  { at: 14.8, me: false, text: "te doy los 20€ 😭❤️" },
];
const SUBS: [number, number, string][] = [
  [6.6, 8.0, "vale. reto aceptado 😤"],
  [8.25, 11.6, "abrí firstoffer, guardé una cafetería y me escribió el email"],
];

function Shot() {
  return (
    <div style={{ background: "#fff", borderRadius: 26, border: `3px solid ${INK}`, padding: 22, width: 470, fontFamily: "Manrope" }}>
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <div style={{ width: 80, height: 80, borderRadius: 18, background: "#6b4b3a", display: "grid", placeItems: "center", fontSize: 44 }}>☕</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 34, color: INK }}>Cafetería · fines de semana</div>
          <div style={{ fontWeight: 600, fontSize: 26, color: "rgba(23,48,42,.6)" }}>a 600 m · sin experiencia</div>
        </div>
      </div>
      <div style={{ marginTop: 16, background: POP, color: "#fff", fontWeight: 800, fontSize: 28, borderRadius: 14, padding: "10px 16px", textAlign: "center" }}>✉️ solicitud enviada</div>
    </div>
  );
}

function Bubble({ m, f }: { m: Msg; f: number }) {
  const a = sp(f, s2f(m.at), 14, 260);
  return (
    <div style={{ display: "flex", justifyContent: m.me ? "flex-end" : "flex-start", transform: `scale(${0.7 + 0.3 * a})`, transformOrigin: m.me ? "100% 100%" : "0% 100%", opacity: Math.min(1, a * 2) }}>
      {m.shot ? <Shot /> : (
        <div style={{ maxWidth: 700, background: m.me ? INK : "#fff", color: m.me ? PAPER : INK, fontFamily: "Manrope", fontWeight: 700, fontSize: 46, lineHeight: 1.25, padding: "20px 30px", borderRadius: 34, borderBottomRightRadius: m.me ? 8 : 34, borderBottomLeftRadius: m.me ? 34 : 8, boxShadow: "0 6px 20px rgba(0,0,0,.06)" }}>{m.text}</div>
      )}
    </div>
  );
}

function Typing({ me, f }: { me: boolean; f: number }) {
  return (
    <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start" }}>
      <div style={{ background: me ? INK : "#fff", borderRadius: 34, padding: "26px 30px", display: "flex", gap: 12 }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: me ? PAPER : INK, opacity: 0.3 + 0.7 * Math.abs(Math.sin(f / 8 + i)) }} />)}
      </div>
    </div>
  );
}

export const MumChat: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const talking = TEEN_TALK.some(([a, b]) => t >= a && t < b);
  const level = talking ? rmsMU[Math.min(rmsMU.length - 1, f)] ?? 0 : 0;
  const cut = t >= 8.1 && t < 11.6;
  const mood = t >= 14.8 ? "happy" : (t >= 5.2 && t < 6.6) || (t >= 12.6 && t < 14.8) ? "wow" : "talk";
  const endAt = s2f(17.0);
  const shown = MSGS.filter((m) => f >= s2f(m.at));
  const next = MSGS.find((m) => f < s2f(m.at) && f >= s2f(m.at) - 40 && !m.me);
  const sub = SUBS.find(([a, b]) => t >= a && t < b);
  const shake = mood === "wow" ? Math.sin(f * 1.3) * 4 : 0;
  const jump = t >= 14.8 ? Math.abs(Math.sin((t - 14.8) * 6)) * Math.max(0, 1 - (t - 14.8) / 1.6) * 50 : 0;
  return (
    <AbsoluteFill style={{ background: "#efe9dc", overflow: "hidden" }}>
      <Audio src={staticFile("concepts/MU.wav")} />
      {/* TOP: teen on her bed */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 860, overflow: "hidden", background: "linear-gradient(180deg,#cfe0f2 0%,#e7d8f0 100%)" }}>
        <div style={{ position: "absolute", left: 60, top: 200, width: 260, height: 330, background: "#fff7ee", borderRadius: 12, transform: "rotate(-3deg)", display: "grid", placeItems: "center", fontSize: 120 }}>🌻</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 200, background: "#c4a8d8" }} />
        <div style={{ position: "absolute", left: cut ? 0 : 190, top: 250 - jump + shake, transform: "scale(0.78)", transformOrigin: "50% 0%" }}>
          <Teen f={f} level={level} mood={mood} look={cut ? 1 : 0.4} st={{ hair: "#2b1b14", hoodie: "#e68aa0" }} />
        </div>
        {cut && (
          <div style={{ position: "absolute", left: 620, top: interpolate(sp(f, s2f(8.1), 14, 170), [0, 1], [900, 130]), transform: "rotate(5deg)" }}>
            <Phone w={340}>
              <Sequence from={s2f(8.1)}>
                <OffthreadVideo src={staticFile("footage/swipe.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Sequence>
            </Phone>
          </div>
        )}
        {t < 2.2 && (
          <div style={{ position: "absolute", top: 150, left: 40, right: 40, textAlign: "center", transform: `scale(${0.7 + 0.3 * sp(f, 0, 11, 240)})` }}>
            <span style={{ fontFamily: "Fraunces", fontWeight: 800, fontSize: 86, lineHeight: 1.3, color: INK, background: "#fff", padding: "12px 24px", borderRadius: 18, border: `5px solid ${INK}`, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>le pedí 20€ a<br />mi madre 💀</span>
          </div>
        )}
        {sub && (
          <div style={{ position: "absolute", bottom: 40, left: 40, right: 40, textAlign: "center" }}>
            <span style={{ background: "#fff", color: "#111", fontFamily: "Manrope", fontWeight: 800, fontSize: 44, lineHeight: 1.45, padding: "6px 16px", borderRadius: 12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{sub[2]}</span>
          </div>
        )}
        <div style={{ position: "absolute", top: 60, left: 0, right: 0, textAlign: "center", fontFamily: "IBM Plex Mono", fontWeight: 600, fontSize: 24, letterSpacing: "0.18em", color: "rgba(23,48,42,.6)" }}>CONVERSACIÓN DE EJEMPLO · APP REAL</div>
      </div>
      {/* BOTTOM: chat */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, height: 140, background: "#fff", borderBottom: "2px solid rgba(23,48,42,.1)", display: "flex", alignItems: "center", gap: 24, padding: "0 50px" }}>
        <div style={{ width: 88, height: 88, borderRadius: 44, background: "#f6d3c4", display: "grid", placeItems: "center", fontSize: 46 }}>👩</div>
        <div>
          <div style={{ fontFamily: "Manrope", fontWeight: 800, fontSize: 42, color: INK }}>mamá ❤️</div>
          <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 28, color: "rgba(23,48,42,.5)" }}>{next ? "escribiendo…" : "en línea"}</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1010, bottom: 40, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", gap: 22 }}>
          {shown.map((m, i) => <Bubble key={i} m={m} f={f} />)}
          {next && <Typing me={false} f={f} />}
        </div>
      </div>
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
