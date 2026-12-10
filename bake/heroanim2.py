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
    for it in items: rows[min(nrows - 1, int(it[2] / (H / nrows)))].append(it)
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
SHEETS = [  # name, file, rows on sheet, columns, which columns, ground-relative?
    ('run', '80f15f76-image.png', 8, 8, list(range(8)), False),
    ('flinch', '1d5d44ca-image.png', 5, 8, list(range(8)), True),
    ('kick', 'e1ea41f1-image.png', 8, 8, list(range(8)), True),
    ('jump', 'a2af2e1c-image.png', 5, 9, list(range(1, 9)), True),
    ('punch', 'c1a42392-image.png', 5, 8, list(range(8)), True)]
G = {nm: grid(U + f, nr, nc) for nm, f, nr, nc, _, _ in SHEETS}
def standH(nm): t, _ = tight(G[nm][0][0][0]); return t.shape[0]
res = []
for nm, f, nr, nc, cols, rel in SHEETS:
    sc = HT / standH(nm) if nm != 'run' else (HT - 1) / np.median([tight(G[nm][v][c][0])[0].shape[0] for v in range(5) for c in cols]); cells = np.zeros((5, 8, CH, CW, 4), np.uint8); clipped = 0
    for v in range(5):
        st, sy = tight(G[nm][v][0][0]); ground = G[nm][v][0][1] + sy + st.shape[0]   # the standing figure's feet on the sheet
        for k, c in enumerate(cols):
            t, top = G[nm][v][c]; tt, ty = tight(t); bot = top + ty + tt.shape[0]
            lift = max(0, (ground - bot) * sc) if rel else 0
            cells[v, k], cl = place(small(tt, sc), lift); clipped += cl
    print(nm, 'scale', round(sc, 3), 'clipped', clipped); res.append(cells)
np.save('/tmp/nc/heroanim2.npy', np.stack(res))
prev = Image.new('RGBA', (8 * CW, 25 * CH), (54, 52, 58, 255))
for k in range(5):
    for v in range(5):
        for f in range(8): prev.alpha_composite(Image.fromarray(np.ascontiguousarray(res[k][v, f])), (f * CW, (k * 5 + v) * CH))
prev.resize((prev.width * 2, prev.height * 2), Image.NEAREST).save('/tmp/nc/heroanim2.png')
