# apartment 3: four sheets (bathroom, kitchen, room, hallway), each with the same room in four lights:
# top-left night, top-right storm, bottom-left day, bottom-right dark. Each picture is cut out along the black gutters
# (nothing else touched) and stored lossless in rooms/.
import io
import numpy as np
from PIL import Image, ImageDraw
def runs(v):
    r = []; st = None
    for i, x in enumerate(v):
        if x and st is None: st = i
        if not x and st is not None: r.append((st, i - 1)); st = None
    if st is not None: r.append((st, len(v) - 1))
    return r
sizes = {}
for room, f in [('a3bath', '6df9d5f2'), ('a3kitchen', 'aa10522b'), ('a3room', '4542f0b9'), ('a3hall', '9874a6e6')]:
    im = Image.open('/mnt/user-data/uploads/%s-image.png' % f).convert('RGB'); a = np.array(im).astype(int); m = a.max(2)
    cg = [r for r in runs((m < 14).mean(0) > .92) if r[1] - r[0] >= 2]; rg = [r for r in runs((m < 14).mean(1) > .92) if r[1] - r[0] >= 2]
    xs = [(cg[0][1] + 1, cg[1][0]), (cg[1][1] + 1, cg[2][0])]; ys = [(rg[0][1] + 1, rg[1][0]), (rg[1][1] + 1, rg[2][0])]
    W = min(x[1] - x[0] for x in xs); H = min(y[1] - y[0] for y in ys)
    for (var, (xi, yi)) in [('night', (0, 0)), ('storm', (1, 0)), ('day', (0, 1)), ('dark', (1, 1))]:
        x0, y0 = xs[xi][0], ys[yi][0]; p = im.crop((x0, y0, x0 + W, y0 + H)); b = io.BytesIO(); p.save(b, 'WEBP', lossless=True, method=6)
        assert Image.open(io.BytesIO(b.getvalue())).convert('RGB').tobytes() == p.tobytes()
        open('dist/rooms/%s_%s.webp' % (room, var), 'wb').write(b.getvalue())
        if var == 'night':
            g = p.resize((W * 2, H * 2), Image.NEAREST); d = ImageDraw.Draw(g)
            for y in range(0, H, 25): d.line([(0, y * 2), (g.size[0], y * 2)], fill=(0, 255, 255) if y % 50 == 0 else (0, 90, 90)); d.text((3, y * 2 + 2), str(y), fill=(0, 255, 255))
            for x in range(0, W, 25): d.line([(x * 2, 0), (x * 2, g.size[1])], fill=(255, 0, 255) if x % 50 == 0 else (90, 0, 90)); d.text((x * 2 + 2, 3), str(x), fill=(255, 0, 255))
            g.save('/tmp/cin/%s_g.png' % room)
    sizes[room] = (W, H); print(room, W, H)
