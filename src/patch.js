/* ===== the switchback: a rock-crawl road zigzagging up the east hill =====
   The hillside here gets its own fine ground (half-metre grid) so the road can be a narrow shelf with sharp banks,
   rock ledges and boulders. Four legs, three tight hairpins (the first one a right turn), a pad at the bottom and the top. */
const HILL = { x0: 460, z0: 160, size: [52, 112], cell: .5, H: null, T: null, C: null, mesh: null };
HILL.nx = HILL.size[0] / HILL.cell; HILL.nz = HILL.size[1] / HILL.cell; HILL.n1 = HILL.nx + 1;
const inHill = (x, z) => x > HILL.x0 && x < HILL.x0 + HILL.size[0] && z > HILL.z0 && z < HILL.z0 + HILL.size[1];
function hillH(x, z) { const n1 = HILL.n1, fx = clamp((x - HILL.x0) / HILL.cell, 0, HILL.nx - 1e-4), fz = clamp((z - HILL.z0) / HILL.cell, 0, HILL.nz - 1e-4), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n1 + i, H = HILL.H;
  if (u + v < 1) return H[k] + (H[k + 1] - H[k]) * u + (H[k + n1] - H[k]) * v;
  return H[k + n1 + 1] + (H[k + n1] - H[k + n1 + 1]) * (1 - u) + (H[k + 1] - H[k + n1 + 1]) * (1 - v); }
const _gH0 = groundH, _gN0 = groundN, _gT0 = groundType, _bG0 = buildGround;
groundH = (x, z) => HILL.H && inHill(x, z) ? hillH(x, z) : _gH0(x, z);
groundN = (x, z) => { if (!(HILL.H && inHill(x, z))) return _gN0(x, z); const e = .2; return V.norm([hillH(x - e, z) - hillH(x + e, z), 2 * e, hillH(x, z - e) - hillH(x, z + e)]); };
groundType = (x, z) => { if (!(HILL.H && inHill(x, z))) return _gT0(x, z); const i = clamp(Math.round((x - HILL.x0) / HILL.cell), 0, HILL.nx), j = clamp(Math.round((z - HILL.z0) / HILL.cell), 0, HILL.nz); return HILL.T[j * HILL.n1 + i]; };
buildGround = function () { _bG0(); hillSetup(); };
/* the road's centre line: legs and hairpin arcs, with a height that climbs about 9 % on the legs and eases off round the bends */
function hillPath() { const P = [], add = (x, z, flat) => P.push({ x, z, flat }), arc = (cx, cz, r, a0, a1) => { for (let k = 1; k <= 12; k++) { const a = a0 + (a1 - a0) * k / 12; add(cx + Math.cos(a) * r, cz + Math.sin(a) * r, true); } };
  add(468, 268, true); add(474, 262); add(478, 250); add(478, 186);
  arc(483, 186, 5, Math.PI, Math.PI * 1.5); arc(483, 186, 5, Math.PI * 1.5, Math.PI * 2);                     // hairpin 1: heading north, a tight right turn
  add(488, 252); arc(492.5, 252, 4.5, Math.PI, Math.PI * .5); arc(492.5, 252, 4.5, Math.PI * .5, 0);          // hairpin 2
  add(497, 186); arc(501, 186, 4, Math.PI, Math.PI * 1.5); arc(501, 186, 4, Math.PI * 1.5, Math.PI * 2);        // hairpin 3
  add(505, 244, true);
  /* densify and give it heights */
  const D = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 1)); for (let k = 0; k < n; k++) D.push({ x: lerp(a.x, b.x, k / n), z: lerp(a.z, b.z, k / n), flat: a.flat && b.flat }); }
  D.push({ ...P[P.length - 1] }); let y = _gH0(D[0].x, D[0].z), s = 0;
  for (let i = 0; i < D.length; i++) { if (i) { const L = Math.hypot(D[i].x - D[i - 1].x, D[i].z - D[i - 1].z); s += L; y += L * (D[i].flat ? .025 : .092); } D[i].y = y; D[i].s = s; }
  return D; }
function hillSetup() { const n1 = HILL.n1, N = n1 * (HILL.nz + 1), c = HILL.cell, R = rng(4711), path = HILL.path = hillPath(), hw = 2.6;
  const H = HILL.H = new Float32Array(N), T = HILL.T = new Uint8Array(N), C = HILL.C = new Uint8Array(N); HILL.H0 = new Float32Array(N);
  /* rocks on the road: ledges across it and boulders sitting in it */
  const ledges = []; for (let s = 6; s < path[path.length - 1].s - 4; s += 4 + R() * 6) ledges.push({ s, h: .1 + R() * .18, up: .45 + R() * .35, dn: .8 + R() * 1.2, tilt: (R() - .5) * .25 });
  const bould = []; for (const p of path) if (R() < .22) { const a = R() * 6.28, r = R() * hw; bould.push({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, h: .12 + R() * .26, r: .45 + R() * .5 }); }
  const pads = [{ x: 466, z: 266, r: 9, y: path[0].y }, { x: 483, z: 183, r: 7.5 }, { x: 492.5, z: 255.5, r: 8 }, { x: 501, z: 182.5, r: 7.5 }, { x: 506.5, z: 250, r: 5, y: path[path.length - 1].y }];
  for (const P of pads) if (P.y === undefined) { let best = 1e9; for (const p of path) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < best) { best = d; P.y = p.y; } } }
  HILL.pads = pads;
  for (let j = 0; j <= HILL.nz; j++) for (let i = 0; i <= HILL.nx; i++) { const x = HILL.x0 + i * c, z = HILL.z0 + j * c, k = j * n1 + i, base = _gH0(x, z); HILL.H0[k] = base;
    let h = base, onRoad = false, near = null, nd = 1e9;
    /* cut down to every road and pad nearby, then build up under them */
    const cons = []; for (let q = 0; q < path.length; q++) { const p = path[q], d = Math.hypot(p.x - x, p.z - z); if (d < 16) cons.push([d, p.y, p]); if (d < nd) { nd = d; near = p; } }
    for (const P of pads) { const d = Math.max(0, Math.hypot(P.x - x, P.z - z) - P.r + hw); cons.push([d, P.y, null]); }
    for (const [d, y] of cons) h = Math.min(h, y + Math.max(0, d - hw) * 1.15);
    const dmin = Math.min(...cons.map(c => c[0])); for (const [d, y] of cons) if (d < dmin + 1.5) h = Math.max(h, y - Math.max(0, d - hw) * .75);   // only the nearest road builds the ground up
    let rocky = false;
    if (nd < hw + .3 || cons.some(([d, , p]) => !p && d < hw + .3)) { onRoad = true;
      let bump = 0; for (const L of ledges) { const u = near.s - L.s; if (u > -L.up && u < L.dn) bump = Math.max(bump, u < 0 ? L.h * (1 + u / L.up) : L.h * (1 - u / L.dn)); }
      for (const b of bould) { const d = Math.hypot(b.x - x, b.z - z); if (d < b.r) { bump = Math.max(bump, b.h * Math.sqrt(1 - (d / b.r) ** 2)); rocky = true; } }
      h += bump; if (bump > .08) rocky = true; }
    /* the edges of the patch meet the ground outside exactly */
    const e = Math.min(i, j, HILL.nx - i, HILL.nz - j) * c; if (e < 2) h = lerp(base, h, e / 2);
    H[k] = h; const cut = Math.abs(h - base) > .15;
    T[k] = onRoad ? (rocky ? 5 : 1) : cut ? 5 : _gT0(x, z); C[k] = onRoad ? (rocky ? 2 : 1) : cut ? 3 : 0; }
  /* the coarse ground under the patch sinks just out of sight (still roughly the right shape for the map) */
  const NN = MAP.n; for (let j = 0; j <= NN; j++) for (let i = 0; i <= NN; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell; if (!(x > HILL.x0 + .01 && x < HILL.x0 + HILL.size[0] - .01 && z > HILL.z0 + .01 && z < HILL.z0 + HILL.size[1] - .01)) continue;
    const k = j * (NN + 1) + i, hk = hillH(x, z); HG[k] = hk - 4; GF[k * 4 + 1] = GF[k * 4 + 2] = GF[k * 4 + 3] = 0; GF[k * 4] = 0; const fi = Math.round((x - HILL.x0) / c), fj = Math.round((z - HILL.z0) / c), kk = fj * n1 + fi; GT[k] = T[kk]; if (C[kk] === 1 || C[kk] === 2) GF[k * 4] = 255; } }
/* the patch's mesh, shaded into its colours (grass, dirt road, rock) */
function buildHillMesh() { const b = MB(), n1 = HILL.n1, c = HILL.cell, H = HILL.H, Ld = V.norm([.45, .8, .35]);
  const cols = [[92, 104, 56], [118, 98, 72], [128, 124, 116], [108, 104, 98]];
  for (let j = 0; j <= HILL.nz; j++) for (let i = 0; i <= HILL.nx; i++) { const k = j * n1 + i, h = H[k], x = HILL.x0 + i * c, z = HILL.z0 + j * c;
    const hx = (i > 0 ? H[k - 1] : h) - (i < HILL.nx ? H[k + 1] : h), hz = (j > 0 ? H[k - n1] : h) - (j < HILL.nz ? H[k + n1] : h), n = V.norm([hx, 2 * c, hz]);
    const sh = (.55 + .45 * Math.max(0, V.dot(n, Ld))) * (.9 + .2 * hash2(i * .71, j * 1.37)), col = cols[HILL.C[k]].map(v => Math.min(255, v * sh));
    mbVert(b, [x, h, z], col, 21); }
  for (let j = 0; j < HILL.nz; j++) for (let i = 0; i < HILL.nx; i++) { const k = j * n1 + i; b.i.push(k, k + n1, k + 1, k + n1 + 1, k + 1, k + n1); }
  return mbFinish(b); }
