# motion / model sheets for the hand-drawn five: turnaround, an 8-frame walk cycle (side), palette, notes
import math, numpy as np, sys
from PIL import Image, ImageDraw, ImageFont
import hd, hdchars as C
NOTES = {
 'Cloaked lead': ['The lead, hooded. Face never seen: one hint of chin or nose in the dark of the hood.', 'Walks steady and unhurried; the cloak swings a beat behind the body.', 'Ragged hem, brass buckle, worn trousers and black shoes showing below.'],
 'Elder son': ['The lead without the cloak: fitted dark-green shirt, leather shoulder rig, pistol under the left arm.', 'Upright, square shoulders, economical stride; arms swing close to the body.', 'Slicked-back hair, stubble, brass buckle, pointed black shoes.'],
 'Detective': ['Trench coat to the knee, belted, fedora pulled low: the brim keeps his eyes in shadow.', 'Weary, heavy heel-strike; one hand often in a pocket.', 'Red tie, open lapels, scuffed brown shoes.'],
 'Bouncer': ['A black slab: broad shoulders, small bald head, shades, earpiece.', 'Slow and heavy; shoulders roll, arms held a little out from the body.', 'Almost no detail: a silhouette that reads from across the street.'],
 'Heiress': ['White coat to mid-thigh, black skirt, long blonde hair, dark glasses, red lips.', 'Long-legged, narrow steps on heels; hips sway, hair swings.', 'Bare legs, black heels, thin black belt.'],
}
WALK = [  # side view keys: near leg / far leg (hip angle, knee bend) degrees (+ = forward), arm swing, body bob (units)
 ((24, 0), (-22, 6), -16, 0), ((14, 8), (-14, 14), -10, -1.4), ((2, 4), (-4, 40), 0, -.4), ((-12, 2), (14, 22), 10, 1.0),
 ((-22, 6), (24, 0), 16, 0), ((-14, 14), (14, 8), 10, -1.4), ((-4, 40), (2, 4), 0, -.4), ((14, 22), (-12, 2), -10, 1.0)]
def posed(nm, key):
  f = C.build(nm, 'S'); (nA, nK), (fA, fK), arm, bob = key
  hip = hd.pt(0, 46); knee_y = hd.pt(0, 26)[1]; sh = hd.pt(0, 72)
  def rot(p, c, a):
    a = math.radians(a); x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * math.cos(a) - y * math.sin(a), c[1] + x * math.sin(a) + y * math.cos(a))
  for p in f.parts:
    nm_, z = p['name'], p['z']
    if nm_ in ('leg', 'shoe'):
      near = z >= 1.4; A, K = (nA, nK) if near else (fA, fK)
      kn = rot((hip[0], knee_y), hip, -A)
      new = []
      for q in p['pts']:
        below = q[1] > knee_y + 2 or nm_ == 'shoe'
        q2 = rot(q, hip, -A)
        if below: q2 = rot(q2, kn, K)
        new.append(q2)
      p['pts'] = new
    elif nm_ in ('arm', 'hand') and z < 6.4:
      a = arm if z >= 3 else -arm
      p['pts'] = [rot(q, sh, -a) for q in p['pts']]
    elif nm_ == 'arm':
      p['pts'] = [rot(q, sh, -arm * .4) for q in p['pts']]
  dy = -bob * hd.U
  for p in f.parts: p['pts'] = [(x, y + dy) for x, y in p['pts']]
  return f
def palette(nm):
  cols = {}; PRI = ['cloak', 'hood', 'coat', 'torso', 'skirt', 'hair', 'head', 'leg', 'shoe', 'belt', 'buckle', 'strap', 'tie', 'shirt', 'lapel', 'crown', 'band', 'brim', 'shades', 'lips', 'gun', 'gap', 'hole']
  names = {'head': 'skin', 'torso': 'shirt / jacket', 'leg': 'trousers / legs', 'gap': 'inner layer', 'hole': 'hood shadow', 'crown': 'hat', 'band': 'hat band', 'gun': 'pistol', 'strap': 'leather rig'}
  for v in 'FSB':
    for p in C.build(nm, v).parts:
      if p['name'] not in PRI or (p['name'] == 'leg' and p['z'] < 1): continue
      if p['col'] not in cols or PRI.index(p['name']) < PRI.index(cols[p['col']]): cols[p['col']] = p['name']
  return sorted([(c, names.get(n, n)) for c, n in cols.items()], key=lambda t: PRI.index([k for k, v in list(names.items()) + [(n, n) for n in PRI] if v == t[1]][0]))[:13]
def page(nm, path):
  W, Hh = 1800, 1250; PAPER = (226, 218, 200); INK = (24, 20, 20)
  im = Image.new('RGB', (W, Hh), PAPER); d = ImageDraw.Draw(im)
  try:
    F1 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 46); F2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24); F3 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
  except Exception: F1 = F2 = F3 = ImageFont.load_default()
  d.text((40, 26), nm.upper(), fill=INK, font=F1); d.text((40, 84), 'Model sheet · hand-drawn ink style (flat shapes, bold ink, hard comic shadows, light from upper left)', fill=(90, 80, 70), font=F3)
  cw, ch = 64 * hd.SC, 82 * hd.SC; x0 = (hd.CELL - cw) // 2
  def fig(img, scale):
    t = Image.fromarray(np.ascontiguousarray(img[2 * hd.SC:84 * hd.SC, x0:x0 + cw])); return t.resize((int(cw * scale), int(ch * scale)), Image.LANCZOS)
  # turnaround
  for i, (v, lab) in enumerate((('F', 'FRONT'), ('S', 'SIDE'), ('B', 'BACK'))):
    t = fig(hd.render(C.build(nm, v)), 1.5); x = 40 + i * 400; y = 130
    im.paste(t, (x, y), t); d.text((x + 150, y + t.height - 10), lab, fill=INK, font=F2)
  # palette + notes on the right
  px = 1260; d.text((px, 150), 'PALETTE', fill=INK, font=F2)
  for i, (c, n) in enumerate(palette(nm)):
    y = 190 + i * 40; d.rectangle((px, y, px + 56, y + 30), fill=c, outline=INK, width=2)
    d.text((px + 70, y + 2), '#%02X%02X%02X  %s' % (c[0], c[1], c[2], n), fill=INK, font=F3)
  d.text((px, 700), 'NOTES', fill=INK, font=F2)
  import textwrap
  y = 736
  for n in NOTES[nm]:
    for ln in textwrap.wrap('• ' + n, 40): d.text((px, y), ln, fill=INK, font=F3); y += 28
    y += 8
  # walk cycle
  d.text((40, 800), 'WALK CYCLE · side view, 8 frames (1 contact, 2 down, 3 passing, 4 up, 5-8 the other leg)', fill=INK, font=F2)
  for k, key in enumerate(WALK):
    t = fig(hd.render(posed(nm, key)), .78); x = 40 + k * 152; y = 840
    im.paste(t, (x - 20, y), t); d.text((x + 64, y + t.height - 4), str(k + 1), fill=INK, font=F2)
  im.save(path)
if __name__ == '__main__':
  for nm in C.WHO: page(nm, f'/tmp/g5/sheet_{nm.replace(" ", "_").lower()}.png'); print(nm)
