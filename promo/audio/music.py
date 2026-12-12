"""Original music bed for the firstoffer Reel, synthesized from scratch (no samples, no licence needed).

Warm lo-fi house: electric-piano chords, sub bass, kick, clap, shuffled hats, with the drop on the
first cut and small risers into each scene change. Usage: python music.py out.wav [cut times...]
"""
import sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
import soundfile as sf

SR = 48000
BPM = 116.0
BEAT = 60.0 / BPM
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 24.0
DROP = 2.8  # first cut: drums come in here
END = 19.3  # end card: drums drop out, chord rings
N = int(SR * (DUR + 1.5))
rng = np.random.default_rng(7)


def t_(sec):
    return np.arange(int(SR * sec)) / SR


def place(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def lp(x, hz, order=2):
    return sosfilt(butter(order, hz, "low", fs=SR, output="sos"), x)


def hp(x, hz, order=2):
    return sosfilt(butter(order, hz, "high", fs=SR, output="sos"), x)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------- instruments ----------
def epiano(freq, dur):
    t = t_(dur)
    env = np.exp(-t * 2.2) * (1 - np.exp(-t * 300))
    mod = np.sin(2 * np.pi * freq * 14 * t) * 0.9 * np.exp(-t * 9)
    car = np.sin(2 * np.pi * freq * t + 1.6 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 3) + mod * 0.25)
    trem = 1 + 0.08 * np.sin(2 * np.pi * 5.2 * t)
    return car * env * trem


def kick():
    t = t_(0.45)
    f = 48 + 110 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7.5)
    click = lp(rng.standard_normal(len(t)), 4000) * np.exp(-t * 180) * 0.25
    return np.tanh((body + click) * 1.6)


def clap():
    t = t_(0.3)
    n = rng.standard_normal(len(t))
    env = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        env += np.where(t >= d, np.exp(-(t - d) * 60), 0)
    env += np.exp(-t * 18) * 0.5
    x = sosfilt(butter(2, [900, 5000], "band", fs=SR, output="sos"), n)
    return x * env * 0.9


def hat(open_=False):
    t = t_(0.25 if open_ else 0.06)
    x = hp(rng.standard_normal(len(t)), 7000, 4)
    return x * np.exp(-t * (14 if open_ else 70)) * 0.35


def sub(freq, dur):
    t = t_(dur)
    env = np.minimum(1, t * 80) * np.exp(-t * 1.2)
    x = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t)
    return np.tanh(x * 1.3) * env


def riser(dur):
    t = t_(dur)
    x = rng.standard_normal(len(t))
    out = np.zeros_like(x)
    # sweep a band of noise upward
    steps = 24
    seg = len(t) // steps
    for s in range(steps):
        f = 600 * (12 ** (s / steps))
        y = sosfilt(butter(2, [f, min(f * 1.6, 20000)], "band", fs=SR, output="sos"), x[s * seg:(s + 1) * seg])
        out[s * seg:(s + 1) * seg] = y
    return out * (t / dur) ** 2 * 0.5


# ---------- arrangement ----------
L = np.zeros(N)
R = np.zeros(N)
drums = np.zeros(N)
bass = np.zeros(N)

# Fmaj9 - Em7 - Dm9 - Cmaj7(add 9), one bar each
chords = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]]
roots = [41, 40, 38, 36]
bar = BEAT * 4
t0 = 0.0
k = 0
while t0 < DUR:
    ch = chords[k % 4]
    # chord stabs on a syncopated pattern: 1, 2&, 4
    for off, length in ((0, 1.4), (1.5, 0.9), (3.0, 0.9)):
        at = t0 + off * BEAT
        if at >= DUR:
            continue
        for i, n in enumerate(ch):
            v = epiano(midi(n), length * BEAT + 0.6) * 0.075
            pan = (i - 2) * 0.18
            place(L, v, at + i * 0.004, 1 - pan)
            place(R, v, at + i * 0.004, 1 + pan)
    if t0 + 0.01 >= DROP and t0 < END:
        for off in (0, 1.5, 2.5, 3.0):
            place(bass, sub(midi(roots[k % 4]), BEAT * 0.9), t0 + off * BEAT, 0.42)
    t0 += bar
    k += 1

# drums from the drop to the end card, aligned to the beat grid that starts at DROP
b = DROP
i = 0
while b < END - 0.05:
    place(drums, kick(), b, 0.9)
    if i % 2 == 1:
        place(drums, clap(), b, 0.55)
    place(drums, hat(), b + BEAT * 0.5 + 0.018, 0.9)  # slight shuffle
    if i % 4 == 3:
        place(drums, hat(True), b + BEAT * 0.75, 0.6)
    b += BEAT
    i += 1
# intro: just a soft hat pulse before the drop
b = DROP - 8 * BEAT * 0.5
while b < DROP:
    if b > 0:
        place(drums, hat(), b, 0.4)
    b += BEAT * 0.5

# risers into cuts and a last kick on the end card
for c in [float(x) for x in sys.argv[3:]]:
    place(L, riser(0.6), c - 0.6, 0.6)
    place(R, riser(0.6), c - 0.6, 0.6)
place(drums, kick(), END, 1.0)

# intro chords are filtered, open up at the drop
cut = int(DROP * SR)
fade = np.clip((np.arange(N) - cut + SR * 0.25) / (SR * 0.25), 0, 1)
L = lp(L, 1400) * (1 - fade) + L * fade
R = lp(R, 1400) * (1 - fade) + R * fade

# sidechain pump on chords + bass, keyed by the kick grid
pump = np.ones(N)
b = DROP
while b < END:
    i0 = int(b * SR)
    tt = t_(BEAT)
    seg = 1 - 0.45 * np.exp(-tt * 9)
    j = min(N, i0 + len(seg))
    pump[i0:j] = seg[: j - i0]
    b += BEAT
L *= pump
R *= pump
bass = lp(bass * pump, 260)

mixL = L + bass + drums
mixR = R + bass + drums
# tape-ish warmth and soft clip
mixL = np.tanh(lp(mixL, 14000) * 1.2)
mixR = np.tanh(lp(mixR, 14000) * 1.2)
out = np.stack([mixL, mixR], 1)[: int(SR * DUR)]
fo = int(SR * 1.2)
out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2
out /= np.max(np.abs(out)) / 0.89
sf.write(sys.argv[1], out, SR, subtype="PCM_24")
print("wrote", sys.argv[1], out.shape[0] / SR, "s")
