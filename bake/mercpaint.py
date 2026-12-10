# paint the Mercedes surface from the drawings: each point takes its colour from the drawings that look at it most squarely and can see it
import numpy as np, pickle
from PIL import Image
v = np.load('/tmp/merc/v.npy'); fc = np.load('/tmp/merc/f.npy')
fn = np.cross(v[fc[:, 1]] - v[fc[:, 0]], v[fc[:, 2]] - v[fc[:, 0]]); n = np.zeros_like(v)
for j in range(3): np.add.at(n, fc[:, j], fn)
n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
if ((v - v.mean(0)) * n).sum(1).mean() < 0: n = -n                       # normals point out of the car
O = np.load('/tmp/hd2/car95.npy'); Hh = np.load('/tmp/hd2/carhi.npy')
# blueprint painting: only the cleanest views, each projected straight on
views = [(90, 0, O[2, 9]), (0, 0, O[2, 0]), (180, 0, O[2, 18]), (90, 30, Hh[0, 18]), (0, 30, Hh[0, 0]), (180, 30, Hh[0, 36]),
         (45, 8.5, O[1, 4]), (135, 8.5, O[1, 13]) ]
views[6] = (40, 8.5, O[1, 4]); views[7] = (130, 8.5, O[1, 13])
views += [(-y, p, im[:, ::-1]) for y, p, im in views if 0 < y < 180]
EXP = 4
def basis(yaw, pit):
  t, f = np.radians(yaw), np.radians(pit); c = np.array([np.cos(f) * np.cos(t), np.sin(f), np.cos(f) * np.sin(t)])
  r = np.cross(-c, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, -c); return c, r, u
acc = np.zeros((len(v), 3)); wsum = np.zeros(len(v)); best = np.zeros(len(v)); bcol = np.zeros((len(v), 3))
for i, (yaw, pit, im) in enumerate(views):
  c, r, u = basis(yaw, pit); mh, mw = im.shape[:2]
  # line each drawing up with the model: one scale and an offset, from the outline's box
  px_, py_ = v @ r, -(v @ u); ys_, xs_ = np.where(im[..., 3] > 0)
  k = (np.ptp(xs_) + 1 + np.ptp(ys_) + 1) / (np.ptp(px_) + np.ptp(py_)); ox = (xs_.min() + xs_.max() + 1) / 2 - k * (px_.min() + px_.max()) / 2; oy = (ys_.min() + ys_.max() + 1) / 2 - k * (py_.min() + py_.max()) / 2
  sx, sy, dep = v @ r * k + ox, -(v @ u) * k + oy, v @ c
  # visibility: a depth buffer at four times the drawing's resolution, filled from the triangles' centres and corners
  S = 4; zb = np.full((mh * S, mw * S), -1e9)
  for pts in (v, v[fc].mean(1)):
    px, py, pd = np.round((pts @ r * k + ox) * S).astype(int), np.round((-(pts @ u) * k + oy) * S).astype(int), pts @ c
    for dx in (-1, 0, 1):
      for dy in (-1, 0, 1):
        X, Y = np.clip(px + dx, 0, mw * S - 1), np.clip(py + dy, 0, mh * S - 1); np.maximum.at(zb, (Y, X), pd)
  X, Y = np.clip(np.round(sx * S).astype(int), 0, mw * S - 1), np.clip(np.round(sy * S).astype(int), 0, mh * S - 1)
  vis = dep >= zb[Y, X] - .06
  xi, yi = np.clip(np.round(sx).astype(int), 0, mw - 1), np.clip(np.round(sy).astype(int), 0, mh - 1)
  a = im[yi, xi, 3] > 0; col = im[yi, xi, :3].astype(float)
  d = np.clip(n @ c, 0, 1); w = d ** EXP * vis * a * (1. if yaw % 90 == 0 else .35)
  acc += w[:, None] * col; wsum += w
  better = w > best; best[better] = w[better]; bcol[better] = col[better]
col = np.where(wsum[:, None] > 1e-6, acc / np.maximum(wsum, 1e-9)[:, None], 22)
col = .35 * col + .65 * np.where(best[:, None] > 0, bcol, col)              # half the sharp best view, half the blend: keeps detail, hides seams
np.save('/tmp/merc/col.npy', col.astype(np.uint8)); np.save('/tmp/merc/nout.npy', n)
print('unpainted', (wsum <= 1e-6).sum(), 'of', len(v))
