# carve the Mercedes out of a block so its outline matches the ChatGPT drawings from every angle, then smooth it into a polygon surface
import numpy as np, time, os
from scipy import ndimage as nd
O = np.load('/tmp/hd2/car95.npy'); Hh = np.load('/tmp/hd2/carhi.npy')
K = float(os.environ.get('PXM', '24.7'))          # drawing pixels per metre (the side view is 126 px for a 5.1 m car)
VX = float(os.environ.get('VX', '.03'))           # voxel size, metres
views = []
for r, p in enumerate([17, 8.5, 0, -8.5, -17]):
  for c in range(19): views.append((c * 10, p, O[r, c]))
for r, p in enumerate([30, 23.5]):
  for c in range(37): views.append((c * 5, p, Hh[r, c]))
# the car is the same on both sides: a drawing at turn t is the mirror of the view from turn -t
views += [(-y, p, im[:, ::-1]) for y, p, im in views if 0 < y < 180]
def basis(yaw, pit):
  t, f = np.radians(yaw), np.radians(pit); c = np.array([np.cos(f) * np.cos(t), np.sin(f), np.cos(f) * np.sin(t)])
  r = np.cross(-c, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, -c); return c, r, u
Lb, Wb, Hb = 5.5, 2.6, 1.9
xs = np.arange(-Lb / 2, Lb / 2, VX) + VX / 2; ys = np.arange(0, Hb, VX) + VX / 2; zs = np.arange(-Wb / 2, Wb / 2, VX) + VX / 2
G = np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1).reshape(-1, 3)
masks = [nd.binary_dilation(im[..., 3] > 0, iterations=1) for _, _, im in views]
off = [None] * len(views)
occ = (np.abs(G[:, 0]) < 5.18 / 2) & (np.abs(G[:, 2]) < 1.92 / 2) & (G[:, 1] < 1.50)   # start from a real S-Class's box
for it in range(int(os.environ.get('IT', '5'))):
  t0 = time.time(); P = G[occ]; miss = np.zeros(len(G), np.int32)
  for i, (yaw, pit, im) in enumerate(views):
    c, r, u = basis(yaw, pit); m = masks[i]; mh, mw = m.shape
    sx, sy = P @ r, -(P @ u)
    ys_, xs_ = np.where(im[..., 3] > 0); dw, dh = np.ptp(xs_) + 1, np.ptp(ys_) + 1
    k = (dw + dh) / ((np.ptp(sx) + VX) + (np.ptp(sy) + VX))          # each drawing gets its own scale: ChatGPT didn't keep one
    ox = (xs_.min() + xs_.max()) / 2 - k * (sx.min() + sx.max()) / 2; oy = (ys_.min() + ys_.max()) / 2 - k * (sy.min() + sy.max()) / 2
    off[i] = (k, ox, oy)
    xi, yi = np.round(G @ r * k + ox).astype(int), np.round(-(G @ u) * k + oy).astype(int); inb = (xi >= 0) & (xi < mw) & (yi >= 0) & (yi < mh)
    inside = np.zeros(len(G), bool); inside[inb] = m[yi[inb], xi[inb]]; miss += ~inside
  occ = (miss / len(views) <= float(os.environ.get('TOL', '.06'))) & (G[:, 1] < 1.6) & (np.abs(G[:, 2]) < 1.2) & (np.abs(G[:, 0]) < 2.75)
  occ3 = occ.reshape(len(xs), len(ys), len(zs)); lab, n = nd.label(occ3); sz = nd.sum(occ3, lab, range(1, n + 1)); occ3 = lab == (np.argmax(sz) + 1)
  occ = occ3.reshape(-1); P = G[occ]; ks = np.array([o[0] for o in off])
  print(it, 'kept', occ.sum(), 'L W H', (np.ptp(P[:, 0]) + VX).round(2), (np.ptp(P[:, 2]) + VX).round(2), (np.ptp(P[:, 1]) + VX).round(2), 'low', (P[:, 1].min() - VX / 2).round(2), 'scale px/m', ks.min().round(1), np.median(ks).round(1), ks.max().round(1), round(time.time() - t0, 1), 's')
np.save('/tmp/merc/occ.npy', occ3); np.save('/tmp/merc/grid.npy', np.array([xs[0], ys[0], zs[0], VX, len(xs), len(ys), len(zs)]))
import pickle; pickle.dump(off, open('/tmp/merc/off.pkl', 'wb'))
