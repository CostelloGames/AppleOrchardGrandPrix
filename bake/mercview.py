# render the painted model at drawing angles next to the drawings (point-splat preview)
import numpy as np, sys
from PIL import Image
v = np.load('/tmp/merc/v.npy'); fc = np.load('/tmp/merc/f.npy'); col = np.load('/tmp/merc/col.npy').astype(float); 
O = np.load('/tmp/hd2/car95.npy'); Hh = np.load('/tmp/hd2/carhi.npy')
def basis(yaw, pit):
  t, f = np.radians(yaw), np.radians(pit); c = np.array([np.cos(f) * np.cos(t), np.sin(f), np.cos(f) * np.sin(t)])
  r = np.cross(-c, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, -c); return c, r, u
# dense points: vertices, triangle centres and edge midpoints
T = v[fc]; C = col[fc]; pts = np.concatenate([v, T.mean(1), (T[:, 0] + T[:, 1]) / 2, (T[:, 1] + T[:, 2]) / 2, (T[:, 0] + T[:, 2]) / 2]); pc = np.concatenate([col, C.mean(1), (C[:, 0] + C[:, 1]) / 2, (C[:, 1] + C[:, 2]) / 2, (C[:, 0] + C[:, 2]) / 2])
def render(yaw, pit, K=25.4, W=150, H=84, shade=False):
  c, r, u = basis(yaw, pit); S = 3; sx, sy, d = pts @ r * K * S + W * S / 2, -(pts @ u) * K * S + H * S / 2 + .3 * K * S, pts @ c
  zb = np.full((H * S, W * S), -1e9); img = np.zeros((H * S, W * S, 3)); X, Y = np.round(sx).astype(int), np.round(sy).astype(int); ok = (X >= 0) & (X < W * S) & (Y >= 0) & (Y < H * S)
  o = np.argsort(d[ok]); X, Y, cc = X[ok][o], Y[ok][o], pc[ok][o]; img[Y, X] = cc; zb[Y, X] = 1
  a = zb > 0; im = Image.fromarray(np.dstack([img, a * 255]).astype(np.uint8)).resize((W, H), Image.BOX); return im
def cell(im): return Image.fromarray(im)
pairs = [(0, 0, O[2, 0]), (40, 0, O[2, 4]), (90, 0, O[2, 9]), (140, 0, O[2, 14]), (180, 0, O[2, 18]), (30, 17, O[0, 3]), (120, 8.5, O[1, 12]), (60, 30, Hh[0, 12]), (150, 23.5, Hh[1, 30]), (20, -17, O[4, 2])]
g = Image.new('RGBA', (len(pairs) * 150, 2 * 84), (236, 236, 232, 255))
for j, (y, p, im) in enumerate(pairs):
  g.alpha_composite(Image.fromarray(im), (j * 150, 0)); g.alpha_composite(render(y, p), (j * 150, 84))
g = g.resize((g.width * 2, g.height * 2), Image.NEAREST); g.save('/tmp/merc/compare.png')
