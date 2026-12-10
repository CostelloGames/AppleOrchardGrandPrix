# put Generation 7 into the sprite atlas (in fpsprite.js) after the last Generation 6 person, same 60x88 cells and layout
import numpy as np, re, base64, io
from PIL import Image
p = 'src/fpsprite.js'; s = open(p).read(); m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', s)
N = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'); G7 = np.load('/tmp/nc/g7.npy'); K0 = 59   # Gen 6 holds keys 0-58
for k in range(len(G7)):
    for v in range(5):
        for g in range(9):
            j = (K0 + k - 34) * 45 + v * 9 + g; assert j >= 990
            xy = (2816 + ((j - 990) % 8) * 60, 10912 + ((j - 990) // 8) * 88); assert xy[1] + 88 <= N.height
            N.paste(Image.fromarray(np.ascontiguousarray(G7[k, v, g]), 'RGBA'), xy)
b = io.BytesIO(); N.save(b, 'PNG', optimize=True); print('png', len(b.getvalue()), 'was', len(m.group(1)) * 3 // 4)
s = s[:m.start(1)] + base64.b64encode(b.getvalue()).decode() + s[m.end(1):]; open(p, 'w').write(s)
