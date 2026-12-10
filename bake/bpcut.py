# cut ChatGPT's 4 blueprint views (side, front, rear, top) out of the sheet
import numpy as np
from PIL import Image
from scipy import ndimage as nd
im = np.array(Image.open('/mnt/user-data/uploads/15f0469b-image.png').convert('RGB')).astype(int)
m = (255 * 3 - im.sum(-1)) > 40
lab, n = nd.label(nd.binary_dilation(m, iterations=25)); sz = nd.sum(m, lab, range(1, n + 1))
boxes = [nd.find_objects(lab)[i] for i in np.argsort(-sz)[:4]]
out = {}
for sl in boxes:
  y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop; k = m[y0:y1, x0:x1]
  k = nd.binary_fill_holes(nd.binary_closing(k, iterations=2)); lb, nn = nd.label(k); s2 = nd.sum(k, lb, range(1, nn + 1)); k = np.isin(lb, 1 + np.where(s2 > s2.max() * .002)[0])
  ys, xs = np.where(k); y0, y1, x0, x1 = y0 + ys.min(), y0 + ys.max() + 1, x0 + xs.min(), x0 + xs.max() + 1
  k = k[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
  name = ('side' if cx < 600 else 'front') if cy < 600 else ('rear' if cx < 400 else 'top')
  out[name] = (im[y0:y1, x0:x1].astype(np.uint8), k); print(name, 'x', x0, x1, 'y', y0, y1, 'size', x1 - x0, y1 - y0)
np.save('/tmp/merc/bp.npy', out, allow_pickle=True)
