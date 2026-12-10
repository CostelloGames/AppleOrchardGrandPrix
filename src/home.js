/* ===== his building: the liquor store with three floors of apartments above it, the alley beside it, the court behind =====
   The east side of the street, the red-lit LIQUOR store (the 4-storey one just past the little walk-up). Its block is hollow now:
   - ground floor: the store at the front (walk in off the street), a stockroom behind it, and a small lobby at the back reached
     from the alley door (key card, mailboxes), with the stairwell
   - floors 2-4: two studios per floor off a narrow corridor, each different; his is the top floor, the one on the fire escape
   - the stairwell: switchback flights round an open well from the lobby to a skylight, so you can look straight down it
   Coordinates inside: u = metres in from the shopfront (x = 419 + u), v = metres from the alley wall (z = z0 + v), floor k at y0 + 3.2 k. */
const HM = { on: false, doors: [], cols: [], ref: null, flick: [] };
const HMX = u => 419 + u, HMZ = v => HM.z0 + v, HMY = k => HM.y0 + 3.2 * k;
/* the plan: pick the building, widen the alley beside it, give it a fire escape and four floors */
{ const sp = strPlan; strPlan = function () { const was = STR.planned; sp(); if (was) return; try {
  const B = STR.bldg.find(b => b.side > 0 && b.kind === 'shop' && b.shop[0] === 'LIQUOR'); if (!B) return;
  const N = STR.bldg.filter(b => b.side > 0 && b.z1 <= B.z0 + .01).sort((a, b) => b.z1 - a.z1)[0];
  if (N) N.z1 = Math.min(N.z1, B.z0 - 1.9);                                   // the alley: nearly two metres wide now
  B.home = true; B.floors = 4; B.fire = true; B.basement = false; B.broken = false; B.homeDoor = 1.55;
  Object.assign(HM, { on: true, B, z0: B.z0, z1: B.z1, gz0: N ? N.z1 : B.z0 - 1.9, y0: STR.y + .15 }); } catch (e) { console.warn('home plan', e); } }; }
const inHome = (x, z) => HM.on && x > 419 && x < 428 && z > HM.z0 && z < HM.z1;
const inCourt = (x, z) => HM.on && x >= 428 && x < 431.6 && z > HM.gz0 - .2 && z < HM.z1;
const inAlley = (x, z) => HM.on && x > 419 && x < 428 && z >= HM.gz0 && z <= HM.z0;
/* ---------- the floors you can stand on: which one depends on where you were a moment ago ---------- */
function homeH(x, z, ref) { const u = x - 419, v = z - HM.z0, c = [HM.y0];
  const hole = u > 5.8 && u < 8.8 && v > 1 && v < 4.6;
  for (let k = 1; k <= 3; k++) if (!hole) c.push(HMY(k));
  for (let k = 0; k <= 2; k++) { const Y = HMY(k);
    if (u >= 7.7 && u <= 8.8 && v >= 1 && v <= 3.4) c.push(Y + .2 * Math.min(8, Math.max(1, Math.ceil((v - 1) / .3))));          // flight up along the back wall
    if (u >= 5.8 && u <= 8.8 && v > 3.4 && v <= 4.6) c.push(Y + 1.6);                                                          // the half landing
    if (u >= 5.8 && u <= 6.9 && v >= 1 && v <= 3.4) c.push(Y + 1.6 + .2 * Math.min(8, Math.max(1, Math.ceil((3.4 - v) / .3)))); }  // and back up the other side
  if (ref === null || ref === undefined) return HM.y0;
  let best = -1e9; for (const h of c) if (h <= ref + .5 && h > best) best = h; return best > -1e8 ? best : Math.min(...c); }
{ const gH = groundH; groundH = (x, z) => { if (HM.on) { if (inHome(x, z)) return homeH(x, z, HM.ref); if (inCourt(x, z) || inAlley(x, z)) return HM.y0; } return gH(x, z); }; }
/* on foot: keep track of which floor you're on */
{ const fc = footControls; footControls = function (dt) { const m = FOOT.me; if (!m || !HM.on) return fc(dt);
  if (!inHome(m.x, m.z)) m.hy = null; HM.ref = m.hy ?? HM.y0; fc(dt); if (inHome(m.x, m.z)) { m.hy = homeH(m.x, m.z, HM.ref); HM.ref = m.hy; } else { m.hy = null; HM.ref = null; } }; }
/* ---------- walls with holes in them ---------- */
/* a wall standing on axis n ('x': it runs along z, t0..t1 thick in x; 'z': it runs along x), from a0 to a1 along it, yb to yt high,
   with rectangular holes [a0, a1, y0, y1]; col(a, y) colours each piece. Every solid piece is also a collider. */
function hmWall(b, n, t0, t1, a0, a1, yb, yt, holes, col, mat, solid = true) {
  const A = [a0, a1], Y = [yb, yt]; for (const h of holes) { A.push(Math.max(a0, Math.min(a1, h[0])), Math.max(a0, Math.min(a1, h[1]))); Y.push(Math.max(yb, Math.min(yt, h[2])), Math.max(yb, Math.min(yt, h[3]))); }
  const As = [...new Set(A.map(q => +q.toFixed(3)))].sort((p, q) => p - q), Ys = [...new Set(Y.map(q => +q.toFixed(3)))].sort((p, q) => p - q);
  for (let i = 0; i < As.length - 1; i++) for (let j = 0; j < Ys.length - 1; j++) { const am = (As[i] + As[i + 1]) / 2, ym = (Ys[j] + Ys[j + 1]) / 2;
    if (As[i + 1] - As[i] < .005 || Ys[j + 1] - Ys[j] < .005 || holes.some(h => am > h[0] && am < h[1] && ym > h[2] && ym < h[3])) continue;
    const ha = (As[i + 1] - As[i]) / 2, hy = (Ys[j + 1] - Ys[j]) / 2, tm = (t0 + t1) / 2, ht = (t1 - t0) / 2, c = typeof col === 'function' ? col(am, ym) : col;
    const C = n === 'x' ? [tm, ym, am] : [am, ym, tm], Hh = n === 'x' ? [ht, hy, ha] : [ha, hy, ht]; mbBox(b, C, Hh, c, mat);
    if (solid) HM.cols.push({ c: C, h: Hh, yaw: 0, str: 1, hm: 1 }); } }
/* a few shorthands in building coordinates: a box from u0..u1, v0..v1, y0..y1 */
function hmB(b, u0, u1, v0, v1, y0, y1, col, mat, faces, solid) { const c = [HMX((u0 + u1) / 2), (y0 + y1) / 2, HMZ((v0 + v1) / 2)], h = [Math.abs(u1 - u0) / 2, Math.abs(y1 - y0) / 2, Math.abs(v1 - v0) / 2];
  mbBox(b, c, h, col, mat, faces); if (solid === 'cam') HM.camCols.push({ c, h, yaw: 0, str: 1, hm: 1 }); else if (solid) HM.cols.push({ c, h, yaw: 0, str: 1, hm: 1 }); }
const hmBar = (b, u0, v0, y0, u1, v1, y1, r, col, mat) => mbPrism(b, [HMX(u0), y0, HMZ(v0)], [HMX(u1), y1, HMZ(v1)], r, r, col, mat ?? 10, 4);
/* an invisible collider (a railing you can see through, the top of a stair) */
const hmCol = (u0, u1, v0, v1, y0, y1) => HM.cols.push({ c: [HMX((u0 + u1) / 2), (y0 + y1) / 2, HMZ((v0 + v1) / 2)], h: [Math.abs(u1 - u0) / 2, Math.abs(y1 - y0) / 2, Math.abs(v1 - v0) / 2], yaw: 0, str: 1, hm: 1 });
/* a lamp inside: negative radius = an indoor light, it stays on its own floor */
function hmLamp(u, v, y, r, col, s, near, extra) { const L = Object.assign({ p: [HMX(u), y, HMZ(v)], r: -r, col, s, always: true, k: 1, str: 1, near: near || 16, pri: 1.2 }, extra || {}); LAMPS.push(L); return L; }
/* ---------- the colours of each place ---------- */
const HM_UNIT = { '1A': { wall: [92, 78, 54], floor: [70, 50, 32], name: 'hoarder' }, '1B': { wall: [98, 70, 68], floor: [80, 56, 38], name: 'widow' },
  '2A': { wall: [50, 34, 60], floor: [52, 40, 32], name: 'party' }, '2B': { wall: [74, 72, 68], floor: [74, 72, 68], name: 'vacant' },
  '3A': { wall: [66, 68, 62], floor: [64, 46, 32], name: 'his' }, '3B': { wall: [66, 68, 62], floor: [64, 46, 32], name: 'his' } };
const HM_STAIR = (u, y) => { const ly = ((y - HM.y0) % 3.2 + 3.2) % 3.2; return ly < 1.15 ? [34, 44, 36] : ly < 1.2 ? [20, 22, 18] : [72, 68, 58]; };   // tenement green below a dado rail, nicotine above
function hmInner(a, y, n) { const k = Math.max(0, Math.min(3, Math.floor((y - HM.y0) / 3.2))); if (k === 0) return n === 'front' || a < 5.6 ? [96, 90, 80] : HM_STAIR(a, y);
  const u = HM_UNIT[k + (a < 3.5 ? 'A' : 'B')]; return u ? u.wall : [150, 146, 138]; }
/* ---------- building it ---------- */
function homeMesh(b) { HM.camCols = []; HM.cols = []; HM.doors = []; HM.flick = []; const R = rng(5150), y0 = HM.y0, W = [255, 255, 255], BR = HM.B.wall.map(Math.round), top = HMY(4);
  for (let i = LAMPS.length - 1; i >= 0; i--) if (LAMPS[i].hm) LAMPS.splice(i, 1);
  const lamp = (u, v, y, r, col, s, near, extra) => hmLamp(u, v, y, r, col, s, near, Object.assign({ hm: 1 }, extra || {}));
  /* --- the shell: brick outside, plaster inside --- */
    HM.doorMesh = null; const frontHoles = [[.95, 2.1, 0, 2.25], [2.2, 6.3, .55, 2.45]]; for (let k = 1; k <= 3; k++) for (const c of [1.75, 5.25]) frontHoles.push([c - .48, c + .48, HMY(k) - y0 + .78, HMY(k) - y0 + 2.22]);
  const fh = frontHoles.map(h => [h[0], h[1], h[2] + y0, h[3] + y0]);
  hmWall(b, 'x', HMX(0), HMX(.1), HMZ(0), HMZ(7), y0, top, fh.map(h => [HMZ(h[0]), HMZ(h[1]), h[2], h[3]]), BR, 63);
  hmWall(b, 'x', HMX(.1), HMX(.2), HMZ(.1), HMZ(6.9), y0, top, fh.map(h => [HMZ(h[0]), HMZ(h[1]), h[2], h[3]]), (a, y) => hmInner(a - HM.z0, y, 'front'), 69, false);
  const alleyHoles = [[6.3, 7.2, y0, y0 + 2.2]]; for (let k = 1; k <= 3; k++) alleyHoles.push([6.6, 7.4, HMY(k) + 1.0, HMY(k) + 2.0]);   // the back door; a window on each landing
  alleyHoles.push([2.2, 3.4, y0 + 1.6, y0 + 2.5]);                                                                                       // a high little window in the store
  hmWall(b, 'z', HMZ(0), HMZ(.1), HMX(0), HMX(9), y0, top, alleyHoles.map(h => [HMX(h[0]), HMX(h[1]), h[2], h[3]]), BR, 63);
  hmWall(b, 'z', HMZ(.1), HMZ(.2), HMX(.2), HMX(8.8), y0, top, alleyHoles.map(h => [HMX(h[0]), HMX(h[1]), h[2], h[3]]), (a, y) => { const u = a - 419; return u > 4.8 ? HM_STAIR(u, y) : hmInner(1, y, 'side'); }, 69, false);
  hmWall(b, 'z', HMZ(6.8), HMZ(7), HMX(0), HMX(9), y0, top, [], (a, y) => { const u = a - 419; return u > 4.8 ? HM_STAIR(u, y) : hmInner(5, y, 'side'); }, 69);
  const backHoles = []; for (let k = 0; k <= 2; k++) backHoles.push([3.6, 4.4, HMY(k) + 2.5, HMY(k) + 3.3]); backHoles.push([5.5, 6.3, HMY(3) + 1.7, HMY(3) + 2.4]);   // and a little window over his bathtub                               // windows at the half landings
  hmWall(b, 'x', HMX(8.9), HMX(9), HMZ(0), HMZ(7), y0, top, backHoles.map(h => [HMZ(h[0]), HMZ(h[1]), h[2], h[3]]), BR, 63);
  hmWall(b, 'x', HMX(8.8), HMX(8.9), HMZ(.2), HMZ(6.8), y0, top, backHoles.map(h => [HMZ(h[0]), HMZ(h[1]), h[2], h[3]]), (a, y) => HM_STAIR(0, y), 69);
  /* window frames, sills, a cross bar; on the street side the old stone lintels */
  for (const h of fh) if (h[2] > y0 + 2) { const zc = HMZ((h[0] + h[1]) / 2), hw = (h[1] - h[0]) / 2; mbBox(b, [HMX(-.05), h[2] - .05, zc], [.08, .05, hw + .08], [120, 112, 100], 32); mbBox(b, [HMX(-.03), h[3] + .08, zc], [.06, .08, hw + .1], [130, 120, 108], 32);
    mbBox(b, [HMX(.05), (h[2] + h[3]) / 2, zc], [.02, (h[3] - h[2]) / 2, .025], [40, 36, 32], 10); mbBox(b, [HMX(.05), (h[2] + h[3]) / 2 + .1, zc], [.02, .025, hw], [40, 36, 32], 10);
    for (const s of [-1, 1]) mbBox(b, [HMX(.05), (h[2] + h[3]) / 2, zc + s * hw], [.03, (h[3] - h[2]) / 2, .03], [40, 36, 32], 10); }
  /* --- floors and ceilings --- */
  for (let k = 1; k <= 4; k++) { const Y = HMY(k), pl = [[.2, 5.8, .2, 6.8], [5.8, 8.8, .2, 1], [5.8, 8.8, 4.6, 6.8]]; if (k === 4) pl.push([5.8, 8.8, 1, 4.6]);
    for (const [u0, u1, v0, v1] of pl) { if (k === 4 && u0 === 5.8 && v0 === 1) continue; hmB(b, u0, u1, v0, v1, Y - .22, Y - .02, k === 1 && u0 < 5.7 ? [120, 116, 106] : [84, 80, 72], k === 1 && u0 < 5.7 ? 74 : 71, null, 'cam'); }
    if (k === 4) { /* the roof over the stairwell is a skylight: a frame of iron with the sky through it */
      for (let v = 1; v <= 4.61; v += .9) hmBar(b, 5.8, v, Y - .1, 8.8, v, Y - .1, .03, [30, 30, 32]); for (let u = 5.8; u <= 8.81; u += 1) hmBar(b, u, 1, Y - .1, u, 4.6, Y - .1, .03, [30, 30, 32]);
      hmB(b, 5.7, 8.9, .9, 1, Y - .1, Y + .3, [60, 56, 52], 32); hmB(b, 5.7, 8.9, 4.6, 4.7, Y - .1, Y + .3, [60, 56, 52], 32); } }
  /* roof deck */
  for (const [u0, u1, v0, v1] of [[0, 5.8, 0, 7], [5.8, 9, 0, 1], [5.8, 9, 4.6, 7], [8.8, 9, 1, 4.6]]) hmB(b, u0, u1, v0, v1, top, top + .05, [40, 38, 36], 10);
  /* ground floor: the store's floor in black and white squares, the lobby in old hex tile, the stockroom bare */
  for (let u = .2; u < 5.6; u += .5) for (let v = .2; v < 6.8; v += .5) { const odd = (Math.round(u * 2) + Math.round(v * 2)) % 2; const g = odd ? 26 + R() * 8 : 92 + R() * 16; mbBox(b, [HMX(u + .25), y0 + .005, HMZ(v + .25)], [.25, .005, .25], [g, g - 2, g - 8], 72); }
  for (let u = 5.8; u < 8.8; u += .25) for (let v = .2; v < 4.6; v += .25) { const g = (Math.round(u * 4) + 2 * Math.round(v * 4)) % 5 === 0 ? [40, 60, 70] : [150 + R() * 20, 140 + R() * 16, 118]; mbBox(b, [HMX(u + .125), y0 + .005, HMZ(v + .125)], [.12, .005, .12], g.map(q => q * (.5 + R() * .15)), 72); }
  hmB(b, 5.8, 8.8, 4.8, 6.8, y0, y0 + .01, [70, 68, 64], 72);
  /* upper floors: corridor linoleum, the units in wood boards (the vacant one bare concrete) */
  for (let k = 1; k <= 3; k++) { const Y = HMY(k);
    hmB(b, 4.8, 5.8, .2, 6.8, Y - .02, Y, k === 3 ? [64, 46, 32] : [70, 62, 50], k === 3 ? 70 : 73); hmB(b, 5.8, 8.8, .2, 1, Y - .02, Y, [70, 62, 50], 73);
    if (k === 3) { hmB(b, .2, 4.6, .2, 6.8, Y - .02, Y, [64, 46, 32], 70); hmB(b, 5.9, 8.8, 4.8, 6.8, Y - .02, Y, [120, 118, 110], 72); continue; }
    for (const s of ['A', 'B']) { const U = HM_UNIT[k + s], v0 = s === 'A' ? .2 : 3.55, v1 = s === 'A' ? 3.45 : 6.8; hmB(b, .2, 4.6, v0, v1, Y - .02, Y, U.floor, U.name === 'vacant' ? 72 : 70); } }
  /* --- interior walls --- */
  hmWall(b, 'x', HMX(5.6), HMX(5.8), HMZ(.2), HMZ(6.8), y0, HMY(1) - .22, [[HMZ(5.3), HMZ(6.2), y0, y0 + 2.1]], (a, y) => [96, 90, 80], 69);   // store | lobby and stockroom
  for (let k = 0; k <= 3; k++) hmWall(b, 'z', HMZ(4.6), HMZ(4.8), HMX(5.8), HMX(8.8), HMY(k), HMY(k + 1) - .22, [], (a, y) => k === 0 ? [80, 76, 70] : HM_STAIR(0, y), 69);   // the closet behind the stairs
  for (let k = 1; k <= 3; k++) { const Y = HMY(k), Yt = HMY(k + 1) - .22;
    hmWall(b, 'x', HMX(5.8), HMX(5.9), HMZ(4.8), HMZ(6.8), Y, Yt, k === 3 ? [[HMZ(4.95), HMZ(6.65), Y, Y + 2.3]] : [], (a, y) => k === 3 ? [66, 68, 62] : HM_STAIR(0, y), 69);   // (on his floor it's open: his bathroom)
    if (k === 3) hmWall(b, 'z', HMZ(2.35), HMZ(2.45), HMX(4.8), HMX(5.82), Y, Yt, [], (a, y) => HM_STAIR(0, y), 69);   // the hall's walled off past his door                                            // closet's corridor side
    hmWall(b, 'x', HMX(4.6), HMX(4.8), HMZ(.2), HMZ(6.8), Y, Yt, [[HMZ(1.3), HMZ(2.2), Y, Y + 2.1], [HMZ(5.0), HMZ(5.9), Y, Y + 2.1]], (a, y) => HM_STAIR(0, y), 69);   // the units' corridor wall
    hmWall(b, 'z', HMZ(3.45), HMZ(3.55), HMX(.2), HMX(4.6), Y, Yt, k === 3 ? [[HMX(2.2), HMX(4.45), Y, Y + 2.4]] : [], (a, y) => k === 3 ? [66, 68, 62] : [86, 80, 72], 69);   // knocked through on his floor                                             // between the two units
    /* the units' doors (they open as you walk up), a number plate, a doormat */
    for (const [s, dv] of [['A', 1.3], ['B', 5.0]]) { if (k === 3 && s === 'B') continue; HM.doors.push({ hx: HMX(4.7), hz: HMZ(dv), y: Y, w: .9, n: 'x', base: -Math.PI / 2, open: -Math.PI, cc: [86, 56, 40], o: 0 });
      mbBox(b, [HMX(4.85), Y + 1.6, HMZ(dv + 1.05)], [.01, .06, .06], [170, 140, 70], 2); mbBox(b, [HMX(5.2), Y + .01, HMZ(dv + .45)], [.3, .008, .42], [70, 40, 34], 32); } }
  /* --- the stairwell --- */
  for (let k = 0; k <= 2; k++) { const Y = HMY(k), tread = [60, 44, 34], rail = [28, 26, 26];
    for (let i = 0; i < 8; i++) { const ya = Y + .2 * (i + 1), va = 1 + .3 * i, vb = 3.4 - .3 * (i + 1);
      hmB(b, 7.7, 8.8, va, va + .3, ya - .05, ya, tread, 70); hmB(b, 7.7, 8.8, va - .02, va, ya - .2, ya - .05, [150, 140, 116], 32);
      hmB(b, 5.8, 6.9, vb, vb + .3, Y + 1.6 + .2 * (i + 1) - .05, Y + 1.6 + .2 * (i + 1), tread, 70); hmB(b, 5.8, 6.9, vb + .3, vb + .32, Y + 1.6 + .2 * i, Y + 1.6 + .2 * (i + 1) - .05, [60, 56, 48], 69); }
    /* stringers underneath, the half landing, the railings with their balusters */
    hmBar(b, 7.72, 1, Y, 7.72, 3.4, Y + 1.5, .05, [52, 48, 44]); hmBar(b, 6.88, 3.4, Y + 1.6, 6.88, 1, Y + 3.1, .05, [52, 48, 44]);
    hmB(b, 5.8, 8.8, 3.4, 4.6, Y + 1.42, Y + 1.6, [60, 44, 34], 70);
    hmBar(b, 7.7, 1, Y + 1.1, 7.7, 3.4, Y + 2.5, .025, rail, 2); hmBar(b, 6.9, 3.4, Y + 2.5, 6.9, 1, Y + 4.1, .025, rail, 2); hmBar(b, 6.9, 3.4, Y + 2.5, 7.7, 3.4, Y + 2.5, .025, rail, 2);
    for (let i = 0; i < 8; i++) { const va = 1.15 + .3 * i, yA = Y + .2 * (i + 1); hmBar(b, 7.7, va, yA, 7.7, va, yA + .9, .012, rail, 2); const vb = 3.25 - .3 * i, yB = Y + 1.6 + .2 * (i + 1); hmBar(b, 6.9, vb, yB, 6.9, vb, yB + .9, .012, rail, 2); }
    for (let u = 6.95; u < 7.7; u += .25) hmBar(b, u, 3.4, Y + 1.6, u, 3.4, Y + 2.5, .012, rail, 2);
    hmCol(7.68, 7.74, 1, 3.4, Y, Y + 3.2); hmCol(6.86, 6.92, 1, 3.4, Y, Y + 3.2); hmCol(6.9, 7.7, 3.38, 3.42, Y + 1.2, Y + 3.2);    // the railings stop you going over
    hmCol(5.8, 8.8, 4.55, 4.6, Y, Y + 3.2); }
  for (let k = 1; k <= 3; k++) { const Y = HMY(k), rail = [28, 26, 26];
    /* round the well on each floor: along the corridor, across the top of the stairs */
    const ve = k === 3 ? 2.35 : 4.6; hmBar(b, 5.85, 1, Y + .95, 5.85, ve, Y + .95, .025, rail, 2); for (let v = 1.15; v < ve; v += .25) hmBar(b, 5.85, v, Y, 5.85, v, Y + .95, .012, rail, 2);
    if (k === 3) { hmWall(b, 'x', HMX(5.82), HMX(5.92), HMZ(2.35), HMZ(4.6), Y, HMY(4) - .22, [], (a, y) => [62, 62, 56], 69);   // his hall is closed off from the well, all the way back
      mbBox(b, [HMX(5.8), Y + .06, HMZ(3.47)], [.012, .06, 1.1], [34, 26, 20], 32); mbBox(b, [HMX(5.1), Y + .06, HMZ(2.33)], [.3, .06, .012], [34, 26, 20], 32); mbBox(b, [HMX(5.1), Y + .06, HMZ(2.47)], [.3, .06, .012], [34, 26, 20], 32);
      mbBox(b, [HMX(5.0), Y + 1.6, HMZ(2.465)], [.18, .24, .01], [70, 56, 40], 32); mbBox(b, [HMX(5.0), Y + 1.6, HMZ(2.47)], [.14, .2, .005], [40, 44, 40], 32);   // a picture on his side of the wall
      mbBox(b, [HMX(5.3), Y + 1.9, HMZ(2.33)], [.12, .08, .01], [150, 30, 30], 32); } hmCol(5.82, 5.88, 1, 4.6, Y - 1.6, Y + 3.2);
    const ue = k === 3 ? 8.8 : 7.7; hmBar(b, 6.9, 1, Y + .95, ue, 1, Y + .95, .025, rail, 2); for (let u = 7.0; u < ue; u += .25) hmBar(b, u, 1, Y, u, 1, Y + .95, .012, rail, 2); hmCol(6.9, ue, .97, 1.03, Y, Y + 3.2);
    /* the landings' own bulbs are long dead: just empty sockets. The only light is one lamp at the very top of the well, shining down */
    hmBar(b, 7.2, .6, Y + 3.0, 7.2, .6, Y + 2.75, .008, [20, 20, 20]); mbBox(b, [HMX(7.2), Y + 2.72, HMZ(.6)], [.035, .035, .035], [40, 38, 34], 10);
    HM.flick.push(lamp(7.2, .6, Y + 2.55, 5, [1, .8, .52], .75, 18, { flick: .04, hallAll: 1 }));
    if (k === 3) { hmBar(b, 7.3, 2.2, HMY(4) - .1, 7.3, 2.2, HMY(4) - .7, .008, [20, 20, 20]); mbPrism(b, [HMX(7.3), HMY(4) - .72, HMZ(2.2)], [HMX(7.3), HMY(4) - .88, HMZ(2.2)], .08, .24, [44, 52, 46], 2, 10);
      mbBox(b, [HMX(7.3), HMY(4) - .9, HMZ(2.2)], [.05, .03, .05], W, 38); HM.flick.push(lamp(7.3, 2.2, HMY(4) - 1.0, 12, [1, .8, .52], 1.05, 40, { r: -112, pri: 2.2, flick: .05 })); }
    hmB(b, 5.95, 6.6, .22, .3, Y + .1, Y + .7, [120, 116, 108], 2); }
  /* the lobby: mailboxes, a bike, notices, the bulb that flickers */
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { mbBox(b, [HMX(8.77), y0 + 1.0 + j * .2, HMZ(.3 + i * .22)], [.04, .09, .1], [150, 122, 66].map(q => q * (.8 + R() * .3)), 2); mbBox(b, [HMX(8.72), y0 + 1.04 + j * .2, HMZ(.3 + i * .22)], [.005, .012, .06], [20, 18, 16], 10); }
  for (let k = 0; k < 7; k++) mbBox(b, [HMX(5.82), y0 + 1.1 + R() * .9, HMZ(1.3 + R() * 2.4)], [.005, .08 + R() * .06, .07 + R() * .04], [[230, 226, 210], [240, 200, 80], [200, 80, 70], [160, 200, 230]][Math.floor(R() * 4)], 32);
  hmBar(b, 7.0, 1.6, y0 + .35, 7.6, 2.8, y0 + .35, .02, [140, 30, 30], 2); for (const v of [1.5, 2.9]) mbPrism(b, [HMX(7.3), y0 + .35, HMZ(v)], [HMX(7.3), y0 + .36, HMZ(v)], .33, .02, [20, 20, 20], 10, 8);   // a bike at the bottom of the well
  /* one weak caged bulb over the mailboxes; it buzzes and drops out */
  mbBox(b, [HMX(8.72), y0 + 2.2, HMZ(.6)], [.08, .08, .08], [30, 30, 30], 10); mbBox(b, [HMX(8.72), y0 + 2.18, HMZ(.6)], [.045, .045, .045], W, 38);
  HM.flick.push(lamp(8.4, .6, y0 + 2.0, 3.6, [1, .76, .46], .7, 18, { flick: .4 })); HM.flick.push(lamp(7.2, 2.4, HMY(1) - .5, 5.5, [1, .8, .52], .8, 18, { flick: .03, hallAll: 1 }));
  /* the back door from the alley, with its key-card reader and a caged bulb over it */
  HM.doors.push({ hx: HMX(6.3), hz: HMZ(.1), y: y0, w: .9, n: 'z', base: 0, open: -Math.PI / 2, cc: [70, 74, 76], o: 0, card: true });
  mbBox(b, [HMX(6.05), y0 + 1.2, HMZ(-.03)], [.05, .08, .03], [22, 22, 24], 10); HM.reader = [HMX(6.05), y0 + 1.25, HMZ(-.065)];
  mbBox(b, [HMX(6.75), y0 + 2.55, HMZ(-.12)], [.1, .1, .1], [40, 40, 40], 10); mbBox(b, [HMX(6.75), y0 + 2.52, HMZ(-.12)], [.06, .06, .06], W, 38);
  HM.flick.push(lamp(6.75, -.6, y0 + 2.4, 6, [1, .74, .44], 1, 22, { flick: .12, r: 6, outdoor: true }));
  /* --- the liquor store --- */
  const bottle = (u, v, y, c) => { const h = .22 + R() * .12; mbBox(b, [HMX(u), y + h / 2, HMZ(v)], [.035, h / 2, .035], c, R() < .3 ? 2 : 32); mbBox(b, [HMX(u), y + h + .04, HMZ(v)], [.012, .04, .012], c.map(q => q * .7), 32); };
  const BOT = [[120, 70, 20], [150, 90, 30], [40, 80, 40], [200, 200, 190], [90, 20, 20], [60, 40, 20], [180, 150, 70], [30, 60, 90]];
  const shelfRun = (u0, u1, vWall, dir) => { const vv = vWall + dir * .22; hmB(b, u0, u1, vWall, vWall + dir * .45, y0, y0 + 2.2, [50, 36, 26], 32, null, true);
    for (let s = 0; s < 4; s++) { const sy = y0 + .35 + s * .5; hmB(b, u0, u1, vWall + dir * .05, vWall + dir * .47, sy - .03, sy, [96, 70, 44], 32);
      for (let u = u0 + .08; u < u1 - .05; u += .1) if (R() < .9) bottle(u, vv + dir * (R() * .08), sy, BOT[Math.floor(R() * BOT.length)].map(q => q * (.7 + R() * .5))); } };
  shelfRun(1.0, 5.3, .2, 1); shelfRun(2.6, 5.3, 6.8, -1);
  /* the gondola down the middle */
  hmB(b, 2.1, 4.5, 3.35, 3.85, y0, y0 + .2, [40, 30, 24], 32, null, true); hmB(b, 2.1, 4.5, 3.55, 3.65, y0, y0 + 1.5, [60, 44, 30], 32);
  for (let s = 0; s < 3; s++) { const sy = y0 + .2 + s * .45; hmB(b, 2.1, 4.5, 3.35, 3.85, sy - .02, sy, [96, 70, 44], 32); for (let u = 2.18; u < 4.45; u += .12) for (const vv of [3.43, 3.77]) if (R() < .85) { if (s === 0 && R() < .5) mbBox(b, [HMX(u), sy + .1, HMZ(vv)], [.05, .1, .06], [[200, 40, 30], [240, 200, 40], [40, 90, 180]][Math.floor(R() * 3)], 32); else bottle(u, vv, sy, BOT[Math.floor(R() * BOT.length)].map(q => q * (.7 + R() * .5))); } }
  /* the coolers along the back, humming and lit, drinks behind the glass */
  hmB(b, 5.0, 5.6, .7, 4.7, y0, y0 + 2.3, [30, 32, 36], 32, null, true);
  for (let d = 0; d < 4; d++) { const vc = 1.2 + d; mbBox(b, [HMX(4.98), y0 + 1.2, HMZ(vc)], [.005, .95, .46], [46, 62, 72], 45);
    for (let r = 0; r < 5; r++) for (let q = 0; q < 6; q++) mbBox(b, [HMX(4.97), y0 + .42 + r * .38, HMZ(vc - .38 + q * .15)], [.004, .11, .05], [[220, 60, 40], [60, 160, 220], [240, 220, 120], [40, 140, 70], [230, 230, 230]][(r * 7 + q * 3 + d) % 5].map(c => c * .4), 45);
    mbBox(b, [HMX(4.96), y0 + 1.2, HMZ(vc + .47)], [.02, .96, .025], [20, 22, 24], 10); mbBox(b, [HMX(4.96), y0 + 1.2, HMZ(vc)], [.015, .95, .015], [60, 62, 66], 2); }
  lamp(4.4, 2.7, y0 + 1.3, 4.5, [.7, .88, 1], .7, 18);
  /* the counter by the door, the register, cigarettes on the wall behind, a lottery screen, the plexiglass */
  hmB(b, .6, 2.4, 5.15, 5.75, y0, y0 + 1.0, [70, 52, 40], 32, null, true); hmB(b, .55, 2.45, 5.1, 5.8, y0 + 1.0, y0 + 1.05, [150, 140, 120], 32);
  hmB(b, 1.4, 1.8, 5.35, 5.65, y0 + 1.05, y0 + 1.25, [30, 30, 32], 10); mbBox(b, [HMX(1.6), y0 + 1.32, HMZ(5.35)], [.12, .05, .01], [80, 220, 120], 45);
  for (let r = 0; r < 6; r++) for (let q = 0; q < 14; q++) mbBox(b, [HMX(.45 + q * .14), y0 + 1.2 + r * .16, HMZ(6.76)], [.05, .06, .02], [[200, 30, 30], [230, 230, 230], [30, 60, 160], [230, 200, 40], [30, 120, 60]][(r * 3 + q) % 5].map(c => c * (.7 + R() * .3)), 32);
  mbBox(b, [HMX(2.2), y0 + 1.55, HMZ(5.2)], [.25, .18, .02], [40, 120, 200], 45); for (const u of [.65, 1.5, 2.35]) hmBar(b, u, 5.15, y0 + 1.05, u, 5.15, y0 + 2.4, .02, [140, 140, 140], 2);
  mbBox(b, [HMX(1.5), y0 + 1.75, HMZ(5.15)], [.9, .65, .005], [150, 170, 180], 3);
  /* beer cases stacked by the window, the neon OPEN sign hanging in it, a security mirror, the bell over the door */
  for (let i = 0; i < 9; i++) { const lv = Math.floor(i / 4); mbBox(b, [HMX(.9 + (i % 4 > 1 ? .45 : 0) + lv * .1), y0 + .15 + lv * .3, HMZ(3.2 + (i % 2) * .5 + lv * .2)], [.2, .15, .24], [[120, 34, 28], [30, 44, 90], [140, 120, 40]][i % 3], 32, { px: 'box', nx: 'box', py: 'box' }); }
  const O = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]]; for (let L = 0; L < 4; L++) for (const [a, c] of O) if (!(L === 1 && a === 2 && c === 1) && !(L === 2 && a === 1 && c === 1) && !(L === 3 && a === 2 && c === 2)) mbBox(b, [HMX(.35), y0 + 2.1 - a * .07, HMZ(4.2 + L * .26 + c * .07)], [.01, .03, .03], L ? [255, 60, 60] : [60, 160, 255], 45);
  lamp(.8, 4.6, y0 + 1.9, 3, [1, .3, .3], .7, 14);
  mbPrism(b, [HMX(5.4), y0 + 2.5, HMZ(6.6)], [HMX(5.3), y0 + 2.4, HMZ(6.5)], .18, .18, [150, 170, 180], 2, 8);
  /* the ceiling tubes, one with a dark end */
  for (const u of [1.8, 3.8]) { mbBox(b, [HMX(u), HMY(1) - .27, HMZ(3.5)], [.08, .03, 1.4], [200, 200, 196], 10); mbBox(b, [HMX(u), HMY(1) - .31, HMZ(3.5)], [.04, .015, 1.35], W, 38); const tl = lamp(u, 3.5, HMY(1) - .5, 7.5, [.86, .95, .9], .8, 24, { pri: 1.5, flick: u > 3 ? .6 : .05 }); HM.flick.push(tl); }
  /* the stockroom: stacked cases, a mop bucket, a single bulb */
  for (let i = 0; i < 14; i++) mbBox(b, [HMX(6.3 + (i % 4) * .6), y0 + .2 + Math.floor(i / 8) * .4, HMZ(5.2 + Math.floor(i / 4) % 2 * 1.1)], [.25, .2, .3], [150, 120, 80].map(q => q * (.8 + R() * .3)), 32, { px: 'box', pz: 'box', py: 'box', nz: 'box' });
  hmB(b, 8.0, 8.4, 6.2, 6.6, y0, y0 + .35, [200, 180, 40], 32); lamp(7.3, 5.8, HMY(1) - .6, 4, [1, .86, .6], .55, 12);
  HM.doors.push({ hx: HMX(5.7), hz: HMZ(5.3), y: y0, w: .9, n: 'x', base: -Math.PI / 2, open: -Math.PI / 2, cc: [120, 110, 96], o: 0, staff: true });
  mbBox(b, [HMX(5.58), y0 + 1.7, HMZ(5.75)], [.005, .08, .2], [200, 200, 190], 32);
  /* --- the six apartments --- */
  for (let k = 1; k <= 2; k++) for (const s of ['A', 'B']) homeUnit(b, k, s, R, lamp);
  homeTop(b, R, lamp); homeDetail(b, R);
  /* --- the alley: cracked concrete, puddles, bins, bags, pipes, a washing line strung across, steam off a vent --- */
  const gz0 = HM.gz0; for (let x = 419; x < 427.99; x += 1.5) for (let z = gz0; z < HM.z0 - .01; z += .95) { const g = 70 + R() * 16; mbBox(b, [x + .75, y0 - .05, Math.min(HM.z0, z + .95) / 2 + z / 2], [.74, .05, Math.min(.47, (HM.z0 - z) / 2) - .01], [g, g - 2, g - 5], 62); }
  for (let k = 0; k < 3; k++) mbBox(b, [420.5 + k * 2.7 + R(), y0 + .002, (gz0 + HM.z0) / 2 + (R() - .5) * .8], [.4 + R() * .3, .002, .25 + R() * .2], [30, 34, 40], 23);
  for (let k = 0; k < 3; k++) { const x = 421.2 + k * 1.1, z = gz0 + .35; mbPrism(b, [x, y0, z], [x, y0 + .85, z], .28, .3, [70, 78, 70], 32, 8); mbPrism(b, [x, y0 + .85, z], [x, y0 + .93, z], .31, .31, [60, 66, 60], 32, 8); HM.cols.push({ c: [x, y0 + .45, z], h: [.3, .45, .3], yaw: 0, str: 1, hm: 1 }); }
  for (let k = 0; k < 5; k++) mbBox(b, [420 + R() * 1.4, y0 + .2, gz0 + .3 + R() * .5], [.25, .2, .22], [24, 26, 24], 10);
  mbPrism(b, [427.6, y0, HM.z0 - .08], [427.6, top, HM.z0 - .08], .05, .05, [60, 62, 60], 10, 4);
  for (let k = 1; k <= 3; k++) { mbBox(b, [423.2, HMY(k) + 1.8, HM.z0 - .35], [.32, .25, .3], [140, 140, 136], 32, { pz: 'steel', nz: 'steel' }); }
  hmBar(b, 1, -1.9, HMY(2) + 2.6, 1, -.05, HMY(2) + 2.4, .006, [30, 30, 30]); for (let i = 0; i < 4; i++) mbBox(b, [420, HMY(2) + 2.3, HM.z0 - 1.7 + i * .42], [.01, .22, .14], [[200, 60, 60], [230, 230, 220], [60, 90, 160], [220, 190, 60]][i], 32);
  /* --- the court behind: a concrete yard, a dumpster, a chain-link fence --- */
  mbBox(b, [429.8, y0 - .05, (gz0 + HM.z1) / 2], [1.8, .05, (HM.z1 - gz0) / 2 + .2], [80, 78, 74], 62);
  mbBox(b, [429.6, y0 + .65, HM.z0 + 2.5], [.9, .65, 1.4], [36, 70, 50], 32); mbBox(b, [429.6, y0 + 1.34, HM.z0 + 2.5], [.95, .05, 1.45], [28, 50, 36], 32); HM.cols.push({ c: [429.6, y0 + .65, HM.z0 + 2.5], h: [.9, .65, 1.4], yaw: 0, str: 1, hm: 1 });
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; mbPrism(b, [x, y0, z], [x, y0 + 2.2, z], .03, .03, [110, 110, 106], 2, 4); }
    mbPrism(b, [x0, y0 + 2.2, z0], [x1, y0 + 2.2, z1], .02, .02, [110, 110, 106], 2, 4); for (let h = .15; h < 2.2; h += .15) mbPrism(b, [x0, y0 + h, z0], [x1, y0 + h, z1], .004, .004, [90, 92, 90], 2, 3);
    HM.cols.push({ c: [(x0 + x1) / 2, y0 + 1.1, (z0 + z1) / 2], h: [Math.max(.05, Math.abs(x1 - x0) / 2), 1.1, Math.max(.05, Math.abs(z1 - z0) / 2)], yaw: 0, str: 1, hm: 1 }); };
  fence(431.6, gz0 - .1, 431.6, HM.z1); fence(428, HM.z1, 431.6, HM.z1); fence(428, gz0 - .1, 431.6, gz0 - .1);
  /* the doorways the camera can follow you through */
  HM.portals = [{ c: [HMX(0.1), y0 + 1.1, HMZ(1.55)], n: [-1, 0, 0] }, { c: [HMX(6.75), y0 + 1.1, HMZ(.1)], n: [0, 0, -1] }];
  for (let k = 1; k <= 3; k++) for (const dv of [1.75, 5.45]) HM.portals.push({ c: [HMX(4.7), HMY(k) + 1.05, HMZ(dv)], n: [1, 0, 0] });
  HM.portals.push({ c: [HMX(3.3), HMY(3) + 1.1, HMZ(3.5)], n: [0, 0, 1] }, { c: [HMX(5.85), HMY(3) + 1.1, HMZ(5.8)], n: [1, 0, 0] });
  /* the rain stops at the roof */
  HM.roof = [419 - .1, HM.z0 - .05, 428.1, HM.z1 + .05, top + .3]; }
/* one apartment: walls in its colour, a tiny bathroom in the back corner, a kitchenette, and whatever this person lives with */
function homeUnit(b, k, s, R, lamp) { const U = HM_UNIT[k + s], Y = HMY(k), v0 = s === 'A' ? .2 : 3.55, v1 = s === 'A' ? 3.45 : 6.8, W = [255, 255, 255];
  const V = w => v0 + w;                              // w: 0..3.25 across the unit from its alley side
  const bx = (u0, u1, w0, w1, y0, y1, col, mat, faces, solid) => hmB(b, u0, u1, V(w0), V(w1), Y + y0, Y + y1, col, mat ?? 32, faces, solid);
  /* the bathroom: back corner away from the door; a toilet, a sink, a mirror */
  const bw0 = s === 'A' ? 2.15 : 0, bw1 = s === 'A' ? 3.25 : 1.1, bwall = s === 'A' ? bw0 : bw1;
  hmWall(b, 'x', HMX(3.35), HMX(3.42), HMZ(V(bw0)), HMZ(V(bw1)), Y, Y + 2.9, [[HMZ(V(bw0 + .25)), HMZ(V(bw0 + .9)), Y, Y + 2.0]], U.wall.map(q => q * .9), 32);
  hmWall(b, 'z', HMZ(V(bwall) - .04), HMZ(V(bwall) + .04), HMX(3.42), HMX(4.6), Y, Y + 2.9, [], U.wall.map(q => q * .9), 32);
  bx(4.1, 4.5, bw0 + .35, bw0 + .75, 0, .42, [220, 218, 210], 32); bx(3.6, 3.9, bw1 - .35, bw1 - .05, .75, .9, [220, 218, 210], 32); mbBox(b, [HMX(3.75), Y + 1.5, HMZ(V(bw1 - .05))], [.18, .25, .01], [150, 170, 180], 2);
  for (let u = 3.45; u < 4.6; u += .2) for (let w = bw0 + .05; w < bw1 - .05; w += .2) mbBox(b, [HMX(u + .1), Y + .006, HMZ(V(w + .1))], [.095, .006, .095], (Math.round(u * 5) + Math.round(w * 5)) % 2 ? [210, 210, 206] : [40, 40, 44], 32);
  /* the kitchenette: along the wall on the bathroom's side, nearer the window */
  const kw = s === 'A' ? 2.85 : .4; bx(2.0, 3.3, kw - .3, kw + .3, 0, .9, [120, 110, 96], 32, null, true); bx(1.95, 3.35, kw - .32, kw + .32, .9, .95, [170, 160, 140], 32);
  bx(2.5, 3.0, kw - .28, kw + .28, .95, .97, [50, 50, 52], 2); bx(3.0, 3.3, kw - .3, kw + .3, .95, 1.8, [210, 206, 196], 32, { px: 'fridge', nx: 'fridge' }); bx(2.0, 3.3, kw - .3 * Math.sign(kw - 1.6) - .0, kw - .3 * Math.sign(kw - 1.6), 1.5, 2.1, [100, 90, 76], 32);
  /* the window: a radiator under it */
  bx(.25, .4, s === 'A' ? 1.2 : 1.35, s === 'A' ? 1.9 : 2.05, .1, .7, [130, 126, 118], 2);
  const lampU = (u, w, y, r, col, sv, extra) => lamp(u, V(w), Y + y, r, col, sv, 16, extra);
  const furn = U.name;
  if (furn === 'hoarder') {
    /* stacks of boxes and newspapers everywhere but a path from the door to the window and the bed */
    for (let i = 0; i < 70; i++) { const u = .5 + R() * 2.7, w = .2 + R() * 2.9; if (Math.abs(w - 1.55) < .45 || (u > 1.9 && Math.abs(w - kw) < .4)) continue; const hgt = .2 + R() * 1.3;
      bx(u - .2, u + .2, w - .2, w + .2, 0, hgt, R() < .5 ? [176, 150, 110] : [200, 196, 180].map(q => q * (.7 + R() * .3)), 32, R() < .5 ? { px: 'box', nx: 'box', pz: 'box', nz: 'box', py: 'box' } : null); }
    bx(.4, 1.0, 2.0, 2.7, 0, .45, [90, 70, 50], 32); bx(.4, .55, 2.0, 2.7, .45, 1.0, [90, 70, 50], 32);
    hmBar(b, 2.2, V(1.6), Y + 2.9, 2.2, V(1.6), Y + 2.5, .006, [20, 20, 20]); mbBox(b, [HMX(2.2), Y + 2.45, HMZ(V(1.6))], [.04, .05, .04], W, 38); lampU(2.2, 1.6, 2.3, 4, [1, .86, .5], .5);
  } else if (furn === 'widow') {
    /* a floral couch facing a television, a red rug, lace, a shelf of candles, plants on the sill, photos on the wall; she sits there */
    bx(2.0, 2.8, .4, 2.6, 0, .45, [140, 80, 90], 32, null, true); bx(2.6, 2.85, .4, 2.6, .45, .95, [140, 80, 90], 32); for (let i = 0; i < 9; i++) mbBox(b, [HMX(2.25 + R() * .5), Y + .46, HMZ(V(.5 + R() * 2))], [.04, .005, .04], [220, 200, 120], 32);
    bx(.9, 2.0, .5, 2.4, 0, .01, [130, 30, 34], 32); bx(1.1, 1.8, .7, 2.2, .01, .012, [170, 120, 60], 32);
    bx(.45, .9, 1.1, 1.9, 0, .55, [60, 40, 30], 32); bx(.5, .85, 1.15, 1.85, .55, 1.0, [30, 30, 32], 10); mbBox(b, [HMX(.86), Y + .77, HMZ(V(1.5))], [.005, .16, .28], [120, 170, 230], 45);
    const tv = lampU(1.2, 1.5, .9, 3.5, [.55, .7, 1], .7, { tv: 1 }); HM.flick.push(tv);
    bx(3.1, 3.3, 2.9, 3.2, 1.2, 1.25, [80, 56, 40], 32); for (let i = 0; i < 4; i++) mbBox(b, [HMX(3.15 + i * .04), Y + 1.33, HMZ(V(2.95 + i * .06))], [.02, .06, .02], [220, 40, 30], 45); lampU(3.2, 3.0, 1.4, 2.2, [1, .25, .15], .6);
    bx(2.0, 2.3, .25, .5, 0, .6, [80, 56, 40], 32); bx(2.08, 2.22, .3, .44, .6, 1.0, [230, 200, 150], 38); lampU(2.15, .37, 1.1, 4, [1, .78, .5], .7);
    for (let i = 0; i < 5; i++) mbBox(b, [HMX(2.2 + i * .3), Y + 1.7 + (i % 2) * .2, HMZ(V(.02))], [.1, .12, .01], [[150, 120, 80], [90, 70, 50], [170, 150, 110]][i % 3], 32);
    for (let i = 0; i < 3; i++) { mbBox(b, [HMX(.3), Y + .82, HMZ(V(1.2 + i * .3))], [.06, .06, .06], [150, 80, 50], 32); mbBox(b, [HMX(.3), Y + .98, HMZ(V(1.2 + i * .3))], [.09, .1, .09], [50, 110, 50], 32); }
    STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf('Grandmother')), x: HMX(2.35), z: HMZ(V(1.5)), dir: Math.PI, t: 3, sph: 1, beh: 'sit', fy: Y + .1, home: 1 });
  } else if (furn === 'party') {
    /* a mattress on the floor, big speakers, a purple tube along the ceiling, fairy lights, bottles and pizza boxes; people hanging out */
    bx(1.2, 2.9, .3, 1.5, 0, .25, [180, 170, 200], 32); bx(1.2, 2.9, .3, 1.5, .25, .28, [70, 30, 90], 32);
    for (const w of [.3, 3.0]) { bx(.4, .8, w - .2, w + .2, 0, 1.1, [20, 20, 22], 10); mbPrism(b, [HMX(.39), Y + .75, HMZ(V(w))], [HMX(.38), Y + .75, HMZ(V(w))], .14, .14, [50, 50, 54], 2, 10); }
    bx(1.0, 3.0, 1.6, 1.62, 2.85, 2.88, [180, 60, 255], 45); lampU(2.0, 1.6, 2.6, 5.5, [.7, .25, 1], 1.0);
    for (let i = 0; i < 26; i++) mbBox(b, [HMX(.3 + i * .16), Y + 2.6 + Math.sin(i * .9) * .08, HMZ(V(.06))], [.015, .015, .015], [[255, 60, 60], [60, 255, 120], [255, 220, 60], [60, 160, 255]][i % 4], 45);
    for (let i = 0; i < 14; i++) { const u = .6 + R() * 2.4, w = .4 + R() * 2.5; mbBox(b, [HMX(u), Y + .13, HMZ(V(w))], [.03, .13, .03], [[60, 120, 40], [120, 70, 20], [200, 200, 190]][i % 3], 32); }
    for (let i = 0; i < 3; i++) bx(2.0 + i * .2, 2.4 + i * .2, 2.0 + i * .1, 2.4 + i * .1, i * .03, i * .03 + .03, [200, 170, 110], 32);
    lampU(1.4, 2.6, .5, 3, [1, .3, .6], .5);
    STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf('Hood')), x: HMX(2.0), z: HMZ(V(2.2)), dir: Math.PI / 2, t: 1, sph: 2, beh: 'talk', fy: Y, home: 1 },
      { cast: Math.max(0, FPS_CAST.indexOf('Woman in black')), x: HMX(2.0), z: HMZ(V(2.9)), dir: -Math.PI / 2, t: 2, sph: 3, beh: 'smoke', fy: Y, home: 1 });
  } else if (furn === 'vacant') {
    /* nobody lives here: furniture under dust sheets, paint tins, a stepladder, a bare bulb on its flex */
    bx(1.3, 2.4, .5, 1.6, 0, .8, [196, 192, 180], 32); bx(.6, 1.1, 2.0, 2.6, 0, 1.1, [196, 192, 180], 32); bx(1.2, 2.5, .45, 1.65, 0, .01, [180, 176, 164], 32);
    for (let i = 0; i < 4; i++) mbPrism(b, [HMX(2.8 + i * .15), Y, HMZ(V(2.4 + (i % 2) * .2))], [HMX(2.8 + i * .15), Y + .2, HMZ(V(2.4 + (i % 2) * .2))], .1, .1, [[220, 220, 210], [120, 160, 200], [200, 80, 60], [220, 220, 210]][i], 32, 8);
    hmBar(b, 1.8, V(2.3), Y, 1.6, V(2.3), Y + 1.6, .02, [150, 150, 146], 2); hmBar(b, 2.3, V(2.3), Y, 1.9, V(2.3), Y + 1.6, .02, [150, 150, 146], 2);
    for (let i = 1; i < 5; i++) hmBar(b, 1.8 - .05 * i, V(2.3), Y + .32 * i, 2.3 - .1 * i, V(2.3), Y + .32 * i, .015, [150, 150, 146], 2);
    hmBar(b, 2.0, V(1.6), Y + 2.9, 2.0, V(1.6), Y + 2.2, .005, [20, 20, 20]); mbBox(b, [HMX(2.0), Y + 2.14, HMZ(V(1.6))], [.04, .05, .04], W, 38); lampU(2.0, 1.6, 2.0, 4.5, [.9, .95, 1], .65);
  } }
/* the clerk behind the counter */
function homePeople() { if (!HM.on) return; for (let i = STR.peds.length - 1; i >= 0; i--) if (STR.peds[i].home === 2) STR.peds.splice(i, 1);
  STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf('Old man')), x: HMX(1.5), z: HMZ(6.3), dir: -Math.PI / 2, t: 0, sph: 2, beh: 'lean', fy: HM.y0, home: 2 }); }
/* build it with the street; people inside don't get shuffled by the street's loop */
{ const sm = strMesh; strMesh = function () { const m = sm(); return m; }; }
{ const sb = strBuilding; strBuilding = function (b, B) { sb(b, B); if (B.home) try { for (let i = STR.peds.length - 1; i >= 0; i--) if (STR.peds[i].home === 1) STR.peds.splice(i, 1); homeMesh(b); } catch (e) { console.warn('home', e); } }; }
{ const sc = strColliders; strColliders = function () { sc(); for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].hm) STATIC_BOXES.splice(i, 1); for (const c of HM.cols) STATIC_BOXES.push(c); STR.camBoxes = (STR.camBoxes || []).filter(c => !c.hm).concat(HM.camCols || []);
  for (const d of HM.doors) { d.col = { c: [0, -99, 0], h: [.45, 1.05, .05], yaw: 0, str: 1, hm: 1, door: 1 }; STATIC_BOXES.push(d.col); } }; }
{ const sp = strPeople; strPeople = function () { const keep = STR.peds.filter(p => p.home === 1); sp(); for (const p of keep) STR.peds.push(p); homePeople();
  /* nobody smokes or leans in the alley door's way, nobody stands in the shop doorway */
  for (let i = STR.peds.length - 1; i >= 0; i--) { const p = STR.peds[i]; if (!p.home && !p.mover && Math.abs(p.x - 419) < 2.5 && p.z > HM.z0 - 2.2 && p.z < HM.z0 + 2.3) STR.peds.splice(i, 1); } }; }
/* ---------- the doors: they swing open as you come up to them (the alley door when your card beeps) ---------- */
function homeDoorStep(dt) { const m = DRIVE.foot ? FOOT.me : null;
  for (const d of HM.doors) { const cx = d.n === 'x' ? d.hx : d.hx + .45, cz = d.n === 'x' ? d.hz + .45 : d.hz, near = m && !d.staff && Math.hypot(m.x - cx, m.z - cz) < 1.5 && Math.abs((m.hy ?? groundH(m.x, m.z)) - d.y) < 1.4;
    if (near && d.card && !d.beeped) { d.beeped = true; d.wait = .5; say('*beep* · key card', 1.2); }
    if (!near) { d.beeped = false; d.hold = (d.hold || 0) - dt; } else d.hold = 2.5;
    const want = (near && !(d.card && (d.wait = (d.wait || 0) - dt) > 0)) || d.hold > 0 ? 1 : 0; d.o += (want - d.o) * Math.min(1, dt * 3.5);
    if (d.col) { if (d.o < .35) { d.col.c = d.n === 'x' ? [d.hx, d.y + 1.05, d.hz + .45] : [d.hx + .45, d.y + 1.05, d.hz]; d.col.h = d.n === 'x' ? [.05, 1.05, .45] : [.45, 1.05, .05]; } else d.col.c = [0, -99, 0]; } } }
function homeDraw(gl, U, draw) { if (!HM.on || !HM.doors.length) return; const c = CAM.pos; if (Math.abs(c[0] - 423) > 60 || Math.abs(c[2] - HM.z0) > 60) return;
  if (!HM.doorMesh || HM.doorMesh.length !== HM.doors.length) { const mk = col => { const b = MB(); mbBox(b, [.45, 1.05, 0], [.45, 1.05, .025], col, 32, { pz: 'door', nz: 'door' }); mbBox(b, [.8, 1.0, .05], [.03, .02, .03], [190, 170, 110], 2); mbBox(b, [.8, 1.0, -.05], [.03, .02, .03], [190, 170, 110], 2); return mbFinish(b); };
    HM.doorMesh = HM.doors.map(d => mk(d.cc || [80, 60, 40])); }
  HM.doors.forEach((d, i) => { const yaw = d.base + (d.open - d.base) * d.o; draw(HM.doorMesh[i], U, M4.trs([d.hx, d.y, d.hz], Q.axis([0, 1, 0], yaw), [1, 1, 1])); });
  if (!HM.led) { const mk = col => { const b = MB(); mbBox(b, [0, 0, 0], [.02, .012, .006], col, 45); return mbFinish(b); }; HM.led = [mk([255, 40, 30]), mk([40, 255, 90])]; }
  const back = HM.doors.find(d => d.card); if (back && HM.reader) draw(HM.led[back.beeped || back.o > .3 ? 1 : 0], U, M4.trs(HM.reader, Q.axis([0, 1, 0], 0), [1, 1, 1])); }
{ const fd = fpsDraw; fpsDraw = function (gl, U, draw) { fd(gl, U, draw); try { homeDoorStep(1 / 60); homeDraw(gl, U, draw); } catch (e) {} }; }
/* the bulbs that buzz and flicker; the widow's television */
/* the building's lights: Moody (just the lamp at the top of the stairwell and the bulb by the mailboxes), All on (every landing lit),
   or Off (the halls and the flats dark: just your flashlight). Q on foot cycles them. */
const HM_LIGHTS = ['Moody', 'All on', 'Off'];
function hmLampZone(l) { if (l.zone) return l.zone; const u = l.p[0] - 419, v = l.p[2] - HM.z0, k = Math.floor((l.p[1] - HM.y0) / 3.2);
  return l.zone = l.outdoor ? 'out' : (k === 0 && u < 5.7) ? 'store' : (k >= 1 && (u < 4.85 || (k === 3 && v > 2.4 && u < 8.9 && !(u > 5.8 && v < 4.6)))) || (k === 0 && v > 4.7) ? 'unit' : 'hall'; }
function hmLampMult(l) { const m = S.hallLights || 'Moody', z = hmLampZone(l); if (z === 'out' || z === 'store') return 1; if (m === 'Off') return 0; if (l.hallAll) return m === 'All on' ? 1 : 0; return 1; }
addEventListener('keydown', e => { if (e.code !== 'KeyQ' || !DRIVE.foot || e.repeat || e.target.tagName === 'INPUT') return; const i = (HM_LIGHTS.indexOf(S.hallLights || 'Moody') + 1) % 3; setS('hallLights', HM_LIGHTS[i]); say('Building lights: ' + HM_LIGHTS[i], 1.5); }, true);
{ const lf = lightsForFrame; lightsForFrame = function (VP, W2, H2) { if (HM.on) for (const l of LAMPS) if (l.hm && !HM.flick.includes(l)) l.k = hmLampMult(l); if (HM.flick.length) { const t = performance.now() / 1000; for (const l of HM.flick) {
    if (l.tv) l.k = .55 + .45 * Math.abs(Math.sin(t * 2.3) * Math.sin(t * 5.1 + 1)); else { const f = l.flick || 0; l.k = Math.random() < f * .15 ? .08 : Math.sin(t * 50) * .03 + .97; } l.k *= hmLampMult(l); } }
  return lf(VP, W2, H2); }; }
/* going there: up to his flat, by the window */
function homeGoto() { if (!HM.on) { say('The building isn\'t built yet.', 1.5); return; } if (!DRIVE.foot || !FOOT.me) strGoto(); const m = FOOT.me; if (!m) return; m.x = HMX(1.4); m.z = HMZ(1.2); m.hy = HMY(3); HM.ref = m.hy; m.dir = Math.PI / 2; FOOT.cy = null; say('His apartment · top floor', 2.5); }

/* ---------- his flat: the whole top floor ----------
   You come in his front door off the landing into the living room (street side, by the window, the fire escape outside).
   The old wall to the next flat is knocked through: the bedroom is beyond it. Off the bedroom, the end of the old hall is his now,
   and the closet behind the stairs is his bathroom, open to the hall: a tub, a toilet, a pedestal sink under a mirror and a bare bulb. */
function homeTop(b, R, lamp) { const Y = HMY(3), W = [255, 255, 255];
  const bx = (u0, u1, v0, v1, y0, y1, col, mat, faces, solid) => hmB(b, u0, u1, v0, v1, Y + y0, Y + y1, col, mat ?? 32, faces, solid);
  const L = (u, v, y, r, col, s, extra) => lamp(u, v, Y + y, r, col, s, 18, extra);
  const leak = (u, v) => { (STR.drips || (STR.drips = [])).push([HMX(u), HMY(4) - .26, HMZ(v), HMZ(v)]); mbBox(b, [HMX(u), Y + .003, HMZ(v)], [.32, .003, .26], [24, 28, 34], 23); };
  /* --- the living room --- */
  // the kitchen along the alley wall: enamel cabinets with a cracked top, the sink full of dishes, an old stove, a round-shouldered fridge
  bx(2.6, 4.0, .2, .75, 0, .88, [58, 68, 60], 32, null, true); bx(2.58, 4.02, .2, .78, .88, .93, [96, 88, 70], 32);
  for (let u = 2.65; u < 3.95; u += .45) { bx(u, u + .42, .755, .76, .08, .8, [44, 52, 46], 32); bx(u + .3, u + .36, .76, .77, .6, .64, [150, 140, 110], 2); }
  bx(3.2, 3.7, .3, .65, .8, .93, [20, 20, 22], 10); hmBar(b, 3.45, .25, Y + .93, 3.45, .4, Y + 1.15, .015, [150, 150, 146], 2);
  for (let i = 0; i < 6; i++) mbBox(b, [HMX(3.3 + (i % 3) * .1), Y + .9 + Math.floor(i / 3) * .03, HMZ(.45)], [.09, .012, .09], [210, 206, 196], 32);
  bx(2.62, 3.12, .22, .78, 0, .92, [190, 186, 170], 32, { pz: 'stove' }); bx(2.62, 3.12, .22, .78, .92, .94, [40, 40, 40], 10, { py: 'stovetop' }); mbPrism(b, [HMX(2.75), Y + .94, HMZ(.42)], [HMX(2.75), Y + 1.1, HMZ(.42)], .1, .1, [70, 70, 70], 2, 8);
  bx(4.02, 4.55, .2, .82, 0, 1.55, [196, 190, 172], 32, { pz: 'fridge' }, true); mbPrism(b, [HMX(4.28), Y + 1.55, HMZ(.51)], [HMX(4.28), Y + 1.62, HMZ(.51)], .3, .22, [196, 190, 172], 32, 8);
  bx(2.6, 4.0, .2, .5, 1.45, 2.15, [58, 68, 60], 32); bx(3.3, 3.32, .5, .9, 1.47, 2.13, [58, 68, 60], 32);   // upper cabinets, one door hanging open
  for (let i = 0; i < 7; i++) mbBox(b, [HMX(2.7 + R() * 1.2), Y + 1.0 + R() * .9, HMZ(.21)], [.008, .004, .004], [20, 16, 12], 10);   // roaches
  hmBar(b, 3.45, .5, Y + 3.0, 3.45, .5, Y + 2.3, .005, [20, 20, 20]); mbBox(b, [HMX(3.45), Y + 2.26, HMZ(.5)], [.03, .04, .03], W, 38); L(3.45, .7, 2.1, 2.6, [1, .82, .5], .5);
  mbPrism(b, [HMX(2.35), Y, HMZ(.4)], [HMX(2.35), Y + .55, HMZ(.4)], .17, .19, [60, 62, 58], 2, 8); for (let i = 0; i < 4; i++) mbBox(b, [HMX(2.3 + R() * .15), Y + .6 + i * .05, HMZ(.38 + R() * .1)], [.08, .04, .07], [200, 190, 160], 32);
  // the desk under the window: a typewriter, papers, the lamp, an overflowing ashtray, a bottle from downstairs
  bx(.3, .9, .75, 2.35, .72, .76, [70, 50, 34], 32, null, true); for (const [u, v] of [[.35, .8], [.85, .8], [.35, 2.3], [.85, 2.3]]) bx(u - .03, u + .03, v - .03, v + .03, 0, .72, [46, 32, 22], 32);
  bx(.45, .75, 1.25, 1.65, .76, .9, [36, 38, 36], 2); bx(.5, .7, 1.3, 1.6, .9, .97, [26, 26, 26], 10); mbBox(b, [HMX(.5), Y + 1.0, HMZ(1.45)], [.01, .07, .1], [226, 220, 200], 32);
  for (let i = 0; i < 9; i++) mbBox(b, [HMX(.45 + R() * .35), Y + .765 + i * .002, HMZ(.9 + R() * .35)], [.1, .001, .14], [210, 204, 186].map(q => q * (.8 + R() * .2)), 32);
  hmBar(b, .4, 2.05, Y + .76, .55, 2.05, Y + 1.2, .01, [40, 40, 40], 2); mbPrism(b, [HMX(.62), Y + 1.24, HMZ(2.05)], [HMX(.55), Y + 1.16, HMZ(2.05)], .08, .03, [40, 70, 50], 32, 6); L(.75, 2.0, 1.05, 3.0, [1, .74, .4], .75);
  mbPrism(b, [HMX(.55), Y + .76, HMZ(1.85)], [HMX(.55), Y + .8, HMZ(1.85)], .06, .06, [60, 60, 60], 2, 8); for (let i = 0; i < 8; i++) mbBox(b, [HMX(.52 + R() * .06), Y + .81 + R() * .02, HMZ(1.82 + R() * .06)], [.03, .006, .006], [230, 226, 210], 32);
  mbBox(b, [HMX(.8), Y + .9, HMZ(1.15)], [.04, .14, .04], [120, 70, 20], 2); bx(1.05, 1.45, 1.35, 1.75, 0, .45, [60, 44, 30], 32, null, true); bx(1.4, 1.45, 1.35, 1.75, .45, .95, [60, 44, 30], 32);
  // the couch against the old wall, a coffee table, the television on a crate with its rabbit ears, a rug worn to the threads, a standing lamp
  bx(.45, 2.15, 2.75, 3.4, 0, .42, [70, 58, 44], 32, null, true); bx(.45, 2.15, 3.2, 3.42, .42, .85, [70, 58, 44], 32); for (const u of [.5, 2.1]) bx(u - .05, u + .05, 2.75, 3.4, .42, .62, [64, 52, 40], 32);
  bx(1.0, 1.3, 2.85, 3.15, .42, .5, [90, 80, 60], 32); bx(.9, 1.75, 2.05, 2.45, .35, .4, [60, 42, 28], 32, null, true); for (let i = 0; i < 5; i++) mbBox(b, [HMX(1.0 + R() * .65), Y + .44, HMZ(2.1 + R() * .3)], [.05, .04, .05], [[220, 214, 200], [120, 70, 20], [200, 40, 30]][i % 3], 32);
  bx(1.0, 1.6, .22, .62, 0, .4, [110, 84, 56], 32, { pz: 'crate', px: 'crate', nx: 'crate' }); bx(1.05, 1.55, .25, .6, .4, .82, [60, 44, 30], 32); bx(1.12, 1.48, .6, .61, .48, .76, [22, 26, 24], 10);
  hmBar(b, 1.3, .4, Y + .82, 1.1, .5, Y + 1.25, .006, [150, 150, 150], 2); hmBar(b, 1.3, .4, Y + .82, 1.5, .5, Y + 1.25, .006, [150, 150, 150], 2);
  bx(.7, 2.4, .85, 2.65, 0, .008, [76, 34, 30], 32); for (let i = 0; i < 30; i++) mbBox(b, [HMX(.8 + R() * 1.5), Y + .009, HMZ(.95 + R() * 1.6)], [.04 + R() * .08, .001, .04], [52, 30, 26], 32);
  hmBar(b, .35, 3.25, Y, .35, 3.25, Y + 1.5, .015, [40, 36, 30], 2); mbPrism(b, [HMX(.35), Y + 1.45, HMZ(3.25)], [HMX(.35), Y + 1.65, HMZ(3.25)], .2, .12, [120, 100, 70], 32, 8); L(.45, 3.1, 1.4, 3.4, [1, .7, .4], .55);
  // by the door: hooks with his coat and hat, his boots, keys in a dish, a wall phone with a curly cord, the mail he never opens
  mbBox(b, [HMX(4.56), Y + 1.65, HMZ(2.6)], [.02, .02, .25], [50, 40, 30], 32); mbBox(b, [HMX(4.5), Y + 1.15, HMZ(2.55)], [.07, .52, .2], [38, 52, 40], 32); mbBox(b, [HMX(4.5), Y + 1.72, HMZ(2.8)], [.08, .05, .09], [30, 30, 30], 32);
  bx(4.1, 4.4, 2.65, 2.95, 0, .18, [26, 22, 20], 10); bx(4.25, 4.55, 2.95, 3.3, .7, .74, [70, 50, 34], 32, null, true); mbBox(b, [HMX(4.4), Y + .76, HMZ(3.1)], [.06, .02, .06], [150, 120, 60], 2);
  mbBox(b, [HMX(4.56), Y + 1.4, HMZ(.95)], [.03, .1, .05], [30, 30, 30], 2); hmBar(b, 4.55, .95, Y + 1.3, 4.5, 1.0, Y + .9, .006, [30, 30, 30]);
  for (let i = 0; i < 7; i++) mbBox(b, [HMX(4.3 + R() * .2), Y + .003 + i * .002, HMZ(1.4 + R() * .6)], [.08, .001, .05], [220, 214, 196].map(q => q * (.7 + R() * .3)), 32);
  // the radiator under the window, painted over and over
  for (let i = 0; i < 9; i++) bx(.26, .4, 1.3 + i * .1, 1.36 + i * .1, .1, .72, [96, 92, 80], 2); hmBar(b, .3, 1.25, Y + .12, .3, 2.2, Y + .12, .02, [90, 86, 76], 2);
  leak(3.3, 1.9); mbPrism(b, [HMX(3.3), Y, HMZ(1.9)], [HMX(3.3), Y + .22, HMZ(1.9)], .14, .16, [120, 120, 116], 2, 10);
  /* --- the bedroom, through the broken wall --- */
  for (let i = 0; i < 12; i++) mbBox(b, [HMX(2.3 + R() * 2.1), Y + .04, HMZ(3.3 + R() * .5)], [.04 + R() * .08, .04, .04 + R() * .06], [86, 80, 72].map(q => q * (.6 + R() * .4)), 32);   // the rubble from knocking it through
  for (const [u, v] of [[.5, 5.3], [2.5, 5.3], [.5, 6.7], [2.5, 6.7]]) hmBar(b, u, v, Y, u, v, Y + (u < 1 ? .8 : .45), .015, [30, 30, 32], 2);
  bx(.5, 2.5, 5.3, 6.7, .3, .34, [30, 30, 32], 10, null, true); bx(.52, 2.48, 5.32, 6.68, .34, .52, [150, 140, 116], 32); for (let i = 0; i < 6; i++) mbBox(b, [HMX(.9 + R() * 1.4), Y + .522, HMZ(5.5 + R() * 1)], [.08 + R() * .12, .001, .06 + R() * .1], [120, 100, 70], 32);
  bx(1.2, 2.45, 5.25, 6.6, .52, .62, [52, 62, 54], 32); bx(.6, .95, 5.5, 6.5, .52, .64, [200, 196, 184], 32);
  bx(.25, .48, 4.8, 5.2, 0, .55, [64, 46, 32], 32, null, true); bx(.3, .4, 4.9, 5.1, .55, .64, [26, 26, 26], 10); mbBox(b, [HMX(.41), Y + .6, HMZ(5.0)], [.002, .02, .06], [255, 40, 30], 45);
  bx(.28, .38, 4.82, 4.9, .55, .7, [230, 200, 150], 38); L(.5, 4.85, .75, 2.6, [1, .7, .38], .5);
  for (let i = 0; i < 4; i++) mbPrism(b, [HMX(.3 + i * .05), Y + .55, HMZ(5.15)], [HMX(.3 + i * .05), Y + .63, HMZ(5.15)], .015, .015, [200, 120, 40], 32, 6);
  bx(2.6, 3.5, 6.3, 6.78, 0, .95, [70, 50, 34], 32, null, true); for (let i = 0; i < 3; i++) bx(2.65, 3.45, 6.29, 6.3, .1 + i * .3, .35 + i * .3, [56, 40, 28], 32); bx(2.9, 3.3, 6.5, 6.75, .95, 1.6, [140, 160, 170], 2);
  for (let i = 0; i < 9; i++) mbBox(b, [HMX(2.8 + R() * 1.6), Y + .05 + R() * .05, HMZ(4.0 + R() * 1.9)], [.15 + R() * .2, .05, .12 + R() * .2], [[40, 44, 50], [90, 80, 70], [30, 30, 30], [120, 40, 40]][i % 4], 32);   // clothes on the floor
  bx(3.6, 4.0, 3.75, 4.15, 0, .45, [60, 44, 30], 32, null, true); bx(3.95, 4.0, 3.75, 4.15, .45, .95, [60, 44, 30], 32); mbBox(b, [HMX(3.8), Y + .6, HMZ(3.95)], [.2, .14, .22], [36, 40, 46], 32);
  bx(.11, .16, 4.75, 5.42, .75, 2.25, [70, 30, 30], 32); for (const v of [4.78, 5.1, 5.4]) mbBox(b, [HMX(.17), Y + 2.22, HMZ(v)], [.01, .01, .01], [150, 150, 150], 2);   // a blanket nailed over half the window
  for (let i = 0; i < 6; i++) mbBox(b, [HMX(2.6 + R() * 1.5), Y + .14, HMZ(4.3 + R() * 1.4)], [.035, .14, .035], [[120, 70, 20], [40, 80, 40], [200, 200, 190]][i % 3], R() < .5 ? 2 : 32);
  leak(3.0, 4.6); mbPrism(b, [HMX(3.0), Y, HMZ(4.6)], [HMX(3.0), Y + .3, HMZ(4.6)], .16, .18, [70, 80, 110], 32, 10);
  /* --- his hall: a runner, a light switch --- */
  bx(4.95, 5.6, 2.6, 6.6, 0, .006, [60, 36, 30], 32);
  /* --- the bathroom: no door, just open to the hall. The tub along the end wall under its little window, the toilet, and the sink
     on the back wall with the mirror over it and one bare bulb: where he stands to shave --- */
  bx(6.2, 7.85, 6.05, 6.75, .12, .65, [196, 192, 180], 32, null, true); bx(6.3, 7.75, 6.15, 6.65, .4, .66, [40, 42, 40], 10); for (const [u, v] of [[6.3, 6.1], [7.75, 6.1], [6.3, 6.7], [7.75, 6.7]]) bx(u - .04, u + .04, v - .04, v + .04, 0, .12, [150, 140, 110], 2);
  hmBar(b, 6.2, 5.95, Y + 2.0, 7.9, 5.95, Y + 2.0, .012, [120, 120, 116], 2); bx(6.25, 7.0, 5.93, 5.96, .7, 1.98, [120, 130, 110], 32); bx(7.4, 7.85, 6.68, 6.75, .66, .9, [150, 150, 146], 2);
  bx(8.35, 8.75, 4.88, 5.3, 0, .42, [210, 206, 194], 32, null, true); bx(8.6, 8.8, 4.85, 5.33, .42, .85, [210, 206, 194], 32);
  hmBar(b, 8.55, 5.95, Y, 8.55, 5.95, Y + .75, .07, [210, 206, 194], 32); bx(8.3, 8.8, 5.7, 6.2, .75, .9, [214, 210, 198], 32); bx(8.4, 8.7, 5.8, 6.1, .86, .9, [40, 42, 44], 10);
  mbBox(b, [HMX(8.6), Y + .96, HMZ(6.15)], [.02, .06, .02], [150, 150, 146], 2); mbPrism(b, [HMX(8.4), Y + .9, HMZ(5.75)], [HMX(8.4), Y + 1.02, HMZ(5.75)], .03, .03, [200, 210, 220], 2, 6); mbBox(b, [HMX(8.42), Y + 1.04, HMZ(5.75)], [.005, .06, .005], [200, 40, 40], 32);
  bx(8.72, 8.8, 5.6, 6.3, 1.15, 1.95, [60, 56, 48], 32); bx(8.71, 8.72, 5.65, 6.25, 1.2, 1.9, [150, 170, 180], 2); hmBar(b, 8.705, 5.75, Y + 1.85, 8.705, 6.05, Y + 1.3, .004, [40, 40, 40], 10); hmBar(b, 8.705, 6.05, Y + 1.8, 8.705, 5.9, Y + 1.5, .004, [40, 40, 40], 10);   // the mirror, cracked
  hmBar(b, 8.6, 5.95, Y + 3.0, 8.6, 5.95, Y + 2.15, .005, [20, 20, 20]); mbBox(b, [HMX(8.6), Y + 2.1, HMZ(5.95)], [.035, .045, .035], W, 38); L(8.35, 5.95, 2.0, 2.6, [1, .84, .6], .95, { flick: .06 });
  mbBox(b, [HMX(8.77), Y + 1.4, HMZ(6.55)], [.02, .3, .14], [150, 140, 110], 32);   // a towel
  for (let k = 0; k < 3; k++) hmBar(b, 8.75, 4.85 + k * .05, Y, 8.75, 4.85 + k * .05, Y + 3.0, .02, [90, 70, 50], 2);   // the pipes coming up through the floor
  /* the radiator in the bedroom; one more leak, in the stairwell outside */
  for (let i = 0; i < 9; i++) bx(.26, .4, 4.9 + i * .1, 4.96 + i * .1, .1, .7, [96, 92, 80], 2);
}
/* ---------- detail everywhere: skirting, rails, pipes, outlets, transoms, graffiti, trash, cobwebs, leaks ---------- */
function homeDetail(b, R) { const skirt = [34, 26, 20];
  const sk = (n, at, a0, a1, y, side) => { if (a1 - a0 < .05) return; if (n === 'x') mbBox(b, [HMX(at + side * .012), y + .06, HMZ((a0 + a1) / 2)], [.012, .06, (a1 - a0) / 2], skirt, 32); else mbBox(b, [HMX((a0 + a1) / 2), y + .06, HMZ(at + side * .012)], [(a1 - a0) / 2, .06, .012], skirt, 32); };
  for (let k = 1; k <= 3; k++) { const Y = HMY(k);
    sk('x', .2, .2, 6.8, Y, 1); sk('z', .2, .2, 4.6, Y, 1); sk('z', 6.8, .2, 4.6, Y, -1);
    sk('x', 4.6, .2, 1.3, Y, -1); sk('x', 4.6, 2.2, 5.0, Y, -1); sk('x', 4.6, 5.9, 6.8, Y, -1); sk('x', 4.8, .2, 1.3, Y, 1); sk('x', 4.8, 2.2, 5.0, Y, 1); sk('x', 4.8, 5.9, 6.8, Y, 1);
    if (k < 3) { sk('z', 3.45, .2, 4.6, Y, -1); sk('z', 3.55, .2, 4.6, Y, 1); } else { sk('z', 3.45, .2, 2.2, Y, -1); sk('z', 3.55, .2, 2.2, Y, 1); }
    /* outlets and switches */
    for (const [u, v] of [[.21, .9], [.21, 4.4], [2.5, .21], [3.0, 6.79], [4.59, 2.6]]) { mbBox(b, [HMX(u), Y + (u === 4.59 ? 1.3 : .35), HMZ(v)], u < 1 || u > 4 ? [.006, .05, .035] : [.035, .05, .006], [170, 160, 136], 32); }
    /* transoms over the flat doors: dirty glass in a frame */
    for (const dv of [1.3, 5.0]) { if (k === 3 && dv === 5) continue; mbBox(b, [HMX(4.72), Y + 2.32, HMZ(dv + .45)], [.06, .18, .5], [44, 34, 26], 32); mbBox(b, [HMX(4.7), Y + 2.32, HMZ(dv + .45)], [.07, .13, .42], [60, 66, 60], 2);
      for (const s2 of [-1, 1]) mbBox(b, [HMX(4.7), Y + 1.05, HMZ(dv + .45 + s2 * .5)], [.08, 1.05, .05], [44, 34, 26], 32); }
    /* cobwebs in the corners */
    for (const [u, v] of [[.25, .25], [4.55, .25], [.25, 6.75], [8.75, .25]]) for (let i = 0; i < 4; i++) hmBar(b, u, v + (v < 1 ? i * .06 : -i * .06), Y + 3.0 - .22, u + (u < 1 ? .3 - i * .06 : -.3 + i * .06), v, Y + 2.98 - .22 - i * .02, .003, [120, 120, 116]); }
  /* the stairwell: a dado rail, graffiti, scuffs along the rail, rubbish on the landings, butts, a taped-up window, a leak */
  for (let k = 0; k <= 3; k++) { const Y = HMY(k);
    mbBox(b, [HMX(7.0), Y + 1.175, HMZ(.22)], [1.8, .025, .015], [20, 22, 18], 32); mbBox(b, [HMX(8.78), Y + 1.175, HMZ(2.4)], [.015, .025, 2.2], [20, 22, 18], 32);
    const tags = [[150, 40, 40], [40, 70, 120], [200, 200, 190], [30, 30, 30], [120, 140, 60], [140, 60, 140]];
    for (let g = 0; g < 2; g++) { const u0 = 6.0 + R() * 2, y = Y + .5 + R() * 1.2, col = tags[Math.floor(R() * tags.length)]; for (let i = 0; i < 9; i++) mbBox(b, [HMX(u0 + R() * .8), y + R() * .4, HMZ(.215)], [.03 + R() * .12, .006 + R() * .03, .002], col, 32); }
    for (let g = 0; g < 2; g++) { const v0 = 1.2 + R() * 2.6, y = Y + .6 + R() * 1.4, col = tags[Math.floor(R() * tags.length)]; for (let i = 0; i < 8; i++) mbBox(b, [HMX(8.785), y + R() * .35, HMZ(v0 + R() * .7)], [.002, .006 + R() * .03, .03 + R() * .1], col, 32); }
    for (let i = 0; i < 7; i++) mbBox(b, [HMX(6.0 + R() * 2.6), Y + .004, HMZ(.3 + R() * .6)], [.01, .004, .003], [220, 200, 170], 32);
    if (k > 0) { mbBox(b, [HMX(7.0), Y + 1.5, HMZ(.13)], [.4, .01, .01], [180, 170, 120], 32); mbBox(b, [HMX(7.0), Y + 1.5, HMZ(.13)], [.01, .4, .01], [180, 170, 120], 32);
      for (const [u, v, w] of [[6.2, .5, .3], [8.3, .6, .22]]) if (R() < .7) mbBox(b, [HMX(u), Y + w * .6, HMZ(v)], [w * .6, w * .6, w * .5], [22, 24, 22], 10); }
    if (k < 3) for (let i = 0; i < 6; i++) mbBox(b, [HMX(7.7 + R() * 1), Y + 1.605, HMZ(3.5 + R() * 1)], [.04, .003, .02], [220, 214, 196], 32); }
  (STR.drips || (STR.drips = [])).push([HMX(8.2), HMY(4) - .26, HMZ(.5), HMZ(.5)], [HMX(8.4), HMY(1) - .26, HMZ(1.1), HMZ(1.1)]); mbBox(b, [HMX(8.4), HM.y0 + .003, HMZ(1.1)], [.4, .003, .3], [24, 28, 34], 23);
  /* steam risers up the corners of the building, through every floor */
  for (const [u, v] of [[.3, .3], [4.5, 6.7], [8.7, 6.7]]) hmBar(b, u, v, HM.y0, u, v, HMY(4), .035, [96, 70, 48], 2);
  /* a conduit along the stairwell ceiling on every floor */
  for (let k = 1; k <= 4; k++) hmBar(b, 5.95, .3, HMY(k) - .27, 8.7, .3, HMY(k) - .27, .015, [70, 70, 66], 2); }

/* ---------- the camera round his building: it never goes through a wall, a floor or a closed door; when you go through a
   doorway it comes through after you, along the line of the door, instead of jumping; and it moves smoothly ---------- */
function hmCamHit(P, C) { const d = V.sub(C, P), L = V.len(d); let tmin = 1;
  for (const B of STATIC_BOXES.concat(STR.camBoxes || [])) { if (B.yaw || Math.abs(B.c[0] - P[0]) > L + B.h[0] + 1 || Math.abs(B.c[2] - P[2]) > L + B.h[2] + 1) continue; if (B.c[1] + B.h[1] < P[1] - .35) continue;
    let t0 = 0, t1 = 1, ok = true; for (let k = 0; k < 3 && ok; k++) { const lo = B.c[k] - B.h[k] - .12, hi = B.c[k] + B.h[k] + .12; if (Math.abs(d[k]) < 1e-6) { if (P[k] < lo || P[k] > hi) ok = false; continue; }
      let a = (lo - P[k]) / d[k], bb = (hi - P[k]) / d[k]; if (a > bb) [a, bb] = [bb, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, bb); if (t0 > t1) ok = false; }
    if (ok && t0 > 0 && t0 < tmin) tmin = t0; } return tmin; }
{ const uc = updateCamera; updateCamera = function (dt) { uc(dt); try { if (!DRIVE.foot || !FOOT.me || !HM.on || S.camMode === 'cab' || CAM.force) { HM.cs = null; return; } const m = FOOT.me;   /* not in first person: his eyes are the camera */
  if (Math.abs(m.x - 423.5) > 12 || Math.abs(m.z - (HM.z0 + 3.5)) > 12) { HM.cs = null; return; }
  const fy = m.hy ?? groundH(m.x, m.z), P = [m.x, fy + 1.45, m.z], inside = inHome(m.x, m.z); let C = (CAM.raw || CAM.pos).slice();
  if (inside) { const k = Math.max(0, Math.min(3, Math.floor((fy - HM.y0 + .3) / 3.2))), well = k > 0 && m.x - 419 > 4.7 && m.z - HM.z0 < 4.6; const top = well ? HMY(k) + 4.2 : HMY(k + 1) - .5;
    const d = V.sub(C, P), L = V.len(d), Lm = Math.min(L, 3.0); C = V.add(P, V.mul(d, Lm / (L || 1))); C[1] = Math.min(C[1], top); }
  const L0 = V.len(V.sub(C, P)) || 1; let t = hmCamHit(P, C), best = t * L0, BC = C;
  if (t < .97) for (const D of HM.portals || []) { const toD = V.sub(D.c, P), dl = Math.hypot(toD[0], toD[2]); if (dl > 4.5 || dl < .05 || Math.abs(D.c[1] - (P[1] - .35)) > 1.3) continue;
    const sP = V.dot(V.sub(P, D.c), D.n), sC = V.dot(V.sub(C, D.c), D.n); if (sP * sC >= 0) continue;
    const dir = V.norm([toD[0], 0, toD[2]]), C2 = V.add(P, V.mul(dir, L0)); C2[1] = Math.min(C[1], D.c[1] + .8 + (L0 - dl) * .3); const t2 = hmCamHit(P, C2);
    if (t2 * L0 > best + .2) { best = t2 * L0; BC = C2; } }
  const dB = V.sub(BC, P), LB = V.len(dB) || 1, tt = hmCamHit(P, BC), want = V.add(P, V.mul(dB, Math.max(.4 / LB, tt - .04)));
  if (!HM.cs) HM.cs = want.slice(); const pull = V.len(V.sub(want, P)) < V.len(V.sub(HM.cs, P)) - .05;
  for (let i = 0; i < 3; i++) HM.cs[i] += (want[i] - HM.cs[i]) * (1 - Math.exp(-dt * (pull ? 14 : 4.5)));
  if (hmCamHit(P, HM.cs) < .98) HM.cs = want.slice();          // never let the smoothing drag it through a wall
  CAM.pos = HM.cs.slice(); CAM.at = [m.x, fy + 1.15, m.z]; } catch (e) {} }; }

/* walking past the building's own walls and furniture you can get closer (doorways are only 0.9 m wide) */
footBlocked = (function (fb0) { return function (x, z, y) { if (!HM.on || Math.abs(x - 423.5) > 14 || Math.abs(z - (HM.z0 + 3.5)) > 14) return fb0(x, z, y);
  for (const S2 of STATIC_BOXES) { if (Math.abs(S2.c[0] - x) > 12 || Math.abs(S2.c[2] - z) > 12) continue; if (S2.c[1] - S2.h[1] > y + 1.6 || S2.c[1] + S2.h[1] < y + .2) continue;
    const mg = S2.hm ? .15 : .28, c = Math.cos(S2.yaw || 0), sn = Math.sin(S2.yaw || 0), dx = x - S2.c[0], dz = z - S2.c[2], lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.abs(lx) < S2.h[0] + mg && Math.abs(lz) < S2.h[2] + mg) return true; }
  const B = TRUCK.body; if (B) { const l = B.toL([x, B.x[1], z]); if (Math.abs(l[0]) < 2.9 && Math.abs(l[2]) < 1.15) return true; } return false; }; })(footBlocked);
