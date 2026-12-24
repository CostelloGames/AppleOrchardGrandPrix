/* ===== the fifth map: HELL =====
   A sea of lava with the tracks standing on great rock shelves high above it, ragged stalactites hanging off their undersides.
   Three tiers, each higher than the last, and the Devil's throne on a spire above them all:
     Tier 1  BRIMSTONE PIT   - a thin motocross ring round the giant lava pit in the middle, rollers and big tabletop jumps (lowest)
     Tier 2  HELL'S BANK     - a NASCAR-style oval on the north shelf: a short flat start straight, then steep banking all the way round
     Tier 3  DEVIL'S EIGHT   - a figure eight on the south shelf with a loop-the-loop on it (highest)
   Go over the edge and you fall into the lava: you're put back on the track.
   The Hell look is always on here. Picked from the menu (WORLD); the page reloads into it. Stored in localStorage 'aogpWorld' = 'hell'. */
const HELL = (() => { try { return localStorage.getItem('aogpWorld') === 'hell'; } catch (e) { return false; } })();
const HELL_SPIRE = [420, -40], HELL_PIT = [0, -10];
function hellMX() { const P = [], [cx, cz] = HELL_PIT; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, r = 185 + 22 * Math.sin(3 * a + 1) + 10 * Math.sin(5 * a); P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return P; }
function hellEightCP() { const P = [], a = 270, cz = -380; for (let k = 0; k < 28; k++) { const t = k / 28 * Math.PI * 2, d = 1 + Math.sin(t) ** 2; P.push([a * Math.cos(t) / d, cz + a * Math.sin(t) * Math.cos(t) / d]); } return P; }
const HELL_DEF = [   /* id, name, height of the shelf above the lava, half width, extra rock shelf beyond the road edge */
  { id: 'hellmx', name: 'Tier 1 · Brimstone Pit', H: 20, hw: 9, shelf: 7, build: () => rallyPathCP(hellMX(), 6) },
  { id: 'hellbank', name: "Tier 2 · Hell's Bank", H: 50, hw: 13, shelf: 13 * .7 + 6, build: () => rallyPathCorners([[-330, 280, 95], [330, 280, 95], [330, 478, 95], [-330, 478, 95]]) },
  { id: 'helleight', name: "Tier 3 · Devil's Eight", H: 85, hw: 10, shelf: 6, build: () => rallyPathCP(hellEightCP(), 6) }];
function hellLavaY() { return +(S.raceWaterY ?? 1.3); }
/* where the shelves are: every course's centre line, binned so the height lookup only checks the points nearby */
const HELL_BIN = { cell: 16, map: new Map() };
function hellBins() { if (HELL_BIN.ready) return; HELL_BIN.ready = true; const c = HELL_BIN.cell;
  HELL_DEF.forEach((D, ci) => { let P; try { P = D.build(); } catch (e) { console.warn('hell path', e); return; } D.pts = P.map(p => [p.x, p.z]);
    const R = D.hw + D.shelf + 6; for (const [x, z] of D.pts) { const i0 = Math.floor((x - R) / c), i1 = Math.floor((x + R) / c), j0 = Math.floor((z - R) / c), j1 = Math.floor((z + R) / c);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 4096 + j; let L = HELL_BIN.map.get(k); if (!L) HELL_BIN.map.set(k, L = []); L.push(ci, x, z); } } }); }
function hellRaw(x, z) { hellBins(); const W = hellLavaY(), lava = W - 1.4 + 1.1 * (fbm(x * .02 + 3, z * .02 - 7, 2) - .5);
  let h = lava; const L = HELL_BIN.map.get(Math.floor(x / HELL_BIN.cell) * 4096 + Math.floor(z / HELL_BIN.cell));
  if (L) { const best = HELL_DEF.map(() => 1e9); for (let n = 0; n < L.length; n += 3) { const d = (L[n + 1] - x) ** 2 + (L[n + 2] - z) ** 2; if (d < best[L[n]]) best[L[n]] = d; }
    HELL_DEF.forEach((D, ci) => { const d = Math.sqrt(best[ci]), e = D.hw + D.shelf; if (d > e + 3.5) return;
      const top = W + D.H + 1.2 * (fbm(x * .05, z * .05 + ci * 9, 2) - .5), y = d <= e ? top : lerp(top, lava, smooth((d - e) / 3.5)); if (y > h) h = y; }); }
  /* the Devil's spire: a crooked column of black rock with a flat top for the throne */
  { const d = Math.hypot(x - HELL_SPIRE[0], z - HELL_SPIRE[1]); if (d < 30) h = Math.max(h, d < 16 ? W + 140 : lerp(W + 140, lava, smooth((d - 16) / 14))); }
  /* a few rock stacks standing out of the lava */
  for (const [rx, rz, rr, rh] of HELL_ROCKS) { const d = Math.hypot(x - rx, z - rz); if (d < rr + 4) h = Math.max(h, lerp(W + rh, lava, smooth(clamp((d - rr) / 4, 0, 1)))); }
  return h; }
const HELL_ROCKS = [[0, -10, 26, 34], [-60, 60, 10, 18], [70, -70, 12, 24], [-470, 150, 18, 40], [470, 200, 14, 28], [-470, -200, 16, 30], [460, -300, 12, 22], [-20, 200, 8, 12], [-400, -10, 10, 16]];
if (HELL) {
  AIRSTRIPS.length = 0; for (const P of PLACES) P.at = [5000, 5000]; LOT.x0 = LOT.x1 = LOT.z0 = LOT.z1 = 9e5;
  rawHeight = function (x, z) { return hellRaw(x, z); };
  COURSES.length = 0;
  /* the Hell look, always, in Hell */
  { const i = RT_MAPS.findIndex(K => K.name === 'Hell'); if (i >= 0 && +(S.raceMap ?? 0) !== i) S.raceMap = i; }
  const mxAt = a => { const r = 185 + 22 * Math.sin(3 * a + 1) + 10 * Math.sin(5 * a); return [HELL_PIT[0] + Math.cos(a) * r, HELL_PIT[1] + Math.sin(a) * r]; };
  const D = HELL_DEF;
  COURSES.push({ id: 'hellmx', name: D[0].name, hell: D[0], bridge: false, jumpsN: 7, mudS: [], hw: D[0].hw, start: { frac: 0 }, smooth: 14, pad: D[0].hw + D[0].shelf + 6, kS: 40, bumpK: .9,
    build: D[0].build, gaps: [mxAt(.5), mxAt(2.6), mxAt(4.7)].map(at => ({ at, H: 3.4, up: 22, gap: 28, dn: 30, table: true })) });
  COURSES.push({ id: 'hellbank', name: D[1].name, hell: D[1], bridge: false, jumpsN: 0, mudS: [], hw: D[1].hw, start: { at: [0, 280] }, smooth: 40, pad: D[1].hw + D[1].shelf + 6, kS: 40, slick: true, bank: 1.25,
    build: D[1].build });
  COURSES.push({ id: 'helleight', name: D[2].name, hell: D[2], bridge: false, jumpsN: 3, mudS: [], hw: D[2].hw, start: { frac: .25 }, smooth: 24, pad: D[2].hw + D[2].shelf + 6, kS: 40, bumpK: .5, loop: true, loopAvoid: [0, -380],
    build: D[2].build });
}
/* the ground: dark rock, no fields, no mud, no woods */
if (HELL) { const bg = buildGround; buildGround = function () { bg.apply(this, arguments); const N = MAP.n;
  for (let k = 0; k < (N + 1) * (N + 1); k++) { const o = k * 4; GF[o] = 0; GF[o + 1] = 0; GF[o + 2] = 0; GF[o + 3] = 0; if (GT[k] !== 5 && GT[k] !== 1) GT[k] = 0; } }; }
/* the shelves' undersides: stalactites along every edge, dark rock glowing orange at the tips; and the Devil's throne on the spire */
function hellScenery() { const b = MB(), R = rnd => { let s = rnd; return () => (s = (s * 16807) % 2147483647) / 2147483647; }, ROCK = [46, 26, 24], GLOW = [210, 70, 18];
  for (const C of COURSES) { const D = C.hell; if (!D || !D.pts) continue; const rr = R(17 + D.H), P = D.pts, e = D.hw + D.shelf - .6, y0 = hellLavaY() + D.H;
    for (let i = 0; i < P.length; i += 2) { const A = P[i], B = P[(i + 2) % P.length], tx = B[0] - A[0], tz = B[1] - A[1], tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
      for (const sd of [-1, 1]) { const o = e + rr() * 2.5, x = A[0] + nx * o * sd, z = A[1] + nz * o * sd, len = 4 + rr() * 14 * (rr() < .25 ? 2 : 1), w = 1.2 + rr() * 2.2;
        mbPrism(b, [x, y0 - .4, z], [x + (rr() - .5) * 1.5, y0 - .4 - len, z + (rr() - .5) * 1.5], w, .08, ROCK, 1, 5, GLOW); } } }
  /* the throne: black stone seat, tall back with horns, red cushion, a ring of fire posts */
  { const [x0, z0] = HELL_SPIRE, y = hellLavaY() + 140, at = (dx, dy, dz) => [x0 + dx, y + dy, z0 + dz], BLK = [24, 18, 18], RED = [170, 20, 16];
    mbBox(b, at(0, 1, 0), [3, 1, 3], BLK, 11); mbBox(b, at(-2.4, 5, 0), [.6, 5, 3], BLK, 11); mbBox(b, at(0, 2.3, 0), [2.4, .3, 2.6], RED, 11);
    mbBox(b, at(0, 3.2, -2.6), [3, 1.4, .4], BLK, 11); mbBox(b, at(0, 3.2, 2.6), [3, 1.4, .4], BLK, 11);
    for (const s of [-1, 1]) mbPrism(b, at(-2.4, 10, s * 2.4), at(-2.4, 15, s * 4.2), .6, .05, BLK, 1, 5, RED);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mbPrism(b, at(Math.cos(a) * 11, 0, Math.sin(a) * 11), at(Math.cos(a) * 11, 4, Math.sin(a) * 11), .5, .3, BLK, 1, 5); mbPrism(b, at(Math.cos(a) * 11, 4, Math.sin(a) * 11), at(Math.cos(a) * 11, 5.6, Math.sin(a) * 11), .5, .02, [255, 150, 30], 1, 5, [255, 230, 80]); } }
  return b.i.length ? mbFinishChunked(b, 64) : { tris: 0 }; }
if (HELL) frameStep('pre', 'hell scenery', () => { if (!MESH.hellx && MESH.ground) try { MESH.hellx = hellScenery(); } catch (e) { console.warn('hell scenery', e); MESH.hellx = { tris: 0 }; } });
/* over the edge: anything that drops well below the road is in the lava, and goes back on the track */
if (HELL) frameStep('post', 'hell fall', () => { const R = RALLY.race, P = RALLY.path; if (!P || !R || R.st !== 'run' || (typeof REPLAY !== 'undefined' && REPLAY.on)) return; const lav = hellLavaY();
  const low = B => B && B.x[1] < lav + 4;
  if (low(TRUCK.body) && !(typeof LOOP !== 'undefined' && LOOP.ride)) { if (typeof say === 'function') say('Into the lava!', 1.2); resetTruck(); }
  if (typeof AIS !== 'undefined') for (const A of AIS) if (A.body && low(A.body) && typeof aiReset === 'function') aiReset(A); });
