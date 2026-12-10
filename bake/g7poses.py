# Generation 7 poses: 16 figures on a green screen. Keyed off the green (with the green spill taken out of her edges),
# each kept whole. Two sizes: small cells (60 x 88, feet on row 84) for the street atlas, and full-size cells (1:1 with the
# drawing) for the apartments. Feet are stood on the floor line, centred on where her feet are.
import numpy as np, io, re, base64
from PIL import Image
from scipy import ndimage
CW, CH, FEET, HT = 60, 88, 84, 53
src = np.array(Image.open('/mnt/user-data/uploads/9438de56-image.png').convert('RGB')).astype(int); r, g, b = src[..., 0], src[..., 1], src[..., 2]
green = (g > 150) & (g > r + 50) & (g > b + 50)
fg = ~green; fg = ndimage.binary_opening(fg, iterations=1)
rgb = src.copy(); rgb[..., 1] = np.where(g > np.maximum(r, b) + 10, np.maximum(r, b) + 10, g)   # despill
NAMES = ['hands on hips', 'relaxed', 'arms crossed', 'looking aside', 'texting', 'on the phone', 'shading her eyes', 'pointing',
         'waving', 'smoking', 'coffee', 'taking a photo', 'tying her boot', 'sitting on a crate', 'laughing', 'thinking', 'walking away']
BASE = [0] * 8 + [1] + [0] * 8   # the waving one is the woman in all black
figs = []
for y0, y1 in [(0, 512), (512, 1024)]:
    lab, n = ndimage.label(ndimage.binary_dilation(fg[y0:y1], iterations=6)); objs = ndimage.find_objects(lab)
    bx = sorted([(s[1].start, s[0].start + y0, s[1].stop, s[0].stop + y0, i + 1) for i, s in enumerate(objs) if (s[0].stop - s[0].start) > 150], key=lambda q: q[0])
    for (x0, a0, x1, a1, li) in bx:
        m = (lab[a0 - y0:a1 - y0, x0:x1] == li) & fg[a0:a1, x0:x1]; t = np.zeros((a1 - a0, x1 - x0, 4), np.uint8); t[..., :3] = rgb[a0:a1, x0:x1]; t[..., 3] = np.where(m, 255, 0); figs.append(t)
print('figures', len(figs)); assert len(figs) == 17, len(figs)
ref = figs[1].shape[0]   # the relaxed stand sets the size
def place(t, scale, M):
    cw, ch, feet = round(CW * M), round(CH * M), round(FEET * M); im = Image.fromarray(t, 'RGBA'); w, h = im.size
    if scale != 1:
        a = np.array(im).astype(float); a[..., :3] *= a[..., 3:4] / 255; sm = np.array(Image.fromarray(a.astype(np.uint8), 'RGBA').resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)).astype(float)
        al = sm[..., 3:4]; o = np.zeros(sm.shape, np.uint8); o[..., :3] = np.clip(np.where(al > 0, sm[..., :3] * 255 / np.maximum(al, 1), 0), 0, 255); o[..., 3] = np.where(sm[..., 3] > 110, 255, 0); t = o
    hh, ww = t.shape[:2]; ys = np.where(t[..., 3].any(1))[0]; bottom = ys.max(); low = t[max(0, bottom - hh // 7):bottom + 1]; xs = np.where(low[..., 3].any(0))[0]; cx = (xs.min() + xs.max()) / 2
    c = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); c.alpha_composite(Image.fromarray(t, 'RGBA'), (int(round(cw / 2 - cx)), feet - bottom)) if 0 <= feet - bottom else None
    if feet - bottom < 0: c.alpha_composite(Image.fromarray(t[bottom - feet:], 'RGBA'), (int(round(cw / 2 - cx)), 0))
    return np.array(c)
small = [place(t, HT / ref, 1) for t in figs]; np.save('/tmp/nc/g7poses.npy', np.array(small))
M = ref / HT; big = [place(t, 1, M) for t in figs]; cw, ch = big[0].shape[1], big[0].shape[0]
sheet = Image.new('RGBA', (6 * cw, 3 * ch), (0, 0, 0, 0))
for i, t in enumerate(big): sheet.paste(Image.fromarray(t, 'RGBA'), ((i % 6) * cw, (i // 6) * ch))
bb = io.BytesIO(); sheet.save(bb, 'WEBP', lossless=True, method=6); open('dist/rooms/g7poses.webp', 'wb').write(bb.getvalue()); print('big cell', cw, ch, 'webp', len(bb.getvalue()))
prev = Image.new('RGBA', (17 * CW, CH), (54, 52, 58, 255))
for i, t in enumerate(small): prev.alpha_composite(Image.fromarray(t), (i * CW, 0))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save('/tmp/nc/posesprev.png')
