# fit the Mercedes' length, width and height (and each sheet's drawing scale) to the outlines of all 169 drawings, treating it as a box
import numpy as np
from scipy.optimize import least_squares
O = np.load('/tmp/hd2/car95.npy'); Hh = np.load('/tmp/hd2/carhi.npy')
V = []   # (row id, yaw deg, pitch deg, bbox w px, bbox h px)
for r, p in enumerate([17, 8.5, 0, -8.5, -17]):
  for c in range(19): V.append((r, c * 10, p, O[r, c]))
for r, p in enumerate([30, 23.5]):
  for c in range(37): V.append((5 + r, c * 5, p, Hh[r, c]))
rows = []
for rid, y, p, im in V:
  a = im[..., 3] > 0; xs = np.where(a.any(0))[0]; ys = np.where(a.any(1))[0]; rows.append((rid, y, p, xs.ptp() + 1 if hasattr(xs,'ptp') else np.ptp(xs) + 1, np.ptp(ys) + 1))
R = np.array(rows, float)
def res(q):
  L, W, H = q[:3]; s = q[3:]; th, ph = np.radians(R[:, 1]), np.radians(R[:, 2]); k = s[R[:, 0].astype(int)]
  bw = L * np.abs(np.sin(th)) + W * np.abs(np.cos(th)); bh = H * np.cos(ph) + (L * np.abs(np.cos(th)) + W * np.abs(np.sin(th))) * np.abs(np.sin(ph))
  return np.concatenate([k * bw - R[:, 3], k * bh - R[:, 4]])
q0 = np.r_[5.1, 1.9, 1.5, np.full(7, 25.)]; f = least_squares(res, q0, bounds=(np.r_[3, 1, .8, np.full(7, 5)], np.r_[7, 3, 2.5, np.full(7, 80)]))
L, W, H = f.x[:3]; sc = 5.1 / L
print('L W H raw', f.x[:3].round(3), ' scaled to 5.1 m long:', (f.x[:3] * sc).round(3), ' px per m by sheet', (f.x[3:] / sc).round(2), ' rms px', np.sqrt((f.fun ** 2).mean()).round(2))
np.save('/tmp/merc/fit.npy', np.r_[f.x[:3] * sc, f.x[3:] / sc])
