import sys, math, numpy as np
from multiprocessing import Pool
import g5core as G, g5frames as F
from g5cast import CAST, FAMILY
def one(args):
  kind, i = args; S = (CAST if kind == 'c' else FAMILY)[i]
  fr = F.cast_frames(S) if kind == 'c' else F.fam_frames(S); out = []
  for po, yaw, kw in fr:
    po['lean'] = (po.get('lean') or 0) + S.get('lean', 0)
    r = G.render(S, po, math.radians(yaw)); out.append(G.shade(S, *r, **kw))
  np.save(f'/tmp/g5/out_{kind}{i}.npy', np.stack(out)); print(kind, i, S['n'], flush=True); return i
if __name__ == '__main__':
  jobs = [('f', i) for i in range(7)] + [('c', i) for i in range(50)]
  with Pool(2) as p: list(p.imap_unordered(one, jobs))
