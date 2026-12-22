/* ===== the island (part 2, loaded after the scenery): the whole island dressed, by theme =====
   On the island the scenery isn't strung along the course: it covers the island, by zone (beach, inland, the rocky side, the volcano) and by
   the map look's island theme: tropical paradise (palms, jungle, flowers, umbrellas, huts, sailboats), lava island like Hawaii (black sand and
   rock, jungle, glowing lava running down the volcano, steam, smoke), the highland isle like Scotland (heather, pines, stone walls, standing
   stones, castle ruins, sheep, sea stacks, a lighthouse, fishing boats). Out at sea: little islets, sea stacks and boats. Looks that aren't
   made for the island get the tropical set in their own colours. */
if (ISLAND && typeof S !== 'undefined') { S.raceWater = true; }
const ISLE = { key: '' };
const isleTheme = K => K.isle || (K.scen && K.scen.k === 'tropic' ? 'tropic' : K.night ? 'lava' : ['pine', 'romania', 'spooky', 'storm'].includes(K.scen && K.scen.k) ? 'scot' : 'tropic');
/* a flat shape lying on the ground (pts are [x, z] offsets), slightly above it */
function isleFlat(b, X, Z, pts, col, mt, lift) { const id = pts.map(q => mbVert(b, [X + q[0], groundH(X + q[0], Z + q[1]) + (lift || .06), Z + q[1]], col, mt || 10)); for (let k = 1; k + 1 < id.length; k++) b.i.push(id[0], id[k], id[k + 1]); }
const ISLE_ICONS = {
  heather(P, R) { for (let q = 0; q < 3; q++) P(XC(8, (R() - .5) * 2, .3, .6 + R() * .4, .35), [[150, 90, 160], [170, 110, 180], [120, 80, 130]][q], .01 * q); },
  sheep(P, R) { P(XC(10, 0, .75, .7, .45), [240, 238, 230]); P(XC(8, .75, .85, .24, .2), [40, 36, 34]); for (const x of [-.4, .4]) P(XR(x - .06, 0, x + .06, .45), [40, 36, 34]); },
  stones(P, R) { for (let q = 0; q < 3; q++) { const x = -1.6 + q * 1.6, h = 2.2 + R() * 1.6; P([[x - .4, 0], [x + .4, 0], [x + .32, h], [x - .3, h * .95]], [118, 116, 112], .01 * q); } },
  wall(P, R) { for (let q = 0; q < 5; q++) P(XR(-2.5 + q, 0, -1.5 + q, .7 + R() * .2), [[130, 128, 122], [110, 108, 104]][q % 2]); },
  castle(P, R, C, k) { const g = [126, 122, 116]; P(XR(-4, 0, 4, 5), g); for (let q = 0; q < 5; q++) P(XR(-4 + q * 1.8, 5, -3.2 + q * 1.8, 5.8), g); P(XR(3, 0, 5, 9), [116, 112, 106]); P(XR(-5, 0, -3, 7.5), [116, 112, 106]); P(XR(-.6, 0, .6, 2.2), [30, 28, 30], .04); P([[-.6, 2.2], [.6, 2.2], [0, 2.8]], [30, 28, 30], .04); P(XR(3.6, 6, 4.2, 7), [30, 28, 30], .04); },
  blackrock(P, R) { for (let q = 0; q < 3; q++) { const x = (R() - .5) * 3, w = .7 + R() * 1.3, h = .5 + R() * 1.6, v = 26 + R() * 22; P([[x - w, 0], [x - w * .7, h * .8], [x, h], [x + w * .7, h * .6], [x + w, 0]], [v, v * .95, v * 1.02]); } },
  steam(P, R) { P([[-.8, 0], [.8, 0], [.3, .4], [-.3, .4]], [40, 36, 36]); for (let q = 0; q < 5; q++) P(XC(8, (R() - .5) * .6 + q * .15, 1 + q * 1.1, .4 + q * .25), [236, 236, 240], .01 * q); },
  lavacrack(P, R) { P([[-1.5, 0], [1.6, 0], [.4, .25], [-.5, .2]], [30, 28, 30]); P([[-1.2, .02], [1.2, .02], [.2, .14], [-.4, .12]], [255, 110, 20], .02, XG); },
  sailboat(P, R) { const c = [[250, 250, 248], [230, 60, 50], [40, 100, 200]][Math.floor(R() * 3)]; P([[-2.4, .2], [2.6, .2], [2, -.5], [-2, -.5]], c); P(XR(-.05, .2, .05, 6), [200, 200, 205]); P([[.1, .8], [.1, 5.8], [2.4, .8]], [250, 250, 246], .02); P([[-.1, 1.2], [-.1, 5], [-1.8, 1.2]], [250, 250, 246], .03); },
  yacht(P, R) { P([[-5, .1], [5, .1], [6, .9], [-4.6, .9]], [250, 250, 252]); P([[-3, .9], [2.6, .9], [2, 2.2], [-2.4, 2.2]], [244, 244, 248]); P(XR(-2, 1.3, 1.6, 1.8), [40, 60, 90], .03); P([[-1.6, 2.2], [1, 2.2], [.6, 3], [-1.2, 3]], [240, 240, 244]); },
  fishboat(P, R) { P([[-2.6, .2], [2.6, .2], [3, .9], [-2.8, .9]], [40, 90, 70]); P(XR(-1.6, .9, .4, 2.2), [220, 210, 190]); P(XR(-.05, .9, .05, 4), [120, 90, 60]); P(XR(-1.3, 1.4, .1, 1.8), [40, 50, 60], .03); },
  rowboat(P, R) { P([[-1.6, 0], [1.6, 0], [2, .6], [-2, .6]], [150, 96, 56]); P(XR(-1.8, .55, 1.8, .65), [110, 70, 40], .02); },
  fern: XI.fern, bigflower: XI.bigflower, parrot: XI.parrot, umbrella: XI.umbrella, hut: XI.hut, surfboards: XI.surfboards, flamingo: XI.flamingo, tiki: XI.tiki, crab: XI.crab, shells: XI.shells, lighthouse: null, totem: XI.totem, ruin: XI.ruin };
/* pick by theme and zone: [name, weight]; 'palm', 'bush', 'pine', 'stack', 'boulder', 'lighthouse' are drawn by the scenery kinds below */
const ISLE_SETS = {
  tropic: { beach: [['palm', 6], ['umbrella', 1.4], ['hut', .7], ['surfboards', .7], ['flamingo', .5], ['tiki', .8], ['crab', .4], ['shells', .4], ['bush', .8]],
    inland: [['palm', 5], ['bush', 3], ['fern', 2], ['bigflower', 1.2], ['parrot', .4], ['totem', .2], ['ruin', .15]], rocky: [['boulder', 3], ['palm', 2.5], ['stack', .8], ['bush', 1], ['lighthouse', .08]], volcano: [['boulder', 2], ['fern', 1], ['bush', 1]] },
  lava: { beach: [['palm', 5], ['blackrock', 3], ['tiki', .8], ['umbrella', .6], ['hut', .4]], inland: [['palm', 4], ['fern', 3], ['bush', 2], ['bigflower', 1], ['blackrock', 1.5], ['steam', .5]],
    rocky: [['blackrock', 4], ['stack', 1], ['palm', 1.5], ['steam', .4], ['lighthouse', .06]], volcano: [['blackrock', 4], ['lavacrack', 2], ['steam', 1.2]] },
  scot: { beach: [['boulder', 3], ['rowboat', .5], ['heather', 1.5], ['wall', .6]], inland: [['heather', 5], ['pine', 3], ['wall', 1.2], ['sheep', 1.4], ['stones', .3], ['boulder', 1], ['castle', .08]],
    rocky: [['boulder', 4], ['stack', 1.2], ['heather', 1.5], ['lighthouse', .1], ['castle', .05]], volcano: [['boulder', 3], ['heather', 2]] } };
const islePick = (L, R) => { const tot = L.reduce((a, x) => a + x[1], 0); let r = R() * tot; for (const x of L) { r -= x[1]; if (r <= 0) return x[0]; } return L[0][0]; };
function isleIcon(b, name, X, Y, Z, s, R, C, th) { const a0 = R() * 3.14;
  if (name === 'palm') { SC_KINDS.palm(b, X, Y, Z, s * (.95 + R() * .5), R, th === 'lava' ? { t: [90, 70, 50], a: [30, 120, 50], b: [60, 150, 60] } : C); if (R() < .4) for (let k = 0; k < 3; k++) scPoly(b, X, Y, Z, a0, s, [[-.2 + k * .2, 5.0], [k * .2, 4.8], [.2 + k * .2, 5.0], [k * .2, 5.2]], [120, 84, 40], .12); return; }
  if (name === 'bush') { SC_KINDS.tropic.call(null, b, X, Y, Z, s, (() => { let f = true; return () => { if (f) { f = false; return .7; } return R(); }; })(), C); return; }
  if (name === 'pine') { SC_KINDS.pine(b, X, Y, Z, s * (.9 + R() * .5), R, { t: [80, 60, 44], a: [30, 74, 52], b: [44, 92, 62] }); return; }
  if (name === 'boulder' || name === 'stack' || name === 'lighthouse') { SC_KINDS.island(b, X, Y, Z, s, (() => { let f = 0; return () => { f++; if (f === 1) return -1; if (f === 2) return name === 'boulder' ? .2 : name === 'stack' ? .5 : .97; return R(); }; })(), C); return; }
  const ic = ISLE_ICONS[name]; if (!ic) return; const sc = s * (name === 'castle' ? 1.6 : 1.25);
  for (let j = 0; j < 2; j++) ic((pts, col, off, mt) => { scPoly(b, X, Y, Z, a0 + j * Math.PI / 2, sc, pts, col, off, mt); if (off) scPoly(b, X, Y, Z, a0 + j * Math.PI / 2, sc, pts, col, -off, mt); }, rng(Math.floor(X * 13 + Z * 7)), C, 0); }
/* the volcano: glowing lava in the crater, rivers of lava down the far flank (never across a road), a column of smoke drifting off */
function isleVolcanoDress(b, th) { const V = ISLE_V; if (th === 'scot') { for (let q = 0; q < 6; q++) { const a = q * 1.05, r = V.cr + 2; isleFlat(b, V.x + Math.cos(a) * r, V.z + Math.sin(a) * r, XC(6, 0, 0, 3, 3), [120, 140, 100]); } return; }
  const lava = th === 'lava', floor = isleVolcano(V.x, V.z); { const pts = []; for (let q = 0; q < 20; q++) { const a = q / 20 * 6.2832; pts.push([V.x + Math.cos(a) * V.cr * .75, floor + 1.2, V.z + Math.sin(a) * V.cr * .75]); } const id = pts.map(p => mbVert(b, p, [255, lava ? 120 : 100, 20], 39)); for (let k = 1; k + 1 < id.length; k++) b.i.push(id[0], id[k], id[k + 1]); }
  if (lava || th === 'tropic') { const R = rng(99), flows = lava ? 5 : 2; for (let f = 0; f < flows; f++) { let a = -1.2 + f * .55 + (R() - .5) * .3, x = V.x + Math.cos(a) * (V.cr + 1), z = V.z + Math.sin(a) * (V.cr + 1), w = lava ? 2.6 : 1.6, prev = null;
      for (let st = 0; st < 70; st++) { const e = .8, gx = groundH(x + e, z) - groundH(x - e, z), gz = groundH(x, z + e) - groundH(x, z - e), gl = Math.hypot(gx, gz) || 1, dx = -gx / gl, dz = -gz / gl, nx = -dz, nz = dx;
        if (rallyDist(x, z) < 14 || isleInland(x, z) < 5) break; const y = groundH(x, z) + .1, L = [x + nx * w, y, z + nz * w], Rr = [x - nx * w, y, z - nz * w];
        if (prev) { const c = [255, 90 + (st % 3) * 25, 10], i0 = mbVert(b, prev[0], c, 39), i1 = mbVert(b, prev[1], c, 39), i2 = mbVert(b, Rr, c, 39), i3 = mbVert(b, L, c, 39); b.i.push(i0, i1, i2, i0, i2, i3); }
        prev = [L, Rr]; x += dx * 3 + (R() - .5) * 1.2; z += dz * 3 + (R() - .5) * 1.2; w = Math.max(.8, w * .985); } } }
  /* smoke: puffs rising out of the crater, growing and leaning off with the wind */
  const R = rng(5); for (let q = 0; q < 26; q++) { const h = 6 + q * 4.2, x = V.x + q * q * .09 + (R() - .5) * 3, z = V.z - q * 1.4 + (R() - .5) * 3, r = 5 + q * 1.1, v = lava ? 90 + q * 3 : 200 + q;
    for (let j = 0; j < 3; j++) scPoly(b, x, floor + h, z, j * 1.047, 1, XC(10, 0, 0, r, r * .8), [v, v, v + (lava ? 0 : 6)]); } }
/* out at sea: islets with palms (or rocks), sea stacks and boats at anchor */
function isleSea(b, th, C) { const R = rng(424); for (let q = 0; q < 46; q++) { const a = R() * 6.2832, r = isleCoastR(a) + 40 + R() * 220, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 500 || Math.abs(z) > 500) continue; const wl = +(S.raceWaterY ?? 1.3), kind = R();
    if (kind < .3) { /* an islet: a mound of sand with palms (rocks and heather in the highlands) */ const rr = 6 + R() * 10, col = th === 'scot' ? [110, 120, 80] : th === 'lava' ? [40, 38, 40] : [244, 228, 180];
      for (let j = 0; j < 3; j++) scPoly(b, x, wl - 1.5, z, j * 1.047, 1, XA(0, 0, 0, rr, 0, 3.1416, 10).slice(0, 11).map(p => [p[0], p[1] * .22]), col);
      for (let k = 0; k < 2 + Math.floor(R() * 4); k++) { const px = x + (R() - .5) * rr, pz = z + (R() - .5) * rr; if (th === 'scot') SC_KINDS.pine(b, px, wl, pz, .8, R, { t: [80, 60, 44], a: [30, 74, 52], b: [44, 92, 62] }); else SC_KINDS.palm(b, px, wl, pz, .9 + R() * .4, R, C); } }
    else if (kind < .6) SC_KINDS.island(b, x, wl - 2, z, 1.4 + R(), (() => { let f = 0; return () => { f++; if (f === 1) return -1; if (f === 2) return .5; return R(); }; })(), C);
    else isleIcon(b, th === 'scot' ? (R() < .6 ? 'fishboat' : 'rowboat') : (R() < .55 ? 'sailboat' : 'yacht'), x, wl - .1, z, 1, R, C, th); } }
if (ISLAND) { const sc0 = sceneryCheck; sceneryCheck = function () { const K = rtMap(), th = isleTheme(K), key = (RALLY.course ? RALLY.course.name : '') + '|' + RT_MAPS.indexOf(K) + '|' + (S.raceScenery !== false) + '|' + (S.raceExtras !== false);
    if (key === ISLE.key) return; ISLE.key = key; MESH.scen = null; MESH.twist = null; SCEN.key = key; if (S.raceScenery === false || !RALLY.course) return;
    try { const b = MB(), C = Object.assign({ t: [140, 100, 64], a: [40, 160, 80], b: [80, 196, 100], c: [255, 110, 160], d: [255, 214, 90], e: [0, 190, 210] }, (K.scen && K.scen.k === 'tropic' && K.scen.c) || {}, K.isle === 'lava' ? K.scen.c : {}), set = ISLE_SETS[th], R = rng(777), wl = +(S.raceWaterY ?? 1.3);
      for (let gx = -470; gx <= 470; gx += 10) for (let gz = -470; gz <= 470; gz += 10) { const x = gx + (R() - .5) * 8, z = gz + (R() - .5) * 8, d = isleInland(x, z), y = groundH(x, z);
        if (d < 4 || y < wl + .3) { R(); R(); continue; } const rd = rallyDist(x, z); if (rd < 13 || isleOnBridge(x, z, 20)) { R(); R(); continue; }
        const vr = Math.hypot(x - ISLE_V.x, z - ISLE_V.z), zone = vr < 120 ? 'volcano' : d < 36 && isleRocky(x, z) < .5 ? 'beach' : isleRocky(x, z) > .6 && d < 90 ? 'rocky' : 'inland';
        const dens = zone === 'volcano' ? .22 : zone === 'beach' ? .38 : zone === 'rocky' ? .4 : .55; if (R() > dens * (rd < 40 ? 1.25 : 1)) { R(); continue; }
        isleIcon(b, islePick(set[zone], R), x, y - .1, z, .9 + R() * .5, rng(Math.floor(R() * 1e6)), C, th); }
      isleVolcanoDress(b, th); isleSea(b, th, C); isleBridges(b, th); islePiersEtc(b, th);
      MESH.scen = b.i.length ? mbFinishChunked(b, 48) : null; if (MESH.scen) MESH.scen.tris = b.i.length / 3; } catch (e) { console.warn('island scenery', e); MESH.scen = null; } }; }
SC_KINDS.island = function (b, X, Y, Z, s, R, C) { const k = isleRocky(X, Z);
  if (R() > k) { const q = R(); if (q < .7) SC_KINDS.tropic(b, X, Y, Z, s, R, C); else { const icons = ['umbrella', 'hut', 'surfboards', 'flamingo', 'tiki', 'crab'], ic = XI[icons[Math.floor(R() * icons.length)]], a0 = R() * 3.14; for (let j = 0; j < 2; j++) ic((pts, col, off, mt) => { scPoly(b, X, Y, Z, a0 + j * Math.PI / 2, s * 1.3, pts, col, off, mt); if (off) scPoly(b, X, Y, Z, a0 + j * Math.PI / 2, s * 1.3, pts, col, -off, mt); }, rng(7), C, 0); } return; }
  const q = R(), a0 = R() * 3.14;
  if (q < .4) { /* a boulder heap */ for (let j = 0; j < 2; j++) { const a = a0 + j * Math.PI / 2; for (let n = 0; n < 3; n++) { const x = (R() - .5) * 3, w = .8 + R() * 1.4, h = .6 + R() * 1.8, v = 96 + R() * 50; scPoly(b, X, Y, Z, a, s, [[x - w, 0], [x - w * .8, h * .7], [x - w * .2, h], [x + w * .6, h * .8], [x + w, 0]], [v, v * .96, v * .9]); } } return; }
  if (q < .62) { /* a sea stack / tall rock */ const h = 4 + R() * 6; for (let j = 0; j < 2; j++) { const a = a0 + j * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-1.6, 0], [1.5, 0], [1.1, h * .6], [.5, h], [-.6, h * .9], [-1.2, h * .5]], j ? [120, 116, 110] : [140, 134, 126]); scPoly(b, X, Y, Z, a, s, [[-.7, h * .88], [.5, h * .98], [.3, h + .25], [-.5, h + .2]], [70, 120, 60], .02); } return; }
  if (q < .95) { /* a pine bent by the wind */ SC_KINDS.pine(b, X, Y, Z, s * (.8 + R() * .4), R, { t: [90, 64, 44], a: [40, 90, 60], b: [56, 110, 70] }); return; }
  /* a lighthouse */ for (let j = 0; j < 2; j++) { const a = a0 + j * Math.PI / 2; for (let n = 0; n < 6; n++) scPoly(b, X, Y, Z, a, s, [[-1.1 + n * .08, n * 1.6], [1.1 - n * .08, n * 1.6], [1.1 - (n + 1) * .08, (n + 1) * 1.6], [-1.1 + (n + 1) * .08, (n + 1) * 1.6]], n % 2 ? [250, 250, 245] : [210, 40, 40]);
    scPoly(b, X, Y, Z, a, s, [[-.7, 9.6], [.7, 9.6], [.7, 10.8], [-.7, 10.8]], [255, 236, 150], 0, 39); scPoly(b, X, Y, Z, a, s, [[-.9, 10.8], [.9, 10.8], [0, 11.8]], [40, 40, 44]); } };
/* clearer air on the island: you can see the volcano and the far shore (the farm keeps its own haze) */
if (ISLAND) { const ri = raceMenuInit; raceMenuInit = function () { const r = ri.apply(this, arguments); S.fog = 45; return r; }; }
/* ---- horizontal and free shapes (for decks, roofs, hulls) ---- */
function isleQuad(b, A, B, C, D, col, mt) { const i0 = mbVert(b, A, col, mt || 10), i1 = mbVert(b, B, col, mt || 10), i2 = mbVert(b, C, col, mt || 10), i3 = mbVert(b, D, col, mt || 10); b.i.push(i0, i1, i2, i0, i2, i3); }
/* a box from a centre, half sizes along u (x), up (y), v (z) */
function isleBox(b, c, u, h, col, mt) { const v = [-u[1], u[0]], P = (sx, sy, sz) => [c[0] + u[0] * sx * h[0] + v[0] * sz * h[2], c[1] + sy * h[1], c[2] + u[1] * sx * h[0] + v[1] * sz * h[2]];
  const f = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]];
  for (const q of f) isleQuad(b, P(...q[0]), P(...q[1]), P(...q[2]), P(...q[3]), q === f[4] ? col.map(x => Math.min(255, x * 1.08)) : col, mt); }
/* the bridges where the Coast road crosses the channels: a deck with fascia, piers down into the water, railings, lamps, and towers by theme */
function isleBridges(b, th) { const wl = +(S.raceWaterY ?? 1.3), sty = { tropic: { deck: [236, 236, 228], rail: [0, 170, 200], pier: [220, 220, 214], tower: [250, 250, 245] }, lava: { deck: [44, 40, 42], rail: [255, 120, 30], pier: [30, 28, 30], tower: [36, 32, 34] }, scot: { deck: [140, 136, 128], rail: [90, 86, 80], pier: [128, 124, 116], tower: [120, 116, 108] } }[th];
  for (const X of ISLE_X) { const u = X.u, n = [-u[1], u[0]], hw = 8.2, P = (al, la) => [X.c[0] + u[0] * al + n[0] * la, X.c[1] + u[1] * al + n[1] * la];
    for (let al = -44; al < 44; al += 4) { const p = P(al + 2, 0), y = groundH(p[0], p[1]);   /* the deck's sides and the rails, a slice at a time so they follow the road */
      { const fy0 = wl - 1; isleBox(b, [p[0], y - .3, p[1]], u, [2.02, .36, hw], sty.deck); if (Math.round(al) % 8 === 0) isleBox(b, [p[0], y + .07, p[1]], u, [1, .02, .12], th === 'scot' ? [230, 226, 210] : [255, 214, 40]);
        for (const sd of [-1, 1]) { const q = P(al + 2, sd * (hw + .3)); isleBox(b, [q[0], (y + .1 + fy0) / 2, q[1]], u, [2.02, (y + .1 - fy0) / 2, .35], sty.deck.map(c => c * .9)); } }
      for (const sd of [-1, 1]) { const q = P(al + 2, sd * hw); isleBox(b, [q[0], y + .55, q[1]], u, [2, .05, .12], sty.rail, th === 'lava' ? 39 : 10); }
      if (Math.round(al) % 12 === 0) for (const sd of [-1, 1]) { const q = P(al + 2, sd * hw); isleBox(b, [q[0], y + .3, q[1]], u, [.08, .3, .08], sty.rail); if (Math.round(al) % 24 === 0) { isleBox(b, [q[0], y + 2.2, q[1]], u, [.06, 2.2, .06], [60, 60, 66]); isleBox(b, [q[0] - n[0] * sd * .5, y + 4.3, q[1] - n[1] * sd * .5], u, [.25, .1, .2], [255, 236, 160], 39); } }
      if (Math.round(al) % 16 === 0) for (const sd of [-1, 1]) { const q = P(al + 2, sd * (hw - 1.5)), top = y - 1.2; isleBox(b, [q[0], (top + wl - 6) / 2, q[1]], u, [.9, (top - wl + 6) / 2, .9], sty.pier); } }
    /* towers at each end: white sail-shaped pylons with cables (tropic), black stone gates with fire (lava), stone arches (highlands) */
    for (const e of [-1, 1]) { const al = e * 40, y = groundH(...P(al, 0));
      for (const sd of [-1, 1]) { const q = P(al, sd * (hw + .8)); if (th === 'scot') { isleBox(b, [q[0], y + 3, q[1]], u, [1.2, 3, 1.2], sty.tower); isleBox(b, [q[0], y + 6.4, q[1]], u, [1.5, .4, 1.5], [104, 100, 94]); }
        else { isleBox(b, [q[0], y + 6, q[1]], u, [.6, 6, .6], sty.tower); if (th === 'lava') isleBox(b, [q[0], y + 12.6, q[1]], u, [.5, .5, .5], [255, 130, 20], 39);
          if (th === 'tropic') for (let k = 1; k <= 5; k++) { const a = P(al, sd * (hw + .8)), m = P(al - e * k * 7, sd * hw), y2 = groundH(m[0], m[1]); isleQuad(b, [a[0], y + 11.5, a[1]], [a[0], y + 11.8, a[1]], [m[0], y2 + .9, m[1]], [m[0], y2 + .6, m[1]], [240, 240, 240]); } } }
      if (th === 'scot') { const q = P(al, 0); isleBox(b, [q[0], y + 6.9, q[1]], u, [1, .6, hw + 1.6], sty.tower); } } } }
/* piers on the beach side: boardwalks out over the water, some with a seafood shack at the end; beach bars on the sand; a boat wrecked in the shallows */
function islePiersEtc(b, th) { const wl = +(S.raceWaterY ?? 1.3), R = rng(2024), wood = th === 'lava' ? [80, 64, 50] : th === 'scot' ? [110, 96, 80] : [176, 132, 84], made = [];
  for (let q = 0; q < 160 && made.length < 6; q++) { const a = R() * 6.2832, r0 = isleCoastR(a) + (fbm(a * 3 + 5, 1.3, 2) - .5) * 30, x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0; if (isleRocky(x0, z0) > .35 || made.some(m => Math.hypot(m[0] - x0, m[1] - z0) < 120) || isleChDist(x0, z0)[0] < 60) continue;
    made.push([x0, z0]); const u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], L = 34 + R() * 24, y = wl + 1.3, s0 = -14;
    for (let s = s0; s < L; s += 2) { const p = [x0 + u[0] * s, z0 + u[1] * s]; isleBox(b, [p[0], y, p[1]], u, [1, .08, 1.6], wood.map(c => c * (s % 4 ? 1 : .92))); if (s % 6 === 0) for (const sd of [-1, 1]) { const g = Math.min(groundH(p[0] + n[0] * sd * 1.5, p[1] + n[1] * sd * 1.5), wl); isleBox(b, [p[0] + n[0] * sd * 1.5, (y + g - 1) / 2, p[1] + n[1] * sd * 1.5], u, [.12, (y - g + 1) / 2 + .5, .12], wood.map(c => c * .8)); } }
    const end = [x0 + u[0] * L, z0 + u[1] * L]; isleBox(b, [end[0], y, end[1]], u, [5, .1, 5], wood);
    if (made.length % 2) { /* a seafood shack on the end: walls, a thatched (or tin) roof, a lit sign, tables with umbrellas */ isleBox(b, [end[0] + u[0] * 1.5, y + 1.5, end[1] + u[1] * 1.5], u, [2.4, 1.4, 3], th === 'scot' ? [220, 214, 200] : [240, 220, 170]);
      isleQuad(b, [end[0] - u[0] * 1.6 + n[0] * 3.8, y + 2.8, end[1] - u[1] * 1.6 + n[1] * 3.8], [end[0] + u[0] * 4.6 + n[0] * 3.8, y + 2.8, end[1] + u[1] * 4.6 + n[1] * 3.8], [end[0] + u[0] * 4.6, y + 4.4, end[1] + u[1] * 4.6], [end[0] - u[0] * 1.6, y + 4.4, end[1] - u[1] * 1.6], th === 'scot' ? [120, 60, 50] : [200, 160, 90]);
      isleQuad(b, [end[0] - u[0] * 1.6 - n[0] * 3.8, y + 2.8, end[1] - u[1] * 1.6 - n[1] * 3.8], [end[0] + u[0] * 4.6 - n[0] * 3.8, y + 2.8, end[1] + u[1] * 4.6 - n[1] * 3.8], [end[0] + u[0] * 4.6, y + 4.4, end[1] + u[1] * 4.6], [end[0] - u[0] * 1.6, y + 4.4, end[1] - u[1] * 1.6], th === 'scot' ? [110, 56, 46] : [186, 148, 80]);
      isleBox(b, [end[0] - u[0] * 1.1, y + 3.4, end[1] - u[1] * 1.1], u, [.08, .5, 2], [255, 90, 60], 39);
      for (const sd of [-1, 1]) { const tp = [end[0] - u[0] * 3 + n[0] * sd * 3, end[1] - u[1] * 3 + n[1] * sd * 3]; isleBox(b, [tp[0], y + .8, tp[1]], u, [.6, .05, .6], [250, 250, 250]); isleBox(b, [tp[0], y + 1.3, tp[1]], u, [.05, 1.2, .05], [240, 240, 240]); for (let w = 0; w < 6; w++) { const t0 = w / 6 * 6.2832, t1 = (w + 1) / 6 * 6.2832; isleQuad(b, [tp[0], y + 2.9, tp[1]], [tp[0], y + 2.9, tp[1]], [tp[0] + Math.cos(t0) * 1.4, y + 2.3, tp[1] + Math.sin(t0) * 1.4], [tp[0] + Math.cos(t1) * 1.4, y + 2.3, tp[1] + Math.sin(t1) * 1.4], w % 2 ? [255, 255, 255] : th === 'lava' ? [230, 90, 30] : [0, 170, 210]); } } } }
  /* beach bars on the sand by the Coast road: a thatched hut on poles with a counter, stools and a sign */
  const P = RALLY.path && RALLY.course && RALLY.course.id === 'coast' ? RALLY.path : (() => { const keepL = RALLY.L, P2 = islePathCoast(); RALLY.L = keepL; return P2; })().map(q => ({ x: q[0], z: q[1] })); let bars = 0;   /* measuring the coast road must not leave its length on the course being raced */
  for (let i = 30; i < P.length && bars < 5; i += 97) { const p = P[i], a = Math.atan2(p.z, p.x); if (isleRocky(p.x, p.z) > .4 || isleChDist(p.x, p.z)[0] < 70) continue; const x = p.x + Math.cos(a) * 22, z = p.z + Math.sin(a) * 22, y = groundH(x, z), u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]]; bars++;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) isleBox(b, [x + u[0] * sx * 2.6 + n[0] * sz * 3, y + 1.4, z + u[1] * sx * 2.6 + n[1] * sz * 3], u, [.12, 1.4, .12], [120, 84, 50]);
    for (const sd of [-1, 1]) isleQuad(b, [x + u[0] * sd * 3.4 + n[0] * 3.8, y + 2.8, z + u[1] * sd * 3.4 + n[1] * 3.8], [x + u[0] * sd * 3.4 - n[0] * 3.8, y + 2.8, z + u[1] * sd * 3.4 - n[1] * 3.8], [x - n[0] * 3.8, y + 4.6, z - n[1] * 3.8], [x + n[0] * 3.8, y + 4.6, z + n[1] * 3.8], th === 'scot' ? [90, 70, 56] : [214, 180, 100]);
    isleBox(b, [x - u[0] * 1.6, y + .6, z - u[1] * 1.6], u, [.4, .6, 2.6], [150, 100, 60]); isleBox(b, [x - u[0] * 1.6, y + 1.25, z - u[1] * 1.6], u, [.55, .06, 2.8], [230, 200, 150]);
    for (let k = -2; k <= 2; k++) isleBox(b, [x - u[0] * 2.6 + n[0] * k, y + .4, z - u[1] * 2.6 + n[1] * k], u, [.15, .4, .15], [200, 60, 50]);
    isleBox(b, [x - u[0] * 3.5, y + 3, z - u[1] * 3.5], u, [.06, .5, 2.4], [255, 214, 60], 39); }
  /* a wreck in the shallows off the beach: a hull on its side, half under, the mast leaning out of the water */
  for (let q = 0, done = 0; q < 200 && done < 2; q++) { const a = R() * 6.2832, x = Math.cos(a) * (isleCoastR(a) + 35), z = Math.sin(a) * (isleCoastR(a) + 35); if (isleRocky(x, z) > .3 || groundH(x, z) > wl - .4 || isleChDist(x, z)[0] < 50) continue; done++;
    const u = [Math.cos(a + 1.2), Math.sin(a + 1.2)], n = [-u[1], u[0]], hull = th === 'scot' ? [70, 60, 50] : [110, 70, 44], y = wl - .5;
    isleQuad(b, [x - u[0] * 6, y - 1.5, z - u[1] * 6], [x + u[0] * 6, y - 1.5, z + u[1] * 6], [x + u[0] * 7 + n[0] * .5, y + 1.2, z + u[1] * 7 + n[1] * .5], [x - u[0] * 5 + n[0] * .5, y + 1.6, z - u[1] * 5 + n[1] * .5], hull);
    isleQuad(b, [x - u[0] * 5 + n[0] * .5, y + 1.6, z - u[1] * 5 + n[1] * .5], [x + u[0] * 7 + n[0] * .5, y + 1.2, z + u[1] * 7 + n[1] * .5], [x + u[0] * 6 + n[0] * 2.4, y + .4, z + u[1] * 6 + n[1] * 2.4], [x - u[0] * 4.6 + n[0] * 2.4, y + .7, z - u[1] * 4.6 + n[1] * 2.4], hull.map(c => c * .75));
    for (let r = -4; r <= 5; r += 2) isleQuad(b, [x + u[0] * r + n[0] * .5, y + 1.4, z + u[1] * r + n[1] * .5], [x + u[0] * (r + .25) + n[0] * .5, y + 1.4, z + u[1] * (r + .25) + n[1] * .5], [x + u[0] * (r + .25) + n[0] * 2.2, y + 2.6, z + u[1] * (r + .25) + n[1] * 2.2], [x + u[0] * r + n[0] * 2.2, y + 2.6, z + u[1] * r + n[1] * 2.2], [80, 60, 44]);
    isleQuad(b, [x + n[0] * .5, y + 1, z + n[1] * .5], [x + n[0] * .5 + u[0] * .2, y + 1, z + n[1] * .5 + u[1] * .2], [x + n[0] * 5.5 + u[0] * .2, y + 7.5, z + n[1] * 5.5 + u[1] * .2], [x + n[0] * 5.5, y + 7.5, z + n[1] * 5.5], [90, 70, 50]); } }
