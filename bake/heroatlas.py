# his idle and sitting cells into the atlas after the Generation 7 poses: j = 1232 + kind*40 + direction*8 + frame
import numpy as np, re, base64, io
from PIL import Image
p = 'src/fpsprite.js'; s = open(p).read(); m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', s)
N = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'); a = np.array(N); C = np.load('/tmp/nc/heroanim.npy')
for k in range(2):
    for v in range(5):
        for f in range(8):
            j = 1232 + k * 40 + v * 8 + f; x, y = 2816 + ((j - 990) % 8) * 60, 10912 + ((j - 990) // 8) * 88
            assert y + 88 <= N.height; N.paste(Image.new('RGBA', (60, 88)), (x, y)); N.paste(Image.fromarray(np.ascontiguousarray(C[k, v, f]), 'RGBA'), (x, y))
b = io.BytesIO(); N.save(b, 'PNG', optimize=True); s = s[:m.start(1)] + base64.b64encode(b.getvalue()).decode() + s[m.end(1):]; open(p, 'w').write(s); print('ok')
