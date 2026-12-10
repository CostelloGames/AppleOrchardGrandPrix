/* how fast you walk: the 'My walk speed' slider, in percent (500 = five times normal) */
const WALKK = () => Math.max(.1, (+(S.walkSpeed ?? 500)) / 100);
/* ===== the warehouse at the top of the switchback, and walking on foot =====
   A big steel shed on a concrete pad where the switchback ends: drive in through the roll-up door, press H to get out,
   walk around as a Family Portrait character, drop lights anywhere and bring the family in.
   On foot: W/S walk, A/D turn, Shift run, H get back in (near the truck), N drop a light, U change the light, X take the
   nearest light away, L the warehouse's own lights, 1–7 bring (or send away) a family member, O change who you are. */
const WH = { x0: 474, x1: 510, z0: 266, z1: 314, y: 25.9, H: 9, door: [500.5, 509], doorH: 6.2, lights: [], kind: 0, on: true };
const FOOT = { me: null, mates: [] };
DRIVE.foot = false;
const WH_KINDS = [
  { name: 'Warm bulb', col: [1, .78, .5], r: 9, s: 1.3 }, { name: 'Work light', col: [1, .97, .9], r: 13, s: 1.7 }, { name: 'Cold strip light', col: [.78, .9, 1], r: 11, s: 1.4 },
  { name: 'Candle', col: [1, .62, .3], r: 5, s: .9, fl: 1 }, { name: 'Fire barrel', col: [1, .48, .16], r: 10, s: 1.6, fl: 2 }, { name: 'Red', col: [1, .18, .14], r: 9, s: 1.4 },
  { name: 'Green', col: [.3, 1, .34], r: 9, s: 1.3 }, { name: 'Blue', col: [.28, .5, 1], r: 9, s: 1.4 }, { name: 'Purple', col: [.78, .32, 1], r: 9, s: 1.4 }, { name: 'Alien glow', col: [.45, 1, .3], r: 7, s: 1.2, fl: 3 } ];
const inWH = (x, z, m = 0) => x > WH.x0 - m && x < WH.x1 + m && z > WH.z0 - m && z < WH.z1 + m;
const inDrive = (x, z) => x > WH.door[0] - .5 && x < WH.door[1] + 2.5 && z > 252 && z < WH.z0 + .5;     // the driveway from the top pad to the door
/* ---------- the ground: a level pad for the building and its driveway ---------- */
{ const bG = buildGround; buildGround = function () { bG(); try { whGround(); } catch (e) { console.warn('warehouse ground', e); } }; }
function whGround() { if (HILL.pads && HILL.pads[4]) WH.y = HILL.pads[4].y; const y = WH.y, N = MAP.n;
  for (let j = 0; j <= N; j++) { const z = -MAP.half + j * MAP.cell; if (z < WH.z0 - 4 || z > WH.z1 + 4) continue; for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell; if (inWH(x, z, 3.9)) HG[j * (N + 1) + i] = y; } }
  if (HILL.H) for (let j = 0; j <= HILL.nz; j++) for (let i = 0; i <= HILL.nx; i++) { const x = HILL.x0 + i * HILL.cell, z = HILL.z0 + j * HILL.cell; if (inDrive(x, z) || inWH(x, z, .6)) { HILL.H[j * HILL.n1 + i] = y; if (HILL.T) HILL.T[j * HILL.n1 + i] = 6; } }
  whColliders(); }
{ const gH = groundH, gN = groundN, gT = groundType;
  groundH = (x, z) => inWH(x, z) ? WH.y : gH(x, z);
  groundN = (x, z) => inWH(x, z) ? [0, 1, 0] : gN(x, z);
  groundType = (x, z) => inWH(x, z) || inDrive(x, z) ? 6 : gT(x, z); }
{ const pT = placeTrees; placeTrees = function () { pT(); for (let i = TREES.length - 1; i >= 0; i--) { const T = TREES[i]; if (inWH(T.x, T.z, 6) || inDrive(T.x, T.z)) TREES.splice(i, 1); } }; }
/* ---------- the walls the truck and you bump into (short pieces: the truck only checks colliders near it) ---------- */
function whColliders() { for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].wh) STATIC_BOXES.splice(i, 1);
  const y = WH.y, H = WH.H, t = .2, seg = (a, b, fixed, alongX) => { for (let u = a; u < b - .01; u += 4) { const v = Math.min(b, u + 4), m = (u + v) / 2, hl = (v - u) / 2;
      STATIC_BOXES.push({ c: alongX ? [m, y + H / 2, fixed] : [fixed, y + H / 2, m], h: alongX ? [hl, H / 2, t] : [t, H / 2, hl], yaw: 0, wh: 1 }); } };
  seg(WH.x0, WH.door[0], WH.z0, true); seg(WH.door[1], WH.x1, WH.z0, true); seg(WH.x0, WH.x1, WH.z1, true); seg(WH.z0, WH.z1, WH.x0, false); seg(WH.z0, WH.z1, WH.x1, false);
  for (const [cx, cz] of whColumns()) STATIC_BOXES.push({ c: [cx, y + H / 2, cz], h: [.22, H / 2, .22], yaw: 0, wh: 1 }); }
function whColumns() { const C = []; for (let z = WH.z0 + 12; z < WH.z1 - 4; z += 12) for (const x of [WH.x0 + 12, WH.x1 - 12]) C.push([x, z]); return C; }
/* ---------- the building ---------- */
function whQuad(b, p, du, dv, tile, col, mat, both) { const t = tile ? ATLAS.tiles[tile] : null, uv = t ? [[t[0] + .001, t[3] - .001], [t[2] - .001, t[3] - .001], [t[2] - .001, t[1] + .001], [t[0] + .001, t[1] + .001]] : [null, null, null, null];
  const P = [p, V.add(p, du), V.add(V.add(p, du), dv), V.add(p, dv)], ids = P.map((q, k) => mbVert(b, q, col, mat, uv[k])); b.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); if (both) b.i.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]); }
/* a wall made of tiled panels, cell by cell, with an opening cut out where asked */
function whPanels(b, p0, U, Vv, nu, nv, cu, cv, tile, col, mat, hole) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (hole && hole(i, j)) continue; whQuad(b, V.add(p0, V.add(V.mul(U, i * cu), V.mul(Vv, j * cv))), V.mul(U, cu), V.mul(Vv, cv), tile, col, mat, true); } }
function buildWarehouse() { const b = MB(), { x0, x1, z0, z1, y, H } = WH, W = [255, 255, 255], FL = y + .02;
  /* the floor: sealed concrete in 2 m slabs, a yellow safety line round the edge and a parking box by the door */
  for (let x = x0; x < x1 - .01; x += 2) for (let z = z0; z < z1 - .01; z += 2) whQuad(b, [x, FL, z + 2], [2, 0, 0], [0, 0, -2], 'whfloor', W, 32);
  const line = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2); for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; mbBox(b, [ax + (bx - ax) * (u + v) / 2, FL + .01, az + (bz - az) * (u + v) / 2], [Math.abs(bx - ax) / n / 2 + .06, .005, Math.abs(bz - az) / n / 2 + .06], [214, 182, 40], 32); } };
  line(x0 + 1.2, z0 + 1.2, x1 - 1.2, z0 + 1.2); line(x0 + 1.2, z1 - 1.2, x1 - 1.2, z1 - 1.2); line(x0 + 1.2, z0 + 1.2, x0 + 1.2, z1 - 1.2); line(x1 - 1.2, z0 + 1.2, x1 - 1.2, z1 - 1.2);
  for (let z = z0 + 6; z < z0 + 22; z += 4) mbBox(b, [WH.door[1] - 5, FL + .01, z], [3.2, .005, .06], [230, 230, 220], 32);
  for (let k = 0; k < 7; k++) mbBox(b, [WH.door[0] + 1 + k * 1.15, FL + .01, z0 + .6], [.3, .006, .3], k % 2 ? [30, 28, 26] : [214, 182, 40], 32);   // hazard stripes at the door
  /* the foundation: concrete walls from the floor down into the hillside */
  const fb = Math.min(...[[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, z1], [x0, (z0 + z1) / 2]].map(([x, z]) => rawHeight(x, z))) - 2, depth = Math.max(2, y - fb);
  for (const [p, U] of [[[x0 - .3, y, z0 - .3], [1, 0, 0]], [[x1 + .3, y, z0 - .3], [0, 0, 1]], [[x1 + .3, y, z1 + .3], [-1, 0, 0]], [[x0 - .3, y, z1 + .3], [0, 0, -1]]]) { const L = U[0] ? x1 - x0 + .6 : z1 - z0 + .6, n = Math.ceil(L / 2);
    whPanels(b, V.add(p, [0, -depth, 0]), U, [0, 1, 0], n, Math.ceil(depth / 2), L / n, depth / Math.ceil(depth / 2), 'concrete', [200, 196, 188], 32); }
  /* the walls: ribbed steel, 3 m panels; the roll-up door on the south side */
  const ph = H / 3;
  whPanels(b, [x0, y, z0], [1, 0, 0], [0, 1, 0], (x1 - x0) / 2, 3, 2, ph, 'whwall', W, 32, (i, j) => { const xa = x0 + i * 2; return xa + 2 > WH.door[0] + .01 && xa < WH.door[1] - .01 && j * ph < WH.doorH - .01; });
  whPanels(b, [x0, y, z1], [1, 0, 0], [0, 1, 0], (x1 - x0) / 2, 3, 2, ph, 'whwall', W, 32);
  whPanels(b, [x0, y, z0], [0, 0, 1], [0, 1, 0], (z1 - z0) / 2, 3, 2, ph, 'whwall', W, 32); whPanels(b, [x1, y, z0], [0, 0, 1], [0, 1, 0], (z1 - z0) / 2, 3, 2, ph, 'whwall', W, 32);
  /* door frame and the rolled-up door drum above the opening */
  mbBox(b, [WH.door[0] - .15, y + WH.doorH / 2, z0], [.15, WH.doorH / 2, .25], [214, 182, 40], 32); mbBox(b, [WH.door[1] + .15, y + WH.doorH / 2, z0], [.15, WH.doorH / 2, .25], [214, 182, 40], 32);
  mbBox(b, [(WH.door[0] + WH.door[1]) / 2, y + WH.doorH + .25, z0 - .45], [(WH.door[1] - WH.door[0]) / 2 + .2, .35, .35], W, 32, { pz: 'whdoor', nz: 'whdoor', py: 'whdoor', ny: 'whdoor' });
  /* a high band of windows down both long sides (they glow at night when the lights are on) */
  for (let z = z0 + 3; z < z1 - 2; z += 4) for (const [x, s] of [[x0, -1], [x1, 1]]) { mbBox(b, [x + s * .04, y + 6.9, z], [.05, .5, 1.3], [40, 44, 52], 10); mbBox(b, [x + s * .06, y + 6.9, z], [.02, .55, .06], [70, 76, 84], 32); }
  /* the roof: a shallow pitch, galvanised sheets, steel trusses every 6 m and the columns */
  const rp = 1.6, mx = (x0 + x1) / 2;
  for (const s of [-1, 1]) { const xa = s < 0 ? x0 - .4 : x1 + .4; for (let z = z0 - .4; z < z1 + .39; z += 2) { const dz = Math.min(2, z1 + .4 - z); whQuad(b, [xa, y + H, z], [mx - xa, rp, 0], [0, 0, dz], 'whroof', W, 32, true); } }
  for (const s of [-1, 1]) { const q = [[s < 0 ? x0 : x1, y + H, z0 - .01], [mx, y + H + rp, z0 - .01], [mx, y + H, z0 - .01]]; for (const zz of [z0, z1]) { const ids = q.map(p => mbVert(b, [p[0], p[1], zz], [150, 160, 170], 32)); b.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[1]); } }
  for (let z = z0 + 6; z < z1 - 1; z += 6) { mbPrism(b, [x0, y + H - .15, z], [mx, y + H + rp - .2, z], .1, .1, [70, 74, 80], 10, 4); mbPrism(b, [mx, y + H + rp - .2, z], [x1, y + H - .15, z], .1, .1, [70, 74, 80], 10, 4); mbPrism(b, [x0, y + H - .3, z], [x1, y + H - .3, z], .07, .07, [70, 74, 80], 10, 4);
    for (let k = 1; k < 6; k++) { const xx = x0 + (x1 - x0) * k / 6, top = y + H + rp * (1 - Math.abs(xx - mx) / (mx - x0)) - .2; mbPrism(b, [xx, y + H - .3, z], [xx, top, z], .04, .04, [70, 74, 80], 10, 4); } }
  for (const [cx, cz] of whColumns()) { mbBox(b, [cx, y + H / 2, cz], [.2, H / 2, .2], [54, 66, 96], 32, { px: 'steel', nx: 'steel', pz: 'steel', nz: 'steel' }); mbBox(b, [cx, y + .3, cz], [.32, .3, .32], [214, 182, 40], 32); }
  /* the warehouse's own lights: industrial lamps hanging from the trusses */
  for (let z = z0 + 9; z < z1 - 4; z += 15) for (const x of [x0 + 9, x1 - 9]) { const p = [x, y + H - 1.6, z]; mbPrism(b, [x, y + H - .3, z], V.add(p, [0, .3, 0]), .015, .015, [40, 40, 40], 10, 3); mbBox(b, V.add(p, [0, .15, 0]), [.4, .12, .4], [60, 64, 70], 10); mbBox(b, p, [.22, .04, .22], W, 44); }
  return mbFinish(b); }
function whCeilingLamps() { for (let i = LAMPS.length - 1; i >= 0; i--) if (LAMPS[i].whc) LAMPS.splice(i, 1); const { x0, x1, z0, z1, y, H } = WH;
  for (let z = z0 + 9; z < z1 - 4; z += 15) for (const x of [x0 + 9, x1 - 9]) LAMPS.push({ p: [x, y + H - 1.8, z], r: 16, col: [1, .93, .8], s: 1.25, always: true, whc: 1, k: WH.on ? 1 : 0, bloom: true }); }
/* ---------- the lights you place ---------- */
function whSave() { try { localStorage.setItem('orchardWhLights', JSON.stringify(WH.lights.map(l => ({ p: l.p, k: l.kind })))); } catch (e) {} }
/* a burn barrel: a 55-gallon steel drum, 16 flat sides (each side its own shade, like light coming from the upper left), bulging a little
   at the middle, two rolled hoops, a rolled rim, rust streaks running down, a dark mouth and a bed of glowing coals inside */
function fireBarrel(b, x, g, z, glow) { const N = 16, H = .9, R0 = .28, seed = Math.floor(x * 13 + z * 7);
  const prof = [[0, .27], [.035, .29], [.06, .275], [.29, .296], [.31, .305], [.33, .296], [.45, .3], [.57, .296], [.59, .305], [.61, .296], [.84, .275], [.865, .29], [.9, .28]];
  const hoop = y => (y > .27 && y < .35) || (y > .55 && y < .63) || y < .07 || y > .83;
  const rnd = (i, j) => { const s = Math.sin((i + seed) * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, am = (a0 + a1) / 2;
    const side = .62 + .38 * Math.max(0, Math.cos(am - 2.4)) + .06 * Math.cos(am * 3);        // the face toward the upper-left light is brightest
    const streak = rnd(i, 1) < .35, rustT = .25 + rnd(i, 2) * .45;
    for (let j = 0; j < prof.length - 1; j++) { const [ya, ra] = prof[j], [yb, rb] = prof[j + 1], ym = (ya + yb) / 2;
      let col = [96, 62, 44];                                                                  // rusty steel
      if (hoop(ym)) col = [70, 54, 46];                                                        // the rolled hoops and rims: darker, more metal
      else if (streak && ym < 1 - rustT) col = [128, 70, 38];                                  // a rust run down this side
      else if (rnd(i, j + 5) < .18) col = [80, 52, 40];
      if (ym > .78 && !hoop(ym)) col = [60, 40, 32];                                           // scorched near the top
      const k = side * (hoop(ym) && (j === 3 || j === 8) ? 1.18 : 1), cc = col.map(v => Math.min(255, Math.round(v * k)));
      const q = [[Math.cos(a0) * ra, ya, Math.sin(a0) * ra], [Math.cos(a1) * ra, ya, Math.sin(a1) * ra], [Math.cos(a1) * rb, yb, Math.sin(a1) * rb], [Math.cos(a0) * rb, yb, Math.sin(a0) * rb]]
        .map(v => mbVert(b, [x + v[0], g + v[1], z + v[2]], cc, 10));
      b.i.push(q[0], q[2], q[1], q[0], q[3], q[2], q[0], q[1], q[2], q[0], q[2], q[3]); }
    // the rim's top face and the inside wall, dark and sooty
    const ri = .25, rimC = [56, 46, 40].map(v => Math.round(v * side)), inC = [22, 16, 14];
    const t = [[Math.cos(a0) * R0, H, Math.sin(a0) * R0], [Math.cos(a1) * R0, H, Math.sin(a1) * R0], [Math.cos(a1) * ri, H, Math.sin(a1) * ri], [Math.cos(a0) * ri, H, Math.sin(a0) * ri]].map(v => mbVert(b, [x + v[0], g + v[1], z + v[2]], rimC, 10));
    b.i.push(t[0], t[1], t[2], t[0], t[2], t[3], t[0], t[2], t[1], t[0], t[3], t[2]);
    const wv = [[Math.cos(a0) * ri, H, Math.sin(a0) * ri], [Math.cos(a1) * ri, H, Math.sin(a1) * ri], [Math.cos(a1) * ri, H - .2, Math.sin(a1) * ri], [Math.cos(a0) * ri, H - .2, Math.sin(a0) * ri]].map(v => mbVert(b, [x + v[0], g + v[1], z + v[2]], inC, 10));
    b.i.push(wv[0], wv[1], wv[2], wv[0], wv[2], wv[3], wv[0], wv[2], wv[1], wv[0], wv[3], wv[2]); }
  // the coal bed: glowing chunks, hot in the middle and dull at the edges
  for (let k = 0; k < 14; k++) { const a = rnd(k, 9) * 6.283, r = Math.sqrt(rnd(k, 10)) * .2, hot = 1 - r / .22, s = .035 + rnd(k, 11) * .03;
    const cc = hot > .5 ? glow : glow.map(v => Math.round(v * (.45 + .5 * hot)));
    mbBox(b, [x + Math.cos(a) * r, g + H - .19 + rnd(k, 12) * .04, z + Math.sin(a) * r], [s, s * .7, s], cc, 44); } }
function whFires() { const F = []; for (const l of WH.lights) { const K = WH_KINDS[l.kind] || WH_KINDS[0]; if (K.fl !== 2) continue; const g = groundH(l.p[0], l.p[2]);
    if (Math.hypot(l.p[0] - CAM.pos[0], l.p[2] - CAM.pos[2]) < 70) F.push([l.p[0], g + .74, l.p[2]]); if (F.length >= 8) break; } return F; }
function whLightsSync() { for (let i = LAMPS.length - 1; i >= 0; i--) if (LAMPS[i].whp) LAMPS.splice(i, 1);
  for (const l of WH.lights) { const K = WH_KINDS[l.kind] || WH_KINDS[0]; l.L = { p: V.add(l.p, [0, .1, 0]), r: K.r, col: K.col, s: K.s, always: true, whp: 1, k: 1, bloom: true, fl: K.fl }; LAMPS.push(l.L); }
  const b = MB(); for (const l of WH.lights) { const K = WH_KINDS[l.kind] || WH_KINDS[0], p = l.p, g = groundH(p[0], p[2]), c = K.col.map(v => Math.round(v * 255));
    if (K.fl === 2) { fireBarrel(b, p[0], g, p[2], c); continue; }   // a fire barrel: a real 16-sided drum, fire spraying out of it (fire particles drawn every frame)
    if (K.fl === 1) { for (const [dx, dz, h] of [[0, 0, .3], [.12, .06, .22], [-.1, .08, .18]]) { mbBox(b, [p[0] + dx, g + h / 2, p[2] + dz], [.035, h / 2, .035], [236, 228, 210], 32); mbBox(b, [p[0] + dx, g + h + .04, p[2] + dz], [.02, .04, .02], c, 44); } continue; }
    mbPrism(b, [p[0], g, p[2]], [p[0], p[1] - .15, p[2]], .03, .03, [44, 44, 48], 10, 4); mbBox(b, [p[0], g + .03, p[2]], [.28, .03, .28], [44, 44, 48], 10);
    mbBox(b, [p[0], p[1] + .02, p[2]], [.16, .14, .16], c, 44); mbBox(b, [p[0], p[1] + .2, p[2]], [.22, .05, .22], [50, 50, 54], 10); }
  MESH.whL = b.p.length ? mbFinish(b) : null; }
function whLoad() { try { const L = JSON.parse(localStorage.getItem('orchardWhLights') || 'null'); if (Array.isArray(L)) WH.lights = L.map(o => ({ p: o.p, kind: o.k | 0 })); } catch (e) {} whLightsSync(); }
function whDrop() { const m = FOOT.me; if (!m) return; const K = WH_KINDS[WH.kind], f = [Math.cos(m.dir), 0, Math.sin(m.dir)], x = m.x + f[0] * 1.1, z = m.z + f[2] * 1.1, g = groundH(x, z);
  WH.lights.push({ p: [x, g + (K.fl === 1 ? .35 : K.fl === 2 ? 1.0 : 2.3), z], kind: WH.kind }); whLightsSync(); whSave(); footHud(); say(K.name + ' placed · ' + WH.lights.length + ' lights', 1.4); }
function whTake() { const m = FOOT.me; if (!m || !WH.lights.length) return; let bi = -1, bd = 1e9; WH.lights.forEach((l, i) => { const d = Math.hypot(l.p[0] - m.x, l.p[2] - m.z); if (d < bd) { bd = d; bi = i; } });
  if (bd > 4) { say('No light within reach.', 1.2); return; } WH.lights.splice(bi, 1); whLightsSync(); whSave(); footHud(); say('Light taken away', 1.2); }
/* flickering ones: candles, fire barrels, the alien glow */
function whFlicker(t) { for (const l of WH.lights) { const L = l.L; if (!L || !L.fl) continue; const s = l.p[0] * 3.1 + l.p[2];
  L.k = L.fl === 1 ? .82 + .18 * Math.sin(t * 9 + s) * Math.sin(t * 3.7 + s) : L.fl === 2 ? .72 + .28 * Math.sin(t * 7 + s) * Math.sin(t * 2.3 + s * 2) : .7 + .3 * Math.sin(t * 2.2 + s); }
  for (const L of LAMPS) if (L.whc) L.k += ((WH.on ? 1 : 0) - L.k) * .2; }
/* ---------- getting out and walking ---------- */
function footToggle() { if (DRIVE.foot) return footIn(); footOut(); }
function footOut() { if (DRIVE.plane || DRIVE.hoe) { say('Get back in the truck first.', 1.5); return; } const B = TRUCK.body; if (Math.abs(TRUCK.speed) > 2) { say('Stop the truck first.', 1.2); return; }
  const f = B.dirW([1, 0, 0]), r = B.dirW([0, 0, 1]), x = B.x[0] - r[0] * 1.8, z = B.x[2] - r[2] * 1.8; FOOT.me = { who: FOOT.whoMe ?? 1, x, z, dir: Math.atan2(f[2], f[0]), t: 0, walk: false };
  DRIVE.foot = true; CAM.oyaw = 0; footHud(); say('On foot · W/S or left stick to walk · H or Y to get back in', 3); }
function footIn() { const m = FOOT.me, B = TRUCK.body; if (m && Math.hypot(B.x[0] - m.x, B.x[2] - m.z) > 5.5) { say('Walk back to the truck to get in.', 1.5); return; } DRIVE.foot = false; CAM.oyaw = 0; footHud(); say('Back in the truck.', 1.2); }
function footBlocked(x, z, y) { for (const S2 of STATIC_BOXES) { if (Math.abs(S2.c[0] - x) > 12 || Math.abs(S2.c[2] - z) > 12) continue; if (S2.c[1] - S2.h[1] > y + 1.6 || S2.c[1] + S2.h[1] < y + .2) continue;
    const c = Math.cos(S2.yaw || 0), s = Math.sin(S2.yaw || 0), dx = x - S2.c[0], dz = z - S2.c[2], lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < S2.h[0] + .28 && Math.abs(lz) < S2.h[2] + .28) return true; }
  const B = TRUCK.body; if (B) { const l = B.toL([x, B.x[1], z]); if (Math.abs(l[0]) < 2.9 && Math.abs(l[2]) < 1.15) return true; }   // the truck itself
  return false; }
function footControls(dt) { const m = FOOT.me, key = c => KEYS.has(c) ? 1 : 0; if (!m) return; m.t += dt;
  const fwd = key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown'), turn = key('KeyD') + key('ArrowRight') - key('KeyA') - key('ArrowLeft'), run = key('ShiftLeft') || key('ShiftRight');
  m.dir += turn * 2.6 * dt; const sp = fwd * (run ? 4.2 : 1.7) * WALKK() * (fwd < 0 ? .6 : 1); m.walk = Math.abs(fwd) > 0 || Math.abs(turn) > 0; m.speed = sp;
  if (sp) { const y = groundH(m.x, m.z), nx = m.x + Math.cos(m.dir) * sp * dt, nz = m.z + Math.sin(m.dir) * sp * dt;
    const step = (ax, az) => { const gy = groundH(ax, az); return gy - y < .45 && !footBlocked(ax, az, gy); };
    if (step(nx, nz)) { m.x = nx; m.z = nz; } else if (step(nx, m.z)) m.x = nx; else if (step(m.x, nz)) m.z = nz; } }
/* the family you bring in: they stand about, pace a little, and turn to watch you when you're close */
function footMate(who) { const m = FOOT.me || { x: TRUCK.body.x[0], z: TRUCK.body.x[2], dir: 0 }, n = FOOT.mates.length, a = m.dir + Math.PI / 2 + n * 2.39996, d = 1.6 + Math.sqrt(n) * .55, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d;
  if (n >= 80) FOOT.mates.shift();
  FOOT.mates.push({ who, x, z, hx: x, hz: z, dir: m.dir + Math.PI, t: Math.random() * 3, walk: false, s: 0, sgn: 1, hd: Math.random() * 6.28, smoke: Math.random() < .3, sph: Math.random() * 4.6, dance: FOOT.party || false }); say(FPS_NAMES[who] + ' · ' + FOOT.mates.length + ' people', 1); }
/* the cast: E drops the next person (Shift+E someone at random); the controller's D-pad picks from the family and the cast */
FOOT.castNext = 0;
function footCast(i) { const m = FOOT.me || { x: TRUCK.body.x[0], z: TRUCK.body.x[2], dir: 0 }, n = FOOT.mates.length, a = m.dir + Math.PI / 2 + n * 2.39996, d = 1.6 + Math.sqrt(n) * .55, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d;
  if (n >= 80) FOOT.mates.shift(); FOOT.mates.push({ cast: i, x, z, hx: x, hz: z, dir: m.dir + Math.PI, t: Math.random() * 3, walk: false, s: 0, sgn: 1, hd: Math.random() * 6.28 }); say(FPS_CAST[i] + ' · ' + FOOT.mates.length + ' people', 1.2); }
function footMateGone() { const m = FOOT.me; if (!FOOT.mates.length) return; let bi = 0, bd = 1e9; FOOT.mates.forEach((a, i) => { const d = m ? Math.hypot(a.x - m.x, a.z - m.z) : -i; if (d < bd) { bd = d; bi = i; } }); FOOT.mates.splice(bi, 1); say('Sent home · ' + FOOT.mates.length + ' people', 1); }
function footStepMates(dt) { const me = DRIVE.foot ? FOOT.me : null, B = TRUCK.body;
  for (const a of FOOT.mates) { a.t += dt; const tx = (me ? me.x : B.x[0]) - a.x, tz = (me ? me.z : B.x[2]) - a.z, td = Math.hypot(tx, tz);
    if (td < 5) { a.walk = false; a.dir = Math.atan2(tz, tx); continue; }
    a.walk = true; a.s += a.sgn * .9 * dt; if (Math.abs(a.s) > 2.5) { a.sgn *= -1; a.s = Math.sign(a.s) * 2.5; }
    const nx = a.hx + Math.cos(a.hd) * a.s, nz = a.hz + Math.sin(a.hd) * a.s; if (footBlocked(nx, nz, groundH(nx, nz))) { a.sgn *= -1; continue; } a.x = nx; a.z = nz; a.dir = a.sgn > 0 ? a.hd : a.hd + Math.PI; } }
/* the keys on foot (and H to get out) */
addEventListener('keydown', e => { if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; const c = e.code;
  if (c === 'KeyH') { e.preventDefault(); footToggle(); return; }
  if (!DRIVE.foot) return;
  if (c === 'KeyN') whDrop(); else if (c === 'KeyX') whTake();
  else if (c === 'KeyU') { WH.kind = (WH.kind + 1) % WH_KINDS.length; say('Light: ' + WH_KINDS[WH.kind].name + ' · N to drop it', 1.6); }
  else if (c === 'KeyL') { WH.on = !WH.on; say(WH.on ? 'Warehouse lights on' : 'Warehouse lights off', 1.2); }
  else if (c === 'KeyO') { footSkin((FOOT.skin || 0) + (e.shiftKey ? -1 : 1)); }
  else if (c === 'KeyR') { if (!FOOT.me.hero) { say('Only he carries the gun', 1.2); } else { FOOT.gun = !FOOT.gun; FOOT.me.gun = FOOT.gun; say(FOOT.gun ? 'Gun out' : 'Gun away', 1); } }
  else if (c === 'Digit8') footBatch();
  else if (c === 'KeyG') { if (e.shiftKey) { FOOT.party = !FOOT.party; for (const a of FOOT.mates) a.dance = FOOT.party; FOOT.me.dance = FOOT.party; say(FOOT.party ? 'Everybody dance' : 'Party over', 1.2); } else { FOOT.me.dance = !FOOT.me.dance; FOOT.me.smoke = false; say(FOOT.me.dance ? 'Dancing (G to stop, Shift+G everyone)' : 'Stopped dancing', 1.2); } }
  else if (c === 'KeyZ') { if (e.shiftKey) { FOOT.smokeAll = !FOOT.smokeAll; for (const a of FOOT.mates) { a.smoke = FOOT.smokeAll; a.dance = false; a.sph = Math.random() * 4.6; } say(FOOT.smokeAll ? 'Everyone lights up' : 'Everyone puts them out', 1.2); } else { FOOT.me.smoke = !FOOT.me.smoke; FOOT.me.dance = false; say(FOOT.me.smoke ? 'Having a smoke (Z to stop, Shift+Z everyone)' : 'Put it out', 1.2); } }
  else if (c === 'KeyE') { if (e.shiftKey) footCast(Math.floor(Math.random() * FPS_CAST.length)); else { footCast(FOOT.castNext); FOOT.castNext = (FOOT.castNext + 1) % FPS_CAST.length; } }
  else if (c === 'KeyJ') { setS('fpCloak', S.fpCloak === false); if (S.fpCloak === false && !['Shroud', 'Generation 5'].includes(S.fpLook || 'Generation 5')) setS('fpLook', 'Shroud'); say(S.fpCloak === false ? 'Cloaks off' : 'Cloaks on', 1.2); }
  else if (c === 'KeyK') { const LK = ['Generation 5', 'Cinematic', 'Shroud', 'Family Portrait (original)']; setS('fpLook', LK[(LK.indexOf(S.fpLook || 'Generation 5') + 1) % LK.length]); if (S.fpLook !== 'Shroud') setS('fpCloak', true); say('Design: ' + S.fpLook, 1.4); }
  else if (/^Digit[1-7]$/.test(c)) footMate(+c.slice(5) - 1);
  else if (c === 'Digit0' || c === 'Backspace') footMateGone(); else if (c === 'Digit9') { FOOT.mates.length = 0; say('Everyone went home', 1.2); }
  else return; footHud(); }, true);
{ const p0 = press; press = function (ids) { if (DRIVE.foot) ids = ids.filter(i => ['camera', 'map', 'panel', 'pause', 'telemetry', 'switchVeh'].includes(i) ? i !== 'switchVeh' : false); return p0(ids); }; }
{ const pc = planeControls; planeControls = function (dt, pad) { pc(dt, pad); if (!DRIVE.foot) return; const T = TRUCK; T.throttle = 0; T.brake = 1; T.hand = 1; T.steerIn = 0; footControls(dt); whFlicker(performance.now() / 1000); }; }
{ const cf = camFocus; camFocus = function () { if (!DRIVE.foot || !FOOT.me) return cf(); const m = FOOT.me, y = groundH(m.x, m.z), f = [Math.cos(m.dir), 0, Math.sin(m.dir)];
  return { foot: true, B: TRUCK.body, mp: [m.x, y, m.z], f, side: [-f[2], 0, f[0]], speed: Math.abs(m.speed || 0) * 2, thr: m.walk ? 1 : 0, at: [m.x, y + 1.15, m.z], eye: [m.x, y + 1.62, m.z], k: 1 }; }; }
/* inside, the camera stays inside: it slides in rather than looking through a wall or the roof */
{ const uc = updateCamera; updateCamera = function (dt) { uc(dt); if (!DRIVE.foot || !FOOT.me || !inWH(FOOT.me.x, FOOT.me.z)) return; const p = CAM.pos;
  p[0] = clamp(p[0], WH.x0 + .5, WH.x1 - .5); p[2] = clamp(p[2], WH.z0 + .5, WH.z1 - .5); p[1] = Math.min(p[1], WH.y + WH.H - .4); }; }
/* the light flicker runs while driving too */
{ const lf = lightsForFrame; lightsForFrame = function (VP, W2, H2) { if (!DRIVE.foot) whFlicker(performance.now() / 1000); return lf(VP, W2, H2); }; }
/* a small panel of the keys while you're on foot */
/* the key list: I cycles full list → one small line → nothing (remembered) */
FOOT.hud = (() => { try { return localStorage.getItem('orchardFootHud') || 'mini'; } catch (e) { return 'mini'; } })();
addEventListener('keydown', e => { if (e.code !== 'KeyI' || !DRIVE.foot || e.repeat || e.target.tagName === 'INPUT') return; FOOT.hud = FOOT.hud === 'full' ? 'mini' : FOOT.hud === 'mini' ? 'off' : 'full'; try { localStorage.setItem('orchardFootHud', FOOT.hud); } catch (x) {} footHud(); }, true);
function footHud() { let el = document.getElementById('foothud'); if (!DRIVE.foot || FOOT.hud === 'off') { if (el) el.style.display = 'none'; return; }
  if (FOOT.hud === 'mini') { if (!el) { el = document.createElement('div'); el.id = 'foothud'; document.getElementById('ui').append(el); } el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(10,12,14,.6);border-radius:6px;padding:3px 8px;font:11px ui-monospace,Menlo,monospace;color:#cfd6da;pointer-events:none'; el.style.display = 'block'; el.innerHTML = 'On foot · I shows the keys'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'foothud'; el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(10,12,14,.78);border:1px solid #4a5058;border-radius:8px;padding:8px 10px;font:12px ui-monospace,Menlo,monospace;color:#dfe6ea;line-height:1.55;pointer-events:none'; document.getElementById('ui').append(el); }
  el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(10,12,14,.78);border:1px solid #4a5058;border-radius:8px;padding:8px 10px;font:12px ui-monospace,Menlo,monospace;color:#dfe6ea;line-height:1.55;pointer-events:none'; el.style.display = 'block';
  el.innerHTML = `<b style="color:#ffd36a">On foot · ${FPS_NAMES[FOOT.me ? FOOT.me.who : 1]}</b> <span style="opacity:.6">(O to change) · I hides this</span><br>W/S walk · A/D turn · Shift run · Space jump · C punch · T kick · V sit · Y flinch · F flashlight · H back in the truck<br>N drop a light: <b style="color:rgb(${WH_KINDS[WH.kind].col.map(v => Math.round(v * 255)).join(',')})">${WH_KINDS[WH.kind].name}</b> · U change · X take the nearest away<br>L warehouse lights ${WH.on ? 'on' : 'off'} · lights placed: ${WH.lights.length}<br><span style="opacity:.7">Controller: left stick walk · R2 run · Back/Select flashlight · Y back in · A light · X change · B take · L1 who you are · D-pad ◀▶ pick family · R1 drop one · D-pad ▼ send one home</span><br>1–7 drop another: ${FPS_NAMES.map((n, i) => `${i + 1} ${n}`).join(' · ')}<br>E drop the next of the cast (Shift+E random) · 0 send the nearest home · 9 everyone home · people here: ${FOOT.mates.length}<br>J cloaks ${S.fpCloak === false ? 'off' : 'on'} · K design: ${S.fpLook || 'Shroud'} <span style="opacity:.7">(controller: R3 cloaks)<br>G dance (Shift+G everyone) · Z smoke (Shift+Z everyone) <span style="opacity:.7">(controller: L2 dance · L3 smoke)</span></span>`; }
/* driving up there */
/* straight into the warehouse: the truck parked inside the door, you standing beside it on foot */
function whGoto(walk = true) { if (DRIVE.plane || DRIVE.hoe) { DRIVE.plane = DRIVE.hoe = false; } DRIVE.foot = false; if (TRAILER.hitched) { TRAILER.hitched = false; try { trailerRampsSync(); } catch (e) {} }
  placeTruck(WH.door[1] - 4, WH.z0 + 7, -Math.PI / 2); const B = TRUCK.body; B.v = [0, 0, 0]; B.w = [0, 0, 0]; TRUCK.speed = 0; CAM.oyaw = 0; CAM.opitch = 0;
  if (walk) { footOut(); if (FOOT.me) { FOOT.me.x = (WH.x0 + WH.x1) / 2; FOOT.me.z = WH.z0 + 9; FOOT.me.dir = Math.PI / 2; } } footHud(); say('In the warehouse · H or Y to get in the truck, N to drop a light', 3); }
/* start the game in there, if that's set */
{ const bh0 = buildHud; buildHud = function () { const r = bh0.apply(this, arguments); try { if (S.whStart !== false) setTimeout(() => { try { whGoto(true); } catch (e) { console.warn('warehouse start', e); } }, 300); } catch (e) {} return r; }; }
/* build it once the world is up */
{ const bh = buildHillMesh; buildHillMesh = function () { const m = bh(); try { MESH.wh = buildWarehouse(); whCeilingLamps(); if (!WH.loaded) { WH.loaded = true; whLoad(); } else whLightsSync(); } catch (e) { console.warn('warehouse', e); } return m; }; }
/* ---------- the controller ----------
   In the truck: hold Y (Triangle) for half a second, stopped, to get out.
   On foot: left stick walk and turn, right stick camera, R2 run, Y get back in, A drop a light, X change the light, B take the nearest away,
   D-pad up the warehouse lights, D-pad left/right pick a family member, R1 / L1 flip through every character to play as (Generation 6, numbered #1-16). */
const FPAD = { prev: [], holdY: 0, pick: 0 };
function footPad(dt) { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (!gp) return null;
  const b = i => gp.buttons[i] && gp.buttons[i].pressed, tap = i => b(i) && !FPAD.prev[i], dz = v => Math.abs(v) < .15 ? 0 : (v - Math.sign(v) * .15) / .85, out = { lx: dz(gp.axes[0] || 0), ly: dz(gp.axes[1] || 0), run: (gp.buttons[7] && gp.buttons[7].value) > .3 };
  if (!DRIVE.foot) { if (b(3) && !DRIVE.plane && !DRIVE.hoe && Math.abs(TRUCK.speed) < .8) { FPAD.holdY += dt; if (FPAD.holdY > .5) { FPAD.holdY = -99; footOut(); } } else if (!b(3)) FPAD.holdY = 0; }
  else { if (tap(3)) footIn(); if (tap(0)) whDrop(); if (tap(2)) { WH.kind = (WH.kind + 1) % WH_KINDS.length; say('Light: ' + WH_KINDS[WH.kind].name, 1.4); } if (tap(1)) whTake();
    if (tap(12)) { WH.on = !WH.on; say(WH.on ? 'Warehouse lights on' : 'Warehouse lights off', 1.2); }
    if (tap(14) || tap(15)) { const N = 7 + FPS_CAST.length; FPAD.pick = (FPAD.pick + (tap(15) ? 1 : N - 1)) % N; say((FPAD.pick < 7 ? FPS_NAMES[FPAD.pick] : FPS_CAST[FPAD.pick - 7]) + ' · R1 to drop', 1.6); }
    if (tap(5)) footSkin((FOOT.skin || 0) + 1); if (tap(4)) footSkin((FOOT.skin || 0) - 1);   /* R1 next character, L1 the one before */
    if (tap(11)) { setS('fpCloak', S.fpCloak === false); say(S.fpCloak === false ? 'Cloaks off' : 'Cloaks on', 1.2); } if (tap(10) && FOOT.me) { FOOT.me.smoke = !FOOT.me.smoke; FOOT.me.dance = false; say(FOOT.me.smoke ? 'Having a smoke' : 'Put it out', 1.2); } if (tap(6) && FOOT.me) { FOOT.me.dance = !FOOT.me.dance; FOOT.me.smoke = false; say(FOOT.me.dance ? 'Dancing' : 'Stopped dancing', 1.2); } if (tap(5)) { if (FPAD.pick < 7) footMate(FPAD.pick); else footCast(FPAD.pick - 7); } if (tap(13)) footMateGone(); if (tap(4) && FOOT.me) { FOOT.whoMe = ((FOOT.me.who ?? 1) + 1) % 7; FOOT.me.who = FOOT.whoMe; say('You are ' + FPS_NAMES[FOOT.whoMe], 1.4); }
    if ([0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15].some(tap)) footHud(); }
  FPAD.prev = gp.buttons.map(x => x.pressed); return out; }
{ const pc = planeControls; planeControls = function (dt, pad) { FOOT.pad = footPad(dt); pc(dt, pad); }; }
{ const fc = footControls; footControls = function (dt) { const P = FOOT.pad, m = FOOT.me; if (!P || !m || (Math.abs(P.lx) < .01 && Math.abs(P.ly) < .01 && !P.run)) return fc(dt);
  m.dir += P.lx * 2.6 * dt; const sp = -P.ly * (P.run ? 4.2 : 1.7) * WALKK() * (P.ly > 0 ? .6 : 1); m.walk = Math.abs(P.ly) > .05 || Math.abs(P.lx) > .05; m.speed = sp; m.t += dt;
  if (sp) { const y = groundH(m.x, m.z), nx = m.x + Math.cos(m.dir) * sp * dt, nz = m.z + Math.sin(m.dir) * sp * dt, step = (ax, az) => { const gy = groundH(ax, az); return gy - y < .45 && !footBlocked(ax, az, gy); };
    if (step(nx, nz)) { m.x = nx; m.z = nz; } else if (step(nx, m.z)) m.x = nx; else if (step(m.x, nz)) m.z = nz; } }; }
/* ---------- loading a preset (a different truck setup) keeps you where you are ----------
   The truck's position, heading and whether you're on foot are kept; if anything moves the truck while the new setup is applied,
   it's put straight back where it was, so only the truck itself changes. */
const KEEP = { t: 0, pose: null };
function keepPose() { const B = TRUCK.body; if (!B) return; const f = B.dirW([1, 0, 0]); KEEP.pose = { x: B.x[0], z: B.x[2], yaw: Math.atan2(-f[2], f[0]), foot: DRIVE.foot, me: FOOT.me ? { ...FOOT.me } : null }; KEEP.t = 1.5; }
function keepCheck(dt) { if (KEEP.t <= 0 || !KEEP.pose) return; KEEP.t -= dt; const P = KEEP.pose, B = TRUCK.body;
  if (Math.hypot(B.x[0] - P.x, B.x[2] - P.z) > 2) { placeTruck(P.x, P.z, P.yaw); B.v = [0, 0, 0]; B.w = [0, 0, 0]; }
  if (P.foot && !DRIVE.foot) { DRIVE.foot = true; FOOT.me = P.me; footHud(); } }
{ const bp = buildPanel; buildPanel = function () { const r = bp.apply(this, arguments); try { UI.onChange.unshift(k => { if (k === '*') keepPose(); }); } catch (e) {} return r; }; }
{ const pc = planeControls; planeControls = function (dt, pad) { pc(dt, pad); try { keepCheck(dt); } catch (e) {} }; }

/* ---------- walking like a chase-camera game ----------
   The stick (or W/A/S/D) moves you relative to the camera: up walks away from it, down walks toward it, sideways walks across.
   You turn to face where you walk. While you walk away or across, the camera slowly swings round behind you; walking toward it,
   it just backs up. The right stick (or dragging the mouse) turns the camera round you, and it stays where you put it. */
FOOT.cy = null;
footControls = function (dt) { const m = FOOT.me; if (!m) return; m.t += dt * (m.walk ? clamp((m.speed || 1.7) / 1.7, .3, 2.4) : 1); const P = FOOT.pad || { lx: 0, ly: 0, run: false }, key = c => KEYS.has(c) ? 1 : 0;
  if (FOOT.cy === null) { FOOT.cy = Math.atan2(-Math.cos(m.dir), -Math.sin(m.dir)); CAM.oyaw = 0; }
  let sx = P.lx + key('KeyD') + key('ArrowRight') - key('KeyA') - key('ArrowLeft'), sy = -P.ly + key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown');
  const mag = Math.min(1, Math.hypot(sx, sy)); if (mag > 1e-3 && Math.hypot(sx, sy) > 1) { const k = 1 / Math.hypot(sx, sy); sx *= k; sy *= k; }
  const f = [-Math.sin(FOOT.cy), -Math.cos(FOOT.cy)], r = [-f[1], f[0]], run = P.run || key('ShiftLeft') || key('ShiftRight');
  m.walk = mag > .08; m.speed = m.walk ? mag * (run ? 4.2 : 1.7) * WALKK() : 0;
  if (m.walk) { const dx = f[0] * sy + r[0] * sx, dz = f[1] * sy + r[1] * sx, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
    /* turn to face the way you walk, quickly */
    let da = Math.atan2(uz, ux) - m.dir; da = Math.atan2(Math.sin(da), Math.cos(da)); m.dir += da * Math.min(1, dt * 12);
    const y = groundH(m.x, m.z), nx = m.x + ux * m.speed * dt, nz = m.z + uz * m.speed * dt, step = (ax, az) => { const gy = groundH(ax, az); return gy - y < .45 && !footBlocked(ax, az, gy); };
    if (step(nx, nz)) { m.x = nx; m.z = nz; } else if (step(nx, m.z)) m.x = nx; else if (step(m.x, nz)) m.z = nz;
    /* the camera swings round behind you while you walk away or across (not when you walk toward it), unless you've just turned it yourself */
    const along = ux * f[0] + uz * f[1]; if ((FOOT.camHold || 0) <= 0 && along > -.35) { let dc = Math.atan2(-ux, -uz) - FOOT.cy; dc = Math.atan2(Math.sin(dc), Math.cos(dc)); FOOT.cy += dc * Math.min(1, dt * (.6 + 1.2 * Math.max(0, along)) * mag); } }
  FOOT.camHold = Math.max(0, (FOOT.camHold || 0) - dt); };
/* the camera on foot: its heading is ours; the right stick or the mouse turns it and it stays turned */
camFocus = (function (cf0) { return function () { const r = cf0(); if (!r.foot) return r; if (FOOT.cy === null) { FOOT.cy = Math.atan2(-Math.cos(FOOT.me.dir), -Math.sin(FOOT.me.dir)); CAM.oyaw = 0; }
  if (Math.abs(CAM.oyaw) > 1e-4) { FOOT.cy += CAM.oyaw; CAM.oyaw = 0; FOOT.camHold = 1.2; }
  CAM.yaw = FOOT.cy; r.f = [-Math.sin(FOOT.cy), 0, -Math.cos(FOOT.cy)]; r.side = [-r.f[2], 0, r.f[0]]; r.speed = 0; r.thr = 0; return r; }; })(camFocus);
{ const fo = footOut; footOut = function () { FOOT.cy = null; return fo.apply(this, arguments); }; }
/* ---------- your flashlight on foot ----------
   A torch held at chest height, pointing where you face and a little down. F (or Back/Select on the controller) turns it on and off. */
FOOT.torch = S.torchOn !== false;
{ const lf = lightsForFrame; lightsForFrame = function (VP, W2, H2) { const L = lf(VP, W2, H2); try { const m = FOOT.me; if (DRIVE.foot && m && FOOT.torch) {
  const y = groundH(m.x, m.z), c = Math.cos(m.dir), s = Math.sin(m.dir), th = (S.torchHeight ?? 122) / 100, aim = Math.tan((S.torchAim ?? -8) * Math.PI / 180), p = [m.x + c * .32, y + th, m.z + s * .32], d = V.norm([c, aim, s]);
  const wd = (S.torchWidth ?? 20) * Math.PI / 180 / 2, sf = (S.torchSoft ?? 22) * Math.PI / 180, wm = (S.torchWarm ?? 50) / 100, br = (S.torchBright ?? 100) / 100;
  if (L.hlp.length >= 4) { L.hlp.pop(); L.hld.pop(); L.hlc.pop(); L.hls.pop(); }
  L.hlp.push(p); L.hld.push(d); L.hlc.push([.9 + .1 * wm, .9 + .04 * wm, .78 + .3 * (1 - wm), 1.5 * br * sv('hlStrength')]); L.hls.push([S.torchReach ?? 22, Math.cos(Math.min(1.5, wd)), Math.cos(Math.min(1.55, wd + sf)), 0]); } } catch (e) {} return L; }; }
addEventListener('keydown', e => { if (e.code !== 'KeyF' || !DRIVE.foot || e.repeat || e.target.tagName === 'INPUT') return; FOOT.torch = !FOOT.torch; setS('torchOn', FOOT.torch, true); if (UI.inputs.torchOn) UI.inputs.torchOn(FOOT.torch); say(FOOT.torch ? 'Flashlight on' : 'Flashlight off', 1); }, true);
UI.onChange.push(k => { if (k === 'torchOn') FOOT.torch = S.torchOn !== false; });
{ const fp = footPad; footPad = function (dt) { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); const was = FPAD.prev[8]; const r = fp(dt);
  if (DRIVE.foot && gp && gp.buttons[8] && gp.buttons[8].pressed && !was) { FOOT.torch = !FOOT.torch; say(FOOT.torch ? 'Flashlight on' : 'Flashlight off', 1); } return r; }; }
/* a drag on a cigarette lights the face a little, red */
{ const lf = lightsForFrame; lightsForFrame = function (VP, W2, H2) { const L = lf(VP, W2, H2); try { if (typeof fpsNear8 === 'function') for (const a of fpsNear8()) {
  if (!a.smoke || a.walk || a.cast !== undefined || L.lp.length >= 20) continue; const c = (a.t + (a.sph || 0)) % 4.6; if (c < 1.9 || c > 3) continue;
  const y = groundH(a.x, a.z); L.lp.push([a.x, y + 1.55, a.z, 1.8]); L.lc.push([1, .28, .06, .9 + .2 * Math.sin(performance.now() / 90)]); } } catch (e) {} return L; }; }
