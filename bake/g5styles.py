# Three alternative looks from the same 3D models: flat cel-shaded hand-pixel, Doom-style digitised, pre-rendered gritty with dithering
import math, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
import g5core as G, gen5 as K, g5poses as P
from g5cast import CAST, FAMILY

Lk = G.nrm(np.array([-.55, .7, .45]))
def base_core(S):
  r = G.LAST; mat = r['mat']; pal = {}
  cols = {G.SKIN: S.get('skin', (176, 136, 108)), G.HAIR: S.get('hairC', (40, 30, 24)), G.TOP: S.get('top', (120, 120, 120)), G.JACK: (S.get('jacket') or {}).get('col', (60, 60, 60)),
          G.LEGS: S.get('legs', (40, 38, 44)), G.SHOE: S.get('shoeC', (24, 21, 20)), G.HAT: S.get('hatC', (40, 36, 34)), G.ACC: S.get('acc', (150, 40, 40)), G.DARK: (20, 16, 16),
          G.WHITE: (214, 210, 200), G.PHONE: (30, 32, 36), G.PAPER: (206, 200, 184), G.BELT: S.get('beltC', (60, 40, 28)), G.METAL: (200, 170, 96), G.LIP: tuple(int(v * .72) for v in S.get('skin', (176, 136, 108))),
          G.SKIRT: (S.get('skirt') or {}).get('col', (80, 40, 60)), G.SOCK: S.get('sock', S.get('skin', (176, 136, 108))), G.CIG: (214, 208, 196), G.GLOW: (96, 206, 252), G.SHADE: (18, 18, 22),
          G.STUB: tuple(int(a * .8 + b * .2) for a, b in zip(S.get('skin', (176, 136, 108)), S.get('hairC', (40, 30, 24)))), G.STRAP: (70, 42, 28), G.GUN: (34, 34, 38)}
  B = np.zeros(mat.shape + (3,))
  for k, c in cols.items(): B[mat == k] = c
  spec = np.isin(mat, (G.SKIN, G.SHOE, G.METAL, G.STRAP, G.GUN, G.SHADE, G.HAIR)).astype(float) * .5
  spec[np.isin(mat, (G.SHOE, G.METAL, G.GUN, G.SHADE))] = 1.
  return dict(B=B, mat=mat, cov=r['cov'], n=r['n'], ao=r['ao'], pos=r['pos'], depth=r['depth'], spec=spec)
def base_cloak(P_):
  r = K.LAST; cov, lvl, hy, an, mat, depth, ctx = CLK
  B = np.zeros(mat.shape + (3,)); cl = np.array(P_['cl'], float)
  B[(mat == 0) | (mat == 1)] = cl; B[mat == 5] = (52, 40, 34); B[mat == 2] = np.array(K.SKIN) * .5; B[mat == 3] = K.PANTS; B[mat == 4] = K.SHOE; B[mat == 6] = (214, 208, 196)
  H = P_['H']; wy = .5 * H + (ctx['hipY'] - .47 * H); belt = (mat == 0) & (np.abs(hy - (wy + 2)) < 1.0)
  B[belt] = K.BELT; B[belt & (np.abs(an) < .28)] = (200, 170, 96)
  spec = np.zeros(mat.shape); spec[mat == 4] = 1.; spec[belt & (np.abs(an) < .28)] = 1.
  m2 = np.where((mat == 0) | (mat == 1), G.JACK, np.where(mat == 2, G.SKIN, np.where(mat == 3, G.LEGS, np.where(mat == 4, G.SHOE, G.DARK))))
  m2[belt] = G.BELT; m2[belt & (np.abs(an) < .28)] = G.METAL
  return dict(B=B, mat=m2, cov=cov, n=r['n'], ao=r['ao'], pos=r['pos'], depth=depth, spec=spec)

def hue(c, k, warm):
  c = c * k; return c * (np.array([1.06, 1.02, .9]) if warm else np.array([.86, .9, 1.12]))
def outline_mask(cov): return cov & ~(np.roll(cov, 1, 0) & np.roll(cov, -1, 0) & np.roll(cov, 1, 1) & np.roll(cov, -1, 1))
def depth_lines(cov, depth, th=3.):
  dj = np.zeros_like(cov)
  for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1)):
    nd = np.roll(np.roll(depth, dy, 0), dx, 1); dj |= cov & (nd - depth > th) & np.roll(np.roll(cov, dy, 0), dx, 1)
  return dj

# ---- 1. flat cel-shaded, hand-pixelled: one hard light, 3 tones a colour, clean clusters, selective outline ----
def cel(D):
  cov, n, B, ao, mat = D['cov'], D['n'], D['B'], D['ao'], D['mat']
  t = n @ Lk; T = np.where(t > .5, 2, np.where(t > -.05, 1, 0)); T = np.where(ao < .5, np.maximum(T - 1, 0), T)
  # clean up lone pixels: a pixel whose tone no same-material neighbour shares takes the neighbours' majority
  for _ in range(2):
    T2 = T.copy()
    for y in range(1, 87):
      for x in range(1, 87):
        if not cov[y, x]: continue
        nb = [T[y + dy, x + dx] for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)) if cov[y + dy, x + dx] and mat[y + dy, x + dx] == mat[y, x]]
        if nb and T[y, x] not in nb: T2[y, x] = max(set(nb), key=nb.count)
    T = T2
  col = np.where((T == 2)[..., None], np.minimum(255, hue(B, 1.22, True) + 10), np.where((T == 1)[..., None], B, hue(B, .58, False)))
  keep = np.isin(mat, (G.METAL, G.GLOW))
  col[keep] = B[keep]
  sp = (D['spec'] > .9) & (t > .55); col[sp] = np.minimum(255, B[sp] * 1.6 + 60)
  dj = depth_lines(cov, D['depth']) & ~outline_mask(cov); col[dj] = hue(B[dj], .5, False)
  ol = outline_mask(cov)
  # selective outline: a dark shade of the colour it borders; darker on the shadow side (right and bottom)
  shadeSide = ~np.roll(cov, -1, 1) | ~np.roll(cov, -1, 0)
  col[ol] = hue(B[ol], .36, False); col[ol & shadeSide] = B[ol & shadeSide] * .18 + 4
  return col

# ---- 2. Doom-style digitised: a photographed model on a 256-colour palette: hard light, real texture noise, soft photo edges ----
def doom_palette():
  ramps = [(1, 1, 1), (1, .78, .55), (.78, .55, .36), (1, .84, .7), (1, .25, .2), (.5, .9, .35), (.75, .7, .4), (.55, .62, .8), (1, .6, .2), (1, .95, .5), (.7, .45, .85), (.45, .38, .3), (.62, .6, .55), (.9, .7, .6), (.4, .5, .45), (.3, .35, .55)]
  P_ = []
  for r in ramps:
    for i in range(16): v = (i + .6) / 16; P_.append(np.clip(np.array(r) * 255 * v ** 1.15, 0, 255))
  return np.array(P_)
DPAL = doom_palette()
def vnoise(pos, f):
  q = np.floor(pos * f).astype(int); h = (q[..., 0] * 73856093 ^ q[..., 1] * 19349663 ^ q[..., 2] * 83492791) & 0xffff
  return h / 65535.
def doom(D):
  cov, n, B, ao, pos = D['cov'], D['n'], D['B'], D['ao'], D['pos']
  t = n @ Lk; v = .3 + 1.25 * np.clip(t, 0, 1) ** 1.1 + .12 * np.clip(n[..., 1], 0, 1)
  v *= .45 + .55 * ao ** 1.5
  grit = (vnoise(pos, 1.1) - .5) * .22 + (vnoise(pos, 2.7) - .5) * .16 + (vnoise(pos, .45) - .5) * .18
  cloth = ~np.isin(D['mat'], (G.METAL, G.SHADE, G.GLOW))
  v = v * (1 + grit * cloth)
  Bd = B * .95 + np.array([12, 5, -4]); g = Bd.mean(-1, keepdims=True); Bd = g + (Bd - g) * .9     # browner, less saturated, like film
  col = Bd * v[..., None]
  hv = np.clip(t, 0, 1) ** 18 * D['spec']; col += hv[..., None] * 170
  # photo softness: a light blur inside the figure, then onto the palette
  k = np.array([[1, 2, 1], [2, 8, 2], [1, 2, 1]], float); acc = np.zeros_like(col); wsum = np.zeros(cov.shape)
  for dy in (-1, 0, 1):
    for dx in (-1, 0, 1):
      w = k[dy + 1, dx + 1] * np.roll(np.roll(cov, dy, 0), dx, 1); acc += np.roll(np.roll(col, dy, 0), dx, 1) * w[..., None]; wsum += w
  col = acc / np.maximum(wsum, 1)[..., None]
  ol = outline_mask(cov); col[ol] *= .55
  flat = col.reshape(-1, 3); d = ((flat[:, None, :] - DPAL[None]) ** 2).sum(-1); col = DPAL[d.argmin(1)].reshape(col.shape)
  return col

# ---- 3. pre-rendered, gritty, dithered (Fallout / Diablo): warm key, cold rim from behind, specular, 5 tones a colour with ordered dithering ----
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.
def prerend(D):
  cov, n, B, ao = D['cov'], D['n'], D['B'], D['ao']
  t = n @ Lk; rimL = G.nrm(np.array([.75, .25, -.6])); rim = np.clip(n @ rimL, 0, 1) ** 2
  v = .2 + 1.05 * np.clip(t, 0, 1) * (.5 + .5 * ao); v *= .55 + .45 * ao
  g = B.mean(-1, keepdims=True); Bd = g + (B - g) * .7
  col = Bd * v[..., None] * np.array([1.08, 1.0, .88]) + rim[..., None] * np.array([70, 96, 130]) * (.4 + .6 * ao[..., None])
  col += (np.clip(t, 0, 1) ** 14 * D['spec'])[..., None] * 200
  # quantise each colour to 5 tones of itself, dithered (4x4 Bayer)
  ys, xs = np.mgrid[0:88, 0:88]; th = BAYER[ys % 4, xs % 4]
  ref = np.maximum(Bd, 12); rel = (col / ref).mean(-1); steps = np.array([.14, .34, .56, .8, 1.05, 1.35])
  lo = np.clip(np.searchsorted(steps, rel) - 1, 0, 5); hi = np.clip(lo + 1, 0, 5)
  f = np.clip((rel - steps[lo]) / (steps[hi] - steps[lo] + 1e-6), 0, 1); f = np.clip((f - .3) / .4, 0, 1); pick = np.where(f > th, hi, lo)
  tint = col / np.maximum(rel[..., None], 1e-3)
  out = tint * steps[pick][..., None]
  out[D['mat'] == G.METAL] = np.clip(col[D['mat'] == G.METAL], 0, 255)
  ol = outline_mask(cov); out[ol] *= .35
  return out

STYLES = [('Cel-shaded hand-pixel (Blasphemous / Metal Slug)', cel), ('Digitised, Doom-style', doom), ('Pre-rendered gritty, dithered (Fallout / Diablo)', prerend)]
WHO = ['Cloaked lead', 'Elder son', 'Detective', 'Bouncer', 'Heiress']
def spec_of(nm): return (FAMILY + CAST)[[s['n'] for s in FAMILY + CAST].index(nm)]
CLK = None
def data(nm, yaw, pose=None, walkk=None):
  global CLK
  if nm == 'Cloaked lead':
    PP = K.PEOPLE[1]; po = K.walk_pose(walkk, PP) if walkk is not None else K.idle_pose(0)
    CLK = K.render(PP, po, math.radians(yaw)); return base_cloak(PP)
  S = spec_of(nm); po = P.walk(walkk, S.get('fem', False)) if walkk is not None else P.idle(0); po['lean'] = (po.get('lean') or 0) + S.get('lean', 0)
  G.render(S, po, math.radians(yaw)); return base_core(S)
def img(col, cov):
  a = np.zeros((88, 88, 4), np.uint8); a[..., :3] = np.clip(col, 0, 255); a[..., 3] = np.where(cov, 255, 0); return a
def crop(a): return Image.fromarray(np.ascontiguousarray(a[10:86, 14:74]), 'RGBA')

if __name__ == '__main__':
  out = sys.argv[1]; Z = 3; BG = (46, 44, 50, 255)
  # turnaround sheet: per style, 5 people x 8 angles
  angles = [0, 45, 90, 135, 180, 225, 270, 315]
  cache = {(nm, a): data(nm, a) for nm in WHO for a in angles}
  try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
  except Exception: font = ImageFont.load_default()
  W = 8 * 60 * Z; Hh = len(WHO) * 76 * Z + 40
  sheet = Image.new('RGBA', (W, Hh * 3), BG); dr = ImageDraw.Draw(sheet)
  for si, (title, fn) in enumerate(STYLES):
    dr.text((14, si * Hh + 8), f'{si + 1}. {title}', fill=(235, 225, 200), font=font)
    for r, nm in enumerate(WHO):
      for c, a in enumerate(angles):
        D = cache[(nm, a)]; t = crop(img(fn(D), D['cov'])).resize((60 * Z, 76 * Z), Image.NEAREST)
        sheet.alpha_composite(t, (c * 60 * Z, si * Hh + 40 + r * 76 * Z))
  sheet.convert('RGB').save(out + '_turnaround.png')
  # spinning GIF: rows = styles, columns = people; then a walking GIF (side on)
  def anim(frames_data, path, dur):
    fr = []
    for fd in frames_data:
      im = Image.new('RGBA', (5 * 60 * 2, 3 * 76 * 2 + 0), BG)
      for si, (_, fn) in enumerate(STYLES):
        for ci, nm in enumerate(WHO):
          D = fd[nm]; im.alpha_composite(crop(img(fn(D), D['cov'])).resize((120, 152), Image.NEAREST), (ci * 120, si * 152))
      fr.append(im.convert('RGB'))
    fr[0].save(path, save_all=True, append_images=fr[1:], duration=dur, loop=0)
  spin = [{nm: data(nm, a) for nm in WHO} for a in range(0, 360, 22)]
  anim(spin, out + '_spin.gif', 110)
  walk = [{nm: data(nm, 90, walkk=k) for nm in WHO} for k in range(8)]
  anim(walk, out + '_walk.gif', 80)
