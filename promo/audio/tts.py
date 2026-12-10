# Stand-in voice with Kokoro (Apache-2.0). Usage: python tts.py voice speed
import sys, json, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/ttsmodel/kokoro-v1.0.onnx", "/home/user/ttsmodel/voices-v1.0.bin")
voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
speed = float(sys.argv[2]) if len(sys.argv) > 2 else 1.05
lines = json.load(open("/home/user/promo/audio/script.json"))
for i, l in enumerate(lines):
    s, sr = k.create(l["text"], voice=voice, speed=speed, lang="en-us")
    sf.write(f"/home/user/promo/audio/vo_{i}.wav", s, sr)
    print(i, round(len(s)/sr, 2), l["text"])
