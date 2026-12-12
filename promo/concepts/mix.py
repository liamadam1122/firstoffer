"""Mix concept voice lines + synthesized music + pops. Writes public/concepts/<id>.wav and <id>_rms.json."""
import json, numpy as np, soundfile as sf, sys
from scipy.signal import resample_poly
SR = 48000; FPS = 60
VO = "/home/user/firstoffer/promo/video/public/vo/"
OUT = "/home/user/firstoffer/promo/video/public/concepts/"
C = {
 "A": dict(total=12.0, music="/tmp/music_A.wav", lines=[("chat_0",0.5),("chat_1",3.0),("chat_2",5.4),("chat_3",8.0)], pops=[0.45,2.95,5.35,7.95], whoosh=[9.5]),
 "B": dict(total=10.5, music="/tmp/music_B.wav", lines=[("offi_0p",0.4),("offi_1p",1.8),("offi_2p",4.0),("offi_3p",6.3)], pops=[0.3,1.9,2.2,2.5], whoosh=[3.85,8.2]),
 "D": dict(total=12.5, music="/tmp/music_D.wav", lines=[("eschat_0",0.5),("eschat_1",3.0),("eschat_2",5.7),("eschat_3",8.5)], pops=[0.45,2.95,5.65,8.45], whoosh=[10.0]),
 "C": dict(total=10.5, music="/tmp/music_C.wav", lines=[("es_0",0.3),("es_1",2.3),("es_2",5.0),("es_3",7.7)], pops=[], whoosh=[2.2,4.9,7.6]),
}
def load(p):
    a, sr = sf.read(p, always_2d=True); a = a.mean(1)
    if sr != SR: a = resample_poly(a, SR, sr)
    return a
def pop():
    t = np.arange(int(SR*0.09))/SR; f = 900*np.exp(-t*30)+500
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*45)*0.35
def whoosh():
    t = np.arange(int(SR*0.35))/SR; n = np.random.default_rng(3).standard_normal(len(t))
    env = np.sin(np.pi*t/0.35)**2
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(2,[400,4000],'band',fs=SR,output='sos'), n)*env*0.18
for cid, c in C.items():
    N = int(SR*c["total"]); vo = np.zeros(N); fx = np.zeros(N)
    for name, at in c["lines"]:
        a = load(VO+name+".wav"); i = int(at*SR); j = min(N, i+len(a)); vo[i:j] += a[:j-i]
    for at in c["pops"]:
        p = pop(); i = int(at*SR); fx[i:i+len(p)] += p[:N-i]
    for at in c["whoosh"]:
        w = whoosh(); i = int(at*SR)-len(w)//2; fx[i:i+len(w)] += w[:N-i]
    m = load(c["music"])[:N]; m = np.pad(m, (0, N-len(m)))
    # duck music under voice
    env = np.convolve(np.abs(vo), np.ones(2400)/2400, 'same'); duck = 1 - 0.55*np.clip(env/ (env.max()+1e-9)*4, 0, 1)
    vo = vo/ (np.abs(vo).max()+1e-9)*0.9
    mix = vo + fx + m/(np.abs(m).max()+1e-9)*0.32*duck
    fade = int(SR*0.6); mix[-fade:] *= np.linspace(1,0,fade)
    sf.write(OUT+f"{cid}.wav", mix/ max(1, np.abs(mix).max()/0.97), SR)
    hop = SR//FPS; rms = [float(np.sqrt(np.mean(vo[k:k+hop]**2))) for k in range(0, N, hop)]
    mx = max(rms) or 1; json.dump([round(r/mx,3) for r in rms], open(OUT+f"{cid}_rms.json","w"))
    print(cid, "ok")
