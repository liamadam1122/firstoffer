// Keyframed 3D camera for the phone: rotations in degrees, x/y in px, s = scale.
export type Camera = { rx: number; ry: number; rz: number; x: number; y: number; s: number };
type Ease = "outExpo" | "inOut" | "whip" | "outBack";
type Key = [number, Camera, Ease?];

const easeFn: Record<Ease, (t: number) => number> = {
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  whip: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
  outBack: (t) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};

const K: Key[] = [
  [0, { rx: 64, ry: -36, rz: -18, x: -60, y: 1150, s: 0.8 }],
  [50, { rx: 16, ry: -18, rz: -5, x: 0, y: 0, s: 1 }, "outExpo"],
  [156, { rx: 11, ry: -10, rz: -3, x: 0, y: -16, s: 1.04 }, "inOut"],
  // whip into the swipe scene
  [178, { rx: 13, ry: 19, rz: 5, x: 10, y: 0, s: 1.0 }, "whip"],
  [380, { rx: 10, ry: 13, rz: 3, x: 0, y: -10, s: 1.03 }, "inOut"],
  [494, { rx: 9, ry: -12, rz: -3, x: 0, y: -18, s: 1.05 }, "inOut"],
  // flick montage: punch in, nearly face-on
  [514, { rx: 8, ry: 6, rz: 1, x: 0, y: 40, s: 1.14 }, "whip"],
  [700, { rx: 6, ry: -4, rz: -1, x: 0, y: 30, s: 1.18 }, "inOut"],
  // whip + push-in for the email
  [720, { rx: 18, ry: 16, rz: 4, x: 0, y: 90, s: 1.08 }, "whip"],
  [998, { rx: 9, ry: 7, rz: 1.5, x: 0, y: 60, s: 1.15 }, "inOut"],
  [1020, { rx: 20, ry: -22, rz: -6, x: 0, y: 30, s: 1.0 }, "whip"],
  [1150, { rx: 15, ry: -14, rz: -4, x: 0, y: 10, s: 1.03 }, "inOut"],
  // end card: phone sinks back and lies down
  [1228, { rx: 40, ry: 10, rz: 12, x: 30, y: 470, s: 1.0 }, "outExpo"],
  [1398, { rx: 37, ry: 3, rz: 9, x: 20, y: 440, s: 1.03 }, "inOut"],
];

function rawAt(f: number): Camera {
  if (f <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) {
    const [f1, c1, e] = K[i];
    const [f0, c0] = K[i - 1];
    if (f <= f1) {
      const t = easeFn[e || "inOut"]((f - f0) / (f1 - f0));
      const m = (a: number, b: number) => a + (b - a) * t;
      return { rx: m(c0.rx, c1.rx), ry: m(c0.ry, c1.ry), rz: m(c0.rz, c1.rz), x: m(c0.x, c1.x), y: m(c0.y, c1.y), s: m(c0.s, c1.s) };
    }
  }
  return K[K.length - 1][1];
}

/** Camera with a slow hand-held float on top. */
export function cameraAt(f: number): Camera {
  const c = rawAt(f);
  return {
    ...c,
    rx: c.rx + Math.sin(f / 47) * 1.1,
    ry: c.ry + Math.sin(f / 61 + 1.3) * 1.6,
    rz: c.rz + Math.sin(f / 83 + 0.4) * 0.5,
    y: c.y + Math.sin(f / 53) * 7,
  };
}

/** Rotation speed in degrees per frame, used for a touch of motion blur on whips. */
export function poseVelocity(f: number): number {
  const a = rawAt(f - 0.5), b = rawAt(f + 0.5);
  return Math.hypot(b.rx - a.rx, b.ry - a.ry, b.rz - a.rz);
}
