"""Make a lighter copy of the truck model for the racing game.

Reads the truck body and wheel from src/truckdata.js (left untouched) and writes src/truckdata_lo.js in the same format.
Flat and gently curved panels in the original are made of thousands of tiny tiles; this merges those tiles and keeps
every colour edge and every hard edge exactly where it was (the borders of each coloured patch are not moved).
Usage: python3 bake/trucklo.py [colour_tolerance 0-255, default 6] [average_error_limit_mm, default 0.1]
"""
import re, sys, base64, gzip, struct, os
import numpy as np, pymeshlab
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '..', 'src')
def load(name, s):
    d = gzip.decompress(base64.b64decode(re.search(name + r':"([^"]+)"', s).group(1)))
    nv, ni = struct.unpack_from('<II', d, 0); o = 8
    pos = np.frombuffer(d, '<i2', nv * 3, o).reshape(-1, 3).astype(np.float64); o += nv * 6
    col = np.frombuffer(d, 'u1', nv * 4, o).reshape(-1, 4); o += nv * 4
    idx = np.frombuffer(d, '<u2', ni, o).reshape(-1, 3).astype(np.int32)
    return pos, col, idx
def pack(pos, col, idx):
    assert len(pos) < 65536
    b = struct.pack('<II', len(pos), idx.size) + np.round(pos).astype('<i2').tobytes() + col.astype('u1').tobytes() + idx.astype('<u2').tobytes()
    return base64.b64encode(gzip.compress(b, 9)).decode()
def once(pos, col, idx, same, perc):
    ms = pymeshlab.MeshSet()   # the 4th colour byte is the material; it rides along untouched
    ms.add_mesh(pymeshlab.Mesh(vertex_matrix=pos, face_matrix=idx, v_color_matrix=col.astype(np.float64) / 255.0, f_scalar_array=same.astype(np.float64)))
    ms.compute_selection_by_condition_per_face(condselect='(fq > 0.5)')
    ms.meshing_decimation_quadric_edge_collapse(targetperc=float(perc), qualitythr=0.3, preserveboundary=True, boundaryweight=1000.0,
        preservenormal=True, preservetopology=True, optimalplacement=False, planarquadric=True, planarweight=0.002, autoclean=True, selected=True)
    ms.set_selection_none(); lo = ms.current_mesh(); p2 = lo.vertex_matrix().copy(); f2 = lo.face_matrix().copy(); c2 = np.round(lo.vertex_color_matrix() * 255).astype(np.uint8)
    # how far the old surface is from the new one (model units are 0.5 mm)
    ms.add_mesh(pymeshlab.Mesh(vertex_matrix=pos, face_matrix=idx)); h = ms.get_hausdorff_distance(sampledmesh=1, targetmesh=0, samplenum=200000)
    return p2, c2, f2, h['max'] / 2.0, h['mean'] / 2.0
def simplify(pos, col, idx, tol, limit):
    """Only merge tiles whose three corners are the same colour (within tol out of 255) and the same material.
    Anywhere the paint changes (edges, rust, shading) keeps every one of its original triangles, so nothing smears.
    Merging stops at the lightest result whose surface stays, on average, within `limit` mm of the original."""
    c = col.astype(np.int32)[idx]                                    # faces x 3 corners x 4 bytes
    same = ((c[:, :, :3].max(axis=1) - c[:, :, :3].min(axis=1)).max(axis=1) <= tol) & (c[:, :, 3].max(axis=1) == c[:, :, 3].min(axis=1))
    lo, hi, best = 0.0, 1.0, None
    for _ in range(7):
        mid = (lo + hi) / 2; r = once(pos, col, idx, same, mid)
        if r[4] <= limit: best, hi = r, mid
        else: lo = mid
    if best is None: best = once(pos, col, idx, same, 1.0)
    return best + (int(same.sum()),)
if __name__ == '__main__':
    s = open(os.path.join(SRC, 'truckdata.js')).read(); tol = int(sys.argv[1]) if len(sys.argv) > 1 else 6; limit = float(sys.argv[2]) if len(sys.argv) > 2 else 0.1; out = {}
    for name, far in (('body', 8000), ('wheel', 1500)):
        pos, col, idx = load(name, s); orig = {tuple(c) for c in col}
        # near: every paint edge kept
        p2, c2, f2, mx, mean, flat = simplify(pos, col, idx, tol, limit); bad = sum(1 for c in c2 if tuple(c) not in orig)   # every colour and material must be one the original has
        print(f'{name} near: {len(idx)} -> {len(f2)} triangles ({flat} were mergeable), furthest from the original {mx:.2f} mm (mean {mean:.3f} mm), colours not in the original: {bad}')
        out[name] = pack(p2, c2, f2)
        # far: for trucks a long way off, where the paint detail is smaller than a pixel. Shape kept, paint simplified
        p3, c3, f3, mx, mean = once(pos, col, idx, np.ones(len(idx), bool), far / len(idx)); bad = sum(1 for c in c3 if tuple(c) not in orig)
        print(f'{name} far: {len(idx)} -> {len(f3)} triangles, furthest from the original {mx:.2f} mm (mean {mean:.3f} mm), colours not in the original: {bad}')
        out['far' + name.capitalize()] = pack(p3, c3, f3)
    open(os.path.join(SRC, 'truckdata_lo.js'), 'w').write('/* lighter copies of the truck, made by bake/trucklo.py from truckdata.js: a near one that keeps every paint edge, and a far one for trucks in the distance */\nconst TRUCK_DATA_LO={' + ','.join('%s:"%s"' % kv for kv in out.items()) + '};\n')
