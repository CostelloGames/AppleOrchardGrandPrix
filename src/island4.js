/* ===== The GRAND TOUR (the island finale): one huge, fast lap of the whole island, built only for this race.
   Long straights, a sweeping drift round the mountain, a highway bridge out across the sea to a far island and back (it dips into the waves
   in places: a burst of spray, a wet road, then dry again), a run straight at the volcano with a launch ramp that throws you over the
   crater through the smoke, and thick trees lining the fast sections so you feel the speed.
   It only exists when you race it: picking it reloads the island with it built; picking any other course reloads the island without it. ===== */
const FIN = { on: typeof ISLAND !== 'undefined' && ISLAND && (() => { try { return localStorage.getItem('aogpFinale') === '1'; } catch (e) { return false; } })(), islet: [440, -440], isletR: 50 };
if (FIN.on) try { localStorage.setItem('aogpFinale', '0'); } catch (e) { }   /* one-shot: the next reload is the normal island again unless the Grand tour is picked */
/* the far island (only in the finale) */
if (FIN.on) { const rh = rawHeight; rawHeight = function (x, z) { const h = rh(x, z), d = Math.hypot(x - FIN.islet[0], z - FIN.islet[1]); if (d > FIN.isletR + 30) return h;
    const wl = 1.3, top = wl + 4 + 3 * Math.cos(Math.min(1, d / FIN.isletR) * Math.PI / 2), t = smooth(clamp((FIN.isletR + 30 - d) / 30, 0, 1)); return Math.max(h, h + (top - h) * t); }; }
/* the route */
FIN.pts = [[-330, -60], [-334, 60], [-318, 170], [-250, 268], [-150, 330], [-40, 352], [80, 340], [200, 318], [300, 268], [360, 180], [372, 80], [345, -20], [300, -120], [296, -210], [310, -280],
  [370, -360], [420, -400], [468, -428], [470, -470], [430, -490], [392, -462], [340, -415], [270, -360], [180, -330], [100, -300], [70, -240], [80, -180], [88, -130], [90, -80], [92, -30], [96, 30], [80, 100],
  [20, 140], [-60, 120], [-130, 70], [-190, 0], [-250, -70], [-300, -110]];
function finYFix(path) { const wl = +(S.raceWaterY ?? 1.3), M = path.length, V0 = ISLE_V, deck = wl + 2.8;
  /* over water: a causeway at deck height */
  const y = path.map(p => Math.max(p.y, deck)); FIN.sea = path.map(p => _gH0(p.x, p.z) < wl + .3);
  /* the bridge dips into the sea in three places on the way out and back */
  FIN.dips = []; const out = path.map((p, i) => FIN.sea[i] && Math.hypot(p.x - 380, p.z - 380 * -1) < 9999 && p.x > 330 && p.z < -330 ? i : -1).filter(i => i >= 0); if (out.length) for (const f of [.2, .5, .8]) FIN.dips.push(out[Math.floor(out.length * f)]);
  for (const di of FIN.dips) for (let k = -14; k <= 14; k++) { const i = (di + k + M) % M; y[i] = Math.min(y[i], deck + (wl - .35 - deck) * .5 * (1 + Math.cos(k / 14 * Math.PI))); }
  /* the volcano: climb, a launch ramp at the rim, the crater as a hole you fly over, and the landing down the far side */
  let ci = 0, cb = 1e9; path.forEach((p, i) => { const d = Math.hypot(p.x - V0.x, p.z - V0.z); if (d < cb) { cb = d; ci = i; } }); FIN.crater = ci;
  const sp = path[1].s - path[0].s || 2, gapN = Math.round((V0.cr + 14) / sp), rampN = Math.round(24 / sp); FIN.rampAt = (ci - gapN - rampN + M) % M; FIN.rampEnd = (ci - gapN + M) % M;
  const yRim = y[(ci - gapN + M) % M]; for (let k = 0; k <= rampN; k++) { const i = (ci - gapN - rampN + k + M) % M; y[i] = Math.max(y[i], yRim + 5.5 * Math.pow(k / rampN, 1.5)); }
  for (let k = -gapN + 1; k < gapN; k++) { const i = (ci + k + M) % M; y[i] = Math.min(y[i], _gH0(path[i].x, path[i].z) - 2); }
  /* no wall-climbing: the approach and the run down are raised into embankments so the grade stays drivable */
  { const gUp = +(S.finGrade || .2), ds = i => Math.hypot(path[(i + 1) % M].x - path[i].x, path[(i + 1) % M].z - path[i].z);
    for (let k = 1; k < 260; k++) { const i = (FIN.rampAt - k + M) % M, j = (i + 1) % M; y[i] = Math.max(y[i], y[j] - gUp * ds(i)); }
    const land = (ci + gapN) % M; for (let k = 1; k < 260; k++) { const i = (land + k) % M, h = (i - 1 + M) % M; y[i] = Math.max(y[i], y[h] - gUp * 1.2 * ds(h)); } }
  /* smooth the joins (but keep the dips, the ramp and the gap as they are) */
  for (let it = 0; it < 4; it++) { const y2 = y.slice(); for (let i = 0; i < M; i++) { const near = k => Math.abs(((i - k) % M + M) % M) ; if (FIN.dips.some(d => Math.min(near(d), M - near(d)) < 16)) continue; if (Math.min(near(FIN.rampAt), M - near(FIN.rampAt)) < rampN + gapN * 2 + 4) continue; y[i] = (y2[(i - 1 + M) % M] + 2 * y2[i] + y2[(i + 1) % M]) / 4; } }
  for (let i = 0; i < M; i++) path[i].y = y[i]; }
if (FIN.on) COURSES.unshift({ id: 'tour', name: 'Grand tour', bridge: false, jumpsN: 0, mudS: [], hw: 14, start: { frac: 0 }, build: () => rallyPathCP(FIN.pts, 6), smooth: 30, yFix: finYFix, pad: 50, finale: true });
/* the launch: going up the ramp at the rim, any truck slower than flat out gets thrown at launch speed, so everyone clears the crater */
frameStep('pre', 'volcano launch', () => { if (!FIN.on || !RALLY.course || RALLY.course.id !== 'tour' || FIN.rampAt === undefined || REPLAY.on) return; const P = RALLY.path, a = P[FIN.rampAt], e = P[FIN.rampEnd];
  for (const B of [TRUCK.body, ...AIS.map(A => A.body)]) { if (!B) continue; const dx = B.x[0] - a.x, dz = B.x[2] - a.z, t = [e.x - a.x, e.z - a.z], L = Math.hypot(t[0], t[1]) || 1, along = (dx * t[0] + dz * t[1]) / L, side = Math.abs((dx * t[1] - dz * t[0]) / L);
    if (along > L * .55 && along < L * 1.02 && side < 12) { const sp = Math.hypot(B.v[0], B.v[2]), want = +(S.finLaunch || 42); if (sp > 6 && sp < want) { const k = want / sp; B.v[0] *= k; B.v[2] *= k; B.v[1] = Math.max(B.v[1], 9); } } } });
/* ---- the dressing (finale only): the sea bridge, and trees packed along the fast sections ---- */
function finDress(b, th) { if (!FIN.on) return; const C = COURSES.find(c => c.id === 'tour'); if (!C || !C.path) return; const P = C.path, M = P.length, wl = +(S.raceWaterY ?? 1.3), hw = 14, R = rng(77);
  const lava = th === 'lava', DECK = lava ? [46, 42, 44] : [222, 222, 214], RAIL = lava ? [255, 120, 30] : th === 'scot' ? [200, 196, 186] : [0, 170, 200], PIER = lava ? [34, 30, 32] : [206, 206, 200];
  for (let i = 0; i < M; i += 2) { const p = P[i], q = P[(i + 2) % M], u = [q.x - p.x, q.z - p.z], l = Math.hypot(u[0], u[1]) || 1; u[0] /= l; u[1] /= l; const n = [-u[1], u[0]], g0 = _gH0(p.x, p.z);
    if (g0 < wl + .3) {   /* over the sea: a deck edge, railings, lamps, piers down into the water */
      const y = groundH(p.x, p.z); for (const sd of [-1, 1]) { const e = [p.x + n[0] * sd * (hw + .4), p.z + n[1] * sd * (hw + .4)]; isleBox(b, [e[0], (y + wl - 3) / 2, e[1]], u, [1.05, (y - wl + 3) / 2 + .2, .35], DECK.map(c => c * .9)); isleBox(b, [e[0], y + .6, e[1]], u, [1.05, .06, .12], RAIL, lava ? 39 : 10);
        if (i % 10 === 0) { isleBox(b, [e[0], y + .35, e[1]], u, [.08, .35, .08], RAIL); } if (i % 24 === 0) { isleBox(b, [e[0], y + 3.2, e[1]], u, [.07, 3.2, .07], [70, 70, 76]); isleBox(b, [e[0] - n[0] * sd * .8, y + 6.3, e[1] - n[1] * sd * .8], u, [.25, .12, .9], [255, 240, 190], 39); } }
      if (i % 12 === 0) for (const sd of [-.55, .55]) { const e = [p.x + n[0] * sd * hw, p.z + n[1] * sd * hw]; isleBox(b, [e[0], (y - 1 + wl - 7) / 2, e[1]], u, [1.1, (y - wl + 6) / 2, 1.1], PIER); }
      if (i % 6 === 0) isleBox(b, [p.x, y + .03, p.z], u, [1.2, .02, .14], [255, 214, 40]); continue; }
    /* on land: trees thick along both sides, set back from the road edge, so the fast sections feel like a corridor */
    if (Math.hypot(p.x - ISLE_V.x, p.z - ISLE_V.z) < ISLE_V.R * .7) continue;
    for (const sd of [-1, 1]) { if (R() < .25) continue; const off = hw + 5 + R() * 14, x = p.x + n[0] * sd * off, z = p.z + n[1] * sd * off; if (rallyDist(x, z) < hw + 3 || isleInland(x, z) < 6) continue; const y = groundH(x, z), h = 7 + R() * 7;
      if (th === 'scot') { isleBox(b, [x, y + 1.2, z], u, [.25, 1.2, .25], [90, 70, 50]); for (let k = 0; k < 3; k++) isleBox(b, [x, y + 2.4 + k * 1.8, z], u, [2.4 - k * .7, .9, 2.4 - k * .7], [40 + k * 10, 80 + k * 12, 50]); }
      else { const lean = (R() - .5) * 1.6, top = [x + lean * n[0], y + h, z + lean * n[1]]; isleBox(b, [(x + top[0]) / 2, y + h / 2, (z + top[2]) / 2], u, [.28, h / 2, .28], lava ? [50, 44, 40] : [150, 110, 70]);
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + R(), d = [Math.cos(a), Math.sin(a)]; isleBox(b, [top[0] + d[0] * 2, top[1] - .5, top[2] + d[1] * 2], d, [2.4, .14, .6], lava ? [60, 110, 50] : [40 + R() * 30, 150 + R() * 40, 60]); } } } } }
{ const o = islePiersEtc; islePiersEtc = function (b, th) { const r = o.apply(this, arguments); try { finDress(b, th); } catch (e) { console.warn('grand tour dressing', e); } return r; }; }
/* the finale's course is built only when raced: picking it reloads into the finale; picking another island course from the finale reloads back */
function finSwitch(on, pick) { try { localStorage.setItem('aogpFinale', on ? '1' : '0'); if (pick) store.set('finPick', pick); } catch (e) { } location.reload(); }
{ const o = raceMenuPick; raceMenuPick = function (i) { const C = COURSES[i]; if (FIN.on && FIN.ready && C && C.id !== 'tour' && !finSwitch.quiet && S.finAutoSwitch !== false && MENU.open && !(typeof GP !== 'undefined' && GP.ev)) { finSwitch(false, C.name); return; } return o.apply(this, arguments); }; }
if (typeof ISLAND !== 'undefined' && ISLAND) { const pk = store.get('finPick', null); if (pk) { store.set('finPick', null); setTimeout(() => { const i = COURSES.findIndex(c => c.name === pk); if (i >= 0) { finSwitch.quiet = true; raceMenuPick(i); finSwitch.quiet = false; } }, 1500); } }
if (FIN.on) { try { setS('rallyCourse', 'Grand tour'); } catch (e) { } } setTimeout(() => FIN.ready = true, 4000);
/* the tracks page: in the island's normal state, a GRAND TOUR entry that loads the finale */
{ const oi = gmItems; gmItems = function () { const it = oi(); if (GM.page === 'tracks' && typeof ISLAND !== 'undefined' && ISLAND && !FIN.on) it.splice(Math.max(0, it.length - 1), 0, { t: 'GRAND TOUR (the finale)', f: () => finSwitch(true, 'Grand tour') }); return it; }; }
