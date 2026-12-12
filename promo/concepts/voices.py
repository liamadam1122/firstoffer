import soundfile as sf, sys
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/ttsmodel/kokoro-v1.0.onnx", "/home/user/ttsmodel/voices-v1.0.bin")
print(sorted(k.get_voices()))
L = [
 ("chat_0","af_heart",1.08,"en-us","where are you even finding all these jobs?"),
 ("chat_1","am_puck",1.08,"en-us","this app. it shows first jobs near you."),
 ("chat_2","am_puck",1.1,"en-us","swipe right, and it writes the email for you."),
 ("chat_3","af_heart",1.08,"en-us","wait. send it. right now."),
 ("offi_0","am_puck",1.12,"en-us","Hi! I'm Offi."),
 ("offi_1","am_puck",1.12,"en-us","I find first jobs near you."),
 ("offi_2","am_puck",1.12,"en-us","You swipe right. I write the email."),
 ("offi_3","am_puck",1.12,"en-us","You just hit send. Easy."),
 ("es_0","ef_dora",1.05,"es","¿Buscas tu primer trabajo?"),
 ("es_1","ef_dora",1.1,"es","Cafeterías. Tiendas. Hoteles. Cerca de ti."),
 ("es_2","ef_dora",1.05,"es","Desliza, guarda, y te escribe el email."),
 ("es_3","ef_dora",1.05,"es","first offer. Gratis."),
]
for n,v,s,lang,t in L:
    a,sr = k.create(t, voice=v, speed=s, lang=lang)
    sf.write(n+".wav", a, sr); print(n, round(len(a)/sr,2))
