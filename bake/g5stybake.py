# the 5 characters in the 3 styles for the warehouse lighting test: 5 angles x (standing + 8 walking) = 45 frames each, 60 x 88 cells
import numpy as np, g5styles as Y
out = np.zeros((15, 45, 88, 60, 4), np.uint8)
for ci, nm in enumerate(Y.WHO):
  for v in range(5):
    for g in range(9):
      D = Y.data(nm, v * 45, walkk=None if g == 0 else g - 1)
      for si, (_, fn) in enumerate(Y.STYLES): out[si * 5 + ci, v * 9 + g] = Y.img(fn(D), D['cov'])[:, 14:74]
  print(nm, flush=True)
np.save('/tmp/g5/sty.npy', out)
