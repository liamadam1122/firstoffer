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

# Tier list
TIER=[("tier_0",0.2),("tier_1",2.5),("tier_2",4.8),("tier_3",6.5),("tier_4",8.65),("tier_5",11.05),("tier_6",13.1)]
N=int(SR*16); vo=np.zeros(N); fx=np.zeros(N)
for n,at in TIER: place(vo,load(VO+n+".wav"),at)
for at in [4.3,6.0,8.15,10.55,12.6]: place(fx,thud(),at)
place(fx,whoosh(),13.0); place(fx,whoosh(),15.5)
finish("T",vo,fx,music(100,0.2,15.5,16))
# Made-up study (girl voice)
N=int(SR*12); vo=np.zeros(N); fx=np.zeros(N)
for n,at in [("st_0",0.2),("st_1",6.7),("st_2",9.0)]: place(vo,load(VO+n+".wav"),at)
place(fx,whoosh(),8.7); finish("S",vo,fx,music(124,0.0,8.8,12),mg=0.4)
# Money taps (original jingle, girl voice)
N=int(SR*11); fx=np.zeros(N); m=np.zeros(N); vo=np.zeros(N)
mel=[(0,659),(.25,659),(.5,659),(1,659),(1.25,659),(1.5,659),(2,659),(2.25,784),(2.5,523),(2.75,587),(3,659)]
for rep in range(3):
    for t0,f in mel: place(m,bell(f),0.2+rep*3.4+t0)
place(m,sleigh(11),0)
for at in [2.9,3.9,4.9,5.9,6.9]: place(fx,beep(),at); place(fx,beep(2349),at+0.13)
place(fx,whoosh(),8.4)
for n,at in [("mo_0",0.15),("mo_1",3.2),("mo_2",8.7)]: place(vo,load(VO+n+".wav"),at)
finish("M",vo,fx,m/np.abs(m).max(),mg=0.4)
# Notes problem-solution
N=int(SR*12.5); fx=np.zeros(N)
for a,b in [(0.6,2.9),(3.9,5.4)]:
    for at in np.arange(a,b,0.085)+rng.uniform(-0.02,0.02,len(np.arange(a,b,0.085))): place(fx,key(),at,0.8)
for a,b in [(3.0,3.6),(5.5,5.95)]:
    for at in np.arange(a,b,0.05): place(fx,key(),at,0.5)
place(fx,whoosh(),6.9); place(fx,beep(1320),8.2); place(fx,whoosh(),10.3)
vo=np.zeros(N)
for n,at in [("no_0",0.4),("no_1",6.1),("no_2",7.1),("no_3",10.5)]: place(vo,load(VO+n+".wav"),at)
finish("N",vo,fx*0.8,music(84,6.9,10.3,12.5),mg=0.3)
