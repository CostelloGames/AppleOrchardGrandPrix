# His idle/gesture (8 frames, 8 directions) and sitting-down (8 frames, 5 directions) sheets -> 60x88 cells like his walk.
# Figures are cut off the white, all scaled by one factor per sheet (his Stand column -> 56 px, his walking height),
# feet on row 83, centred on the feet. Rows kept: front, front-diagonal (down-right), side (right), back-diagonal (up-right), back
# (the game mirrors these for the left-facing directions).
import numpy as np
from PIL import Image
from scipy import ndimage
CW, CH, FEET, HT = 60, 88, 83, 56
def grid(path, nrows):
    A = np.array(Image.open(path).convert('RGB')).astype(int); mn = A.min(-1); sat = A.max(-1) - mn
    # background: the white paper reached from outside (loose), plus pure white enclosed (between the legs); pale skin stays
    loose = (mn > 225) & (sat < 22); lab0, _ = ndimage.label(loose); outside = np.isin(lab0, np.unique(np.concatenate([lab0[0], lab0[-1], lab0[:, 0], lab0[:, -1]]))) & loose
    bg = outside | ((mn > 190) & (sat < 12))
    for _ in range(3): bg = bg | (ndimage.binary_dilation(bg) & (mn > 185) & (sat < 40))   # the white fringe around him
    fg = ~bg
    # the near-white glare on his forehead / face reads as a hole at game size: bring it down to his skin's highlight
    L = A @ np.array([.3, .59, .11]); hot = fg & (L > 222); A = A.copy(); A[hot] = np.clip(A[hot] * (205 / L[hot])[:, None], 0, 255).astype(int)
    fg[:, :205] = False; fg[:120] = False
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=4)); objs = ndimage.find_objects(lab)
    items = [(s, i + 1) for i, s in enumerate(objs) if (s[0].stop - s[0].start) > 30 and (s[1].stop - s[1].start) > 15 and (s[0].stop - s[0].start) < 150]
    items.sort(key=lambda q: (q[0][0].start + q[0][0].stop) / 2); rows = []
    for s, li in items:
        cy = (s[0].start + s[0].stop) / 2
        if rows and abs(rows[-1][0] - cy) < 45: rows[-1][1].append((s, li)); rows[-1][0] = (rows[-1][0] + cy) / 2
        else: rows.append([cy, [(s, li)]])
    out = []
    for cy, r in rows[:nrows]:
        r.sort(key=lambda q: q[0][1].start); assert len(r) == 9, (path, cy, len(r))
        figs = []
        for s, li in r:
            m = (lab[s] == li) & fg[s]; t = np.zeros(m.shape + (4,), np.uint8); t[..., :3] = A[s]; t[..., 3] = np.where(m, 255, 0); figs.append(t)
        out.append(figs)
    return out
def small(t, sc):
    im = Image.fromarray(t, 'RGBA'); w, h = im.size; a = np.array(im).astype(float); a[..., :3] *= a[..., 3:4] / 255
    sm = np.array(Image.fromarray(a.astype(np.uint8), 'RGBA').resize((max(1, round(w * sc)), max(1, round(h * sc))), Image.LANCZOS)).astype(float)
    al = sm[..., 3:4]; o = np.zeros(sm.shape, np.uint8); o[..., :3] = np.clip(np.where(al > 0, sm[..., :3] * 255 / np.maximum(al, 1), 0), 0, 255)
    o[..., 3] = np.where(sm[..., 3] > 120, 255, 0)
    edge = (o[..., 3] > 0) & ndimage.binary_dilation(o[..., 3] == 0); mnn = o[..., :3].min(-1); o[..., 3][edge & (mnn > 185) & (o[..., :3].max(-1) - mnn < 30)] = 0
    ys = np.where(o[..., 3].any(1))[0]; bottom = ys.max(); low = o[max(0, bottom - 6):bottom + 1]; xs = np.where(low[..., 3].any(0))[0]; cx = (xs.min() + xs.max()) / 2
    c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); c.alpha_composite(Image.fromarray(o, 'RGBA'), (int(round(CW / 2 - cx)), FEET - bottom)); return np.array(c)
idle = grid('/mnt/user-data/uploads/3db4360e-image.png', 8); sit = grid('/mnt/user-data/uploads/c12e40c5-image.png', 5)
res = {}
for name, G in [('idle', idle), ('sit', sit)]:
    st = G[0][0][..., 3] > 0; ys = np.where(st.any(1))[0]; sc = HT / (ys.max() - ys.min() + 1); cells = np.zeros((5, 8, CH, CW, 4), np.uint8)
    for v in range(5):
        for f in range(8): cells[v, f] = small(G[v][f + 1], sc)
    res[name] = cells; print(name, 'scale', round(sc, 3))
np.save('/tmp/nc/heroanim.npy', np.stack([res['idle'], res['sit']]))
prev = Image.new('RGBA', (8 * CW, 10 * CH), (54, 52, 58, 255))
for k in range(2):
    for v in range(5):
        for f in range(8): prev.alpha_composite(Image.fromarray(np.ascontiguousarray([res['idle'], res['sit']][k][v, f])), (f * CW, (k * 5 + v) * CH))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save('/tmp/nc/heroanim.png')
