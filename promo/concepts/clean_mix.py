"""Clean audio chain (2026-12-21, liam heard static): denoised+gated voice, softer noise instruments in the music,
music low-passed, no hard clipping, two-pass loudnorm to -14 LUFS. Usage: import and call build(...)."""
import numpy as np, soundfile as sf, subprocess, json, os
from scipy.signal import resample_poly, butter, sosfilt
SR = 48000
ROOT = "/home/user/firstoffer/promo/"
VO, VOC, OUT = ROOT + "video/public/vo/", ROOT + "video/public/voc/", ROOT + "video/public/concepts/"
rng = np.random.default_rng(7)
def T(s): return np.arange(int(SR * s)) / SR
def load(p):
    a, sr = sf.read(p, always_2d=True); a = a.mean(1)
    return resample_poly(a, SR, sr) if sr != SR else a
def clean_vo(name):
    os.makedirs(VOC, exist_ok=True)
    src, dst = VO + name + ".wav", VOC + name + ".wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af",
        "highpass=f=90,afftdn=nr=24:nf=-42:tn=1,agate=threshold=0.015:ratio=6:attack=3:release=150:range=0.03,lowpass=f=11000",
        "-ar", str(SR), dst], check=True)
    return load(dst)
def place(buf, sig, at, g=1.0):
    i = int(at * SR); j = min(len(buf), i + len(sig))
    if 0 <= i < len(buf): buf[i:j] += sig[:j - i] * g
def lp(x, f): return sosfilt(butter(4, f, "low", fs=SR, output="sos"), x)
def music(bpm, drop, end, dur):
    s = open(ROOT + "audio/music.py").read()
    s = s.replace("BPM = 116.0", f"BPM = {bpm}").replace("DROP = 2.8", f"DROP = {drop}").replace("END = 19.3", f"END = {end}")
    s = s.replace("place(drums, hat(), b + BEAT * 0.5 + 0.018, 0.9)", "place(drums, hat(), b + BEAT * 0.5 + 0.018, 0.3)")
    s = s.replace("place(drums, hat(True), b + BEAT * 0.75, 0.6)", "place(drums, hat(True), b + BEAT * 0.75, 0.15)")
    s = s.replace("place(drums, hat(), b, 0.4)", "place(drums, hat(), b, 0.15)")
    s = s.replace("riser(0.6), c - 0.6, 0.6)", "riser(0.6), c - 0.6, 0.15)")
    open("/tmp/mc_.py", "w").write(s)
    subprocess.run(["python3", "-I", "/tmp/mc_.py", "/tmp/mc_.wav", str(dur)], check=True, capture_output=True)
    m = load("/tmp/mc_.wav")[:int(SR * dur)]; m = lp(m, 9000); return m / np.abs(m).max()
def thud():
    t = T(0.25); return np.sin(2 * np.pi * (60 + 120 * np.exp(-t * 30)) * t) * np.exp(-t * 14) * 0.8
def swish():
    # tonal sweep instead of noise whoosh (no hiss)
    t = T(0.3); f = 300 + 1500 * (t / 0.3) ** 2
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.3) ** 2 * 0.12
def pop(f=1320):
    t = T(0.12); return np.sin(2 * np.pi * f * t) * np.exp(-t * 40) * 0.25
def build(name, dur, vos, fx_events=(), bpm=104, drop=0.15, end=None, mg=0.28):
    N = int(SR * dur); vo = np.zeros(N); fx = np.zeros(N)
    for n, at in vos: place(vo, clean_vo(n), at)
    for kind, at in fx_events: place(fx, {"thud": thud, "swish": swish, "pop": pop}[kind](), at)
    m = music(bpm, drop, end or dur - 2.5, dur)
    env = np.convolve(np.abs(vo), np.ones(2400) / 2400, "same"); d = 1 - 0.65 * np.clip(env / (env.max() + 1e-9) * 4, 0, 1)
    vo = vo / (np.abs(vo).max() + 1e-9) * 0.9
    hop = SR // 60; rms = [float(np.sqrt(np.mean(vo[k:k + hop] ** 2))) for k in range(0, N, hop)]
    mx = max(rms) or 1; json.dump([round(r / mx, 3) for r in rms], open(OUT + name + "_rms.json", "w"))
    mix = vo + fx + m[:N] * mg * d
    fade = int(SR * 0.5); mix[-fade:] *= np.linspace(1, 0, fade)
    mix = mix / max(1, np.abs(mix).max() / 0.95)
    raw = "/tmp/" + name + "_raw.wav"; sf.write(raw, mix, SR)
    # two-pass loudnorm
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", af, "-ar", str(SR), OUT + name + ".wav"], check=True)
    print(name, "ok")
