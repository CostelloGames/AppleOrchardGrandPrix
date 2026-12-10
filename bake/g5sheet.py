# assemble the sprite sheet: old family rows + Cinematic, Generation 5 family (cloaked, uncloaked), Generation 5 civilians
import numpy as np, re, base64, io
from PIL import Image
old = Image.open('/tmp/g5/sheet.png').convert('RGBA'); g5 = Image.open('/tmp/g5/gen5.png').convert('RGBA')
N = Image.new('RGBA', (4096, 15576), (0, 0, 0, 0))
N.paste(old.crop((0, 0, 792, 924)), (0, 0)); N.paste(old.crop((0, 2200, 1584, 3432)), (792, 0)); N.paste(g5, (0, 1232))
for w in range(7):
  F = np.load(f'/tmp/g5/out_f{w}.npy')
  for f, t in enumerate(F):
    i = w * 96 + f; N.paste(Image.fromarray(t, 'RGBA'), ((i % 32) * 88, 3080 + (i // 32) * 88))
for r in range(50):
  F = np.load(f'/tmp/g5/out_c{r}.npy'); assert len(F) == 111, (r, len(F))
  for f, t in enumerate(F):
    i = r * 111 + f; N.paste(Image.fromarray(np.ascontiguousarray(t[:, 14:74]), 'RGBA'), ((i % 46) * 60, 4928 + (i // 46) * 88))
Y = np.load('/tmp/hd2/hdframes.npy')     # the hand-drawn five (from the model sheets), 11 frames each, 120 x 176 cells
for k in range(5):
  for g in range(11):
    i = k * 11 + g; N.paste(Image.fromarray(np.ascontiguousarray(Y[k, g]), 'RGBA'), (2816 + (i % 4) * 120, (i // 4) * 176))
Hh = np.load('/tmp/hd2/hero.npy')        # the guy (his own sprite sheet): 5 directions x (stand + 8 walk), 60 x 88 cells under the hand-drawn five
for v in range(5):
  for g in range(9):
    i = v * 9 + g; N.paste(Image.fromarray(np.ascontiguousarray(Hh[v, g]), 'RGBA'), (2816 + (i % 8) * 60, 2464 + (i // 8) * 88))
G6 = np.load('/tmp/hd2/g6.npy')         # Generation 6: six people (keys 2-7), same layout, straight after the guy
for k in range(6):
  for v in range(5):
    for g in range(9):
      i = 45 * (k + 1) + v * 9 + g; N.paste(Image.fromarray(np.ascontiguousarray(G6[k, v, g]), 'RGBA'), (2816 + (i % 8) * 60, 2464 + (i // 8) * 88))
G6B = np.load('/tmp/hd2/g6b.npy')       # the second Generation 6 batch (9 people, key 8) and him with the gun (last)
for k in range(10):
  base = 45 * (7 + k) if k < 9 else 45 * 16
  for v in range(5):
    for g in range(9):
      i = base + v * 9 + g; N.paste(Image.fromarray(np.ascontiguousarray(G6B[k, v, g]), 'RGBA'), (2816 + (i % 8) * 60, 2464 + (i // 8) * 88))
G6C = np.load('/tmp/hd2/g6c.npy')       # the third Generation 6 batch (19 people), in a strip of its own at x 3296, 13 cells a line
for k in range(len(G6C)):
  for v in range(5):
    for g in range(9):
      i = k * 45 + v * 9 + g; N.paste(Image.fromarray(np.ascontiguousarray(G6C[k, v, g]), 'RGBA'), (3296 + (i % 13) * 60, (i // 13) * 88))
G6D = np.load('/tmp/hd2/g6d.npy')       # the fourth batch (25 people): 22 in the strip under the cars (x 3296, from y 8668, 13 a line), the last 3 beside it (x 2816, from y 10912, 8 a line)
for k in range(len(G6D)):
  for v in range(5):
    for g in range(9):
      j = k * 45 + v * 9 + g; xy = (3296 + (j % 13) * 60, 8668 + (j // 13) * 88) if j < 990 else (2816 + ((j - 990) % 8) * 60, 10912 + ((j - 990) // 8) * 88)
      N.paste(Image.fromarray(np.ascontiguousarray(G6D[k, v, g]), 'RGBA'), xy)
CAR = np.load('/tmp/hd2/car95.npy')      # the sprite car: 5 tilts x 19 turns, 150 x 84 cells, under the third batch
for r in range(5):
  for c in range(19):
    i = r * 19 + c; N.paste(Image.fromarray(np.ascontiguousarray(CAR[r, c]), 'RGBA'), (3296 + (i % 5) * 150, 5808 + (i // 5) * 84))
CARH = np.load('/tmp/hd2/carhi.npy')     # the car seen from higher up: 30 and 23.5 deg, 37 turns each, under the 95-view car
for r in range(2):
  for c in range(37):
    i = r * 37 + c; N.paste(Image.fromarray(np.ascontiguousarray(CARH[r, c]), 'RGBA'), (3296 + (i % 5) * 150, 7404 + (i // 5) * 84))
b = io.BytesIO(); N.save(b, 'PNG', optimize=True); d = base64.b64encode(b.getvalue()).decode(); print('png', len(b.getvalue()))
p = '/home/claude/orchard/src/fpsprite.js'; s = open(p).read()
s = re.sub(r'data:image/png;base64,[A-Za-z0-9+/=]+', 'data:image/png;base64,' + d, s, count=1); open(p, 'w').write(s)
N.save('/tmp/g5/sheet_new.png')
