# smooth the carved block into a polygon surface, paint it from the drawings, and render it beside the drawings to compare
import numpy as np, pickle
from scipy import ndimage as nd
from skimage import measure
from PIL import Image
occ = np.load('/tmp/merc/occ.npy'); x0, y0, z0, VX, nx, ny, nz = np.load('/tmp/merc/grid.npy'); off = pickle.load(open('/tmp/merc/off.pkl', 'rb'))
occ = occ | occ[:, :, ::-1]                                               # exactly symmetric left/right
f = nd.gaussian_filter(np.pad(occ.astype(float), 3), 1.2)                 # round off the voxel steps
v, fc, nrm, _ = measure.marching_cubes(f, .5, step_size=1)
v = (v - 3) * VX + np.array([x0, y0, z0]); nrm = -nrm if False else nrm
print('verts', len(v), 'tris', len(fc))
np.save('/tmp/merc/v.npy', v); np.save('/tmp/merc/f.npy', fc); np.save('/tmp/merc/n.npy', nrm)
