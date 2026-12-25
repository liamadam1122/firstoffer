import sys; sys.path.insert(0, "/home/user/firstoffer/promo/concepts")
from clean_mix import build
VOS = [("rp_0", 0.05), ("rp_1", 2.8), ("rp_2", 5.3), ("rp_3", 9.2), ("rp_4", 11.3), ("rp_5", 13.7), ("rp_6", 15.3)]
FX = [("thud", 0.0), ("thud", 0.9), ("swish", 2.65), ("swish", 5.15), ("pop", 6.4), ("pop", 7.6), ("pop", 10.0), ("swish", 11.15), ("pop", 12.0), ("thud", 12.2), ("swish", 13.55), ("thud", 13.65), ("swish", 14.95)]
build("RP", 17.5, VOS, FX, bpm=104, drop=0.0, end=15.0, mg=0.24)
