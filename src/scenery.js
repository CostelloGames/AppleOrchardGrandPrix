/* ===== crossed-plane scenery: palms, cactuses, pines, candy, crystals =====
   Each one is two or three flat upright shapes crossed through the same trunk, so it reads as a solid tree from any side and costs a few
   dozen triangles. They are set in place (they never turn to face you), have no hit box, and stand well back from every course.
   The kind comes from the map look (RT_MAPS[..].scen); the list of spots is made once per course. Switch: Settings > Graphics > Scenery. */
const SCEN = { key: '', lists: {} };
/* one flat shape standing in a vertical plane turned by yaw a; pts are [across, up] in tree units, drawn from the tree's foot (X,Y,Z) */
function scPoly(b, X, Y, Z, a, s, pts, col) { const ca = Math.cos(a) * s, sa = Math.sin(a) * s, id = pts.map(q => mbVert(b, [X + q[0] * ca, Y + q[1] * s, Z + q[0] * sa], col, 10));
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
function sceneryList() { const nm = RALLY.course.name; if (SCEN.lists[nm]) return SCEN.lists[nm];
  const hw = RALLY.hw, P = RALLY.path, R = rng(4242 + nm.length * 31), out = [], taken = new Set(), kx = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
  const add = (x, z) => { if (out.length >= 240 || Math.abs(x) > 465 || Math.abs(z) > 465 || rallyDist(x, z) < hw + 9 || taken.has(kx(x, z))) return; taken.add(kx(x, z)); out.push({ x, z, y: groundH(x, z), s: .85 + R() * .6, seed: Math.floor(R() * 1e6) }); };
  for (let n = 0; n < P.length; n += 2) { const p = P[n]; for (const sd of [-1, 1]) { const dens = fbm(p.s * .012 + (sd > 0 ? 7 : 57), 3.3, 2); if (dens < .42) continue;
    const cnt = dens > .55 ? 2 : 1; for (let t = 0; t < cnt; t++) { if (R() > .8) continue; const o = hw + 10 + R() * 34; add(p.x + p.n[0] * sd * o + (R() - .5) * 4, p.z + p.n[1] * sd * o + (R() - .5) * 4); } } }
  for (let n = 0; n < 700 && out.length < 170; n++) { const p = P[Math.floor(R() * P.length)], sd = R() < .5 ? -1 : 1, o = hw + 46 + R() * 150; add(p.x + p.n[0] * sd * o, p.z + p.n[1] * sd * o); }
  return SCEN.lists[nm] = out; }
/* make (or drop) the scenery for the current course and map look; checked once a frame, rebuilt only when either changes */
function sceneryCheck() { const K = rtMap(), kind = S.raceScenery === false || !K.scen ? '' : K.scen.k, key = (RALLY.course ? RALLY.course.name : '') + '|' + RT_MAPS.indexOf(K) + '|' + kind;
  if (key === SCEN.key) return; SCEN.key = key; MESH.scen = null; if (!kind || !RALLY.course) return;
  try { const b = MB(), L = sceneryList(), f = SC_KINDS[kind], C = K.scen.c; for (const T of L) f(b, T.x, T.y - .1, T.z, T.s, rng(T.seed), C); MESH.scen = b.i.length ? mbFinishChunked(b, 48) : null; if (MESH.scen) MESH.scen.tris = b.i.length / 3; } catch (e) { MESH.scen = null; } }
