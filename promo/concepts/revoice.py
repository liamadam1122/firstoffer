import json, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/ttsmodel/kokoro-v1.0.onnx", "/home/user/ttsmodel/voices-v1.0.bin")
voice, speed, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
lines = json.load(open("/home/user/firstoffer/promo/audio/script.json"))
SR=48000; buf=np.zeros(int(SR*23.3))
for i,l in enumerate(lines):
    a,sr = k.create(l["text"], voice=voice, speed=speed, lang="en-gb" if voice.startswith("b") else "en-us")
    a = resample_poly(a, SR, sr); s=int(l["at"]*SR); e=min(len(buf), s+len(a)); buf[s:e]+=a[:e-s]
    nxt = lines[i+1]["at"] if i+1<len(lines) else 23.3
    print(i, round(l["at"]+len(a)/SR,2), "next", nxt)
sf.write(out, buf/np.abs(buf).max()*0.9, SR)
