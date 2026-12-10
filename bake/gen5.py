# Generation 5: the cloaked family at double detail (88 px cells), modelled in 3D and rendered to pixel art,
# so every angle agrees: front, three-quarter front, side, three-quarter back, back (the other three are mirrors).
# Per person: 5 views x (2 breathing idles + 8 walk frames), 8 dance frames, 8 smoking frames = 66 frames.
# Output: a 2816-wide block, 32 cells a line, 3 lines a person (7 people = 21 lines, 1848 px).
import sys, math
import numpy as np
from PIL import Image

C = 88; FEET = 84.5
PEOPLE = [  # name, height (px), cloak colour, accent, style
  dict(n='Grandpa',       H=56, cl=(98, 85, 70),  hood=None,          stripe=None,          patch=True,  stoop=.05, peak=1.0),
  dict(n='Elder son',     H=56, cl=(64, 73, 54),  hood=None,          stripe=None,          patch=True,  stoop=0,   peak=.6),
  dict(n='Younger son',   H=54, cl=(114, 79, 54), hood=None,          stripe=None,          patch=False, stoop=0,   peak=.6),
  dict(n='Wife',          H=54, cl=(132, 115, 80),hood=None,          stripe=(168, 66, 48), patch=True,  stoop=0,   peak=.5),
  dict(n='Daughter',      H=52, cl=(80, 66, 86),  hood=None,          stripe=(150, 98, 52), patch=False, stoop=0,   peak=.5),
  dict(n='Grandson',      H=44, cl=(80, 92, 104), hood=None,          stripe=None,          patch=False, stoop=0,   peak=.4),
  dict(n='Granddaughter', H=40, cl=(142, 124, 58),hood=(150, 66, 52), stripe=None,          patch=False, stoop=0,   peak=.4),
]
SKIN = (150, 112, 86); PANTS = (40, 37, 44); SHOE = (22, 20, 22)
BELT = (74, 44, 30); BUCKLE = (216, 190, 110); SHOESHINE = (132, 136, 146); LEATHER = (150, 104, 70)
EMBER = (254, 66, 22); EMBER_DIM = (201, 61, 33)

def nrm(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def smin(a, b, k):
  h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def ellip(p, c, r):
  q = (p - c) / r; k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / r, axis=-1); return k0 * (k0 - 1) / (k1 + 1e-9)
def caps(p, a, b, r):
  a = np.asarray(a, float); b = np.asarray(b, float); pa = p - a; ba = b - a
  h = np.clip((pa @ ba) / (ba @ ba + 1e-9), 0, 1); return np.linalg.norm(pa - h[:, None] * ba, axis=-1) - r
def rcone(p, a, b, r1, r2):  # round cone, a (r1) to b (r2)
  a = np.asarray(a, float); b = np.asarray(b, float); ba = b - a; l2 = ba @ ba; rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1 / l2
  pa = p - a; y = pa @ ba; z = y - l2; xv = pa * l2 - y[:, None] * ba; x2 = (xv * xv).sum(-1); y2 = y * y * l2; z2 = z * z * l2
  k = np.sign(rr) * rr * rr * x2
  d = np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il2 - r2,
      np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il2 - r1, (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1))
  return d

class Pose:
  def __init__(s, **k):
    s.bob = 0; s.lA = 0; s.rA = 0; s.lK = 0; s.rK = 0; s.lLift = 0; s.rLift = 0; s.trail = 0; s.sway = 0
    s.armL = None; s.armR = None; s.breath = 0; s.cig = None; s.puff = 0; s.armSw = 0; s.lean = 0
    s.__dict__.update(k)

def model(P, po):
  """returns sdf(p) -> (d, matid) for one person in one pose. Model space: y up, feet at 0, facing +z."""
  H = P['H']; sc = H / 56.
  bob = po.bob; st = P['stoop']
  shY = .74 * H + bob + po.breath; hemY = .13 * H + bob; headY = .86 * H + bob
  hz = st * H * .5 + po.lean  # head forward for the stooped
  hipY = .47 * H + bob; legL = hipY - 1.2
  def legs(p, inflate=0.):
    out = []; pts = []
    for side, A, K, lift in ((-1, po.lA, po.lK, po.lLift), (1, po.rA, po.rK, po.rLift)):
      hip = np.array([side * 3.0 * sc, hipY, 0.]); th = legL * .5
      knee = hip + np.array([0, -th * math.cos(A), th * math.sin(A)])
      sh = A - K; ank = knee + np.array([0, -th * math.cos(sh), th * math.sin(sh)])
      ank[1] = max(ank[1], 1.6 + lift); toe = ank + np.array([0, -.4, 5.2 * sc]); toe[1] = max(toe[1], 1.0 + lift * .6)
      d = np.minimum(caps(p, hip, knee, 2.3 * sc + inflate), caps(p, knee, ank, 1.9 * sc + inflate))
      f = np.minimum(caps(p, ank + np.array([0, 0, -1.2]), toe, 1.55 * sc + inflate * .5), caps(p, ank, ank + np.array([0, -.6, 0]), 1.6 * sc))
      out.append((d, f)); pts.append((hip, knee, ank, toe))
    return out, pts
  def arms(p):
    res = []
    for side, cfg in ((-1, po.armL), (1, po.armR)):
      sh = np.array([side * 5.2 * sc, shY - 1.5, hz * .5])
      if cfg is None:  # under the cloak, swinging
        sw = po.armSw * side
        hand = sh + np.array([side * 1.6 * sc, -.25 * H, sw * 6.5 * sc])
        res.append(('in', sh, hand, None))
      else:
        el, hand = cfg; e = sh + np.array(el) * sc; h = e + np.array(hand) * sc
        res.append(('out', sh, e, h))
    return res
  def sdf(p):
    q = p.copy()
    # the cloak trails behind and sways with the step: shear the lower part
    t = np.clip((shY - q[:, 1]) / (shY - hemY), 0, 1)
    q[:, 2] = q[:, 2] + po.trail * t ** 1.5; q[:, 0] = q[:, 0] - po.sway * t ** 1.5
    # stoop: lean the upper body forward
    q[:, 2] = q[:, 2] - st * np.clip(q[:, 1] - .45 * H, 0, None) * .5
    qz = q.copy(); qz[:, 2] = q[:, 2] / .78   # flatter front to back
    body = rcone(qz, [0, hemY - 2, 0], [0, shY - 2.0 * sc, 0], 11.2 * sc, 6.6 * sc)
    # folds hanging from the shoulders, deeper toward the hem
    ang = np.arctan2(q[:, 0], q[:, 2]); fa = np.clip((shY - q[:, 1]) / (shY - hemY), 0, 1)
    body = body + (np.sin(ang * 6 + 1.3 + fa * 1.1) * .95 + np.sin(ang * 11 + .4 + fa * 2.) * .35) * (.2 + fa ** 1.2) * sc
    sho = ellip(qz, np.array([0, shY - 1.0, 0]), np.array([7.6, 3.4, 5.0]) * sc)
    body = smin(body, sho, 2.2)
    # a diagonal drape across the front, from the left shoulder down to the right hip
    rel = np.clip((shY - q[:, 1]) / (shY - hemY), 0, 1)
    dx = q[:, 0] - (-5.5 + rel * 13.0) * sc
    body = body + 1.5 * np.exp(-dx * dx / 2.6) * (q[:, 2] > 0) * (rel > .05) * (rel < .7) * sc
    body = body + .6 * np.exp(-q[:, 0] ** 2 / 1.4) * (q[:, 2] < 0) * sc
    # the cloak parts down the front below the belt; a darker under-layer shows in the gap
    inner = body + 1.3
    gap = (.2 + 4.0 * np.clip((rel - .34) / .66, 0, 1) ** 1.3) * sc
    carve = gap - np.abs(q[:, 0] - .6 * sc)
    body = np.where(q[:, 2] > 0, np.maximum(body, carve), body)
    # hem cut, a little ragged
    hem = hemY + np.sin(ang * 5 + 2.) * .7 + np.sin(ang * 11) * .35
    body = np.maximum(body, hem - q[:, 1]); inner = np.maximum(inner, hem + .8 - q[:, 1])
    # arms bulging under the cloak, or out in sleeves
    A = arms(q); sleeve = np.full(len(p), 1e9); hands = np.full(len(p), 1e9)
    for kind, a, b, c in A:
      if kind == 'in': body = smin(body, caps(q, a, b, 2.9 * sc), 2.2)
      else:
        sleeve = np.minimum(sleeve, np.minimum(caps(q, a, b, 2.0 * sc), caps(q, b, c, 1.8 * sc)))
        hands = np.minimum(hands, ellip(q, c + (c - b) / (np.linalg.norm(c - b) + 1e-9) * 1.4, np.array([1.5, 1.5, 1.5]) * sc))
    # legs push the cloak out where they press against it
    L, pts = legs(p)
    for d, f in L:
      push = d - .3
      body = smin(body, np.where(q[:, 1] > hem + 3, push, 1e9), 1.4)
    # hood
    hc = np.array([0, headY, hz]); hood = ellip(q, hc + np.array([0, 0, .8]) * sc, np.array([5.6, 6.1, 6.6]) * sc)
    hood = smin(hood, ellip(q, hc + np.array([0, 2.2, -3.0 * P['peak']]) * sc, np.array([2.8, 3.6, 3.4]) * sc), 1.6)
    hood = smin(hood, ellip(q, hc + np.array([0, 2.4, 3.6]) * sc, np.array([4.6, 2.2, 3.4]) * sc), 1.2)        # the brim over the face
    hood = smin(hood, ellip(q, hc + np.array([0, -3.2, -4.2]) * sc, np.array([4.2, 4.6, 2.6]) * sc), 1.8)      # the hood's bag hanging down the back
    hood = smin(hood, body, 2.4)
    # the face opening and the face, deep in shadow
    hole = ellip(q, hc + np.array([0, -.9, 6.6]) * sc, np.array([3.6, 4.6, 5.6]) * sc)
    cloak = np.maximum(hood, -hole)
    face = ellip(q, hc + np.array([0, -.8, .9]) * sc, np.array([3.6, 4.4, 4.0]) * sc)
    # belt round the waist
    d = cloak; m = np.zeros(len(p), int)
    for dd, mid in ((inner, 5), (face, 2), (sleeve, 1), (hands, 2)):
      w = dd < d; d = np.where(w, dd, d); m = np.where(w, mid, m)
    for (dl, f) in L:
      w = dl < d; d = np.where(w, dl, d); m = np.where(w, 3, m)
      w = f < d; d = np.where(w, f, d); m = np.where(w, 4, m)
    if po.cig is not None:
      tip = np.array(po.cig[1]) ; cg = caps(q, np.array(po.cig[0]), tip, .55)
      w = cg < d; d = np.where(w, cg, d); m = np.where(w, 6, m)
    return d, m
  ctx = dict(shY=shY, hemY=hemY, headY=headY, hipY=hipY, hz=hz)
  return sdf, ctx

def render(P, po, yaw, pitch=math.radians(9)):
  H = P['H']
  ys, xs = np.mgrid[0:C, 0:C]
  # supersample 2x2 for the coverage and colour, then pick the majority per pixel
  S = 2; out = np.zeros((C, C, 4))
  cy, sy = math.cos(pitch), math.sin(pitch); cyw, syw = math.cos(yaw), math.sin(yaw)
  sdf, ctx = model(P, po)
  acc_col = np.zeros((C, C, 3)); acc_n = np.zeros((C, C)); nsum = np.zeros((C, C, 3)); aos = np.zeros((C, C)); psum = np.zeros((C, C, 3)); matv = np.zeros((C, C, 7)); depth = np.full((C, C), 1e9)
  L = nrm(np.array([-.5, .75, .55]))
  for oy in range(S):
    for ox in range(S):
      u = (xs + (ox + .5) / S) - C / 2; v = FEET - (ys + (oy + .5) / S)
      # camera space ray: origin (u, v, 60), dir (0,0,-1); tilt by pitch (camera looks down a little)
      dvec = np.array([0., -math.sin(pitch), -math.cos(pitch)]); up = np.array([0., math.cos(pitch), -math.sin(pitch)])
      o = (u.reshape(-1, 1) * np.array([1., 0, 0]) + v.reshape(-1, 1) * up)
      o = o - dvec * 30
      # into model space: rotate by -yaw about y (yaw = how far the model has turned from facing us, + toward screen right)
      def tm(a): return np.stack([a[:, 0] * cyw - a[:, 2] * syw, a[:, 1], a[:, 0] * syw + a[:, 2] * cyw], -1)
      om = tm(o); dm = tm(dvec[None, :])[0]
      t = np.zeros(len(om)); hit = np.zeros(len(om), bool); uu = u.reshape(-1); vv = v.reshape(-1); alive = (np.abs(uu) < 22) & (vv > -3) & (vv < H + 8)
      for it in range(110):
        p = om[alive] + t[alive, None] * dm
        d, _ = sdf(p)
        idx = np.where(alive)[0]
        hh = d < .02; hit[idx[hh]] = True; alive[idx[hh]] = False
        t[idx[~hh]] += np.maximum(d[~hh] * .7, .02)
        far = t > 60; alive &= ~far
        if not alive.any(): break
      hp = om + t[:, None] * dm
      e = .25; idx = np.where(hit)[0]; ph = hp[idx]
      d0, m = sdf(ph)
      n = np.stack([sdf(ph + np.array([e, 0, 0]))[0] - sdf(ph - np.array([e, 0, 0]))[0],
                    sdf(ph + np.array([0, e, 0]))[0] - sdf(ph - np.array([0, e, 0]))[0],
                    sdf(ph + np.array([0, 0, e]))[0] - sdf(ph - np.array([0, 0, e]))[0]], -1); n = nrm(n)
      # back to camera space for the lighting
      nc = np.stack([n[:, 0] * cyw + n[:, 2] * syw, n[:, 1], -n[:, 0] * syw + n[:, 2] * cyw], -1)
      ao = np.ones(len(ph))
      for k in range(1, 6):
        dd, _ = sdf(ph + n * k * 1.1); ao -= np.clip(k * 1.1 - dd, 0, None) * (.5 ** k) * .55
      ao = np.clip(ao, 0, 1)
      df = np.clip(nc @ L, -1, 1)
      lv = np.clip(.26 + .66 * np.clip(df, 0, 1) + .16 * df + .14 * np.clip(nc[:, 1], 0, 1) ** 2, 0, 1.15) * (.2 + .8 * ao ** 1.4)
      yy = idx // C; xx = idx % C
      np.add.at(acc_n, (yy, xx), 1)
      for c in range(3): np.add.at(nsum[:, :, c], (yy, xx), nc[:, c]); np.add.at(psum[:, :, c], (yy, xx), ph[:, c])
      np.add.at(aos, (yy, xx), ao)
      # store per-sample: material votes and light
      for mm in range(7): np.add.at(matv[:, :, mm], (yy, xx), (m == mm).astype(float))
      np.add.at(acc_col[:, :, 0], (yy, xx), lv)
      np.add.at(acc_col[:, :, 1], (yy, xx), hp[idx, 1])          # model height, for stripes and the belt
      np.add.at(acc_col[:, :, 2], (yy, xx), np.arctan2(ph[:, 0], ph[:, 2]))
      dep = t[idx]; np.minimum.at(depth, (yy, xx), dep)
  cov = acc_n >= 2
  lvl = np.where(acc_n > 0, acc_col[:, :, 0] / np.maximum(acc_n, 1), 0); hy = acc_col[:, :, 1] / np.maximum(acc_n, 1); an = acc_col[:, :, 2] / np.maximum(acc_n, 1)
  mat = matv.argmax(-1)
  global LAST; k = np.maximum(acc_n, 1)[..., None]; LAST = dict(n=nsum / k, ao=aos / k[..., 0], pos=psum / k, hy=hy, an=an)
  return cov, lvl, hy, an, mat, depth, ctx

def tone(base, l, ramp=7):
  """pixel-art ramp: posterise the light, shadows go cooler, highlights warmer"""
  q = np.round(np.clip(l, 0, 1.15) * ramp) / ramp
  b = np.array(base, float)
  dark = b * np.array([.78, .82, 1.0]) * .55; lite = np.minimum(255, b * np.array([1.12, 1.07, .95]) * 1.28)
  c = np.where(q[..., None] < .62, dark + (b - dark) * (q[..., None] / .62), b + (lite - b) * ((q[..., None] - .62) / .53))
  return c

def h2(*a):
  x = hash(a) & 0xffffffff; return (x % 10007) / 10007

def shade(P, cov, lvl, hy, an, mat, depth, ctx, frame_key, wet=False):
  img = np.zeros((C, C, 4), np.uint8)
  H = P['H']; base = np.array(P['cl'], float)
  col = np.zeros((C, C, 3))
  ys, xs = np.mgrid[0:C, 0:C]
  # weave: a fine diagonal twill on the cloth
  weave = 1 + (((xs + ys) % 2) * .04 - .02) + (((xs * 3 + ys * 5) % 7 == 0) * -.05)
  cloak = (mat == 0) | (mat == 1)
  lv0 = np.where(cov, lvl, 0); w0 = cov.astype(float)
  def blur(a):
    k = np.array([1, 4, 6, 4, 1], float); k /= k.sum(); b = a
    for ax in (0, 1): b = sum(np.roll(b, i - 2, ax) * k[i] for i in range(5))
    return b
  bl = blur(lv0) / np.maximum(blur(w0), 1e-3)
  lvl = np.where(cov, lvl + 1.6 * (lvl - bl), lvl)
  cb = np.broadcast_to(base, (C, C, 3)).copy()
  if P['hood'] is not None:
    hoodm = hy > ctx['shY'] - 1.5
    cb[hoodm] = P['hood']
  if P['stripe'] is not None:
    rel = (hy - ctx['hemY']) / max(1, ctx['shY'] - ctx['hemY'])
    band = ((rel > .1) & (rel < .16)) | ((rel > .22) & (rel < .27)) | ((rel > .33) & (rel < .37))
    cb[band & cloak] = P['stripe']
  c0 = tone(cb, lvl * weave)
  col = np.where(cloak[..., None], c0, col)
  col = np.where((mat == 5)[..., None], tone(np.array([52, 40, 34]), lvl * .75), col)
  col = np.where((mat == 2)[..., None], tone(SKIN, lvl * .8), col)
  col = np.where((mat == 3)[..., None], tone(PANTS, lvl), col)
  col = np.where((mat == 4)[..., None], tone(SHOE, lvl * .9), col)
  col = np.where((mat == 6)[..., None], np.array([214, 208, 196]), col)
  # the belt and buckle at the waist (front-facing parts only get the buckle)
  wy = .5 * H + (ctx['hipY'] - .47 * H)
  belt = cloak & (np.abs(hy - (wy + 2)) < 1.0) & (mat == 0)
  col[belt] = tone(BELT, lvl[belt] * 1.1)
  topb = cloak & (np.abs(hy - (wy + 2.9)) < .5) & (mat == 0) & (((xs) % 3) == 0) & (lvl > .55)
  col[topb] = LEATHER
  buck = belt & (np.abs(an) < .28)
  col[buck] = BUCKLE
  # a patch, stitched round the edge (on the front, lower left)
  if P['patch']:
    pr = (np.abs(an + .45) < .22) & (np.abs(hy - (ctx['hemY'] + (ctx['shY'] - ctx['hemY']) * .32)) < 3.2) & (mat == 0)
    col[pr] = col[pr] * np.array([1.06, .99, .92])
    edge = pr & ~(np.roll(pr, 1, 0) & np.roll(pr, -1, 0) & np.roll(pr, 1, 1) & np.roll(pr, -1, 1))
    col[edge & ((xs + ys) % 2 == 0)] *= .78
  # the top edges of the cloth catch the light from above (one pixel), the right edges fall into shade
  up_empty = cloak & ~np.roll(cov, 1, 0)
  col[up_empty] = np.minimum(255, col[up_empty] * 1.22)
  # dirty hem
  dirty = cloak & (hy < ctx['hemY'] + 2.2)
  col[dirty] *= .74
  # polished toe caps: one shine pixel at the top of each shoe
  shoes = mat == 4
  top = shoes & ~np.roll(shoes, 1, 0)
  for y, x in zip(*np.where(top)):
    if lvl[y, x] > .5 and h2(frame_key, x, y) < .5: col[y, x] = SHOESHINE
  # the face: hidden; just a cheekbone and the tip of a nose catching a little light
  face = mat == 2
  col[face] = col[face] * .45
  # the cigarette's ember
  if (mat == 6).any():
    cy, cx = np.where(mat == 6)
    # the tip is the pixel furthest from the hand: choose by the frame's flag
    pass
  img[..., :3] = np.clip(col, 0, 255).astype(np.uint8); img[..., 3] = np.where(cov, 255, 0)
  # outline: outer silhouette in a near-black of the local colour; inner contour where depth jumps
  a = cov
  out = a & ~(np.roll(a, 1, 0) & np.roll(a, -1, 0) & np.roll(a, 1, 1) & np.roll(a, -1, 1))
  dark = (img[..., :3].astype(float) * .32 + np.array([6, 5, 8])).astype(np.uint8)
  img[out, :3] = dark[out]
  dj = np.zeros_like(a)
  for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1)):
    nd = np.roll(np.roll(depth, dy, 0), dx, 1)
    dj |= a & (nd - depth > 4.0) & np.roll(np.roll(a, dy, 0), dx, 1)
  dj &= ~out
  img[dj, :3] = (img[dj, :3].astype(float) * .55).astype(np.uint8)
  return img

def avoid_markers(img):
  MK = [(96, 206, 252), (150, 212, 238), (201, 61, 33), (254, 66, 22), (150, 104, 70), (216, 190, 110), (132, 136, 146), (205, 214, 226), (176, 188, 200)]
  return MK

# ---------- the frames ----------
def walk_pose(k, P):
  ph = 2 * math.pi * k / 8; s = math.sin(ph); c = math.cos(ph)
  A = .42
  po = Pose(lA=A * s, rA=-A * s, lK=max(0, -c) * .55 if s < 0 else .05 + max(0, c) * .0, rK=0, bob=-.9 * abs(s) + .3,
            trail=-1.6, sway=.5 * s, armSw=-s * .8)
  # the swinging leg bends at the knee and lifts its foot
  po.lK = .7 * max(0, -c) if True else 0
  po.rK = .7 * max(0, c)
  po.lLift = 1.3 * max(0, -c) * (1 if s > -.2 else .5); po.rLift = 1.3 * max(0, c) * (1 if s < .2 else .5)
  return po

def idle_pose(k):
  return Pose(breath=.6 * k, armSw=0)

DANCE = [  # sleeves out: (elbow offset from shoulder, hand offset from elbow) for left, right; bob; lean
  (((-4, 3, 2), (-1, 6, 1)), ((4, 3, 2), (1, 6, 1)), 1.0, 0),
  (((-5, -1, 2), (-3, 3, 2)), ((4, 4, 1), (0, 6, 0)), .2, -.6),
  (((-5, 1, 1), (-4, 1, 2)), ((5, 1, 1), (4, 1, 2)), -.6, 0),
  (((-4, 4, 1), (0, 6, 0)), ((5, -1, 2), (3, 3, 2)), .2, .6),
  (((-4, 3, 2), (-1, 6, 1)), ((4, 3, 2), (1, 6, 1)), 1.2, 0),
  (((-3, -3, 3), (2, 2, 3)), ((3, -3, 3), (-2, 2, 3)), -.8, 0),
  (((-6, 2, 0), (-3, 4, 0)), ((3, -4, 2), (1, -3, 3)), .3, -.8),
  (((-3, -4, 2), (-1, -3, 3)), ((6, 2, 0), (3, 4, 0)), .3, .8),
]
def dance_pose(k):
  L, R, b, lean = DANCE[k]
  po = Pose(armL=L, armR=R, bob=b, sway=lean, lA=.18 if k % 2 else -.1, rA=-.18 if k % 2 else .1, lLift=max(0, b) * .8, rLift=max(0, b) * .8)
  return po

def smoke_pose(k, P):
  # 0 low, 1-2 rising, 3-4 at the lips, 5 lowering, 6-7 breathing out
  H = P['H']; sc = H / 56.
  lift = [0, .45, .8, 1, 1, .55, 0, 0][k]
  el = (1.5, -4.5 + lift * 4.5, 3 + lift * 1.5); hd = (-1.5 * lift, -4 + lift * 9.5, 2.5 + lift * 1.0)
  po = Pose(armR=(el, hd), puff=[0, 0, 0, 0, 0, 0, 1, 2][k], breath=[0, 0, .3, .6, .6, .3, 0, 0][k])
  po._lift = lift
  return po

def bake(out):
  VIEWS = [0, 45, 90, 135, 180]
  sheet = Image.new('RGBA', (2816, 21 * 88), (0, 0, 0, 0))
  for w, P in enumerate(PEOPLE):
    frames = []
    for vi, yaw in enumerate(VIEWS):
      for k in range(2): frames.append((idle_pose(k), yaw, ('i', vi, k)))
      for k in range(8): frames.append((walk_pose(k, P), yaw, ('w', vi, k)))
    for k in range(8): frames.append((dance_pose(k), 0, ('d', k)))
    for k in range(8): frames.append((smoke_pose(k, P), 20, ('s', k)))
    for fi, (po, yaw, key) in enumerate(frames):
      r = render(P, po, math.radians(yaw))
      img = shade(P, *r, frame_key=(w,) + key)
      if key[0] == 's': img = smoke_fx(img, po, P, r)
      slot = w * 96 + fi; x = (slot % 32) * 88; y = (slot // 32) * 88
      sheet.paste(Image.fromarray(img, 'RGBA'), (x, y))
      print(P['n'], fi, end='  \r', flush=True)
  sheet.save(out)

def smoke_fx(img, po, P, r):
  # an ember at the hand when it's up; a few grey wisps from the hood when breathing out
  cov, lvl, hy, an, mat, depth, ctx = r
  hands = np.argwhere(mat == 2)
  H = P['H']
  # the hand is the skin pixels below the face
  hy_ = hy
  hp = [(y, x) for y, x in hands if hy_[y, x] < ctx['headY'] - 4]
  if hp:
    y, x = max(hp, key=lambda t: t[1])  # the right-most hand pixel
    lift = po._lift
    ex, ey = x + 1, y - 1
    if 0 <= ey < C and 0 <= ex < C:
      img[ey, ex] = (*(EMBER if lift > .9 else EMBER_DIM), 255)
      if 0 <= ex - 1: img[ey, ex - 1] = (214, 208, 196, 255)
  if po.puff:
    fy = int(round(FEET - ctx['headY'])) + 1
    for i, (dx, dy) in enumerate([(4, 0), (6, -1), (7, -3), (9, -4), (8, -6), (11, -6), (10, -8)][: 4 + 2 * po.puff]):
      x, y = C // 2 + dx + (po.puff - 1) * 2, fy + dy - (po.puff - 1) * 2
      if 0 <= x < C and 0 <= y < C and img[y, x, 3] == 0: img[y, x] = (172, 172, 176, 255)
  return img

if __name__ == '__main__':
  if len(sys.argv) > 2 and sys.argv[2] == 'test':
    P = PEOPLE[int(sys.argv[3]) if len(sys.argv) > 3 else 1]
    tiles = []
    YW = (0, 45, 90, 135, 180); KS = range(8)
    if len(sys.argv) > 4: YW = (0, 45, 90, 135); KS = (0, 2)
    for yaw in YW:
      for k in KS:
        r = render(P, walk_pose(k, P), math.radians(yaw)); tiles.append(shade(P, *r, frame_key=(0, yaw, k)))
    nc = 8 if len(sys.argv) <= 4 else 4; z = 2 if nc == 8 else 4
    tiles = [t[14:86, 16:72] for t in tiles] if nc == 4 else tiles; tw, th = tiles[0].shape[1], tiles[0].shape[0]
    im = Image.new('RGBA', (nc * tw, (len(tiles) + nc - 1) // nc * th), (40, 40, 44, 255))
    for i, t in enumerate(tiles): im.alpha_composite(Image.fromarray(np.ascontiguousarray(t), 'RGBA'), ((i % nc) * tw, (i // nc) * th))
    im.resize((im.width * z, im.height * z), Image.NEAREST).save(sys.argv[1])
  else:
    bake(sys.argv[1])
