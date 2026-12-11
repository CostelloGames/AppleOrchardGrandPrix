/* ===== crossed-plane scenery: palms, cactuses, pines, candy, crystals =====
   Each one is two or three flat upright shapes crossed through the same trunk, so it reads as a solid tree from any side and costs a few
   dozen triangles. They are set in place (they never turn to face you), have no hit box, and stand well back from every course.
   The kind comes from the map look (RT_MAPS[..].scen); the list of spots is made once per course. Switch: Settings > Graphics > Scenery. */
const SCEN = { key: '', lists: {} };
/* one flat shape standing in a vertical plane turned by yaw a; pts are [across, up] in tree units, drawn from the tree's foot (X,Y,Z) */
function scPoly(b, X, Y, Z, a, s, pts, col, off) { const ca = Math.cos(a) * s, sa = Math.sin(a) * s, ox = off ? -Math.sin(a) * off * s : 0, oz = off ? Math.cos(a) * off * s : 0, id = pts.map(q => mbVert(b, [X + ox + q[0] * ca, Y + q[1] * s, Z + oz + q[0] * sa], col, 10));
  for (let k = 1; k + 1 < id.length; k++) b.i.push(id[0], id[k], id[k + 1]); }
const SC_KINDS = {
  /* a leaning trunk and drooping fronds, two planes at right angles */
  palm(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, lean = (R() - .5) * 1.2, h = 4.8 + R() * 1.4;
      scPoly(b, X, Y, Z, a, s, [[-.15, 0], [.15, 0], [lean + .09, h], [lean - .09, h]], C.t);
      for (const sd of [-1, 1]) for (let f = 0; f < 3; f++) { const mx = [1.2, 1.4, 1.0][f], my = [.8, .35, -.3][f], tx = [2.5, 2.7, 1.9][f], ty = [.1, -.9, -2][f];
        scPoly(b, X, Y, Z, a, s, [[lean, h], [lean + sd * mx, h + my + .32], [lean + sd * tx, h + ty], [lean + sd * mx, h + my - .24]], (f + (sd > 0 ? 1 : 0)) % 2 ? C.a : C.b); } } },
  /* a tall saguaro with two arms, two planes at right angles */
  cactus(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h0 = 2.8 + R() * 1.4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, h = h0 * (k ? .92 : 1);
      scPoly(b, X, Y, Z, a, s, [[-.27, 0], [.27, 0], [.27, h - .3], [0, h], [-.27, h - .3]], C.a);
      for (const sd of [-1, 1]) { const y0 = h * (sd < 0 ? .36 : .5), rc = .8, up = h * (sd < 0 ? .36 : .26), xo = sd * (.27 + rc);
        scPoly(b, X, Y, Z, a, s, [[sd * .27, y0], [xo, y0], [xo, y0 + .32], [sd * .27, y0 + .32]], C.b);
        scPoly(b, X, Y, Z, a, s, [[xo - sd * .3, y0], [xo, y0], [xo, y0 + up], [xo - sd * .15, y0 + up + .28], [xo - sd * .3, y0 + up]], C.a); } } },
  /* a pine: three tiers, each a green skirt under a white snowy tip */
  pine(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = .9 + R() * .4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2;
      scPoly(b, X, Y, Z, a, s, [[-.14, 0], [.14, 0], [.14, 1.4], [-.14, 1.4]], C.t);
      for (let t = 0; t < 3; t++) { const v0 = 1 + t * 1.15, v1 = v0 + 2.1 * h, w = 1.5 - t * .32, vm = v0 + (v1 - v0) * .5;
        scPoly(b, X, Y, Z, a, s, [[-w, v0], [w, v0], [w * .5, vm], [-w * .5, vm]], C.a); scPoly(b, X, Y, Z, a, s, [[-w * .5, vm], [w * .5, vm], [0, v1]], C.b); } } },
  /* a round-topped tree: three planes, a canopy of eight sides in one of three colours */
  round(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, col = [C.a, C.b, C.c][Math.floor(R() * 3)], rr = 1.4 + R() * .5;
    for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI / 3; scPoly(b, X, Y, Z, a, s, [[-.16, 0], [.16, 0], [.12, 2.4], [-.12, 2.4]], C.t);
      const pts = []; for (let q = 0; q < 8; q++) pts.push([Math.cos(q * Math.PI / 4 + .39) * rr, 3.2 + Math.sin(q * Math.PI / 4 + .39) * rr * .9]); scPoly(b, X, Y, Z, a, s, pts, col); } },
  /* an apple tree: a short trunk under a wide round crown, with red apples stuck on both faces of each plane */
  apple(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, rr = 1.7 + R() * .4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.2, 0], [.2, 0], [.16, 1.9], [-.16, 1.9]], C.t);
      const pts = []; for (let q = 0; q < 8; q++) pts.push([Math.cos(q * Math.PI / 4 + .39) * rr * 1.1, 3 + Math.sin(q * Math.PI / 4 + .39) * rr * .85]); scPoly(b, X, Y, Z, a, s, pts, k ? C.a : C.b);
      for (let n = 0; n < 4; n++) { const ax = (R() - .5) * rr * 1.5, ay = 2.4 + R() * 1.3, ap = [[ax - .2, ay - .17], [ax + .2, ay - .17], [ax, ay + .24]]; for (const o of [-.04, .04]) scPoly(b, X, Y, Z, a, s, ap, C.c, o); } } },
  /* a tall rock spire */
  spire(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = 3.6 + R() * 3;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-1.1, 0], [1.1, 0], [.62, h * .55], [.18, h], [-.3, h * .86], [-.7, h * .5]], k ? C.b : C.a); } },
  /* a glowing crystal, a long diamond */
  crystal(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = 3 + R() * 2.4, col = [C.a, C.b, C.c][Math.floor(R() * 3)];
    for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI / 3, hh = h * (1 - k * .18); scPoly(b, X, Y, Z, a, s, [[-.5, 0], [.5, 0], [.62, hh * .5], [0, hh], [-.62, hh * .5]], k ? col : C.a); } },
  /* a lollipop: a cream stick under a round swirl of eight wedges */
  candy(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, r = 1 + R() * .5, cy = 3.3 + r * .4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.08, 0], [.08, 0], [.08, cy], [-.08, cy]], C.t);
      for (let q = 0; q < 8; q++) { const t0 = q * Math.PI / 4, t1 = t0 + Math.PI / 4; scPoly(b, X, Y, Z, a, s, [[0, cy], [Math.cos(t0) * r, cy + Math.sin(t0) * r], [Math.cos(t1) * r, cy + Math.sin(t1) * r]], q % 2 ? C.a : C.b); } } }
};
/* where they stand: clumps along both sides of the course, set back from every course, and a few farther out to make the world feel big */
function sceneryList(dense) { const nm = RALLY.course.name + (dense ? '+' : ''); if (SCEN.lists[nm]) return SCEN.lists[nm];
  const hw = RALLY.hw, P = RALLY.path, R = rng(4242 + nm.length * 31), out = [], taken = new Set(), kx = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
  const add = (x, z) => { if (out.length >= (dense ? 380 : 240) || Math.abs(x) > 465 || Math.abs(z) > 465 || rallyDist(x, z) < hw + 9 || taken.has(kx(x, z))) return; taken.add(kx(x, z)); out.push({ x, z, y: groundH(x, z), s: .85 + R() * .6, seed: Math.floor(R() * 1e6) }); };
  for (let n = 0; n < P.length; n += 2) { const p = P[n]; for (const sd of [-1, 1]) { const dens = fbm(p.s * .012 + (sd > 0 ? 7 : 57), 3.3, 2); if (dens < (dense ? .3 : .42)) continue;
    const cnt = dense ? 3 : dens > .55 ? 2 : 1; for (let t = 0; t < cnt; t++) { if (R() > .8) continue; const o = hw + 10 + R() * 34; add(p.x + p.n[0] * sd * o + (R() - .5) * 4, p.z + p.n[1] * sd * o + (R() - .5) * 4); } } }
  for (let n = 0; n < 900 && out.length < (dense ? 300 : 170); n++) { const p = P[Math.floor(R() * P.length)], sd = R() < .5 ? -1 : 1, o = hw + 46 + R() * 150; add(p.x + p.n[0] * sd * o, p.z + p.n[1] * sd * o); }
  return SCEN.lists[nm] = out; }
/* make (or drop) the scenery for the current course and map look; checked once a frame, rebuilt only when either changes */
function sceneryCheck() { const K = rtMap(), kind = S.raceScenery === false || !K.scen ? '' : K.scen.k, key = (RALLY.course ? RALLY.course.name : '') + '|' + RT_MAPS.indexOf(K) + '|' + kind + '|' + (S.raceWater !== false ? +(S.raceWaterY ?? 1.3) : 'dry');
  if (key === SCEN.key) return; SCEN.key = key; MESH.scen = null; if (!kind || !RALLY.course) return;
  try { const b = MB(), L = sceneryList(K.scen.dense), f = SC_KINDS[kind], C = K.scen.c; const wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99; for (const T of L) if (T.y > wl) f(b, T.x, T.y - .1, T.z, T.s, rng(T.seed), C); MESH.scen = b.i.length ? mbFinishChunked(b, 48) : null; if (MESH.scen) MESH.scen.tris = b.i.length / 3; } catch (e) { MESH.scen = null; } }
/* the sea: no surface is drawn. The lighting step shades any ground lower than the water level as seen through water (see "the sea" in gl.js), so the
   shore is set by height alone, the shallows show the sand, and a road that dips below the level goes under (a ford). waterCheck works out the sea's two colours
   from the map look and builds the island out in the water. */
function waterCheck() { const K = rtMap(), on = S.raceWater !== false, W = +(S.raceWaterY ?? 1.3), key = on + '|' + W + '|' + RT_MAPS.indexOf(K);
  if (key === SCEN.wkey) return; SCEN.wkey = key; SCEN.wat = null; MESH.isle = null; if (!on) return;
  const p5 = K.pal ? [K.pal[15], K.pal[16], K.pal[17]] : [.2, .8, .8], sh = K.wat ? K.wat[0] : p5, dp = K.wat ? K.wat[1] : p5.map(v => v * .5);
  SCEN.wat = [W, sh[0], sh[1], sh[2], dp[0], dp[1], dp[2]];
  try { MESH.isle = buildIsle(K); } catch (e) { MESH.isle = null; } }
/* an island far out to the south: flat-faced slopes in sand, then green, with a ring of palms. Its lower slopes carry on down under the water */
function buildIsle(K) { const b = MB(), cx = -150, cz = 850, R0 = 170, N = 30, f = a => (n => Math.round(n * 255)), L = V.norm([.45, .8, .35]);
  const pal = K.pal, sand = pal ? [pal[0], pal[1], pal[2]] : [.93, .86, .66], grn = pal ? [pal[6], pal[7], pal[8]] : [.22, .5, .22], top = pal ? [pal[21], pal[22], pal[23]] : [.14, .4, .2];
  const prof = [[1, -8], [.82, -3.5], [.7, .2], [.62, 1.8], [.5, 8], [.36, 18], [.2, 29], [.07, 36], [0, 38]], pt = (i, k) => { const a = i / N * 2 * Math.PI, rr = prof[k][0] * R0 * (1 + .2 * Math.sin(3 * a + 1) + .1 * Math.sin(5 * a + 2) + .06 * Math.sin(9 * a)); return [cx + Math.cos(a) * rr, prof[k][1], cz + Math.sin(a) * rr]; };
  const tint = y => y < 2.4 ? sand : y < 10 ? sand.map((v, j) => v + (grn[j] - v) * (y - 2.4) / 7.6) : grn.map((v, j) => v + (top[j] - v) * Math.min(1, (y - 10) / 22));
  const tri = (A, B, C) => { const n = V.norm(V.cross(V.sub(B, A), V.sub(C, A))), nn = n[1] < 0 ? V.mul(n, -1) : n, sh = .72 + .4 * Math.max(0, V.dot(nn, L)), cc = tint((A[1] + B[1] + C[1]) / 3).map(v => Math.min(255, Math.round(v * sh * 255)));
    b.i.push(mbVert(b, A, cc, 90), mbVert(b, B, cc, 90), mbVert(b, C, cc, 90)); };
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < N; i++) { const a = pt(i, k), c = pt((i + 1) % N, k), d = pt(i, k + 1), e = pt((i + 1) % N, k + 1); if (k === prof.length - 2) tri(a, c, d); else { tri(a, c, e); tri(a, e, d); } }
  const R = rng(99), C = { t: [128, 96, 56], a: [38, 160, 60], b: [74, 192, 72] };
  for (let i = 0; i < N; i += 2) { const q = pt(i, 3); SC_KINDS.palm(b, q[0] + (R() - .5) * 6, q[1] - .3, q[2] + (R() - .5) * 6, 2 + R() * .8, rng(i * 17 + 3), C); }
  for (let i = 1; i < N; i += 3) { const q = pt(i, 4); SC_KINDS.palm(b, q[0], q[1] - .3, q[2], 2.4 + R() * .6, rng(i * 31 + 5), C); }
  { const q = [[-4000, -4000], [4000, -4000], [4000, 4000], [-4000, 4000]].map(p => mbVert(b, [p[0], -7.2, p[1]], [20, 70, 110], 90)); b.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }   /* the deep sea floor out to the horizon, below the map's own sea bed so it shows only past the map's edge */
  return mbFinish(b); }
