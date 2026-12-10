# cut ChatGPT's two looking-down car sheets (23.5 and 30 deg, 37 turns at 5 deg each) into 150 x 84 cells, scaled to match the 95-view car
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC = {30: '/mnt/user-data/uploads/343828f9-image.png', 23.5: '/mnt/user-data/uploads/8627be23-image.png'}
CW, CH = 150, 84; OLD = np.load('/tmp/hd2/car95.npy'); SIDE = int(np.ptp(np.where(OLD[0, 9, ..., 3].any(0))[0]) + 1)
out = np.zeros((2, 37, CH, CW, 4), np.uint8)
for r, p in enumerate((30, 23.5)):
  im = np.array(Image.open(SRC[p]).convert('RGB')).astype(int)
  bg = np.median(np.concatenate([im[-1], im[:, -1]]), 0); m = np.abs(im - bg).sum(-1) > 45
  rows = m.sum(1); bands = []; on = False
  for y, v in enumerate(rows):
    if v > 3 and not on: on = True; s = y
    if v <= 3 and on: on = False; bands.append((s, y))
  bands = [b for b in bands if b[1] - b[0] > 45]; assert len(bands) == 5, bands
  cars = []
  for y0, y1 in bands:
    proj = m[y0:y1].sum(0); S = []; on = False
    for x, v in enumerate(proj):
      if v > 1 and not on: on = True; s = x
      if v <= 1 and on: on = False; S.append((s, x))
    M = []
    for q in S:
      if M and q[0] - M[-1][1] < 14: M[-1] = (M[-1][0], q[1])
      else: M.append(q)
    S = [q for q in M if q[1] - q[0] > 30]; cars += [(y0, y1, a, b) for a, b in S]
  assert len(cars) == 37, (p, len(cars))
  cut = []
  for y0, y1, x0, x1 in cars:
    ya, yb, xa, xb = max(0, y0 - 3), y1 + 3, max(0, x0 - 3), x1 + 3
    k = m[ya:yb, xa:xb]; lab, n = nd.label(k); sz = nd.sum(k, lab, range(1, n + 1))
    k = nd.binary_fill_holes(np.isin(lab, [i + 1 for i in range(n) if sz[i] > max(15, sz.max() * .02)])); k = nd.binary_erosion(k, iterations=1)
    ys, xs = np.where(k); a0, a1, b0, b1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([im[ya:yb, xa:xb][a0:a1, b0:b1], k[a0:a1, b0:b1] * 255]).astype(np.uint8); cut.append(rgba)
  sc = SIDE / cut[18].shape[1]   # rot 90 side view as wide as the old car's side view
  for c, rgba in enumerate(cut):
    h, w = rgba.shape[:2]; W, H = max(1, round(w * sc)), max(1, round(h * sc))
    rgb = np.array(Image.fromarray(rgba[..., :3]).resize((W, H), Image.LANCZOS)); al = np.array(Image.fromarray(rgba[..., 3]).resize((W, H), Image.BILINEAR)) > 127
    cell = np.zeros((CH, CW, 4), np.uint8); hh, ww = min(H, CH), min(W, CW); oy, ox = (CH - hh) // 2, (CW - ww) // 2
    cell[oy:oy + hh, ox:ox + ww, :3] = rgb[:hh, :ww]; cell[oy:oy + hh, ox:ox + ww, 3] = al[:hh, :ww] * 255
    red = (cell[..., 0] > 150) & (cell[..., 1] < 90) & (cell[..., 3] > 0)
    if c % 4 == 2: print(p, c * 5, 'size', W, H, 'red at', round(np.where(red)[1].mean() - 75) if red.sum() > 2 else None)
    out[r, c] = cell
np.save('/tmp/hd2/carhi.npy', out)
g = Image.new('RGBA', (37 * CW // 2 + 75, 4 * CH), (60, 60, 66, 255))
for r in range(2):
  for c in range(37): g.alpha_composite(Image.fromarray(out[r, c]), ((c % 19) * CW // 2 * 1, (r * 2 + c // 19) * CH)) if False else None
g = Image.new('RGBA', (10 * CW, 8 * CH), (60, 60, 66, 255))
for r in range(2):
  for c in range(37): g.alpha_composite(Image.fromarray(out[r, c]), ((c % 10) * CW, (r * 4 + c // 10) * CH))
g.save('/tmp/hd2/carhi_cut.png')
