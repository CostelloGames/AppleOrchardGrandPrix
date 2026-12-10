# Number 6, the Drifter: idle, push-ups, smoking, lighting a cigarette, sleeping on his side, sitting cross-legged.
# 5 directions x 8 frames each, 60x88 cells, cut as drawn, scaled so his standing figure is 55 px (his walk height).
# More of his animations, cut off the sheets as drawn: run, flinch, kick, jump, punch. 5 directions x 8 frames each, 60x88 cells.
# Each sheet is scaled once so his standing figure is 56 px (his walk height). Run has no standing frame: it uses the kick sheet's
# scale (same layout, same size figures). Feet: run frames sit on row 83 each; the others keep their height above the row's ground
# (so the jump really leaves the floor), centred on the feet, nudged only if a frame would run off the cell.
import numpy as np, sys
from PIL import Image
from scipy import ndimage
CW, CH, FEET, HT = 60, 88, 83, 56
U = '/mnt/user-data/uploads/'
def matte(path):
    A = np.array(Image.open(path).convert('RGB')).astype(int); mn = A.min(-1); sat = A.max(-1) - mn
    loose = (mn > 215) & (sat < 22); lab0, _ = ndimage.label(loose); edge = np.unique(np.concatenate([lab0[0], lab0[-1], lab0[:, 0], lab0[:, -1]])); edge = edge[edge > 0]
    bg = (np.isin(lab0, edge) & loose) | ((mn > 190) & (sat < 12))
    for _ in range(3): bg = bg | (ndimage.binary_dilation(bg) & (mn > 185) & (sat < 40))
    fg = ~bg; L = A @ np.array([.3, .59, .11]); hot = fg & (L > 222); A = A.copy(); A[hot] = np.clip(A[hot] * (205 / L[hot])[:, None], 0, 255).astype(int)
    return A, fg
def grid(path, nrows, ncols):
    A, fg = matte(path); H = A.shape[0]
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=5)); objs = ndimage.find_objects(lab)
    items = []
    for i, s in enumerate(objs):
        m = (lab[s] == i + 1) & fg[s]
        if m.sum() < 300: continue
        items.append((s, i + 1, (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2))
    rows = [[] for _ in range(nrows)]
    for it in items: bot = it[0][0].stop; rows[0 if bot < 350 else 1 if bot < 530 else 2 if bot < 715 else 3 if bot < 900 else 4].append(it)
    out = []
    for r, row in enumerate(rows):
        row.sort(key=lambda q: q[3]); assert len(row) == ncols, (path, r, len(row), [round(q[3]) for q in row])
        figs = []
        for s, li, cy, cx in row:
            m = (lab[s] == li) & fg[s]; t = np.zeros(m.shape + (4,), np.uint8); t[..., :3] = A[s]; t[..., 3] = np.where(m, 255, 0)
            figs.append((t, s[0].start))   # the figure and where its box starts on the sheet (for its height above the ground)
        out.append(figs)
    return out
def tight(t):
    ys = np.where(t[..., 3].any(1))[0]; xs = np.where(t[..., 3].any(0))[0]; return t[ys.min():ys.max() + 1, xs.min():xs.max() + 1], ys.min()
def small(t, sc):
    im = Image.fromarray(t, 'RGBA'); w, h = im.size; a = np.array(im).astype(float); a[..., :3] *= a[..., 3:4] / 255
    sm = np.array(Image.fromarray(a.astype(np.uint8), 'RGBA').resize((max(1, round(w * sc)), max(1, round(h * sc))), Image.LANCZOS)).astype(float)
    al = sm[..., 3:4]; o = np.zeros(sm.shape, np.uint8); o[..., :3] = np.clip(np.where(al > 0, sm[..., :3] * 255 / np.maximum(al, 1), 0), 0, 255); o[..., 3] = np.where(sm[..., 3] > 120, 255, 0)
    edge = (o[..., 3] > 0) & ndimage.binary_dilation(o[..., 3] == 0); mnn = o[..., :3].min(-1); o[..., 3][edge & (mnn > 185) & (o[..., :3].max(-1) - mnn < 30)] = 0
    return o
def place(o, lift):   # lift: pixels his feet are above the ground
    ys = np.where(o[..., 3].any(1))[0]; xs0 = np.where(o[..., 3].any(0))[0]; bottom = ys.max(); low = o[max(0, bottom - 5):bottom + 1]; xs = np.where(low[..., 3].any(0))[0]; cx = (xs.min() + xs.max()) / 2
    x0 = int(round(CW / 2 - cx)); w = xs0.max() - xs0.min() + 1
    if w <= CW: x0 = max(-xs0.min(), min(CW - 1 - xs0.max(), x0))
    y0 = FEET - bottom - int(round(lift)); y0 = max(-ys.min(), y0)
    c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); c.alpha_composite(Image.fromarray(o, 'RGBA'), (x0, y0)) if x0 >= 0 and y0 >= 0 else c.paste(Image.fromarray(o, 'RGBA'), (x0, y0), Image.fromarray(o, 'RGBA'))
    return np.array(c), (w > CW) or (ys.max() - ys.min() + 1 > CH)

SHEETS = [('idle','ef044816-image.png'),('pushups','f7079979-image.png'),('smoke','9664a940-image.png'),('light','0b46e795-image.png'),('sleep','da953a50-image.png'),('sit','ace47368-image.png')]
HT = 55
import os
def prep(f):
    im = Image.open(U + f).convert('RGB'); a = np.array(im); a[:, 330:360] = 255; a[:118] = 255; a[:, :190] = 255; a[1040:] = 255
    p = '/tmp/nc/dr_' + f; Image.fromarray(a).save(p); return p
G = {}
for nm, f in SHEETS:
    p = prep(f); G[nm] = grid(p, 5, 9)
res = []
for nm, f in SHEETS:
    st0, _ = tight(G[nm][0][0][0]); sc = HT / st0.shape[0]; cells = np.zeros((5, 8, CH, CW, 4), np.uint8); clipped = 0
    for v in range(5):
        st, sy = tight(G[nm][v][0][0]); ground = G[nm][v][0][1] + sy + st.shape[0]
        for k in range(8):
            t, top = G[nm][v][k + 1]; tt, ty = tight(t); bot = top + ty + tt.shape[0]
            lift = max(0, (ground - bot) * sc)
            cells[v, k], cl = place(small(tt, sc), lift); clipped += cl
    print(nm, 'scale', round(sc, 3), 'stand', st0.shape, 'clipped', clipped); res.append(cells)
np.save('/tmp/nc/drifteranim.npy', np.stack(res))
prev = Image.new('RGBA', (8 * CW, 30 * CH), (54, 52, 58, 255))
for k in range(6):
    for v in range(5):
        for f in range(8): prev.alpha_composite(Image.fromarray(np.ascontiguousarray(res[k][v, f])), (f * CW, (k * 5 + v) * CH))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save('/tmp/nc/drifteranim.png')
