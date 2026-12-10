# cut the shower-set sheet into pieces, straighten the two side walls, pack into one texture, write src/showerart.js
import sys, json, base64, io
from PIL import Image
import numpy as np
src = Image.open(sys.argv[1]).convert('RGBA'); A = np.array(src)
def tight(r, pad=1):
    x0, y0, x1, y1 = r; a = A[y0:y1, x0:x1, 3] > 40; ys, xs = np.where(a)
    return (x0 + xs.min() - pad, y0 + ys.min() - pad, x0 + xs.max() + 1 + pad, y0 + ys.max() + 1 + pad)
P = {}
rects = {'back': (18, 8, 396, 440), 'curtain': (768, 55, 1072, 445), 'rod': (1110, 40, 1528, 84), 'head': (1098, 148, 1222, 244),
  'mirror': (1160, 272, 1332, 492), 'sconce': (1350, 250, 1536, 400), 'tub': (36, 512, 412, 694), 'sink': (474, 508, 648, 682),
  'towel': (700, 508, 790, 660), 'bar': (800, 542, 922, 584), 'cup': (955, 535, 1016, 624), 'soap': (1040, 545, 1090, 628), 'jar': (1125, 565, 1175, 624),
  'shelf': (1238, 540, 1400, 566), 'floor': (744, 765, 1018, 962), 'wains': (1040, 790, 1304, 966), 'door': (1330, 638, 1516, 970)}
for k, r in rects.items(): t = tight(r); P[k] = src.crop(t)
for i, x in enumerate([15, 125, 237, 351, 467, 587]): P['water%d' % i] = src.crop(tight((x - 2, 748, x + 126, 970)))
# side walls drawn in perspective: pull each quad back to a flat rectangle (QUAD = UL, LL, LR, UR)
P['left'] = src.transform((150, 440), Image.QUAD, (432, 10, 432, 451, 552, 423, 552, 65), Image.BICUBIC)
P['right'] = src.transform((150, 440), Image.QUAD, (598, 65, 598, 423, 736, 451, 736, 10), Image.BICUBIC)
for k in ('left', 'right'):   # keep them solid
    a = np.array(P[k]); a[:, :, 3] = np.where(a[:, :, 3] > 20, 255, 0); P[k] = Image.fromarray(a)
# shelf pack into 1024 wide
items = sorted(P.items(), key=lambda kv: -kv[1].size[1]); W = 1024; x = y = rowh = 0; pos = {}
for k, im in items:
    w, h = im.size
    if x + w > W: x = 0; y += rowh + 2; rowh = 0
    pos[k] = (x, y, w, h); x += w + 2; rowh = max(rowh, h)
H = y + rowh; out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for k, (x, y, w, h) in pos.items(): out.paste(P[k], (x, y))
# pad colour into transparent texels so edges don't fringe
b = io.BytesIO(); out.save(b, 'PNG', optimize=True)
uv = {k: [x / W, y / H, (x + w) / W, (y + h) / H, w, h] for k, (x, y, w, h) in pos.items()}
open(sys.argv[2], 'w').write('/* the shower-set art: pieces cut from the sheet, packed into one texture */\nconst SHOWER_UV = ' + json.dumps(uv) + ';\nconst SHOWER_IMG = "data:image/png;base64,' + base64.b64encode(b.getvalue()).decode() + '";\n')
out.save('/tmp/sh/packed.png'); print(W, H, len(b.getvalue()))
