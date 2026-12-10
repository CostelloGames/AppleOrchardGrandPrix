# the guy's sprite sheet (ChatGPT): 5 directions x (stand + 8 walk), shrunk back to its true 32 px pixel art, in 32 x 52 cells
import numpy as np
from PIL import Image
from scipy import ndimage as nd
im = np.array(Image.open('/mnt/user-data/uploads/621ca5f0-image.png').convert('RGB')).astype(int)
H, W = im.shape[:2]; m = (255 * 3 - im.sum(-1)) > 60
m[:, 355:378] = False; m[:, :200] = False; m[:140] = False          # the divider line, the row labels, the header
rows = m.sum(1); bands = []; on = False
for y, v in enumerate(rows):
  if v > 3 and not on: on = True; s = y
  if v <= 3 and on: on = False; bands.append((s, y))
bands = [b for b in bands if b[1] - b[0] > 40]; assert len(bands) == 5, bands
cells = []
for y0, y1 in bands:
  sub = m[y0 - 4:y1 + 4]; proj = sub.sum(0); S = []; on = False
  for x, v in enumerate(proj):
    if v > 1 and not on: on = True; s = x
    if v <= 1 and on: on = False; S.append((s, x))
  S = [q for q in S if q[1] - q[0] > 10]; assert len(S) == 9, (y0, S)
  row = []
  for x0, x1 in S:
    k = m[y0 - 4:y1 + 4, x0 - 3:x1 + 3]; lab, n = nd.label(k); sz = nd.sum(k, lab, range(1, n + 1)); k = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 20])
    ys, xs = np.where(k); row.append((im[y0 - 4:y1 + 4, x0 - 3:x1 + 3], k, (ys.min(), ys.max(), xs.min(), xs.max())))
  cells.append(row)
hF = cells[0][0][2][1] - cells[0][0][2][0] + 1; sc = 56 / hF
CW, CH, FEET = 60, 88, 84
out = np.zeros((5, 9, CH, CW, 4), np.uint8); allpx = []
for r in range(5):
  for c in range(9):
    rgb, k, (a0, a1, b0, b1) = cells[r][c]; rgb = rgb[a0:a1 + 1, b0:b1 + 1].astype(float); k = k[a0:a1 + 1, b0:b1 + 1].astype(float)
    sc = 56 / k.shape[0]                                                  # every frame scaled to the same 56 px height (ChatGPT drew each row a different size)
    k = nd.binary_fill_holes(k > 0).astype(float)                         # no pinholes for the edge light to catch
    h, w = k.shape; nh, nw = max(1, round(h * sc)), max(1, round(w * sc))
    A = np.array(Image.fromarray((k * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) / 255.
    ki = nd.binary_erosion(k > 0, iterations=2).astype(float)          # colour only from inside the outline: no white fringe
    Ai = np.array(Image.fromarray((ki * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) / 255.
    P = np.stack([np.array(Image.fromarray(np.clip(rgb[..., i] * ki, 0, 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) for i in range(3)], -1) / 255.
    col = np.clip(P / np.maximum(Ai, 1e-3)[..., None], 0, 1) * 255
    edge = Ai < .15; col[edge] = (24, 20, 20)                             # the outline: the drawing's dark ink
    a = A > .45
    ys, xs = np.where(a[: int(nh * .55)]); cx = xs.mean()
    ox, oy = int(round(CW / 2 - cx)), FEET - nh
    for y in range(nh):
      for x in range(nw):
        if a[y, x] and 0 <= y + oy < CH and 0 <= x + ox < CW: out[r, c, y + oy, x + ox, :3] = col[y, x]; out[r, c, y + oy, x + ox, 3] = 255; allpx.append(col[y, x])
# snap every colour to one shared 24-colour palette, so the blur from the enlargement is gone and the pixels are clean
pal_img = Image.fromarray(np.array(allpx, np.uint8)[None]).quantize(32, method=Image.MEDIANCUT)
pal = np.array(pal_img.getpalette()[:96]).reshape(32, 3)
rgb = out[..., :3].reshape(-1, 3).astype(int); d = ((rgb[:, None] - pal[None]) ** 2).sum(-1); out[..., :3] = pal[d.argmin(1)].reshape(out[..., :3].shape)
np.save('/tmp/hd2/hero.npy', out)
g = Image.new('RGBA', (9 * CW, 5 * CH), (54, 52, 58, 255))
for r in range(5):
  for c in range(9): g.alpha_composite(Image.fromarray(out[r, c]), (c * CW, r * CH))
g.resize((g.width * 3, g.height * 3), Image.NEAREST).save('/tmp/hd2/hero6x.png'); print('ok', sc)
