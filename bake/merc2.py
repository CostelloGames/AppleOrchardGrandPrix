# the Mercedes as a smooth lofted body: the side outline is the side drawing's, the cross-section is the front/rear drawings', wheels are cylinders
import numpy as np, os
from scipy import ndimage as nd
O = np.load('/tmp/hd2/car95.npy')
L = float(os.environ.get('LEN', '5.0')); SIDE, FRONT, REAR = O[2, 9], O[2, 0], O[2, 18]
a = SIDE[..., 3] > 0; xs = np.where(a.any(0))[0]; X0, X1 = xs.min(), xs.max(); GY = np.where(a.any(1))[0].max() + .5   # ground line
s = L / (X1 - X0 + 1)                                                    # metres per drawing pixel
top = np.array([np.where(a[:, x])[0].min() for x in range(X0, X1 + 1)], float); top = nd.gaussian_filter1d(top, 1.0)
ht = (GY - top + .5) * s                                                 # roofline height along the car
# wheels: where the outline reaches the ground; arch = wheel radius + a little
bot = np.array([np.where(a[:, x])[0].max() for x in range(X0, X1 + 1)], float)
low = bot >= GY - 1.6; lab, n = nd.label(low); WH = []
for i in range(1, n + 1):
  idx = np.where(lab == i)[0]
  if len(idx) < 3: continue
  span = np.where((bot >= bot[idx].mean() - 6) & (np.abs(np.arange(len(bot)) - idx.mean()) < 14))[0]; WH.append(((idx.mean()), ))
cxs = [w[0] for w in WH]; R = 8.6 * s; print('wheel centres px', np.round(cxs, 1), 'radius m', round(R, 3))
xc_m = (np.arange(len(ht)) - (len(ht) - 1) / 2) * s
wx = [(c - (len(ht) - 1) / 2) * s for c in cxs]
rocker = (GY - 56 + .5) * s
hb = np.full(len(ht), rocker); ends = (GY - nd.gaussian_filter1d(np.minimum(bot, 56).astype(float), 1.5) + .5) * s; hb = np.maximum(hb, ends)
for w in wx:
  d = np.abs(xc_m - w); m = d < R + .06; hb[m] = np.maximum(hb[m], R + np.sqrt(np.maximum(0, (R + .06) ** 2 - d[m] ** 2)) * .92)
# cross-section half-width against height, from the front and rear drawings (mirrors taken out)
def template(im):
  b = im[..., 3] > 0; ys = np.where(b.any(1))[0]; f = (GY - .5 - np.where(a.any(1))[0].min()) / (ys.max() - ys.min())   # match its height to the side view's
  hw = np.array([np.ptp(np.where(b[y])[0]) + 1 for y in range(ys.min(), ys.max() + 1)], float) / 2 * f
  hh = (ys.max() - np.arange(ys.min(), ys.max() + 1) + .5) * f
  hw = nd.median_filter(hw, 7, mode='nearest'); hw = nd.grey_opening(hw, 5); hw = nd.gaussian_filter1d(hw, 1.2)
  return hh[::-1] * s, hw[::-1] * s
fh, fw = template(FRONT); rh, rw = template(REAR); print('body half-width front', fw.max().round(2), 'rear', rw.max().round(2))
def halfw(h, xm):
  t = np.clip((xm / (L / 2) + 1) / 2, 0, 1); t = t * t * (3 - 2 * t)          # rear (x<0) to front (x>0)
  return (1 - t) * np.interp(h, rh, rw) + t * np.interp(h, fh, fw)
Wmax = max(fw.max(), rw.max())
NS = int(os.environ.get('NS', '320')); NA = int(os.environ.get('NA', '112'))
xi = np.linspace(0, len(ht) - 1, NS); xm = (xi - (len(ht) - 1) / 2) * s; HT = np.interp(xi, np.arange(len(ht)), ht); HB = np.interp(xi, np.arange(len(ht)), hb)
u = np.abs(xm) / (L / 2); pf = np.where(xm > 0, 4.5, 5.5); plan = Wmax * np.power(np.clip(1 - u ** pf, 0, 1), 1 / pf)   # rounded corners seen from above
verts = []
for k in range(NS):
  h0, h1 = HB[k], HT[k]; hs = np.linspace(h0, h1, 60); w = np.minimum(halfw(hs, xm[k]), plan[k])
  rt = min(.22, (h1 - h0) * .45); rb = min(.07, (h1 - h0) * .2)
  w = w * np.sqrt(np.clip(1 - np.clip((hs - (h1 - rt)) / rt, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(1 - np.clip(((h0 + rb) - hs) / rb, 0, 1) ** 2, 0, 1))
  w = np.maximum(w, 1e-3)
  ring = np.concatenate([np.c_[w, hs], np.c_[-w[::-1], hs[::-1]]])      # right side up, left side down: a closed loop
  seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[ring, ring[:1]], axis=0).T))]; tt = np.linspace(0, seg[-1], NA, endpoint=False)
  rz = np.interp(tt, seg, np.r_[ring[:, 0], ring[0, 0]]); ry = np.interp(tt, seg, np.r_[ring[:, 1], ring[0, 1]])
  verts.append(np.c_[np.full(NA, xm[k]), ry, rz])
V = np.concatenate(verts); F = []
for k in range(NS - 1):
  for j in range(NA):
    a0, a1, b0, b1 = k * NA + j, k * NA + (j + 1) % NA, (k + 1) * NA + j, (k + 1) * NA + (j + 1) % NA; F += [[a0, b0, b1], [a0, b1, a1]]
# caps at nose and tail
for k, flip in ((0, True), (NS - 1, False)):
  c = len(V); V = np.r_[V, [V[k * NA:(k + 1) * NA].mean(0)]]
  for j in range(NA): t = [c, k * NA + j, k * NA + (j + 1) % NA]; F.append(t[::-1] if flip else t)
F = np.array(F); body_nv = len(V)
# wheels: tyre cylinders with a rim face on each side
TW = .27; NW = 40; wz = Wmax - TW / 2 - .03
for w in wx:
  for sd in (1, -1):
    base = len(V); ang = np.linspace(0, 2 * np.pi, NW, endpoint=False); cy = R
    for z in (sd * (wz - TW / 2), sd * (wz + TW / 2)):
      V = np.r_[V, np.c_[w + R * np.cos(ang), cy + R * np.sin(ang), np.full(NW, z)]]
    V = np.r_[V, [[w, cy, sd * (wz + TW / 2)]], [[w, cy, sd * (wz - TW / 2)]]]
    for j in range(NW):
      j2 = (j + 1) % NW; q = [[base + j, base + NW + j, base + NW + j2], [base + j, base + NW + j2, base + j2]]
      F = np.r_[F, np.array(q)[:, ::-1] if sd > 0 else q]
      F = np.r_[F, [[base + 2 * NW, base + NW + j, base + NW + j2][::(1 if sd > 0 else -1)]], [[base + 2 * NW + 1, base + j2, base + j][::(1 if sd > 0 else -1)]]]
print('verts', len(V), 'tris', len(F), 'L W H', np.ptp(V[:, 0]).round(2), np.ptp(V[:, 2]).round(2), V[:, 1].max().round(2))
np.save('/tmp/merc/v.npy', V); np.save('/tmp/merc/f.npy', F); np.save('/tmp/merc/meta.npy', np.r_[s, GY, X0, X1, body_nv])
