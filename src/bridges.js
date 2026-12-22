/* ===== the bridge, dressed for every map look =====
   The Figure eight's bridge drives exactly the same in every look (same deck, same parapets to bump against); only how it looks changes:
   red-rock strata in Arizona and the desert, a Golden Gate-style suspension bridge in the city, Brooklyn-style stone towers in New York,
   Tower Bridge-style turrets in London, a rope bridge on the beaches, an ice bridge with icicles, candy stripes, neon, ribs in the Nightmare...
   Built per look (like the scenery) and only for the course with the bridge. The retaining walls down the cutting follow the same style.
   Switch: Settings > Graphics > "Bridge dressed for each look" (off = the plain concrete one). */
const BRG = { key: '' };
const BRG_STYLE = {
  'Orchard (original)': 'concrete', 'Arizona': 'rock', 'Desert': 'sandstone', 'Volcano': 'basalt', 'Snow': 'ice', 'Glacier': 'ice', 'Beach': 'boardwalk', 'Jungle': 'rope',
  'Lagoon': 'rope', 'Coral coast': 'boardwalk', 'Sunset bay': 'rope', 'Hidden cove': 'rope', 'Pineapple island': 'boardwalk', 'Turquoise reef': 'boardwalk', 'Jamaica': 'rope',
  'Autumn': 'covered', 'Apple orchard': 'covered', 'Toy box': 'toy', 'Lavender fields': 'covered', 'Sunburst': 'toy', 'Red rover': 'toy', 'Candy land': 'candy', 'Starlight run': 'neon', 'Las Vegas': 'neon',
  'City block': 'golden', 'New York': 'brooklyn', 'London 1890s': 'tower', 'Romania': 'castle', 'Hell': 'hell', 'Nightmare': 'ribs', 'Spooky forest': 'gothic',
  'Inside the body': 'flesh', 'The Moon': 'truss', 'Toxic waste': 'toxic', 'Amusement park': 'coaster', 'Catering': 'banquet', 'Hurricane': 'storm' };
/* colours: deck top, deck sides (bands), beams, parapet, rail on top (null = none), walls (bands) */
const BRG_PAL = {
  concrete: { top: [150, 146, 138], side: [[150, 146, 138]], beam: [128, 124, 118], par: [150, 146, 138], rail: [196, 60, 40], wall: [[150, 146, 138], [128, 124, 118]] },
  rock: { top: [196, 120, 80], side: [[176, 72, 44], [214, 120, 72], [150, 58, 38], [226, 170, 120]], beam: [150, 58, 38], par: [186, 84, 52], rail: null, wall: [[176, 72, 44], [214, 120, 72], [150, 58, 38], [232, 186, 140], [196, 96, 58]] },
  sandstone: { top: [226, 170, 110], side: [[214, 150, 90], [236, 196, 140], [196, 128, 72]], beam: [196, 128, 72], par: [222, 164, 104], rail: null, wall: [[214, 150, 90], [236, 196, 140], [196, 128, 72], [226, 178, 120]] },
  basalt: { top: [60, 52, 52], side: [[44, 38, 40], [70, 58, 56]], beam: [36, 30, 32], par: [54, 46, 46], rail: [255, 110, 20], wall: [[44, 38, 40], [70, 58, 56], [36, 30, 32]] },
  ice: { top: [220, 238, 252], side: [[170, 214, 246], [206, 232, 252]], beam: [140, 196, 236], par: [236, 246, 255], rail: [252, 252, 255], wall: [[170, 214, 246], [206, 232, 252], [150, 200, 240]] },
  boardwalk: { top: [196, 156, 104], side: [[170, 124, 76], [150, 104, 60]], beam: [120, 84, 50], par: [214, 180, 128], rail: [250, 248, 240], wall: [[226, 206, 160], [210, 190, 146]] },
  rope: { top: [170, 128, 80], side: [[146, 104, 62]], beam: [110, 78, 46], par: [150, 112, 70], rail: null, wall: [[160, 150, 120], [140, 130, 104]] },
  covered: { top: [140, 100, 64], side: [[170, 40, 34]], beam: [110, 76, 46], par: [180, 44, 36], rail: [244, 240, 228], wall: [[150, 140, 126], [126, 118, 106]] },
  toy: { top: [250, 250, 245], side: [[230, 40, 40], [250, 210, 30], [40, 120, 230], [60, 180, 80]], beam: [40, 120, 230], par: [230, 40, 40], rail: [250, 210, 30], wall: [[230, 40, 40], [250, 210, 30], [40, 120, 230], [60, 180, 80]] },
  candy: { top: [255, 200, 226], side: [[255, 255, 255], [240, 60, 120]], beam: [140, 90, 60], par: [255, 255, 255], rail: [240, 60, 120], wall: [[255, 176, 210], [255, 255, 255], [170, 220, 255]] },
  neon: { top: [26, 22, 40], side: [[20, 18, 32]], beam: [14, 12, 24], par: [28, 24, 44], rail: [60, 240, 255], wall: [[28, 24, 44], [20, 18, 32]] },
  golden: { top: [90, 90, 96], side: [[192, 54, 44]], beam: [170, 46, 38], par: [192, 54, 44], rail: [210, 64, 50], wall: [[140, 136, 130], [120, 116, 110]] },
  brooklyn: { top: [96, 96, 102], side: [[170, 156, 132]], beam: [80, 84, 92], par: [176, 162, 138], rail: [60, 64, 72], wall: [[176, 162, 138], [156, 142, 120]] },
  tower: { top: [110, 104, 96], side: [[200, 190, 170]], beam: [60, 80, 120], par: [204, 194, 174], rail: [70, 110, 170], wall: [[200, 190, 170], [180, 170, 150]] },
  castle: { top: [120, 112, 100], side: [[160, 150, 136], [140, 130, 118]], beam: [96, 88, 80], par: [168, 158, 144], rail: null, wall: [[160, 150, 136], [140, 130, 118]] },
  hell: { top: [40, 20, 20], side: [[24, 14, 14], [60, 20, 14]], beam: [20, 10, 10], par: [30, 16, 16], rail: [255, 90, 20], wall: [[50, 16, 12], [30, 12, 10]] },
  ribs: { top: [50, 30, 44], side: [[60, 30, 50], [40, 20, 34]], beam: [30, 16, 26], par: [236, 228, 206], rail: [200, 20, 34], wall: [[60, 30, 50], [44, 22, 36]] },
  gothic: { top: [60, 58, 64], side: [[80, 78, 86], [64, 62, 70]], beam: [30, 28, 34], par: [26, 24, 30], rail: null, wall: [[90, 88, 96], [70, 68, 76]] },
  flesh: { top: [200, 90, 110], side: [[220, 110, 130], [190, 70, 96]], beam: [150, 30, 50], par: [236, 140, 156], rail: [170, 20, 40], wall: [[220, 110, 130], [190, 80, 104]] },
  truss: { top: [130, 132, 140], side: [[200, 202, 210]], beam: [160, 162, 170], par: [214, 216, 222], rail: [226, 176, 64], wall: [[150, 150, 156], [130, 130, 136]] },
  toxic: { top: [80, 80, 70], side: [[130, 90, 50], [100, 70, 40]], beam: [80, 60, 40], par: [250, 210, 20], rail: [20, 20, 20], wall: [[110, 110, 96], [90, 90, 80]] },
  coaster: { top: [120, 120, 130], side: [[60, 120, 220]], beam: [40, 90, 190], par: [250, 250, 250], rail: [230, 40, 50], wall: [[250, 210, 40], [230, 40, 50]] },
  banquet: { top: [140, 30, 40], side: [[252, 250, 246]], beam: [200, 196, 190], par: [252, 250, 246], rail: [226, 186, 80], wall: [[252, 250, 246], [236, 232, 226]] },
  storm: { top: [120, 118, 112], side: [[130, 128, 122], [100, 98, 94]], beam: [90, 88, 84], par: [130, 128, 122], rail: [250, 200, 30], wall: [[120, 118, 112], [96, 94, 90]] } };
function bridgeCheck() { const K = rtMap(), on = S.raceBridgeStyle !== false, st = on ? (BRG_STYLE[K.name] || 'concrete') : 'concrete', key = (RALLY.course ? RALLY.course.name : '') + '|' + st + '|' + !!RALLY.bridge;
  if (key === BRG.key) return; BRG.key = key; MESH.brg = null; if (!RALLY.bridge || !RALLY.decks.length) return; try { MESH.brg = bridgeBuild(st); } catch (e) { console.warn('bridge', e); MESH.brg = null; } }
function bridgeBuild(st) { const b = MB(), D = RALLY.decks[0], C = BRG_PAL[st] || BRG_PAL.concrete, u = D.u, v = D.v, hl = D.hl, hw = D.hw, th = Math.atan(D.slope), yaw = -Math.atan2(u[1], u[0]), R = rng(31337);
  const W = (la, lw, dy) => [D.c[0] + u[0] * la + v[0] * lw, D.y0 + D.slope * la + (dy || 0), D.c[1] + u[1] * la + v[1] * lw];
  const box = (c, h, col, mat, flat) => { const q = flat ? Q.axis([0, 1, 0], yaw) : Q.mul(Q.axis([0, 1, 0], yaw), Q.axis([0, 0, 1], th)); mbBox(b, c, h, col, mat || 10, null, p => Q.rot(q, p)); };
  const aU = Math.atan2(u[1], u[0]), aV = Math.atan2(v[1], v[0]);
  /* a flat shape standing in the plane along the deck at side offset lw: pts are [along, up above the deck] */
  const along = (lw, pts, col, mt) => { const o = W(0, lw, 0); scPoly(b, o[0], o[1], o[2], aU, 1, pts.map(p => [p[0], p[1] + D.slope * p[0]]), col, 0, mt); };
  /* a flat shape standing across the deck at along position la: pts are [across, up] */
  const across = (la, pts, col, mt) => { const o = W(la, 0, 0); scPoly(b, o[0], o[1], o[2], aV, 1, pts, col, 0, mt); };
  /* curved strips (arches, sagging cables) as separate quads: one flat shape is drawn as a fan, so it must be convex */
  const arcA = (la, cx, cy, r0, r1, t0, t1, n, col, mt) => { for (let q = 0; q < n; q++) { const a = t0 + (t1 - t0) * q / n, c = t0 + (t1 - t0) * (q + 1) / n; across(la, [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], [cx + Math.cos(c) * r1, cy + Math.sin(c) * r1], [cx + Math.cos(c) * r0, cy + Math.sin(c) * r0]], col, mt); } };
  const stripA = (lw, pts, t, col, mt) => { for (let q = 0; q + 1 < pts.length; q++) { const p = pts[q], r = pts[q + 1]; along(lw, [[p[0], p[1]], [r[0], r[1]], [r[0], r[1] - t], [p[0], p[1] - t]], col, mt); } };
  const ringP = (o, a, r0, r1, n, col, off) => { for (let q = 0; q < n; q++) { const t0 = q / n * 6.2832, t1 = (q + 1) / n * 6.2832; scPoly(b, o[0], o[1], o[2], a, 1, [[Math.cos(t0) * r0, Math.sin(t0) * r0], [Math.cos(t0) * r1, Math.sin(t0) * r1], [Math.cos(t1) * r1, Math.sin(t1) * r1], [Math.cos(t1) * r0, Math.sin(t1) * r0]], col, off); } };
  const band = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
  /* the deck: top slab, its side faces in bands, the beams under it */
  box(W(0, 0, -.3), [hl + .4, .3, hw + .4], C.top);
  const fas = st === 'rock' || st === 'sandstone' || st === 'basalt' ? 1.8 : st === 'ice' ? .9 : .5;   /* rock looks hang a deep fascia: the deck reads as the lip of a plateau */
  for (let k = 0, y = -.05; y > -fas; k++, y -= .3) for (const sd of [-1, 1]) box(W(0, sd * (hw + .38), y - .15), [hl + .4, .15, .04], band(C.side, k));
  for (const o of [-hw + 1, 0, hw - 1]) box(W(0, o, -.95), [hl + .3, .35, .3], C.beam);
  /* parapets (the same height as the solid ones you bump against), in segments so the banded styles alternate */
  const seg = 2, n = Math.ceil(2 * hl / seg);
  for (const sd of [-1, 1]) for (let k = 0; k < n; k++) { const la = -hl + (k + .5) * seg, col = st === 'toy' || st === 'candy' ? band(st === 'toy' ? C.side : [[255, 255, 255], [240, 60, 120]], k + (sd > 0 ? 1 : 0)) : st === 'toxic' ? (k % 2 ? [20, 20, 20] : [250, 210, 20]) : C.par;
    box(W(la, sd * (hw + .15), .5), [seg / 2, .5, .18], col); if (C.rail) box(W(la, sd * (hw + .15), 1.03), [seg / 2, .04, .22], C.rail, st === 'neon' || st === 'hell' || st === 'basalt' ? 39 : 10); }
  /* retaining walls down the cutting, in the style's bands (rock strata: wavy layers) */
  const P = RALLY.path, hwS = RALLY.hw;
  for (const w of RALLY.walls) { if (w.skip) continue; const p = w.p, o = hwS + 1 + .45, cx = p.x + p.n[0] * w.sd * o, cz = p.z + p.n[1] * w.sd * o, wy = -Math.atan2(p.t[1], p.t[0]), q = Q.axis([0, 1, 0], wy), y0 = p.y - .3, y1 = w.top;
    const bh = st === 'rock' || st === 'sandstone' || st === 'basalt' ? .55 : 1e9; let k = Math.floor(y0 / .55 + Math.sin(p.s * .05) * 1.5);
    for (let y = y0; y < y1 - .01; y += bh, k++) { const yt = Math.min(y1, y + bh); mbBox(b, [cx, (y + yt) / 2, cz], [1.05, (yt - y) / 2, .3 + (bh < 1e8 ? (k % 2) * .05 : 0)], bh < 1e8 ? band(C.wall, k) : band(C.wall, Math.floor(p.s / 2)), 10, null, pp => Q.rot(q, pp)); } }
  /* ---- each style's own touches ---- */
  const ends = [-hl + .6, hl - .6], top = (la, lw) => W(la, lw, 0);
  const X = {
    concrete() { for (const la of ends) for (const sd of [-1, 1]) { box(W(la, sd * (hw + .5), 2), [.08, 2, .08], [60, 60, 64], 10, 1); box(W(la, sd * (hw + .1), 3.95), [.08, .06, .45], [60, 60, 64], 10, 1); box(W(la, sd * (hw - .3), 3.85), [.18, .08, .14], [255, 230, 150], 39, 1); } },
    rock() { /* hoodoos and boulders at the ends, a rim of rough rocks along the parapets, desert varnish streaks down the fascia */
      for (const la of ends) for (const sd of [-1, 1]) { const h = 4 + R() * 3; for (let k = 0; k < 4; k++) box(W(la + Math.sign(la) * 1.2, sd * (hw + 1.6), k * h / 4 + h / 8), [1.1 - k * .15 + R() * .2, h / 8, 1.1 - k * .15], band(C.side, k), 10, 1); box(W(la + Math.sign(la) * 1.2, sd * (hw + 1.6), h + .25), [1.2, .25, 1.2], [120, 46, 30], 10, 1); }
      for (const sd of [-1, 1]) for (let la = -hl + 1; la < hl; la += 2.4) box(W(la + R() * .6, sd * (hw + .2), 1.05 + R() * .1), [.5 + R() * .4, .12 + R() * .1, .26], band(C.side, Math.floor(R() * 4)));
      for (const sd of [-1, 1]) for (let la = -hl + 1.5; la < hl; la += 3.1) box(W(la, sd * (hw + .44), -fas / 2), [.12 + R() * .1, fas / 2, .02], [90, 40, 30]); },
    sandstone() { X.rock(); },
    basalt() { for (const sd of [-1, 1]) for (let la = -hl + 1; la < hl; la += 1.7) box(W(la, sd * (hw + .44), -.6 - R()), [.05, .3 + R() * .4, .02], [255, 120, 20], 39); for (const la of ends) for (const sd of [-1, 1]) box(W(la, sd * (hw + 1.4), 1.6), [.6, 1.6, .6], [36, 30, 32], 10, 1); },
    ice() { for (const sd of [-1, 1]) { for (let la = -hl + .5; la < hl; la += .9) { const l = .4 + R() * 1.4; along(sd * (hw + .45), [[la - .18, -fas], [la + .18, -fas], [la, -fas - l]], [200, 230, 255]); } box(W(0, sd * (hw + .15), 1.1), [hl, .08, .3], [252, 252, 255]); }
      for (const la of ends) for (const sd of [-1, 1]) across(la, [[sd * (hw + .3), 0], [sd * (hw + 1.6), 0], [sd * (hw + 1), 4.2]], [170, 214, 246]); },
    boardwalk() { for (const sd of [-1, 1]) for (let la = -hl + 1; la < hl; la += 4) { box(W(la, sd * (hw + .5), .9), [.1, .9, .1], [120, 84, 50]); ringP(W(la, sd * (hw + .5), 1.2), aU, .2, .34, 10, [240, 60, 40], sd * .08); }
      for (const la of ends) for (const sd of [-1, 1]) { box(W(la, sd * (hw + .9), 1.6), [.08, 1.6, .08], [120, 84, 50], 10, 1); const o = W(la, sd * (hw + .9), 3.2); scPoly(b, o[0], o[1], o[2], aV, 1, [[-.15, 0], [.15, 0], [0, .6]], [255, 150, 30], 0, 39); } },
    rope() { for (const sd of [-1, 1]) { for (let la = -hl; la <= hl + .01; la += 2) box(W(la, sd * (hw + .3), .75), [.09, .75, .09], [96, 66, 40]); for (let la = -hl; la < hl - .01; la += 2) { const pts = []; for (let q = 0; q <= 4; q++) { const x = la + q * .5, sag = Math.sin(q / 4 * Math.PI) * .25; pts.push([x, 1.45 - sag]); } stripA(sd * (hw + .3), pts, .06, [214, 186, 130]); }
        for (let la = -hl + 1; la < hl; la += 3) { const l = 1 + R() * 2; along(sd * (hw + .46), [[la - .05, 0], [la + .05, 0], [la + .2, -l], [la + .1, -l]], [40, 130, 50]); } }
      for (const la of ends) for (const sd of [-1, 1]) { box(W(la, sd * (hw + .9), 1.2), [.08, 1.2, .08], [120, 84, 50], 10, 1); const o = W(la, sd * (hw + .9), 2.4); scPoly(b, o[0], o[1], o[2], aV, 1, [[-.15, 0], [.15, 0], [0, .6]], [255, 150, 30], 0, 39); } },
    covered() { /* a red covered-bridge truss down both sides (open roof, so nothing to see through), white X bracing, a shingle roof high over the ends */
      for (const sd of [-1, 1]) { for (let la = -hl; la < hl - .01; la += 2.4) { const a = la, c = Math.min(hl, la + 2.4); along(sd * (hw + .25), [[a, 1], [a + .12, 1], [c, 4.4], [c - .12, 4.4]], [244, 240, 228]); along(sd * (hw + .25), [[c, 1], [c - .12, 1], [a, 4.4], [a + .12, 4.4]], [244, 240, 228]); }
        box(W(0, sd * (hw + .25), 4.5), [hl, .12, .12], C.par); for (let la = -hl; la <= hl + .01; la += 2.4) box(W(la, sd * (hw + .25), 2.7), [.1, 1.7, .1], C.par); }
      for (const la of ends) { across(la, [[-hw - .5, 4.6], [hw + .5, 4.6], [hw + .5, 5.2], [0, 6.8], [-hw - .5, 5.2]], [150, 36, 30]); across(la, [[-1.2, 5.3], [1.2, 5.3], [1.2, 6], [-1.2, 6]], [244, 240, 228]); } },
    toy() { for (const la of ends) for (const sd of [-1, 1]) { for (let k = 0; k < 4; k++) box(W(la, sd * (hw + 1.4), .6 + k * 1.2), [.6, .6, .6], band(C.side, k + (sd > 0 ? 2 : 0)), 10, 1); box(W(la, sd * (hw + 1.4), 5.2), [.8, .2, .8], [250, 250, 245], 10, 1); }
      arcA(0, 0, 0, hw + 1.3, hw + 1.9, 0, Math.PI, 12, [250, 210, 30]); },
    candy() { for (const la of ends) for (const sd of [-1, 1]) { const x = sd * (hw + 1.2); for (let k = 0; k < 8; k++) across(la, [[x - .2, k * .6], [x + .2, k * .6], [x + .2, k * .6 + .6], [x - .2, k * .6 + .6]], k % 2 ? [255, 255, 255] : [230, 30, 50]); for (let q = 0; q < 8; q++) { const t0 = q * .785, t1 = t0 + .785; across(la, [[x, 5.6], [x + Math.cos(t0), 5.6 + Math.sin(t0)], [x + Math.cos(t1), 5.6 + Math.sin(t1)]], q % 2 ? [255, 255, 255] : [255, 90, 150]); } }
      for (const sd of [-1, 1]) for (let la = -hl + 1; la < hl; la += 2.5) { const o = W(la, sd * (hw + .5), -.4); scPoly(b, o[0], o[1], o[2], aU, 1, XC(8, 0, 0, .32, .26), [[120, 220, 120], [250, 200, 40], [140, 120, 255]][Math.floor(R() * 3)], sd * .05); } },
    neon() { const cols = [[60, 240, 255], [255, 60, 200], [255, 230, 60]]; for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) box(W(0, sd * (hw + .44), -.12 - k * .14), [hl + .4, .03, .02], cols[k], 39);
      for (let k = 0; k < 3; k++) { const la = -hl + 2 + k * (hl - 2); arcA(la, 0, 0, hw + 1.1, hw + 1.35, 0, Math.PI, 16, cols[k], 39); } },
    golden() { /* two International Orange towers, main cables sagging between them and down to the ends, suspender ropes to the deck */
      const tl = [-hl + 1.2, hl - 1.2], H = 15, oc = [192, 54, 44];
      for (const la of tl) { for (const sd of [-1, 1]) { const x = sd * (hw + .7); box(W(la, x, H / 2), [.45, H / 2, .45], oc, 10, 1); } for (const y of [5.5, 9.5, 13.5]) box(W(la, 0, y), [.3, .35, hw + .9], oc, 10, 1); }
      for (const sd of [-1, 1]) { const lw = sd * (hw + .7), pts = [], NS = 24; for (let q = 0; q <= NS; q++) { const la = tl[0] + (tl[1] - tl[0]) * q / NS, f = (la - tl[0]) / (tl[1] - tl[0]); pts.push([la, 2.2 + (H - 2.2) * (2 * f - 1) ** 2]); }
        stripA(lw, pts, .18, oc); for (let q = 1; q < NS; q++) along(lw, [[pts[q][0] - .03, 1], [pts[q][0] + .03, 1], [pts[q][0] + .03, pts[q][1]], [pts[q][0] - .03, pts[q][1]]], [170, 46, 38]);
        for (const e of [-1, 1]) along(lw, [[e * tl[1], H - .1], [e * tl[1], H + .1], [e * (hl + 6), 0], [e * (hl + 6), -.3]], oc); } },
    brooklyn() { /* granite towers with twin pointed arches, cables fanning down to the deck */
      const tl = [-hl + 1.4, hl - 1.4], H = 13, gr = [176, 162, 138];
      for (const la of tl) { for (const sd of [-1, 1]) across(la, [[sd * (hw + .3), 0], [sd * (hw + 2), 0], [sd * (hw + 2), H], [sd * (hw + .3), H]], gr); across(la, [[-hw - 2, 9.4], [hw + 2, 9.4], [hw + 2, H], [-hw - 2, H]], gr); across(la, [[-hw - 2.2, H], [hw + 2.2, H], [hw + 2.2, H + .6], [-hw - 2.2, H + .6]], [156, 142, 120]);
        for (const sd of [-1, 1]) across(la, [[sd * (hw + .3), 7.6], [sd * (hw + .3), 9.4], [sd * .5, 9.4]], gr); }
      for (const sd of [-1, 1]) for (const la0 of tl) for (let q = 1; q <= 7; q++) { const la = la0 - Math.sign(la0) * q * 1.4; along(sd * (hw + .4), [[la0 - .03, H - 1], [la0 + .03, H - 1], [la + .03, 1.1], [la - .03, 1.1]], [60, 64, 72]); } },
    tower() { /* Tower Bridge: two stone towers with pointed roofs and turrets, blue walkway girders high across */
      for (const la of ends) { for (const sd of [-1, 1]) { const x = sd * (hw + 1.3); across(la, [[x - 1, 0], [x + 1, 0], [x + 1, 8], [x - 1, 8]], [204, 194, 174]); across(la, [[x - 1.1, 8], [x + 1.1, 8], [x, 11]], [70, 80, 100]); for (const t of [-1, 1]) across(la, [[x + t * .9 - .2, 8], [x + t * .9 + .2, 8], [x + t * .9, 9.4]], [70, 80, 100]); across(la, [[x - .3, 3], [x + .3, 3], [x + .3, 5], [x, 5.4], [x - .3, 5]], [40, 40, 50]); } }
      for (const sd of [-1, 1]) along(sd * .6, [[ends[0], 6.6], [ends[1], 6.6], [ends[1], 7.4], [ends[0], 7.4]], [70, 110, 170]); for (const sd of [-1, 1]) for (let la = -hl + 1; la < hl; la += 3) box(W(la, sd * (hw + .4), 1.6), [.06, .6, .06], [40, 40, 44]); },
    castle() { for (const la of ends) for (const sd of [-1, 1]) { const x = sd * (hw + 1.4); across(la, [[x - 1, 0], [x + 1, 0], [x + 1, 6], [x - 1, 6]], [168, 158, 144]); across(la, [[x - 1.3, 6], [x + 1.3, 6], [x, 9.5]], [172, 44, 34]); across(la, [[x - .25, 3.4], [x + .25, 3.4], [x + .25, 4.4], [x - .25, 4.4]], [255, 210, 120], 39); }
      for (const sd of [-1, 1]) for (let la = -hl; la < hl; la += 1) if (Math.round(la) % 2 === 0) box(W(la + .5, sd * (hw + .15), 1.2), [.3, .2, .18], C.par); },
    hell() { for (const sd of [-1, 1]) { for (let la = -hl + .5; la < hl; la += .8) along(sd * (hw + .15), [[la - .12, 1.05], [la + .12, 1.05], [la, 1.9 + R() * .5]], [30, 16, 16]); for (let la = -hl + 1; la < hl; la += 2.2) along(sd * (hw + .45), [[la - .3, -.1], [la + .3, -.1], [la + .1, -1.6 - R()], [la - .1, -1.4]], [255, 110, 20], 39); }
      for (const la of ends) for (const sd of [-1, 1]) { const x = sd * (hw + 1.2); across(la, [[x - .7, 0], [x + .7, 0], [x + .3, 3.4], [x - .3, 3.4]], [26, 12, 12]); across(la, [[x - .45, 3.4], [x - .1, 3.4], [x - .7, 4.6]], [26, 12, 12]); across(la, [[x + .45, 3.4], [x + .1, 3.4], [x + .7, 4.6]], [26, 12, 12]); across(la, [[x - .35, 3.4], [x + .35, 3.4], [x, 4.4]], [255, 120, 20], 39); } },
    ribs() { /* a giant ribcage arching over the road, an eye glaring from each end post */
      for (let k = 0; k < 6; k++) { const la = -hl + 1 + k * (2 * hl - 2) / 5; arcA(la, 0, 0, hw + .9, hw + 1.4, .12, Math.PI - .12, 14, [236, 228, 206]); }
      along(0, [[-hl - 1, 7.2], [hl + 1, 7.2], [hl + 1, 7.8], [-hl - 1, 7.8]], [226, 218, 196]);
      for (const la of ends) for (const sd of [-1, 1]) { const x = sd * (hw + 1.6); across(la, [[x - .2, 0], [x + .2, 0], [x + .15, 3], [x - .15, 3]], [40, 20, 34]); across(la, XC(12, x, 3.6, .6), [240, 236, 226]); across(la - .03 * Math.sign(la), XC(10, x, 3.6, .3), [200, 20, 34], 39); across(la - .06 * Math.sign(la), XC(8, x, 3.6, .14), [10, 4, 6]); } },
    gothic() { for (const sd of [-1, 1]) for (let la = -hl + .4; la < hl; la += .8) along(sd * (hw + .2), [[la - .04, 1], [la + .04, 1], [la + .04, 2], [la, 2.25], [la - .04, 2]], [26, 24, 30]);
      for (const la of ends) for (const sd of [-1, 1]) { const x = sd * (hw + 1); box(W(la, x, 1.6), [.35, 1.6, .35], [80, 78, 86], 10, 1); across(la, XC(10, x, 3.5, .45, .38), [236, 110, 20]); across(la - .03 * Math.sign(la), [[x - .25, 3.5], [x - .08, 3.7], [x - .05, 3.5]], [255, 220, 60], 39); across(la - .03 * Math.sign(la), [[x + .25, 3.5], [x + .08, 3.7], [x + .05, 3.5]], [255, 220, 60], 39); across(la - .03 * Math.sign(la), [[x - .25, 3.3], [x + .25, 3.3], [x, 3.2]], [255, 220, 60], 39); } },
    flesh() { for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const pts = [], y0 = -.2 - k * .25, ph = R() * 6; for (let q = 0; q <= 20; q++) { const la = -hl + q * hl / 10; pts.push([la, y0 + Math.sin(la * .7 + ph) * .1]); } stripA(sd * (hw + .45), pts, .06, [150, 20, 40]); }
      for (let k = 0; k < 3; k++) arcA(-hl + 2 + k * (hl - 2), 0, 0, hw + .9, hw + 1.6, 0, Math.PI, 14, [220, 90, 110]); },
    truss() { for (const sd of [-1, 1]) { for (let la = -hl; la < hl - .01; la += 2) { along(sd * (hw + .3), [[la, 1.1], [la + .1, 1.1], [la + 2, 3.2], [la + 1.9, 3.2]], [200, 202, 210]); along(sd * (hw + .3), [[la + 2, 1.1], [la + 1.9, 1.1], [la, 3.2], [la + .1, 3.2]], [200, 202, 210]); } box(W(0, sd * (hw + .3), 3.25), [hl, .08, .08], [214, 216, 222]); }
      for (const la of ends) { box(W(la, hw + 1, 2), [.04, 2, .04], [220, 220, 224], 10, 1); across(la, [[hw + 1, 3.2], [hw + 2.4, 3.6], [hw + 1, 4]], [40, 80, 200]); across(la + .02, [[hw + 1, 3.75], [hw + 2.4, 3.6], [hw + 1, 3.45]], [230, 40, 40]); } },
    toxic() { for (const sd of [-1, 1]) { box(W(0, sd * (hw + .7), -.4), [hl + .4, .25, .25], [90, 130, 70]); for (let la = -hl + 1; la < hl; la += 3.4) { box(W(la, sd * (hw + .7), -.4), [.35, .32, .32], [70, 100, 56]); along(sd * (hw + .7), [[la - .08, -.6], [la + .08, -.6], [la + .02, -2 - R() * 2]], [120, 255, 40], 39); } }
      for (const la of ends) for (const sd of [-1, 1]) { const x = sd * (hw + 1.2); across(la, [[x - .05, 0], [x + .05, 0], [x + .05, 2], [x - .05, 2]], [100, 100, 100]); across(la, [[x - .7, 2], [x, 3.3], [x + .7, 2]], [250, 210, 20]); across(la - .02 * Math.sign(la), [[x - .5, 2.1], [x, 3.05], [x + .5, 2.1]], [20, 20, 20]); } },
    coaster() { /* a roller-coaster track loops right over the road */
      arcA(0, 0, 0, hw + 1.6, hw + 1.95, 0, Math.PI, 20, [230, 40, 50]); arcA(.5, 0, 0, hw + 1.6, hw + 1.95, 0, Math.PI, 20, [230, 40, 50]); for (let q = 1; q < 20; q++) { const t = q / 20 * Math.PI; across(.25, [[Math.cos(t) * (hw + 1.6), Math.sin(t) * (hw + 1.6)], [Math.cos(t) * (hw + 2), Math.sin(t) * (hw + 2)], [Math.cos(t + .03) * (hw + 2), Math.sin(t + .03) * (hw + 2)]], [250, 250, 250]); }
      for (const sd of [-1, 1]) for (let la = -hl + 1; la < hl; la += 2.5) { const o = W(la, sd * (hw + .4), 1.6); const c = [[230, 40, 50], [250, 210, 40], [40, 120, 230]][Math.floor(R() * 3)]; scPoly(b, o[0], o[1], o[2], aU, 1, XC(10, 0, .6, .3, .38), c, sd * .05); box(W(la, sd * (hw + .4), 1.4), [.01, .4, .01], [240, 240, 240]); } },
    banquet() { /* tablecloth draped over the parapets, candelabras, a red carpet down the middle */
      box(W(0, 0, .02), [hl + .2, .02, 1.1], [170, 20, 36]); for (const sd of [-1, 1]) { for (let la = -hl + .5; la < hl; la += 1) along(sd * (hw + .4), [[la - .5, 1.1], [la + .5, 1.1], [la + .5, .55], [la, .35], [la - .5, .55]], [252, 250, 246]);
        for (let la = -hl + 2; la < hl - 1; la += 4) { box(W(la, sd * (hw + .15), 1.4), [.04, .35, .04], [226, 186, 80]); box(W(la, sd * (hw + .15), 1.75), [.04, .03, .35], [226, 186, 80]); for (const t of [-.3, 0, .3]) box(W(la, sd * (hw + .15) + t, 1.86), [.04, .08, .04], [255, 230, 150], 39); } } },
    storm() { for (const sd of [-1, 1]) { for (let la = -hl + 1; la < hl; la += 1.6) box(W(la, sd * (hw - .4), .25), [.35, .25, .3], [196, 180, 130]); }
      for (const la of ends) { box(W(la, hw + .9, 1.2), [.05, 1.2, .05], [160, 160, 166], 10, 1); across(la, [[hw + .3, 2.3], [hw + 1.5, 2.6], [hw + 1.4, 3.3], [hw + .2, 3]], [250, 200, 30]); }
      for (let k = 0; k < 7; k++) box(W((R() - .5) * 2 * (hl - 1), (R() - .5) * 2 * (hw - 1), .005), [.6 + R(), .005, .04], [70, 68, 62], 10, 1); } };
  (X[st] || X.concrete)(); return mbFinish(b); }
