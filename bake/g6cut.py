# Generation 6: ChatGPT sprite sheets, 5 directions x (stand + 8 walk), cut to 60 x 88 cells, every frame exactly 56 px tall
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
CW, CH, FEET, HT = 60, 88, 84, 56
LABEL, TITLE, STANDLAST = .13, True, False
def cutsheet(path, HT=56):
  im = np.array(Image.open(path).convert('RGB')).astype(int); H, W = im.shape[:2]
  m = (255 * 3 - im.sum(-1)) > 60
  full = m.sum(1) > W * .6; m[full] = False                                   # rules across the sheet (under the title, between rows)
  for y in np.where(full)[0]: m[max(0, y - 2):y + 3] = False
  # vertical divider lines: one unbroken run of dark down most of the sheet (a column of stacked figures has gaps between the rows)
  run = np.zeros(W, int)
  for x in range(W):
    c = m[:, x].astype(np.int8); d = np.diff(np.concatenate([[0], c, [0]])); st = np.where(d == 1)[0]; en = np.where(d == -1)[0]
    run[x] = (en - st).max() if len(st) else 0
  hi = run > H * .4
  x = 0
  while x < W:
    if hi[x]:
      x2 = x
      while x2 < W and hi[x2]: x2 += 1
      if x2 - x <= 6: m[:, max(0, x - 5):x2 + 5] = False
      x = x2
    else: x += 1
  # row labels down the left: everything left of the first column of figures
  m[:, :int(W * LABEL)] = False
  if TITLE: m[:int(H * .1)] = False
  rows = m.sum(1); bands = []; on = False
  for y, v in enumerate(rows):
    if v > 3 and not on: on = True; s = y
    if v <= 3 and on: on = False; bands.append((s, y))
  bands = [b for b in bands if b[1] - b[0] > 40]; assert len(bands) == 5, (path, bands)
  out = np.zeros((5, 9, CH, CW, 4), np.uint8); allpx = []; report = []
  for r, (y0, y1) in enumerate(bands):
    sub = m[y0 - 4:y1 + 4]; proj = sub.sum(0); S = []; on = False
    for x, v in enumerate(proj):
      if v > 1 and not on: on = True; s = x
      if v <= 1 and on: on = False; S.append((s, x))
    M = []
    for q in S:                                              # a figure split by a thin gap (an arm swung clear) is still one figure
      if M and q[0] - M[-1][1] < 24: M[-1] = (M[-1][0], q[1])
      else: M.append(q)
    S = [q for q in M if q[1] - q[0] > 10]; assert len(S) == 9, (r, S)
    if STANDLAST: S = S[-1:] + S[:-1]
    for c, (x0, x1) in enumerate(S):
      k = m[y0 - 4:y1 + 4, x0 - 3:x1 + 3]; lab, n = nd.label(k); sz = nd.sum(k, lab, range(1, n + 1)); big = int(np.argmax(sz)) + 1
      by, bx = np.where(lab == big); keep = [big]
      for i in range(1, n + 1):
        if i == big or sz[i - 1] < 6: continue
        yy, xx = np.where(lab == i)
        if yy.min() >= by.min() - 16 and yy.max() <= by.max() + 1 and xx.min() >= bx.min() - 8 and xx.max() <= bx.max() + 8: keep.append(i)
      k = np.isin(lab, keep)
      ys, xs = np.where(k); a0, a1, b0, b1 = ys.min(), ys.max(), xs.min(), xs.max()
      rgb = im[y0 - 4:y1 + 4, x0 - 3:x1 + 3][a0:a1 + 1, b0:b1 + 1].astype(float); k = nd.binary_fill_holes(k[a0:a1 + 1, b0:b1 + 1]).astype(float)
      sc = HT / k.shape[0]; h, w = k.shape; nh, nw = max(1, round(h * sc)), max(1, round(w * sc))
      A = np.array(Image.fromarray((k * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) / 255.
      ki = nd.binary_erosion(k > 0, iterations=2).astype(float)
      Ai = np.array(Image.fromarray((ki * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) / 255.
      P = np.stack([np.array(Image.fromarray(np.clip(rgb[..., i] * ki, 0, 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) for i in range(3)], -1) / 255.
      col = np.clip(P / np.maximum(Ai, 1e-3)[..., None], 0, 1) * 255; col[Ai < .15] = (24, 20, 20)
      a = nd.binary_fill_holes(A > .45)
      ys, xs = np.where(a[: int(nh * .55)]); cx = xs.mean(); ox, oy = int(round(CW / 2 - cx)), FEET - nh
      for y in range(nh):
        for x in range(nw):
          if a[y, x] and 0 <= y + oy < CH and 0 <= x + ox < CW: out[r, c, y + oy, x + ox, :3] = col[y, x]; out[r, c, y + oy, x + ox, 3] = 255; allpx.append(col[y, x])
  pal = np.array(Image.fromarray(np.array(allpx, np.uint8)[None]).quantize(32, method=Image.MEDIANCUT).getpalette()[:96]).reshape(32, 3)
  rgb = out[..., :3].reshape(-1, 3).astype(int); d = ((rgb[:, None] - pal[None]) ** 2).sum(-1); out[..., :3] = pal[d.argmin(1)].reshape(out[..., :3].shape)
  out[..., :3][out[..., 3] == 0] = 0
  return out
def check(out):
  hs = []; holes = 0; fringe = 0; widths = []
  for r in range(5):
    for c in range(9):
      a = out[r, c, ..., 3] > 0; ys = np.where(a.any(1))[0]; hs.append(ys.max() - ys.min() + 1)
      holes += int((nd.binary_fill_holes(a) & ~a).sum())
      edge = a & ~nd.binary_erosion(a); px = out[r, c, ..., :3][edge].astype(int); fringe += int((px.sum(1) > 600).sum())
      if c == 0: widths.append(int(np.ptp(np.where(a.any(0))[0]) + 1))
  return dict(height_min=min(hs), height_max=max(hs), holes=holes, white_fringe_px=fringe, stand_widths=widths)
HTS = {'Suit': 57, 'Woman in olive': 53, 'Mechanic': 56, 'Punk': 58, 'Drifter': 55, 'Police officer': 57}
NAMES = ['Suit', 'Woman in olive', 'Mechanic', 'Punk', 'Drifter', 'Police officer']
FILES = ['5399e94c', 'cafc873f', 'd34b791c', 'bb553a2d', '91e15936', 'afaabb85']
NEW = [  # name, file, height, label column (fraction of width), has title, stand in the last column
  ('Red dress', '817d128b', 54, .13, False, False), ('Lingerie', '3dd8606e', 54, .12, False, True), ('Slit dress', '3926875f', 54, .12, False, False),
  ('Studded punk', '75d50792', 58, .13, False, False), ('Backpack kid', '2dc9bb64', 55, .13, True, False), ('Beanie', 'b74ac403', 56, .13, True, False),
  ('Leather jacket', '21d0f7e7', 53, .13, True, False), ('Cream suit', 'c085807f', 57, .13, True, False), ('Punk 2', 'cda744c3', 58, .13, True, False),
  ('Him with the gun', 'be68355a', 56, .13, True, False)]
NEW2 = [('Olive jacket', 'c251988b', 53), ('Glasses messenger', '671915f3', 56), ('Cap hoodie', '2243314e', 56), ('Puffer vest', '4a0760ca', 56), ('Mustard sweater', '04c79028', 53),
  ('Blue hoodie kid', 'ffbb971c', 55), ('Flannel cap', 'd058327a', 56), ('Black backpack kid', '67b89628', 55), ('Old plaid', '2cc477c0', 56), ('Boombox', '719d3f0c', 56),
  ('Burgundy blouse', '2f18b18f', 53), ('Glasses messenger 2', '56840ce9', 56), ('Gold chain', 'c5de4cc8', 57), ('Tracksuit', 'f0f79659', 55), ('Embroidered vest', 'ec3e990a', 57),
  ('Cream embroidered', '893571ba', 57), ('Black embroidered', 'bebd6a14', 56), ('Red hood', '555c23c9', 56), ('Beanie embroidered', '2758a6ba', 57)]
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'new2':
  ALL = []; LABEL, TITLE, STANDLAST = .13, True, False
  for nm, f, ht in NEW2:
    o = cutsheet(f'/mnt/user-data/uploads/{f}-image.png', ht); ALL.append(o); c = check(o); print(f'{nm:20s} h {c["height_min"]}-{c["height_max"]} holes {c["holes"]} fringe {c["white_fringe_px"]}')
  ALL = np.array(ALL); np.save('/tmp/hd2/g6c.npy', ALL)
  ov = Image.new('RGBA', (5 * 5 * CW, len(ALL) * CH), (54, 52, 58, 255))
  for k in range(len(ALL)):
    for r in range(5):
      for j, c in enumerate((0, 1, 3, 5, 7)): ov.alpha_composite(Image.fromarray(ALL[k, r, c]), ((r * 5 + j) * CW, k * CH))
  ov.save('/tmp/hd2/g6c_overview.png'); sys.exit()
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'new':
  ALL = []
  for nm, f, ht, lab, title, sl in NEW:
    LABEL, TITLE, STANDLAST = lab, title, sl
    o = cutsheet(f'/mnt/user-data/uploads/{f}-image.png', ht); ALL.append(o); print(nm, check(o))
  ALL = np.array(ALL); np.save('/tmp/hd2/g6b.npy', ALL)
  ov = Image.new('RGBA', (5 * 5 * CW, len(ALL) * CH), (54, 52, 58, 255))
  for k in range(len(ALL)):
    for r in range(5):
      for j, c in enumerate((0, 1, 3, 5, 7)): ov.alpha_composite(Image.fromarray(ALL[k, r, c]), ((r * 5 + j) * CW, k * CH))
  ov.resize((ov.width * 2, ov.height * 2), Image.NEAREST).save('/tmp/hd2/g6b_overview.png'); sys.exit()
if __name__ == '__main__':
  ALL = []
  for nm, f in zip(NAMES, FILES):
    o = cutsheet(f'/mnt/user-data/uploads/{f}-image.png', HTS[nm]); ALL.append(o); print(nm, check(o))
  ALL = np.array(ALL); np.save('/tmp/hd2/g6.npy', ALL)
  g = Image.new('RGBA', (9 * CW, 6 * 5 * CH // 5 * 5), (54, 52, 58, 255))
  sheet = Image.new('RGBA', (9 * CW * 2, 6 * CH * 2 + 0), (54, 52, 58, 255))
  for k in range(6):
    for r in range(5):
      for c in range(9):
        pass
  # overview: every person, every direction, stand + frames 1, 3, 5, 7
  ov = Image.new('RGBA', (5 * 5 * CW, 6 * CH), (54, 52, 58, 255))
  for k in range(6):
    for r in range(5):
      for j, c in enumerate((0, 1, 3, 5, 7)): ov.alpha_composite(Image.fromarray(ALL[k, r, c]), ((r * 5 + j) * CW, k * CH))
  ov.resize((ov.width * 2 // 1, ov.height * 2), Image.NEAREST).save('/tmp/hd2/g6_overview.png')
