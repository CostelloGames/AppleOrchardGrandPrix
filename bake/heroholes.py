# pinholes left by the matting (a pixel or few of pale skin taken for paper) are filled from the pixels around them;
# real gaps (between an arm and the body) are bigger and stay open. A pinhole on his face was catching the rim light as a white dot.
import numpy as np
from scipy import ndimage
for f in ['/tmp/nc/heroanim.npy', '/tmp/nc/heroanim2.npy']:
    C = np.load(f); n = 0
    for idx in np.ndindex(C.shape[:3]):
        c = C[idx]; a = c[..., 3] > 0; h = ndimage.binary_fill_holes(a) & ~a; lab, k = ndimage.label(h)
        for i in range(1, k + 1):
            m = lab == i
            if m.sum() > 4: continue
            ring = ndimage.binary_dilation(m) & a; c[m, :3] = np.median(c[ring, :3], 0).astype(np.uint8); c[m, 3] = 255; n += m.sum()
    np.save(f, C); print(f, 'filled', n)
