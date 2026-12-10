# the Mercedes from ChatGPT's blueprints: side outline = roofline and sills, top outline = width along the car, front/rear outlines = cross-section.
# Writes src/merc.js: the body as a grid of points (the game joins them into polygons), wheel spots, and the blueprints as one picture to paint from.
import numpy as np, io, base64, json, os
from PIL import Image
from scipy import ndimage as nd
B = np.load('/tmp/merc/bp.npy', allow_pickle=True).item()
L = float(os.environ.get('LEN', '5.1'))
(sideC, sideM), (topC, topM), (frC, frM), (reC, reM) = B['side'], B['top'], B['front'], B['rear']
s = L / sideM.shape[1]; H = sideM.shape[0] * s                          # side-view metres per pixel, overall height (with the roof fin)
st = L / topM.shape[1]; sf = H / frM.shape[0]; sr = H / reM.shape[0]     # each other view scaled to the side view's length / height
cols = lambda M, f: np.array([f(np.where(M[:, x])[0]) if M[:, x].any() else np.nan for x in range(M.shape[1])], float)
# roofline and underside along the car (side view; nose at the right = +x)
top = cols(sideM, np.min); bot = cols(sideM, np.max); NX = sideM.shape[1]
top = nd.median_filter(top, 15, mode='nearest')                          # drop the shark-fin aerial
ht = (sideM.shape[0] - top) * s
# wheels: runs of columns whose outline reaches the ground
gnd = sideM.shape[0] - 1; low = bot >= gnd - 3; lab, n = nd.label(low); wc = [np.where(lab == i)[0].mean() for i in range(1, n + 1) if (lab == i).sum() > 8]
tyre = []
for c in wc:   # tyre radius: how far around the centre the outline stays below the sill
  rows = sideM[:, int(c)]; ys = np.where(rows)[0]; tyre.append(c)
R = .5 * float(os.environ.get('TYRE', '123')) * s                       # tyre diameter in blueprint pixels
sill = np.nanmedian(bot[int(wc[0] + 80):int(wc[1] - 80)]); hb = np.full(NX, (gnd - sill) * s)
endb = (gnd - nd.median_filter(np.nan_to_num(bot, nan=gnd), 9)) * s; hb = np.maximum(hb, np.where((np.arange(NX) < wc[0] - R / s) | (np.arange(NX) > wc[1] + R / s), endb, 0))
xm = (np.arange(NX) + .5) * s - L / 2
for c in wc:
  w = (c + .5) * s - L / 2; d = np.abs(xm - w); ra = R + .045; m = d < ra; hb[m] = np.maximum(hb[m], R + np.sqrt(ra ** 2 - d[m] ** 2))
hb = nd.gaussian_filter1d(hb, 2); ht = nd.gaussian_filter1d(ht, 2)
# width along the car from the top view (mirrors taken out)
tw = cols(topM, lambda y: y.max() - y.min() + 1) / 2 * st
tw = nd.grey_opening(np.nan_to_num(tw), 60); tw = nd.gaussian_filter1d(tw, 2)
plan = np.interp(np.linspace(0, len(tw) - 1, NX), np.arange(len(tw)), tw)
# cross-section: half-width against height, front and rear views (mirrors taken out)
def template(M, sc):
  hw = np.array([(np.ptp(np.where(M[y])[0]) + 1) / 2 if M[y].any() else 0 for y in range(M.shape[0])], float) * sc
  hw = nd.grey_opening(hw, 45); hw = nd.gaussian_filter1d(hw, 2); hh = (M.shape[0] - np.arange(M.shape[0]) - .5) * sc
  return hh[::-1], hw[::-1]
fh, fw = template(frM, sf); rh, rw = template(reM, sr)
print('L', L, 'H', round(H, 2), 'wheels at', [round((c + .5) * s - L / 2, 2) for c in wc], 'R', round(R, 3), 'max half-width plan', plan.max().round(2), 'front', fw.max().round(2), 'rear', rw.max().round(2))
NS, NA = int(os.environ.get('NS', '420')), int(os.environ.get('NA', '128'))
xi = np.linspace(0, NX - 1, NS); X = np.interp(xi, np.arange(NX), xm); HT = np.interp(xi, np.arange(NX), ht); HB = np.interp(xi, np.arange(NX), hb); PL = np.interp(xi, np.arange(NX), plan)
PL = np.maximum(PL, .02); P = np.zeros((NS, NA, 3))
for k in range(NS):
  t = np.clip((X[k] / (L / 2) + 1) / 2, 0, 1); t = t * t * (3 - 2 * t)
  h0, h1 = HB[k], max(HT[k], HB[k] + .02); hs = np.linspace(h0, h1, 90)
  tf = np.interp(hs, fh, fw) / fw.max(); tr = np.interp(hs, rh, rw) / rw.max()
  w = PL[k] * ((1 - t) * tr + t * tf)
  rt = min(.16, (h1 - h0) * .35); rb = min(.05, (h1 - h0) * .2)
  w = w * np.sqrt(np.clip(1 - np.clip((hs - (h1 - rt)) / rt, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(1 - np.clip(((h0 + rb) - hs) / rb, 0, 1) ** 2, 0, 1))
  ring = np.concatenate([np.c_[w, hs], np.c_[-w[::-1], hs[::-1]]])
  seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[ring, ring[:1]], axis=0).T))]; tt = np.linspace(0, seg[-1], NA, endpoint=False)
  P[k, :, 0] = X[k]; P[k, :, 2] = np.interp(tt, seg, np.r_[ring[:, 0], ring[0, 0]]); P[k, :, 1] = np.interp(tt, seg, np.r_[ring[:, 1], ring[0, 1]])
q = np.round(P * 4000).astype(np.int16)                                   # quarter-millimetre steps
print('grid', NS, 'x', NA, '=', NS * NA, 'points,', 2 * (NS - 1) * NA, 'polygons')
# the blueprints packed into one picture: side, top, front, rear
def bleed(C, M):   # push the paint a few pixels past the outline so the white paper never shows at the edges
  C = C.copy(); idx = nd.distance_transform_edt(~M, return_distances=False, return_indices=True); C = C[idx[0], idx[1]]; return C
AT = np.full((1024, 1024, 3), 30, np.uint8); rects = {}
for name, (C, M), (x0, y0) in (('side', B['side'], (0, 0)), ('top', B['top'], (0, 280)), ('front', B['front'], (0, 645)), ('rear', B['rear'], (370, 645))):
  h, w = M.shape; AT[y0:y0 + h, x0:x0 + w] = bleed(C, M); rects[name] = [x0 / 1024, y0 / 1024, (x0 + w) / 1024, (y0 + h) / 1024]
b = io.BytesIO(); Image.fromarray(AT).save(b, 'JPEG', quality=90); Image.fromarray(AT).save('/tmp/merc/atlas.png')
meta = dict(NS=NS, NA=NA, L=L, H=H, R=R, wheels=[(c + .5) * s - L / 2 for c in wc], wz=float(plan.max() - .16), wt=.25,
            topW=topM.shape[0] / 2 * st, frW=frM.shape[1] / 2 * sf, reW=reM.shape[1] / 2 * sr, rects=rects)
js = ('/* the Mercedes, built from ChatGPT\'s blueprints (bake/merc3.py): a grid of ' + str(NS) + ' cross-sections x ' + str(NA) + ' points round each, in quarter-millimetres, and the four blueprint views it is painted from */\n'
      'const MERC = ' + json.dumps(meta) + ';\nMERC.pts = "' + base64.b64encode(q.tobytes()).decode() + '";\nMERC.img = "data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode() + '";\n')
open('/home/claude/orchard/src/merc.js', 'w').write(js); print('merc.js', len(js) // 1024, 'KB'); np.save('/tmp/merc/P.npy', P)
