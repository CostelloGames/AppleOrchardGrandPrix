import sys, math, numpy as np
from PIL import Image
import g5core as G, g5poses as P
from g5cast import CAST, FAMILY
def frame(S, po, yaw, **kw):
  po['lean'] = (po.get('lean') or 0) + S.get('lean', 0)
  r = G.render(S, po, math.radians(yaw)); return G.shade(S, *r, **kw)
def sheet(tiles, path, cw=60, z=3, nc=None):
  nc = nc or len(tiles); x0 = (88 - cw) // 2
  im = Image.new('RGBA', (nc * cw, ((len(tiles) + nc - 1) // nc) * 76), (58, 58, 64, 255))
  for i, t in enumerate(tiles): im.alpha_composite(Image.fromarray(np.ascontiguousarray(t[10:86, x0:x0 + cw]), 'RGBA'), ((i % nc) * cw, (i // nc) * 76))
  im.resize((im.width * z, im.height * z), Image.NEAREST).save(path)
def big(S, path):
  T = [frame(S, P.idle(0), y) for y in (0, 45, 90)]
  im = Image.new('RGBA', (3 * 40, 70), (58, 58, 64, 255))
  for i, t in enumerate(T): im.alpha_composite(Image.fromarray(np.ascontiguousarray(t[16:86, 24:64]), 'RGBA'), (i * 40, 0))
  im.resize((im.width * 6, im.height * 6), Image.NEAREST).save(path)
if __name__ == '__main__' and len(sys.argv) > 3:
  S = (FAMILY + CAST)[[s['n'] for s in FAMILY + CAST].index(sys.argv[1])]; big(S, sys.argv[2]); sys.exit()
if __name__ == '__main__':
  pass
  names = sys.argv[3:] if len(sys.argv) > 3 else None
  T = []
  for nm in (sys.argv[1].split(',')):
    S = (FAMILY + CAST)[[s['n'] for s in FAMILY + CAST].index(nm)]
    T += [frame(S, P.idle(0), y) for y in (0, 45, 90, 180)] + [frame(S, P.walk(k), 90) for k in (1, 3)]
  sheet(T, sys.argv[2], nc=12, z=2)
