# Hand-drawn look: characters designed flat in 2D (no 3D models): angular inked shapes, hard comic shadows (Mignola / Darkest Dungeon),
# hatching on the turn of the form, heavier ink on the shadow side. Drawn big, then also reduced to game size.
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw

SC = 4                      # drawing scale: 4 drawing pixels per game pixel
CELL = 88 * SC; FEET = 84 * SC
U = 56 * SC / 100           # 1 unit = character height / 100 (adult 56 px tall in the game)

def pt(x, y, h=1.):         # units (x right, y up from the feet) -> canvas
  return (CELL / 2 + x * U * h, FEET - y * U * h)

class Fig:
  def __init__(s, seed): s.parts = []; s.rng = random.Random(seed)
  def poly(s, name, pts, col, z, ink=True, shade=True, h=1., sk=1.):
    # hand wobble: every corner nudged a touch, so lines aren't ruler-straight
    P = [(x + s.rng.uniform(-.25, .25), y + s.rng.uniform(-.25, .25)) for x, y in pts]
    s.parts.append(dict(name=name, pts=[pt(x, y, h) for x, y in P], col=col, z=z, ink=ink, shade=shade, sk=sk))

LIGHT = np.array([-.62, -.78])   # light from the upper left (screen coords: y down)

def render(fig, shadow_k=.30, hatch=True, ink=(14, 11, 12)):
  parts = sorted(fig.parts, key=lambda p: p['z'])
  idm = Image.new('I', (CELL, CELL), -1); d = ImageDraw.Draw(idm)
  for i, p in enumerate(parts): d.polygon(p['pts'], fill=i)
  ID = np.array(idm); H, W = ID.shape
  col = np.zeros((H, W, 3)); cov = ID >= 0
  Z = np.full((H, W), -1e9)
  for i, p in enumerate(parts): Z[ID == i] = p['z']; col[ID == i] = p['col']
  ys, xs = np.mgrid[0:H, 0:W]
  # 1. form shadow: a pixel is in shadow if stepping toward the light leaves its own shape (the far side of every shape goes dark)
  # 2. cast shadow: ... or if stepping toward the light lands on a shape in front of it (hat brims on faces, arms on coats)
  sh = np.zeros((H, W)); hat = np.zeros((H, W), bool)
  for i, p in enumerate(parts):
    m = ID == i
    if not m.any() or not p['shade']: continue
    ys_, xs_ = np.where(m); w = max(6, int((xs_.max() - xs_.min()) * shadow_k * p['sk']))
    ox, oy = int(-LIGHT[0] * w), int(-LIGHT[1] * w)
    # the point a step back toward the light (up-left)
    sy = np.clip(ys_ - oy, 0, H - 1); sx = np.clip(xs_ - ox, 0, W - 1)
    out = ID[sy, sx] != i
    front = Z[sy, sx] > p['z']
    form = out & ~front
    sh[ys_[form], xs_[form]] = 1
    # a softer band just inside the shadow edge, for the hatching
    sy2 = np.clip(ys_ - int(oy * 1.3), 0, H - 1); sx2 = np.clip(xs_ - int(ox * 1.3), 0, W - 1)
    band = (ID[sy2, sx2] != i) & ~out
    hat[ys_[band], xs_[band]] = True
    # cast shadows from closer shapes, a short step toward the light
    cy = np.clip(ys_ - int(1.5 * SC), 0, H - 1); cx = np.clip(xs_ - int(1.0 * SC), 0, W - 1)
    cast = (Z[cy, cx] > p['z'] + .5) & (ID[cy, cx] >= 0)
    sh[ys_[cast], xs_[cast]] = 1
  base = col.copy()
  dark = base * np.array([.32, .34, .42]) + np.array([4, 3, 8])        # shadow: deep, a little cold
  out = np.where(sh[..., None] > 0, dark, base)
  if hatch:   # diagonal hatching where the form turns from light into shadow
    hl = hat & (sh == 0) & (((xs + ys) // SC) % 3 == 0)
    out[hl] = base[hl] * .55
  # ink: outlines round every shape where it meets something further back or the background;
  # thicker on the shadow side (lower right), thin on the lit side
  ink_m = np.zeros((H, W), bool)
  for dy, dx, th in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1)):
    nb = np.roll(np.roll(ID, dy, 0), dx, 1); nz = np.roll(np.roll(Z, dy, 0), dx, 1)
    ink_m |= cov & ((nb < 0) | ((nb != ID) & (nz < Z)))
  # thicken toward the shadow side
  noink = np.zeros((H, W), bool)
  for i, p in enumerate(parts):
    if not p['ink']: noink |= ID == i
  ink_m &= ~noink
  thick = ink_m.copy()
  for k in range(1, int(SC * .75)):          # about one game pixel all round, inward
    for dy, dx in ((k, 0), (-k, 0), (0, k), (0, -k)): thick |= np.roll(np.roll(ink_m, dy, 0), dx, 1) & cov
  for k in range(SC, 2 * SC):     # a second pixel on the shadow side
    thick |= (np.roll(ink_m, -k, 1) | np.roll(ink_m, -k, 0)) & cov & (sh > 0)
  noink = np.zeros((H, W), bool)
  for i, p in enumerate(parts):
    if not p['ink']: noink |= ID == i
  thick &= ~noink
  out[thick] = ink
  img = np.zeros((H, W, 4), np.uint8); img[..., :3] = np.clip(out, 0, 255); img[..., 3] = np.where(cov, 255, 0)
  return img

def to_game(img):
  """reduce to game pixels: each 4x4 block takes its most common colour (keeps the ink lines solid instead of blurring)"""
  H = img.shape[0] // SC; out = np.zeros((H, H, 4), np.uint8)
  B = img.reshape(H, SC, H, SC, 4).transpose(0, 2, 1, 3, 4).reshape(H, H, SC * SC, 4)
  for y in range(H):
    for x in range(H):
      px = B[y, x]; op = px[px[:, 3] > 0]
      if len(op) < SC * SC * .4: continue
      cols, cnt = np.unique(op[:, :3], axis=0, return_counts=True)
      dk = cols.sum(1) < 60
      sc = cnt * np.where(dk, 1.6, 1.)          # ink wins ties, so the outline survives
      out[y, x, :3] = cols[sc.argmax()]; out[y, x, 3] = 255
  return out
