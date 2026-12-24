import sys; sys.path.insert(0, "/home/user/firstoffer/promo/concepts")
from clean_mix import build
VOS = [("mu_t0", 0.1), ("mu_m0", 3.2), ("mu_m1", 5.2), ("mu_t1", 6.6), ("mu_t2", 8.25), ("mu_m2", 12.6), ("mu_m3", 14.8)]
FX = [("pop", 2.2), ("pop", 3.2), ("pop", 4.3), ("pop", 5.2), ("swish", 8.1), ("swish", 11.55), ("pop", 11.7), ("pop", 12.6), ("pop", 14.8), ("thud", 14.85), ("swish", 16.9)]
build("MU", 19.5, VOS, FX, bpm=98, drop=6.6, end=17.0, mg=0.22)
