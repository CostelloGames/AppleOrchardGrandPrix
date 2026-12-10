# cut ChatGPT's 95-view car sheet (5 tilts x 19 turns) into sprite cells; find which way the nose points in the side views
import numpy as np
from PIL import Image
from scipy import ndimage as nd
im = np.array(Image.open('/mnt/user-data/uploads/7ac1f7f4-image.png').convert('RGB')).astype(int); H, W = im.shape[:2]
bg = np.median(np.concatenate([im[0], im[-1]]), 0); m = np.abs(im - bg).sum(-1) > 60
rows = m.sum(1); bands = []; on = False
for y, v in enumerate(rows):
  if v > 3 and not on: on = True; s = y
  if v <= 3 and on: on = False; bands.append((s, y))
bands = [b for b in bands if b[1] - b[0] > 15]; assert len(bands) == 5, bands
CW, CH = 150, 84; out = np.zeros((5, 19, CH, CW, 4), np.uint8); info = []
for r, (y0, y1) in enumerate(bands):
  sub = m[max(0, y0 - 6):y1 + 6]; proj = sub.sum(0); S = []; on = False
  for x, v in enumerate(proj):
    if v > 1 and not on: on = True; s = x
    if v <= 1 and on: on = False; S.append((s, x))
  M = []
  for q in S:
    if M and q[0] - M[-1][1] < 12: M[-1] = (M[-1][0], q[1])
    else: M.append(q)
  S = [q for q in M if q[1] - q[0] > 15]; assert len(S) == 19, (r, len(S), S)
  for c, (x0, x1) in enumerate(S):
    ya, yb, xa, xb = max(0, y0 - 6), y1 + 6, max(0, x0 - 3), x1 + 3
    k = m[ya:yb, xa:xb]; lab, n = nd.label(k); sz = nd.sum(k, lab, range(1, n + 1)); big = int(np.argmax(sz)) + 1
    k = nd.binary_fill_holes(np.isin(lab, [i + 1 for i in range(n) if sz[i] > max(15, sz.max() * .02)])); k = nd.binary_erosion(k, iterations=1)   # trim the paper halo
    ys, xs = np.where(k); rgb = im[ya:yb, xa:xb]
    a0, a1, b0, b1 = ys.min(), ys.max(), xs.min(), xs.max(); h, w = a1 - a0 + 1, b1 - b0 + 1
    cell = np.zeros((CH, CW, 4), np.uint8); oy, ox = (CH - h) // 2, (CW - w) // 2
    sub_rgb = rgb[a0:a1 + 1, b0:b1 + 1]; sub_k = k[a0:a1 + 1, b0:b1 + 1]
    hh, ww = min(h, CH), min(w, CW)
    cell[oy:oy + hh, ox:ox + ww, :3] = sub_rgb[:hh, :ww]; cell[oy:oy + hh, ox:ox + ww, 3] = sub_k[:hh, :ww] * 255
    if 9 <= c <= 13: cell = cell[:, ::-1].copy()   # ChatGPT drew 90-130 deg mirrored (nose left): turn them so every view has the nose pointing right
    out[r, c] = cell
    red = (rgb[..., 0] > 150) & (rgb[..., 1] < 90) & k
    info.append((r, c, w, h, (np.where(red)[1].mean() - (b0 + b1) / 2) if red.any() else None))
np.save('/tmp/hd2/car95.npy', out)
for r, c, w, h, rx in info:
  if c in (0, 5, 9, 13, 18): print(r, c, 'w', w, 'h', h, 'red at', None if rx is None else round(rx))
g = Image.new('RGBA', (19 * CW, 5 * CH), (60, 60, 66, 255))
for r in range(5):
  for c in range(19): g.alpha_composite(Image.fromarray(out[r, c]), (c * CW, r * CH))
g.save('/tmp/hd2/car95_cut.png')
