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
        if (d < 4 || y < wl + .3) { R(); R(); continue; } const rd = rallyDist(x, z); if (rd < 13) { R(); R(); continue; }
        const vr = Math.hypot(x - ISLE_V.x, z - ISLE_V.z), zone = vr < 120 ? 'volcano' : d < 36 && isleRocky(x, z) < .5 ? 'beach' : isleRocky(x, z) > .6 && d < 90 ? 'rocky' : 'inland';
        const dens = zone === 'volcano' ? .22 : zone === 'beach' ? .38 : zone === 'rocky' ? .4 : .55; if (R() > dens * (rd < 40 ? 1.25 : 1)) { R(); continue; }
        isleIcon(b, islePick(set[zone], R), x, y - .1, z, .9 + R() * .5, rng(Math.floor(R() * 1e6)), C, th); }
      isleVolcanoDress(b, th); isleSea(b, th, C);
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
