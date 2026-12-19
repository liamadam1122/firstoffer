"""Audio for the trend-format videos (tier list, made-up study, money taps, notes problem-solution)."""
import numpy as np, soundfile as sf, subprocess, json
from scipy.signal import resample_poly, butter, sosfilt
SR=48000; VO="/home/user/firstoffer/promo/video/public/vo/"; OUT="/home/user/firstoffer/promo/video/public/concepts/"
rng=np.random.default_rng(5)
def T(s): return np.arange(int(SR*s))/SR
def load(p):
    a,sr=sf.read(p,always_2d=True); a=a.mean(1)
    return resample_poly(a,SR,sr) if sr!=SR else a
def place(buf,sig,at,g=1.0):
    i=int(at*SR); j=min(len(buf),i+len(sig))
    if 0<=i<len(buf): buf[i:j]+=sig[:j-i]*g
def music(bpm,drop,end,dur):
    src=open("/home/user/firstoffer/promo/audio/music.py").read()
    src=src.replace("BPM = 116.0",f"BPM = {bpm}").replace("DROP = 2.8",f"DROP = {drop}").replace("END = 19.3",f"END = {end}")
    open("/tmp/m_.py","w").write(src); subprocess.run(["python3","-I","/tmp/m_.py","/tmp/m_.wav",str(dur)],check=True,capture_output=True)
    m=load("/tmp/m_.wav")[:int(SR*dur)]; return m/np.abs(m).max()
def thud():
    t=T(0.25); return np.sin(2*np.pi*(60+120*np.exp(-t*30))*t)*np.exp(-t*14)*0.8
def beep(f=1760):
    t=T(0.12); return np.sin(2*np.pi*f*t)*np.minimum(1,(0.12-t)*60)*0.3
def bell(f):
    t=T(1.2); return sum(np.sin(2*np.pi*f*h*t)*a for h,a in [(1,1),(2.76,.4),(5.4,.2)])*np.exp(-t*4)*0.18
def sleigh(d):
    t=T(d); n=rng.standard_normal(len(t)); y=sosfilt(butter(2,[6000,12000],'band',fs=SR,output='sos'),n)
    env=(np.sin(2*np.pi*t*4.4)>0.6).astype(float); return y*env*0.25
def key():
    t=T(0.04); n=rng.standard_normal(len(t)); return sosfilt(butter(2,[1500,6000],'band',fs=SR,output='sos'),n)*np.exp(-t*160)*0.5
def whoosh():
    t=T(0.35); n=rng.standard_normal(len(t)); return sosfilt(butter(2,[400,4000],'band',fs=SR,output='sos'),n)*np.sin(np.pi*t/0.35)**2*0.2
def finish(name,vo,fx,m,mg=0.3,duck=True):
    N=len(fx)
    if duck and np.abs(vo).max()>0:
        env=np.convolve(np.abs(vo),np.ones(2400)/2400,'same'); d=1-0.6*np.clip(env/env.max()*4,0,1)
    else: d=1
    vo=vo/(np.abs(vo).max()+1e-9)*0.9 if np.abs(vo).max()>0 else vo
    mix=vo+fx+m[:N]*mg*d; fade=int(SR*0.5); mix[-fade:]*=np.linspace(1,0,fade)
    sf.write(OUT+name+".wav",mix/max(1,np.abs(mix).max()/0.97),SR); print(name,"ok")

# Countdown "worst to best" (ef_dora)
VOS=[("cdes_0",0.15),("cdes_1",3.0),("cdes_2",5.5),("cdes_3",8.2),("cdes_4",10.6),("cdes_5",12.7),("cdes_6",15.6)]
N=int(SR*19); vo=np.zeros(N); fx=np.zeros(N)
for n,at in VOS: place(vo,load(VO+n+".wav"),at)
for at in [2.95,5.45,8.15,10.55,13.55]: place(fx,thud(),at); place(fx,whoosh(),at-0.3)
place(fx,whoosh(),16.4)
finish("CDES",vo,fx,music(104,0.15,16.5,19))
