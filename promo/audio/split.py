import json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
x, sr = sf.read("take.wav")
x = resample_poly(x, 2, 1); sr = 48000
segs = [(0.866,1.726),(2.414,3.377),(3.689,4.378),(4.616,6.845),(7.078,7.666),(7.996,9.218),(9.429,11.318),(11.578,12.216),(12.518,13.967)]
place = [0.35, 3.3, 6.5, 8.5, 10.95, 12.3, 17.0, 19.7, 20.5]
DUR = 23.3
v = np.zeros(int(sr*DUR))
for (a,b),at in zip(segs,place):
    s = x[max(0,int((a-0.05)*sr)):int((b+0.15)*sr)].copy()
    f = int(0.012*sr); s[:f] *= np.linspace(0,1,f); s[-f*4:] *= np.linspace(1,0,f*4)
    i = int((at-0.05)*sr); v[i:i+len(s)] += s
sf.write("../voice.wav", v, sr, subtype="PCM_24"); print("voice placed")
