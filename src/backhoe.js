/* ===== the backhoe loader and the dig site =====
   A mid-size backhoe loader at real scale (about 5.9 m long folded, 2.3 m wide, cab roof 3 m, 1.44 m rear tyres, 7.8 t).
   The ground at the dig site is a fine height grid (25 cm) that the buckets cut into and that dumped soil piles onto.
   Every moving part is a hydraulic joint: the sticks open valves, the rams move at a speed set by engine revs, and
   they slow when the bucket bites hard. The arm and the loader touch the world through points on the machine's own body,
   so pressing the bucket into the ground lifts the machine, and the legs can raise it off its wheels. */
DRIVE.hoe = false;
const DIG = { cx: -120, cz: 366, size: 40, cell: .25, n: 160, x0: -140, z0: 346, H: null, Bs: null, L: null, dirty: true, box: null, idle: 0, mesh: null, frame: 0 };
DIG.n1 = DIG.n + 1;
const inDig = (x, z) => x > DIG.x0 && x < DIG.x0 + DIG.size && z > DIG.z0 && z < DIG.z0 + DIG.size;
function digH(x, z) { const n1 = DIG.n1, fx = clamp((x - DIG.x0) / DIG.cell, 0, DIG.n - 1e-4), fz = clamp((z - DIG.z0) / DIG.cell, 0, DIG.n - 1e-4), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n1 + i, H = DIG.H;
  if (u + v < 1) return H[k] + (H[k + 1] - H[k]) * u + (H[k + n1] - H[k]) * v;
  return H[k + n1 + 1] + (H[k + n1] - H[k + n1 + 1]) * (1 - u) + (H[k + 1] - H[k + n1 + 1]) * (1 - v); }
/* the dig site takes over the ground heights inside its square; everywhere else is untouched */
const _groundH = groundH, _groundN = groundN, _groundType = groundType, _buildGround = buildGround;
groundH = (x, z) => DIG.H && inDig(x, z) ? digH(x, z) : _groundH(x, z);
groundN = (x, z) => { if (!(DIG.H && inDig(x, z))) return _groundN(x, z); const e = .15; return V.norm([digH(x - e, z) - digH(x + e, z), 2 * e, digH(x, z - e) - digH(x, z + e)]); };
groundType = (x, z) => DIG.H && inDig(x, z) ? 1 : _groundType(x, z);
buildGround = function () { _buildGround(); digSetup(); };
function digSetup() { const n1 = DIG.n1;
  if (!DIG.H) { DIG.H = new Float32Array(n1 * n1); DIG.Bs = new Float32Array(n1 * n1); DIG.L = new Uint8Array(n1 * n1);
    let s = 0, c = 0; for (let x = DIG.x0 + 6; x <= DIG.x0 + DIG.size - 6; x += 2) for (let z = DIG.z0 + 6; z <= DIG.z0 + DIG.size - 6; z += 2) { s += _groundH(x, z); c++; } const pad = s / c;
    for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const x = DIG.x0 + i * DIG.cell, z = DIG.z0 + j * DIG.cell, e = Math.min(i, j, DIG.n - i, DIG.n - j) * DIG.cell, t = smooth(clamp(e / 6, 0, 1)), k = j * n1 + i;
      DIG.H[k] = DIG.Bs[k] = lerp(_groundH(x, z), pad + (fbm(x * .15, z * .15, 2) - .5) * .1, t); } }
  /* the coarse ground under the site drops out of sight */
  const N = MAP.n; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell;
    if (x > DIG.x0 + .01 && x < DIG.x0 + DIG.size - .01 && z > DIG.z0 + .01 && z < DIG.z0 + DIG.size - .01) { const k = j * (N + 1) + i; HG[k] -= 8; GT[k] = 1; } }
  DIG.dirty = true; }
function digReset() { DIG.H.set(DIG.Bs); DIG.L.fill(0); DIG.box = null; DIG.dirty = true; if (HOE.bk) { HOE.bk.vol = 0; HOE.lbk.vol = 0; } say('The dig site is filled in.', 2); }
function digTouch(i0, j0, i1, j1) { const b = DIG.box; DIG.box = b ? [Math.min(b[0], i0), Math.min(b[1], j0), Math.max(b[2], i1), Math.max(b[3], j1)] : [i0, j0, i1, j1]; DIG.dirty = true; DIG.idle = 0; }
/* cut along a bucket's edge (world points A to B): the soil above the edge goes into the bucket, up to "room" (bank volume, m³).
   Solid ground is 4.6 m down: the bucket stops there. */
function digCut(A, Bp, rad, room) { const c = DIG.cell, n1 = DIG.n1, area = c * c, m = 10;
  const i0 = Math.max(m, Math.floor((Math.min(A[0], Bp[0]) - rad - DIG.x0) / c)), i1 = Math.min(DIG.n - m, Math.ceil((Math.max(A[0], Bp[0]) + rad - DIG.x0) / c));
  const j0 = Math.max(m, Math.floor((Math.min(A[2], Bp[2]) - rad - DIG.z0) / c)), j1 = Math.min(DIG.n - m, Math.ceil((Math.max(A[2], Bp[2]) + rad - DIG.z0) / c));
  if (i0 > i1 || j0 > j1) return 0;
  const dx = Bp[0] - A[0], dz = Bp[2] - A[2], L2 = dx * dx + dz * dz || 1e-9, hits = []; let tot = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = DIG.x0 + i * c, z = DIG.z0 + j * c, t = clamp(((x - A[0]) * dx + (z - A[2]) * dz) / L2, 0, 1);
    if (Math.hypot(x - (A[0] + dx * t), z - (A[2] + dz * t)) > rad) continue; const k = j * n1 + i, y = Math.max(A[1] + (Bp[1] - A[1]) * t, DIG.Bs[k] - 4.6), dh = DIG.H[k] - y;
    if (dh > 0) { hits.push(k, dh); tot += dh; } }
  if (!tot) return 0; const f = Math.min(1, room / (tot * area)); for (let q = 0; q < hits.length; q += 2) DIG.H[hits[q]] -= hits[q + 1] * f;
  digTouch(i0, j0, i1, j1); return tot * area * f; }
/* loose soil dropped at (x, z): a small heap that then slumps to its angle of repose */
function digAdd(x, z, vol) { if (!DIG.H || !inDig(x, z) || vol <= 0) return false; const c = DIG.cell, n1 = DIG.n1, area = c * c, ic = (x - DIG.x0) / c, jc = (z - DIG.z0) / c, r = 2;
  const i0 = Math.max(2, Math.floor(ic - r)), i1 = Math.min(DIG.n - 2, Math.ceil(ic + r)), j0 = Math.max(2, Math.floor(jc - r)), j1 = Math.min(DIG.n - 2, Math.ceil(jc + r)); let sw = 0; const ws = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d2 = (i - ic) ** 2 + (j - jc) ** 2; if (d2 > r * r) continue; const w = Math.exp(-d2 / 1.2); ws.push(j * n1 + i, w); sw += w; }
  if (!sw) return false; for (let q = 0; q < ws.length; q += 2) { DIG.H[ws[q]] += vol * ws[q + 1] / sw / area; DIG.L[ws[q]] = 1; } digTouch(i0, j0, i1, j1); return true; }
/* loose soil steeper than about 37° runs downhill; dug walls (not loose) stand */
function digSlump() { const bx = DIG.box; if (!bx) return; const n1 = DIG.n1, H = DIG.H, L = DIG.L, md = DIG.cell * .75;
  const i0 = Math.max(1, bx[0] - 1), j0 = Math.max(1, bx[1] - 1), i1 = Math.min(DIG.n - 1, bx[2] + 1), j1 = Math.min(DIG.n - 1, bx[3] + 1); let moved = 0;
  for (let it = 0; it < 3; it++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * n1 + i; if (!L[k]) continue;
    for (const o of [1, -1, n1, -n1]) { const d = H[k] - H[k + o] - md; if (d > .002) { const m = d * .3; H[k] -= m; H[k + o] += m; L[k + o] = 1; moved += m; } } }
  if (moved > 1e-4) { DIG.box = [i0, j0, i1, j1]; DIG.dirty = true; DIG.idle = 0; } else if (++DIG.idle > 20) DIG.box = null; }
/* the dig site's mesh: one vertex per grid point, rebuilt in place when the soil moves */
function digMeshInit() { const gl = R.gl, n1 = DIG.n1, N = n1 * n1; DIG.pos = new Float32Array(N * 3); DIG.col = new Uint8Array(N * 4);
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const k = j * n1 + i; DIG.pos[k * 3] = DIG.x0 + i * DIG.cell; DIG.pos[k * 3 + 2] = DIG.z0 + j * DIG.cell; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const mk = (data, loc, size, type, norm) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0); return b; };
  DIG.bp = mk(DIG.pos, 0, 3, gl.FLOAT, false); DIG.bc = mk(DIG.col, 1, 4, gl.UNSIGNED_BYTE, true); mk(new Float32Array(N * 2).fill(.999), 2, 2, gl.FLOAT, false);
  const idx = new Uint32Array(DIG.n * DIG.n * 6); let w = 0; for (let j = 0; j < DIG.n; j++) for (let i = 0; i < DIG.n; i++) { const k = j * n1 + i; idx[w++] = k; idx[w++] = k + n1; idx[w++] = k + 1; idx[w++] = k + n1 + 1; idx[w++] = k + 1; idx[w++] = k + n1; }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  DIG.mesh = { vao, n: idx.length, it: gl.UNSIGNED_INT, inst: 0 }; digMeshUpdate(); }
function digMeshUpdate() { const gl = R.gl, n1 = DIG.n1, H = DIG.H, c2 = 2 * DIG.cell, Ld = V.norm([.45, .8, .35]);
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const k = j * n1 + i, h = H[k]; DIG.pos[k * 3 + 1] = h;
    const hx = (i > 0 ? H[k - 1] : h) - (i < DIG.n ? H[k + 1] : h), hz = (j > 0 ? H[k - n1] : h) - (j < DIG.n ? H[k + n1] : h), n = V.norm([hx, c2, hz]);
    const dug = DIG.Bs[k] - h, nz = .9 + .2 * hash2(i * .71, j * 1.37); let c;
    if (DIG.L[k]) c = [138, 106, 72]; else if (dug > .04) { const t = clamp(dug / 2.5, 0, 1); c = [96 + 40 * t, 70 + 34 * t, 48 + 24 * t]; } else c = [98, 82, 60];
    const sh = (.5 + .5 * Math.max(0, V.dot(n, Ld))) * nz * (1 - .45 * clamp(dug / 1.4, 0, 1)) * (.75 + .25 * n[1] * n[1]); const o = k * 4; DIG.col[o] = Math.min(255, c[0] * sh); DIG.col[o + 1] = Math.min(255, c[1] * sh); DIG.col[o + 2] = Math.min(255, c[2] * sh); DIG.col[o + 3] = 21; }
  gl.bindBuffer(gl.ARRAY_BUFFER, DIG.bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, DIG.pos); gl.bindBuffer(gl.ARRAY_BUFFER, DIG.bc); gl.bufferSubData(gl.ARRAY_BUFFER, 0, DIG.col); }

/* ---------- the machine ---------- */
const HOE_K = { P0: [-2.15, 1.15, 0], bp: [.25, 0], L1: 2.6, L2: 2.1, L3: .97, LP: [-.35, 2.05, 0], LA: 2.75 };
const HOE_DRIVE = { F: 9000, P: 15000, vmax: 10.5, brake: 16000 };      // per wheel: most pull at the tyre (N), engine power share (W), top speed (m/s), brake force
const HOE = { body: null, com: [-.1, 1.05, 0], seat: 'drive', park: false, reverse: false, revT: 0, throttle: 0, brake: 0, steer: 0, speed: 0, rpm: 850, low: false, load: 0, stallH: 0, stallL: 0, legsT: 0,
  in: { steer: 0, hand: 0, c: { swing: 0, boom: 0, stick: 0, bucket: 0, lift: 0, tilt: 0 } },
  /* joint angles: swing (+ = toward the machine's right), boom lift, dipper fold (0 straight out), bucket curl, loader arms, loader bucket tilt, legs 0 up 1 down */
  j: { swing: { a: 0, v: 0, lo: -1.45, hi: 1.45, rate: .75 }, boom: { a: 1.45, v: 0, lo: -1.05, hi: 1.45, rate: .55 }, stick: { a: 2.85, v: 0, lo: .35, hi: 2.85, rate: .75 },
    bucket: { a: 2.45, v: 0, lo: -.65, hi: 2.6, rate: 1.3 }, lift: { a: -.62, v: 0, lo: -.78, hi: .95, rate: .45 }, tilt: { a: .05, v: 0, lo: -1.05, hi: .7, rate: .9 }, legs: { a: 0, v: 0, lo: 0, hi: 1, rate: .55 } },
  bk: { cap: .25, vol: 0, width: .6, acc: 0 }, lbk: { cap: .95, vol: 0, width: 2.3, acc: 0 }, wheels: [] };
function hoeKin() { const K = HOE_K, s = HOE.j.swing.a, d = [-Math.cos(s), 0, Math.sin(s)], wz = [-Math.sin(s), 0, -Math.cos(s)];
  const pl = (u, v) => [K.P0[0] + d[0] * u, K.P0[1] + v, K.P0[2] + d[2] * u];
  const a1 = HOE.j.boom.a, a2 = a1 - HOE.j.stick.a, a3 = a2 - HOE.j.bucket.a, bp = K.bp;
  const bt = [bp[0] + K.L1 * Math.cos(a1), bp[1] + K.L1 * Math.sin(a1)], st = [bt[0] + K.L2 * Math.cos(a2), bt[1] + K.L2 * Math.sin(a2)];
  const T2 = [Math.cos(a3), Math.sin(a3)], N2 = [Math.sin(a3), -Math.cos(a3)], T = [d[0] * T2[0], T2[1], d[2] * T2[0]], N = [d[0] * N2[0], N2[1], d[2] * N2[0]];
  const bpp = (t, n) => [st[0] + T2[0] * t + N2[0] * n, st[1] + T2[1] * t + N2[1] * n];
  return { d, wz, pl, a1, a2, a3, bp, bt, st, T, N, bpp, qp: Q.axis([0, 1, 0], Math.PI + s), P: (t, n, w) => { const p = pl(...bpp(t, n)); return [p[0] + wz[0] * w, p[1], p[2] + wz[2] * w]; } }; }
function loaderKin() { const K = HOE_K, la = HOE.j.lift.a, lb = HOE.j.tilt.a, tip = [K.LP[0] + Math.cos(la) * K.LA, K.LP[1] + Math.sin(la) * K.LA, 0], f = [Math.cos(lb), Math.sin(lb), 0], u = [-Math.sin(lb), Math.cos(lb), 0];
  return { la, lb, tip, f, u, P: (t, n, w) => [tip[0] + f[0] * t + u[0] * n, tip[1] + f[1] * t + u[1] * n, w], arm: (t, n, z) => [K.LP[0] + Math.cos(la) * t - Math.sin(la) * n, K.LP[1] + Math.sin(la) * t + Math.cos(la) * n, z] }; }
const hoeFoot = (s, a) => V.add(V.mul([-2.3, 1.0, s * 1.12], 1 - a), V.mul([-2.45, -.12, s * 1.55], a));
function initHoe() { const H = HOE, B = new Body(7800, [5.8, 2.4, 2.3]); B.com = H.com; B.mu = .9; B.e = .05; H.body = B; const L = p => V.sub(p, H.com);
  B.obbs = H.baseObbs = [{ c: L([-.2, .78, 0]), h: [2.05, .28, .45] }, { c: L([.85, 1.35, 0]), h: [1.05, .4, .56] }, { c: L([-1.06, 2.05, 0]), h: [.86, .95, 1.03] }, { c: L([-2.15, 1.15, 0]), h: [.3, .4, .55] }, { c: L([1.92, .46, 0]), h: [.16, .16, .8] }];
  H.basePts = []; for (const s of [-1, 1]) for (const p of [[-2.3, .55, .45], [1.85, .5, .45], [-1.92, 3, 1.05], [-.2, 3, 1.05], [1.9, 1.5, .55], [2.08, .3, .8], [-2.45, .75, .5], [-1.0, 1.5, 1.15], [1.2, 1.05, 1.1]]) H.basePts.push(L([p[0], p[1], p[2] * s]));
  H.wheels = []; for (const s of [-1, 1]) { H.wheels.push({ x: 1.2, y: .5, z: s * .95, r: .5, hw: .15, front: true, side: s, k: 3.0e5, c: 1.6e4, I: 14, d0: .05, w: 0, ang: 0, steer: 0 });
    H.wheels.push({ x: -1.0, y: .72, z: s * .92, r: .72, hw: .22, front: false, side: s, k: 4.2e5, c: 2.2e4, I: 45, d0: .055, w: 0, ang: 0, steer: 0 }); }
  placeHoe(DIG.cx - 8, DIG.cz, 0); MESH.hoe = buildHoeMeshes(); digMeshInit(); buildRockPile(); }
function placeHoe(x, z, yaw) { const B = HOE.body; B.q = Q.axis([0, 1, 0], yaw); B.v = [0, 0, 0]; B.w = [0, 0, 0]; B.x = V.add([x, groundH(x, z) + .05, z], Q.rot(B.q, HOE.com)); for (const w of HOE.wheels) w.w = 0; }
function rightHoe() { const B = HOE.body, f = B.dirW([1, 0, 0]), mp = V.sub(B.x, Q.rot(B.q, HOE.com)); HOE.j.legs.a = 0; HOE.legsT = 0; placeHoe(mp[0], mp[2], Math.atan2(-f[2], f[0])); HOE.body.x[1] += .6; say('Backhoe set upright.', 1.5); }

/* soil and a bucket edge: cut when the edge moves into the soil the way the bucket fills, push back otherwise (the contact points do that) */
/* the motion the bucket is trying to make (the machine's own motion plus the rams), before the soil pushes back */
function bucketSoil(bk, lines, mid, midL, Tw, Nw, Fbreak, B, dt) { const v = V.add(B.velAt(mid), bk.prevL ? B.dirW(V.mul(V.sub(midL, bk.prevL), 1 / dt)) : [0, 0, 0]); bk.prevL = midL;
  if (!DIG.H || !inDig(mid[0], mid[2])) { if (mid[1] < groundH(mid[0], mid[2]) - .04) HOE.hardT = 1; return 0; }
  let depth = 0; for (const [A, Bp] of lines) { const m = V.mul(V.add(A, Bp), .5); depth = Math.max(depth, digH(m[0], m[2]) - m[1]); } if (depth <= 0) return 0;
  const scoop = V.dot(v, Nw) + .6 * V.dot(v, Tw); if (scoop <= .004) return 0;
  /* the edge leads, the rest of the bucket follows through the cut: soil above any of these lines goes in (it swells by a quarter once dug) */
  for (const [A, Bp] of lines) { const room = bk.cap * 1.2 - bk.vol; if (room <= 0) break; bk.vol += digCut(A, Bp, .26, room / 1.25) * 1.25; }
  /* undug ground resists far more than a loose heap */
  const ci = clamp(Math.round((mid[0] - DIG.x0) / DIG.cell), 0, DIG.n), cj = clamp(Math.round((mid[2] - DIG.z0) / DIG.cell), 0, DIG.n), loose = DIG.L[cj * DIG.n1 + ci];
  const F = Math.min(depth, .45) * bk.width * (loose ? 22000 : 95000) * (bk.vol >= bk.cap * 1.15 ? 1.7 : 1), sp = V.len(v);
  if (sp > .01) B.imp(V.mul(v, -F * dt / sp), mid); return Math.min(1, F / Fbreak); }
/* the open side facing down: the soil pours out of the lip and lands straight below */
function bucketSpill(bk, hold, thr, lip, dt) { if (bk.vol <= 0) return; let out = 0; if (hold < thr) out = Math.min(bk.vol, (bk.cap * (thr - hold) * 3 + .03) * dt);
  if (bk.vol > bk.cap * 1.2) out += (bk.vol - bk.cap * 1.2) * .5; if (out <= 0) return; bk.vol -= out; digAdd(lip[0], lip[2], out); bk.acc += out;
  while (bk.acc > .003) { bk.acc -= .003; emit(V.add(lip, [(Math.random() - .5) * bk.width * .8, -.05, (Math.random() - .5) * bk.width * .8]), [(Math.random() - .5) * .4, -.6 - Math.random(), (Math.random() - .5) * .4], [112, 88, 60, 22], 2.5); } }

function stepHoe(dt) { const H = HOE, B = H.body, I = H.in, C = I.c, up = B.dirW([0, 1, 0]), fwd = B.dirW([1, 0, 0]), right = B.dirW([0, 0, 1]);
  const active = DRIVE.hoe, drive = active && H.seat === 'drive', dig = active && H.seat === 'dig';
  /* the engine: the governor brings the revs up when the hydraulics are working, and they sag when the bucket bites */
  const hyd = active ? Math.min(1, Math.abs(C.swing) + Math.abs(C.boom) + Math.abs(C.stick) + Math.abs(C.bucket) + Math.abs(C.lift) + Math.abs(C.tilt) + (Math.abs(H.j.legs.a - H.legsT) > .01 ? 1 : 0)) : 0;
  const tr = 850 + 1300 * Math.max(drive ? H.throttle : 0, hyd * .85, dig ? .3 : 0) - 380 * H.load; H.rpm += clamp(tr - H.rpm, -2200 * dt, 1500 * dt);
  const flow = clamp(.3 + .7 * (H.rpm - 850) / 1300, .3, 1);
  /* the rams */
  for (const k in H.j) { const j = H.j[k]; let c = C[k] || 0; if (k === 'legs') { const e = H.legsT - j.a; c = Math.abs(e) > .004 ? Math.sign(e) * Math.min(1, Math.abs(e) * 8) : 0; }
    const slow = k === 'lift' || k === 'tilt' ? H.stallL : k === 'legs' ? 0 : H.stallH, tv = c * j.rate * (k === 'legs' ? 1 : flow) * (1 - .85 * slow), acc = j.rate * (k === 'swing' ? 2.5 : 7);
    j.v += clamp(tv - j.v, -acc * dt, acc * dt); j.a += j.v * dt; if (j.a < j.lo) { j.a = j.lo; j.v = 0; } if (j.a > j.hi) { j.a = j.hi; j.v = 0; } }
  /* the wheels: stiff tyres, no springs; four-wheel drive through a torque converter; held still when parked or digging */
  const spd = V.dot(B.v, fwd); H.speed = spd; H.steer += clamp((drive ? I.steer : 0) * .6 - H.steer, -1.3 * dt, 1.3 * dt);
  const held = !drive || H.park || I.hand > .5, dir = H.reverse ? -1 : 1, thr = drive && !H.park ? H.throttle : 0, brk = drive ? Math.max(H.brake, thr < .05 ? .12 : 0) : 0;   /* off the throttle the torque converter drags it down */
  for (const w of H.wheels) { const mount = B.toW(V.sub([w.x, w.y + .1, w.z], H.com)), reach = .1 + w.r + w.d0; let tc = tyreContact(mount, up, fwd, right, reach, w.r, w.hw), other = null, sn = null;
    { const sf = hoeOnTrailer(mount, up, fwd, reach, w.r); if (sf && (!tc || sf.hit < tc.hit)) { tc = sf; other = sf.body; sn = sf.n; } } w.on = other;   /* the trailer's deck and ramps carry the wheel too */
    { const vw = Math.abs(w.w * w.r); w.w += thr * dir * Math.min(HOE_DRIVE.F, HOE_DRIVE.P / Math.max(vw, .5)) * clamp((HOE_DRIVE.vmax - vw) / 1.5, 0, 1) * w.r / w.I * dt; }   // strong pull at low speed, then limited by engine power
    const dw = brk * HOE_DRIVE.brake * w.r * dt / w.I; w.w = Math.abs(w.w) <= dw ? 0 : w.w - Math.sign(w.w) * dw;
    if (!tc) { w.contact = false; w.hub = V.sub(mount, V.mul(up, reach - w.r)); w.load = 0; w.slip = 0; w.vy = 0; w.slide = 0; w.comp = 0; if (held) w.w = 0; continue; }
    const comp = Math.max(0, reach - tc.hit), cv = (comp - (w.comp || 0)) / dt; w.comp = comp; w.contact = true; w.hub = V.sub(mount, V.mul(up, tc.hit - w.r));
    const F = Math.min(6e5, Math.max(0, w.k * comp + w.c * cv)); w.load = F; B.imp(V.mul(up, F * dt), w.hub); if (other) other.imp(V.mul(up, -F * dt), w.hub);
    const cp = tc.cp, n = sn || groundN(cp[0], cp[2], cp[1] + .05); w.gt = other ? 6 : groundType(cp[0], cp[2], cp[1] + .05); const mu = .95 * GRIP[w.gt] * (S.snow ? .55 : 1);
    const st = w.front ? H.steer : 0; w.steer = st; let fw = V.add(V.mul(fwd, Math.cos(st)), V.mul(right, Math.sin(st))); fw = V.norm(V.sub(fw, V.mul(n, V.dot(fw, n)))); const sd = V.cross(n, fw).map(v => -v);
    const ok = (d) => B.kAt(cp, d) + (other ? other.kAt(cp, d) : 0), vc = other ? V.sub(B.velAt(cp), other.velAt(cp)) : B.velAt(cp), vx = V.dot(vc, fw), vy = V.dot(vc, sd), kx = 1 / (ok(fw) + w.r * w.r / w.I), ky = 1 / ok(sd);
    let Jx; if (held) { Jx = -vx / ok(fw); w.w = 0; } else Jx = (w.w * w.r - vx) * kx;
    let Jy = -vy * ky * .9; const Jm = mu * F * dt, Jl = Math.hypot(Jx, Jy); w.slide = 0; if (Jl > Jm) { const k = Jm * .85 / Jl; Jx *= k; Jy *= k; w.slide = Jl / Math.max(Jm, 1) - 1; }
    if (!held) Jx -= Math.sign(vx) * Math.min(Math.abs(vx) * kx, F * dt * .02);
    { const J = V.add(V.mul(fw, Jx), V.mul(sd, Jy)); B.imp(J, cp); if (other) other.imp(V.mul(J, -1), cp); } if (!held) w.w -= Jx * w.r / w.I; w.slip = w.w * w.r - vx; w.vx = vx; w.vy = vy; }
  if (!held) { let s = 0, n = 0; for (const w of H.wheels) if (w.contact) { s += w.w * w.r; n++; } if (n) for (const w of H.wheels) w.w = s / n / w.r; }
  for (const w of H.wheels) w.ang += w.w * dt;
  /* the buckets and the soil */
  const W = p => B.toW(V.sub(p, H.com)), K = hoeKin(), LK = loaderKin(); H.hardT = 0;
  { const Tw = B.dirW(K.T), Nw = B.dirW(K.N), midL = K.P(.97, .02, 0), mid = W(midL); H.stallH = bucketSoil(H.bk, [[1.12, .02], [.97, .02], [.9, -.12], [.68, -.32], [.38, -.38]].map(([t, n]) => [W(K.P(t, n, -.27)), W(K.P(t, n, .27))]), mid, midL, Tw, Nw, 60000, B, dt);
    const top = W(K.P(.12, .3, 0)); bucketSpill(H.bk, Nw[1], -.2, mid[1] < top[1] ? mid : top, dt);
    if (H.bk.vol > 0) B.imp([0, -H.bk.vol * 1350 * GRAV * dt, 0], W(K.P(.5, -.15, 0))); }
  { const Tw = B.dirW(LK.f), Nw = V.norm(V.add(V.mul(Tw, .45), V.mul(B.dirW(LK.u), .9))), midL = LK.P(.98, -.3, 0), mid = W(midL);
    H.stallL = bucketSoil(H.lbk, [[1.2, -.3], [.98, -.3], [.45, -.36], [0, -.28]].map(([t, n]) => [W(LK.P(t, n, -1.1)), W(LK.P(t, n, 1.1))]), mid, midL, Tw, Nw, 70000, B, dt); bucketSpill(H.lbk, Nw[1], .35, mid, dt);
    if (H.lbk.vol > 0) B.imp([0, -H.lbk.vol * 1350 * GRAV * dt, 0], W(LK.P(.45, -.1, 0))); }
  H.load = Math.max(H.stallH, H.stallL);
  /* where the arm, the buckets and the legs can touch things */
  /* the buckets meet the ground through points (gpts) and rocks and boxes through their plates (below) */
  const pts = H.basePts.slice(), gp = [], add = p => pts.push(V.sub(p, H.com)), addG = p => gp.push(V.sub(p, H.com));
  for (const w of [-.26, 0, .26]) for (const [t, n] of [[.97, .02], [.9, -.12], [.68, -.32], [.38, -.38], [.1, -.27]]) addG(K.P(t, n, w));
  add(K.pl(...K.st)); add(K.pl((K.bt[0] + K.st[0]) / 2, (K.bt[1] + K.st[1]) / 2)); add(K.pl(...K.bt)); add(K.pl((K.bt[0] + K.bp[0]) / 2, (K.bt[1] + K.bp[1]) / 2));
  for (const w of [-1.12, -.56, 0, .56, 1.12]) addG(LK.P(.98, -.3, w)); for (const w of [-1.1, 0, 1.1]) { addG(LK.P(.45, -.36, w)); addG(LK.P(0, -.28, w)); addG(LK.P(-.08, .55, w)); }
  /* the buckets are solid: plates (oriented boxes) that rocks and boxes rest on */
  /* each bucket's frame (in the machine's frame) now and a step ago: a plate's surface moves at the speed the rams move it */
  const qb = Q.mul(Q.mul(K.qp, Q.axis([0, 0, 1], K.a3)), Q.axis([1, 0, 0], Math.PI)), ql = Q.axis([0, 0, 1], LK.lb);
  const frH = { o: K.P(0, 0, 0), q: qb }, frL = { o: LK.P(0, 0, 0), q: ql }, pvH = H.frH || frH, pvL = H.frL || frL; H.frH = frH; H.frL = frL;
  const svOf = (fr, pv) => p => { const l = V.add(B.toL(p), H.com), lb = Q.rot(Q.inv(fr.q), V.sub(l, fr.o)), was = V.add(pv.o, Q.rot(pv.q, lb)); return B.dirW(V.mul(V.sub(l, was), 1 / dt)); };
  const svH = svOf(frH, pvH), svL = svOf(frL, pvL);
  /* the buckets are solid: thick plates (their inside face is the bucket's inside) that rocks and boxes rest on */
  const obbs = H.baseObbs.slice(), plate = (P, q0, segs, hw, th, sv) => { for (let k = 0; k < segs.length - 1; k++) { const a = segs[k], b = segs[k + 1], dt2 = b[0] - a[0], dn = b[1] - a[1], L = Math.hypot(dt2, dn), o = [dn / L * th, -dt2 / L * th];
      obbs.push({ c: V.sub(P((a[0] + b[0]) / 2 + o[0], (a[1] + b[1]) / 2 + o[1], 0), H.com), q: Q.mul(q0, Q.axis([0, 0, 1], Math.atan2(dn, dt2))), h: [L / 2 + .03, th, hw + .12], mu: .6, sv }); } };
  plate(K.P, qb, [[-.02, .06], [0, 0], [.12, -.27], [.38, -.38], [.68, -.32], [.9, -.12], [.98, .03]], .3, .16, svH);
  for (const s of [-1, 1]) obbs.push({ c: V.sub(K.P(.5, -.05, s * .45), H.com), q: qb, h: [.5, .34, .15], mu: .6, sv: svH });
  plate(LK.P, ql, [[-.08, .58], [-.1, .1], [0, -.28], [.45, -.36], [.98, -.3]], 1.15, .18, svL);
  for (const s of [-1, 1]) obbs.push({ c: V.sub(LK.P(.42, .08, s * 1.32), H.com), q: ql, h: [.58, .42, .18], mu: .6, sv: svL });
  B.obbs = obbs;
  B.pts = pts; B.gpts = gp; B.spheres = [-1, 1].map(s => ({ c: V.sub(hoeFoot(s, H.j.legs.a), H.com), r: .2, mu: 2.5 })); }

/* ---------- getting in and out, controls ---------- */
const nearHoe = () => HOE.body && V.len(V.sub(HOE.body.x, TRUCK.body.x)) < 8 && Math.abs(TRUCK.speed) < 1.5;
function enterHoe(force) { if (!HOE.body) return; if (!force && !nearHoe()) { say('Drive up to the backhoe first.', 2); return; }
  DRIVE.hoe = true; HOE.seat = 'drive'; HOE.park = false; HOE.reverse = false; CAM.oyaw = 0;
  say('In the backhoe. ' + keyName('load') + ' / Square: turn the seat round to dig · ' + keyName('legs') + ' / Triangle: legs · ' + keyName('hitch') + ': get out · ' + keyName('switchVeh') + ' / Circle: switch vehicle', 5); }
function leaveHoe() { DRIVE.hoe = false; CAM.oyaw = 0; for (const k in HOE.in.c) HOE.in.c[k] = 0; say('Back in the truck.', 1.5); }
function swapSeat() { HOE.seat = HOE.seat === 'drive' ? 'dig' : 'drive'; CAM.oyaw = HOE.seat === 'dig' ? .6 : 0; CAM.opitch = 0;
  say(HOE.seat === 'dig' ? 'Digging seat (' + (S.hoePattern || 'SAE (backhoe)') + '). Left stick: swing and ' + ((S.hoePattern || '').startsWith('ISO') ? 'dipper' : 'boom') + ' · right stick: ' + ((S.hoePattern || '').startsWith('ISO') ? 'boom' : 'dipper') + ' and bucket' : 'Driving seat. Hold L1 and use the right stick (or I J K L) for the loader.', 4); }
function hoePress(ids) { const out = [], legs = ids.includes('legs');
  for (const id of ids) { if (id === 'legs') { HOE.legsT = HOE.legsT > .5 ? 0 : 1; say(HOE.legsT ? 'Legs down' : 'Legs up', 1); }
    else if (id === 'load') swapSeat(); else if (id === 'hitch' && hitchKeyDown()) leaveHoe(); else if (id === 'reset') rightHoe();
    else if (id === 'park') { HOE.park = !HOE.park; say(HOE.park ? 'Park' : 'Drive', 1); }
    else if (id === 'camera' && legs) continue; else if (['camera', 'map', 'panel', 'pause', 'telemetry'].includes(id)) out.push(id); }
  return out; }
function hoeControls(dt, pad, thr, brk, steer, hand) { if (!DRIVE.hoe) return; const H = HOE, T = TRUCK, C = H.in.c;
  T.throttle = 0; T.brake = 1; T.hand = 1; T.steerIn = 0;
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [], gp = pads.find(p => p), dz = v => Math.abs(v) < .15 ? 0 : (v - Math.sign(v) * .15) / .85, key = c => KEYS.has(c) ? 1 : 0;
  let lx = gp ? dz(gp.axes[0] || 0) : 0, ly = gp ? dz(gp.axes[1] || 0) : 0, rx = gp ? dz(gp.axes[2] || 0) : 0, ry = gp ? dz(gp.axes[3] || 0) : 0; const l1 = !!(gp && gp.buttons[4] && gp.buttons[4].value > .5);
  const kx = key('KeyL') - key('KeyJ'), ky = key('KeyK') - key('KeyI'); for (const n in C) C[n] = 0;
  if (H.seat === 'dig') { lx = clamp(lx + key('KeyD') - key('KeyA'), -1, 1); ly = clamp(ly + key('KeyS') - key('KeyW'), -1, 1); rx = clamp(rx + kx, -1, 1); ry = clamp(ry + ky, -1, 1);
    const iso = (S.hoePattern || '').startsWith('ISO'); C.swing = -lx; C.boom = iso ? ry : ly; C.stick = iso ? ly : ry; C.bucket = -rx;
    CAM.stick = [0, 0]; H.throttle = 0; H.brake = 0; H.in.steer = 0; H.in.hand = 0; return; }
  if (l1) { CAM.stick = [0, 0]; } C.lift = clamp((l1 ? ry : 0) + ky, -1, 1); C.tilt = clamp(-((l1 ? rx : 0) + kx), -1, 1);
  if (!H.reverse) { if (brk > .2 && Math.abs(H.speed) < .8 && thr < .05) H.revT += dt; else H.revT = 0; if (H.revT > .25) { H.reverse = true; H.revT = 0; } }
  else if (thr > .1 && H.speed > -.5) H.reverse = false;
  if (H.reverse) { H.throttle = brk; H.brake = thr; } else { H.throttle = thr; H.brake = brk; } H.in.steer = steer; H.in.hand = hand; }
function hoeCamFocus() { if (DRIVE.hoe && HOE.body) { const H = HOE, B = H.body, dig = H.seat === 'dig', sg = dig ? -1 : 1, W = p => B.toW(V.sub(p, H.com));
    return { hoe: true, dig, B, mp: W([0, 0, 0]), f: V.mul(B.dirW([1, 0, 0]), sg), side: V.mul(B.dirW([0, 0, 1]), sg), speed: dig ? 0 : H.speed, thr: dig ? 0 : H.throttle, at: dig ? W([-4.0, 0, 0]) : W([0, 1.5, 0]), eye: W(dig ? [-1.2, 2.3, 0] : [-.95, 2.3, 0]), pitch: dig ? .32 : .05 }; }
  return null; }
function toDigSite() { const p = HOE.body.x; placeTruck(p[0] + 1, p[2] - 6, 0); say('At the dig site. Drive up to the backhoe and press ' + keyName('load') + ' (Square) to get in.', 4); }
function hoeFrame(dt) { trailerRampsSync(); if (!DIG.H) return; digSlump(); if (DIG.dirty && (DIG.frame++ % 3 === 0)) { digMeshUpdate(); DIG.dirty = false; }
  if (DRIVE.hoe && HOE.hardT && !HOE.hardSaid) { HOE.hardSaid = true; say('Too hard to dig here: the soft ground is at the dig site.', 2.5); } }
function hoeHud() { if (!DRIVE.hoe) return; const H = HOE, hh = Math.floor(CLOCK.t), mm = Math.floor((CLOCK.t - hh) * 60), lg = H.j.legs.a > .97 ? 'down' : H.j.legs.a < .03 ? 'up' : 'moving', dig = H.seat === 'dig';
  document.getElementById('hud').innerHTML = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · Backhoe · ${(Math.abs(H.speed) * 3.6).toFixed(0)} km/h · ${dig ? 'digging seat' : H.park ? 'P' : H.reverse ? 'R' : 'F'} · legs ${lg} · bucket ${Math.round(H.bk.vol / H.bk.cap * 100)}% · loader ${Math.round(H.lbk.vol / H.lbk.cap * 100)}%<br>` +
    `<span style="opacity:.6">${Math.round(H.rpm)} rpm · ${S.hoePattern || 'SAE (backhoe)'} · ${keyName('load')}/Square: ${dig ? 'driving seat' : 'digging seat'} · ${keyName('legs')}/Triangle: legs · ${keyName('hitch')}: get out · Circle: switch vehicle · ${dig ? 'sticks or W A S D + I J K L: dig' : 'L1 + right stick or I J K L: loader'}</span>`; }

/* ---------- drawing ---------- */
function buildHoeMeshes() { const Y = [214, 162, 38], K = [44, 42, 40], G = [92, 90, 86], GL = [130, 150, 160], CH = [205, 205, 200], LT = [235, 228, 200], DS = [62, 58, 52], DIRT = [118, 92, 64], M = {};
  { const b = MB();
    boxMM(b, [-2.2, .5, -.42], [1.7, 1.0, .42], K, 10); extrudeXY(b, [[-.2, .95], [1.9, .95], [1.9, 1.5], [1.65, 1.7], [-.2, 1.76]], -.56, .56, Y, 1);
    boxMM(b, [1.88, 1.0, -.46], [1.94, 1.45, .46], K, 10); boxMM(b, [1.75, .3, -.8], [2.08, .62, .8], K, 10); boxMM(b, [1.12, .42, -.9], [1.28, .58, .9], K, 10); boxMM(b, [-1.1, .62, -.96], [-.9, .82, .96], K, 10);
    for (const s of [-1, 1]) { const zz = (a, c) => s > 0 ? [a, c] : [-c, -a];
      { const [z0, z1] = zz(.68, 1.2); boxMM(b, [-1.78, 1.46, z0], [-.28, 1.52, z1], Y, 1); boxMM(b, [-1.78, 1.0, z0], [-1.72, 1.5, z1], Y, 1); }
      { const [z0, z1] = zz(.72, 1.12); boxMM(b, [.68, 1.04, z0], [1.72, 1.08, z1], Y, 1); }
      boxMM(b, [-.55, .95, s * 1.02 - .06], [-.15, 2.2, s * 1.02 + .06], Y, 1);
      { const [z0, z1] = zz(.95, 1.32); boxMM(b, [-2.48, .85, z0], [-2.12, 1.6, z1], Y, 1); }
      boxMM(b, [1.7, 1.5, s * .42 - .08], [1.92, 1.62, s * .42 + .08], LT, 4); boxMM(b, [-.24, 2.78, s * .7 - .1], [-.12, 2.9, s * .7 + .1], LT, 4); boxMM(b, [-2.04, 2.78, s * .7 - .1], [-1.92, 2.9, s * .7 + .1], LT, 4);
      { const [z0, z1] = zz(1.02, 1.22); boxMM(b, [-1.4, .62, z0], [-.95, .67, z1], K, 10); } }
    boxMM(b, [-1.92, 1.05, -1.02], [-.22, 1.15, 1.02], K, 10);
    for (const [x, z] of [[-1.9, -1.0], [-1.9, 1.0], [-.24, -1.0], [-.24, 1.0]]) boxMM(b, [x - .04, 1.1, z - .04], [x + .04, 2.9, z + .04], K, 10);
    boxMM(b, [-2.02, 2.88, -1.08], [-.14, 3.0, 1.08], Y, 1);
    boxMM(b, [-.26, 1.2, -.96], [-.23, 2.86, .96], GL, 3); boxMM(b, [-1.92, 1.5, -.96], [-1.89, 2.86, .96], GL, 3);
    for (const s of [-1, 1]) boxMM(b, [-1.86, 1.2, s * 1.0 - .015], [-.28, 2.86, s * 1.0 + .015], GL, 3);
    boxMM(b, [-1.25, 1.35, -.32], [-.8, 1.5, .32], K, 10); boxMM(b, [-1.12, 1.5, -.3], [-.93, 1.62, .3], K, 10);
    mbPrism(b, [-.42, 1.2, 0], [-.62, 1.85, 0], .04, .04, K, 10, 6); boxMM(b, [-.7, 1.82, -.2], [-.56, 1.9, .2], K, 10);
    for (const s of [-1, 1]) boxMM(b, [-1.7, 1.15, s * .42 - .07], [-1.5, 1.75, s * .42 + .07], K, 10);
    mbPrism(b, [1.25, 1.7, -.38], [1.25, 2.75, -.38], .06, .055, K, 10, 6);
    boxMM(b, [-2.6, .75, -.5], [-1.95, 1.5, .5], Y, 1);
    M.body = mbFinish(b); }
  { const b = MB(); boxMM(b, [-.18, -.42, -.3], [.4, .36, .3], Y, 1); mbPrism(b, [0, -.5, 0], [0, .48, 0], .11, .11, K, 10, 8); M.swing = mbFinish(b); }
  { const b = MB(); extrudeXY(b, [[-.12, -.17], [1.25, -.27], [2.6, -.14], [2.72, 0], [2.6, .13], [1.25, .25], [-.12, .17]], -.15, .15, Y, 1); mbPrism(b, [0, 0, -.2], [0, 0, .2], .09, .09, K, 10, 8); M.boom = mbFinish(b); }
  { const b = MB(); extrudeXY(b, [[-.32, .04], [-.27, .2], [.5, .13], [2.1, .09], [2.17, 0], [2.1, -.09], [0, -.13]], -.12, .12, Y, 1); mbPrism(b, [0, 0, -.17], [0, 0, .17], .08, .08, K, 10, 8); M.stick = mbFinish(b); }
  { const b = MB(), prof = [[0, 0], [.12, -.27], [.38, -.38], [.68, -.32], [.9, -.12], [.98, .03], [.55, .16], [.12, .3]], BC = [[-.02, .06], [0, 0], [.12, -.27], [.38, -.38], [.68, -.32], [.9, -.12], [.98, .03]];
    extrudeXY(b, prof, .28, .31, Y, 1); extrudeXY(b, prof, -.31, -.28, Y, 1);
    for (let k = 0; k < BC.length - 1; k++) { const a = BC[k], c = BC[k + 1]; quad4(b, [a[0], a[1], -.29], [c[0], c[1], -.29], [c[0], c[1], .29], [a[0], a[1], .29], DS, 10); quad4(b, [a[0], a[1], .29], [c[0], c[1], .29], [c[0], c[1], -.29], [a[0], a[1], -.29], DS, 10); }
    for (const z of [-.22, -.075, .075, .22]) mbPrism(b, [.95, .01, z], [1.07, -.01, z], .035, .012, K, 10, 4);
    boxMM(b, [-.08, -.06, -.16], [.12, .12, .16], Y, 1); M.bucket = mbFinish(b); }
  { const b = MB(); boxMM(b, [0, 0, -.27], [.72, .62, .27], DIRT, 21); M.soilH = mbFinish(b); }
  { const b = MB(); for (const s of [-1, 1]) extrudeXY(b, [[0, -.12], [1.3, -.17], [2.75, -.1], [2.82, 0], [2.75, .1], [1.3, .15], [0, .12]], s * 1.06 - .055, s * 1.06 + .055, Y, 1);
    boxMM(b, [1.3, -.1, -1.06], [1.48, .06, 1.06], Y, 1); M.larm = mbFinish(b); }
  { const b = MB(), prof = [[-.08, .58], [-.1, .1], [0, -.28], [.45, -.36], [.98, -.3], [.6, .1]], BC = [[-.08, .58], [-.1, .1], [0, -.28], [.45, -.36], [.98, -.3]];
    extrudeXY(b, prof, 1.12, 1.16, Y, 1); extrudeXY(b, prof, -1.16, -1.12, Y, 1);
    for (let k = 0; k < BC.length - 1; k++) { const a = BC[k], c = BC[k + 1]; quad4(b, [a[0], a[1], -1.14], [c[0], c[1], -1.14], [c[0], c[1], 1.14], [a[0], a[1], 1.14], Y, 1); quad4(b, [a[0], a[1], 1.14], [c[0], c[1], 1.14], [c[0], c[1], -1.14], [a[0], a[1], -1.14], Y, 1); }
    boxMM(b, [.88, -.35, -1.15], [1.0, -.28, 1.15], G, 10); for (const s of [-1, 1]) boxMM(b, [-.18, -.05, s * .95 - .06], [.05, .5, s * .95 + .06], Y, 1); M.lbucket = mbFinish(b); }
  { const b = MB(); boxMM(b, [0, 0, -1.1], [.85, .75, 1.1], DIRT, 21); M.soilL = mbFinish(b); }
  { const b = MB(); mbPrism(b, [0, 0, 0], [1, 0, 0], .075, .075, Y, 1, 8); M.barrel = mbFinish(b); }
  { const b = MB(); mbPrism(b, [0, 0, 0], [1, 0, 0], .04, .04, CH, 2, 8); M.rod = mbFinish(b); }
  { const b = MB(); boxMM(b, [0, -.08, -.08], [1, .08, .08], Y, 1); M.leg = mbFinish(b); }
  { const b = MB(); boxMM(b, [-.22, -.05, -.22], [.22, .05, .22], K, 10); M.foot = mbFinish(b); }
  return M; }
/* the parts, drawn through dr(mesh, matrix); wheel(on) switches the tyre shading in the main pass */
function hoeParts(dr, wheel) { const H = HOE, B = H.body, M = MESH.hoe; if (!B || !M) return; const W = p => B.toW(V.sub(p, H.com)), mq = q => Q.mul(B.q, q), K = hoeKin(), LK = loaderKin();
  dr(M.body, M4.trs(W([0, 0, 0]), B.q));
  dr(M.swing, M4.trs(W(K.pl(0, 0)), mq(K.qp)));
  dr(M.boom, M4.trs(W(K.pl(...K.bp)), mq(Q.mul(K.qp, Q.axis([0, 0, 1], K.a1)))));
  dr(M.stick, M4.trs(W(K.pl(...K.bt)), mq(Q.mul(K.qp, Q.axis([0, 0, 1], K.a2)))));
  const qb = mq(Q.mul(Q.mul(K.qp, Q.axis([0, 0, 1], K.a3)), Q.axis([1, 0, 0], Math.PI))); dr(M.bucket, M4.trs(W(K.pl(...K.st)), qb));
  if (H.bk.vol > .005) dr(M.soilH, M4.trs(W(K.P(.18, -.34, 0)), qb, [1, Math.min(1.2, H.bk.vol / H.bk.cap), 1]));
  const cyl = (a, b, bl) => { const d = V.sub(b, a), L = V.len(d); if (L < .05) return; const q = qFromTo([1, 0, 0], V.mul(d, 1 / L)); dr(M.rod, M4.trs(a, q, [L, 1, 1])); dr(M.barrel, M4.trs(a, q, [Math.min(L * .9, bl), 1, 1])); };
  const sp = (o, a, u, v) => [o[0] + Math.cos(a) * u - Math.sin(a) * v, o[1] + Math.sin(a) * u + Math.cos(a) * v], P2 = uv => W(K.pl(uv[0], uv[1]));
  cyl(P2([.08, -.38]), P2(sp(K.bp, K.a1, 1.0, -.27)), 1.0); cyl(P2(sp(K.bp, K.a1, .75, .24)), P2(sp(K.bt, K.a2, -.3, .17)), 1.1); cyl(P2(sp(K.bt, K.a2, .2, .13)), P2(K.bpp(-.02, .12)), .9);
  const lq = mq(Q.axis([0, 0, 1], LK.la)), lbq = mq(Q.axis([0, 0, 1], LK.lb)); dr(M.larm, M4.trs(W(HOE_K.LP), lq)); dr(M.lbucket, M4.trs(W(LK.tip), lbq));
  if (H.lbk.vol > .01) dr(M.soilL, M4.trs(W(LK.P(.03, -.34, 0)), lbq, [1, Math.min(1.2, H.lbk.vol / H.lbk.cap), 1]));
  for (const s of [-1, 1]) { cyl(W([-.3, 1.1, s * 1.15]), W(LK.arm(1.25, -.13, s * 1.15)), .9); cyl(W(LK.arm(1.0, .16, s * .95)), W(LK.P(-.06, .45, s * .95)), .8);
    const top = W([-2.3, 1.45, s * 1.13]), ft = W(hoeFoot(s, H.j.legs.a)), d = V.sub(ft, top), L = V.len(d); if (L > .05) dr(M.leg, M4.trs(top, qFromTo([1, 0, 0], V.mul(d, 1 / L)), [L, 1, 1])); dr(M.foot, M4.trs(V.sub(ft, B.dirW([0, .15, 0])), B.q)); }
  wheel(1); for (const w of H.wheels) { if (!w.hub) continue; const sc = w.r / .46, q = Q.mul(Q.mul(B.q, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang)); dr(MESH.truck.wheel, M4.trs(w.hub, q, [sc, sc, w.hw / .16 * (w.side > 0 ? 1 : -1)])); } wheel(0); }
function drawHoe(gl, U, draw) { if (!HOE.body) return; const cab = S.camMode === 'cab' && DRIVE.hoe; let first = true;
  hoeParts((m, M) => { if (first) { gl.uniform1f(U.uSeeThrough, cab ? 1 : 0); draw(m, U, M); gl.uniform1f(U.uSeeThrough, 0); first = false; } else draw(m, U, M); }, on => gl.uniform1f(U.uIsWheel, on)); }

/* ---------- the rock pile: low-poly rocks from mirror size to boulders as big as the backhoe's rear tyre ----------
   Each rock is a rigid body: its own corners touch the world, and a box inside it stops other things' corners. */
FRICTION_TYPES.rock = .75;
const ROCK_COLS = [[150, 147, 140], [100, 100, 98], [176, 138, 122], [196, 164, 116], [74, 72, 70], [160, 98, 70], [120, 132, 146], [222, 218, 206], [138, 126, 108], [182, 120, 92], [110, 122, 98]];
/* a convex hull by brute force (small point sets only) */
function hull3(P) { const F = [], n = P.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) { const nr = V.cross(V.sub(P[j], P[i]), V.sub(P[k], P[i])); if (V.len(nr) < 1e-9) continue; let pos = 0, neg = 0;
    for (let m = 0; m < n && !(pos && neg); m++) { const d = V.dot(nr, V.sub(P[m], P[i])); if (d > 1e-7) pos++; else if (d < -1e-7) neg++; }
    if (pos && neg) continue; F.push(pos ? [i, k, j] : [i, j, k]); } return F; }
/* a block with its corners knocked off at random: flat faces, shaded into its colour; unit size (scaled by the rock's size when drawn).
   Its corner points are also what it touches things with. */
function rockShape(seed, col) { const R = rng(seed), b = MB(), Ld = V.norm([.4, .85, .3]), P = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const c = .25 + R() * .4, j = () => (R() - .5) * .08;
    P.push([sx * (1 - c) + j(), sy + j(), sz + j()], [sx + j(), sy * (1 - c) + j(), sz + j()], [sx + j(), sy + j(), sz * (1 - c) + j()]); }
  const vs = P.map(p => V.mul(p, .5));
  for (const [a, c, d] of hull3(vs)) { const A = vs[a], C = vs[c], D = vs[d], n = V.norm(V.cross(V.sub(C, A), V.sub(D, A))), sh = (.62 + .38 * Math.max(0, V.dot(n, Ld))) * (.92 + R() * .16);
    const cc = col.map(x => Math.min(255, x * sh)); for (const p of [A, C, D]) mbVert(b, p, cc, 30); b.i.push(b.p.length / 3 - 3, b.p.length / 3 - 2, b.p.length / 3 - 1); }
  return { mesh: mbFinish(b), pts: vs }; }
function makeRock(pos, size, seed) { const R = rng(seed * 13 + 5), base = ROCK_COLS[Math.floor(R() * ROCK_COLS.length)], col = base.map(x => x * (.92 + R() * .16)), sh = rockShape(seed, col);
  const kg = Math.round(size[0] * size[1] * size[2] * .78 * 2650);
  const B = new Body(kg, size); B.q = Q.mul(Q.axis([0, 1, 0], R() * 6.28), Q.axis(V.norm([R() - .5, 0, R() - .5]), (R() - .5) * .3)); B.x = pos.slice();
  const c = { id: CARGO_ID++, type: 'rock', body: B, size, kg, fType: 'rock', friction: 100, bounce: 20, slideDamp: 100, spinDamp: 100, fragility: 0, damage: 0, state: 'ground', mesh: sh.mesh, rockPts: sh.pts };
  B.cargo = c; setCargo(c); CARGO.push(c); return c; }
const _setCargo = setCargo;
setCargo = function (c) { if (c.type !== 'rock') return _setCargo(c); const B = c.body; B.setMass(c.kg, c.size);
  B.mu = FRICTION_TYPES.rock * c.friction / 100; B.e = c.bounce / 500 * .8; B.ld = .1 * c.slideDamp / 100; B.ad = .4 * c.spinDamp / 100;
  B.pts = c.rockPts.map(p => [p[0] * c.size[0], p[1] * c.size[1], p[2] * c.size[2]]); B.obbs = [{ c: [0, 0, 0], h: c.size.map(v => v * .47) }]; };
const ROCKS = { at: null };
function buildRockPile() { for (let i = CARGO.length - 1; i >= 0; i--) if (CARGO[i].type === 'rock') CARGO.splice(i, 1);
  const P = ROCKS.at = [DIG.cx + 9, DIG.cz + 9], R = rng(777), ds = [1.42, 1.3, 1.15];
  for (let k = 0; k < 9; k++) ds.push(.6 + R() * .35); for (let k = 0; k < 20; k++) ds.push(.32 + R() * .23); for (let k = 0; k < 28; k++) ds.push(.17 + R() * .13);
  /* stack them as non-touching spheres around the bounding size of each rock, so they start apart and only drop a little into place */
  const placed = [];
  ds.forEach((d, n) => { const size = [d, d * (.55 + R() * .35), d * (.7 + R() * .35)], r = .5 * Math.hypot(size[0], size[1], size[2]) * .82; let best = null;
    for (let t = 0; t < 50; t++) { const a = R() * 6.28, rr = Math.sqrt(R()) * 2.6, x = P[0] + Math.cos(a) * rr, z = P[1] + Math.sin(a) * rr; let y = groundH(x, z) + size[1] / 2 + .02;
      for (const o of placed) { const dh = Math.hypot(o.x - x, o.z - z), rs = o.r + r + .02; if (dh < rs) y = Math.max(y, o.y + Math.sqrt(rs * rs - dh * dh)); }
      const sc = y + .45 * rr; if (!best || sc < best.s) best = { x, z, y, s: sc }; }
    makeRock([best.x, best.y, best.z], size, 101 + n); placed.push({ x: best.x, z: best.z, y: best.y, r }); }); }

/* sleeping rocks: no gravity, no ground contacts, infinite mass, until woken */
const ROCK_AWAKE = [];
function rockWake(c) { if (!c.sleep) return; c.sleep = false; c.calm = 0; c.ref = null; c.body.setMass(c.kg, c.size); c.body.v = [0, 0, 0]; c.body.w = [0, 0, 0]; }
function rockSleepNow(c) { const B = c.body; c.sleep = true; B.v = [0, 0, 0]; B.w = [0, 0, 0]; B.invM = 0; B.invIb = [0, 0, 0];
  B._wp = B.pts.map(p => B.toW(p)); B._ws = []; B.bound = 0; for (const p of B._wp) B.bound = Math.max(B.bound, V.len(V.sub(p, B.x))); }
function rockSleep(bodies, sleepers, dt) { ROCK_AWAKE.length = 0; ROCKS.t = (ROCKS.t || 0) + dt; const isRock = B => B && B.cargo && B.cargo.type === 'rock';
  /* touching the machine, a vehicle or a box keeps a rock awake; a hard push wakes a sleeper */
  const rr = [];
  for (const c of CONTACTS) { const A = c.A, B = c.B; if (isRock(A) && isRock(B)) rr.push(A.cargo, B.cargo);
    for (const [X, Y] of [[A, B], [B, A]]) { if (!isRock(X) || !Y) continue; const cx = X.cargo; if (!isRock(Y)) { cx.touch = true; cx.pushT = ROCKS.t; }
      if (!cx.sleep) continue;
      if (!isRock(Y) ? c.jn > cx.kg * GRAV * dt * .08 : !Y.cargo.sleep && ((ROCKS.t - (Y.cargo.pushT ?? -9) < .5 && c.jn > cx.kg * GRAV * dt * .3) || (V.len(Y.v) > .6 && c.jn > cx.kg * GRAV * dt * 1.5))) { rockWake(cx); if (isRock(Y) && ROCKS.t - (Y.cargo.pushT ?? -9) < .5) cx.pushT = ROCKS.t; } } }
  /* rocks resting on carried rocks are carried too (a load in a bed or a bucket never goes to sleep) */
  for (let it = 0; it < 4; it++) for (let k = 0; k < rr.length; k += 2) { const a = rr[k], b = rr[k + 1]; if (a.touch && !b.sleep) b.touch = true; if (b.touch && !a.sleep) a.touch = true; }
  for (const B of bodies) if (isRock(B) && (V.len(B.v) > .25 || V.len(B.w) > .8)) for (const S of sleepers) if (S.cargo.sleep && V.len(V.sub(S.x, B.x)) < S.bound + B.bound + .1) rockWake(S.cargo);
  /* every quarter second: a rock that has hardly moved is settled (even if it buzzes in place); one that has moved wakes its neighbours */
  for (const B of bodies) { if (!isRock(B)) continue; const c = B.cargo; ROCK_AWAKE.push(c); if (!c.ref) c.ref = { x: B.x.slice(), q: B.q.slice(), n: 0, touch: false };
    const r = c.ref; r.touch = r.touch || c.touch; c.touch = false; if (++r.n < 45) continue;
    const d = V.len(V.sub(B.x, r.x)), dq = 1 - Math.abs(r.q[0] * B.q[0] + r.q[1] * B.q[1] + r.q[2] * B.q[2] + r.q[3] * B.q[3]);
    if (d > .03) for (const S of sleepers) if (S.cargo.sleep && V.len(V.sub(S.x, B.x)) < S.bound + B.bound + .1) rockWake(S.cargo);
    c.calm = d < .015 && dq < .0008 && !r.touch ? (c.calm || 0) + 1 : 0; c.ref = { x: B.x.slice(), q: B.q.slice(), n: 0, touch: false }; if (c.calm >= 2) rockSleepNow(c); } }

/* ---------- the equipment trailer under the backhoe's wheels ---------- */
/* chains: once the truck is hitched and nobody is in the backhoe, it is chained down to the deck (sideways and fore-and-aft held, and it can't bounce up off it) */
function hoeChainUpdate() { const TB = TRAILER.body; if (!TB) { HOE.chain = null; return; }
  if (HOE.chain && (!TRAILER.hitched || DRIVE.hoe)) { HOE.chain = null; say(DRIVE.hoe ? 'Chains off the backhoe.' : 'Unhitched. Backhoe chains off.', 2); return; }
  if (!HOE.chain && TRAILER.hitched && !DRIVE.hoe && HOE.wheels.every(w => w.on)) { const B = HOE.body;
    HOE.chain = [[1.4, .45, 0], [-1.6, .45, 0]].map(p => { const lp = V.sub(p, HOE.com); return { lp, tl: TB.toL(B.toW(lp)) }; }); say('Backhoe chained down on the trailer.', 2); } }
function solveHoeChain(dt) { const A = HOE.body, B = TRAILER.body, ax3 = [B.dirW([1, 0, 0]), B.dirW([0, 0, 1]), B.dirW([0, 1, 0])];
  for (const c of HOE.chain) { const pa = A.toW(c.lp), pb = B.toW(c.tl), err = V.sub(pa, pb);
    for (let i = 0; i < 3; i++) { const ax = ax3[i], e = V.dot(err, ax); if (i === 2 && e < .02) continue;   /* vertical: only pulls down */
      const k = A.kAt(pa, ax) + B.kAt(pa, ax), vr = V.dot(V.sub(A.velAt(pa), B.velAt(pa)), ax); let j = -(vr + (i === 2 ? e - .02 : e) * .2 / dt) / k; if (i === 2) j = Math.min(0, j);
      A.imp(V.mul(ax, j), pa); B.imp(V.mul(ax, -j), pa); } } }
function trailerSurfY(l) { const c = TRAILER.cfg, L = c.len / 2, W = c.wid / 2;
  if (Math.abs(l[2]) <= W + .3 && l[0] >= -L - .02 && l[0] <= L) return { y: 0, ramp: false };   /* a tyre hanging a little over the edge still sits on it */
  const r = c.ramp; if (r && !c.rampsIn && l[0] < -L && l[0] > -L - r.dx && Math.abs(Math.abs(l[2]) - r.zc) < r.hw + .05) return { y: (l[0] + L) * r.slope, ramp: true };
  return null; }
function hoeOnTrailer(mount, up, fwd, reach, r) { const TB = TRAILER.body, c = TRAILER.cfg; if (!TB || !c || !c.equip) return null;
  const low = V.sub(mount, V.mul(up, reach - r)); if (V.len(V.sub(low, TB.x)) > c.len / 2 + c.ramp.dx + 2) return null;
  let best = null; for (const k of [-.6, 0, .6]) { const p = V.add(low, V.mul(fwd, k * r)), l = TB.toL(p), sy = trailerSurfY(l); if (!sy) continue;
    if (l[1] < sy.y - .6) continue;   /* below the deck: not standing on it */
    const sw = TB.toW([l[0], sy.y, l[2]]), need = sw[1] + Math.sqrt(Math.max(0, r * r - (k * r) ** 2)); if (!best || need > best.need) best = { need, ramp: sy.ramp }; }
  if (!best) return null; const hit = Math.max(.02, (mount[1] - best.need) / Math.max(.3, up[1]) + r); if (hit > reach) return null;
  const n = TB.dirW(best.ramp ? V.norm([-c.ramp.slope, 1, 0]) : [0, 1, 0]), hub = V.sub(mount, V.mul(up, hit - r)); return { hit, cp: V.sub(hub, V.mul(n, r)), n, body: TB }; }
const hoeOnTrailerNow = () => HOE.wheels.some(w => w.on && w.contact);
/* put the equipment trailer in front of the backhoe, ramps towards it, ready to drive up */
function trailerToHoe() { if ((S.trailerType || '') !== 'Equipment trailer (ramps)') setS('trailerType', 'Equipment trailer (ramps)'); const c = trailerCfg(); TRAILER.cfg = c; trailerShape(); MESH.trailer = buildTrailerMesh(c); TRAILER.hitched = false;
  const B = HOE.body, f = B.dirW([1, 0, 0]), yaw = Math.atan2(-f[2], f[0]), mp = V.sub(B.x, Q.rot(B.q, HOE.com)), inDig = (x, z) => x > DIG.x0 - 1 && x < DIG.x0 + DIG.size + 1 && z > DIG.z0 - 1 && z < DIG.z0 + DIG.size + 1;
  let d = 3.2 + c.ramp.dx + c.len / 2 + 1.5, x = mp[0] + f[0] * d, z = mp[2] + f[2] * d;
  /* keep the trailer (and the truck that will hitch to it) off the soft dig-site soil */
  for (let k = 0; k < 40 && (inDig(x, z) || inDig(x + f[0] * 9, z + f[2] * 9)); k++) { d += 1.5; x = mp[0] + f[0] * d; z = mp[2] + f[2] * d; }
  const TB = TRAILER.body; TB.q = Q.axis([0, 1, 0], yaw); TB.x = [x, groundH(x, z) + c.deckY + .05, z]; TB.v = [0, 0, 0]; TB.w = [0, 0, 0]; say('Equipment trailer is in front of the backhoe. Raise the loader, drive slowly up the ramps until it stops at the headboard, get out, then back the truck up to the tongue and hitch it (' + keyName('hitch') + '). The backhoe gets chained down and the ramps slide in.', 8); }

/* ---------- backhoe delivery jobs: take it out to a place, leave it there a while, bring it back ---------- */
const HOEJOB = { stage: 'off', dest: null, t: 0, n: 0 };
function newHoeJob() { const far = PLACES.filter(p => Math.hypot(p.at[0] - DIG.cx, p.at[1] - DIG.cz) > 120); HOEJOB.dest = far[(HOEJOB.n * 3 + 1) % far.length]; HOEJOB.n++; HOEJOB.stage = 'deliver'; HOEJOB.t = 0;
  say(`<b>Backhoe job:</b> ${HOEJOB.dest.name} needs the backhoe. Get it there on the equipment trailer and unload it. (Panel → Backhoe → Equipment trailer to the backhoe.)`, 7); }
function hoeJobTick(dt) { const J = HOEJOB; if (!HOE.body) return; if (J.stage === 'off') { const tp = TRUCK.body.x; if ((Math.hypot(tp[0] - DIG.cx, tp[2] - DIG.cz) < 45 && !RALLY.race && rallyDist(tp[0], tp[2]) > 20) || DRIVE.hoe) newHoeJob(); return; } const hp = HOE.body.x, still = Math.abs(HOE.speed) < .5 && !hoeOnTrailerNow();
  if (J.stage === 'deliver' && still && Math.hypot(hp[0] - J.dest.at[0], hp[2] - J.dest.at[1]) < 28) { J.stage = 'wait'; J.t = 150; say(`Delivered the backhoe to <b>${J.dest.name}</b>. They'll need it for a while; come back for it later.`, 6); }
  else if (J.stage === 'wait') { J.t -= dt; if (J.t <= 0) { J.stage = 'return'; say(`<b>${J.dest.name}</b> is done with the backhoe. Pick it up and bring it back to the dig site.`, 6); } }
  else if (J.stage === 'return' && still && inDig(hp[0], hp[2])) { J.stage = 'next'; J.t = 8; say('Backhoe is back at the dig site. <b>Job done!</b>', 5); }
  else if (J.stage === 'next') { J.t -= dt; if (J.t <= 0) newHoeJob(); }
  let el = document.getElementById('hoejob'); if (!el) { el = document.createElement('div'); el.id = 'hoejob'; el.style.cssText = 'position:fixed;top:34px;left:50%;transform:translateX(-50%);font:12px ui-monospace,monospace;color:#ffe9a8;text-shadow:0 1px 2px #000;pointer-events:none;z-index:5'; document.body.append(el); }
  const tp = TRUCK.body.x, dist = p => Math.round(Math.hypot(tp[0] - p[0], tp[2] - p[1]));
  el.textContent = J.stage === 'deliver' ? `Backhoe job: take the backhoe to ${J.dest.name} · ${dist(J.dest.at)} m` : J.stage === 'wait' ? `Backhoe job: ${J.dest.name} has the backhoe · ready in ${Math.ceil(J.t)} s` : J.stage === 'return' ? `Backhoe job: bring the backhoe back from ${J.dest.name} to the dig site` : ''; }
