# Generation 7: two women from one sheet (left: tank top and olive cargos; right: all black, red shoes).
# Each sheet half: row 1 = seven turnaround views, row 2 = six walk frames (walking left). Cut each figure off the white,
# scale every frame of a person by the same amount (her standing height -> HT px), stand her feet on row FEET of a 60x88 cell,
# and lay out the game's 5 directions x (stand + 8 walk):
#   0 front: front view (no front walk drawn: she stands still in it) . 1 front-diagonal: her 3/4 view, walking with the side walk
#   2 side (facing right): her right profile + the walk, mirrored to face right . 3 back-diagonal: right profile + walk . 4 back: back view
import numpy as np, re, base64, io
from PIL import Image
from scipy import ndimage
CW, CH, FEET = 60, 88, 84
src = Image.open('/mnt/user-data/uploads/d997c6b5-image.png').convert('RGB'); A = np.array(src).astype(int)
def figures(x0, x1, y0, y1, n):
    a = A[y0:y1, x0:x1]; mn = a.min(-1); sat = a.max(-1) - mn
    fg = (mn < 200) | (sat > 40)                       # drawn pixels; the pale grey ground shadow and white paper stay out
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=3)); objs = ndimage.find_objects(lab)
    boxes = sorted([(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in objs if (s[0].stop - s[0].start) > 80], key=lambda b: b[0])
    assert len(boxes) == n, (x0, y0, len(boxes), boxes)
    out = []
    for (bx0, by0, bx1, by1) in boxes:
        sub = a[by0:by1, bx0:bx1]; m = fg[by0:by1, bx0:bx1] & lab[by0:by1, bx0:bx1].astype(bool)
        rgba = np.zeros(sub.shape[:2] + (4,), np.uint8); rgba[..., :3] = sub; rgba[..., 3] = np.where(m, 255, 0)
        out.append(Image.fromarray(rgba, 'RGBA'))
    return out
def cell(img, scale, flip=False, M=1):
    CW_, CH_, FEET_ = round(CW * M), round(CH * M), round(FEET * M)
    if flip: img = img.transpose(Image.FLIP_LEFT_RIGHT)
    w, h = img.size; nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    a = np.array(img).astype(float); a[..., :3] *= a[..., 3:4] / 255           # premultiply so edges don't pick up white
    sm = np.array(Image.fromarray(a.astype(np.uint8), 'RGBA').resize((nw, nh), Image.LANCZOS)).astype(float)
    al = sm[..., 3:4]; rgb = np.where(al > 0, sm[..., :3] * 255 / np.maximum(al, 1), 0)
    out = np.zeros((nh, nw, 4), np.uint8); out[..., :3] = np.clip(rgb, 0, 255); out[..., 3] = np.where((sm[..., 3] > 110) & ~((out[..., :3].min(-1) > 205) & (out[..., :3].max(-1) - out[..., :3].min(-1) < 30)), 255, 0)   # no paper-white fringe
    ys = np.where(out[..., 3].any(1))[0]; bottom = ys.max()
    top = out[: max(1, nh * 2 // 5)]; xs = np.where(top[..., 3].any(0))[0]; cx = (xs.min() + xs.max()) / 2 if len(xs) else nw / 2   # centre on head and shoulders
    c = np.zeros((CH_, CW_, 4), np.uint8); ox = int(round(CW_ / 2 - cx)); oy = FEET_ - bottom
    for y in range(nh):
        Y = y + oy
        if not 0 <= Y < CH_: continue
        for x in range(nw):
            X = x + ox
            if 0 <= X < CW_ and out[y, x, 3]: c[Y, X] = out[y, x]
    return c
PEOPLE = [('Gen 7 · Tank top & cargos', 0, 768, 53), ('Gen 7 · All black', 768, 1536, 53)]
ALL = []
for name, x0, x1, HT in PEOPLE:
    turn = figures(x0, x1, 5, 245, 7); walk = figures(x0, x1, 262, 475, 6)
    sc = HT / turn[0].size[1]                                              # her front view sets the size of every frame
    front, q_right, prof_right, back, prof_left, q_left, front2 = turn   # 2nd and 3rd look to the right
    W8 = [walk[i] for i in (0, 1, 1, 2, 3, 4, 4, 5)]                       # six drawn steps spread over the game's eight
    o = np.zeros((5, 9, CH, CW, 4), np.uint8)
    o[0, :] = cell(front, sc)
    o[1, 0] = cell(q_right, sc); o[2, 0] = cell(prof_right, sc); o[3, 0] = cell(prof_right, sc); o[4, :] = cell(back, sc)
    for g in range(8): w = cell(W8[g], sc); o[1, g + 1] = w; o[2, g + 1] = w; o[3, g + 1] = w
    ALL.append(o); print(name, 'scale', round(sc, 3))
ALL = np.array(ALL); np.save('/tmp/nc/g7.npy', ALL)
prev = Image.new('RGBA', (9 * CW, 10 * CH), (54, 52, 58, 255))
for k in range(2):
    for v in range(5):
        for g in range(9): prev.alpha_composite(Image.fromarray(ALL[k, v, g]), (g * CW, (k * 5 + v) * CH))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save('/tmp/nc/g7prev.png')

# the same frames at her full drawn size (no shrinking at all) for the apartments: one picture per person, 9 across (stand + 8), 5 down
import io as _io
for kk, (name, x0, x1, HT) in enumerate(PEOPLE):
    turn = figures(x0, x1, 5, 245, 7); walk = figures(x0, x1, 262, 475, 6); sc = 1.0; M = turn[0].size[1] / HT   # 1:1 with your drawing; the cell grows to fit her
    front, q_right, prof_right, back, prof_left, q_left, front2 = turn; W8 = [walk[i] for i in (0, 1, 1, 2, 3, 4, 4, 5)]
    cw, ch = round(CW * M), round(CH * M); sheet = Image.new('RGBA', (9 * cw, 5 * ch), (0, 0, 0, 0)); put = lambda arr, v, g: sheet.paste(Image.fromarray(arr), (g * cw, v * ch))
    f0, b0 = cell(front, sc, M=M), cell(back, sc, M=M)
    for g in range(9): put(f0, 0, g); put(b0, 4, g)
    put(cell(q_right, sc, M=M), 1, 0); pr = cell(prof_right, sc, M=M); put(pr, 2, 0); put(pr, 3, 0)
    for g in range(8): w = cell(W8[g], sc, M=M); put(w, 1, g + 1); put(w, 2, g + 1); put(w, 3, g + 1)
    b = _io.BytesIO(); sheet.save(b, 'WEBP', lossless=True, method=6); open('dist/rooms/g7hi_%d.webp' % kk, 'wb').write(b.getvalue()); print('hi', kk, len(b.getvalue()))
