# Generation 5 people: a 3D person (body, clothes, hair, hats, face) posed by a small skeleton,
# raymarched and turned into pixel art at 88 px a cell. Used for the civilians and the family without cloaks.
import math
import numpy as np

C = 88; FEET = 84.5

def nrm(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def smin(a, b, k):
  h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def ellip(p, c, r):
  q = (p - c) / r; k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / r, axis=-1); return k0 * (k0 - 1) / (k1 + 1e-9)
def caps(p, a, b, r):
  a = np.asarray(a, float); b = np.asarray(b, float); pa = p - a; ba = b - a
  h = np.clip((pa @ ba) / (ba @ ba + 1e-9), 0, 1); return np.linalg.norm(pa - h[:, None] * ba, axis=-1) - r
def tcaps(p, a, b, r1, r2):  # tapered capsule (cheap: radius along the segment)
  a = np.asarray(a, float); b = np.asarray(b, float); pa = p - a; ba = b - a
  h = np.clip((pa @ ba) / (ba @ ba + 1e-9), 0, 1); return np.linalg.norm(pa - h[:, None] * ba, axis=-1) - (r1 + (r2 - r1) * h)
def disc(p, c, r, t):  # a flat round disc (hat brim), y-up
  q = p - c; return np.maximum(np.hypot(q[:, 0], q[:, 2]) - r, np.abs(q[:, 1]) - t)
def rotx(v, a):
  c, s = math.cos(a), math.sin(a); return np.array([v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c])
def roty(v, a):
  c, s = math.cos(a), math.sin(a); return np.array([v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c])
def rotz(v, a):
  c, s = math.cos(a), math.sin(a); return np.array([v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]])

# materials
SKIN, HAIR, TOP, JACK, LEGS, SHOE, HAT, ACC, DARK, WHITE, PHONE, PAPER, BELT, METAL, LIP, SKIRT, SOCK, CIG, GLOW, SHADE, STUB, STRAP, GUN = range(23)
NM = 23

class Pose(dict):
  def __getattr__(s, k): return s.get(k, 0)

def skeleton(S, po):
  """joint positions in model space (feet on y=0, facing +z)"""
  H = S['H']; s = H / 56.; w = S.get('w', 1.)
  hipY = .47 * H + po.bob - po.sitDrop
  pel = np.array([po.sway or 0., hipY, 0.])
  # spine: pelvis -> chest -> neck, leaned forward (lean), sideways (roll), twisted (twist)
  up = np.array([0., 1., 0.]); up = rotx(up, po.lean); up = rotz(up, -(po.roll)); spine = 15.5 * s
  chest = pel + up * spine * .55; neck = pel + up * spine
  head = neck + rotx(rotz(np.array([0, 5.6 * s, .3 * s]), -(po.roll + po.headRoll)), po.lean + po.headPitch)
  J = dict(pel=pel, chest=chest, neck=neck, head=head, up=up, s=s, H=H)
  side = np.array([1., 0., 0.]); side = roty(side, po.twist)
  shW = (6.0 if not S.get('fem') else 4.9) * s * w
  for k, sg in (('L', -1), ('R', 1)):
    sh = neck - up * 2.2 * s + side * sg * shW
    a = po.get('arm' + k) or (0., .12, .15)     # forward swing, out, elbow bend
    f, o, e = a
    d1 = rotz(rotx(np.array([0, -1., 0]), -f), sg * o); d1 = roty(d1, po.twist)
    d2 = rotz(rotx(np.array([0, -1., 0]), -(f + e)), sg * o * .8); d2 = roty(d2, po.twist)
    if po.get('lean'): d1 = rotx(d1, po.lean * .35); d2 = rotx(d2, po.lean * .35)
    el = sh + d1 * 9.2 * s; hd = el + d2 * 8.4 * s
    J['sh' + k] = sh; J['el' + k] = el; J['hd' + k] = hd
    l = po.get('leg' + k) or (0., 0.)            # hip swing forward, knee bend
    hp = pel + np.array([sg * 2.7 * s * w, -1.0 * s, 0])
    th = rotx(np.array([0, -1., 0]), -l[0]); kn = hp + th * 12.6 * s
    sn = rotx(np.array([0, -1., 0]), -(l[0] - l[1])); an = kn + sn * 11.6 * s
    lift = po.get('lift' + k) or 0.
    if not po.sitDrop and not po.lying: an[1] = max(an[1], 1.7 * s + lift)
    J['hp' + k] = hp; J['kn' + k] = kn; J['an' + k] = an
    J['toe' + k] = an + np.array([0, -1.0 * s, 4.8 * s]) if not po.get('pointToes') else an + sn * 4.5 * s
  return J

def build(S, po):
  """the signed distance and material of the posed, dressed person"""
  J = skeleton(S, po); s = J['s']; H = J['H']; w = S.get('w', 1.); fem = S.get('fem', False)
  pel, chest, neck, head, up = J['pel'], J['chest'], J['neck'], J['head'], J['up']
  jk = S.get('jacket'); top = S.get('top', (120, 120, 120)); skirt = S.get('skirt'); coat = jk and jk.get('len') in ('thigh', 'knee', 'ankle')
  hs = S.get('headS', 1.)
  belly = S.get('belly', 0)
  # root transform for lying down: the whole body tipped onto its back along z, head toward +z
  lyingRot = po.lying
  def body(p):
    if lyingRot:
      p = np.stack([p[:, 0], p[:, 2] + .47 * H, p[:, 1] - 3.0 * s], -1)   # on their back, head toward +z
    out = []
    # torso: pelvis, waist, chest, shoulders
    tW = (1.0 if not fem else .9) * w
    t = smin(ellip(p, pel + up * 1.2 * s, np.array([4.3 * tW + (.6 if fem else 0) * s, 3.6 * s, 3.5 * s])),
             ellip(p, pel + up * 5.6 * s + np.array([0, 0, belly * .9 * s]), np.array([3.9 * tW + belly * s, 3.6 * s, (3.2 + belly) * s])), 2.2)
    t = smin(t, ellip(p, chest + up * 2.4 * s, np.array([5.1 * tW, 4.6 * s, 3.9 * s])), 2.4)
    t = smin(t, ellip(p, neck - up * 2.3 * s, np.array([6.1 * tW if not fem else 4.9 * tW, 2.3 * s, 2.9 * s])), 1.8)
    if fem:
      for sg in (-1, 1): t = smin(t, ellip(p, chest + up * 2.0 * s + np.array([sg * 1.9 * s, 0, 2.2 * s]), np.array([1.9, 1.7, 1.4]) * s), 1.0)
    neckD = caps(p, neck - up * 1.0 * s, neck + up * 2.4 * s, 1.55 * s)
    torsoMat = JACK if jk else TOP
    if jk: t = t - .5 * s
    out.append((t, torsoMat)); out.append((neckD, SKIN))
    # arms
    for k in 'LR':
      sh, el, hd = J['sh' + k], J['el' + k], J['hd' + k]
      ua = tcaps(p, sh, el, 1.85 * s * w + (.4 if jk else 0) * s, 1.5 * s * w + (.35 if jk else 0) * s)
      fa = tcaps(p, el, hd, 1.45 * s * w + (.3 if jk else 0) * s, 1.15 * s * w + (.2 if jk else 0) * s)
      sl = S.get('sleeve', 'long') if not jk else 'long'
      out.append((ua, torsoMat if sl != 'none' else SKIN))
      out.append((fa, torsoMat if sl == 'long' else SKIN))
      dd = nrm((hd - el)[None])[0]
      hand = ellip(p, hd + dd * 1.1 * s, np.array([1.25, 1.35, 1.25]) * s)
      out.append((hand, SKIN if not S.get('gloves') else DARK))
    # legs
    for k in 'LR':
      hp, kn, an, toe = J['hp' + k], J['kn' + k], J['an' + k], J['toe' + k]
      thigh = tcaps(p, hp, kn, 2.55 * s * w, 1.85 * s * w); shin = tcaps(p, kn, an, 1.8 * s * w, 1.35 * s * w)
      lm = LEGS
      if skirt: lm = SOCK
      out.append((thigh, lm)); out.append((shin, lm))
      st = S.get('shoe', 'shoe')
      if st == 'heel': foot = tcaps(p, an + np.array([0, .2, -.8]) * s, toe + np.array([0, -.2, -.6]) * s, 1.2 * s, .7 * s)
      elif st == 'boot': foot = smin(tcaps(p, an + np.array([0, 2.5 * s, -.3 * s]), an, 1.75 * s, 1.75 * s), tcaps(p, an + np.array([0, 0, -.9 * s]), toe, 1.7 * s, 1.3 * s), .8)
      else: foot = tcaps(p, an + np.array([0, 0, -1.0 * s]), toe, 1.6 * s, 1.05 * s)
      out.append((foot, SHOE))
    # skirt / dress / long coat: a cone from the waist that the legs push out
    if skirt or coat:
      L = skirt['len'] if skirt else jk['len']; hemY = {'mini': .40, 'knee': .30, 'mid': .2, 'long': .07, 'thigh': .36, 'ankle': .08}[L] * H
      flare = (skirt.get('flare', 1.) if skirt else .9)
      wy = pel + up * (3.8 if skirt else 6) * s
      sk = tcaps(p, wy, np.array([pel[0] + po.trail * 0, hemY, pel[2] - po.trail]), 3.9 * s * w, (4.2 + 3.2 * flare) * s * w)
      ang = np.arctan2(p[:, 0] - pel[0], p[:, 2] - pel[2])
      sk = sk + np.sin(ang * 8 + 1.) * .3 * s * np.clip((wy[1] - p[:, 1]) / (wy[1] - hemY + 1e-3), 0, 1)
      for k in 'LR': sk = smin(sk, np.where(p[:, 1] > hemY + 1, tcaps(p, J['hp' + k], J['kn' + k], 2.9 * s, 2.4 * s), 1e9), 1.5)
      sk = np.maximum(sk, hemY - p[:, 1])
      if coat:   # coats part at the front
        gap = (.2 + 2.4 * np.clip((pel[1] - p[:, 1]) / (pel[1] - hemY + 1e-3), 0, 1)) * s
        sk = np.where((p[:, 2] - pel[2]) > 0, np.maximum(sk, gap - np.abs(p[:, 0] - pel[0])), sk)
      out.append((sk, SKIRT if skirt else JACK))
    # head, face, hair, hat
    hr = np.array([3.75, 4.6, 4.15]) * s * hs
    hd_ = ellip(p, head, hr)
    hd_ = smin(hd_, ellip(p, head + np.array([0, -2.4, 1.1]) * s * hs, np.array([2.7, 2.2, 2.8]) * s * hs), 1.2)    # jaw
    hd_ = smin(hd_, ellip(p, head + rotyH(np.array([0, -.2, 4.0]) * s * hs), np.array([.75, 1.2, 1.0]) * s), .6)   # nose
    out.append((hd_, SKIN))
    hair = S.get('hair', 'short'); hc = head
    face = ellip(p, head + rotyH(np.array([0, -1.2, 4.6]) * s * hs), np.array([3.5, 4.3, 3.9]) * s * hs)
    if hair != 'bald':
      grow = {'buzz': .25, 'short': .6, 'slick': .55, 'long': .7, 'bob': .8, 'bun': .55, 'beehive': .5, 'curly': 1.1, 'mohawk': .1, 'pony': .55, 'afro': 2.2, 'pomp': .6}.get(hair, .6)
      h = ellip(p, hc + np.array([0, .7, -.5]) * s, hr + grow * s * np.array([.8, 1., 1.]))
      h = np.maximum(h, -face)                                    # the face stays clear
      if hair in ('buzz', 'short', 'slick', 'mohawk', 'curly', 'pomp', 'afro'):   # a hairline above the ears, lower at the back
        fz = (p - hc) @ roty(np.array([0, 0, 1.]), po.headYaw)
        h = np.maximum(h, (hc[1] + (1.1 if hair != 'afro' else -1.) * s - np.clip(-fz / s, 0, 4) * .95 * s) - p[:, 1])
      if hair in ('long', 'bob', 'pony', 'bun', 'beehive'):
        ln = {'long': 7.5, 'bob': 3.8, 'pony': 2.0, 'bun': 2.0, 'beehive': 2.4}[hair]
        h = np.maximum(h, (hc[1] - ln * s) - p[:, 1])
        if hair == 'long': h = smin(h, np.maximum(ellip(p, hc + np.array([0, -4, -1.4]) * s, np.array([4.4, 6.5, 3.4]) * s), -face), 1.2)
      if hair == 'mohawk': h = smin(h, ellip(p, hc + np.array([0, 3.6, -.4]) * s, np.array([.9, 3.2, 4.6]) * s), .8)
      if hair == 'pomp': h = smin(h, ellip(p, hc + np.array([0, 3.0, 2.0]) * s, np.array([3.4, 2.4, 3.0]) * s), 1.2)
      if hair == 'bun': h = smin(h, ellip(p, hc + rotyH(np.array([0, 3.2, -3.0]) * s), np.array([2.2, 2.2, 2.2]) * s), .6)
      if hair == 'beehive': h = smin(h, ellip(p, hc + np.array([0, 4.6, -.6]) * s, np.array([3.9, 5.2, 4.0]) * s), 1.0)
      if hair == 'pony': h = smin(h, tcaps(p, hc + rotyH(np.array([0, 1.8, -4.0]) * s), hc + rotyH(np.array([0, -5.5, -5.6]) * s), 1.5 * s, .8 * s), .8)
      if hair == 'curly' or hair == 'afro':
        h = h + (np.sin(p[:, 0] * 2.3) * np.sin(p[:, 1] * 2.1) * np.sin(p[:, 2] * 2.5)) * .45 * s
      out.append((h, HAIR))
    bd = S.get('beard')
    if bd:
      b = ellip(p, head + rotyH(np.array([0, -3.0 - (1.2 if bd == 'big' else 0), 1.6]) * s), np.array([3.3, 2.6 + (2.2 if bd == 'big' else 0), 3.0]) * s)
      b = np.maximum(b, -ellip(p, head + rotyH(np.array([0, -1.9, 4.6]) * s), np.array([1.4, .6, 1.2]) * s))
      out.append((b, HAIR))
    hat = S.get('hat')
    if hat:
      if hat == 'fedora':
        hh = smin(ellip(p, hc + np.array([0, 3.4, -.2]) * s, np.array([4.0, 2.6, 4.4]) * s), disc(p, hc + np.array([0, 2.0, .2]) * s, 6.6 * s, .35 * s), .5)
        hh = np.maximum(hh, -ellip(p, hc + np.array([0, 6.3, -.2]) * s, np.array([1.0, 1.4, 3.2]) * s))
      elif hat in ('cap', 'police'):
        hh = ellip(p, hc + np.array([0, 2.9 if hat == 'cap' else 3.5, -.3]) * s, np.array([4.1, 2.4 if hat == 'cap' else 2.9, 4.5]) * s)
        if hat == 'police': hh = np.maximum(hh, p[:, 1] - (hc[1] + 5.6 * s))
        fw = roty(np.array([0, 0, 1.]), po.headYaw); vis = np.maximum(disc(p, hc + rotyH(np.array([0, 1.7, 3.6]) * s), 3.4 * s, .3 * s), 1.2 * s - (p - hc) @ fw)
        hh = smin(hh, vis, .3)
      elif hat == 'beanie': hh = np.maximum(ellip(p, hc + np.array([0, 1.8, -.3]) * s, np.array([4.3, 4.2, 4.6]) * s), (hc[1] + .6 * s) - p[:, 1])
      elif hat == 'wide':
        hh = smin(ellip(p, hc + np.array([0, 3.6, -.2]) * s, np.array([3.8, 2.6, 4.2]) * s), disc(p, hc + np.array([0, 2.1, 0]) * s, 8.2 * s, .35 * s), .5)
      elif hat == 'hood':
        hh = np.maximum(ellip(p, hc + np.array([0, .2, -.9]) * s, np.array([5.2, 6.0, 5.8]) * s), -ellip(p, hc + rotyH(np.array([0, -.6, 5.4]) * s), np.array([3.4, 4.6, 4.4]) * s))
        hh = smin(hh, ellip(p, neck - up * 1.5 * s, np.array([5.4, 2.4, 3.6]) * s), 1.5)
      out.append((hh, HAT))
    if S.get('holster') and not po.get('noGun'):
      g0 = chest + np.array([-4.3 * s * w, -1.4 * s, .8 * s]); out.append((np.maximum.reduce([np.abs(p[:, 0] - g0[0]) - .8 * s, np.abs(p[:, 1] - g0[1]) - 1.2 * s, np.abs(p[:, 2] - g0[2]) - 2.6 * s]), GUN))
    # props in the hand
    pr = po.get('prop')
    if pr == 'phone':
      c = J['hdR'] + nrm((J['hdR'] - J['elR'])[None])[0] * 1.4 * s
      out.append((np.maximum.reduce([np.abs(p[:, 0] - c[0]) - .5 * s, np.abs(p[:, 1] - c[1]) - 1.5 * s, np.abs(p[:, 2] - c[2]) - .8 * s]), PHONE))
    if pr == 'paper':
      c = (J['hdL'] + J['hdR']) * .5 + np.array([0, 1.2 * s, .6 * s])
      out.append((np.maximum.reduce([np.abs(p[:, 0] - c[0]) - 4.6 * s, np.abs(p[:, 1] - c[1]) - 3.6 * s, np.abs(p[:, 2] - c[2]) - .25 * s]), PAPER))
    if pr == 'paperSide':
      c = (J['hdL'] + J['hdR']) * .5 + np.array([0, 1.8 * s, 1.0 * s])   # held open: seen from the side it's a broad sheet
      out.append((np.maximum.reduce([np.abs(p[:, 0] - c[0]) - .35 * s, np.abs(p[:, 1] - c[1]) - 3.8 * s, np.abs(p[:, 2] - c[2]) - 2.8 * s]), PAPER))
    if pr == 'cig':
      a = J['hdR'] + nrm((J['hdR'] - J['elR'])[None])[0] * 1.6 * s; d = po.get('cigDir', np.array([0., .3, 1.])); b = a + nrm(d[None])[0] * 2.0 * s
      out.append((caps(p, a, b, .38 * s), CIG))
    d = out[0][0]; m = np.full(len(p), out[0][1])
    for dd, mm in out[1:]:
      ww = dd < d; d = np.where(ww, dd, d); m = np.where(ww, mm, m)
    return d, m
  def rotyH(v): return roty(rotx(v, po.headPitch), po.headYaw)
  def rotdot(q): return -(q @ roty(np.array([0, 0, 1.]), po.headYaw)) + 1.0 * s
  return body, J

def detail(S, po, J, p, m):
  """face features, buttons, ties, badges, belts, stripes: chosen by where on the body the hit point is"""
  s = J['s']; head = J['head']; pel = J['pel']; m = m.copy()
  if po.lying:
    H = J['H']; p = np.stack([p[:, 0], p[:, 2] + .47 * H, p[:, 1] - 3.0 * s], -1)
  hy = po.headYaw
  q = p - head; q = np.stack([q[:, 0] * math.cos(-hy) + q[:, 2] * math.sin(-hy), q[:, 1], -q[:, 0] * math.sin(-hy) + q[:, 2] * math.cos(-hy)], -1)
  q = np.stack([q[:, 0], q[:, 1] * math.cos(-po.headPitch) - q[:, 2] * math.sin(-po.headPitch), q[:, 1] * math.sin(-po.headPitch) + q[:, 2] * math.cos(-po.headPitch)], -1) / (s * S.get('headS', 1.))
  sk = m == SKIN
  eye = sk & (q[:, 2] > 1.5) & (np.abs(np.abs(q[:, 0]) - 1.45) < .55) & (np.abs(q[:, 1] - .35) < .5)
  brow = sk & (q[:, 2] > 1.4) & (np.abs(np.abs(q[:, 0]) - 1.45) < .85) & (np.abs(q[:, 1] - 1.25) < .32) & (np.abs(q[:, 1]) < 3)
  mouth = sk & (q[:, 2] > 2.0) & (np.abs(q[:, 0]) < 1.05) & (np.abs(q[:, 1] + 2.35) < .3)
  if S.get('shades'): m[sk & (q[:, 2] > 1.3) & (np.abs(q[:, 0]) < 3.2) & (np.abs(q[:, 1] - .4) < .7)] = SHADE
  else:
    m[eye] = DARK; m[brow & ~eye] = HAIR
  m[mouth] = LIP
  if S.get('stubble'): m[sk & ~mouth & (q[:, 1] < -1.5) & (q[:, 2] > 1.2) & (q[:, 1] > -5.5)] = STUB
  if S.get('holster'):   # a leather shoulder rig: a strap down each side of the chest, round under the arms
    rel0 = p - pel
    st = np.isin(m, (TOP,)) & (rel0[:, 1] > 6.5 * s) & (np.abs(np.abs(rel0[:, 0]) - (3.1 * s - (rel0[:, 1] - 15 * s) * .12)) < .6 * s)
    st |= np.isin(m, (TOP,)) & (rel0[:, 2] < 0) & (np.abs(rel0[:, 1] - 9.0 * s) < .55 * s)
    m[st] = STRAP
  # the front of the torso: an open jacket shows the shirt, a tie, buttons
  jk = S.get('jacket'); rel = p - pel
  if jk and jk.get('open', True):
    v = (m == JACK) & (rel[:, 2] > 1.2 * s) & (rel[:, 1] > 6 * s) & (np.abs(rel[:, 0]) < (rel[:, 1] - 6 * s) * .3 + .3 * s) & (rel[:, 1] < 17 * s)
    m[v] = TOP
    if S.get('tie'): m[v & (np.abs(rel[:, 0]) < .75 * s) & (rel[:, 1] < 16 * s)] = ACC
  elif S.get('tie'):
    m[(m == TOP) & (rel[:, 2] > 1.5 * s) & (np.abs(rel[:, 0]) < .7 * s) & (rel[:, 1] > 6 * s) & (rel[:, 1] < 16.2 * s)] = ACC
  if S.get('buttons'):
    tm = JACK if jk else TOP
    m[(m == tm) & (rel[:, 2] > 2 * s) & (np.abs(rel[:, 0] - (.9 * s if jk else 0)) < .4 * s) & (np.abs(((rel[:, 1] / s) % 2.6) - 1.3) < .35) & (rel[:, 1] > 3 * s) & (rel[:, 1] < 15 * s)] = METAL
  if S.get('badge'):
    m[(m == (JACK if jk else TOP)) & (rel[:, 2] > 2 * s) & (np.abs(rel[:, 0] + 2.4 * s) < .7 * s) & (np.abs(rel[:, 1] - 12.4 * s) < .7 * s)] = METAL
  if not (jk and jk.get('len') not in (None, 'waist')) and not S.get('skirt'): m[(m == TOP) & (rel[:, 1] < 2.2 * s) & (np.abs(rel[:, 0]) < 4.9 * s * S.get('w', 1.)) & (rel[:, 1] > -5 * s)] = LEGS   # shirt tucked in
  if S.get('belt'):
    bt = (np.isin(m, (TOP, LEGS, JACK))) & (np.abs(rel[:, 1] - 2.6 * s) < .55 * s)
    if not jk or jk.get('len') in (None, 'waist'): m[bt] = BELT; m[bt & (np.abs(rel[:, 0]) < .8 * s) & (rel[:, 2] > 1 * s)] = METAL
  st = S.get('stripes')   # horizontal stripes on the top
  if st: m[(m == TOP) & (((rel[:, 1] / s) % st) < st * .42)] = ACC
  if S.get('apron'): m[(np.isin(m, (TOP, LEGS))) & (rel[:, 2] > .6 * s) & (rel[:, 1] < 11 * s) & (rel[:, 1] > -10 * s) & (np.abs(rel[:, 0]) < 3.8 * s)] = WHITE
  if S.get('collar'): m[(m == TOP) & (rel[:, 1] > 15.4 * s) & (rel[:, 2] > 0)] = WHITE
  if S.get('cuffs'): m[(m == LEGS) & (p[:, 1] < 4.2 * s) & (p[:, 1] > 2.8 * s)] = ACC
  return m

def render(S, po, yaw, pitch=math.radians(9), SS=2):
  body, J = build(S, po)
  H = S['H']
  ys, xs = np.mgrid[0:C, 0:C]
  cyw, syw = math.cos(yaw), math.sin(yaw)
  L = nrm(np.array([-.5, .75, .55]))
  votes = np.zeros((C, C, NM)); nsum = np.zeros((C, C, 3)); aos = np.zeros((C, C)); psum = np.zeros((C, C, 3)); lvs = np.zeros((C, C)); cnt = np.zeros((C, C)); depth = np.full((C, C), 1e9)
  dvec = np.array([0., -math.sin(pitch), -math.cos(pitch)]); upv = np.array([0., math.cos(pitch), -math.sin(pitch)])
  def tm(a): return np.stack([a[:, 0] * cyw - a[:, 2] * syw, a[:, 1], a[:, 0] * syw + a[:, 2] * cyw], -1)
  dm = tm(dvec[None, :])[0]
  for oy in range(SS):
    for ox in range(SS):
      u = (xs + (ox + .5) / SS) - C / 2; v = FEET - (ys + (oy + .5) / SS)
      o = u.reshape(-1, 1) * np.array([1., 0, 0]) + v.reshape(-1, 1) * upv - dvec * 34
      om = tm(o)
      uu = u.reshape(-1); vv = v.reshape(-1)
      alive = (np.abs(uu) < 34) & (vv > -3) & (vv < H + 14)
      t = np.zeros(len(om)); hit = np.zeros(len(om), bool)
      for it in range(90):
        idx = np.where(alive)[0]
        if not len(idx): break
        d, _ = body(om[idx] + t[idx, None] * dm)
        hh = d < .03; hit[idx[hh]] = True; alive[idx[hh]] = False
        t[idx[~hh]] += np.maximum(d[~hh] * .8, .03)
        alive &= t < 68
      idx = np.where(hit)[0]
      if not len(idx): continue
      ph = om[idx] + t[idx, None] * dm
      d0, m = body(ph)
      m = detail(S, po, J, ph, m)
      e = .22
      n = np.stack([body(ph + np.array([e, 0, 0]))[0] - body(ph - np.array([e, 0, 0]))[0],
                    body(ph + np.array([0, e, 0]))[0] - body(ph - np.array([0, e, 0]))[0],
                    body(ph + np.array([0, 0, e]))[0] - body(ph - np.array([0, 0, e]))[0]], -1); n = nrm(n)
      nc = np.stack([n[:, 0] * cyw + n[:, 2] * syw, n[:, 1], -n[:, 0] * syw + n[:, 2] * cyw], -1)
      ao = np.ones(len(ph))
      for k in range(1, 5):
        dd, _ = body(ph + n * k * 1.0); ao -= np.clip(k * 1.0 - dd, 0, None) * (.5 ** k) * .6
      ao = np.clip(ao, 0, 1); df = np.clip(nc @ L, -1, 1)
      lv = np.clip(.26 + .66 * np.clip(df, 0, 1) + .16 * df + .14 * np.clip(nc[:, 1], 0, 1) ** 2, 0, 1.15) * (.22 + .78 * ao ** 1.3)
      yy = idx // C; xx = idx % C
      np.add.at(votes, (yy, xx, m), 1.); np.add.at(lvs, (yy, xx), lv); np.add.at(cnt, (yy, xx), 1.)
      for c in range(3): np.add.at(nsum[:, :, c], (yy, xx), nc[:, c]); np.add.at(psum[:, :, c], (yy, xx), ph[:, c])
      np.add.at(aos, (yy, xx), ao)
      np.minimum.at(depth, (yy, xx), t[idx])
  cov = cnt >= max(1, SS * SS // 2)
  # small features win a pixel with fewer votes (eyes, buttons, ties)
  pri = np.ones(NM); pri[[DARK, METAL, LIP, ACC, CIG, GLOW, SHADE, STRAP]] = 2.2
  mat = (votes * pri).argmax(-1); lvl = lvs / np.maximum(cnt, 1)
  global LAST; k = np.maximum(cnt, 1)[..., None]; LAST = dict(n=nsum / k, ao=aos / k[..., 0], pos=psum / k, cov=cov, mat=mat, depth=depth, lvl=lvl)
  return cov, lvl, mat, depth

def tone(base, l, ramp=7):
  q = np.round(np.clip(l, 0, 1.15) * ramp) / ramp
  b = np.array(base, float); b = np.broadcast_to(b, q.shape + (3,)) if b.ndim == 1 else b
  dark = b * np.array([.78, .82, 1.0]) * .5; lite = np.minimum(255, b * np.array([1.12, 1.07, .95]) * 1.3 + 8)
  qq = q[..., None]
  return np.where(qq < .62, dark + (b - dark) * (qq / .62), b + (lite - b) * ((qq - .62) / .53))

MARKERS = [(96, 206, 252), (150, 212, 238), (201, 61, 33), (254, 66, 22), (150, 104, 70), (216, 190, 110), (132, 136, 146), (205, 214, 226), (176, 188, 200)]

def shade(S, cov, lvl, mat, depth, ember=None, glow=False):
  pal = {SKIN: S.get('skin', (176, 136, 108)), HAIR: S.get('hairC', (40, 30, 24)), TOP: S.get('top', (120, 120, 120)), JACK: (S.get('jacket') or {}).get('col', (60, 60, 60)),
         LEGS: S.get('legs', (40, 38, 44)), SHOE: S.get('shoeC', (24, 21, 20)), HAT: S.get('hatC', (40, 36, 34)), ACC: S.get('acc', (150, 40, 40)), DARK: (20, 16, 16),
         WHITE: (214, 210, 200), PHONE: (30, 32, 36), PAPER: (206, 200, 184), BELT: S.get('beltC', (60, 40, 28)), METAL: (216, 190, 110), LIP: None, SKIRT: (S.get('skirt') or {}).get('col', (80, 40, 60)),
         SOCK: S.get('sock', S.get('skin', (176, 136, 108))), CIG: (214, 208, 196), GLOW: (96, 206, 252), SHADE: (18, 18, 22),
         STUB: tuple(int(a * .8 + b * .2) for a, b in zip(S.get('skin', (176, 136, 108)), S.get('hairC', (40, 30, 24)))), STRAP: (70, 42, 28), GUN: (34, 34, 38)}
  ys, xs = np.mgrid[0:C, 0:C]
  # sharpen the folds a little
  w0 = cov.astype(float); lv0 = np.where(cov, lvl, 0)
  def blur(a):
    k = np.array([1, 4, 6, 4, 1], float); k /= k.sum(); b = a
    for ax in (0, 1): b = sum(np.roll(b, i - 2, ax) * k[i] for i in range(5))
    return b
  bl = blur(lv0) / np.maximum(blur(w0), 1e-3); lvl = np.where(cov, lvl + 1.1 * (lvl - bl), lvl)
  weave = 1 + (((xs + ys) % 2) * .035 - .0175)
  col = np.zeros((C, C, 3))
  for mm, c in pal.items():
    sel = mat == mm
    if not sel.any(): continue
    if mm == LIP: c = tuple(int(v * .72) for v in pal[SKIN])
    if mm in (METAL, GLOW, CIG): col[sel] = c; continue
    k = weave if mm in (TOP, JACK, LEGS, SKIRT, HAT) else 1.
    if mm in (SKIN, STUB, LIP): col[sel] = tone(c, lvl * .7 + .3)[sel]; continue
    if mm == SHADE: col[sel] = tone(c, lvl * 1.4)[sel]; continue
    col[sel] = tone(c, lvl * k)[sel]
  # shoe shine: a marker pixel on the top of each toe cap, if the shoes are dark and lit
  sh = mat == SHOE; top = sh & ~np.roll(sh, 1, 0) & (lvl > .55)
  if sum(pal[SHOE]) < 160: col[top & ((xs * 7 + ys) % 3 == 0)] = (132, 136, 146)
  # the top edge of every surface catches the light from above
  upE = cov & ~np.roll(cov, 1, 0) & ~np.isin(mat, (METAL, GLOW, CIG))
  col[upE] = np.minimum(255, col[upE] * 1.18)
  img = np.zeros((C, C, 4), np.uint8); img[..., :3] = np.clip(col, 0, 255); img[..., 3] = np.where(cov, 255, 0)
  # 1 px outline, inner contour where depth jumps
  out = cov & ~(np.roll(cov, 1, 0) & np.roll(cov, -1, 0) & np.roll(cov, 1, 1) & np.roll(cov, -1, 1)) & ~np.isin(mat, (METAL, GLOW))
  dk = (img[..., :3].astype(float) * .3 + np.array([6, 5, 8])).astype(np.uint8); img[out, :3] = dk[out]
  dj = np.zeros_like(cov)
  for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1)):
    nd = np.roll(np.roll(depth, dy, 0), dx, 1); dj |= cov & (nd - depth > 3.0) & np.roll(np.roll(cov, dy, 0), dx, 1)
  dj &= ~out & ~np.isin(mat, (METAL, GLOW, CIG, DARK))
  img[dj, :3] = (img[dj, :3].astype(float) * .55).astype(np.uint8)
  # the phone screen glows (marker colour), the cigarette's ember
  if glow:
    ph = np.argwhere(mat == PHONE)
    for y, x in ph[: max(1, len(ph) // 2)]: img[y, x, :3] = (96, 206, 252)
  if ember is not None:
    cg = np.argwhere(mat == CIG)
    if len(cg):
      y, x = cg[np.argmax(cg[:, 1] * ember[0] - cg[:, 0] * ember[1])]; img[y, x, :3] = (254, 66, 22) if ember[2] else (201, 61, 33)
  # keep ordinary colours off the lighting pass's marker colours
  rgb = img[..., :3].astype(int)
  for mk in MARKERS:
    hit = (np.abs(rgb - np.array(mk)).sum(-1) < 6) & (img[..., 3] > 0)
    if mk in ((96, 206, 252), (254, 66, 22), (201, 61, 33), (132, 136, 146), (216, 190, 110)): continue
    img[hit, 0] = np.clip(img[hit, 0].astype(int) + 7, 0, 255)
  return img
