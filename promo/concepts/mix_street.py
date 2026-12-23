import sys; sys.path.insert(0, "/home/user/firstoffer/promo/concepts")
from clean_mix import build
VOS = [("si_q0", 0.15), ("si_a1", 2.05), ("si_a2", 4.45), ("si_a3", 7.3), ("si_q1", 9.75), ("si_a4", 10.45), ("si_q2", 15.0), ("si_a5", 16.0)]
FX = [("pop", 0.05), ("swish", 1.95), ("swish", 4.35), ("swish", 7.2), ("swish", 9.65), ("pop", 12.2), ("pop", 13.4), ("thud", 16.0), ("swish", 17.5)]
build("SI", 20, VOS, FX, bpm=100, drop=2.0, end=17.6, mg=0.22)
