import sys; sys.path.insert(0, "/home/user/firstoffer/promo/concepts")
from clean_mix import build
VOS = [("lu_0", 0.2), ("lu_1", 2.9), ("lu_2", 5.7), ("lu_3", 7.6), ("lu_4", 10.6), ("lu_5", 12.0)]
FX = [("swish", 2.7), ("pop", 6.3), ("pop", 6.9), ("swish", 7.45), ("swish", 10.35), ("pop", 11.95), ("thud", 12.0), ("swish", 14.3)]
build("LU", 17, VOS, FX, bpm=96, drop=2.8, end=14.5, mg=0.26)
