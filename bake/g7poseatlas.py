# the 17 Generation 7 poses into the sprite atlas, straight after the two Generation 7 people (cells j = 1215 ...)
import numpy as np, re, base64, io
from PIL import Image
p = 'src/fpsprite.js'; s = open(p).read(); m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', s)
N = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'); P = np.load('/tmp/nc/g7poses.npy'); a = np.array(N)
for i, t in enumerate(P):
    j = 1215 + i; x, y = 2816 + ((j - 990) % 8) * 60, 10912 + ((j - 990) // 8) * 88
    assert not a[y:y + 88, x:x + 60, 3].any(), ('cell in use', j); N.paste(Image.fromarray(np.ascontiguousarray(t), 'RGBA'), (x, y))
b = io.BytesIO(); N.save(b, 'PNG', optimize=True); s = s[:m.start(1)] + base64.b64encode(b.getvalue()).decode() + s[m.end(1):]; open(p, 'w').write(s); print('ok', len(P))
