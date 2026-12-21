import sys; sys.path.insert(0, "/home/user/firstoffer/promo/concepts")
from clean_mix import build
VOS = [("cdes_0", 0.15), ("cdes_1", 3.0), ("cdes_2", 5.5), ("cdes_3", 8.2), ("cdes_4", 10.6), ("cdes_5", 12.7), ("cdes_6", 15.6)]
FX = [(k, at) for at in [2.95, 5.45, 8.15, 10.55, 13.55] for k, at in (("thud", at), ("swish", at - 0.3))] + [("swish", 16.4)]
build("CDES", 19, VOS, FX, bpm=104, drop=0.15, end=16.5)
