# grow the atlas to 16384 tall and put his run/flinch/kick/jump/punch below everything: cell n -> x = (n % 68) * 60, y = 15576 + (n // 68) * 88
import numpy as np, re, base64, io
from PIL import Image
p = 'src/fpsprite.js'; s = open(p).read(); m = re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)', s)
N = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'); C = np.load('/tmp/nc/heroanim2.npy')
if N.height < 16384: M = Image.new('RGBA', (4096, 16384), (0, 0, 0, 0)); M.paste(N, (0, 0)); N = M
for k in range(5):
    for v in range(5):
        for f in range(8):
            n = k * 40 + v * 8 + f; x, y = (n % 68) * 60, 15576 + (n // 68) * 88; N.paste(Image.new('RGBA', (60, 88)), (x, y)); N.paste(Image.fromarray(np.ascontiguousarray(C[k, v, f]), 'RGBA'), (x, y))
b = io.BytesIO(); N.save(b, 'PNG', optimize=True); s = s[:m.start(1)] + base64.b64encode(b.getvalue()).decode() + s[m.end(1):]; open(p, 'w').write(s); print('ok', N.size)
