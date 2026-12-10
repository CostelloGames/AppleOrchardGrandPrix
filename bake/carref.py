# Reference renders of the parked street car (the game's strCar, the red one), for drawing an 8-bit sprite car from:
# 19 rotations (0 = nose toward you ... 180 = tail toward you, every 10 deg; the other side is the mirror) x 5 camera heights
# (0 = eye at the middle of the tyre, then 10, 20, 30, 45 deg looking down). Orthographic, so every view is the same size and texture.
import math, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont

C = [130, 22, 26]; DK = [v * .55 for v in C]; CH = [150, 150, 146]
GLASS = [22, 26, 32]
B = []   # boxes: centre, half size, colour, kind
def box(c, h, col, kind='paint'): B.append((np.array(c, float), np.array(h, float), np.array(col, float), kind))
d = 1   # nose toward +z
box([0, .62, 0], [.86, .32, 2.1], C); box([0, 1.12, -.15], [.78, .28, 1.05], GLASS, 'glass'); box([0, 1.42, -.15], [.76, .03, 1.0], C)
for sx in (-1, 1):
  box([sx * .865, .72, -.1], [.005, .26, .006], DK); box([sx * .865, .72, -1.05], [.005, .26, .006], DK)
  box([sx * .87, .78, .35], [.01, .015, .08], CH, 'chrome'); box([sx * .9, 1.0, .85], [.06, .05, .08], DK)
  box([sx * .79, 1.12, -.15], [.006, .28, .04], C); box([sx * .865, .4, 0], [.01, .04, 2.0], [24, 24, 26])
box([0, .44, 2.12], [.84, .08, .05], CH, 'chrome'); box([0, .44, -2.12], [.84, .08, .05], CH, 'chrome')
box([0, .7, 2.11], [.3, .08, .015], [30, 30, 32])
for k in range(-3, 4): box([k * .08, .7, 2.12], [.01, .07, .01], CH, 'chrome')
box([0, .55, -2.13], [.18, .06, .01], [210, 206, 180]); box([0, .55, -2.14], [.15, .015, .005], [40, 60, 120])
box([0, .95, 1.5], [.82, .02, .62], [v * .9 for v in C])
for dx in (-.6, .6):
  box([dx, .7, 2.105], [.19, .09, .02], CH, 'chrome'); box([dx, .7, 2.12], [.15, .065, .02], [20, 20, 22]); box([dx, .7, 2.14], [.12, .05, .02], [150, 154, 158], 'glass')
  box([dx, .7, -2.105], [.2, .08, .02], [18, 16, 16])
  for k in (-1, 0, 1): box([dx + k * .12, .7, -2.13], [.05, .055, .02], [150, 24, 20])
  box([dx * .55, .7, -2.13], [.025, .04, .015], [180, 180, 176])
  for az in (-1.35, 1.35): box([math.copysign(.885, dx), .64, az], [.03, .05, .42], C); box([math.copysign(.86, dx), .55, az], [.012, .12, .38], [6, 6, 7])
TRIS = []   # (v0, v1, v2, colour, kind)
def add_box(c, h, col, kind):
  sx = np.array([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], float)
  V = c + sx * h
  for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (3, 2, 6, 7), (0, 3, 7, 4), (1, 5, 6, 2)):
    TRIS.append((V[f[0]], V[f[1]], V[f[2]], col, kind)); TRIS.append((V[f[0]], V[f[2]], V[f[3]], col, kind))
for b in B: add_box(*b)
# round wheels: 16-sided tyres with a hub, instead of the game's square ones
for dx, dz in ((-.82, -1.35), (.82, -1.35), (-.82, 1.35), (.82, 1.35)):
  N = 16; r = .33; w = .1; cy = .33
  ring = [np.array([0, math.sin(a) * r, math.cos(a) * r]) for a in np.linspace(0, 2 * math.pi, N, endpoint=False)]
  for i in range(N):
    a, b2 = ring[i], ring[(i + 1) % N]
    p = [np.array([dx - w, cy, dz]) + a, np.array([dx + w, cy, dz]) + a, np.array([dx + w, cy, dz]) + b2, np.array([dx - w, cy, dz]) + b2]
    TRIS.append((p[0], p[1], p[2], np.array([20, 20, 22.]), 'tyre')); TRIS.append((p[0], p[2], p[3], np.array([20, 20, 22.]), 'tyre'))
    for s in (-1, 1):
      cc = np.array([dx + s * w, cy, dz]); hub = np.array([110, 110, 108.]) if True else None
      TRIS.append((cc, cc + a, cc + b2, np.array([26, 26, 28.]), 'tyre'))
      TRIS.append((cc + np.array([s * .005, 0, 0]), cc + a * .48 + np.array([s * .005, 0, 0]), cc + b2 * .48 + np.array([s * .005, 0, 0]), hub, 'chrome'))

def render(yaw, pitch, S=4, W=150, H=100, scale=26):
  """yaw: 0 = nose toward the camera, 90 = the car's right side, 180 = tail. pitch: degrees looking down."""
  Wb, Hb = W * S, H * S; img = np.zeros((Hb, Wb, 3)); zb = np.full((Hb, Wb), 1e9); cov = np.zeros((Hb, Wb), bool); kind = np.full((Hb, Wb), '', object)
  ya, pa = math.radians(yaw), math.radians(pitch)
  # camera looks along -fwd; place the car's middle (at tyre-centre height) in the middle of the frame
  cy, sy, cp, sp = math.cos(ya), math.sin(ya), math.cos(pa), math.sin(pa)
  camdir = np.array([-sy * cp, sp, cy * cp])            # where the camera sits, from the car: yaw 0 in front of the nose (+z), 90 off the car's right side (-x)
  fwd = -camdir; right = np.cross(fwd, np.array([0, 1., 0])); right /= np.linalg.norm(right); up = np.cross(right, fwd)
  ctr = np.array([0, .7, 0]); L = np.array([-.45, .8, .4]); L /= np.linalg.norm(L)
  for v0, v1, v2, col, k in TRIS:
    n = np.cross(v1 - v0, v2 - v0); nl = np.linalg.norm(n)
    if nl < 1e-9: continue
    n = n / nl
    if np.dot(n, -fwd) < 0: n = -n                       # two-sided
    P = [((v - ctr) @ right, (v - ctr) @ up, (v - ctr) @ fwd) for v in (v0, v1, v2)]
    xs = [Wb / 2 + p[0] * scale * S for p in P]; ys = [Hb * .56 - p[1] * scale * S for p in P]; zs = [p[2] for p in P]
    x0, x1 = max(0, int(min(xs))), min(Wb - 1, int(max(xs)) + 1); y0, y1 = max(0, int(min(ys))), min(Hb - 1, int(max(ys)) + 1)
    if x0 > x1 or y0 > y1: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
    if abs(den) < 1e-9: continue
    a = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / den; b = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / den; c = 1 - a - b
    ins = (a >= 0) & (b >= 0) & (c >= 0); z = a * zs[0] + b * zs[1] + c * zs[2]
    sub = zb[y0:y1 + 1, x0:x1 + 1]; w = ins & (z < sub)
    if not w.any(): continue
    sh = .5 + .42 * max(0, n @ L) + .12 * max(0, n[1])
    cc = col * sh
    if k == 'glass': cc = col * (.7 + .6 * max(0, n @ L)) + (np.array([60, 70, 90]) * max(0, n[1]) if k == 'glass' else 0)
    if k == 'chrome': cc = col * (.75 + .5 * max(0, n @ L))
    if n[1] < -.5 and k != 'tyre': cc = np.array([20, 18, 18.]) * (.8 + .2 * max(0, n @ L))   # the underside: chassis-dark, not paint
    sub[w] = z[w]; img[y0:y1 + 1, x0:x1 + 1][w] = cc; cov[y0:y1 + 1, x0:x1 + 1][w] = True
  # to pixel art: average each S x S block, a 1 px dark outline round the silhouette, a shared palette
  im = img.reshape(H, S, W, S, 3).mean((1, 3)); cv = cov.reshape(H, S, W, S).mean((1, 3)) > .5
  zl = zb.reshape(H, S, W, S).min((1, 3))
  out = np.zeros((H, W, 4), np.uint8); out[..., :3] = np.clip(im / np.maximum(cov.reshape(H, S, W, S).mean((1, 3)), 1e-3)[..., None], 0, 255); out[..., 3] = cv * 255
  edge = cv & ~(np.roll(cv, 1, 0) & np.roll(cv, -1, 0) & np.roll(cv, 1, 1) & np.roll(cv, -1, 1))
  out[edge, :3] = (out[edge, :3] * .28).astype(np.uint8)
  return out

import os
STEP = int(os.environ.get('STEP', '10')); YAWS = list(range(0, 181, STEP)); PITCH = [float(v) for v in os.environ.get('PITCHES', '0,10,20,30,45').split(',')]; OUT = os.environ.get('OUT', '/tmp/car')
if __name__ == '__main__':
  try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
  except Exception: F = FB = ImageFont.load_default()
  R = {(y, p): render(y, p) for p in PITCH for y in YAWS}
  # first the palette, shared across every view so the texture stays identical
  allpx = np.concatenate([r[r[..., 3] > 0][:, :3] for r in R.values()])
  pal = np.array(Image.fromarray(allpx[None]).quantize(28, method=Image.MEDIANCUT).getpalette()[:84]).reshape(28, 3)
  for k, r in R.items():
    m = r[..., 3] > 0; px = r[m][:, :3].astype(int); dd = ((px[:, None] - pal[None]) ** 2).sum(-1); r[m, :3] = pal[dd.argmin(1)]
  Z = 2; cw, ch = 150 * Z, 100 * Z + 18
  for p in PITCH:   # one sheet per camera height: 19 rotations in a 5 x 4 grid
    NC = 5 if len(YAWS) <= 20 else 8; NR = (len(YAWS) + NC - 1) // NC
    sheet = Image.new('RGB', (NC * cw, NR * ch + 50), (236, 236, 232)); dr = ImageDraw.Draw(sheet)
    dr.text((14, 12), f'Parked car  ·  camera {abs(p):g}° {"level" if p == 0 else ("looking down" if p > 0 else "looking UP")}  ·  rotation 0° = nose toward you, 90° = side on, 180° = tail  ·  the nose always points RIGHT', fill=(20, 20, 20), font=FB)
    for i, y in enumerate(YAWS):
      t = Image.fromarray(R[(y, p)]).resize((150 * Z, 100 * Z), Image.NEAREST); bg = Image.new('RGBA', t.size, (236, 236, 232, 255)); bg.alpha_composite(t)
      x0, y0 = (i % NC) * cw, 50 + (i // NC) * ch; sheet.paste(bg.convert('RGB'), (x0, y0)); dr.text((x0 + 8, y0 + 100 * Z + 1), f'rot {y}°  ·  cam {p:+g}°', fill=(60, 60, 60), font=F)
    sheet.save(f'{OUT}/car_cam{"down" if p > 0 else "up" if p < 0 else "level"}{abs(p):g}.png'.replace('level0', 'level'))
  # the overview: every view at 1x, rows = camera height, columns = rotation
  ov = Image.new('RGB', (len(YAWS) * 150, len(PITCH) * 100), (236, 236, 232))
  for j, p in enumerate(PITCH):
    for i, y in enumerate(YAWS):
      t = Image.fromarray(R[(y, p)]); bg = Image.new('RGBA', t.size, (236, 236, 232, 255)); bg.alpha_composite(t); ov.paste(bg.convert('RGB'), (i * 150, j * 100))
  ov.save(f'{OUT}/car_all_{len(YAWS) * len(PITCH)}.png')
  # every view as its own transparent PNG too, named by angle
  for (y, p), r in R.items(): Image.fromarray(r).save(f'{OUT}/views/car_rot{y:03d}_cam{"d" if p > 0 else "u" if p < 0 else ""}{abs(p):g}.png')
