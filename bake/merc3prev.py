# preview: paint the grid with the same blueprint projection the game will use, and render it from a few angles
import numpy as np, json, re
from PIL import Image
P = np.load('/tmp/merc/P.npy'); NS, NA = P.shape[:2]; V = P.reshape(-1, 3); AT = np.array(Image.open('/tmp/merc/atlas.png')).astype(float)
meta = json.loads(re.search(r'const MERC = (\{.*?\});', open('/home/claude/orchard/src/merc.js').read()).group(1))
F = []
for k in range(NS - 1):
  j = np.arange(NA); a0, a1, b0, b1 = k * NA + j, k * NA + (j + 1) % NA, (k + 1) * NA + j, (k + 1) * NA + (j + 1) % NA; F += list(np.c_[a0, b0, b1]) + list(np.c_[a0, b1, a1])
F = np.array(F); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
for j in range(3): np.add.at(N, F[:, j], fn)
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
if ((V - V.mean(0)) * N).sum(1).mean() < 0: N = -N
L, H = meta['L'], meta['H']; R = meta['rects']
def samp(name, u, v):
  r = R[name]; x = (r[0] + u * (r[2] - r[0])) * 1024; y = (r[1] + v * (r[3] - r[1])) * 1024
  return AT[np.clip(y.astype(int), 0, 1023), np.clip(x.astype(int), 0, 1023)]
x, y, z = V.T; ux = x / L + .5
cs = samp('side', ux, 1 - y / H); ct = samp('top', ux, .5 + z / (2 * meta['topW'])); cf = samp('front', .5 - z / (2 * meta['frW']), 1 - y / H); cr = samp('rear', .5 + z / (2 * meta['reW']), 1 - y / H)
ws, wt, wf, wr = np.abs(N[:, 2]) ** 3, np.clip(N[:, 1], 0, 1) ** 3, np.clip(N[:, 0], 0, 1) ** 3, np.clip(-N[:, 0], 0, 1) ** 3
col = (cs * ws[:, None] + ct * wt[:, None] + cf * wf[:, None] + cr * wr[:, None]) / (ws + wt + wf + wr + 1e-6)[:, None]
col[N[:, 1] < -.5] = 18
np.save('/tmp/merc/v.npy', V); np.save('/tmp/merc/f.npy', F); np.save('/tmp/merc/col.npy', col.astype(np.uint8))
