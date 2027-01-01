/* ===== the rally course: a big figure-eight on the west side, flat out, with a bridge where it crosses itself =====
   Two loops (about 100 m radius, so you can stay on the gas and slide) joined by two straights that cross in the middle.
   The first straight goes over a concrete bridge; the second runs under it in a cutting. Rollers and jumps along the way,
   trees set back from the edges, spectators behind tape on the bends, and chevron boards that point the way. */
const RALLY = { mudS: [], hw: 5.5, O: [-335, 156], path: null, L: 0, sLow: 0, decks: [], walls: [], dgrid: null, box: null, dir: 1, race: null, idx: 0, bridge: true, course: null };
/* the courses. RALLY always shows the one you've picked (rallyUse); the bridge deck is shared so it stays solid whichever is picked. */
const COURSES = [
  { id: 'eight', name: 'Figure eight', bridge: true, jumpsN: 5, mudS: [[250, 290], [600, 645], [1110, 1150]], start: { frac: .75 }, build: () => rallyPathEight() },
  { id: 'ridge', name: 'Ridge sprint', bridge: false, jumpsN: 0, mudS: [], start: { at: [-88, 366] }, build: () => rallyPathRidge(), smooth: 22, dips: [{ at: [-90, 185], h: 2.6, len: 70 }] },
  { id: 'speedway', name: 'Speedway', bridge: false, jumpsN: 0, mudS: [], start: { at: [-306, -134] }, build: () => rallyPathSpeedway(), smooth: 48, flat: true, pad: 60 },
  /* the big oval: long, smooth and wide for drifting side by side, banked a little in the turns, grandstands all round the outside */
  { id: 'oval', name: 'Big oval', bridge: false, jumpsN: 0, mudS: [], hw: 9, start: { at: [225, -325] }, build: () => rallyPathOval(), smooth: 48, flat: true, pad: 60, bank: .35, stands: true },
  /* Whoopsie Daisy: a motocross track for trucks. Three doubles on the first straight, a hard stop into a tight bermed hairpin, a row of whoops,
     walls to ride of every size, and a big jump just before the finish line. Wide enough to go side by side. */
  { id: 'whoops', name: 'Whoopsie Daisy', bridge: false, jumpsN: 0, mudS: [], hw: 8, start: { at: [175, 270] }, build: () => rallyPathCP(WHOOPS_CP, 4), smooth: 10, flat: true, pad: 50, bank: .6,
    feats: [{ at: [215, 270], type: 'double' }, { at: [255, 270], type: 'double' }, { at: [295, 270], type: 'double' }, { at: [105, 175], type: 'big' }] } ];
/* Big Air: a long, very wide, smooth oval along the south edge. Monster gap jumps right across the road that everyone has to clear (a kicker,
   a deep pit, a long landing: clear it or drop in), and smaller jumps on just one lane that you can hit or drive round. 28 m wide, so five can go side by side. */
COURSES.push({ id: 'bigair', name: 'Big Air', bridge: false, jumpsN: 0, mudS: [], hw: 14, start: { at: [-10, -400] }, build: () => rallyPathRect(-40, 400, -400, -160, 45), smooth: 48, flat: true, pad: 50, bank: .22,
  /* a gigantic loop right round the Big oval: four long straights, 28 m wide, with the oval and its grandstands in the middle (you see the others flying on the far side).
     Monster gaps right across the road (clear them or drop into the pit), tabletops you can land on, and lane jumps on one side you can take or drive round. */
  gaps: [{ at: [40, -400], lane: -8, w: 10, H: 2.6, up: 12, gap: 12, dn: 16, bowl: true }, { at: [120, -400], H: 6, up: 20, gap: 30, dn: 36, bowl: true },
    { at: [245, -400], lane: 7, w: 12, H: 3.4, up: 14, gap: 16, dn: 18, table: true }, { at: [300, -400], H: 4.5, up: 18, gap: 24, dn: 26, table: true },
    { at: [400, -330], H: 6.5, up: 22, gap: 34, dn: 40, bowl: true },
    { at: [330, -160], lane: 0, w: 10, H: 3, up: 13, gap: 14, dn: 18, table: true }, { at: [235, -160], H: 6.5, up: 22, gap: 34, dn: 40, bowl: true }, { at: [110, -160], lane: 8, w: 10, H: 2.6, up: 12, gap: 12, dn: 16, bowl: true },
    { at: [-40, -215], H: 5, up: 20, gap: 28, dn: 30, table: true }] });
/* Super 7: up from the farmhouse to the cider press, then east between Whoopsie Daisy and Big Air, and a giant berm at the far end to turn round on */
COURSES.push({ id: 'super7', name: 'Super 7', bridge: false, jumpsN: 0, mudS: [], hw: 16, start: { at: [-10, 220] }, build: () => rallyPathCorners([[-10, 290, 40], [-10, -110, 50], [440, -110, 40], [440, -30, 40], [70, -30, 30], [70, 290, 40]]), smooth: 40, pad: 40, bank: .3, slick: true, wood: true,
  bigBerm: [{ at: [440, -70], r: 75, bank: 2.2 }, { at: [30, 290], r: 70, bank: 1.3 }, { at: [-10, -110], r: 60, bank: 1 }, { at: [70, -30], r: 45, bank: .8 }] });
/* a loop through corner points [x, z, radius], each corner rounded */
function rallyPathCorners(C) { const P = [], n = C.length;
  for (let i = 0; i < n; i++) { const A = C[(i + n - 1) % n], B = C[i], D = C[(i + 1) % n], r = B[2];
    const u1 = [B[0] - A[0], B[1] - A[1]], l1 = Math.hypot(...u1), u2 = [D[0] - B[0], D[1] - B[1]], l2 = Math.hypot(...u2); u1[0] /= l1; u1[1] /= l1; u2[0] /= l2; u2[1] /= l2;
    const p0 = [B[0] - u1[0] * r, B[1] - u1[1] * r], p2 = [B[0] + u2[0] * r, B[1] + u2[1] * r];
    if (P.length) { const q = P[P.length - 1], L = Math.hypot(p0[0] - q[0], p0[1] - q[1]), m = Math.ceil(L / 2); for (let k = 1; k < m; k++) P.push([q[0] + (p0[0] - q[0]) * k / m, q[1] + (p0[1] - q[1]) * k / m]); }
    const m = Math.ceil(r * 1.6 / 2); for (let k = 0; k <= m; k++) { const t = k / m, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; P.push([a * p0[0] + b * B[0] + c * p2[0], a * p0[1] + b * B[1] + c * p2[1]]); } }
  const q = P[P.length - 1], p0 = P[0], L = Math.hypot(p0[0] - q[0], p0[1] - q[1]), m = Math.ceil(L / 2); for (let k = 1; k < m; k++) P.push([q[0] + (p0[0] - q[0]) * k / m, q[1] + (p0[1] - q[1]) * k / m]);
  return rallyResample(P, 2); }
function rallyPathRect(x0, x1, z0, z1, Rr) { const P = [], line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
  const arc = (c, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * Rr / 2); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; P.push([c[0] + Math.cos(a) * Rr, c[1] + Math.sin(a) * Rr]); } };
  line([x0 + Rr, z0], [x1 - Rr, z0]); arc([x1 - Rr, z0 + Rr], -Math.PI / 2, 0); line([x1, z0 + Rr], [x1, z1 - Rr]); arc([x1 - Rr, z1 - Rr], 0, Math.PI / 2);
  line([x1 - Rr, z1], [x0 + Rr, z1]); arc([x0 + Rr, z1 - Rr], Math.PI / 2, Math.PI); line([x0, z1 - Rr], [x0, z0 + Rr]); arc([x0 + Rr, z0 + Rr], Math.PI, Math.PI * 1.5); return rallyResample(P, 2); }
function rallyPathLong(xs, cz, Rr) { const P = [], line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
  const arc = (c, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * Rr / 2); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; P.push([c[0] + Math.cos(a) * Rr, c[1] + Math.sin(a) * Rr]); } };
  line([xs[0], cz + Rr], [xs[1], cz + Rr]); arc([xs[1], cz], Math.PI / 2, -Math.PI / 2); line([xs[1], cz - Rr], [xs[0], cz - Rr]); arc([xs[0], cz], -Math.PI / 2, -Math.PI * 1.5); return rallyResample(P, 2); }
/* the height a gap jump adds at a point of the road: s along the course, so sideways from the centre line (lane jumps only on their lane) */
function rallyGapH(C, s, so) { let h = 0; for (const F of C.gaps || []) { if (F.s0 === undefined) continue; let u = s - F.s0; const L = C.L || RALLY.L; if (u < -L / 2) u += L; if (u > L / 2) u -= L;
    if (u < 0 || u > F.up + F.gap + F.dn) continue; let lw = 1; if (F.lane !== undefined) { const e = Math.abs(so - F.lane) - F.w / 2; if (e > 1.5) continue; lw = e > 0 ? 1 - e / 1.5 : 1; }
    let y = 0; if (u < F.up) y = F.H * Math.pow(u / F.up, 1.6); else if (u < F.up + F.gap) y = F.bowl ? F.H * (.5 + .5 * Math.cos(2 * Math.PI * (u - F.up) / F.gap)) : F.table ? F.H : -F.pit;   /* a bowl: miss the jump and you roll down into a smooth half-pipe and drive up the far side */   /* a tabletop is flat across the top; a gap is a pit */ else y = F.H * (1 - (u - F.up - F.gap) / F.dn); h += y * lw; } return h; }
const KART_CP = [[30, -255], [100, -255], [116, -270], [100, -285], [30, -285], [15, -300], [30, -315], [100, -315], [116, -330], [100, -345], [30, -345], [2, -342], [-6, -320], [-6, -275], [4, -258]];
const WHOOPS_CP = [[150, 270], [330, 270], [362, 250], [362, 210], [330, 190], [190, 190], [168, 176], [168, 154], [190, 140], [330, 140], [360, 116], [360, 84], [330, 60], [190, 60], [140, 62], [108, 90], [105, 150], [105, 220], [112, 256], [130, 270]];
function rallyPathCP(Cp, iters) { const n = Cp.length, P = [];
  for (let i = 0; i < n; i++) { const p0 = Cp[(i - 1 + n) % n], p1 = Cp[i], p2 = Cp[(i + 1) % n], p3 = Cp[(i + 2) % n], m = Math.max(2, Math.floor(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); P.push([f(0), f(1)]); } }
  return rallyResample(P, iters); }
function rallyPathOval() { const cx = 225, cz = -270, L2 = 70, Rr = 55, P = [], line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
  const arc = (c, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * Rr / 2); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; P.push([c[0] + Math.cos(a) * Rr, c[1] + Math.sin(a) * Rr]); } };
  line([cx - L2, cz - Rr], [cx + L2, cz - Rr]); arc([cx + L2, cz], -Math.PI / 2, Math.PI / 2); line([cx + L2, cz + Rr], [cx - L2, cz + Rr]); arc([cx - L2, cz], Math.PI / 2, Math.PI * 1.5); return rallyResample(P, 2); }
const COURSE_KEYS = ['path', 'L', 'sLow', 'jumps', 'startIdx', 'mudS', 'box', 'dgrid', 'bridge', 'walls'];
function rallyUse(C) { if (typeof C === 'string') C = COURSES.find(c => c.id === C || c.name === C) || COURSES[0]; for (const k of COURSE_KEYS) RALLY[k] = C[k]; if (C.path && C.path.length) { const P = C.path, a2 = P[P.length - 1], b2 = P[0]; C.L = RALLY.L = a2.s + Math.hypot(b2.x - a2.x, b2.z - a2.z); }   /* the lap length always from this course's own line (something drawing another track could leave the last one's length behind) */ RALLY.hw = C.hw || 5.5; RALLY.course = C; return C; }
function rallyStore() { const C = RALLY.course; for (const k of COURSE_KEYS) C[k] = RALLY[k]; }
function rallyPick() { return rallyUse(S.rallyCourse || 'Figure eight'); }


/* --- the centre line --- */
/* course 1: the figure eight */
function rallyPathEight() { const cx = RALLY.O[0], cz = RALLY.O[1], Rr = 100, D = 156, amp = 10, a = Math.asin(Rr / D), u1 = [Math.sin(a), -Math.cos(a)], u2 = [-Math.sin(a), -Math.cos(a)], dc = D * Math.cos(a), P = [];
  const line = (p, q) => { const n = Math.max(2, Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let k = 0; k < n; k++) P.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); };
  const arc = (c, p, q, dv) => { const f0 = Math.atan2(p[1] - c[1], p[0] - c[0]), f1 = Math.atan2(q[1] - c[1], q[0] - c[0]), sg = (-Math.sin(f0) * dv[0] + Math.cos(f0) * dv[1]) > 0 ? 1 : -1;
    let d = (f1 - f0) * sg; while (d <= 0) d += Math.PI * 2; const n = Math.floor(Rr * d / 2); for (let k = 0; k < n; k++) { const f = f0 + sg * d * k / n; P.push([c[0] + Rr * Math.cos(f), c[1] + Rr * Math.sin(f)]); } };
  const O = [cx, cz], Ct = [cx, cz - D], Cb = [cx, cz + D], at = (u, k) => [cx + u[0] * dc * k, cz + u[1] * dc * k];
  line(O, at(u1, 1)); arc(Ct, at(u1, 1), at(u2, 1), u1); line(at(u2, 1), O); line(O, at(u2, -1)); arc(Cb, at(u2, -1), at(u1, -1), [-u2[0], -u2[1]]); line(at(u1, -1), O);
  /* wobble it a little so it isn't two perfect circles (but keep the crossing straight), then smooth */
  let N = P.length; const S = [0]; for (let i = 1; i < N; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L0 = S[N - 1] + Math.hypot(P[0][0] - P[N - 1][0], P[0][1] - P[N - 1][1]);
  let Q = P.map((p, i) => { const A = P[(i - 1 + N) % N], B = P[(i + 1) % N], tx = B[0] - A[0], tz = B[1] - A[1], tl = Math.hypot(tx, tz), w = clamp((Math.hypot(p[0] - cx, p[1] - cz) - 30) / 60, 0, 1), s = S[i] / L0 * Math.PI * 2;
    const o = amp * w * (Math.sin(3 * s + .5) * .6 + Math.sin(5 * s + 2.1) * .4 + Math.sin(2 * s) * .5); return [p[0] - tz / tl * o, p[1] + tx / tl * o]; });
  for (let it = 0; it < 30; it++) Q = Q.map((p, i) => { const A = Q[(i - 1 + N) % N], B = Q[(i + 1) % N]; return [(A[0] + 2 * p[0] + B[0]) / 4, (A[1] + 2 * p[1] + B[1]) / 4]; });
  /* resample every 2 m */
  const cum = [0]; for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(Q[i % N][0] - Q[i - 1][0], Q[i % N][1] - Q[i - 1][1])); const L = cum[N], M = Math.round(L / 2), out = [];
  for (let m = 0, j = 0; m < M; m++) { const s = m * L / M; while (cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j]), A = Q[j], B = Q[(j + 1) % N]; out.push({ x: A[0] + (B[0] - A[0]) * t, z: A[1] + (B[1] - A[1]) * t, s }); }
  for (let i = 0; i < M; i++) { const A = out[(i - 1 + M) % M], B = out[(i + 1) % M], p = out[i], tx = B.x - A.x, tz = B.z - A.z, tl = Math.hypot(tx, tz); p.t = [tx / tl, tz / tl]; p.n = [-tz / tl, tx / tl]; }
  for (let i = 0; i < M; i++) { const A = out[(i - 1 + M) % M], B = out[(i + 1) % M]; out[i].k = (A.t[0] * B.t[1] - A.t[1] * B.t[0]) / 4; }   // curvature (signed, 1/m)
  RALLY.L = L; return out; }
/* a closed line made of straights and arcs, lightly smoothed and resampled every 2 m */
function rallyResample(Q, iters) { let N = Q.length; for (let it = 0; it < iters; it++) Q = Q.map((p, i) => { const A = Q[(i - 1 + N) % N], B = Q[(i + 1) % N]; return [(A[0] + 2 * p[0] + B[0]) / 4, (A[1] + 2 * p[1] + B[1]) / 4]; });
  const cum = [0]; for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(Q[i % N][0] - Q[i - 1][0], Q[i % N][1] - Q[i - 1][1])); const L = cum[N], M = Math.round(L / 2), out = [];
  for (let m = 0, j = 0; m < M; m++) { const s = m * L / M; while (cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j]), A = Q[j], B = Q[(j + 1) % N]; out.push({ x: A[0] + (B[0] - A[0]) * t, z: A[1] + (B[1] - A[1]) * t, s }); }
  for (let i = 0; i < M; i++) { const A = out[(i - 1 + M) % M], B = out[(i + 1) % M], p = out[i], tx = B.x - A.x, tz = B.z - A.z, tl = Math.hypot(tx, tz); p.t = [tx / tl, tz / tl]; p.n = [-tz / tl, tx / tl]; }
  for (let i = 0; i < M; i++) { const A = out[(i - 1 + M) % M], B = out[(i + 1) % M]; out[i].k = (A.t[0] * B.t[1] - A.t[1] * B.t[0]) / 4; }
  RALLY.L = L; return out; }
/* course 2: the ridge sprint, just east of the figure eight. Off the line by the farm strip, a square left, then a long winding climb up the side of the
   big hill (it keeps climbing, dips, climbs again), over the top and down into the north woods, a hairpin, and one long straight all the way back. */
function rallyPathRidge() { const P = [], line = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
  const arc = (c, r, a0, a1) => { const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * r / 2)); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; P.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } };
  /* the climb: two long, fast kinks up the side of the hill (4s), never steep, never a hairpin */
  for (let z = 394; z > -40; z -= 2) { const u = (394 - z) / 434; P.push([-88 - 6 * (1 - Math.cos(Math.PI * 4 * u)), z]); }
  /* over the top and down into the woods: a fast right, a long left, a right that straightens you up for the hairpin (turtle steps) */
  let x = -88, z = -40, hx = 0, hz = -1; const turn = (deg, R) => { const t = deg * Math.PI / 180, n = Math.max(1, Math.ceil(Math.abs(t) * R / 2)), a = t / n;
      for (let k = 0; k < n; k++) { P.push([x, z]); x += hx * Math.abs(a) * R; z += hz * Math.abs(a) * R; const rx = -hz, rz = hx, c = Math.cos(a), sn = Math.sin(a); [hx, hz] = [hx * c + rx * sn, hz * c + rz * sn]; } },
    fwd = L => { for (let k = 0; k < L; k += 2) { P.push([x, z]); x += hx * 2; z += hz * 2; } };
  turn(8, 160); fwd(10); turn(-48, 110); fwd(10); turn(40, 160); fwd(6);
  const X = x - 30, zH = z;   // the hairpin, then the long straight back down the west side
  arc([x - 15, zH], 15, 0, -Math.PI); line([X, zH], [X, 394]); arc([X + 18, 394], 18, Math.PI, Math.PI / 2); line([X + 18, 412], [-106, 412]); arc([-106, 394], 18, Math.PI / 2, 0);
  return rallyResample(P, 6); }
/* course 3: the speedway, north of the figure eight in the north-west corner. Built for speed, like a circuit: a long main straight,
   rounded corners (none tighter than about 30 m) you can carry speed through, esses down the west side, a long back straight across the top, a hairpin pocket on
   the east side and a sweeping infield back to the start. No rollers, no jumps: the road only rises and falls gently with the land,
   and the land around it is smoothed out too. About 1.6 km. */
const SPEEDWAY_CP = [[-275, -134], [-340, -134], [-430, -136], [-458, -160], [-462, -232], [-442, -272], [-460, -318], [-463, -410], [-448, -458], [-400, -465], [-330, -463], [-260, -462], [-224, -445], [-214, -400], [-212, -340], [-226, -302], [-262, -300], [-284, -335], [-312, -375], [-352, -408], [-398, -405], [-420, -368], [-414, -318], [-386, -282], [-345, -292], [-318, -262], [-300, -222], [-268, -205], [-232, -190], [-212, -165], [-222, -140]];
function rallyPathSpeedway() { const C = SPEEDWAY_CP.map(([x, z]) => [x - 6, z]), n = C.length, P = [];
  for (let i = 0; i < n; i++) { const p0 = C[(i - 1 + n) % n], p1 = C[i], p2 = C[(i + 1) % n], p3 = C[(i + 2) % n], m = Math.max(2, Math.floor(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));   /* Catmull-Rom through the corners */
    for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); P.push([f(0), f(1)]); } }
  return rallyResample(P, 6); }
const rallyDs = (a, b) => { const L = RALLY.L, d = ((a - b) % L + L) % L; return Math.min(d, L - d); };

/* --- heights along it: the smoothed hillside, rollers and jumps, up over the bridge and down under it --- */
function rallyProfile(path) { const M = path.length, L = RALLY.L, base = new Float32Array(M), Hu = 3.7, Hl = 3.0, C = RALLY.course, br = RALLY.bridge, sw = C.smooth || 16;
  for (let i = 0; i < M; i++) { let s = 0, w = 0; for (let j = -sw; j <= sw; j++) { const p = path[(i + j + M) % M], g = Math.exp(-j * j / (sw * sw * .35)); for (const o of [-4, 0, 4]) { s += _gH0(p.x + p.n[0] * o, p.z + p.n[1] * o) * g; w += g; } } base[i] = s / w; }
  for (let it = 0; it < (C.flat ? 120 : C.slick ? 80 : 6); it++) { const b2 = base.slice(); for (let i = 0; i < M; i++) base[i] = (b2[(i - 1 + M) % M] + 2 * b2[i] + b2[(i + 1) % M]) / 4; }
  const bell = d => d < 20 ? 1 : d > 75 ? 0 : 1 - smooth((d - 20) / 55);
  /* jumps go where the course is straightest (away from the bridge), at least 150 m apart */
  const cand = path.filter(p => !br || (rallyDs(p.s, 0) > 140 && rallyDs(p.s, RALLY.sLow) > 140)).sort((a, b) => Math.abs(a.k) - Math.abs(b.k)), jumps = [];
  for (const p of cand) { if (jumps.length >= C.jumpsN) break; if (jumps.every(J => rallyDs(J.s, p.s) > 150)) jumps.push({ s: p.s, h: .75 + (jumps.length % 3) * .15, len: 22 }); }
  for (let i = 0; i < M; i++) { const s = path[i].s, dUp = br ? rallyDs(s, 0) : 1e9, dLo = br ? rallyDs(s, RALLY.sLow) : 1e9, wB = br ? clamp((Math.min(dUp, dLo) - 70) / 40, 0, 1) : (C.bumpK ?? .6);
    let b = C.flat || C.slick ? 0 : .09 * Math.sin(s * Math.PI * 2 / 13) + .05 * Math.sin(s * Math.PI * 2 / 7.3 + 1) + .22 * Math.sin(s * Math.PI * 2 / 31 + 2);
    for (const J of jumps) { const u = s - J.s; if (u > -J.len / 2 && u < J.len / 2) b += J.h * .5 * (1 + Math.cos(u / J.len * Math.PI * 2)); }
    let dip = 0; for (const Dp of C.dips || []) { const dd = Math.hypot(path[i].x - Dp.at[0], path[i].z - Dp.at[1]); if (dd < Dp.len) dip += Dp.h * .5 * (1 + Math.cos(dd / Dp.len * Math.PI)); }
    if (C.hills) b += C.hills.amp * (Math.sin(s * Math.PI * 2 / C.hills.per) + .45 * Math.sin(s * Math.PI * 2 / (C.hills.per * .43) + 1.3));
    path[i].y = base[i] + b * wB + Hu * bell(dUp) - Hl * bell(dLo) - dip; path[i].jump = jumps.some(J => Math.abs(s - J.s) < J.len / 2); }
  RALLY.jumps = jumps;
  /* shaped features: doubles (a kicker, a gap, a landing), rows of whoops, and the big one; placed at the course point nearest each given spot */
  for (const F of C.feats || []) { let bi = 0, bd = 1e9; path.forEach((p, i) => { const d = Math.hypot(p.x - F.at[0], p.z - F.at[1]); if (d < bd) { bd = d; bi = i; } }); const s0 = path[bi].s;
    const shape = u => { if (F.type === 'whoops') { const n = F.n || 8; return u >= 0 && u < n * 6 ? .75 * .5 * (1 - Math.cos(u / 6 * Math.PI * 2)) : 0; }
      const big = F.type === 'big', H = big ? 3.4 : 1.7, up = big ? 18 : 10, gap = big ? 16 : 9, dn = big ? 24 : 13;
      if (u >= 0 && u < up) return H * Math.pow(u / up, 1.4); if (u >= up && u < up + gap) return H * (1 - .65 * .5 * (1 - Math.cos((u - up) / gap * Math.PI * 2)));   /* the gap is a gentle bowl, not a hole: come up short and you drive out the far side */ if (u >= up + gap && u < up + gap + dn) return H * (1 - (u - up - gap) / dn); return 0; };
    for (const p of path) { let u = p.s - s0; if (u < -RALLY.L / 2) u += RALLY.L; if (u > RALLY.L / 2) u -= RALLY.L; const h = shape(u); if (h) { p.y += h; p.jump = true; } } }
  /* banks: the outside of each corner rises into a wall to ride, taller the tighter the corner (smoothed along the road) */
  for (const F of C.gaps || []) { let bi = 0, bd = 1e9; path.forEach((p, i) => { const d = Math.hypot(p.x - F.at[0], p.z - F.at[1]); if (d < bd) { bd = d; bi = i; } }); F.s0 = path[bi].s;
    if (F.lane === undefined) for (const p of path) { let u = p.s - F.s0; if (u < 0) u += RALLY.L; if (u < F.up + F.gap + F.dn) p.jump = true; } }
  C.L = RALLY.L;
  /* banks, smoothed with their side, so where a corner flips from left to right the wall eases down to nothing and back up the other side: no steps */
  if (C.bank) { const raw = path.map(p => -Math.sign(p.k) * clamp(Math.abs(p.k) * 30, 0, 1)), M2 = path.length;
    for (let i = 0; i < M2; i++) { let a = 0, w = 0; for (let j = -12; j <= 12; j++) { const g = Math.exp(-j * j / 40); a += raw[(i + j + M2) % M2] * g; w += g; } const v = a / w; path[i].bank = C.bank * Math.abs(v); path[i].bside = Math.sign(v) || 1; }
    /* a giant berm: one corner's wall made huge, a hill you ride up to turn round on */
    for (const G of C.bigBerm || []) for (const p of path) { const d = Math.hypot(p.x - G.at[0], p.z - G.at[1]); if (d < G.r) p.bank = Math.max(p.bank, G.bank * ((typeof S !== 'undefined' && S.raceBermSmooth === false) ? Math.min(1, (G.r - d) / (G.r * .35)) : smooth(clamp((G.r - d) / (G.r * .6), 0, 1))) * Math.min(1, p.bank / C.bank * 1.5)); }   /* the big wall eases in and out along the road (an S-curve, not a ramp with corners) */
    /* and the banks smoothed along the road once more, so a wall never ripples */
    if (C.slick) for (let it = 0; it < ((typeof S !== 'undefined' && S.raceBermSmooth === false) ? 30 : 90); it++) { const b2 = path.map(p => p.bank); for (let i = 0; i < M2; i++) path[i].bank = (b2[(i - 1 + M2) % M2] + 2 * b2[i] + b2[(i + 1) % M2]) / 4; } } }
/* the road surface across its width: flat, except the outside of a banked corner curving up into a wall (so = sideways offset from the centre line) */
function rallyRoadY(q, so, hw) { if (!q.bank) return q.y; const out = so * q.bside; return out <= 0 ? q.y : q.y + q.bank * hw * Math.pow(Math.min(out, hw * 1.25) / hw, 2); }

/* --- carve it into the ground --- */
function rallySmoothLand(Cdef, i0, i1, j0, j1) { const N = MAP.n, W = i1 - i0 + 1, Hh = j1 - j0 + 1, keep = new Uint8Array(W * Hh);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell; if (COURSES.some(C2 => C2 !== Cdef && C2.box && rallyDistC(C2, x, z) < RALLY.hw + 14) || (typeof inLot === 'function' && inLot(x, z))) keep[(j - j0) * W + (i - i0)] = 1; }
  let A = new Float32Array(W * Hh); for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) A[j * W + i] = HG[(j + j0) * (N + 1) + i + i0];
  const orig = A.slice(), r = 5;
  for (let pass = 0; pass < 4; pass++) { const T = new Float32Array(W * Hh); for (let j = 0; j < Hh; j++) { let acc = 0, n = 0; for (let i = -r; i < W + r; i++) { if (i + r < W) { acc += A[j * W + Math.min(W - 1, i + r)]; n++; } if (i - r - 1 >= 0) { acc -= A[j * W + i - r - 1]; n--; } if (i >= 0 && i < W) T[j * W + i] = acc / n; } }
    for (let i = 0; i < W; i++) { let acc = 0, n = 0; for (let j = -r; j < Hh + r; j++) { if (j + r < Hh) { acc += T[Math.min(Hh - 1, j + r) * W + i]; n++; } if (j - r - 1 >= 0) { acc -= T[(j - r - 1) * W + i]; n--; } if (j >= 0 && j < Hh) A[j * W + i] = acc / n; } } }
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = (j + j0) * (N + 1) + i + i0, e = Math.min(i, j, W - 1 - i, Hh - 1 - j) / 10, w = keep[j * W + i] ? 0 : clamp(e, 0, 1); HG[k] = lerp(orig[j * W + i], A[j * W + i], w); } }
function rallyGround() { RALLY.decks.length = 0; for (const C of COURSES) { rallyUse(C); RALLY.bridge = C.bridge; RALLY.mudS = C.mudS; RALLY.walls = []; rallyGroundOne(C); rallyStore(); } rallyPick(); }
function rallyGroundOne(Cdef) { Cdef.aiPlan = null; const path = RALLY.path = Cdef.build(), M = path.length, hw = RALLY.hw, hwS = hw + 1, kS = Cdef.kS ?? (Cdef.flat ? .22 : .75);
  RALLY.sLow = NaN; if (Cdef.bridge) { let best = 1e9; for (const p of path) if (p.s > RALLY.L * .3 && p.s < RALLY.L * .7) { const d = Math.hypot(p.x - RALLY.O[0], p.z - RALLY.O[1]); if (d < best) { best = d; RALLY.sLow = p.s; } } }
  /* where the start line is */
  { const st = Cdef.start; if (st.frac !== undefined) RALLY.startIdx = Math.round(RALLY.L * st.frac / 2) % M; else { let b = 1e9; path.forEach((p, i) => { const d = Math.hypot(p.x - st.at[0], p.z - st.at[1]); if (d < b) { b = d; RALLY.startIdx = i; } }); } }
  rallyProfile(path); if (Cdef.yFix) Cdef.yFix(path);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of path) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const pad = Cdef.pad || 40, N = MAP.n, c = MAP.cell, i0 = Math.max(1, Math.floor((x0 - pad + MAP.half) / c)), i1 = Math.min(N - 1, Math.ceil((x1 + pad + MAP.half) / c)), j0 = Math.max(1, Math.floor((z0 - pad + MAP.half) / c)), j1 = Math.min(N - 1, Math.ceil((z1 + pad + MAP.half) / c));
  if (Cdef.flat) rallySmoothLand(Cdef, i0, i1, j0, j1);   /* the speedway's landscape: rolled smooth before the road goes in */
  RALLY.gapMask = null; RALLY.box = { i0, i1, j0, j1 }; const W = i1 - i0 + 1, dg = RALLY.dgrid = new Float32Array(W * (j1 - j0 + 1)).fill(99);
  const lowZone = p => Cdef.bridge && rallyDs(p.s, RALLY.sLow) < 40;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = -MAP.half + i * c, z = -MAP.half + j * c, k = j * (N + 1) + i;
    let d1 = 1e9, q1 = null; for (const p of path) { const dx = p.x - x, dz = p.z - z, dd = dx * dx + dz * dz; if (dd < d1) { d1 = dd; q1 = p; } } d1 = Math.sqrt(d1); if (d1 > pad) continue;
    let d2 = 1e9, q2 = null; for (const p of path) { if (rallyDs(p.s, q1.s) < 60) continue; const dx = p.x - x, dz = p.z - z, dd = dx * dx + dz * dz; if (dd < d2) { d2 = dd; q2 = p; } } d2 = Math.sqrt(d2);
    dg[(j - j0) * W + (i - i0)] = Math.min(d1, d2);
    if (Cdef.gaps && d1 < hw + 6) { const L = Cdef.L || RALLY.L; for (const F of Cdef.gaps) { if (F.s0 === undefined) continue; let u = q1.s - F.s0; if (u < -L / 2) u += L; if (u > L / 2) u -= L; if (u > -8 && u < F.up + F.gap + F.dn + 8) { (RALLY.gapMask || (RALLY.gapMask = new Uint8Array(W * (j1 - j0 + 1))))[(j - j0) * W + (i - i0)] = 1; break; } } }   /* the jumps: kept out of the banking blur below, so their lips stay flat across */
    if (COURSES.some(C2 => C2 !== Cdef && C2.box && rallyDistC(C2, x, z) < hw + 3)) continue;   /* never touch a course that's already built */
    let h = HG[k]; const lim = d => Math.max(0, d - hwS) * kS, so1 = (x - q1.x) * q1.n[0] + (z - q1.z) * q1.n[1], y1 = rallyRoadY(q1, Math.sign(so1) * Math.min(Math.abs(so1), hwS), hw);
    if (d1 < hwS) h = rallyRoadY(q1, so1, hw) + (Cdef.gaps ? rallyGapH(Cdef, q1.s, so1) : 0); else { h = Math.min(h, y1 + lim(d1)); h = Math.max(h, y1 - lim(d1)); }
    if (q2 && d2 < hwS + 40 && d1 >= hwS && !(Cdef.bank && d1 < hw * 1.6 && d2 > hwS)) {   /* a banked wall is not cut down by a nearby part of the track */ if (d2 < hwS) h = Math.max(h, q2.y); h = Math.min(h, q2.y + lim(d2)); if (d2 < d1 + 1.5) h = Math.max(h, q2.y - lim(d2)); }
    for (const [d, q] of [[d1, q1], [d2, q2]]) if (q && lowZone(q) && d < hwS + .6) h = q.y;   // the cutting under the bridge
    const e = Math.min(d1, d2); if (e > pad - 6) h = lerp(h, HG[k], (e - (pad - 6)) / 6);
    HG[k] = h;
    const o = k * 4, onRoad = e < hw + .4, qn = d1 <= d2 ? q1 : q2, sg = Math.sign((x - qn.x) * qn.n[0] + (z - qn.z) * qn.n[1]) || 1;
    if (e < hw + 3) { const wide = hw > 6.35 && !Cdef.wood && !(typeof ISLAND !== 'undefined' && ISLAND) && S.roadPaintFix !== false, ef = wide ? e * 6.35 / hw : e;   /* a wide farm track: the distance is stored scaled to the road's width, so the paint reaches its real edge */ GR[o] = clamp(128 + sg * Math.min(ef, 10.5) * 12, 0, 255); GR[o + 1] = (typeof ISLAND !== 'undefined' && ISLAND && S.isleWideRoads !== false) || S.roadPaintFix !== false ? Math.min(hw, 6.35) * 40 : hw * 40;   /* the width is stored as a byte (40 per metre): past 6.4 m it wrapped round and painted a thin strip */ GR[o + 2] = 255; GR[o + 3] = 255;
      if (Cdef.wood) { GR[o] = clamp(128 + sg * Math.min(e, 20) * 6, 0, 255); GR[o + 2] = e < hw + .4 ? 128 : 0; } }   /* a built track: planks, and where they are across the road */
    if (onRoad) { GT[k] = 1; GF[o] = 255; GF[o + 1] = GF[o + 2] = GF[o + 3] = 0;
      /* a few muddy stretches with standing water: the truck ahead throws it at your windscreen */
      if (RALLY.mudS.some(([a, b]) => qn.s > a && qn.s < b)) { const m = fbm(x * .15 + 3, z * .15, 2), pw = fbm(x * .2 + 9, z * .2 + 4, 2);
        if (m > .4) { GT[k] = 2; GF[o + 1] = 255; } if (pw > .52) { GT[k] = 3; GF[o + 1] = 255; GF[o + 2] = 255; HG[k] -= .07; } } } else if (e < hw + 2.5) { GF[o] = Math.max(GF[o], 150); GF[o + 1] = GF[o + 2] = 0; } }
  /* the banked walls smoothed hard: the toe where the road starts to climb, the face, and the lip at the top all rounded off, many passes of
     a soft blur over the wall only (the middle of the road and the land beyond are left as they were), so a truck rides up and round on a
     smooth curve instead of a stack of flat 2 m facets with creases between them */
  if (Cdef.bank && (typeof S === 'undefined' || S.raceBermSmooth !== false)) { const H = MAP.n + 1, wt = new Float32Array(W * (j1 - j0 + 1)), tmp = new Float32Array(W * (j1 - j0 + 1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const g = (j - j0) * W + (i - i0), d = dg[g]; wt[g] = smooth(clamp((d - hw * .1) / (hw * .3), 0, 1)) * (1 - smooth(clamp((d - (hw * 1.35 + 4)) / 8, 0, 1))); if (RALLY.gapMask && RALLY.gapMask[g] && S.raceFlatJumps !== false) wt[g] = 0; }
    for (let pass = 0; pass < (Cdef.slick ? 22 : 8); pass++) { for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const g = (j - j0) * W + (i - i0), k = j * H + i; if (wt[g] <= 0) { tmp[g] = HG[k]; continue; }
        const b = (HG[k - H - 1] + HG[k - H + 1] + HG[k + H - 1] + HG[k + H + 1] + 2 * (HG[k - 1] + HG[k + 1] + HG[k - H] + HG[k + H]) + 4 * HG[k]) / 16; tmp[g] = HG[k] + (b - HG[k]) * wt[g]; }
      for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const g = (j - j0) * W + (i - i0); if (wt[g] > 0) HG[j * H + i] = tmp[g]; } } }
  /* rock on the steep banks */
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * (N + 1) + i, sx = HG[k + 1] - HG[k - 1], sz = HG[k + N + 1] - HG[k - N - 1], sl = Math.hypot(sx, sz) / (2 * c);
    const wall = Cdef.bank && dg[(j - j0) * W + (i - i0)] < hw + 9;   /* a banked wall stays dirt, not rock */
    GSL[k] = wall ? 0 : clamp((sl - .45) * 3, 0, 1) * 255; if (sl > .7 && GT[k] !== 1 && !wall) GT[k] = 5; else if (GT[k] === 5 && (sl < .5 || wall)) GT[k] = 0; }
  if (Cdef.bridge) rallyBridge(); }
function rallyDist(x, z) { let m = 99; for (const C of COURSES) m = Math.min(m, rallyDistC(C, x, z)); return m; }
function rallyDistC(C, x, z) { const B = C.box; if (!B) return 99; const i = Math.round((x + MAP.half) / MAP.cell), j = Math.round((z + MAP.half) / MAP.cell); if (i < B.i0 || i > B.i1 || j < B.j0 || j > B.j1) return 99; return C.dgrid[(j - B.j0) * (B.i1 - B.i0 + 1) + (i - B.i0)]; }
function rallyNearest(x, z, from, span) { const P = RALLY.path, M = P.length; let best = 1e9, bi = 0; if (from === undefined) { for (let i = 0; i < M; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < best) { best = d; bi = i; } } }
  else for (let k = -span; k <= span; k++) { const i = (from + k + M) % M, d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < best) { best = d; bi = i; } } return [bi, Math.sqrt(best)]; }

/* --- the bridge: a deck you drive on, parapets, and retaining walls down the cutting --- */
function rallyBridge() { const P = RALLY.path, M = P.length, hw = RALLY.hw, hwS = hw + 1, low = P.filter(p => rallyDs(p.s, RALLY.sLow) < 45);
  const dLow = p => { let b = 1e9; for (const q of low) b = Math.min(b, Math.hypot(q.x - p.x, q.z - p.z) - 0); return b; };
  /* the span: wherever the upper road is over the cutting (checked across its whole width, with room to spare) */
  const p0 = P[0], u = p0.t, v = p0.n; let hl = 0; for (let la = -30; la <= 30; la += .5) for (let lw = -hw - 2.6; lw <= hw + 2.6; lw += 1) { const q = { x: p0.x + u[0] * la + v[0] * lw, z: p0.z + u[1] * la + v[1] * lw }; if (dLow(q) < hwS + 3.4) hl = Math.max(hl, Math.abs(la)); }
  hl += .6; const ya = rallyYAt(-hl), yb = rallyYAt(hl);
  const D = { c: [p0.x, p0.z], u, v, hl, hw: hw + 2.6,   /* wide: room either side of the road, so a truck running wide isn't scraping the parapet */ y0: (ya + yb) / 2, slope: (yb - ya) / (2 * hl) }; D.n = V.norm([-u[0] * D.slope, 1, -u[1] * D.slope]); D.prof = 1;
  RALLY.decks.push(D);
  /* the ground under the deck is kept just below it, so no lumps of earth show through the bridge's road */
  { const N = MAP.n, c = MAP.cell, r = Math.hypot(hl, D.hw) + 2; for (let j = Math.floor((D.c[1] - r + MAP.half) / c); j <= Math.ceil((D.c[1] + r + MAP.half) / c); j++) for (let i = Math.floor((D.c[0] - r + MAP.half) / c); i <= Math.ceil((D.c[0] + r + MAP.half) / c); i++) {
      if (i < 0 || j < 0 || i > N || j > N) continue; const x = -MAP.half + i * c, z = -MAP.half + j * c, t = rallyDeckTop(x, z); if (t === null) continue; const k = j * (N + 1) + i; if (HG[k] > t - .25) HG[k] = t - .25; } }
  /* parapets: solid, so you can't drop off the bridge (in short pieces that follow the slope) */
  /* parapets: knee-high, only along the deck itself (none hanging off the ends over the approach road) */
  for (const sd of [-1, 1]) for (let la = -hl; la < hl - .5; la += 2) { const m = Math.min(la + 1, hl - 1), cx = D.c[0] + u[0] * m + v[0] * sd * (D.hw + .15), cz = D.c[1] + u[1] * m + v[1] * sd * (D.hw + .15); STATIC_BOXES.push({ c: [cx, rallyYAt(m) + .45, cz], h: [1.05, .45, .18], yaw: -Math.atan2(u[1], u[0]), rally: 1 }); }
  /* retaining walls either side of the cutting, as tall as the bank behind them */
  const walls = RALLY.walls = []; for (const sd of [-1, 1]) for (const p of low) { const ox = p.x + p.n[0] * sd * (hwS + 1.6), oz = p.z + p.n[1] * sd * (hwS + 1.6), g = _gH0(ox, oz), top = Math.max(g, rallyDeckTop(ox, oz) ?? -1e9);
    if (top - p.y > .5) walls.push({ p, sd, top: top - .03 }); }
  for (const w of walls) { const p = w.p, o = hwS + .45, cx = p.x + p.n[0] * w.sd * o, cz = p.z + p.n[1] * w.sd * o;
    /* a wall under the deck stops just below it (its top was poking up through the bridge's road at the edge) */ let top = w.top; for (const a of [-1.1, 0, 1.1]) { const dt = rallyDeckTop(cx + p.t[0] * a, cz + p.t[1] * a); if (dt !== null) top = Math.min(top, dt - .3); } w.top = top; const h = (top - p.y) / 2; if (h < .2) { w.skip = 1; continue; } STATIC_BOXES.push({ c: [cx, p.y + h, cz], h: [1.1, h, .3], yaw: -Math.atan2(p.t[1], p.t[0]), rally: 1 }); } }
function rallyYAt(sd) { const P = RALLY.path, M = P.length, f = ((sd / 2) % M + M) % M, i = Math.floor(f), t = f - i; return P[i].y * (1 - t) + P[(i + 1) % M].y * t; }
/* the deck's surface: the road's own height profile carried straight across (so where the road meets the bridge there's no step and no
   kink) */
function rallyDeckTop(x, z) { for (const D of RALLY.decks) { const dx = x - D.c[0], dz = z - D.c[1], la = dx * D.u[0] + dz * D.u[1], lw = dx * D.v[0] + dz * D.v[1]; if (Math.abs(la) <= D.hl && Math.abs(lw) <= D.hw) {
      let y = D.prof ? rallyYAt(la) : D.y0 + la * D.slope;
      /* the ends meet the ground you drive on from, all the way across: over the last 3 m the deck ramps to the height of the ground just
         beyond its end at that same spot (on the road that's the same height; on the verge beside it, no step up or down onto the bridge) */
      const e = D.hl - Math.abs(la); if (D.prof && e < 3) { const sg = Math.sign(la) || 1, gx = D.c[0] + D.u[0] * sg * (D.hl + .6) + D.v[0] * lw, gz = D.c[1] + D.u[1] * sg * (D.hl + .6) + D.v[1] * lw, g = _gH0(gx, gz) + (Math.abs(la) - D.hl - .6) * 0 , ye = rallyYAt(sg * D.hl);
        if (Math.abs(g - ye) < 2.5) y += (g - ye) * (1 - smooth(e / 3)); }
      return y; } } return null; }
function rallyDeckN(x, z) { const D = RALLY.decks[0], e = .5, a = rallyDeckTop(x - e, z), b = rallyDeckTop(x + e, z), c = rallyDeckTop(x, z - e), d = rallyDeckTop(x, z + e); if (a === null || b === null || c === null || d === null) return D.n; return V.norm([a - b, 2 * e, c - d]); }
/* ground queries that know about the deck: anything at deck height (or a little under it) is on the bridge */
function rallyDeckAt(x, z, y) { if (y === undefined || !RALLY.decks.length) return null; const t = rallyDeckTop(x, z); return t !== null && y > t - 1.2 ? t : null; }
{ const gH = groundH, gN = groundN, gT = groundType;
  groundH = (x, z, y) => { const t = rallyDeckAt(x, z, y); return t !== null ? t : gH(x, z); };   /* on the bridge it's the bridge's surface alone: the lumpy ground of the cutting's rim under its ends no longer pokes up through it */
  groundN = (x, z, y) => rallyDeckAt(x, z, y) !== null ? rallyDeckN(x, z) : gN(x, z);
  groundType = (x, z, y) => rallyDeckAt(x, z, y) !== null ? 6 : gT(x, z); }
{ const bG = buildGround; buildGround = function () { for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].rally) STATIC_BOXES.splice(i, 1); bG(); rallyGround(); }; }

/* --- trees: cleared back from the course, then woods along it in clumps with gaps --- */
{ const pT = placeTrees; placeTrees = function () { pT(); const hw = RALLY.hw;
    for (let i = TREES.length - 1; i >= 0; i--) if (rallyDist(TREES[i].x, TREES[i].z) < hw + 7) TREES.splice(i, 1);
    const R = rng(9090), near = (x, z) => { for (let k = TREES.length - 1; k >= Math.max(0, TREES.length - 40); k--) if (Math.hypot(TREES[k].x - x, TREES[k].z - z) < 3.6) return true; return false; };
    for (const Cc of COURSES) { rallyUse(Cc); const P = RALLY.path, stS = P[RALLY.startIdx].s;
    for (const p of P) { if ((RALLY.bridge && (rallyDs(p.s, 0) < 30 || rallyDs(p.s, RALLY.sLow) < 30)) || rallyDs(p.s, stS) < 20) continue;
      for (const sd of [-1, 1]) { const dens = fbm(p.s * .012 + (sd > 0 ? 0 : 50), 3.3, 2); if (dens < .48) continue;
        for (let t = 0; t < 2; t++) { if (R() > (dens - .45) * 2.2) continue; const o = hw + 8 + R() * 22 * (dens + .2), x = p.x + p.n[0] * sd * o + (R() - .5) * 3, z = p.z + p.n[1] * sd * o + (R() - .5) * 3;
          if (rallyDist(x, z) < hw + 7 || near(x, z) || Math.abs(x) > 465 || Math.abs(z) > 465 || PLACES.some(Pl => Math.hypot(x - Pl.at[0], z - Pl.at[1]) < 24) || inStripClearing(x, z)) continue;
          TREES.push({ x, z, kind: z < 40 || R() < .25 ? 'forest' : 'apple', s: .9 + R() * .7, seed: Math.floor(R() * 1e6), y: groundH(x, z), r: .25 }); } } }
    } rallyPick();
    for (const T of TREES) { T.y = groundH(T.x, T.z); T.r = .18 * T.s + .05; } }; }

/* --- what you see: the bridge, walls, start gate, tape, chevron boards, hay bales and the crowd --- */
/* a chevron board and a hay bale, drawn into a model builder (the course model, or their own when they can be knocked down: breakables.js) */
function rallyChevron(b, c) { const { x, z, y, yaw, n, t, sd } = c, box = (cc, h, col, mat, yw) => { const q = Q.axis([0, 1, 0], yw || 0); mbBox(b, cc, h, col, mat, null, p => Q.rot(q, p)); };
  for (const e of [-.42, .42]) box([x - n[0] * sd * e, y + .6, z - n[1] * sd * e], [.04, .6, .04], [70, 70, 70], 10, yaw);
  box([x, y + 1.45, z], [.03, .38, .55], [26, 26, 28], 10, yaw);
  const dirIn = [n[0] * -sd, 0, n[1] * -sd];   /* the arrow points across the board towards the inside of the bend */
  for (const f of [-1, 1]) for (const off of [-.2, .2]) { const P0 = (hh, vv) => [x + dirIn[0] * hh + t[0] * f * .05, y + 1.45 + vv, z + dirIn[2] * hh + t[1] * f * .05];
    mbPrism(b, P0(off - .13, .22), P0(off + .1, 0), .045, .045, [244, 240, 226], 10, 4); mbPrism(b, P0(off - .13, -.22), P0(off + .1, 0), .045, .045, [244, 240, 226], 10, 4); } }
function rallyBale(b, c) { const q = Q.axis([0, 1, 0], c.yaw); mbBox(b, [c.x, c.y + .45, c.z], [.6, .45, .6], [255, 255, 255], 10, { px: 'hay', nx: 'hay', py: 'hay', ny: 'hay', pz: 'hay', nz: 'hay' }, p => Q.rot(q, p)); }
/* one model per course; only the course you are racing is drawn */
function rallyMesh() { const by = {}; for (const k in RALLY_BOARDS) delete RALLY_BOARDS[k]; MB_FLAT = typeof RACE !== 'undefined'; try { for (const C of COURSES) { const b = MB(); rallyUse(C); rallyMeshOne(b); by[C.name] = mbFinishChunked(b); } } finally { MB_FLAT = false; } rallyPick(); MESH.rallyBy = by; return by[RALLY.course.name]; }
function rallyMeshOne(b) { const P = RALLY.path, M = P.length, hw = RALLY.hw, R = rng(5150), D = RALLY.bridge ? RALLY.decks[0] : null;
  const yawOf = t => -Math.atan2(t[1], t[0]), rotY = yaw => { const q = Q.axis([0, 1, 0], yaw); return p => Q.rot(q, p); };
  const box = (c, h, col, mat, yaw, pitch) => { const q = pitch ? Q.mul(Q.axis([0, 1, 0], yaw), Q.axis([0, 0, 1], pitch)) : Q.axis([0, 1, 0], yaw || 0); mbBox(b, c, h, col, mat, null, p => Q.rot(q, p)); };
  const CON = [150, 146, 138], CON2 = [128, 124, 118];
  /* the bridge deck, its beams and parapets */
  if (D && typeof bridgeBuild !== 'function') { const yaw = yawOf(D.u), th = Math.atan(D.slope), ctr = [D.c[0], D.y0, D.c[1]];
    box([ctr[0], ctr[1] - .3, ctr[2]], [D.hl + .4, .3, D.hw + .4], CON, 10, yaw, th);
    for (const o of [-D.hw + 1, 0, D.hw - 1]) box([ctr[0] + D.v[0] * o, ctr[1] - .95, ctr[2] + D.v[1] * o], [D.hl + .3, .35, .3], CON2, 10, yaw, th);
    for (const sd of [-1, 1]) { const o = D.hw + .15; box([ctr[0] + D.v[0] * sd * o, ctr[1] + .5, ctr[2] + D.v[1] * sd * o], [D.hl + 3, .5, .18], CON, 10, yaw, th);
      box([ctr[0] + D.v[0] * sd * o, ctr[1] + 1.03, ctr[2] + D.v[1] * sd * o], [D.hl + 3, .04, .22], [196, 60, 40], 10, yaw, th);
} }
  /* retaining walls down the cutting */
  if (typeof bridgeBuild !== 'function') for (const w of RALLY.walls) { if (w.skip) continue; const p = w.p, o = hw + 1 + .45, cx = p.x + p.n[0] * w.sd * o, cz = p.z + p.n[1] * w.sd * o, h = (w.top - p.y) / 2 + .3; box([cx, p.y - .3 + h, cz], [1.05, h, .3], (Math.floor(p.s / 2) % 2) ? CON : CON2, 10, yawOf(p.t)); }
  /* start / finish: chequered line across the road and a gate with a banner */
  { const i0 = RALLY.startIdx, p = P[i0], yaw = yawOf(p.t), y = p.y;
    for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 11; c2++) { const o = -hw + (c2 + .5) * (2 * hw / 11), a = (r - .5) * .9; box([p.x + p.n[0] * o + p.t[0] * a, y + .03, p.z + p.n[1] * o + p.t[1] * a], [.45, .03, hw / 11], (r + c2) % 2 ? [30, 30, 32] : [236, 236, 230], 10, yaw); }
    for (const sd of [-1, 1]) { const o = hw + 1.6; box([p.x + p.n[0] * sd * o, y + 2.9, p.z + p.n[1] * sd * o], [.2, 2.9, .2], [60, 60, 64], 10, yaw); /* the gate posts are only for show: nothing to hit */ }
    box([p.x, y + 5.3, p.z], [.12, .55, hw + 1.8], [210, 40, 32], 10, yaw);
    for (const f of [-1, 1]) blockText(b, 'START FINISH', [p.x + p.t[0] * f * .14, y + 5.3, p.z + p.t[1] * f * .14], [p.n[0] * -f, 0, p.n[1] * -f], [0, 1, 0], [p.t[0] * f, 0, p.t[1] * f], .14, .04, [250, 246, 236], 10, 1.4);
    /* the event sponsor's board on top of the gate, both faces */
    for (const f of [-1, 1]) lkBowtieLogo(b, [p.x + p.t[0] * f * .02, y + 6.6, p.z + p.t[1] * f * .02], [p.n[0] * -f, 0, p.n[1] * -f], [0, 1, 0], [p.t[0] * f, 0, p.t[1] * f], 1.3);
    for (const sd of [-1, 1]) box([p.x + p.n[0] * sd * .6, y + 5.95, p.z + p.n[1] * sd * .6], [.05, .12, .05], [60, 60, 64], 10, yaw);
  }
  rallyEventDress(b, box, yawOf);
  /* bends: chevron boards on the outside, tape and the crowd behind it, hay bales on the inside */
  const fans = [], pal = [[200, 60, 50], [60, 90, 170], [230, 190, 60], [60, 140, 80], [220, 220, 214], [40, 40, 44], [230, 120, 40], [120, 70, 150]];
  for (let i = 0; i < M; i += 1) { const p = P[i], bend = Math.abs(p.k) > 1 / 170, nearX = RALLY.bridge && (rallyDs(p.s, 0) < 28 || rallyDs(p.s, RALLY.sLow) < 28);
    if (bend && !nearX && i % 10 === 0) { const sd = -Math.sign(p.k), o = hw + 2.2, x = p.x + p.n[0] * sd * o, z = p.z + p.n[1] * sd * o, y = groundH(x, z); (RALLY.props = RALLY.props || []).push([x, z]);   /* chevron board: black, white arrow pointing into the bend */
      const chev = { kind: 'chev', x, z, y, yaw: yawOf(p.t), n: [p.n[0], p.n[1]], t: [p.t[0], p.t[1]], sd }; if (!(typeof brkTake === 'function' && brkTake(chev))) rallyChevron(b, chev); }
    /* crowds gather on the bends, by the jumps and around the bridge */
    const want = (bend ? .55 : .12) + (p.jump ? .5 : 0) + (RALLY.bridge && rallyDs(p.s, 0) < 70 && !nearX ? .4 : 0) + (rallyDs(p.s, P[RALLY.startIdx].s) < 40 ? .7 : 0);
    if (i % 3 === 0 && !nearX) for (const sd of [-1, 1]) { const zone = fbm(p.s * .02 + sd * 7, 1.7, 2); if (zone < .5 - want * .25) continue;
      p.tape = p.tape || {}; p.tape[sd] = true;
      for (let n = 0; n < 2; n++) if (R() < want * .9) fans.push({ p, sd, o: hw + 5.2 + R() * 3.5, a: (R() - .5) * 5 }); } }
  /* tape on posts wherever there are people */
  for (let i = 0; i < M; i += 2) { const p = P[i], q = P[(i + 2) % M]; for (const sd of [-1, 1]) { if (!(p.tape && p.tape[sd]) && !(q.tape && q.tape[sd]) && !(P[(i + 1) % M].tape && P[(i + 1) % M].tape[sd])) continue;
      const o = hw + 3.6, a = [p.x + p.n[0] * sd * o, 0, p.z + p.n[1] * sd * o], c2 = [q.x + q.n[0] * sd * o, 0, q.z + q.n[1] * sd * o]; a[1] = groundH(a[0], a[2]); c2[1] = groundH(c2[0], c2[2]);
      const tapeStart=b.p.length;
      if (i % 4 === 0) box([a[0], a[1] + .5, a[2]], [.03, .5, .03], [210, 210, 200], 10, 0);
      mbPrism(b, [a[0], a[1] + .92, a[2]], [c2[0], c2[1] + .92, c2[2]], .03, .03, (i / 2) % 2 ? [230, 50, 40] : [240, 240, 232], 10, 4);
      const length=Math.hypot(c2[0]-a[0],c2[2]-a[2]) || 1;
      brkRange(b,tapeStart,{kind:'tape',x:(a[0]+c2[0])/2,y:(a[1]+c2[1])/2,z:(a[2]+c2[2])/2,
        height:1,half:length/2,axis:[(c2[0]-a[0])/length,0,(c2[2]-a[2])/length]}); } }
  /* hay bales on the inside of the tightest bits, to clip */
  for (let i = 0; i < M; i += 1) { const p = P[i]; if (Math.abs(p.k) < 1 / 110 || i % 14 !== 0 || (RALLY.bridge && (rallyDs(p.s, 0) < 40 || rallyDs(p.s, RALLY.sLow) < 40))) continue; const sd = Math.sign(p.k);
    for (let n = -1; n <= 1; n++) { const o = hw + 1.4, x = p.x + p.n[0] * sd * o + p.t[0] * n * 1.3, z = p.z + p.n[1] * sd * o + p.t[1] * n * 1.3, y = groundH(x, z); const bale = { kind: 'bale', x, z, y, yaw: yawOf(p.t) }; if (typeof brkTake === 'function' && brkTake(bale)) continue; rallyBale(b, bale); addObst({ x, z, y, r: .7, h: .9 }); } }
  /* the crowd: little blocky people facing the road, some cheering */
  RALLY.props = (RALLY.props || []);   /* where the spectators and boards stand, so a camera can be put where none of them is in its way */
  for (const F of fans) { const start = b.p.length; const p = F.p, x = p.x + p.n[0] * F.sd * F.o + p.t[0] * F.a, z = p.z + p.n[1] * F.sd * F.o + p.t[1] * F.a, y = groundH(x, z), _pp = RALLY.props.push([x, z]) + (RALLY.crowd = RALLY.crowd || []).push([x, z, .5, RALLY.course && RALLY.course.id]), face = Math.atan2(p.n[1] * F.sd, -p.n[0] * F.sd) + (R() - .5) * .8;
    const shirt = pal[Math.floor(R() * pal.length)], pants = R() < .5 ? [52, 58, 80] : [70, 62, 52], skin = R() < .5 ? [214, 170, 130] : R() < .5 ? [150, 105, 75] : [96, 68, 50], sc = .9 + R() * .2, pose = R();
    const q = Q.axis([0, 1, 0], face), L = (lp, hh, col) => mbBox(b, V.add([x, y, z], Q.rot(q, lp.map(v => v * sc))), hh.map(v => v * sc), col, 10, null, pp => Q.rot(q, pp));
    L([0, .42, -.11], [.07, .42, .07], pants); L([0, .42, .11], [.07, .42, .07], pants); L([0, 1.12, 0], [.1, .3, .19], shirt); L([0, 1.58, 0], [.11, .13, .1], skin);
    if (R() < .3) L([0, 1.73, 0], [.13, .04, .12], pal[Math.floor(R() * pal.length)]);   // a cap
    for (const s2 of [-1, 1]) { const up = pose < .35 || (pose < .55 && s2 > 0); if (up) L([0, 1.62, s2 * .27], [.05, .26, .05], shirt); else L([0, 1.12, s2 * .26], [.05, .28, .05], shirt); }
    brkRange(b,start,{kind:"fan",x,y,z,height:1.8}); }
  /* every other course gets a grandstand by the start line: the same concrete steps and fans, 60 m of them on one side */
  if (!RALLY.course.stands && S.startStands !== false) { const SG = [[176, 172, 164], [156, 152, 146]], s0 = P[RALLY.startIdx].s;
    /* clear of every other bit of road: which side of the start has room */
    const clear = (x, z) => { for (let j = 0; j < M; j += 3) { const d = Math.hypot(P[j].x - x, P[j].z - z); if (d < hw + 3.5) return false; } return true; };
    const p0 = P[RALLY.startIdx], room = sd => [12, 16, 20].every(o => clear(p0.x + p0.n[0] * sd * o + p0.t[0] * 20, p0.z + p0.n[1] * sd * o + p0.t[1] * 20) && clear(p0.x + p0.n[0] * sd * o - p0.t[0] * 20, p0.z + p0.n[1] * sd * o - p0.t[1] * 20)), sd = room(1) ? 1 : -1;
    for (let i = 0; i < M; i += 2) { const p = P[i], q = P[(i + 2) % M], ds = rallyDs(p.s, s0); if (ds > 34 || ds < 6 || Math.abs(p.k) > 1 / 120 || (RALLY.bridge && (rallyDs(p.s, 0) < 40 || rallyDs(p.s, RALLY.sLow) < 40))) continue; const yaw = yawOf(p.t);
      if (!clear((p.x + q.x) / 2 + p.n[0] * sd * (hw + 12), (p.z + q.z) / 2 + p.n[1] * sd * (hw + 12))) continue;
      const start=b.p.length, rows=[];
      for (let t = 0; t < 5; t++) { const o = hw + 7.5 + t * 1.1, x = (p.x + q.x) / 2 + p.n[0] * sd * o, z = (p.z + q.z) / 2 + p.n[1] * sd * o, g = groundH(x, z), hh = .3 + t * .28;
        if (t < 2) for (const f of [-1.1, 1.1]) (RALLY.crowd = RALLY.crowd || []).push([x + p.t[0] * f, z + p.t[1] * f, .7, RALLY.course && RALLY.course.id]);
        rows.push({x,z,y:g,height:hh*2});
        RALLY.props.push([x, z]); box([x, g + hh, z], [2.15, hh, .56], SG[t % 2], 10, yaw);
        for (let f = -1; f <= 1; f += 2) if (R() < .72) { const fx = x + p.t[0] * f * .9, fz = z + p.t[1] * f * .9, fy = g + hh * 2, shirt = pal[Math.floor(R() * pal.length)], skin = R() < .5 ? [214, 170, 130] : R() < .5 ? [150, 105, 75] : [96, 68, 50], stand = R() < .35;
          const qy = Q.axis([0, 1, 0], Math.atan2(p.n[1] * sd, -p.n[0] * sd)), L = (lp, h2, col) => mbBox(b, V.add([fx, fy, fz], Q.rot(qy, lp)), h2, col, 10, null, pp => Q.rot(qy, pp));
          L([0, stand ? .4 : .2, 0], [.09, stand ? .4 : .2, .17], [52, 58, 80]); const by = stand ? 1.05 : .75; L([0, by, 0], [.1, .27, .19], shirt); L([0, by + .42, 0], [.11, .13, .1], skin);
          if (stand) for (const s2 of [-1, 1]) L([0, by + .5, s2 * .26], [.05, .24, .05], shirt); } }
      brkRange(b,start,{...rows[2],kind:"stand",rows,axis:[p.t[0],0,p.t[1]],half:2.15}); } }
  /* grandstands all round the outside (the oval): five concrete steps rising away from the track, packed with fans, some on their feet */
  if (RALLY.course.stands) { let cx = 0, cz = 0; for (const p of P) { cx += p.x; cz += p.z; } cx /= M; cz /= M; const SG = [[176, 172, 164], [156, 152, 146]];
    for (let i = 0; i < M; i += 2) { const p = P[i], q = P[(i + 2) % M], sd = Math.hypot(p.x + p.n[0] - cx, p.z + p.n[1] - cz) > Math.hypot(p.x - p.n[0] - cx, p.z - p.n[1] - cz) ? 1 : -1, yaw = yawOf(p.t);
      if (rallyDs(p.s, P[RALLY.startIdx].s) < 8) continue;   /* a gap at the start line */
      const start = b.p.length, rows = [];
      for (let t = 0; t < 5; t++) { const o = hw + 7.5 + t * 1.1, x = (p.x + q.x) / 2 + p.n[0] * sd * o, z = (p.z + q.z) / 2 + p.n[1] * sd * o, g = groundH(x, z), hh = .3 + t * .28; if (t < 2) for (const f of [-1.1, 1.1]) (RALLY.crowd = RALLY.crowd || []).push([x + p.t[0] * f, z + p.t[1] * f, .7, RALLY.course && RALLY.course.id]);
        rows.push({x,z,y:g,height:hh*2});
        box([x, g + hh, z], [2.15, hh, .56], SG[t % 2], 10, yaw);
        for (let f = -1; f <= 1; f += 2) if (R() < .72) { const fx = x + p.t[0] * f * .9, fz = z + p.t[1] * f * .9, fy = g + hh * 2, shirt = pal[Math.floor(R() * pal.length)], skin = R() < .5 ? [214, 170, 130] : R() < .5 ? [150, 105, 75] : [96, 68, 50], stand = R() < .35;
          const qy = Q.axis([0, 1, 0], Math.atan2(p.n[1] * sd, -p.n[0] * sd)), L = (lp, h2, col) => mbBox(b, V.add([fx, fy, fz], Q.rot(qy, lp)), h2, col, 10, null, pp => Q.rot(qy, pp));
          L([0, stand ? .4 : .2, 0], [.09, stand ? .4 : .2, .17], [52, 58, 80]); const by = stand ? 1.05 : .75; L([0, by, 0], [.1, .27, .19], shirt); L([0, by + .42, 0], [.11, .13, .1], skin);
          if (stand) for (const s2 of [-1, 1]) L([0, by + .5, s2 * .26], [.05, .24, .05], shirt); } }
      brkRange(b,start,{...rows[2],kind:"stand",rows,axis:[p.t[0],0,p.t[1]],half:2.15});
      if (i % 4 === 0 && typeof RACE === 'undefined') { const o = hw + 9.5, x = p.x + p.n[0] * sd * o, z = p.z + p.n[1] * sd * o; addObst({ x, z, y: groundH(x, z), r: 3, h: 3 }); } } }   /* (an unseen post behind the crowd: not in the racing game, where it was an invisible wall off the course) */
  }

/* --- racing it: start line, countdown, laps, best times, wrong-way warning --- */
function rallyDir() { return (S.rallyDir || 'Forward') === 'Reverse' ? -1 : 1; }
function rallyStartPose(back) { const P = RALLY.path, M = P.length, d = rallyDir(), i = (RALLY.startIdx - d * Math.round(back / 2) + M * 4) % M, p = P[i], t = [p.t[0] * d, p.t[1] * d]; return { p, i, yaw: Math.atan2(-t[1], t[0]) }; }
function rallyGoto() { rallyPick(); if (DRIVE.plane || DRIVE.hoe) { DRIVE.plane = DRIVE.hoe = false; } if (TRAILER.hitched) { TRAILER.hitched = false; trailerRampsSync(); }
  const s = rallyStartPose(14); placeTruck(s.p.x, s.p.z, s.yaw); CAM.oyaw = 0; say('Rally course. ' + (rallyDir() > 0 ? 'Forward' : 'Reverse') + ' direction: follow the chevrons and the crowd.', 3); }
/* the starting grid: two by two, the player at the back so there's someone to catch */
function rallyGrid(n) { const out = []; for (let k = 0; k < n; k++) { const row = Math.floor(k / 2), side = n === 1 ? 0 : (k % 2 ? 2.6 : -2.6); out.push({ back: 14 + row * 9, side }); } return out; }
function startRallyRace() { rallyGoto(); const laps = +(S.rallyLaps || 3), d = rallyDir(), nAI = S.aiOn === false ? 0 : clamp(+(S.aiCount || 1), 0, 7), grid = rallyGrid(nAI + 1);
  /* the teaching first race: you alone on the line, the others strung out up the road ahead for you to hunt down */
  const teach = !!RALLY.teachNext; RALLY.teachNext = false; if (teach) for (let k = 0; k < nAI; k++) grid[k] = { back: 14 - 26 * (nAI - k), side: k % 2 ? 2.6 : -2.6 }; if (teach) grid[nAI] = { back: 14, side: 0 };
  aiClear(); const at = (g) => { const sp = rallyStartPose(g.back), p = sp.p; return { x: p.x + p.n[0] * g.side * d, z: p.z + p.n[1] * g.side * d, yaw: sp.yaw, i: sp.i }; };
  for (let k = 0; k < nAI; k++) { const g = grid[k], q = at(g), A = makeAI(q.x, q.z, q.yaw, k); Object.assign(A, { idx: q.i, prog: -g.back }); AIS.push(A); }
  const gp = grid[nAI], q = at(gp); placeTruck(q.x, q.z, q.yaw);
  TRUCK.park = true; RALLY.race = { st: 'count', t: 4.2, laps, lap: 1, prog: -gp.back, idx: q.i, lapStart: 0, clock: 0, laps_t: [], wrongT: 0, off: false, ai: nAI > 0, n: nAI + 1, sector: 0, secStart: 0, said: -1, pos: nAI + 1, posT: 0, banner: null, teach };
  announce('Get ready!'); }
/* the AI on its own: you sit out by the start and the camera follows the leader, so you can watch its line and see how fast it gets */
function startAiPractice() { const n = S.aiOn === false ? 1 : clamp(+(S.aiCount || 1), 1, 7); if (S.aiOn === false) setS('aiOn', true); startRallyRace(); const R = RALLY.race; R.spectate = true; R.pos = 0;
  const p = RALLY.path[RALLY.startIdx]; placeTruck(p.x + p.n[0] * (RALLY.hw + 14), p.z + p.n[1] * (RALLY.hw + 14), 0); TRUCK.park = true; say('AI practice: the camera follows the leader. Stop the race to get back in.', 3); }
/* everyone's best times on this course */
function rallyRecords() { const C = RALLY.course, out = [];
  for (const d of [1, -1]) { const pre = C.id !== 'eight' ? C.id + '_' : '', you = store.get('rallyBest_' + pre + d, 0), ai = store.get('aiBest_' + C.id + '_' + d, 0), tot = store.get('rallyBest_' + pre + d + '_total3', 0);
    out.push(`<b>${d > 0 ? 'Forward' : 'Reverse'}</b>: your best lap ${you ? fmtT(you) : '—'} · AI best lap ${ai ? fmtT(ai) : '—'}${tot ? ` · your best 3 laps ${fmtT(tot)}` : ''}`); }
  say(`<b>${C.name}</b><br>` + out.join('<br>'), 7); }
function stopRallyRace() { TRUCK.hold = false; TRUCK.frozen = false; RALLY.race = null; aiClear(); rallyBoard(null); const el = document.getElementById('rallyhud'); if (el) el.style.display = 'none'; }
const fmtT = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'], ORDS = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
/* the race announcer: a different voice from the co-driver, loud and arcadey. Swap announce() for recorded clips later. */
function announce(text) { if (!window.speechSynthesis || S.announcer === false) return; const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; u.pitch = 1.45; u.volume = 1;
  const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)), co = vs.find(v => /male|david|daniel|fred|alex/i.test(v.name)), pick = vs.find(v => v !== co && /male|guy|tom|mark|aaron|arthur|rishi/i.test(v.name)) || vs[vs.length - 1]; if (pick) u.voice = pick;
  if (typeof CODRIVER !== 'undefined' && CODRIVER.speaking) speechSynthesis.cancel(); speechSynthesis.speak(u); if (typeof auTone === 'function') auTone(523, 1046, .12, .06 * ((S.vol ?? 100) / 100), 'square'); }
function rallyBanner(R, text, col, sec) { R.banner = { text, col: col || '#ffe24a', t: sec || 2.2, T: sec || 2.2 }; }
/* where everyone stands: finished first by finishing time, the rest by how far round they are */
function rallyStandings(R) { const all = [...(R.spectate ? [] : [{ me: true, prog: R.prog, fin: R.st === 'done' ? R.finishClock : 0 }]), ...AIS.map(A => ({ A, prog: A.prog, fin: A.done ? A.finish : 0 }))];
  all.sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog); return all; }
function rallyTick(dt) { const R = RALLY.race; let el = document.getElementById('rallyhud');
  if (!el) { el = document.createElement('div'); el.id = 'rallyhud'; el.style.cssText = 'position:fixed;top:54px;left:50%;transform:translateX(-50%);font:bold 16px ui-monospace,monospace;color:#fff;text-shadow:0 2px 3px #000;pointer-events:none;z-index:6;text-align:center;display:none'; document.body.append(el); }
  rallyStartButton(R);
  if (!R) return; el.style.display = 'block'; const P = RALLY.path, M = P.length, L = (RALLY.course && RALLY.course.path === P && RALLY.course.L) || RALLY.L, d = rallyDir(), B = TRUCK.body, key = 'rallyBest_' + (RALLY.course.id !== 'eight' ? RALLY.course.id + '_' : '') + d;
  let ban = ''; if (R.banner && R.banner.t > 0) { R.banner.t -= dt; const k = R.banner.t / R.banner.T, sc = 1 + Math.max(0, k - .8) * 3; ban = `<div style="font:900 54px ui-monospace,monospace;letter-spacing:4px;color:${R.banner.col};-webkit-text-stroke:2px #3a1606;text-shadow:4px 4px 0 #3a1606,0 0 18px rgba(255,180,40,.6);transform:scale(${sc.toFixed(2)});opacity:${Math.min(1, k * 4).toFixed(2)}">${R.banner.text}</div>`; }
  if (R.st === 'count') { R.t -= dt; const n = Math.ceil(R.t - .2);
    /* jumping the start: sitting in park on the count and dropping it into drive before GO. Held on the line after GO for the penalty (3 seconds; setting jumpPenalty) */
    if (R.protect === undefined) R.protect = (typeof INTRO !== 'undefined' && !!INTRO.sync) || (typeof careerOn === 'function' && careerOn() && car().rookie);   /* your first race: revving is fine, no penalty, held on the line till GO */
    if (n <= 3 && !R.spectate && !R.jumped && !R.protect) { if (R.wasParkC && !TRUCK.park) { R.jumped = true; rallyBanner(R, 'JUMP START!', '#ff5a4a', 1.6); announce('Jump start! ' + (+(S.jumpPenalty ?? 3)) + ' second penalty!'); } R.wasParkC = TRUCK.park; }
    TRUCK.hold = !TRUCK.park; if (TRUCK.park) R.rev = TRUCK.rpm;
    if (n !== R.said && n <= 3) { R.said = n; if (n > 0) { announce(String(n)); rallyBanner(R, String(n), '#fff', .95); } }
    if (n > 3) ban = `<div style="display:inline-block;background:rgba(0,0,0,.45);padding:6px 12px;margin-bottom:6px"><div style="font-size:11px;letter-spacing:2px;opacity:.85">PRESENTED BY</div><img src="${lkLogoURL()}" style="height:56px;image-rendering:pixelated;display:block;margin:3px auto"><div style="font-size:13px;letter-spacing:2px">RALLY SERIES · ${RALLY.course.name.toUpperCase()}</div></div><div style="font:900 40px ui-monospace,monospace;color:#ffe24a;-webkit-text-stroke:2px #3a1606;text-shadow:3px 3px 0 #3a1606">GET READY</div>`;
    el.innerHTML = ban + `<div style="font-size:14px">${R.laps} lap${R.laps > 1 ? 's' : ''} · ${d > 0 ? 'forward' : 'reverse'} · ${R.n} truck${R.n > 1 ? 's' : ''}</div><div style="font-size:12px;opacity:.85">${TRUCK.park ? `In park: rev it up, then shift into drive (${keyName('park')}) on GO to drop the clutch` : `In drive, held on the line · ${keyName('park')} for park to rev and launch`}</div>`;
    if (R.t <= .2) { R.st = 'run'; TRUCK.hold = false; R.clock = 0; if (R.jumped) { R.penalty = +(S.jumpPenalty ?? 3); R.launched = true; } R.lapStart = 0; R.wasPark = TRUCK.park; announce(R.laps > 1 ? 'Go! Lap one!' : 'Go! Final lap!'); rallyBanner(R, 'GO!', '#7ef07a', 1.4); } return; }
  /* the jump-start penalty: held on the line, the clock running, a countdown on screen */
  if (R.penalty > 0) { R.penalty -= dt; TRUCK.hold = R.penalty > 0; TRUCK.frozen = TRUCK.hold; if (!TRUCK.hold) rallyBanner(R, 'GO!', '#7ef07a', 1); else ban = `<div style="font:900 34px ui-monospace,monospace;color:#ff5a4a;-webkit-text-stroke:2px #3a1606">JUMP START · ${Math.ceil(R.penalty)}</div>` + ban; }
  /* dropping the clutch: shift out of park with the engine revved, early in the race, and you get a launch. Best around 3500-4200 rpm; at the limiter it bogs. */
  if (!R.launched && R.clock < 6) { if (TRUCK.park) R.rev = TRUCK.rpm; else if (R.wasPark) { R.launched = true; const r = R.rev || 750, k = clamp((r - 1500) / 2200, 0, 1) * (r > 4400 ? .5 : 1);
      if (k > .05) { TRUCK.launchT = 1.6; TRUCK.launchK = 1 + .9 * k; for (const w of TRUCK.wheels) if (TRUCK.mode !== '2WD' || !w.front) w.w = Math.max(w.w, r / 600 * 2.2); say(r > 4400 ? 'Too many revs: wheelspin' : k > .8 ? '<b>Perfect launch!</b>' : k > .4 ? 'Good launch' : 'Weak launch, rev it higher', 1.6); }
      else say('Bogged: rev it before you drop it', 1.6); } R.wasPark = TRUCK.park; }
  if (R.st === 'done') { R.t -= dt; R.clock += dt; el.innerHTML = ban + R.finalHtml + rallyBoard(R);
    /* three seconds after the finish: the results go over a recap of the race (switch) */
    if (!R.recapped && R.clock - R.finishClock > 3) { R.recapped = true;
      /* straight into the replay; YOU WON! / the podium, the payout and the high-score table come when you leave it (Race again, Courses...) */
      const chain = done => { const hs = () => typeof hiscoreStart === 'function' ? hiscoreStart(R, done) : done(), pay = () => typeof payoutStart === 'function' && careerOn() ? payoutStart(R, hs) : hs(); if (typeof ceremonyStart === 'function') ceremonyStart(R, pay); else pay(); };
      if (S.raceRecap !== false && typeof recapStart === 'function' && RALLY.race === R) { R.after = chain; recapStart(R); } else chain(() => { R.t = Math.min(R.t, 2); }); return; }
    if (R.t <= 0 && !(typeof RECAP !== 'undefined' && RECAP.on) && !(typeof CER !== 'undefined' && CER.on) && !(typeof HS !== 'undefined' && HS.on) && !(typeof PAY !== 'undefined' && PAY.on) && !(typeof REP !== 'undefined' && REP.on)) stopRallyRace(); return; }
  R.clock += dt;
  if (R.spectate) { TRUCK.park = true; const A = AIS.reduce((a, b) => b.prog > a.prog ? b : a); if (AIS.every(a => a.done)) { R.st = 'done'; R.t = 8; R.finishClock = R.clock; announce('Finish!'); R.finalHtml = `<div style="font-size:15px">AI practice done · fastest lap ${fmtT(Math.min(...AIS.map(a => a.bestLap || 1e9)))}</div>`; return; }
    el.innerHTML = ban + `AI practice · ${A.name} lap ${A.lap}/${R.laps} · ${fmtT(R.clock)}${A.bestLap ? ` · best lap ${fmtT(A.bestLap)}` : ''}` + rallyBoard(R); return; }
  /* progress along the course, following the nearest point from where we were (so the crossing can't confuse it) */
  const x = B.x[0], z = B.x[2]; let [i, dist] = rallyNearest(x, z, R.idx, 12);
  /* going off: rejoin anywhere and carry on, as long as you didn't gain a place by it. If cutting across put you ahead of anyone, you have to
     go back to where you left the road (switch: raceOffFair) */
  const placeAt = p => 1 + AIS.filter(A => A.done || A.prog > p).length;
  if (R.off && dist > RALLY.hw + 4) { const g = rallyNearest(x, z); if (g[1] < dist) dist = g[1]; }   /* off course, look along the whole road for where you come back on */
  if (dist > RALLY.hw + (S.lite === true ? 8 : 24)) { if (!R.off) { R.offPlace = placeAt(R.prog); R.offGain = false; } R.off = true; } else if (R.off) { const [gi, gd] = rallyNearest(x, z); if (gd < RALLY.hw + 4) { let sk = P[gi].s - P[R.idx].s; if (sk < -L / 2) sk += L; if (sk > L / 2) sk -= L;
      const gained = S.raceOffFair !== false && sk * d > 25 && placeAt(R.prog + sk * d) < (R.offPlace ?? 99);
      if (gained) { if (!R.offGain && typeof say === 'function') say('You gained a place off the course: go back to where you left the road', 2.5); R.offGain = true; i = R.idx; }
      else { R.offGain = false; if (sk * d > 0 && sk * d < L * .3 && S.raceOffCredit !== false) R.prog += sk * d;   /* back on the road further along (a corner cut across open sand): the stretch skipped still counts, so the lap can finish */
      R.idx = gi; R.off = false; } } i = R.idx; }
  if (!R.off) { let ds = P[i].s - P[R.idx].s; if (ds < -L / 2) ds += L; if (ds > L / 2) ds -= L; R.prog += ds * d; R.idx = i;
    if (ds * d < -.05 && Math.abs(TRUCK.speed) > 3) R.wrongT += dt; else if (ds * d > .05) R.wrongT = 0; }
  /* sectors: the lap in thirds, each split against your best for that sector */
  { const sec = Math.floor(clamp(R.prog - (R.lap - 1) * L, 0, L - .01) / (L / 3)); if (sec > R.sector || R.prog >= R.lap * L) { const st = R.clock - R.secStart, bk = key + '_s' + R.sector, bs = store.get(bk, 0);
      R.split = { n: R.sector + 1, t: st, d: bs ? st - bs : null, show: 4 }; if (!bs || st < bs) store.set(bk, st); R.secStart = R.clock; R.sector = R.prog >= R.lap * L ? 0 : sec; } }
  if (R.split) R.split.show -= dt;
  /* positions: called out when they change and hold for a moment */
  const stand = rallyStandings(R), pos = stand.findIndex(e => e.me) + 1;
  if (R.ai && pos !== R.pos) { if (pos !== R.posPend) { R.posPend = pos; R.posT = 0; } R.posT += dt; if (R.posT > .8) { const up = pos < R.pos; R.pos = pos; announce(pos === 1 ? 'First place!' : `${ORD[pos]} place!`); if (up) rallyBanner(R, ORDS(pos).toUpperCase(), pos === 1 ? '#7ef07a' : '#ffe24a', 1.4); } }
  if (R.prog >= R.lap * L) { const lt = R.clock - R.lapStart; R.laps_t.push(lt); const best = store.get(key, 0); ghostLapDone(lt, !best || lt < best); R.lapStart = R.clock;
    if (!best || lt < best) { store.set(key, lt); say(`Lap ${R.lap}: <b>${fmtT(lt)}</b> · new best!`, 3); } else say(`Lap ${R.lap}: <b>${fmtT(lt)}</b>`, 2.5);
    if (R.lap >= R.laps) { R.st = 'done'; R.t = 12; R.finishClock = R.clock; const tot = R.laps_t.reduce((a, b) => a + b, 0), tk = key + '_total' + R.laps, tb = store.get(tk, 0), pr = !tb || tot < tb; if (pr) store.set(tk, tot);
      const fp = rallyStandings(R).findIndex(e => e.me) + 1; announce(R.ai ? (fp === 1 ? 'Finish! You win!' : `Finish! You placed ${ORD[fp]}!`) : 'Finish!'); rallyBanner(R, R.ai ? (fp === 1 ? 'YOU WIN!' : ORDS(fp).toUpperCase() + ' PLACE') : 'FINISH', fp === 1 ? '#7ef07a' : '#ffe24a', 4);
      R.finalHtml = (R.ai && fp === 1 ? trophyHtml(112) : '') + `<img src="${lkLogoURL()}" style="height:40px;image-rendering:pixelated;display:block;margin:4px auto"><div style="font-size:15px">Total ${fmtT(tot)}${pr ? ' <span style="color:#7ef07a">· personal record!</span>' : ` <span style="opacity:.7">· record ${fmtT(tb)}</span>`} · best lap ${fmtT(Math.min(...R.laps_t))}</div>`; return; }
    R.lap++; const last = R.lap === R.laps; announce(last ? 'Final lap!' : `Lap ${R.lap}!`); rallyBanner(R, last ? 'FINAL LAP' : `LAP ${R.lap}`, last ? '#ff7a4a' : '#ffe24a', 2.4); }
  const best = store.get(key, 0);
  el.innerHTML = ban + (R.ai ? `<span style="font-size:26px;color:${pos === 1 ? '#7ef07a' : '#ffb04a'}">${ORDS(pos)}</span><span style="opacity:.7;font-size:13px">/${R.n}</span> · ` : '') + `Lap ${R.lap}/${R.laps} · ${fmtT(R.clock - R.lapStart)}${best ? ` <span style="opacity:.7">· your best ${fmtT(best)}</span>` : ''}${R.ai && store.get('aiBest_' + RALLY.course.id + '_' + d, 0) ? ` <span style="opacity:.7">· AI best ${fmtT(store.get('aiBest_' + RALLY.course.id + '_' + d, 0))}</span>` : ''}`
    + (R.split && R.split.show > 0 ? `<div style="font-size:13px">Sector ${R.split.n} ${fmtT(R.split.t)}${R.split.d === null ? '' : ` <span style="color:${R.split.d <= 0 ? '#7ef07a' : '#ff7a5a'}">${R.split.d <= 0 ? '−' : '+'}${Math.abs(R.split.d).toFixed(2)}</span>`}</div>` : '')
    + (R.off && R.offGain ? '<div style="color:#ff6a4a;font-size:24px">GO BACK</div><div style="color:#ffd070">You gained a place off the course. Rejoin where you left the road</div>' : R.off ? (S.lite === true ? '<div style="color:#ff6a4a;font-size:28px">OFF COURSE</div><div style="color:#ffd070">Press the touchpad button (or R) to go back to the track</div>' : '<div style="color:#ffd070">Back to the course</div>') : R.wrongT > 1.2 ? '<div style="color:#ff6a4a;font-size:28px">WRONG WAY</div>' : '') + rallyBoard(R); }
/* the running order down the side */
function rallyBoard(R) { let bd = document.getElementById('rallyboard'); if (!bd) { bd = document.createElement('div'); bd.id = 'rallyboard'; bd.style.cssText = 'position:fixed;left:14px;top:90px;pointer-events:none;z-index:6'; document.body.append(bd); }
  if (!R || !R.ai) { if (bd._h !== '') { bd.innerHTML = ''; bd._h = ''; } return ''; } const st = rallyStandings(R);
  const bh = `<div style="text-align:left;font:bold 12px ui-monospace,monospace;background:rgba(0,0,0,.35);padding:4px 7px"><div style="margin-bottom:3px"><img src="${lkLogoURL()}" style="height:30px;image-rendering:pixelated;display:block"><span style="font-size:10px;color:#ffb0a0">RALLY SERIES</span></div>` + st.map((e, k) => { const c = e.me ? [1, .95, .8] : e.A.col;
    return `<div style="color:${e.me ? '#ffe24a' : `rgb(${c.map(v => Math.round(Math.min(1, v * .8) * 255)).join(',')})`}">${k + 1}. ${e.me ? 'YOU' : e.A.name}${e.fin ? ' ✓' : ''}</div>`; }).join('') + '</div>'; if (bd._h !== bh) { bd.innerHTML = bh; bd._h = bh; }   /* only rewritten when the order changes, not every frame */
  return ''; }
/* pull up to the start line and a button appears: click it (or press load) to start a race */
function rallyNearStart() { if (!RALLY.path || DRIVE.plane || DRIVE.hoe) return false; const B = TRUCK.body; for (const C of COURSES) { if (!C.path) continue; const p = C.path[C.startIdx]; if (Math.hypot(B.x[0] - p.x, B.x[2] - p.z) < 30) { if (RALLY.course !== C) { setS('rallyCourse', C.name); rallyUse(C); } return true; } } return false; }
function rallyStartButton(R) { let b = document.getElementById('rallystart');
  if (!b) { b = document.createElement('button'); b.id = 'rallystart'; b.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);font:900 20px ui-monospace,monospace;padding:10px 18px;color:#fff;cursor:pointer;z-index:7;border:3px solid #fff;background:repeating-conic-gradient(#111 0 25%,#333 0 50%) 0 0/16px 16px;text-shadow:2px 2px 0 #000;display:none';
    b.innerHTML = '&#9873; START RACE'; b.onclick = e => { e.stopPropagation(); startRallyRace(); }; document.body.append(b); }
  b.style.display = !R && rallyNearStart() ? 'block' : 'none'; }

/* in a race, the reset button puts you back on the middle of the road where your progress stands (never further on), facing the right way,
   and for three seconds you're a see-through ghost the others pass through */
function rallyResetTruck() { const R = RALLY.race; if (!R || R.st !== 'run' || R.spectate || !RALLY.path || DRIVE.plane || DRIVE.hoe) return false;
  const P = RALLY.path, p = P[typeof aiClearIdx === 'function' ? aiClearIdx(R.idx, TRUCK) : R.idx], d = rallyDir(), t = [p.t[0] * d, p.t[1] * d]; placeTruck(p.x, p.z, Math.atan2(-t[1], t[0]));
  if (p.y !== undefined) { const B = TRUCK.body; B.x[1] += groundH(p.x, p.z, p.y + 1) - groundH(p.x, p.z); }
  TRUCK.body.ghostT = 3; R.off = false; R.wrongT = 0; say('Back on the road', 1.2); return true; }

/* ---------- the event: Bowtie Catering sponsors the rallies. Trackside boards down the straights, a sign by the start, a podium ---------- */
function rallyStatic(c, h, yaw) { if (typeof RACE !== 'undefined') return;   /* the racing game: signs, boards and the podium are for show, nothing to hit */
  if (!STATIC_BOXES.some(q => q.rally && Math.abs(q.c[0] - c[0]) < .01 && Math.abs(q.c[2] - c[2]) < .01 && Math.abs(q.c[1] - c[1]) < .01)) STATIC_BOXES.push({ c, h, yaw, rally: 1 }); }
const RALLY_BOARDS = {};   /* where each course's trackside boards stand (for checking them) */
function rallyEventDress(b, box, yawOf) { const P = RALLY.path, M = P.length, hw = RALLY.hw, i0 = RALLY.startIdx, D = RALLY.bridge ? RALLY.decks[0] : null, up = [0, 1, 0];
  const at = (sOff) => { let i = i0, s = 0; const st = Math.sign(sOff); while (Math.abs(s) < Math.abs(sOff)) { const j = (i + st + M) % M; s += Math.hypot(P[j].x - P[i].x, P[j].z - P[i].z) * st; i = j; } return i; };
  const clear = (x, z, y, r) => rallyDist(x, z) > hw + r && Math.abs(groundH(x, z) - y) < .9 && !TREES.some(T => Math.abs(T.x - x) < 2.5 && Math.abs(T.z - z) < 2.5) && (!D || Math.hypot(x - D.c[0], z - D.c[1]) > D.hl + 14);
  const face = (p, sd) => [-p.n[0] * sd, 0, -p.n[1] * sd], rightOf = F => V.cross(V.mul(F, -1), up);
  /* a sign on two legs facing the road: o = the middle of its face */
  const board = (p, sd, off, hwid, hh, y0, col) => { const c = [p.x + p.n[0] * sd * off, 0, p.z + p.n[1] * sd * off], F = face(p, sd), R = rightOf(F), yaw = yawOf([R[0], R[2]]), gy = groundH(c[0], c[2]);
    for (const k of [-1, 1]) box([c[0] + R[0] * k * (hwid - .2), gy + (y0 + hh) / 2, c[2] + R[2] * k * (hwid - .2)], [.06, (y0 + hh) / 2, .06], [70, 70, 74], 10, yaw);
    box([c[0], gy + y0 + hh / 2, c[2]], [hwid, hh / 2, .05], col || [236, 234, 226], 10, yaw); rallyStatic([c[0], gy + (y0 + hh) / 2, c[2]], [hwid, (y0 + hh) / 2, .1], yaw);
    return { o: [c[0] + F[0] * .055, gy + y0 + hh / 2, c[2] + F[2] * .055], R, F, gy, c, yaw }; };
  /* trackside boards along the straights, both sides in turn; every other one is Bowtie Catering */
  const others = ['Costello Tires', 'Cobra Racing', 'Pinebrook Fuel', 'Marrowfield Oil', 'Voltaro Batteries', 'Badgerline Brakes', 'Orchard Cider Co.', 'Grindel Gearboxes'];
  let last = -1e9, n = 0, sd = 1;
  for (let i = 0; i < M; i++) { const p = P[i], a = P[(i - 8 + M) % M], c = P[(i + 8) % M]; if (p.s - last < 48) continue; if (a.t[0] * c.t[0] + a.t[1] * c.t[1] < .985) continue;
    if (Math.abs(P[i].s - P[i0].s) < 30 || Math.abs(Math.abs(P[i].s - P[i0].s) - RALLY.L) < 30) continue;
    let ok = false; for (const s2 of [sd, -sd]) { const off = hw + 4.6, x = p.x + p.n[0] * s2 * off, z = p.z + p.n[1] * s2 * off; if (clear(x, z, p.y, 3.2)) { sd = s2; ok = true; break; } } if (!ok) continue;
    const bk = typeof RACE !== 'undefined' ? RACE.boardScale : 1;   /* the racing game's boards are bigger: twice as wide and twice as tall, so four times the area, for the same triangles */
    const start = b.p.length, B = board(p, sd, hw + 4.6 + (bk - 1) * 1.2, 1.8 * bk, 1.3 * bk, .4); if (n % 2 === 0) lkBowtieLogo(b, B.o, B.R, up, B.F, 1.22 * bk, false); else lkPlate(b, others[(n >> 1) % others.length], B.o, B.R, up, B.F, 3.3 * bk, true);
    brkRange(b,start,{kind:"ad",x:B.c[0],y:B.gy,z:B.c[2],axis:B.R,half:1.8*bk,height:.4+1.3*bk});
    (RALLY_BOARDS[RALLY.course.name] = RALLY_BOARDS[RALLY.course.name] || []).push({ at: B.c, face: B.F, y: B.gy }); last = p.s; n++; sd = -sd; }
  /* by the start: the event sign on one side, the podium on the other */
  const pS = P[at(16)], pP = P[at(-22)]; let sS = 0, sP = 0;
  for (const s2 of [1, -1]) if (!sS && clear(pS.x + pS.n[0] * s2 * (hw + 5.5), pS.z + pS.n[1] * s2 * (hw + 5.5), pS.y, 4)) sS = s2;
  for (const s2 of [-sS || -1, sS || 1]) if (!sP && clear(pP.x + pP.n[0] * s2 * (hw + 11), pP.z + pP.n[1] * s2 * (hw + 11), pP.y, 7)) sP = s2;
  if (sS) { const B = board(pS, sS, hw + 5.5, 2.7, 1.7, 1.9); lkBowtieLogo(b, V.add(B.o, V.mul(B.R, -1.45)), B.R, up, B.F, 1.4, false);
    blockText(b, 'RALLY SERIES', V.add(V.add(B.o, V.mul(B.R, .95)), [0, .35, 0]), B.R, up, B.F, .045, .02, [210, 30, 30], 10, 1);
    blockText(b, RALLY.course.name.toUpperCase(), V.add(V.add(B.o, V.mul(B.R, .95)), [0, -.3, 0]), B.R, up, B.F, Math.min(.045, 2.3 / (RALLY.course.name.length * 6)), .02, [24, 22, 22], 10, 1); }
  if (sP) { const p = pP, F = face(p, sP), R = rightOf(F), yaw = yawOf([R[0], R[2]]), c = [p.x + p.n[0] * sP * (hw + 11), 0, p.z + p.n[1] * sP * (hw + 11)], gy = groundH(c[0], c[2]);
    [[-1.3, .6, 2, [200, 200, 206]], [0, .9, 1, [226, 190, 70]], [1.3, .42, 3, [196, 130, 70]]].forEach(([k, h, place, col]) => { const q = [c[0] + R[0] * k, gy + h / 2 - .1, c[2] + R[2] * k];
      box(q, [.62, h / 2 + .1, .62], [236, 234, 228], 10, yaw); box([q[0] + F[0] * .63, q[1] + .05, q[2] + F[2] * .63], [.4, h / 2 - .02, .006], col, 10, yaw); rallyStatic(q, [.62, h / 2 + .1, .62], yaw);
      blockText(b, String(place), [q[0] + F[0] * .64, q[1] + .08, q[2] + F[2] * .64], R, up, F, Math.min(.06, (h - .12) / 8), .02, [24, 22, 22], 10, 1); });
    const bc = [c[0] - F[0] * 1.3, 0, c[2] - F[2] * 1.3]; for (const k of [-1, 1]) box([bc[0] + R[0] * k * 2.1, gy + 1.6, bc[2] + R[2] * k * 2.1], [.07, 1.6, .07], [70, 70, 74], 10, yaw);
    box([bc[0], gy + 2.35, bc[2]], [2.2, .85, .05], [248, 246, 240], 10, yaw); rallyStatic([bc[0], gy + 1.6, bc[2]], [2.2, 1.6, .1], yaw);
    lkBowtieLogo(b, [bc[0] + F[0] * .055, gy + 2.45, bc[2] + F[2] * .055], R, up, F, 1.35, false); blockText(b, 'WINNERS', [bc[0] + F[0] * .06, gy + 1.65, bc[2] + F[2] * .06], R, up, F, .04, .02, [210, 30, 30], 10, 1); } }
