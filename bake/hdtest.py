import sys, numpy as np
from PIL import Image
import hd, hdchars as C
big = []; small = []
for nm in C.WHO:
  for v in 'FSB':
    im = hd.render(C.build(nm, v)); big.append(im); small.append(hd.to_game(im))
# big sheet: drawing size (crop to the figure)
cw, ch = 64 * hd.SC, 80 * hd.SC; x0 = (hd.CELL - cw) // 2
S = Image.new('RGBA', (15 * cw // 2, ch // 2), (222, 214, 196, 255))
for i, t in enumerate(big): S.alpha_composite(Image.fromarray(np.ascontiguousarray(t[4 * hd.SC:84 * hd.SC, x0:x0 + cw])).resize((cw // 2, ch // 2), Image.LANCZOS), (i * cw // 2, 0))
S.save(sys.argv[1] + '_drawn.png')
g = Image.new('RGBA', (15 * 64, 80), (46, 44, 50, 255))
for i, t in enumerate(small): g.alpha_composite(Image.fromarray(np.ascontiguousarray(t[4:84, 12:76])), (i * 64, 0))
g.resize((g.width * 2, g.height * 2), Image.NEAREST).save(sys.argv[1] + '_game.png')
# grid view: rows = people, columns = front / side / back, at drawing size
G = Image.new('RGBA', (3 * cw, 5 * ch), (222, 214, 196, 255))
for i, t in enumerate(big): G.alpha_composite(Image.fromarray(np.ascontiguousarray(t[4 * hd.SC:84 * hd.SC, x0:x0 + cw])), ((i % 3) * cw, (i // 3) * ch))
G.crop((0, 0, 3 * cw, 3 * ch)).save(sys.argv[1] + '_grid1.png'); G.crop((0, 3 * ch, 3 * cw, 5 * ch)).save(sys.argv[1] + '_grid2.png')
