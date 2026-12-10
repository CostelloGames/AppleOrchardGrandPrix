# Generation 6, fourth batch (25 people): a 6-up sheet, a red-mohawk punk, an old man on his own layout, and 17 more standard sheets
import sys, numpy as np
from PIL import Image
import g6cut as G
U = '/mnt/user-data/uploads/'
im = Image.open(U + 'c141a88c-image.png').convert('RGB')
for i, (x0, x1) in enumerate([(4, 506), (517, 1019), (1029, 1531)]):
  for j, (y0, y1) in enumerate([(4, 505), (516, 1017)]): c = im.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4)); c.resize((c.width * 3, c.height * 3), Image.LANCZOS).save(f'/tmp/g6d/six{j * 3 + i}.png')   # small panels: blown up so the cutter's gaps make sense
STD = [  # name, file, height px (of 56 for an average man), crowd
  ('Shirtless mohawk', '/tmp/g6d/six0.png', 57, 'night'), ('Pink shorts', '/tmp/g6d/six1.png', 54, 'risque'), ('White hoodie', '/tmp/g6d/six2.png', 56, 'any'),
  ('Fishnets', '/tmp/g6d/six3.png', 54, 'risque'), ('Tattooed', '/tmp/g6d/six4.png', 57, 'night'), ('Bunny mask', '/tmp/g6d/six5.png', 55, 'risque'),
  ('Red mohawk', U + 'd4fe690e-image.png', 58, 'night'),
  ('Agbada', U + '0f92a941-image.png', 56, 'day'), ('Elder kaftan', U + '019afcee-image.png', 55, 'day'), ('Maroon kurta', U + 'cd3ed23c-image.png', 56, 'day'),
  ('Orange wrapper', U + '7a192cec-image.png', 53, 'day'), ('Green gown', U + 'c521814e-image.png', 53, 'day'), ('Big mama', U + '59766a92-image.png', 53, 'day'),
  ('Dashiki jacket', U + 'ad223183-image.png', 56, 'day'), ('Elder robe', U + '3e70ffa3-image.png', 55, 'day'), ('Blue wrapper', U + 'fb93202d-image.png', 52, 'day'),
  ('Kurta cap', U + '38548c1e-image.png', 56, 'day'), ('Headwrap jacket', U + '8beabc3c-image.png', 53, 'day'), ('Hoodie teen', U + '8652e316-image.png', 51, 'any'),
  ('Brown puffer', U + '3695d88e-image.png', 57, 'any'), ('Wrap skirt', U + '7b82cb8c-image.png', 53, 'day'), ('Bun hoodie girl', U + 'e3447465-image.png', 50, 'day'),
  ('Ponytail hoodie', U + 'f9c0f24e-image.png', 52, 'day'), ('Bearded jacket', U + '357c557f-image.png', 56, 'any')]
def oldman(path, HT=54):
  """his own layout: rows = front, side (facing right), back, side (facing left), extras; 8 walk frames then 4 standing. No diagonals: they use the side view."""
  G.LABEL, G.TITLE, G.STANDLAST = 0., False, False
  src = Image.open(path).convert('RGB'); W, H = src.size; ims = []
  # cut each of the first four rows into its own 'sheet' of 9 (stand + 8) by rebuilding a standard-looking strip
  a = np.array(src).astype(int); m = (765 - a.sum(-1)) > 60; rows = m.sum(1); bands = []; on = False
  for y, v in enumerate(rows):
    if v > 3 and not on: on = True; s = y
    if v <= 3 and on: on = False; bands.append((s, y))
  bands = [b for b in bands if b[1] - b[0] > 40][:4]
  out = np.zeros((5, 9, G.CH, G.CW, 4), np.uint8); res = {}
  for r, (y0, y1) in enumerate(bands):
    strip = src.crop((0, max(0, y0 - 6), W, min(H, y1 + 6)))
    # five copies of the strip stacked, so the standard cutter sees 5 bands of 9: stand = his first standing pose, then the 8 walk frames
    sa = np.array(strip).astype(int); sm = (765 - sa.sum(-1)) > 60; proj = sm.sum(0); S = []; on = False
    for x, v in enumerate(proj):
      if v > 1 and not on: on = True; s = x
      if v <= 1 and on: on = False; S.append((s, x))
    S = [q for q in S if q[1] - q[0] > 10]; assert len(S) == 12, (r, len(S), S)
    order = [S[8]] + S[:8]; gap = 140; Wn = sum(q[1] - q[0] for q in order) + gap * 10; hh = sa.shape[0]
    canvas = Image.new('RGB', (Wn, (hh + 40) * 5 + 40), (255, 255, 255)); x = gap
    for q in order:
      piece = strip.crop((q[0], 0, q[1], hh))
      for k in range(5): canvas.paste(piece, (x, 20 + k * (hh + 40)))
      x += q[1] - q[0] + gap
    canvas.save(f'/tmp/g6d/old_r{r}.png'); res[r] = G.cutsheet(f'/tmp/g6d/old_r{r}.png', HT)[0]
  out[0] = res[0]; out[2] = res[1]; out[4] = res[2]; out[1] = res[1]; out[3] = res[1]   # front, side, back; the diagonals borrow the side
  return out
if __name__ == '__main__':
  ALL = []
  for nm, f, ht, _ in STD:
    G.LABEL, G.TITLE, G.STANDLAST = .13, True, False
    try: o = G.cutsheet(f, ht)
    except AssertionError as e:
      G.LABEL = .16; o = G.cutsheet(f, ht)
    c = G.check(o); print(f'{nm:18s} h {c["height_min"]}-{c["height_max"]} holes {c["holes"]} fringe {c["white_fringe_px"]}'); ALL.append(o)
  o = oldman(U + 'af0ad1bf-image.png'); ALL.insert(7, o); print('Old puffer man', G.check(o))
  ALL = np.array(ALL); np.save('/tmp/hd2/g6d.npy', ALL)
  ov = Image.new('RGBA', (5 * 5 * G.CW, len(ALL) * G.CH), (54, 52, 58, 255))
  for k in range(len(ALL)):
    for r in range(5):
      for j, c in enumerate((0, 1, 3, 5, 7)): ov.alpha_composite(Image.fromarray(ALL[k, r, c]), ((r * 5 + j) * G.CW, k * G.CH))
  ov.save('/tmp/hd2/g6d_overview.png')
