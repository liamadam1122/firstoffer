"""Small synthesized SFX track: whooshes on cuts, stamp thumps, card flicks. Usage: python sfx.py out.wav dur"""
import sys, json
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
SR = 48000
dur = float(sys.argv[2])
rng = np.random.default_rng(3)
out = np.zeros((int(SR * dur), 2))
cue = json.load(open("/home/user/promo/audio/cues.json"))
def t_(s): return np.arange(int(SR * s)) / SR
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def place(sig, at, gain, pan=0.0):
    i = int(at * SR); j = min(len(out), i + len(sig))
    if i < 0 or i >= len(out): return
    out[i:j, 0] += sig[: j - i] * gain * (1 - pan); out[i:j, 1] += sig[: j - i] * gain * (1 + pan)
def whoosh(d=0.45):
    t = t_(d); x = rng.standard_normal(len(t)); y = np.zeros_like(x); n = 16; seg = len(t) // n
    for s in range(n):
        f = 300 * (10 ** (np.sin(np.pi * s / n)))
        y[s*seg:(s+1)*seg] = bp(x[s*seg:(s+1)*seg], f, min(f * 2.2, 20000))
    return y * np.sin(np.pi * t / d) ** 2
def thump():
    t = t_(0.35); f = 70 + 160 * np.exp(-t * 40)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)
    slap = bp(rng.standard_normal(len(t)), 500, 3500) * np.exp(-t * 55) * 0.6
    return np.tanh((body + slap) * 1.5)
def flick():
    t = t_(0.16); x = bp(rng.standard_normal(len(t)), 1500, 9000)
    return x * np.exp(-((t - 0.05) / 0.035) ** 2)
for c in cue["whoosh"]: place(whoosh(), c - 0.25, 0.35)
for c in cue["stamp"]: place(thump(), c, 0.55)
for i, c in enumerate(cue["flick"]): place(flick(), c - 0.04, 0.45, 0.35 if i % 2 else -0.35)
sf.write(sys.argv[1], out, SR, subtype="PCM_24"); print("sfx ok")
