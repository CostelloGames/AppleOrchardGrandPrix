# his apartment for the fixed-camera walk: the room paintings and the floor plan, exactly as drawn: stored as lossless WebP
# (every pixel identical, checked), served next to the page in rooms/, and listed in src/reart.js
import json, io, os
from PIL import Image
out = {}; os.makedirs('dist/rooms', exist_ok=True)
for k, f in [('entry', 'f410aafd'), ('living', 'e4c4c5d3'), ('bed', '75823df8'), ('bath', '0e66514e'), ('plan', '43cb39d3')]:
    im = Image.open('/mnt/user-data/uploads/%s-image.png' % f); b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, method=6)
    assert Image.open(io.BytesIO(b.getvalue())).convert('RGBA').tobytes() == im.convert('RGBA').tobytes()
    open('dist/rooms/%s.webp' % k, 'wb').write(b.getvalue()); out[k] = {'w': im.size[0], 'h': im.size[1], 'src': 'rooms/%s.webp' % k}
open('src/reart.js', 'w').write('/* his apartment: the room paintings, as drawn (served next to the page, in rooms/) */\nconst RE_ART = ' + json.dumps(out) + ';\n')
