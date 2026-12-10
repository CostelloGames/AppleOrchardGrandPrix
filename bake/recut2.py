# apartment 2: the four pictures from the sheet, each cut out along the black gutters between them (nothing else touched),
# stored lossless (pixel-identical) in rooms/
import io
from PIL import Image
src = Image.open('/mnt/user-data/uploads/78291b80-image.png')
for k, box in [('a2entry', (6, 4, 831, 466)), ('a2bath', (843, 4, 1668, 466)), ('a2kitchen', (6, 475, 831, 937)), ('a2room', (843, 475, 1668, 937))]:
    im = src.crop(box); b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, method=6)
    assert Image.open(io.BytesIO(b.getvalue())).convert('RGBA').tobytes() == im.convert('RGBA').tobytes()
    open('dist/rooms/%s.webp' % k, 'wb').write(b.getvalue()); print(k, im.size)
    g = im.convert('RGB').resize((im.size[0] * 2, im.size[1] * 2), Image.NEAREST); from PIL import ImageDraw; d = ImageDraw.Draw(g)
    for y in range(0, im.size[1], 25): d.line([(0, y * 2), (g.size[0], y * 2)], fill=(0, 255, 255) if y % 50 == 0 else (0, 90, 90)); d.text((3, y * 2 + 2), str(y), fill=(0, 255, 255))
    for x in range(0, im.size[0], 25): d.line([(x * 2, 0), (x * 2, g.size[1])], fill=(255, 0, 255) if x % 50 == 0 else (90, 0, 90)); d.text((x * 2 + 2, 3), str(x), fill=(255, 0, 255))
    g.save('/tmp/cin/%s_g.png' % k)
