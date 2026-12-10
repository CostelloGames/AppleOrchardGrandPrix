// Bakes the SDF truck (truck2.js) into triangle meshes: the body without wheels, and one wheel.
const fs = require('fs'), zlib = require('zlib');
let src = fs.readFileSync('/home/claude/truck/truck2.js', 'utf8');
src = src.replace("for (const w of WHEELS) { const t = tyre(p, w); take(t, 'tyre');", "if (globalThis.BAKE !== 'body') for (const w of WHEELS) { const t = tyre(p, w); take(t, 'tyre');");
src = src.replace('return { render, scene, colour, WHEELS }; })();', 'return { render, scene, colour, WHEELS, tyre }; })(); globalThis.T2 = T2;');
eval(src);
const MATS = { paint: 1, chrome: 2, glass: 3, lamp: 4, amber: 5, tail: 6, rust: 7, tyre: 8, rim: 9, under: 10, grille: 11, bed: 12, plate: 13 };
function bake(sdf, lo, hi, h, colourOf) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const D = new Float32Array(nx * ny * nz), I = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[I(i, j, k)] = sdf([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h])[0];
  const vid = new Int32Array(nx * ny * nz).fill(-1), P = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = [0, 0, 0], c = 0; const v = [];
    for (let a = 0; a < 8; a++) v.push(D[I(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))]);
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]);
      const pa = [a & 1, (a >> 1) & 1, a >> 2], pb = [b & 1, (b >> 1) & 1, b >> 2]; for (let q = 0; q < 3; q++) s[q] += pa[q] + (pb[q] - pa[q]) * t; c++; }
    if (!c) continue; vid[I(i, j, k)] = P.length; P.push([lo[0] + (i + s[0] / c) * h, lo[1] + (j + s[1] / c) * h, lo[2] + (k + s[2] / c) * h]); }
  const T = [];
  const quad = (a, b, cc, d, flip) => { if ([a, b, cc, d].some(x => x < 0)) return; if (flip) T.push(a, cc, b, a, d, cc); else T.push(a, b, cc, a, cc, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v0 = D[I(i, j, k)] < 0;
    if (i < nx - 1 && v0 !== (D[I(i + 1, j, k)] < 0)) quad(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], !v0);
    if (j < ny - 1 && v0 !== (D[I(i, j + 1, k)] < 0)) quad(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], !v0);
    if (k < nz - 1 && v0 !== (D[I(i, j, k + 1)] < 0)) quad(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], !v0); }
  const e = h * .3, grad = p => { const f = q => sdf(q)[0]; const n = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]; const l = Math.hypot(...n) || 1; return n.map(x => x / l); };
  const out = { pos: [], col: [], mat: [], idx: T };
  for (let p of P) { for (let it = 0; it < 2; it++) { const d = sdf(p)[0], n = grad(p); if (Math.abs(d) < h) p = [p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d]; }
    const n = grad(p), m = sdf(p)[1], [kind, rgb] = colourOf(p, n, m);
    out.pos.push(...p); out.col.push(...rgb.map(x => Math.max(0, Math.min(255, Math.round(x))))); out.mat.push(MATS[kind] || 1); }
  return out; }
function pack(o, name) {
  const nv = o.pos.length / 3; if (nv > 65535) throw name + ' too many verts ' + nv;
  const S = 2000, buf = Buffer.alloc(8 + nv * 6 + nv * 4 + o.idx.length * 2); let w = 0;
  buf.writeUInt32LE(nv, 0); buf.writeUInt32LE(o.idx.length, 4); w = 8;
  for (const v of o.pos) { buf.writeInt16LE(Math.round(v * S), w); w += 2; }
  for (let i = 0; i < nv; i++) { buf[w++] = o.col[i * 3]; buf[w++] = o.col[i * 3 + 1]; buf[w++] = o.col[i * 3 + 2]; buf[w++] = o.mat[i]; }
  for (const i of o.idx) { buf.writeUInt16LE(i, w); w += 2; }
  const gz = zlib.gzipSync(buf, { level: 9 }); console.log(name, 'verts', nv, 'tris', o.idx.length / 3, 'raw', buf.length, 'gz', gz.length);
  return gz.toString('base64'); }
const t0 = Date.now(); const res = +process.argv[2] || .03;
globalThis.BAKE = 'body';
const body = bake(T2.scene, [-2.95, -.06, -1.26], [2.95, 2.2, 1.26], res, T2.colour);
console.log('body', (Date.now() - t0) / 1000, 's');
globalThis.BAKE = 'all';
const W = T2.WHEELS[0];
const wsdf = p => { const q = [p[0] + W[0], p[1] + W[1], p[2] + W[2]]; const t = T2.tyre(q, W); const r = Math.max(Math.hypot(p[0], p[1]) - .3, Math.abs(p[2]) - .16 + .03); return t < r ? [t, 'tyre'] : [r, 'rim']; };
const wheel = bake(wsdf, [-.52, -.52, -.2], [.52, .52, .2], .014, (p, n, m) => T2.colour([p[0] + W[0], p[1] + W[1], p[2] + W[2]], n, m));
console.log('wheel', (Date.now() - t0) / 1000, 's');
fs.writeFileSync('../src/truckdata.js', `const TRUCK_DATA={body:"${pack(body, 'body')}",wheel:"${pack(wheel, 'wheel')}"};\n`);
