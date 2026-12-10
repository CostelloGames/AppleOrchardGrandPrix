# cut the ChatGPT model sheets into game sprites: per person front, side, back stills + 8 side walk frames, in 120 x 176 cells
import numpy as np
from PIL import Image
from scipy import ndimage as nd
FILES = [('Cloaked lead', 'ce788f29', 116), ('Elder son', '8d2303ad', 112), ('Detective', 'aa6dbc2f', 118), ('Bouncer', 'a2932ecf', 120), ('Heiress', 'f8c8b96c', 110)]
LEGZONE = {'Cloaked lead': .2, 'Elder son': .5, 'Detective': .24, 'Bouncer': .47, 'Heiress': .4}   # how far up from the feet the legs show
def same_legs(cell, frac):
  # ChatGPT drew frames 5-8 as copies of 1-4 with the near leg lighter, so the same leg always led. Shade both legs alike: then the
  # second half reads as the other foot stepping (the old sprite-game trick)
  a = cell[..., 3] > 0; ys = np.where(a.any(1))[0]; top, bot = ys.min(), ys.max(); z0 = int(bot - (bot - top) * frac)
  c = cell[..., :3].astype(float); L = c @ np.array([.299, .587, .114]); zone = np.zeros_like(a); zone[z0:bot + 1] = True; zone &= a & (L > 28)
  if zone.sum() < 10: return cell
  m = np.percentile(L[zone], 35); hi = zone & (L > m)
  k = (m + (L[hi] - m) * .3) / L[hi]; c[hi] *= k[:, None]
  out = cell.copy(); out[..., :3] = np.clip(c, 0, 255).astype(np.uint8); return out
CW, CH, FEET = 120, 176, 168
def cut(im, m, x0, x1, y0, y1):
  sub = m[y0:y1, x0:x1].copy(); lab, n = nd.label(sub)
  if n == 0: return None
  sizes = nd.sum(sub, lab, range(1, n + 1)); big = np.argmax(sizes) + 1
  ys, xs = np.where(lab == big); by0, by1, bx0, bx1 = ys.min(), ys.max(), xs.min(), xs.max()
  keep = lab == big
  for i in range(1, n + 1):      # loose bits of the drawing (hem tatters, hair) close to the figure
    if i == big or sizes[i - 1] < 12: continue
    yy, xx = np.where(lab == i)
    if yy.min() >= by0 - 4 and yy.max() <= by1 + 2 and xx.min() >= bx0 - 6 and xx.max() <= bx1 + 6: keep |= lab == i
  # the ground line: at the bottom, keep only pixels in a vertical run at least 7 px tall (soles, not the line)
  bot = by1 - 14
  for x in range(keep.shape[1]):
    col = keep[:, x]; y = by1
    while y > bot:
      if col[y]:
        y2 = y
        while y2 > 0 and col[y2 - 1]: y2 -= 1
        if y - y2 + 1 < 7: col[y2:y + 1] = False
        y = y2 - 1
      else: y -= 1
  if FILL: keep = nd.binary_fill_holes(nd.binary_closing(keep, np.ones((3, 3))))   # a white coat on white paper: fill it back in from inside the ink
  keep = nd.binary_opening(keep, np.ones((2, 2)))
  lab2, n2 = nd.label(keep)
  if n2 > 1:
    s2 = nd.sum(keep, lab2, range(1, n2 + 1)); keep = np.isin(lab2, [i + 1 for i in range(n2) if s2[i] > 40])
  ys, xs = np.where(keep)
  rgb = im[y0:y1, x0:x1].astype(float)
  return rgb, keep, (ys.min(), ys.max(), xs.min(), xs.max())
def place(rgb, keep, bb, scale, cx_ref=None):
  ty0, ty1, tx0, tx1 = bb; rgb = rgb[ty0:ty1 + 1, tx0:tx1 + 1]; keep = keep[ty0:ty1 + 1, tx0:tx1 + 1].astype(float)
  # bleed the figure's colours out into the background so the shrink doesn't pick up the paper
  rgbp = rgb * keep[..., None]
  h, w = keep.shape; nh, nw = max(1, round(h * scale)), max(1, round(w * scale))
  A = np.array(Image.fromarray((keep * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)).astype(float) / 255
  P = np.stack([np.array(Image.fromarray(np.clip(rgbp[..., c], 0, 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)).astype(float) for c in range(3)], -1) / 255
  col = np.clip(P / np.maximum(A, 1e-3)[..., None], 0, 1) * 255
  a = A > .5
  # body centre: the middle of the top 60 % (so a stride doesn't push the body off centre)
  ys, xs = np.where(a[: int(nh * .6)]); cx = xs.mean() if cx_ref is None else cx_ref * scale
  cell = np.zeros((CH, CW, 4), np.uint8)
  ox, oy = int(round(CW / 2 - cx)), FEET - nh
  for y in range(nh):
    for x in range(nw):
      if a[y, x] and 0 <= y + oy < CH and 0 <= x + ox < CW: cell[y + oy, x + ox, :3] = col[y, x]; cell[y + oy, x + ox, 3] = 255
  return cell
FILL = False
def person(nm, f, target):
  global FILL; FILL = nm == 'Heiress'
  im = np.array(Image.open(f'/mnt/user-data/uploads/{f}-image.png').convert('RGB')).astype(int)
  bg = np.median(np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]]), 0); m = np.abs(im - bg).sum(-1) > 60
  def segs(y0, y1, k):
    sub = m[y0:y1 - 8, :1060]; proj = sub.sum(0); S = []; on = False
    for x, v in enumerate(proj):
      if v > 2 and not on: on = True; s = x
      if v <= 2 and on: on = False; S.append((s, x))
    if on: S.append((s, 1060))
    S = [s for s in S if s[1] - s[0] > 15]; assert len(S) == k, (nm, S); return S
  stills = [cut(im, m, max(0, a - 8), b + 8, 110, 592) for a, b in segs(110, 592, 3)]
  walks = [cut(im, m, max(0, a - 8), b + 8, 715, 952) for a, b in segs(715, 952, 8)]
  hF = stills[0][2][1] - stills[0][2][0]; s = target / hF
  out = [place(*st, s) for st in stills]
  hS = (stills[1][2][1] - stills[1][2][0]) * s
  hw = max(w[2][1] - w[2][0] for w in walks); sw = hS / hw
  out += [same_legs(place(*w, sw), LEGZONE[nm]) for w in walks]
  return out
if __name__ == '__main__':
  allc = [person(*p) for p in FILES]
  np.save('/tmp/hd2/hdframes.npy', np.array(allc))
  g = Image.new('RGBA', (11 * CW, 5 * CH), (54, 52, 58, 255))
  for r, fr in enumerate(allc):
    for c, t in enumerate(fr): g.alpha_composite(Image.fromarray(t), (c * CW, r * CH))
  g.save('/tmp/hd2/cut.png'); g.resize((g.width * 2, g.height * 2), Image.NEAREST).save('/tmp/hd2/cut2x.png')
