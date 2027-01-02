/* ===== building the meshes: ground, grass, trees, buildings, people, cargo, trailer, the truck ===== */
/* a mesh builder: positions, colours (rgb + material), atlas uvs */
function MB() { return { p: [], c: [], uv: [], i: [] }; }
const WHITE_UV = [.999, .999];
function mbVert(b, p, rgb, mat, uv) { b.p.push(p[0], p[1], p[2]); b.c.push(rgb[0], rgb[1], rgb[2], mat); const u = uv || WHITE_UV; b.uv.push(u[0], u[1]); return b.p.length / 3 - 1; }
function mbFinish(b, inst) { const n = b.p.length / 3; return R.mesh(new Float32Array(b.p), new Uint8Array(b.c), new Float32Array(b.uv), n > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), inst); }
/* the art atlas: 8×8 tiles of 32 px, drawn as small pixel pictures */
const ATLAS = { n: 8, px: 32, tiles: {} };
function buildAtlas() { const S = ATLAS.n * ATLAS.px, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  let slot = 0; const R0 = rng(77);
  const tile = (name, draw) => { const tx = slot % ATLAS.n, ty = Math.floor(slot / ATLAS.n); slot++; g.save(); g.translate(tx * ATLAS.px, ty * ATLAS.px); g.beginPath(); g.rect(0, 0, ATLAS.px, ATLAS.px); g.clip(); draw(g, ATLAS.px); g.restore();
    ATLAS.tiles[name] = [tx * ATLAS.px / S, ty * ATLAS.px / S, (tx + 1) * ATLAS.px / S, (ty + 1) * ATLAS.px / S]; };
  const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const speck = (cols, n) => { for (let k = 0; k < n; k++) f(cols[Math.floor(R0() * cols.length)], Math.floor(R0() * 32), Math.floor(R0() * 32), 1, 1); };
  tile('crate', (g, s) => { f('#9c7448', 0, 0, s, s); for (let y = 0; y < s; y += 8) { f('#6e4e2e', 0, y, s, 1); } speck(['#86603a', '#b08454'], 60); f('#5a3c22', 0, 0, s, 3); f('#5a3c22', 0, s - 3, s, 3); f('#5a3c22', 0, 0, 3, s); f('#5a3c22', s - 3, 0, 3, s);
    for (let k = 0; k < s; k++) { f('#5a3c22', k, k, 2, 2); } f('#2a2018', 5, 5, 1, 1); f('#2a2018', s - 6, 5, 1, 1); f('#2a2018', 5, s - 6, 1, 1); f('#2a2018', s - 6, s - 6, 1, 1); });
  tile('box', (g, s) => { f('#b89466', 0, 0, s, s); speck(['#a8865a', '#c8a474'], 40); f('#d8c8a0', 0, 13, s, 6); f('#c4b088', 0, 15, s, 1); f('#3a3028', 4, 23, 10, 1); f('#3a3028', 4, 25, 7, 1); f('#5a4a38', 22, 22, 5, 5); f('#b89466', 23, 23, 3, 3); });
  tile('bin', (g, s) => { f('#8a6a44', 0, 0, s, s); for (let x = 0; x < s; x += 6) f('#4a3420', x, 0, 2, s); f('#5a4028', 0, 0, s, 3); f('#5a4028', 0, s - 4, s, 4); speck(['#9a7a50', '#7a5a36'], 50); f('#c03a22', 10, 10, 3, 3); f('#a82e1a', 17, 12, 3, 3); });
  tile('sack', (g, s) => { f('#c2b088', 0, 0, s, s); for (let y = 0; y < s; y += 2) for (let x = (y / 2) % 2; x < s; x += 2) f('#b09c74', x, y, 1, 1); f('#5a6a3a', 8, 10, 16, 8); f('#c2b088', 10, 12, 12, 1); f('#c2b088', 10, 15, 9, 1); f('#8a7a58', 0, 0, s, 2); });
  tile('barrel', (g, s) => { f('#7a5434', 0, 0, s, s); for (let x = 0; x < s; x += 5) f('#5a3c22', x, 0, 1, s); f('#3a3a3a', 0, 4, s, 3); f('#3a3a3a', 0, s - 7, s, 3); f('#5a5a58', 0, 4, s, 1); speck(['#8a6440', '#6a4628'], 40); });
  tile('stove', (g, s) => { f('#d8d4c8', 0, 0, s, s); f('#2a2826', 4, 12, s - 8, 16); f('#5a5650', 6, 14, s - 12, 12); f('#9a968c', 6, 14, s - 12, 1); f('#c8c4b8', 10, 10, 12, 2); for (let x = 5; x < s - 4; x += 6) f('#2a2826', x, 4, 3, 3); speck(['#b89a74', '#8a5a30'], 14); });
  tile('stovetop', (g, s) => { f('#c8c4b8', 0, 0, s, s); for (const [x, y] of [[8, 8], [24, 8], [8, 24], [24, 24]]) { g.fillStyle = '#1e1c1a'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#3a3634'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
  tile('fridge', (g, s) => { f('#dedad0', 0, 0, s, s); f('#9a968c', 0, 11, s, 1); f('#7a766c', 4, 3, 2, 6); f('#7a766c', 4, 15, 2, 12); speck(['#c8c4b8', '#b8a080'], 20); });
  tile('hay', (g, s) => { f('#b8a050', 0, 0, s, s); for (let k = 0; k < 220; k++) { const x = Math.floor(R0() * s), y = Math.floor(R0() * s); f(R0() < .5 ? '#d4bc68' : '#8a7434', x, y, 2 + Math.floor(R0() * 3), 1); } f('#6a5a2a', 0, 9, s, 1); f('#6a5a2a', 0, 22, s, 1); });
  tile('tools', (g, s) => { f('#a42e22', 0, 0, s, s); f('#7a2018', 0, 10, s, 2); f('#c8c4b8', 12, 3, 8, 3); f('#5a5650', 13, 5, 6, 1); speck(['#8a281e', '#c04030'], 30); });
  tile('jugs', (g, s) => { f('#6a4a2a', 0, 0, s, s); for (let x = 1; x < s; x += 10) { f('#c8a060', x + 1, 8, 8, 22); f('#e0c080', x + 2, 9, 2, 18); f('#3a2a1a', x + 3, 3, 4, 5); } f('#4a3420', 0, s - 3, s, 3); });
  tile('plank', (g, s) => { f('#5e4a36', 0, 0, s, s); for (let x = 0; x < s; x += 8) { f('#3a2c20', x, 0, 1, s); f('#6a5440', x + 1, 0, 1, s); } speck(['#4e3c2a', '#6e5844', '#2e241a'], 90); });
  tile('plankold', (g, s) => { f('#4e4438', 0, 0, s, s); for (let x = 0; x < s; x += 8) f('#2a241e', x, 0, 1, s); speck(['#3e362c', '#5e5446', '#6a4a30'], 120); f('#2a241e', 12, 6, 3, 5); });
  tile('tin', (g, s) => { f('#6a6660', 0, 0, s, s); for (let x = 0; x < s; x += 4) { f('#8a8680', x, 0, 1, s); f('#4a4640', x + 2, 0, 1, s); } speck(['#8a4a22', '#6a3a1a', '#a05a28'], 80); });
  tile('door', (g, s) => { f('#4a3a2a', 0, 0, s, s); f('#2a2018', 0, 0, s, 2); f('#2a2018', 0, 0, 2, s); f('#2a2018', s - 2, 0, 2, s); f('#2a2018', 4, 15, s - 8, 2); for (let k = 0; k < s; k++) f('#2a2018', 4 + k * .75, 2 + k * .4, 2, 2); f('#b0a890', s - 7, 16, 2, 2); });
  tile('trailer', (g, s) => { f('#6e5c46', 0, 0, s, s); for (let y = 0; y < s; y += 6) { f('#3e3226', 0, y, s, 1); f('#84705a', 0, y + 1, s, 1); } speck(['#5e4c38', '#7e6a54', '#3a2e22'], 80); f('#2a2a28', 6, 2, 2, 2); f('#2a2a28', 24, 2, 2, 2); });
  tile('trailerdeck', (g, s) => { f('#4e4234', 0, 0, s, s); for (let x = 0; x < s; x += 6) f('#2e261c', x, 0, 1, s); speck(['#3e3428', '#5e5040', '#6a5236'], 100); });
  tile('steel', (g, s) => { f('#3a3a3c', 0, 0, s, s); speck(['#4a4a4c', '#6a3a1e', '#2a2a2c'], 60); });
  /* the warehouse: ribbed steel walls, a sealed concrete floor, a galvanised roof, a rolling door */
  tile('whwall', (g, s) => { f('#6c7680', 0, 0, s, s); for (let x = 0; x < s; x += 8) { f('#78838e', x, 0, 3, s); f('#626c76', x + 5, 0, 2, s); } speck(['#68727c', '#737e88', '#5e5850'], 24); f('#545d66', 0, s - 1, s, 1); });   /* softer ribs: the old high-contrast ones shimmered as the camera moved */
  tile('whfloor', (g, s) => { f('#8c8a84', 0, 0, s, s); speck(['#868480', '#94928c', '#7e7c76', '#9a9890'], 140); f('#6e6c66', 0, 0, s, 1); f('#6e6c66', 0, 0, 1, s); g.globalAlpha = .25; f('#b0aea6', 6, 10, 12, 2); f('#b0aea6', 18, 22, 8, 1); g.globalAlpha = 1; });
  tile('whroof', (g, s) => { f('#9aa0a2', 0, 0, s, s); for (let x = 0; x < s; x += 6) { f('#b8bec0', x, 0, 1, s); f('#7a8082', x + 3, 0, 1, s); } speck(['#8a9092', '#a8aeb0'], 30); });
  tile('whdoor', (g, s) => { f('#c8b040', 0, 0, s, s); for (let y = 0; y < s; y += 4) { f('#9a8630', 0, y, s, 1); f('#e0cc5a', 0, y + 1, s, 1); } speck(['#b09a38', '#d8c050'], 30); });
  tile('concrete', (g, s) => { f('#5e5c57', 0, 0, s, s); speck(['#55534f', '#68665f', '#4f4d49', '#706e66'], 160); f('#4a4844', 0, 0, s, 1); f('#4a4844', 0, 0, 1, s); for (let k = 0; k < 12; k++) f('#5c5a55', 8 + k, 18 + (k % 3), 1, 1); });
  tile('hazard', (g, s) => { f('#d8b02a', 0, 0, s, s); for (let k = -s; k < s; k += 10) for (let y = 0; y < s; y++) f('#1e1c1a', k + y, y, 5, 1); speck(['#b8961e', '#3a3632'], 40); });
  tile('paint', (g, s) => { f('#d8d6cc', 0, 0, s, s); speck(['#bcbab0', '#9a988e'], 50); });
  /* the instrument cluster: a tachometer with a red line, and a speedometer in mph */
  const dial = (g, s, n, major, red, label) => { f('#121110', 0, 0, s, s); g.lineWidth = 1;
    for (let k = 0; k <= n; k++) { const a = Math.PI * (.75 + 1.5 * k / n); g.strokeStyle = red !== null && k >= red ? '#e0402c' : '#d8d2c0'; g.beginPath(); g.moveTo(16 + Math.cos(a) * 14, 16 + Math.sin(a) * 14); g.lineTo(16 + Math.cos(a) * (k % major ? 12 : 10), 16 + Math.sin(a) * (k % major ? 12 : 10)); g.stroke(); }
    if (red !== null) { g.strokeStyle = '#e0402c'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 13.5, Math.PI * (.75 + 1.5 * red / n), Math.PI * 2.25); g.stroke(); }
    g.fillStyle = '#d8d2c0'; g.font = '6px monospace'; g.textAlign = 'center'; g.fillText(label, 16, 25); };
  tile('tach', (g, s) => dial(g, s, 14, 2, 10, 'RPM'));
  tile('speedo', (g, s) => dial(g, s, 20, 2, null, 'MPH'));
  tile('gauge', (g, s) => { f('#141312', 0, 0, s, s); g.strokeStyle = '#d8d2c0'; g.lineWidth = 1; for (let k = 0; k <= 10; k++) { const a = Math.PI * (.75 + k * .15); g.beginPath(); g.moveTo(16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13); g.lineTo(16 + Math.cos(a) * (k % 5 ? 11 : 9), 16 + Math.sin(a) * (k % 5 ? 11 : 9)); g.stroke(); }
    g.strokeStyle = '#6a665e'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.stroke(); f('#c03020', 25, 22, 3, 2); });
  /* letters for the shop signs: a condensed bold face, cut out by its own alpha so the sign is just the letter */
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') tile('L_' + ch, (g, s) => { g.clearRect(0, 0, s, s); g.fillStyle = '#fff'; g.font = 'bold 30px Impact, "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, s / 2, s / 2 + 1, s - 2); });
  const wx = (ATLAS.n - 1) * ATLAS.px; g.fillStyle = '#fff'; g.fillRect(wx, wx, ATLAS.px, ATLAS.px);
  const gl = R.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); ATLAS.tex = t; }
/* a box with art on each face: faces = { px, nx, py, ny, pz, nz } tile names (or null for plain colour) */
function mbBox(b, c, h, rgb, mat, faces, rot) { faces = faces || {};
  const F = [['px', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['nx', [-1, 0, 0], [0, 0, 1], [0, 1, 0]], ['py', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['ny', [0, -1, 0], [1, 0, 0], [0, 0, 1]], ['pz', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['nz', [0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  for (const [k, n, u, v] of F) { const t = faces[k] ? ATLAS.tiles[faces[k]] : null, ex = (a) => [a[0] * h[0], a[1] * h[1], a[2] * h[2]];
    const cn = ex(n), cu = ex(u), cv = ex(v), base = b.p.length / 3;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { let p = [cn[0] + cu[0] * su + cv[0] * sv, cn[1] + cu[1] * su + cv[1] * sv, cn[2] + cu[2] * su + cv[2] * sv]; if (rot) p = rot(p);
      mbVert(b, [c[0] + p[0], c[1] + p[1], c[2] + p[2]], rgb, mat, t ? [t[0] + (su + 1) / 2 * (t[2] - t[0]) * .98 + .001, t[3] - (sv + 1) / 2 * (t[3] - t[1]) * .98 - .001] : null); }
    b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
/* a tapered prism (3 sides) from a to b: the twigs and limbs of the haunted trees, also arms and legs */
function mbPrism(b, a, bb, ra, rb, rgb, mat, sides = 3, rgb2) { const d = V.norm(V.sub(bb, a)), ref = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0], u = V.norm(V.cross(d, ref)), v = V.cross(d, u), base = b.p.length / 3;
  for (let s = 0; s < sides; s++) { const an = s / sides * Math.PI * 2, o = V.add(V.mul(u, Math.cos(an)), V.mul(v, Math.sin(an)));
    mbVert(b, V.add(a, V.mul(o, ra)), rgb, mat); mbVert(b, V.add(bb, V.mul(o, rb)), rgb2 || rgb, mat); }
  for (let s = 0; s < sides; s++) { const i0 = base + s * 2, i1 = base + ((s + 1) % sides) * 2; b.i.push(i0, i1, i1 + 1, i0, i1 + 1, i0 + 1); } }

/* the ground mesh: one triangle grid matching the physics heights */
/* The ground is one grid of vertices drawn in 64 m squares. Squares near the camera are drawn in full (2 m cells, exactly the old triangles);
   far ones are drawn coarse (8 m cells) with a short skirt round the edge so no gaps show where coarse meets fine; squares out of view are skipped.
   The full-detail indices come first, so drawing m.n of them still draws the whole map in full (the shadow pass does). */
function buildGroundMesh() { const N = MAP.n, n1 = N + 1, CH = 32, LO = 4, nc = N / CH, per = CH / LO * 4, nv = n1 * n1 + nc * nc * per;
  const pos = new Float32Array(nv * 3), col = new Uint8Array(nv * 4), idx = new Uint32Array(N * N * 6 + nc * nc * ((CH / LO) * (CH / LO) * 6 + per * 6)), chunks = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * n1 + i; pos[k * 3] = -MAP.half + i * MAP.cell; pos[k * 3 + 1] = HG[k]; pos[k * 3 + 2] = -MAP.half + j * MAP.cell; }
  let w = 0;
  for (let cj = 0; cj < nc; cj++) for (let ci = 0; ci < nc; ci++) { const c = { off: w * 4, n: 0, offLo: 0, nLo: 0 }, j0 = cj * CH, i0 = ci * CH; let lo = 1e9, hi = -1e9;
    for (let j = j0; j < j0 + CH; j++) for (let i = i0; i < i0 + CH; i++) { const k = j * n1 + i; idx[w++] = k; idx[w++] = k + n1; idx[w++] = k + 1; idx[w++] = k + n1 + 1; idx[w++] = k + 1; idx[w++] = k + n1; }
    for (let j = j0; j <= j0 + CH; j++) for (let i = i0; i <= i0 + CH; i++) { const h = HG[j * n1 + i]; if (h < lo) lo = h; if (h > hi) hi = h; }
    c.n = w - c.off / 4; c.x = -MAP.half + (i0 + CH / 2) * MAP.cell; c.z = -MAP.half + (j0 + CH / 2) * MAP.cell; c.y = (lo + hi) / 2; c.r = Math.hypot(CH * MAP.cell * .7072, (hi - lo) / 2 + 4); chunks.push(c); }
  let sv0 = n1 * n1;
  for (let cj = 0; cj < nc; cj++) for (let ci = 0; ci < nc; ci++) { const c = chunks[cj * nc + ci], j0 = cj * CH, i0 = ci * CH; c.offLo = w * 4;
    for (let j = j0; j < j0 + CH; j += LO) for (let i = i0; i < i0 + CH; i += LO) { const k = j * n1 + i, kb = k + LO * n1; idx[w++] = k; idx[w++] = kb; idx[w++] = k + LO; idx[w++] = kb + LO; idx[w++] = k + LO; idx[w++] = kb; }
    const ring = []; for (let i = i0; i < i0 + CH; i += LO) ring.push(j0 * n1 + i); for (let j = j0; j < j0 + CH; j += LO) ring.push(j * n1 + i0 + CH); for (let i = i0 + CH; i > i0; i -= LO) ring.push((j0 + CH) * n1 + i); for (let j = j0 + CH; j > j0; j -= LO) ring.push(j * n1 + i0);
    ring.forEach((k, s) => { const v = sv0 + s; pos[v * 3] = pos[k * 3]; pos[v * 3 + 1] = pos[k * 3 + 1] - 4; pos[v * 3 + 2] = pos[k * 3 + 2]; });
    for (let s = 0; s < per; s++) { const s1 = (s + 1) % per; idx[w++] = ring[s]; idx[w++] = sv0 + s; idx[w++] = ring[s1]; idx[w++] = ring[s1]; idx[w++] = sv0 + s; idx[w++] = sv0 + s1; }
    sv0 += per; c.nLo = w - c.offLo / 4; }
  const gl = R.gl; const m = R.mesh(pos, col, null, idx); m.n = N * N * 6; m.chunks = chunks;
  m.gf = R.tex(n1, n1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, GF); m.gs = R.tex(n1, n1, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR, GSL); m.gr = R.tex(n1, n1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, GR); return m; }
/* draw the ground squares that are in view: full detail near the camera, coarse beyond */
/* how far off the side of the picture a square's middle can be and still have its edge in view. It grows with zoom: through a long lens a
   square whose middle is just off the side still fills the picture (a fixed 2.5 threw the ground away and left the trucks over the sea) */
function vpSideR(VP) { return Math.max(2.5, Math.hypot(VP[0], VP[4], VP[8]) * 1.5 + Math.hypot(VP[3], VP[7], VP[11])); }
function drawGround(gl, m, VP, cam) { gl.bindVertexArray(m.vao); const sx = vpSideR(VP); const near = RACE.groundNear + 46, n2 = near * near; let tris = 0, fo = -1, fn = 0, lo = -1, ln = 0;
  /* squares that sit next to each other in the index list are joined into one draw (the same triangles, fewer calls) */
  for (const c of m.chunks) { const cw = VP[3] * c.x + VP[7] * c.y + VP[11] * c.z + VP[15]; if (cw < -c.r) continue; const cx = VP[0] * c.x + VP[4] * c.y + VP[8] * c.z + VP[12]; if (Math.abs(cx) > cw + c.r * sx) continue;
    const dx = c.x - cam[0], dz = c.z - cam[2];
    if (dx * dx + dz * dz < n2) { if (fo >= 0 && fo + fn * 4 === c.off) fn += c.n; else { if (fo >= 0) gl.drawElements(gl.TRIANGLES, fn, m.it, fo); fo = c.off; fn = c.n; } tris += c.n / 3; }
    else { if (lo >= 0 && lo + ln * 4 === c.offLo) ln += c.nLo; else { if (lo >= 0) gl.drawElements(gl.TRIANGLES, ln, m.it, lo); lo = c.offLo; ln = c.nLo; } tris += c.nLo / 3; } }
  if (fo >= 0) gl.drawElements(gl.TRIANGLES, fn, m.it, fo); if (lo >= 0) gl.drawElements(gl.TRIANGLES, ln, m.it, lo);
  m.drawn = tris; }
/* A big scenery model cut into squares of ground (default 48 m): its triangles are sorted by the square they sit in, so each square is one
   run of the index list and can be drawn or skipped on its own. Nothing is removed: drawing all m.n indices still draws the whole model. */
function mbFinishChunked(b, cell = 48) { const nt = b.i.length / 3, groups = new Map(), nv = b.p.length / 3, idx = nv > 65535 ? new Uint32Array(b.i.length) : new Uint16Array(b.i.length), bytes = nv > 65535 ? 4 : 2, chunks = [];
  for (let t = 0; t < nt; t++) { const a = b.i[t * 3] * 3, c = b.i[t * 3 + 1] * 3, d = b.i[t * 3 + 2] * 3, k = Math.floor((b.p[a] + b.p[c] + b.p[d]) / 3 / cell) + ',' + Math.floor((b.p[a + 2] + b.p[c + 2] + b.p[d + 2]) / 3 / cell); let g = groups.get(k); if (!g) groups.set(k, g = []); g.push(t); }
  let w = 0; for (const g of groups.values()) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], off = w * bytes;
    for (const t of g) for (let e = 0; e < 3; e++) { const v = b.i[t * 3 + e]; idx[w++] = v; for (let q = 0; q < 3; q++) { const p = b.p[v * 3 + q]; if (p < lo[q]) lo[q] = p; if (p > hi[q]) hi[q] = p; } }
    chunks.push({ off, n: g.length * 3, x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, r: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 }); }
  const m = R.mesh(new Float32Array(b.p), new Uint8Array(b.c), new Float32Array(b.uv), idx); m.chunks = chunks; m.ib = bytes; return m; }
/* draw the squares of a chunked model that are in view and within `far` metres (beyond that the haze has them) */
function drawChunks(gl, m, VP, cam, far) { gl.bindVertexArray(m.vao); const sx = vpSideR(VP); let tris = 0, o = -1, n = 0;
  for (const c of m.chunks) { const cw = VP[3] * c.x + VP[7] * c.y + VP[11] * c.z + VP[15]; if (cw < -c.r || cw > far + c.r) continue; const cx = VP[0] * c.x + VP[4] * c.y + VP[8] * c.z + VP[12]; if (Math.abs(cx) > cw + c.r * sx) continue;
    if (o >= 0 && o + n * m.ib === c.off) n += c.n; else { if (o >= 0) gl.drawElements(gl.TRIANGLES, n, m.it, o); o = c.off; n = c.n; } tris += c.n / 3; }
  if (o >= 0) gl.drawElements(gl.TRIANGLES, n, m.it, o); m.drawn = tris; }
/* sparse grass tufts on the open ground */
function buildGrass() { const b = MB(), Rg = rng(99);
  for (let n = 0; n < 60000; n++) { const x = (Rg() - .5) * 940, z = (Rg() - .5) * 940, gt = groundType(x, z); if (gt !== 0 && gt !== 4) continue; if (stripAt(x, z, 1.5)) continue; if (gt === 4 && Rg() < .8) continue;
    if (Rg() > .35 + .4 * fbm(x * .02 + 5, z * .02)) continue; const y = groundH(x, z), cnt = 2 + Math.floor(Rg() * 3), hgt = .15 + Rg() * .35 * (gt === 4 ? .6 : 1);
    const shade = .8 + Rg() * .4, base = gt === 4 ? [80, 70, 44] : [96, 100, 54];
    for (let k = 0; k < cnt; k++) { const a = Rg() * 6.28, lx = Math.cos(a) * .12, lz = Math.sin(a) * .12, tx = x + Math.cos(a) * hgt * .5, tz = z + Math.sin(a) * hgt * .5, c = base.map(v => v * shade);
      const i0 = mbVert(b, [x - lz * .3, y - .02, z + lx * .3], c, 26), i1 = mbVert(b, [x + lz * .3, y - .02, z - lx * .3], c, 26), i2 = mbVert(b, [tx, y + hgt, tz], c.map(v => Math.min(255, v * 1.35)), 26); b.i.push(i0, i1, i2); } }
  return mbFinish(b); }

/* haunted trees: long thin limbs tapering to fine points, branching a few times, a little crooked */
function buildTreeTemplate(seed, kind, lod) { const b = MB(), Rt = rng(seed), forest = kind === 'forest';
  const bark = forest ? [44, 40, 38] : [58, 50, 44], tip = forest ? [62, 58, 54] : [78, 70, 62];
  function grow(a, dir, len, rad, depth) { /* a limb in three crooked pieces */
    let p = a, d = dir; const pieces = lod ? 1 : 3;
    for (let s = 0; s < pieces; s++) { d = V.norm(V.add(d, [(Rt() - .5) * .35, (Rt() - .5) * .18 + (forest ? .05 : -.02), (Rt() - .5) * .35])); const q = V.add(p, V.mul(d, len / pieces));
      const r0 = rad * (1 - s / pieces * .55), r1 = rad * (1 - (s + 1) / pieces * .55); mbPrism(b, p, q, r0, depth === 0 && s === pieces - 1 ? .004 : r1, bark, 30, 3, depth <= 1 ? tip : bark); p = q;
      if (!lod && depth > 0 && s < pieces - 1 && Rt() < .35) { const sd = V.norm(V.add(d, [(Rt() - .5) * 1.6, (Rt() - .2) * .8, (Rt() - .5) * 1.6])); grow(p, sd, len * .45, r1 * .45, 0); } }
    if (depth === 0) { if (!forest && !lod && Rt() < .035) { const c = [150 + Rt() * 40, 30, 22]; mbPrism(b, V.add(p, [0, -.02, 0]), V.add(p, [0, -.11, 0]), .045, .01, c, 31, 3); } return; }
    const kids = forest ? (Rt() < .6 ? 2 : 3) : (Rt() < .5 ? 2 : 3);
    for (let k = 0; k < kids; k++) { const spread = forest ? .75 : 1.15, nd = V.norm(V.add(d, [(Rt() - .5) * spread * 2, (forest ? .25 : .05) + (Rt() - .5) * .5, (Rt() - .5) * spread * 2]));
      grow(p, nd, len * (.72 + Rt() * .25), rad * .5, depth - 1); } }
  if (forest) { const H = 3 + Rt() * 2; grow([0, -.2, 0], [0, 1, 0], H, .24, lod ? 3 : 4); }
  else grow([0, -.2, 0], V.norm([(Rt() - .5) * .3, 1, (Rt() - .5) * .3]), 1.6 + Rt() * .6, .2, lod ? 3 : 4);
  return b; }
function buildTrees() { const T = { kinds: {} };
  for (const kind of ['apple', 'forest']) { T.kinds[kind] = []; for (let s = 0; s < 10; s++) for (const lod of [0, 1]) { const b = buildTreeTemplate(1000 + s * 17 + (kind === 'forest' ? 500 : 0), kind, lod);
      (T.kinds[kind][s] = T.kinds[kind][s] || [])[lod] = mbFinish(b, { a: new Float32Array(4), b: new Float32Array(4) }); } }
  for (const t of TREES) { t.tpl = t.seed % 10; const Rr = rng(t.seed); t.yaw = Rr() * 6.28; t.lean = [(Rr() - .5) * .08, (Rr() - .5) * .08]; }
  return T; }

/* buildings: plank walls, tin roofs, a door, lit windows, a lamp by the door */
const STATIC_BOXES = [];   // colliders: {c, h, yaw}
const LAMPS = [];          // place lights: {p, r, col, s}
function buildPlaces() { const b = MB();
  const rotY = yaw => p => [p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), p[1], -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)];
  const house = (P, w, d, hgt, yaw, opts = {}) => { const c = [P.at[0] + (opts.off || [0, 0])[0], P.h, P.at[1] + (opts.off || [0, 0])[1]], rt = rotY(yaw), at = v => { const q = rt(v); return [c[0] + q[0], c[1] + q[1], c[2] + q[2]]; };
    const wall = opts.old ? 'plankold' : 'plank', col = opts.col || [255, 255, 255];
    mbBox(b, c, [w / 2, 0, 0].map((v, i) => i === 0 ? v : i === 1 ? hgt / 2 : d / 2), col, 32, { px: wall, nx: wall, pz: wall, nz: wall }, rt);
    // move that box up so its base sits on the ground
    const nv = 24; for (let k = b.p.length - nv * 3 + 1; k < b.p.length; k += 3) b.p[k] += hgt / 2;
    /* gable roof */
    const rh = opts.roofH || hgt * .45, ov = .35;
    if (!opts.noRoof) for (const s of [-1, 1]) { const q = [at([-w / 2 - ov, hgt - .05, s * (d / 2 + ov)]), at([w / 2 + ov, hgt - .05, s * (d / 2 + ov)]), at([w / 2 + ov, hgt + rh, 0]), at([-w / 2 - ov, hgt + rh, 0])], t = ATLAS.tiles.tin;
      const ids = q.map((p, k) => mbVert(b, p, [255, 255, 255], 42, [[t[0], t[3]], [t[2], t[3]], [t[2], t[1]], [t[0], t[1]]][k]));
      if (opts.broken && s > 0) { b.i.push(ids[0], ids[1], ids[2]); } else b.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); }
    for (const s of [-1, 1]) { const t = ATLAS.tiles[wall], q = [at([s * w / 2 * 1.001, hgt, -d / 2]), at([s * w / 2 * 1.001, hgt, d / 2]), at([s * w / 2 * 1.001, hgt + rh, 0])];   // gable ends
      const ids = q.map((p, k) => mbVert(b, p, col, 32, [[t[0], t[3]], [t[2], t[3]], [(t[0] + t[2]) / 2, t[1]]][k])); b.i.push(...ids); }
    /* door and windows on the front (+z side), the lamp beside the door */
    const fz = d / 2 + .03; mbBox(b, at([opts.doorX || 0, 1.05, fz]), [.5, 1.05, .03], [255, 255, 255], 32, { pz: 'door', nz: 'door', px: 'door', nx: 'door', py: 'door', ny: 'door' }, rt);
    for (const wxp of (opts.windows || [-w / 3, w / 3])) { mbBox(b, at([wxp, 1.5, fz]), [.42, .36, .03], [255, 255, 255], opts.dark ? 10 : 37, {}, rt); mbBox(b, at([wxp, 1.5, fz + .01]), [.45, .03, .02], [40, 30, 22], 32, {}, rt); mbBox(b, at([wxp, 1.5, fz + .01]), [.03, .38, .02], [40, 30, 22], 32, {}, rt);
      if (!opts.dark) LAMPS.push({ p: at([wxp, 1.4, fz + 1.2]), r: 3.2, col: [1, .7, .38], s: .5 }); }
    if (!opts.noLamp) { const lp = at([(opts.doorX || 0) + .8, 2.35, fz + .2]); mbBox(b, lp, [.08, .1, .08], [255, 255, 255], 38); mbBox(b, V.add(lp, [0, .14, 0]), [.12, .03, .12], [40, 40, 40], 10); LAMPS.push({ p: lp, r: 7, col: [1, .88, .62], s: 1.1, bloom: 1 }); }
    STATIC_BOXES.push({ c: [c[0], c[1] + hgt / 2, c[2]], h: [w / 2, hgt / 2, d / 2], yaw }); };
  const fence = (P, len, yaw, off) => { const c0 = [P.at[0] + off[0], P.h, P.at[1] + off[1]], rt = rotY(yaw);
    for (let k = 0; k <= len; k += 2.5) { const q = rt([k - len / 2, 0, 0]), x = c0[0] + q[0], z = c0[2] + q[2], y = groundH(x, z); mbBox(b, [x, y + .55, z], [.07, .6, .07], [90, 76, 60], 32); }
    for (const yy of [.5, .95]) { const a = rt([-len / 2, 0, 0]), e = rt([len / 2, 0, 0]); mbPrism(b, [c0[0] + a[0], groundH(c0[0] + a[0], c0[2] + a[2]) + yy, c0[2] + a[2]], [c0[0] + e[0], groundH(c0[0] + e[0], c0[2] + e[2]) + yy, c0[2] + e[2]], .04, .04, [96, 80, 62], 32, 4); } };
  for (const P of PLACES) { const yaw = Math.atan2(-P.at[0], -P.at[1]) * 0 + (P.yaw || 0);
    if (P.kind === 'house') { house(P, 8, 6, 3, 0, { off: [0, -9], windows: [-2.5, 2.5] }); house(P, 4, 3.5, 2.4, 0, { off: [9, -6], col: [210, 200, 190], windows: [1.2] }); fence(P, 20, 0, [0, 14]); }
    else if (P.kind === 'shed') house(P, 7, 5, 3, 0, { off: [0, -8], windows: [2.3], old: P.id === 'wood' });
    else if (P.kind === 'barn') house(P, 12, 9, 4.2, 0, { off: [0, -10], old: true, broken: true, dark: true, windows: [-4, 4], roofH: 3 });
    else if (P.kind === 'cabin') house(P, 6, 5, 2.6, 0, { off: [0, -8], old: true, windows: [-1.8, 1.8] });
    else if (P.kind === 'gate') { fence(P, 12, 0, [-10, -4]); fence(P, 12, 0, [10, -4]); house(P, 3, 3, 2.2, 0, { off: [0, -12], col: [200, 190, 180], windows: [1] }); } }
  /* the stacks where loads wait get a pallet */
  return mbFinish(b); }

/* people: tall, thin farmhands, like the posing armature, in simple colours */
const PEOPLE = [];
function buildPersonMeshes() { const parts = {};
  const one = (fn) => { const b = MB(); fn(b); return mbFinish(b); };
  parts.leg = one(b => { mbPrism(b, [0, 0, 0], [0, -.95, 0], .065, .05, [255, 255, 255], 35, 4); mbBox(b, [.06, -.98, 0], [.12, .04, .06], [40, 34, 30], 10); });
  parts.torso = one(b => { mbPrism(b, [0, 0, 0], [0, .72, 0], .13, .17, [255, 255, 255], 35, 4); });
  parts.arm = one(b => { mbPrism(b, [0, 0, 0], [0, -.75, 0], .045, .035, [255, 255, 255], 35, 4); });
  parts.gun = one(b => { mbBox(b, [.2, 0, 0], [.38, .025, .022], [255, 255, 255], 2); mbBox(b, [-.12, -.03, 0], [.12, .045, .03], [255, 255, 255], 10); });
  parts.head = one(b => { mbBox(b, [0, .13, 0], [.1, .13, .1], [196, 150, 112], 36); mbBox(b, [0, .27, 0], [.115, .04, .115], [255, 255, 255], 35); mbBox(b, [.12, .245, 0], [.07, .015, .1], [255, 255, 255], 35); });
  return parts; }
function addPeople() { const R1 = rng(55), pal = [[[70, 84, 110], [120, 60, 40], [60, 58, 52]], [[100, 90, 60], [70, 76, 60], [140, 40, 30]], [[60, 70, 50], [90, 80, 120], [40, 40, 44]], [[110, 104, 96], [60, 50, 40], [150, 130, 60]]];
  for (const P of PLACES) { const n = P.id === 'farm' ? 2 : 1 + (R1() < .5 ? 1 : 0); for (let k = 0; k < n; k++) { const a = R1() * 6.28, x = P.at[0] + Math.cos(a) * 5 - 3, z = P.at[1] + Math.sin(a) * 3 + 2;
      PEOPLE.push({ x, z, y: groundH(x, z), face: R1() * 6.28, cols: pal[Math.floor(R1() * pal.length)], pose: R1() < .5 ? 'lean' : 'stand', place: P.id, ph: R1() * 10, wave: 0 }); } }
  /* two men smoking under the street lamp by the test lot */
  { const lx = LOT.startX - 9, lz = LOT.z0 - 3; for (const [dx, dz, f, ci] of [[.6, -1.4, .5, 0], [1.9, -.7, 2.9, 3]]) { const x = lx + dx, z = lz + dz;
      PEOPLE.push({ x, z, y: groundH(x, z), face: f, cols: pal[ci], pose: 'smoke', smoker: true, home: [x, z, f], ph: R1() * 10, cyc: 7 + R1() * 5, wave: 0, ride: null }); } }
  const extra = [[-60, 200], [110, 150], [-200, 80], [30, -200], [200, -250]];
  for (const [x, z] of extra) PEOPLE.push({ x, z, y: groundH(x, z), face: R1() * 6.28, cols: pal[Math.floor(R1() * pal.length)], pose: 'stand', ph: R1() * 10, wave: 0 }); }

/* cargo art: one unit mesh per kind (half size .5), scaled to the box's size when drawn */
function buildCargoMeshes() { const M = {}, W = [255, 255, 255];
  const one = (fn) => { const b = MB(); fn(b); return mbFinish(b); }, all = t => ({ px: t, nx: t, py: t, ny: t, pz: t, nz: t });
  M.crate = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 32, all('crate')));
  M.box = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 33, all('box')));
  M.bin = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 32, { px: 'bin', nx: 'bin', pz: 'bin', nz: 'bin', py: 'bin', ny: 'crate' }));
  M.sack = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 35, all('sack')));
  M.barrel = one(b => { for (let k = 0; k < 8; k++) mbBox(b, [0, 0, 0], [.5 * .41, .5, .5], W, 32, { px: 'barrel', nx: 'barrel', pz: 'barrel', nz: 'barrel', py: 'trailerdeck', ny: 'trailerdeck' }, p => { const a = k / 8 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; }); });
  M.stove = one(b => { mbBox(b, [0, 0, 0], [.5, .5, .5], W, 34, { px: 'stove', nx: 'fridge', pz: 'fridge', nz: 'fridge', py: 'stovetop', ny: 'steel' }); mbBox(b, [-.42, .62, 0], [.06, .12, .48], [200, 196, 186], 34); });
  M.fridge = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 34, { px: 'fridge', nx: 'fridge', pz: 'fridge', nz: 'fridge', py: 'fridge', ny: 'steel' }));
  M.hay = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 39, all('hay')));
  M.tools = one(b => { mbBox(b, [0, 0, 0], [.5, .5, .5], W, 34, all('tools')); mbBox(b, [0, .6, 0], [.3, .05, .06], [60, 60, 60], 34); });
  M.jugs = one(b => mbBox(b, [0, 0, 0], [.5, .5, .5], W, 32, { px: 'jugs', nx: 'jugs', pz: 'jugs', nz: 'jugs', py: 'trailerdeck', ny: 'trailerdeck' }));
  return M; }

/* the trailer: a plank deck with low sides on its own axle(s), an A-frame tongue; built to the current settings */
function buildTrailerMesh(T) { const b = MB(), W = [255, 255, 255], L = T.len / 2, Wd = T.wid / 2, wh = T.wall, fy = T.deckY;
  if (T.ramp && !T.rampsIn) { const r = T.ramp, St = [70, 70, 72], Y = [214, 162, 38];   /* the equipment trailer's ramps, steel with yellow edges */
    for (const s of [-1, 1]) { extrudeXY(b, [[-L, fy], [-L - r.dx, fy - r.dx * r.slope], [-L - r.dx, fy - r.dx * r.slope - .05], [-L, fy - .08]], s * r.zc - r.hw, s * r.zc + r.hw, St, 10);
      for (const e of [-1, 1]) extrudeXY(b, [[-L, fy + .03], [-L - r.dx, fy - r.dx * r.slope + .02], [-L - r.dx, fy - r.dx * r.slope - .03], [-L, fy - .02]], s * r.zc + e * r.hw - .02, s * r.zc + e * r.hw + .02, Y, 1); } }
  mbBox(b, [0, fy - .06, 0], [L, .06, Wd], W, 41, { py: 'trailerdeck', ny: 'steel', px: 'steel', nx: 'steel', pz: 'steel', nz: 'steel' });
  for (const s of [-1, 1]) mbBox(b, [0, fy + wh / 2, s * (Wd - .03)], [L, wh / 2, .03], W, 41, { pz: 'trailer', nz: 'trailer', px: 'steel', nx: 'steel', py: 'steel', ny: 'steel' });
  if (T.equip) mbBox(b, [L - .05, fy + .5, 0], [.05, .5, Wd], [214, 162, 38], 1);   /* wheel stop / headboard at the front of the deck */
  if (!T.equip) mbBox(b, [L - .03, fy + wh / 2, 0], [.03, wh / 2, Wd], W, 41, { px: 'trailer', nx: 'trailer', py: 'steel', pz: 'steel', nz: 'steel' });
  if (!T.equip) mbBox(b, [-L + .03, fy + wh / 2, 0], [.03, wh / 2, Wd], W, 41, { px: 'trailer', nx: 'trailer', py: 'steel', pz: 'steel', nz: 'steel' });
  for (const s of [-1, 1]) mbPrism(b, [L - .1, fy - .1, s * (Wd - .2)], [L + T.tongue, T.hitchY, 0], .045, .045, [52, 50, 48], 10, 4);
  mbBox(b, [L + T.tongue, T.hitchY, 0], [.1, .05, .06], [50, 50, 50], 2);
  mbPrism(b, [L + T.tongue - .5, T.hitchY, .12], [L + T.tongue - .5, T.hitchY - .55, .12], .04, .04, [60, 60, 60], 10, 4);   // the jack
  for (const s of [-1, 1]) mbBox(b, [L - .02, fy + .2, s * Wd * .8], [.02, .04, .08], [255, 60, 40], 6), mbBox(b, [-L - .02, fy + .15, s * Wd * .8], [.02, .05, .09], [200, 30, 26], 6);
  for (const ax of T.axles) for (const s of [-1, 1]) { mbBox(b, [ax, fy + .12, s * (Wd + .14)], [T.wheelR + .1, .03, .17], [48, 46, 44], 10); mbBox(b, [ax, fy - .1, s * (Wd + .02)], [.12, .18, .04], [40, 38, 36], 10); }
  for (const ax of T.axles) mbPrism(b, [ax, T.wheelR * 1.0, -Wd - .1], [ax, T.wheelR * 1.0, Wd + .1], .04, .04, [40, 38, 36], 10, 4);
  return mbFinish(b); }

/* the truck: decode the baked meshes */
async function loadTruckMeshes() {
  if (typeof RACE !== 'undefined' && RACE.newTruck) return RACE.truckStyle === 'square' ? (() => { const sq = { lo: buildSquareTruck(), hi: buildSquareTruck(true), wheel: buildSquareWheel() }; let rl = null; try { rl = { lo: buildRallyTruck(), hi: buildRallyTruck(true), far: buildRallyTruck(false, true), wheel: buildRallyWheel() }; } catch (e) { console.warn('rally truck', e); } let hc = null; try { hc = { lo: buildHatchCar(), hi: buildHatchCar(true), far: buildHatchCar(false, true), wheel: rl ? rl.wheel : buildRallyWheel() }; } catch (e) { console.warn('hatch car', e); } return { body: sq.lo, wheel: sq.wheel, sq, rl, hc }; })() : { body: buildClassicTruck(), wheel: buildClassicWheel() };
  const dec = async (b64) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const ds = new DecompressionStream('gzip'); const buf = await new Response(new Blob([bin]).stream().pipeThrough(ds)).arrayBuffer(); return new DataView(buf); };
  const parse = (dv) => { const nv = dv.getUint32(0, true), ni = dv.getUint32(4, true), pos = new Float32Array(nv * 3), col = new Uint8Array(nv * 4), idx = new Uint16Array(ni); let o = 8;
    for (let i = 0; i < nv * 3; i++) { pos[i] = dv.getInt16(o, true) / 2000; o += 2; } for (let i = 0; i < nv * 4; i++) col[i] = dv.getUint8(o++); for (let i = 0; i < ni; i++) { idx[i] = dv.getUint16(o, true); o += 2; }
    return { pos, col, idx }; };
  /* the lighter copy of the truck (bake/trucklo.py) is used when it is in the build; the full model is kept beside it if both are */
  const one = async (D) => { const body = parse(await dec(D.body)), wheel = parse(await dec(D.wheel)); return { body: R.mesh(body.pos, body.col, null, body.idx), wheel: R.mesh(wheel.pos, wheel.col, null, wheel.idx) }; };
  const full = typeof TRUCK_DATA !== 'undefined' ? await one(TRUCK_DATA) : null, lo = typeof TRUCK_DATA_LO !== 'undefined' ? await one(TRUCK_DATA_LO) : null, m = lo || full; m.full = full; m.lo = lo;
  if (lo && TRUCK_DATA_LO.farBody) m.far = await one({ body: TRUCK_DATA_LO.farBody, wheel: TRUCK_DATA_LO.farWheel }); return m; }

/* the test lot: concrete slab, painted lanes and numbers, the bumps, height posts; the street lamp */
function buildLotMesh() { const b = MB(), W = [255, 255, 255], y = LOT.y, t = ATLAS.tiles.concrete;
  for (let i = LAMPS.length - 1; i >= 0; i--) if (LAMPS[i].street) LAMPS.splice(i, 1); for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].street) STATIC_BOXES.splice(i, 1);
  for (let x = LOT.x0; x < LOT.x1; x += 4) for (let z = LOT.z0; z < LOT.z1; z += 4) { const x1 = Math.min(x + 4, LOT.x1), z1 = Math.min(z + 4, LOT.z1);
    const ids = [[x, z], [x1, z], [x1, z1], [x, z1]].map(([a, c], k) => mbVert(b, [a, y, c], W, 21, [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]][k])); b.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]); }
  /* the slab's edge */
  mbBox(b, [(LOT.x0 + LOT.x1) / 2, y - .25, LOT.z0], [(LOT.x1 - LOT.x0) / 2, .25, .05], [110, 108, 100], 21); mbBox(b, [(LOT.x0 + LOT.x1) / 2, y - .25, LOT.z1], [(LOT.x1 - LOT.x0) / 2, .25, .05], [110, 108, 100], 21);
  mbBox(b, [LOT.x0, y - .25, (LOT.z0 + LOT.z1) / 2], [.05, .25, (LOT.z1 - LOT.z0) / 2], [110, 108, 100], 21); mbBox(b, [LOT.x1, y - .25, (LOT.z0 + LOT.z1) / 2], [.05, .25, (LOT.z1 - LOT.z0) / 2], [110, 108, 100], 21);
  const line = (x0, x1, z, w) => mbBox(b, [(x0 + x1) / 2, y + .004, z], [(x1 - x0) / 2, .004, w], [220, 216, 200], 13, { py: 'paint' });
  for (const L of LOT.lanes) { line(LOT.startX - 5, LOT.x1 - 4, L.z - LOT.laneW / 2, .08); line(LOT.startX - 5, LOT.x1 - 4, L.z + LOT.laneW / 2, .08); mbBox(b, [LOT.startX, y + .004, L.z], [.25, .004, LOT.laneW / 2 - .2], [220, 216, 200], 13, { py: 'paint' });
    for (let x = LOT.startX + 6; x < LOT.bumpX0 - 6; x += 6) mbBox(b, [x, y + .004, L.z], [1.2, .004, .06], [200, 190, 120], 13); }
  /* big painted lane numbers, a 3×5 pixel font */
  const FONT = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'] };
  LOT.lanes.forEach((L, i) => { const g = FONT[i + 1]; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '1') mbBox(b, [LOT.startX - 3 - r * .7, y + .004, L.z + (c - 1) * .7], [.33, .004, .33], [230, 226, 210], 13, { py: 'paint' }); });
  /* the bumps */
  for (const bp of LOT.bumps) { const n = bp.shape === 'curb' ? 4 : 10, pts = []; for (let k = 0; k <= n; k++) { const u = bp.len * k / n; pts.push([bp.x0 + u, y + bumpProfile(bp, bp.shape === 'curb' ? clamp(u, Math.min(.07, bp.len / 4), bp.len - Math.min(.07, bp.len / 4)) : u)]); }
    if (bp.shape === 'curb') { pts[0][1] = y; pts[n][1] = y; }
    const ht = ATLAS.tiles.hazard, col = [255, 255, 255];
    for (let k = 0; k < n; k++) { const [xa, ya] = pts[k], [xb, yb] = pts[k + 1]; const u0 = ht[0] + (ht[2] - ht[0]) * k / n, u1 = ht[0] + (ht[2] - ht[0]) * (k + 1) / n;
      const ids = [[xa, ya, bp.z0, u0, ht[1]], [xb, yb, bp.z0, u1, ht[1]], [xb, yb, bp.z1, u1, ht[3]], [xa, ya, bp.z1, u0, ht[3]]].map(([px, py, pz, uu, vv]) => mbVert(b, [px, py + .002, pz], col, 34, [uu, vv])); b.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
      for (const zz of [bp.z0, bp.z1]) { const s = [mbVert(b, [xa, y, zz], [150, 120, 40], 34), mbVert(b, [xb, y, zz], [150, 120, 40], 34), mbVert(b, [xb, yb, zz], [180, 146, 50], 34), mbVert(b, [xa, ya, zz], [180, 146, 50], 34)]; b.i.push(s[0], s[1], s[2], s[0], s[2], s[3]); } } }
  /* posts beside each set of bumps, banded with the set number */
  for (const p of LOT.posts) { mbBox(b, [p.x, y + .6, p.z], [.06, .6, .06], [210, 206, 196], 13); for (let k = 0; k < p.n; k++) mbBox(b, [p.x, y + 1.1 - k * .14, p.z], [.065, .04, .065], [200, 60, 30], 6); }
  /* the street lamp at the start of the lot, and its light */
  const lx = LOT.startX - 9, lz = LOT.z0 - 3, gy = groundH(lx, lz); LOT.lamp = [lx, gy, lz];
  mbPrism(b, [lx, gy, lz], [lx, gy + 5.6, lz], .09, .06, [70, 72, 74], 2, 6); mbPrism(b, [lx, gy + 5.5, lz], [lx + 1.3, gy + 5.75, lz], .05, .04, [70, 72, 74], 2, 4);
  mbBox(b, [lx + 1.35, gy + 5.68, lz], [.28, .07, .16], [50, 52, 54], 10); mbBox(b, [lx + 1.35, gy + 5.6, lz], [.2, .02, .11], [255, 255, 255], 38);
  LAMPS.push({ p: [lx + 1.35, gy + 5.45, lz], r: 13, col: [1, .86, .62], s: 1.25, bloom: 1, street: 1 });
  mbBox(b, [lx, gy + .3, lz], [.2, .3, .2], [80, 80, 80], 2);
  STATIC_BOXES.push({ c: [lx, gy + 3, lz], h: [.12, 3, .12], yaw: 0, street: 1 });
  return mbFinish(b); }

/* things lying about: rocks, stumps, fallen branches, tall weeds, wildflowers, fallen apples, hay bales and old farm junk.
   More of it the farther out you go; none on roads, yards or the test lot. */
function buildClutter() { const b = MB(), R5 = rng(31337); OBST.length = 0; OGRID.clear();
  const okAt = (x, z, gap) => { if (Math.abs(x) > 470 || Math.abs(z) > 470 || inLot(x, z) || roadDist(x, z)[0] < gap || inStripClearing(x, z) || (x > DIG.x0 - 3 && x < DIG.x0 + DIG.size + 3 && z > DIG.z0 - 3 && z < DIG.z0 + DIG.size + 3) || (x > HILL.x0 - 4 && z > HILL.z0 - 4 && z < HILL.z0 + HILL.size[1] + 4)) return false; for (const P of PLACES) if (Math.hypot(x - P.at[0], z - P.at[1]) < 26) return false; return true; };
  const rock = (x, z, s) => { const y = groundH(x, z), sh = .7 + R5() * .25, col = [96 * sh, 94 * sh, 88 * sh], ya = R5() * 6.28, rot = p => [p[0] * Math.cos(ya) + p[2] * Math.sin(ya), p[1], -p[0] * Math.sin(ya) + p[2] * Math.cos(ya)];
    mbBox(b, [x, y + s * .25, z], [s * (.6 + R5() * .4), s * .45, s * (.5 + R5() * .4)], col, 25, null, rot); mbBox(b, [x + (R5() - .5) * s * .4, y + s * .5, z + (R5() - .5) * s * .4], [s * .35, s * .3, s * .3], col.map(v => v * 1.1), 25, null, rot);
    if (s > .35) addObst({ x, z, y, r: s * .55, h: s * .7 }); };
  const stump = (x, z, s) => { const y = groundH(x, z); mbPrism(b, [x, y - .1, z], [x, y + s * .5, z], s * .32, s * .28, [62, 52, 42], 30, 6); mbPrism(b, [x, y + s * .5, z], [x, y + s * .52, z], s * .28, s * .2, [120, 100, 70], 32, 6);
    for (let k = 0; k < 3; k++) { const a = R5() * 6.28; mbPrism(b, [x, y + .05, z], [x + Math.cos(a) * s * .6, y - .05, z + Math.sin(a) * s * .6], s * .1, .02, [58, 48, 38], 30, 3); } addObst({ x, z, y, r: s * .3, h: s * .5 }); };
  const branch = (x, z, s) => { const a = R5() * 6.28, L = s * (1.5 + R5() * 2), x2 = x + Math.cos(a) * L, z2 = z + Math.sin(a) * L; mbPrism(b, [x, groundH(x, z) + .05, z], [x2, groundH(x2, z2) + .03, z2], s * .07, .01, [64, 56, 48], 30, 3);
    const mx = (x + x2) / 2, mz = (z + z2) / 2; mbPrism(b, [mx, groundH(mx, mz) + .05, mz], [mx + Math.cos(a + 1) * L * .4, groundH(mx, mz) + .2, mz + Math.sin(a + 1) * L * .4], s * .03, .005, [64, 56, 48], 30, 3); };
  const weeds = (x, z) => { const y = groundH(x, z), c = [70 + R5() * 20, 74 + R5() * 16, 40], h = .5 + R5() * .6; for (let k = 0; k < 6; k++) { const a = R5() * 6.28, rr = R5() * .25; const bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr;
      const i0 = mbVert(b, [bx - .03, y, bz], c, 26), i1 = mbVert(b, [bx + .03, y, bz + .02], c, 26), i2 = mbVert(b, [bx + Math.cos(a) * .15, y + h * (.7 + R5() * .3), bz + Math.sin(a) * .15], c.map(v => v * 1.3), 26); b.i.push(i0, i1, i2); } };
  const flowers = (x, z) => { const y = groundH(x, z), pal = [[200, 190, 90], [190, 120, 160], [210, 210, 200], [150, 120, 190]], c = pal[Math.floor(R5() * 4)];
    for (let k = 0; k < 5; k++) { const bx = x + (R5() - .5) * .6, bz = z + (R5() - .5) * .6, h = .15 + R5() * .2; mbPrism(b, [bx, y, bz], [bx, y + h, bz], .01, .01, [70, 90, 40], 26, 3); mbBox(b, [bx, y + h, bz], [.03, .02, .03], c, 26); } };
  /* scattered by how far out you are */
  for (let n = 0; n < 9000; n++) { const x = (R5() - .5) * 940, z = (R5() - .5) * 940, r = roughAt(x, z), gt = groundType(x, z), kind = R5(); if (!okAt(x, z, 3.5)) continue;
    if (gt === 4) { if (kind < .25) branch(x, z, .8 + R5() * .6); else if (kind < .35 && R5() < .5 + r) stump(x, z, .7 + R5() * .7); else if (kind < .45 && R5() < r) rock(x, z, .3 + R5() * .7 * r); continue; }
    if (gt === 5) { if (kind < .5) rock(x, z, .3 + R5() * .9); continue; }
    if (gt !== 0) continue;
    if (kind < .05 + r * .1) rock(x, z, .15 + R5() * (.25 + r * .8)); else if (kind < .08 + r * .05) stump(x, z, .5 + R5() * .5); else if (kind < .14) weeds(x, z); else if (kind < .18 && r < .5) flowers(x, z); else if (kind < .2) branch(x, z, .5); }
  /* fallen apples under the orchard trees */
  for (const T of TREES) if (T.kind === 'apple') { const n = Math.floor(R5() * 5); for (let k = 0; k < n; k++) { const a = R5() * 6.28, rr = .3 + R5() * 1.6, x = T.x + Math.cos(a) * rr, z = T.z + Math.sin(a) * rr, y = groundH(x, z);
      mbBox(b, [x, y + .03, z], [.035, .03, .035], [130 + R5() * 50, 30 + R5() * 20, 20], 31); } }
  /* hay bales and old farm junk round the farm */
  const farm = PLACES[0]; for (const [dx, dz, ya] of [[-14, 6, .2], [-15.2, 6.3, .25], [-14.5, 7.4, .1], [18, 10, 1.4], [18.6, 11.1, 1.3]]) { const x = farm.at[0] + dx, z = farm.at[1] + dz, y = groundH(x, z), rot = p => [p[0] * Math.cos(ya) + p[2] * Math.sin(ya), p[1], -p[0] * Math.sin(ya) + p[2] * Math.cos(ya)];
    mbBox(b, [x, y + .23, z], [.5, .23, .25], [255, 255, 255], 39, { px: 'hay', nx: 'hay', py: 'hay', ny: 'hay', pz: 'hay', nz: 'hay' }, rot); addObst({ x, z, y, r: .4, h: .46 }); }
  { const x = farm.at[0] - 20, z = farm.at[1] - 2, y = groundH(x, z); /* a rusted plough */ mbBox(b, [x, y + .35, z], [1.1, .06, .08], [110, 60, 30], 7); for (let k = 0; k < 4; k++) mbPrism(b, [x - .9 + k * .55, y + .35, z], [x - .9 + k * .55 + .3, y + .02, z + .25], .05, .03, [90, 50, 28], 7, 3); mbPrism(b, [x + 1.1, y + .35, z], [x + 2.4, y + .5, z], .04, .04, [100, 56, 30], 7, 4); addObst({ x, z, y, r: .9, h: .4 }); }
  for (let k = 0; k < 14; k++) { const x = -120 + k * 6.2 + R5(), z = 140 + Math.sin(k) * 2, y = groundH(x, z); if (!okAt(x, z, 3)) continue; mbBox(b, [x, y + .45 * (R5() * .5 + .5), z], [.07, .5 * (R5() * .5 + .5), .07], [82, 70, 56], 32, null, p => [p[0] + p[1] * (R5() - .5) * .3, p[1], p[2]]); }   /* an old fence line, half fallen */
  return mbFinish(b); }

/* tyre tracks: short dark strips the wheels press into soft ground (and muddy prints on the concrete), oldest dropped first */
const TRACKS = { max: 5000, n: 0, head: 0, seg: [], dirty: false };
function addTrack(a, b2, w, col) { const s = { a, b: b2, w, col }; if (TRACKS.seg.length < TRACKS.max) TRACKS.seg.push(s); else { TRACKS.seg[TRACKS.head] = s; TRACKS.head = (TRACKS.head + 1) % TRACKS.max; } TRACKS.dirty = true; }
function buildTrackMesh() { const b = MB(); for (const s of TRACKS.seg) { const d = V.sub(s.b, s.a), L = Math.hypot(d[0], d[2]) || 1, sx = -d[2] / L * s.w / 2, sz = d[0] / L * s.w / 2;
    const ids = [[s.a[0] - sx, s.a[2] - sz], [s.a[0] + sx, s.a[2] + sz], [s.b[0] + sx, s.b[2] + sz], [s.b[0] - sx, s.b[2] - sz]].map(([x, z]) => mbVert(b, [x, groundH(x, z) + .012, z], s.col, 21)); b.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); }
  if (MESH.tracks) { const gl = R.gl; gl.deleteVertexArray(MESH.tracks.vao); } MESH.tracks = b.i.length ? mbFinish(b) : null; TRACKS.dirty = false; }

/* the cab's inside, seen from the driver's seat: dashboard with two gauges, bench seat, floor, column; the wheel and needles move */
function buildCabMeshes() { const C = {wheelCenter:[.785, 1.33, -.4]}, dk = [44, 40, 36], vin = [96, 74, 56];
  const one = fn => { const b = MB(); fn(b); return mbFinish(b); };
  C.static = one(b => {
    mbBox(b, [1.12, 1.2, 0], [.14, .1, .9], dk, 10);                                                                      // dash
    /* the instrument cluster, recessed under a hood straight behind the steering wheel */
    mbBox(b, [1.03, 1.445, -.4], [.09, .02, .22], dk, 10); for (const z of [-.61, -.19]) mbBox(b, [1.03, 1.35, z], [.09, .11, .012], dk, 10);
    mbBox(b, [1.06, 1.35, -.4], [.07, .11, .2], [24, 22, 20], 10);
    mbBox(b, [.99, 1.345, -.495], [.004, .075, .075], [255, 255, 255], 10, { nx: 'speedo' }); mbBox(b, [.99, 1.345, -.305], [.004, .075, .075], [255, 255, 255], 10, { nx: 'tach' });
    mbBox(b, [1.05, 1.06, .3], [.12, .06, .3], [58, 54, 50], 10);                                                          // glovebox
    mbBox(b, [.15, .98, 0], [.24, .08, .86], vin, 35); mbBox(b, [-.07, 1.2, 0], [.06, .2, .86], vin, 35);                 // the bench seat
    for (let z = -.8; z <= .8; z += .2) mbBox(b, [.15, 1.065, z], [.24, .006, .004], [70, 54, 40], 35);
    mbBox(b, [.55, .76, 0], [.6, .02, .9], [34, 32, 30], 10);                                                              // floor
    mbPrism(b, [1.08, 1.15, -.4], C.wheelCenter, .035, .03, [36, 34, 32], 10, 6);                                         // steering column
    mbPrism(b, [.75, .8, .05], [.85, 1.08, .05], .02, .015, [50, 48, 46], 2, 4); mbBox(b, [.85, 1.1, .05], [.03, .03, .03], [30, 28, 26], 10);  // gear lever
    mbBox(b, [1.02, 1.45, 0], [.02, .015, .05], [40, 40, 40], 2); mbBox(b, [.99, 1.43, 0], [.01, .04, .09], [150, 160, 170], 2); });   // mirror
  C.wheel = one(b => { const r = .18; for (let k = 0; k < 14; k++) { const a0 = k / 14 * Math.PI * 2, a1 = (k + 1) / 14 * Math.PI * 2; mbPrism(b, [0, Math.cos(a0) * r, Math.sin(a0) * r], [0, Math.cos(a1) * r, Math.sin(a1) * r], .017, .017, [30, 28, 26], 10, 4); }
    for (const a of [Math.PI / 2, Math.PI * 1.5, Math.PI]) mbPrism(b, [0, 0, 0], [0, Math.cos(a) * r, Math.sin(a) * r], .012, .012, [60, 58, 54], 2, 3); mbBox(b, [0, 0, 0], [.02, .035, .06], [52, 50, 48], 2); blockText(b, 'RADU', [-.022, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], .0042, .004, [214, 210, 200], 10, 1.6); });
  C.needle = one(b => { mbPrism(b, [0, 0, 0], [0, .062, 0], .005, .002, [235, 90, 50], 37, 3); mbBox(b, [-.002, 0, 0], [.003, .008, .008], [40, 38, 36], 10); });
  C.glow = one(b => { for (const z of [-.495, -.305]) for (let k = 0; k < 12; k++) { const a0 = k / 12 * Math.PI * 2, a1 = (k + 1) / 12 * Math.PI * 2; mbPrism(b, [.985, 1.345 + Math.cos(a0) * .079, z + Math.sin(a0) * .079], [.985, 1.345 + Math.cos(a1) * .079, z + Math.sin(a1) * .079], .003, .003, [60, 50, 40], 37, 3); } });
  return C; }

/* wooden stake sides for the bed: posts in pockets along the rails, three boards on each side and across the back */
function buildStakeSides() { const b = MB(), post = [104, 74, 46], R = rng(42), board = () => { const k = .9 + R() * .2; return [158 * k, 116 * k, 72 * k]; };
  const y0 = 1.22, y1 = 1.88, xs = [-2.6, -1.98, -1.36, -.76, -.2];
  for (const s of [-1, 1]) { for (const x of xs) mbBox(b, [x, (y0 - .1 + y1) / 2, s * .95], [.035, (y1 - y0 + .1) / 2, .03], post, 12);
    for (const y of [1.32, 1.53, 1.74]) mbBox(b, [-1.4, y, s * .985], [1.24, .055, .015], board(), 12); }
  for (const z of [-.5, .5]) mbBox(b, [-2.65, (y0 - .1 + y1) / 2, z], [.03, (y1 - y0 + .1) / 2, .035], post, 12);
  for (const y of [1.32, 1.53, 1.74]) mbBox(b, [-2.685, y, 0], [.015, .055, 1.0], board(), 12);
  return mbFinish(b); }

/* ---------- a blocky 5×7 font for painted and stamped letters ---------- */
const FONT57 = { 'Ă': ['01010', '00100', '01110', '10001', '11111', '10001', '10001'], 'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'], 'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], 'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], 'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'], 'J': ['00111', '00010', '00010', '00010', '00010', '10010', '01100'], 'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], 'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], 'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], 'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], 'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], 'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], 'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'], 'W': ['10001', '10001', '10001', '10101', '10101', '10101', '01010'], 'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'], 'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], 'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'], '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'], '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'], S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'], I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'], U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], 2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'], 8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'] };
/* text as little blocks: o = middle of the text, u = along the text (left to right as read), v = up the letters, n = out of the surface */
/* MB_FLAT: lettering and logos are built as flat paint (one front-facing quad per run of pixels) instead of a little box per pixel.
   The racing game builds its trackside signs this way: the same picture from the road for a small fraction of the triangles. */
let MB_FLAT = false;
function blockText(b, str, o, u, v, n, px, depth, col, mat, gap = 1) { const w = str.length * 5 + (str.length - 1) * gap;
  if (MB_FLAT) { [...str].forEach((ch, ci) => { const g = FONT57[ch]; if (!g) return; for (let r = 0; r < 7; r++) { let c = 0; while (c < 5) { if (g[r][c] !== '1') { c++; continue; } let e = c; while (e + 1 < 5 && g[r][e + 1] === '1') e++;
        const cu = (ci * (5 + gap) + (c + e + 1) / 2 - w / 2) * px, cv = (3 - r) * px, hu = (e - c + 1) * px / 2, p = V.add(V.add(V.add(o, V.mul(u, cu)), V.mul(v, cv)), V.mul(n, depth));
        const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => mbVert(b, V.add(V.add(p, V.mul(u, a * hu)), V.mul(v, d * px / 2)), col, mat)); b.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); c = e + 1; } } }); return; }
  [...str].forEach((ch, ci) => { const g = FONT57[ch]; if (!g) return; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { if (g[r][c] !== '1') continue;
      const cu = (ci * (5 + gap) + c + .5 - w / 2) * px, cv = (3 - r) * px, p = V.add(V.add(V.add(o, V.mul(u, cu)), V.mul(v, cv)), V.mul(n, depth / 2));
      const h = [V.mul(u, px * .5), V.mul(v, px * .5), V.mul(n, depth / 2)], P = (a, b2, c2) => V.add(V.add(V.add(p, V.mul(h[0], a)), V.mul(h[1], b2)), V.mul(h[2], c2));
      const quad = (a, b2, c2, d) => { const i0 = mbVert(b, a, col, mat), i1 = mbVert(b, b2, col, mat), i2 = mbVert(b, c2, col, mat), i3 = mbVert(b, d, col, mat); b.i.push(i0, i1, i2, i0, i2, i3, i0, i2, i1, i0, i3, i2); };
      quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)); quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)); quad(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1));
      quad(P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1)); quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)); } }); }
/* RADU, Romanian Automotive Development Union, est. 1974: big letters and stripes down the bed sides, the way the old trucks did it */
function buildBrandDecals() { const b = MB(), Z = TRUCK_DECAL_Z, cream = [236, 228, 206];
  for (const sd of [-1, 1]) { const u = [sd, 0, 0], n = [0, 0, sd], v = [0, 1, 0];
    [[238, 196, 70], [226, 140, 46], [198, 72, 40]].forEach((c, i) => mbBox(b, [-1.96, 1.17 - i * .04, sd * (Z + .004)], [.7, .014, .004], c, 10));
    blockText(b, 'RADU', [-.88, 1.135, sd * (Z + .01)], u, v, n, .024, .006, [38, 34, 32], 10, 1.4); }
  /* the maker's name on the passenger side of the dash */
  const o = (y) => [.975, y, .42], u = [0, 0, 1], v = [0, 1, 0], n = [-1, 0, 0], gold = [214, 190, 130];
  blockText(b, 'RADU', o(1.268), u, v, n, .008, .003, gold, 10, 1.4);
  ['REUNIUNEA AUTOMOBILISTICĂ', 'PENTRU DEZVOLTAREA', 'UTILITARELOR', 'EST. 1974'].forEach((t, k) => blockText(b, t, o(1.222 - k * .032), u, v, n, .0036, .002, gold, 10, 1));
  return mbFinish(b); }
const TRUCK_DECAL_Z = 1.03;
/* RADU stamped across the tailgate */
function buildTailgateBadge() { const b = MB(); blockText(b, 'RADU', [-2.682, 1.0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], .042, .018, [44, 44, 46], 10, 1.6);
  blockText(b, 'EST. 1974', [-2.682, .9, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], .012, .01, [44, 44, 46], 10, 1); return mbFinish(b); }
/* the airstrips: asphalt with white paint, or mown grass with edge markers; windsocks */
function buildAirstrips() { const b = MB(), W = [236, 236, 228], R = rng(77);
  const pt = (A, s, o, up = .04) => { const x = A.a[0] + A.dir[0] * s - A.dir[1] * o, z = A.a[1] + A.dir[1] * s + A.dir[0] * o; return [x, groundH(x, z) + up, z]; };
  const rect = (A, s0, s1, o0, o1, col, mat, up) => { for (let s = s0; s < s1 - 1e-6; s += 6) { const e = Math.min(s1, s + 6), a = pt(A, s, o0, up), c = pt(A, e, o0, up), d = pt(A, e, o1, up), f = pt(A, s, o1, up);
      const i0 = mbVert(b, a, col, mat), i1 = mbVert(b, c, col, mat), i2 = mbVert(b, d, col, mat), i3 = mbVert(b, f, col, mat); b.i.push(i0, i2, i1, i0, i3, i2); } };
  for (const A of AIRSTRIPS) { const hw = A.w / 2;
    if (A.paved) { for (let s = 0; s < A.len; s += 12) { const k = .92 + R() * .12; rect(A, s, Math.min(A.len, s + 12), -hw, hw, [64 * k, 64 * k, 66 * k], 21, .04); }
      rect(A, 0, A.len, -hw + .4, -hw + 1, W, 21, .05); rect(A, 0, A.len, hw - 1, hw - .4, W, 21, .05);
      for (let s = 60; s < A.len - 60; s += 25) rect(A, s, s + 15, -.45, .45, W, 21, .05);
      for (const [s0, s1] of [[6, 36], [A.len - 36, A.len - 6]]) for (let k = 0; k < 8; k++) { const o = -hw + 1.8 + k * (A.w - 3.6) / 7.5; if (Math.abs(o) < 1.2) continue; rect(A, s0, s1, o, o + 1.1, W, 21, .05); } }
    else { rect(A, 0, A.len, -hw, hw, [118, 140, 64], 20, .03); for (let s = 0; s <= A.len; s += 40) for (const o of [-hw - .3, hw + .3]) { const p = pt(A, s, o, 0); mbBox(b, V.add(p, [0, .18, 0]), [.35, .18, .2], W, 12); } }
    /* runway numbers: the heading you fly along it, painted at the start of each end */
    const hdg = Math.round(((Math.atan2(A.dir[0], -A.dir[1]) * 180 / Math.PI + 360) % 360) / 10) || 36, num = h => String(h).padStart(2, '0'), other = (hdg + 18 - 1) % 36 + 1;
    for (const [s, h, sg] of [[50, hdg, 1], [A.len - 50, other, -1]]) { const p = pt(A, s, 0, A.paved ? .06 : .05), u = [A.dir[1] * sg, 0, -A.dir[0] * sg], v = [A.dir[0] * sg, 0, A.dir[1] * sg]; blockText(b, num(h), p, u, v, [0, 1, 0], 1.5, .02, W, 21, 1.2); }
    /* a windsock beside the middle */
    { const p = pt(A, A.len * .5, hw + 12, 0); mbPrism(b, p, V.add(p, [0, 5.5, 0]), .06, .05, [200, 200, 200], 2, 6); mbPrism(b, V.add(p, [0, 5.4, 0]), V.add(p, [1.8, 5.1, .4]), .38, .14, [236, 110, 40], 1, 8); } }
  return mbFinish(b); }
