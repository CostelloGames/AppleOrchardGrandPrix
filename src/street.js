/* ===== the street: a narrow, run-down, packed city street west of the east airstrip =====
   Two rows of shop-fronts and walk-ups face each other across a one-lane road with parked cars, sidewalks (some laid nice,
   some broken up), stoops up to raised doors, basement stairwells, street lamps, neon, trash and vendors.
   Cast 3 fills it: people walking both ways (some on their phones, some reading the paper), people smoking outside the shops,
   sitting on the stoops, leaning on the walls, standing in little groups talking. They loop: walk off one end, come back on the other.
   Everything is drawn in code, in the Orchard's look. */
const STR = { x0: 396, x1: 428, z0: 255, z1: 375, cx: 412, cz: 315, y: 0, roadX: [408.5, 415.5], walkW: [405, 408.5], walkE: [415.5, 419], faceW: 405, faceE: 419,
  peds: [], stoops: [], bldg: [], on: true, built: false };
const inStreet = (x, z, m = 0) => x > STR.x0 - m && x < STR.x1 + m && z > STR.z0 - m && z < STR.z1 + m;
/* ---------- level ground ---------- */
{ const bG = buildGround; buildGround = function () { bG(); try { strGround(); } catch (e) { console.warn('street ground', e); } }; }
function strGround() { let s = 0, n = 0; for (let x = STR.x0; x <= STR.x1; x += 4) for (let z = STR.z0; z <= STR.z1; z += 6) { s += rawHeight(x, z); n++; } STR.y = s / n;
  const N = MAP.n; for (let j = 0; j <= N; j++) { const z = -MAP.half + j * MAP.cell; if (z < STR.z0 - 8 || z > STR.z1 + 8) continue; for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell; if (inStreet(x, z, 6)) HG[j * (N + 1) + i] = STR.y; } }
  strPlan(); strColliders(); }
{ const gH = groundH, gT = groundType;
  groundH = (x, z) => { if (!inStreet(x, z)) return gH(x, z); const y = STR.y;
    for (const S of STR.stoops) if (x > S.x0 && x < S.x1 && z > S.z0 && z < S.z1) { const d = S.side > 0 ? S.x1 - x : x - S.x0; return y + .15 + Math.min(S.n, Math.max(0, Math.ceil((S.depth - d) / S.run))) * S.rise; }
    if ((x > STR.walkW[0] && x < STR.walkW[1]) || (x > STR.walkE[0] && x < STR.walkE[1])) return y + .15;      // the kerb
    if (x < STR.faceW || x > STR.faceE) return y + .15;
    return y; };
  groundType = (x, z) => inStreet(x, z) ? 6 : gT(x, z); }
{ const pT = placeTrees; placeTrees = function () { pT(); for (let i = TREES.length - 1; i >= 0; i--) if (inStreet(TREES[i].x, TREES[i].z, 10)) TREES.splice(i, 1); }; }
/* ---------- the plan: which buildings, how wide, how tall, what each one has ---------- */
const STR_SHOPS = [['LIQUOR', [255, 60, 80]], ['PAWN', [255, 200, 60]], ['NOODLES', [90, 230, 255]], ['LAUNDRY', [140, 255, 140]], ['TATTOO', [255, 80, 220]], ['DINER', [255, 120, 60]],
  ['HOTEL', [255, 70, 70]], ['BAR', [80, 160, 255]], ['CHECKS CASHED', [255, 230, 90]], ['DELI', [120, 255, 200]], ['ARCADE', [200, 90, 255]], ['PHARMACY', [90, 255, 120]], ['GUNS', [255, 90, 50]], ['RECORDS', [255, 140, 200]]];
const STR_WALLS = [[104, 46, 42], [84, 54, 48], [112, 74, 58], [70, 50, 48], [92, 70, 60], [64, 60, 60], [100, 58, 46], [118, 96, 80], [80, 40, 42], [74, 58, 52], [96, 40, 46], [88, 64, 50]];
function strPlan() { if (STR.planned) return; STR.planned = true; const R = rng(9091); STR.bldg = []; STR.stoops = [];
  for (const side of [-1, 1]) { let z = STR.z0 + 2 + R() * 2, k = 0;
    while (z < STR.z1 - 8) { const w = 6 + Math.floor(R() * 6), kind = R() < .62 ? 'shop' : 'walkup', B = { side, z0: z, z1: z + w, floors: 2 + Math.floor(R() * 3), wall: STR_WALLS[Math.floor(R() * STR_WALLS.length)].map(v => v * (.85 + R() * .3)),
        kind, shop: STR_SHOPS[(k * 3 + (side > 0 ? 5 : 0)) % STR_SHOPS.length], awning: [[112, 34, 36], [36, 66, 50], [38, 50, 84], [128, 92, 40], [72, 36, 66], [96, 30, 40]][Math.floor(R() * 6)],
        stripe: R() < .5, fire: R() < .45, basement: R() < .3, broken: R() < .4, tank: R() < .3, ac: 1 + Math.floor(R() * 3), seed: Math.floor(R() * 1e6), depth: 8.5 };
      B.x0 = side < 0 ? STR.x0 : STR.faceE; B.x1 = side < 0 ? STR.faceW : STR.x1;
      if (kind === 'walkup') { const dz = (B.z0 + B.z1) / 2, sd = 1.6, n = 4, rise = .2; B.door = dz; STR.stoops.push(side < 0 ? { side: -1, x0: STR.faceW, x1: STR.faceW + sd, z0: dz - .8, z1: dz + .8, n, rise, run: sd / n, depth: sd } : { side: 1, x0: STR.faceE - sd, x1: STR.faceE, z0: dz - .8, z1: dz + .8, n, rise, run: sd / n, depth: sd }); }
      STR.bldg.push(B); z += w + (R() < .2 ? 1.2 : 0); k++; } } }
function strColliders() { for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].str) STATIC_BOXES.splice(i, 1);
  const y = STR.y; for (const B of STR.bldg) { if (B.home || B.club) continue; const H = B.floors * 3.2 + .6, cx = (B.x0 + B.x1) / 2, hx2 = (B.x1 - B.x0) / 2;
    for (let z = B.z0; z < B.z1 - .01; z += 4) { const z2 = Math.min(B.z1, z + 4); STATIC_BOXES.push({ c: [cx, y + H / 2, (z + z2) / 2], h: [hx2, H / 2, (z2 - z) / 2], yaw: 0, str: 1 }); } }
  for (const C of STR.cars || []) STATIC_BOXES.push({ c: [C.x, y + .75, C.z], h: [.9, .75, 2.15], yaw: 0, str: 1 }); }
/* ---------- drawing it ---------- */
function strMesh() { STR.drips = []; STR.camBoxes = []; for (let i = LAMPS.length - 1; i >= 0; i--) if (LAMPS[i].str) LAMPS.splice(i, 1); const b = MB(), y = STR.y, W = [255, 255, 255], R = rng(4242), T = ATLAS.tiles;
  const box = (c, h, col, mat, faces) => mbBox(b, c, h, col, mat, faces);
  /* the road: asphalt with a dashed centre line, potholes and patches */
  for (let z = STR.z0; z < STR.z1 - .01; z += 2) for (let x = STR.roadX[0]; x < STR.roadX[1] - .01; x += 3.5) { const g = 44 + R() * 10; whQuad(b, [x, y + .01, z + 2], [3.5, 0, 0], [0, 0, -2], null, [g, g, g + 3], 61); }
  for (let z = STR.z0 + 1; z < STR.z1; z += 4) box([STR.cx, y + .02, z], [.07, .005, .9], [190, 170, 80], 32);
  for (let k = 0; k < 14; k++) { const x = STR.roadX[0] + .6 + R() * 5.8, z = STR.z0 + 4 + R() * 112; box([x, y + .015, z], [.3 + R() * .5, .006, .3 + R() * .6], R() < .5 ? [26, 26, 28] : [62, 60, 58], 61); }
  /* sidewalks: 1.5 m slabs, kerbs; some stretches laid nice, some broken up with cracks, heaved and missing slabs, weeds */
  for (const [a0, a1, kx] of [[STR.walkW[0], STR.walkW[1], STR.walkW[1]], [STR.walkE[0], STR.walkE[1], STR.walkE[0]]]) {
    for (let z = STR.z0; z < STR.z1 - .01; z += 1.5) { const bad = Math.sin(z * .07 + a0) > .35, w = a1 - a0;
      for (let x = a0; x < a1 - .01; x += w / 2) { const miss = bad && R() < .12, g = miss ? 44 : bad ? 78 + R() * 18 : 100 + R() * 12, tilt = bad && R() < .3 ? .05 : 0;
        if (miss) { box([x + w / 4, y + .05, z + .75], [w / 4 - .02, .04, .73], [58, 50, 40], 10); if (R() < .6) box([x + w / 4 + (R() - .5) * .5, y + .12, z + .75 + (R() - .5) * .8], [.05, .08, .05], [60, 110, 40], 32); continue; }
        box([x + w / 4, y + .075 + tilt, z + .75], [w / 4 - .025, .075, .73], [g, g - 3, g - 7], 62);
        if (bad && R() < .5) box([x + R() * w / 2, y + .152 + tilt, z + R() * 1.5], [.02 + R() * .3, .002, .015], [40, 38, 36], 10); }
      if (!(bad && R() < .25)) box([kx, y + .08, z + .75], [.1, .09, .74], bad ? [92, 88, 82] : [130, 126, 118], 67); } }
  /* the buildings */
  for (const B of STR.bldg) strBuilding(b, B);
  /* street lamps: tall poles on alternating sides every 16 m (lit at night) */
  for (let z = STR.z0 + 8, s = -1; z < STR.z1 - 4; z += 16, s = -s) { const x = s < 0 ? STR.walkW[1] - .35 : STR.walkE[0] + .35, top = y + 6;
    mbPrism(b, [x, y + .15, z], [x, top, z], .07, .06, [40, 44, 48], 10, 4); mbPrism(b, [x, top, z], [x - s * 1.6, top + .2, z], .04, .04, [40, 44, 48], 10, 4);
    box([x - s * 1.7, top + .05, z], [.28, .08, .16], [60, 62, 66], 10); box([x - s * 1.7, top - .05, z], [.2, .03, .12], W, 38); LAMPS.push({ p: [x - s * 1.7, top - .25, z], r: 13, col: [1, .84, .58], s: 1.35, bloom: true, str: 1 }); }
  /* parked cars along both kerbs, one with a ticket under the wiper */
  STR.cars = []; STR.idle = []; { let ti = 0; for (const s of [-1, 1]) for (let z = STR.z0 + 6 + R() * 4; z < STR.z1 - 6; z += 5.6 + R() * 3) { if (R() < .25) continue; const x = s < 0 ? STR.roadX[0] + 1.05 : STR.roadX[1] - 1.05; STR.cars.push({ x, z }); strCar(b, x, z, s, R, ti++ === 3); } }
  /* road works: barricades with blinking amber lamps, cones, a lit sign, a steel plate over a hole */
  { const z = STR.z0 + 84, x = STR.roadX[1] - 1.4; STR.blink = [];
    box([x - .3, y + .02, z], [1.1, .02, 1.4], [70, 72, 74], 10, { py: 'steel' });
    for (const dz of [-2, 2]) { box([x, y + .85, z + dz], [1, .1, .04], [220, 120, 30], 32, { pz: 'hazard', nz: 'hazard' }); for (const dx of [-.8, .8]) mbPrism(b, [x + dx, y, z + dz], [x + dx, y + .85, z + dz], .03, .03, [200, 200, 196], 32, 3);
      for (const dx of [-.8, .8]) { box([x + dx, y + 1.05, z + dz], [.08, .08, .05], [255, 170, 40], 45); const L = { p: [x + dx, y + 1.3, z + dz - Math.sign(dz) * .3], r: 5, col: [1, .62, .15], s: 1.2, always: true, k: 1, str: 1, near: 26, pri: 1.3, ph: (dx > 0 ? .5 : 0) }; LAMPS.push(L); STR.blink.push(L); } }
    for (let k = 0; k < 5; k++) { const cz = z - 5 + k * 2.4, cx = x - 1.6 - (k % 2) * .2; box([cx, y + .05, cz], [.2, .03, .2], [30, 30, 30], 10); mbPrism(b, [cx, y + .07, cz], [cx, y + .62, cz], .14, .02, [230, 100, 30], 32, 6); box([cx, y + .4, cz], [.09, .04, .09], [230, 230, 226], 32); }
    box([x + .6, y + 1.3, z - 4], [.04, .45, .45], [20, 20, 20], 10); box([x + .55, y + 1.3, z - 4], [.01, .38, .38], [255, 150, 40], 45); for (let k = 0; k < 5; k++) box([x + .54, y + 1.42 - (k % 2) * .18, z - 4.24 + k * .12], [.005, .04, .04], [30, 20, 10], 10);
    mbPrism(b, [x + .6, y, z - 4], [x + .6, y + .85, z - 4], .03, .03, [60, 60, 60], 10, 3); LAMPS.push({ p: [x - .2, y + 1.3, z - 4], r: 4, col: [1, .55, .15], s: .8, always: true, k: 1, str: 1, near: 20, pri: 1.1 }); }
  /* clutter: trash bags, crates, newspaper boxes, hydrants, a dumpster, a hot dog cart, benches, litter */
  const walkX = (s, f) => s < 0 ? STR.walkW[0] + f * (STR.walkW[1] - STR.walkW[0]) : STR.walkE[1] - f * (STR.walkE[1] - STR.walkE[0]);
  for (let k = 0; k < 38; k++) { const s = R() < .5 ? -1 : 1, z = STR.z0 + 3 + R() * 114, x = walkX(s, .08 + R() * .2), kind = R();
    if (STR.stoops.some(S => Math.abs(S.z0 + .8 - z) < 1.4 && Math.sign(S.side) === s)) continue;
    if (kind < .35) for (let j = 0; j < 2 + R() * 3; j++) box([x + (R() - .5) * .6, y + .35, z + (R() - .5) * .8], [.25 + R() * .1, .2 + R() * .12, .24], R() < .6 ? [24, 28, 26] : [40, 50, 40], 10);
    else if (kind < .55) box([x, y + .4, z], [.3, .25, .3], [130, 100, 64], 32, { px: 'crate', nx: 'crate', pz: 'crate', nz: 'crate', py: 'crate' });
    else if (kind < .7) { const c = [[200, 40, 40], [40, 90, 170], [220, 190, 40], [40, 140, 70]][Math.floor(R() * 4)]; box([x, y + .62, z], [.22, .45, .22], c, 32); box([x, y + .98, z], [.2, .04, .2], [30, 30, 30], 10); }
    else if (kind < .8) { box([walkX(s, .95), y + .45, z], [.12, .3, .12], [170, 40, 30], 32); box([walkX(s, .95), y + .78, z], [.09, .05, .09], [150, 30, 24], 32); }
    else if (kind < .9) { box([x, y + .45, z], [.22, .04, .8], [90, 60, 40], 32); for (const dz of [-.6, .6]) box([x, y + .25, z + dz], [.18, .2, .04], [30, 30, 32], 10); }
    else box([x, y + .75, z], [.55, .6, 1.1], [40, 70, 50], 32); }
  { const z = STR.z0 + 52, x = walkX(1, .4); box([x, y + .55, z], [.45, .4, .7], [200, 200, 196], 32); box([x, y + .98, z], [.4, .03, .65], [160, 40, 30], 32); mbPrism(b, [x, y + .95, z], [x, y + 2.3, z], .03, .03, [80, 80, 80], 10, 3);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; whQuad(b, [x, y + 2.35, z], [Math.cos(a) * 1.1, -.35, Math.sin(a) * 1.1], [Math.cos(a + .785) * 1.1 - Math.cos(a) * 1.1, 0, Math.sin(a + .785) * 1.1 - Math.sin(a) * 1.1], null, k % 2 ? [220, 200, 60] : [200, 50, 40], 32, true); }
    box([x, y + 1.25, z + .2], [.5, .25, .02], [255, 200, 80], 45); }
  for (let k = 0; k < 140; k++) { const s = R() < .5 ? -1 : 1, z = STR.z0 + R() * 120, x = R() < .7 ? walkX(s, R()) : STR.roadX[0] + R() * 7; box([x, (x > STR.roadX[0] && x < STR.roadX[1] ? y : y + .15) + .012, z], [.05 + R() * .08, .004, .04 + R() * .06], R() < .5 ? [220, 214, 200] : R() < .5 ? [180, 40, 40] : [90, 120, 160], 32); }
  return mbFinish(b); }
/* one building: facade, shop front or stoop, windows by floor, awning, sign, cornice, roof clutter, fire escape, pipes, graffiti */
function strBuilding(b, B) { const y = STR.y + .15, R = rng(B.seed), s = B.side, fx = s < 0 ? STR.faceW : STR.faceE, out = -s, H = B.floors * 3.2, W = [255, 255, 255], zc = (B.z0 + B.z1) / 2, w = B.z1 - B.z0;
  const wall = B.wall.map(Math.round), dark = wall.map(v => v * .6), box = (c, h, col, mat, faces) => mbBox(b, c, h, col, mat, faces), F = (d) => fx + out * d;   // F(d): d metres out from the wall
  // the block itself, with brick on its face
  if (B.club) box([(B.x0 + B.x1) / 2, y + 3.2 + (H - 3.2) / 2, zc], [(B.x1 - B.x0) / 2, (H - 3.2) / 2, w / 2 - .02], wall, 63); else if (!B.home) box([(B.x0 + B.x1) / 2, y + H / 2, zc], [(B.x1 - B.x0) / 2, H / 2, w / 2 - .02], wall, 63);
  for (let fl = 1; fl < B.floors; fl++) box([F(.06), y + fl * 3.2 - .1, zc], [.06, .07, w / 2 - .05], dark, 63);   // a stone band at each floor
  // cornice and parapet; roof clutter
  box([F(.15), y + H + .2, zc], [.2, .2, w / 2], dark, 63); box([F(.26), y + H - .02, zc], [.1, .06, w / 2], dark.map(v => v * .8), 63); for (let z = B.z0 + .4; z < B.z1 - .2; z += .55) box([F(.32), y + H - .12, z], [.06, .05, .08], dark.map(v => v * .7), 63);   // cornice with dentils box([(B.x0 + B.x1) / 2, y + H + .45, B.z0 + .12], [(B.x1 - B.x0) / 2, .3, .12], dark, 32); box([(B.x0 + B.x1) / 2, y + H + .45, B.z1 - .12], [(B.x1 - B.x0) / 2, .3, .12], dark, 32);
  for (let k = 0; k < B.ac; k++) box([F(-2 - R() * 4), y + H + .45, B.z0 + 1 + R() * (w - 2)], [.5, .4, .6], [150, 150, 146], 32, { px: 'steel', nx: 'steel' });
  if (B.tank) { const tz = zc, tx = F(-5); for (const [dx, dz] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) mbPrism(b, [tx + dx, y + H, tz + dz], [tx + dx, y + H + 1.6, tz + dz], .05, .05, [60, 50, 40], 10, 3); box([tx, y + H + 2.4, tz], [.9, .8, .9], [96, 70, 48], 32, { px: 'plankold', nx: 'plankold', pz: 'plankold', nz: 'plankold' }); }
  // ground floor
  if (B.kind === 'shop') {
    const sw0 = B.z0 + .8, sw1 = B.z1 - .8; let dz = sw0 + (sw1 - sw0) * (R() < .5 ? .2 : .8); if (B.homeDoor) dz = B.z0 + B.homeDoor;
    if (!B.home && !B.club) box([F(.04), y + 1.45, (sw0 + sw1) / 2], [.03, 1.05, (sw1 - sw0) / 2], [58, 52, 44], 32);                               // the window frame
    if (!B.home && !B.club) box([F(.06), y + 1.5, (sw0 + sw1) / 2], [.02, .95, (sw1 - sw0) / 2 - .1], B.broken && R() < .3 ? [30, 34, 40] : [230, 200, 140], B.broken && R() < .3 ? 10 : 37);   // the shop window
    if (!B.home && !B.club) if (B.broken && R() < .5) box([F(.08), y + 1.5, sw0 + (sw1 - sw0) * .3], [.02, .9, .7], [100, 80, 56], 32, { px: 'plankold', nx: 'plankold' });   // boarded up
    if (!B.home && !B.club) box([F(.07), y + 1.05, dz], [.03, 1.05, .55], W, 32, { px: 'door', nx: 'door' });                                         // the door
    if (!B.home && !B.club) box([F(.06), y + .3, (sw0 + sw1) / 2], [.03, .3, (sw1 - sw0) / 2], dark, 32);                                            // stall riser
    // awning: a slanted fabric sheet over the window, striped or plain, with a valance
    const aw = 1.3, ay = y + 2.75; for (let z = sw0 - .2; z < sw1 + .19; z += .5) { const st = B.stripe && Math.floor((z - sw0) / .5) % 2; const col = st ? [168, 156, 132] : B.awning;
      whQuad(b, [F(0), ay, z], [out * aw, -.55, 0], [0, 0, Math.min(.5, sw1 + .2 - z)], null, col, 64, true); }
    for (let z = sw0; z < sw1; z += .9) mbPrism(b, [F(0), ay - .02, z], [F(aw), ay - .57, z], .012, .012, [30, 28, 26], 10, 3);   // the frame under it
    box([F(aw), ay - .7, (sw0 + sw1) / 2], [.01, .16, (sw1 - sw0) / 2 + .2], B.awning, 64);
    (STR.camBoxes || (STR.camBoxes = [])).push({ c: [F(aw / 2), ay - .32, (sw0 + sw1) / 2], h: [aw / 2, .32, (sw1 - sw0) / 2 + .2] });
    (STR.drips || (STR.drips = [])).push([F(aw + .02), ay - .87, sw0 - .1, sw1 + .1]);                                    // rain runs off the awning's edge here
    // the sign: a lit box above the awning in the shop's colour, with a flickering tube on some
    const sc = B.shop[1]; LAMPS.push({ p: [F(1.2), y + 3.2, zc], r: 7, col: sc.map(v => v / 255), s: 1.1, always: true, k: 1, str: 1, near: 26, pri: 1.5 });
    box([F(.1), y + 2.35, dz + .8], [.07, .1, .07], [40, 36, 30], 10); box([F(.16), y + 2.3, dz + .8], [.04, .07, .05], W, 38); LAMPS.push({ p: [F(.5), y + 2.2, dz + .8], r: 4, col: [1, .78, .5], s: .8, str: 1, near: 16, pri: 1.1 });   // a lamp by the door
    box([F(.12), y + 3.35, zc], [.1, .32, Math.min(w / 2 - .5, 2.6)], [20, 20, 24], 32);
    const n = B.shop[0].length, lw = Math.min(w - 1.4, 5.2) / n, flk = Math.floor(n / 2), fl = R() < .5;
    for (let i = 0; i < n; i++) { const ch = B.shop[0][i]; if (ch === ' ') continue; const lwq = Math.min(lw * .98, .5), du = [0, 0, -out * lwq], zc2 = zc + (i - (n - 1) / 2) * lw * -out;
      whQuad(b, [F(.23), y + 3.35 - .26, zc2 - du[2] / 2], du, [0, .52, 0], 'L_' + ch, sc, i === flk && fl ? 46 : 45, true);
      whQuad(b, [F(.225), y + 3.35 - .28, zc2 - du[2] / 2 + .015], du, [0, .52, 0], 'L_' + ch, sc.map(v => v * .25), 32, true); }   // each letter a neon tube with its shadow on the backboard
    if (R() < .6) { const pz = B.z1 - .4; box([F(.6), y + 4.2, pz], [.5, .9, .06], [20, 20, 24], 32); box([F(.6), y + 4.2, pz + .07], [.4, .75, .02], sc, 45); { const word = B.shop[0].replace(' ', '').slice(0, 5); for (let i = 0; i < word.length; i++) for (const fz of [1, -1]) { const zz = pz + .07 + fz * .022, yy = y + 4.2 + .62 - (i + 1) * .27;
      whQuad(b, [F(.6) - fz * .14, yy, zz], [fz * .28, 0, 0], [0, .26, 0], 'L_' + word[i], [22, 16, 18], 10, true); } } LAMPS.push({ p: [F(.7), y + 3.9, pz + .3], r: 4.5, col: sc.map(v => v / 255), s: .8, always: true, k: 1, str: 1, near: 18, pri: 1 }); mbPrism(b, [F(0), y + 4.9, pz], [F(.8), y + 4.9, pz], .03, .03, [50, 50, 50], 10, 3); }   // a hanging neon blade sign
  } else {
    // a walk-up: stoop of four steps with railings up to a raised door, a lamp over it
    const dz = B.door; box([F(.07), y + 1.85, dz], [.04, 1.05, .55], W, 32, { px: 'door', nx: 'door' }); box([F(.1), y + 3, dz], [.08, .08, .7], dark, 32);
    for (let k = 0; k < 4; k++) { const d = 1.6 - k * .4; box([F(d / 2), y + (k + .5) * .2, dz], [d / 2, .1, .8], [92, 76, 66], 65); box([F(d - .02), y + (k + .5) * .2 + .085, dz], [.025, .018, .8], [74, 62, 54], 65); }
    for (const sz of [-.82, .82]) { mbPrism(b, [F(1.6), y + .9, dz + sz], [F(0), y + 1.7, dz + sz], .025, .025, [30, 30, 32], 10, 3); mbPrism(b, [F(1.6), y, dz + sz], [F(1.6), y + .9, dz + sz], .025, .025, [30, 30, 32], 10, 3); }
    box([F(.15), y + 2.95, dz], [.08, .1, .1], W, 38); for (const sz of [-.75, .75]) { box([F(.08), y + 2.3, dz + sz], [.06, .12, .06], [30, 28, 26], 10); box([F(.13), y + 2.32, dz + sz], [.03, .08, .04], [255, 220, 160], 38); }
    LAMPS.push({ p: [F(.9), y + 2.6, dz], r: 5, col: [1, .76, .46], s: 1, str: 1, near: 18, pri: 1.2 });   // sconces either side of the door
    for (const wz of [B.z0 + 1.2, B.z1 - 1.2]) if (Math.abs(wz - dz) > 1.4) { box([F(.05), y + 1.8, wz], [.03, .6, .45], R() < .5 ? [230, 200, 140] : [30, 34, 40], R() < .5 ? 37 : 10); box([F(.07), y + 1.18, wz], [.06, .04, .52], dark, 32); }
  }
  // a basement stairwell beside the stoop or the shop: a dark pit in the sidewalk with a railing, steps going down
  if (B.basement) { const bz = B.kind === 'shop' ? B.z0 + .9 : (B.door < zc ? B.z1 - 1.1 : B.z0 + 1.1), px0 = F(.65);
    box([px0, y - .02, bz], [.6, .02, .7], [8, 8, 10], 10); for (let k = 0; k < 4; k++) box([px0 - out * (.4 - k * .25), y - .1 - k * .2, bz], [.12, .02, .6], [70, 66, 60], 32);
    for (const sz of [-.72, .72]) mbPrism(b, [F(1.25), y + .9, bz + sz], [F(.05), y + .9, bz + sz], .02, .02, [30, 30, 32], 10, 3); mbPrism(b, [F(1.25), y, bz - .72], [F(1.25), y + .9, bz - .72], .02, .02, [30, 30, 32], 10, 3); mbPrism(b, [F(1.25), y, bz + .72], [F(1.25), y + .9, bz + .72], .02, .02, [30, 30, 32], 10, 3); }
  // the upper floors: windows, some lit, some dark, some boarded or broken; ledges
  if (!B.home) for (let fl = 1; fl < B.floors; fl++) { const wy = y + fl * 3.2 + 1.5, nW = Math.max(1, Math.floor(w / 2.4));
    for (let i = 0; i < nW; i++) { const wz = B.z0 + (i + .5) * w / nW, r = R(); const lit = r < .38, board = r > .86, brk = r > .78 && !board;
      box([F(.03), wy, wz], [.03, .72, .48], board ? [110, 86, 60] : lit ? [236, 196, 130] : brk ? [26, 28, 34] : [34, 40, 48], board ? 32 : lit ? 37 : 10, board ? { px: 'plankold', nx: 'plankold' } : null);
      box([F(.05), wy, wz], [.01, .72, .025], dark, 32); box([F(.05), wy, wz], [.01, .02, .48], dark, 32);   // the sash bars
      if (lit) LAMPS.push({ p: [F(.7), wy - .2, wz], r: 4.5, col: R() < .25 ? [.6, .75, 1] : [1, .74, .44], s: .55, str: 1, near: 20, pri: .8 });
      if (brk) box([F(.05), wy + .3, wz - .2], [.01, .15, .12], [150, 170, 190], 32);
      box([F(.08), wy - .78, wz], [.06, .04, .56], dark, 32); if (lit && R() < .3) box([F(.04), wy - .2, wz + .15], [.01, .45, .12], [20, 18, 22], 10); } }   // someone's silhouette in a lit window
  // a fire escape: landings and ladders down the front
  if (B.fire && B.floors > 2) { const ez = B.z0 + w * .35; for (let fl = 1; fl < B.floors; fl++) { const ly = y + fl * 3.2 + .1; box([F(.55), ly, ez], [.5, .03, 1.2], [36, 36, 40], 10);
      mbPrism(b, [F(1.05), ly, ez - 1.2], [F(1.05), ly + .9, ez - 1.2], .02, .02, [36, 36, 40], 10, 3); mbPrism(b, [F(1.05), ly + .9, ez - 1.2], [F(1.05), ly + .9, ez + 1.2], .02, .02, [36, 36, 40], 10, 3); mbPrism(b, [F(1.05), ly, ez + 1.2], [F(1.05), ly + .9, ez + 1.2], .02, .02, [36, 36, 40], 10, 3);
      mbPrism(b, [F(.7), ly, ez + .9], [F(.7), ly - 3.1, ez + .3], .025, .025, [36, 36, 40], 10, 3); } }
  // a drainpipe, a utility box, wires, graffiti
  mbPrism(b, [F(.1), y, B.z1 - .15], [F(.1), y + H, B.z1 - .15], .05, .05, [70, 74, 70], 10, 4);
  if (R() < .6) box([F(.12), y + 1.3, B.z0 + .5], [.1, .3, .22], [100, 104, 96], 32, { px: 'steel', nx: 'steel' });
  if (R() < .55) { const gz = B.z0 + .6 + R() * (w - 1.2), gc = [[255, 80, 200], [80, 220, 255], [255, 220, 60], [120, 255, 120], [240, 240, 240]]; for (let k = 0; k < 6; k++) box([F(.02), y + .5 + R() * 1.1, gz + (R() - .5) * 1.6], [.005, .06 + R() * .18, .1 + R() * .35], gc[Math.floor(R() * 5)], 32); }
  if (R() < .7) { const wz = B.z0 + R() * w; mbPrism(b, [F(.05), y + H - .3, wz], [F(9), y + H - 1.2, wz + (R() - .5) * 6], .01, .01, [16, 16, 18], 10, 3); }
}
function strCar(b, x, z, s, R, ticket) { const y = STR.y, c = [[130, 22, 26], [22, 42, 96], [150, 138, 112], [34, 34, 40], [46, 80, 40], [140, 86, 20], [176, 176, 170], [70, 22, 50], [20, 70, 70]][Math.floor(R() * 9)].map(v => v * (.85 + R() * .25)), dir = R() < .5 ? 1 : -1, W = [255, 255, 255];
  mbBox(b, [x, y + .014, z], [1.02, .002, 2.32], [16, 16, 17], 10); mbBox(b, [x, y + .016, z], [.9, .002, 2.15], [5, 5, 6], 10);   // the dark under the car
  const idle = R() < .14, dk = c.map(v => v * .55), ch = [150, 150, 146];
  mbBox(b, [x, y + .62, z], [.86, .32, 2.1], c, 66); mbBox(b, [x, y + 1.12, z - dir * .15], [.78, .28, 1.05], [22, 26, 32], 68);
  mbBox(b, [x, y + 1.42, z - dir * .15], [.76, .03, 1.0], c, 66);
  for (const sx of [-1, 1]) { mbBox(b, [x + sx * .865, y + .72, z - dir * .1], [.005, .26, .006], dk, 10); mbBox(b, [x + sx * .865, y + .72, z - dir * 1.05], [.005, .26, .006], dk, 10);   // door seams
    mbBox(b, [x + sx * .87, y + .78, z + dir * .35], [.01, .015, .08], ch, 2); mbBox(b, [x + sx * .9, y + 1.0, z + dir * .85], [.06, .05, .08], dk, 66);    // handles, mirrors
    mbBox(b, [x + sx * .79, y + 1.12, z - dir * .15], [.006, .28, .04], c, 66); mbBox(b, [x + sx * .865, y + .4, z], [.01, .04, 2.0], [24, 24, 26], 10); }   // pillar, rocker
  mbBox(b, [x, y + .44, z + dir * 2.12], [.84, .08, .05], ch, 2); mbBox(b, [x, y + .44, z - dir * 2.12], [.84, .08, .05], ch, 2);   // bumpers
  mbBox(b, [x, y + .7, z + dir * 2.11], [.3, .08, .015], [30, 30, 32], 10); for (let k = -3; k <= 3; k++) mbBox(b, [x + k * .08, y + .7, z + dir * 2.12], [.01, .07, .01], ch, 2);   // grille
  mbBox(b, [x, y + .55, z - dir * 2.13], [.18, .06, .01], [210, 206, 180], 32); mbBox(b, [x, y + .55, z - dir * 2.14], [.15, .015, .005], [40, 60, 120], 32);   // plate
  mbBox(b, [x, y + .95, z + dir * 1.5], [.82, .02, .62], c.map(v => v * .9), 66);   // the hood
  for (const [dx, dz] of [[-.82, -1.35], [.82, -1.35], [-.82, 1.35], [.82, 1.35]]) { mbBox(b, [x + dx, y + .33, z + dz], [.1, .33, .33], [18, 18, 20], 10); mbBox(b, [x + dx * 1.13, y + .33, z + dz], [.01, .15, .15], [110, 110, 108], 2); }
  for (const dx of [-.6, .6]) {
    /* headlights: a chrome bezel, a recessed bowl, the lens bulging out of it with a bright pip where it catches light */
    mbBox(b, [x + dx, y + .7, z + dir * 2.105], [.19, .09, .02], ch, 2); mbBox(b, [x + dx, y + .7, z + dir * 2.12], [.15, .065, .02], [20, 20, 22], 10);
    mbBox(b, [x + dx, y + .7, z + dir * 2.14], [.12, .05, .02], idle ? [255, 250, 230] : [118, 122, 126], idle ? 45 : 68); mbBox(b, [x + dx - .05, y + .73, z + dir * 2.162], [.025, .012, .004], idle ? [255, 255, 255] : [210, 214, 220], idle ? 45 : 32);
    /* tail lights: a dark surround, the red lens in segments, a white reverse light */
    mbBox(b, [x + dx, y + .7, z - dir * 2.105], [.2, .08, .02], [18, 16, 16], 10);
    for (const k of [-1, 0, 1]) mbBox(b, [x + dx + k * .12, y + .7, z - dir * 2.13], [.05, .055, .02], idle ? [210, 30, 20] : [96, 14, 12], idle ? 45 : 68);
    mbBox(b, [x + dx * .55, y + .7, z - dir * 2.13], [.025, .04, .015], [160, 160, 156], 68);
    /* wheel arches: a flared lip over each wheel, black inside */
    for (const az of [-1.35, 1.35]) { mbBox(b, [x + Math.sign(dx) * .885, y + .64, z + az], [.03, .05, .42], c, 66); mbBox(b, [x + Math.sign(dx) * .86, y + .55, z + az], [.012, .12, .38], [6, 6, 7], 10); } }
  for (const sx of [-.9, .9]) (STR.drips || (STR.drips = [])).push([x + sx, y + .29, z - 1.9, z + 1.9]);   // rain dripping off the sills
  if (idle) (STR.idle || (STR.idle = [])).push({ x, z, dir, y: y + .72 });   // engine running, lights on
  if (ticket) mbBox(b, [x + .2, y + 1.06, z + dir * .92], [.12, .01, .07], [250, 245, 220], 32);
  if (R() < .3) mbBox(b, [x - .4, y + .9, z + dir * .3], [.01, .2, .3], [60, 70, 80], 32); }   // a dented door panel
/* ---------- the people ---------- */
function strPeople() { const R = rng(777); STR.peds.length = 0; const cast = () => Math.floor(R() * FPS_CAST.length), y0 = STR.y;
  // walkers: both sidewalks, both ways; some on the phone, some reading the paper
  const nW = Math.round(46 * Math.max(0, +(S.population ?? 100)) / 100); for (let k = 0; k < nW; k++) { const s = R() < .5 ? -1 : 1, lane = s < 0 ? STR.walkW[0] + .5 + R() * 2.4 : STR.walkE[0] + .5 + R() * 2.4, dirz = R() < .5 ? 1 : -1, r = R();
    STR.peds.push({ cast: cast(), x: lane, z: STR.z0 + R() * (STR.z1 - STR.z0), dir: dirz > 0 ? Math.PI / 2 : -Math.PI / 2, dz: dirz, sp: .8 + R() * .7, t: R() * 9, walk: true, beh: r < .25 ? 'phone' : r < .42 ? 'paper' : 'walk', lane, mover: true, pause: 0 }); }
  // smokers in front of the shops, leaners on the walls, sitters on the stoops, groups talking
  for (const B of STR.bldg) { const s = B.side, fx = s < 0 ? STR.faceW : STR.faceE, out = -s, face = out > 0 ? 0 : Math.PI;
    if (B.kind === 'shop') { if (R() < .55) STR.peds.push({ cast: cast(), x: fx + out * .55, z: B.z0 + .6 + R() * (B.z1 - B.z0 - 1.2), dir: R() < .5 ? Math.PI / 2 : -Math.PI / 2, t: R() * 9, sph: R() * 4.6, beh: R() < .6 ? 'smoke' : 'lean' });
      if (R() < .35) { const gz = B.z0 + 1 + R() * (B.z1 - B.z0 - 2), gx = fx + out * 1.7; STR.peds.push({ cast: cast(), x: gx, z: gz - .55, dir: Math.PI / 2, t: R() * 9, sph: R() * 5, beh: 'talk' }, { cast: cast(), x: gx, z: gz + .55, dir: -Math.PI / 2, t: R() * 9, sph: R() * 5, beh: R() < .5 ? 'talk' : 'smoke' }); } }
    else { const S = STR.stoops.find(q => Math.abs((q.z0 + q.z1) / 2 - B.door) < .1); if (S && R() < .8) { STR.peds.push({ cast: cast(), x: s < 0 ? S.x0 + .55 : S.x1 - .55, z: B.door + (R() - .5) * .9, dir: face, t: R() * 9, sph: R() * 4.6, beh: 'sit' }); }
      if (R() < .4) STR.peds.push({ cast: cast(), x: fx + out * .5, z: B.z0 + .5, dir: face, t: R() * 9, beh: 'lean' }); } }
  for (const p of STR.peds) p.y0 = y0; }
function strStep(dt) { if (!STR.peds.length) return; const c = CAM.pos; if (Math.abs(c[0] - STR.cx) > 120 || Math.abs(c[2] - STR.cz) > 160) return;
  /* walkers keep their distance from you, the camera and each other. They notice you from a way off (the 'notice' slider), drift aside bit by
     bit as they close in (the 'gradual' slider) and ease back into their line once past; each has their own pace, some quick, some slow
     (the 'mix' slider). How far they step aside is the strength slider for each. */
  const kMe = (+(S.avoidMe ?? 100)) / 100, kCam = S.strangersDodge === false ? 0 : (+(S.avoidCam ?? 100)) / 100, kEach = (+(S.avoidEach ?? 100)) / 100;
  const notice = +(S.avoidNotice ?? 4), ease = (+(S.avoidEase ?? 70)) / 100, mix = (+(S.avoidRandom ?? 50)) / 100;
  const away = typeof townAway === 'function' ? townAway : () => false, out = STR.peds.filter(q => !away(q));
  const me = DRIVE.foot ? FOOT.me : null, cm = CAM.pos;
  for (const p of STR.peds) { p.t += dt * (p.mover ? (p.beh === 'walk' ? 1 : .75) * p.sp / 1.1 * Math.max(.25, p.vm ?? 1) : 1);
    if (!p.mover) continue;
    if (p.pause > 0) { p.pause -= dt; p.walk = p.pause <= 0; continue; } if (p.beh === 'paper' && Math.random() < dt * .04) { p.pause = 2.2; p.walk = false; continue; }
    if (p.rx === undefined) p.rx = Math.abs(Math.sin((p.lane || 0) * 91.7 + (p.z || 0) * 13.3 + (p.cast || 0) * 7.1) * 43758.55) % 1;
    const react = Math.pow(3.5, (p.rx - .5) * 2 * mix), seeAt = notice * Math.sqrt(react), fw = Math.sign(p.dz || 1);
    /* how much this one is stepping aside for something ahead: nothing far off, all of it up close; a sudden switch with 'gradual' at 0 */
    const weight = dz => { if (dz < -.8) return 0; const sharp = dz < Math.min(1.6, seeAt) ? 1 : 0, soft = 1 - Math.max(0, Math.min(1, (dz - .25 * seeAt) / (.75 * seeAt))); return sharp + (soft - sharp) * ease; };
    let off = 0; const want = (ox, oz, halfW, gap, k) => { if (k <= 0) return; const dz = (oz - p.z) * fw; if (Math.abs(ox - p.lane) > halfW * k + .25) return;
      const side = p.dside || ((ox > p.lane) ? -1 : 1), o = (ox + side * gap * k - p.lane) * weight(dz); if (Math.abs(o) > Math.abs(off)) { off = o; p.dside = side; } };
    if (me) want(me.x, me.z, .7, .8, kMe);
    if (cm[1] - (p.y0 ?? STR.y) < 2.6) want(cm[0], cm[2], .8, .9, kCam);
    if (kEach > 0 && !away(p)) for (const q of out) { if (q === p || Math.abs(q.z - p.z) > seeAt + 1) continue; if (q.mover && Math.sign(q.dz || 1) === fw && (q.z - p.z) * fw > 0) continue; want(q.x, q.z, .55, .6, kEach); }
    /* stoops: steer out round the outer edge of any stoop on the way, then drift back */
    for (const St of STR.stoops) { const zc = (St.z0 + St.z1) / 2, dz = (zc - p.z) * fw - .8; if (dz > seeAt || dz < -1.7) continue; if (p.lane < St.x0 - .3 || p.lane > St.x1 + .3) continue;
      const tx = St.side < 0 ? St.x1 + .38 : St.x0 - .38, o = (tx - p.lane) * (dz <= 0 ? 1 : weight(dz)); if (Math.abs(o) > Math.abs(off)) off = o; }
    /* someone in the way: slow behind a slower walker, wait if right on their heels, slow down to pass someone coming the other way */
    let vt = 1; if (kEach > 0 && !away(p)) for (const q of out) { if (q === p) continue; const dz = (q.z - p.z) * fw; if (dz <= 0 || dz > 1.6) continue; if (Math.abs(q.x - (p.lane + off)) > .5) continue;
      if (q.mover && Math.sign(q.dz || 1) === fw) { const qs = (q.sp || 1) * (q.vm ?? 1) * (q.beh === 'walk' ? 1 : .75) / Math.max(.2, (p.sp || 1) * (p.beh === 'walk' ? 1 : .75)); vt = Math.min(vt, dz < .7 ? 0 : Math.min(1, qs * .95)); }
      else if (q.mover) vt = Math.min(vt, .35 + .25 * p.rx); else if (dz < .8) vt = Math.min(vt, .15 + .3 * p.rx); }
    p.vm = (p.vm ?? 1) + (vt - (p.vm ?? 1)) * Math.min(1, dt * (vt < (p.vm ?? 1) ? 5 : 1.5));
    if (Math.abs(off) < .02) p.dside = 0;
    const rate = (6 + (.7 - 6) * ease) * react;   /* sideways pace: brisk when not gradual, a slow drift when it is, times this person's own pace */
    p.x += (p.lane + off - p.x) * Math.min(1, dt * rate); p.z += p.dz * p.sp * (p.beh === 'walk' ? 1 : .75) * dt * p.vm; p.walk = p.vm > .12;
    if (p.z > STR.z1 - 1) p.z = STR.z0 + 1; if (p.z < STR.z0 + 1) p.z = STR.z1 - 1; } }
{ const sm = footStepMates; footStepMates = function (dt) { sm(dt); try { strStep(dt); } catch (e) {} }; }
/* going there */
function strGoto() { if (DRIVE.plane || DRIVE.hoe) DRIVE.plane = DRIVE.hoe = false; DRIVE.foot = false; placeTruck(STR.roadX[0] + 1.6, STR.z0 + 4, -Math.PI / 2); const B = TRUCK.body; B.v = [0, 0, 0]; B.w = [0, 0, 0];
  footOut(); if (FOOT.me) { FOOT.me.x = STR.walkE[0] + 1.6; FOOT.me.z = STR.z0 + 8; FOOT.me.dir = Math.PI / 2; FOOT.cy = null; } footHud(); say('The street · walk up it (H or Y gets you back in the truck)', 3); }
/* build it with the rest of the world */
{ const bh = buildHillMesh; buildHillMesh = function () { const m = bh(); try { MESH.street = strMesh(); strColliders(); strPeople(); } catch (e) { console.warn('street', e); } return m; }; }
/* ---------- lights that come from things on the street ---------- */
/* a car idling at the kerb shines its headlights down the street (the nearest one, when there's a spare beam);
   a smoker's cigarette lights their face on each drag, and now and then someone strikes a lighter: a warm flare for a second */
{ const lf = lightsForFrame; lightsForFrame = function (VP, W2, H2) { if (STR.blink) { const t = performance.now() / 1000; for (const l of STR.blink) l.k = ((t * 1.1 + l.ph) % 1) < .45 ? 1 : .03; } const L = lf(VP, W2, H2); try {
  const c = CAM.pos, put = (p, col) => { if (L.lp.length >= 20) { L.lp.pop(); L.lc.pop(); } L.lp.push(p); L.lc.push(col); };
  if (STR.idle && STR.idle.length && L.hlp.length < 4 - (DRIVE.foot && !FOOT.torch ? 1 : 0)) {   // a slot is always kept for your flashlight, so the street looks the same with it on or off
   const near = STR.idle.map(q => [q, Math.hypot(q.x - c[0], q.z - c[2])]).sort((a, b) => a[1] - b[1])[0];
    if (near && near[1] < 45) { const q = near[0], fade = Math.min(1, (45 - near[1]) / 10), d = V.norm([0, -.06, q.dir]);
      for (const sx of [-.6, .6]) { if (L.hlp.length >= 4 - (DRIVE.foot && !FOOT.torch ? 1 : 0)) break; L.hlp.push([q.x + sx, q.y, q.z + q.dir * 2.18]); L.hld.push(d); L.hlc.push([1, .94, .8, 1.05 * fade * sv('hlStrength')]); L.hls.push([24, Math.cos(.2), Math.cos(.5), 0]); } } }
  if (typeof fpsNear8 === 'function') for (const a of fpsNear8()) { if (a.walk || !(a.smoke || a.beh === 'smoke')) continue; const y = groundH(a.x, a.z), sph = a.sph || 0;
    const lt = (a.t + sph * 7.3) % 26; if (lt < 1.3) { const fl = .75 + .35 * Math.sin(performance.now() / 37 + sph) * Math.sin(performance.now() / 61); put([a.x, y + 1.5, a.z, 3.2], [1, .6, .22, 1.7 * fl * Math.min(1, lt * 6)]); continue; }
    if (a.cast !== undefined) { const ph = (a.t + sph) % 4.6; if (ph > 1.9 && ph < 3) put([a.x, y + 1.55, a.z, 1.8], [1, .28, .06, .9 + .2 * Math.sin(performance.now() / 90)]); } }
  } catch (e) {} return L; }; }
/* the chase camera on foot never ends up inside a car or a wall: it slides in toward you, then eases back out */
{ const uc = updateCamera; updateCamera = function (dt) { uc(dt); CAM.raw = CAM.pos.slice(); try { if (!DRIVE.foot || !FOOT.me) return; const m = FOOT.me, t = [m.x, groundH(m.x, m.z) + 1.45, m.z], p = CAM.pos, d = V.sub(p, t), L = V.len(d); if (L < .3) return;
  let tmin = 1; for (const B of STATIC_BOXES.concat(STR.camBoxes || [])) { if (B.yaw || Math.abs(B.c[0] - t[0]) > L + B.h[0] + 1 || Math.abs(B.c[2] - t[2]) > L + B.h[2] + 1) continue;
    let t0 = 0, t1 = 1, ok = true; for (let k = 0; k < 3 && ok; k++) { const lo = B.c[k] - B.h[k] - .2, hi = B.c[k] + B.h[k] + .2; if (Math.abs(d[k]) < 1e-6) { if (t[k] < lo || t[k] > hi) ok = false; continue; }
      let a = (lo - t[k]) / d[k], b = (hi - t[k]) / d[k]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) ok = false; }
    if (ok && t0 > 0 && t0 < tmin) tmin = t0; }
  const want = Math.max(.45 / L, tmin - .03); FOOT.camK = Math.min(want, (FOOT.camK ?? 1) + dt * 1.2);
  if (FOOT.camK < .999) for (let k = 0; k < 3; k++) p[k] = t[k] + d[k] * FOOT.camK; } catch (e) {} }; }

/* the population slider rebuilds the crowd */
UI.onChange.push(k => { if (k === 'population') try { strPeople(); } catch (e) {} });
