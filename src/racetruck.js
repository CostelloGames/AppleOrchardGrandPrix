/* ===== race-only build: a new low-poly truck, built here in code (there is no model file) =====
   An old farm pickup in a few hundred flat triangles: a tall narrow hood, round separate fenders, an upright chrome grille,
   pod headlights, a split windscreen and a wooden stake bed. One solid colour, no rust, no stickers.
   It sits on the same wheel positions as the first truck (TRUCK_BASE), so the driving is untouched.
   Model space: +x forward, +y up, z across; y = 0 is the ground under a resting truck.
   Materials: 1 paint (takes the truck's colour), 2 chrome, 3 glass, 4 head lamp, 5 tail lamp, 8 tyre, 9 wheel rim, 10 plain. */
const RT_BLUE = [58, 98, 160];
/* a four-sided face that looks the way `hint` points (so outsides are outsides: the cab view relies on it) */
function rtQuad(b, P, hint, col, mat) { const n = V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0])), q = (V.dot(n, hint) >= 0 ? P : [P[0], P[3], P[2], P[1]]).map(p => mbVert(b, p, col, mat)); b.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
function rtTri(b, P, hint, col, mat) { const n = V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0])), q = (V.dot(n, hint) >= 0 ? P : [P[0], P[2], P[1]]).map(p => mbVert(b, p, col, mat)); b.i.push(q[0], q[1], q[2]); }
/* a six-cornered slice across the truck: flat bottom, upright sides, shoulders cut off at the top (reads as a rounded top) */
function rtHex(hw, y0, y1, r) { return [[y0, -hw], [y0, hw], [y1 - r, hw], [y1, hw - r], [y1, -(hw - r)], [y1 - r, -hw]]; }
/* skin stretched over slices set along the truck's length; ends closed where asked */
function rtLoft(b, secs, col, mat, capBack, capFront, skip) {
  for (let s = 0; s + 1 < secs.length; s++) { const [x0, A] = secs[s], [x1, B] = secs[s + 1], n = A.length; let cy = 0, cz = 0; for (const p of A.concat(B)) { cy += p[0] / (2 * n); cz += p[1] / (2 * n); }
    for (let k = 0; k < n; k++) { if (skip && skip.includes(s + ':' + k)) continue; const k1 = (k + 1) % n, P = [[x0, A[k][0], A[k][1]], [x1, B[k][0], B[k][1]], [x1, B[k1][0], B[k1][1]], [x0, A[k1][0], A[k1][1]]];
      rtQuad(b, P, [0, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4 - cy, (P[0][2] + P[1][2] + P[2][2] + P[3][2]) / 4 - cz], col, mat); } }
  const cap = ([x, A], dir) => { let cy = 0, cz = 0; for (const p of A) { cy += p[0] / A.length; cz += p[1] / A.length; } for (let k = 0; k < A.length; k++) { const q = A[(k + 1) % A.length]; rtTri(b, [[x, cy, cz], [x, A[k][0], A[k][1]], [x, q[0], q[1]]], [dir, 0, 0], col, mat); } };
  if (capBack) cap(secs[0], -1); if (capFront) cap(secs[secs.length - 1], 1); }
/* a flat panel with window panes cut into it: glass where a pane is, paint round it. P = the panel's four corners in order;
   panes = [u0, u1, v0, v1] as fractions across the panel (u from P[0] to P[1], v from P[0] to P[3]) */
function rtPanel(b, P, panes, hint, col, mat, glass) { const at = (u, v) => { const a = V.add(P[0], V.mul(V.sub(P[1], P[0]), u)), c = V.add(P[3], V.mul(V.sub(P[2], P[3]), u)); return V.add(a, V.mul(V.sub(c, a), v)); };
  const us = [...new Set([0, 1, ...panes.flatMap(q => [q[0], q[1]])])].sort((a, c) => a - c), vs = [...new Set([0, 1, ...panes.flatMap(q => [q[2], q[3]])])].sort((a, c) => a - c);
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const um = (us[i] + us[i + 1]) / 2, vm = (vs[j] + vs[j + 1]) / 2, g = panes.some(q => um > q[0] && um < q[1] && vm > q[2] && vm < q[3]);
    rtQuad(b, [at(us[i], vs[j]), at(us[i + 1], vs[j]), at(us[i + 1], vs[j + 1]), at(us[i], vs[j + 1])], hint, g ? glass : col, g ? 3 : mat); } }
/* a fender: a curved band over a wheel, from angle a0 to a1 (degrees, 0 = straight ahead of the hub, 90 = straight above it) */
function rtFender(b, cx, cy, r0, r1, a0, a1, z0, z1, n, col, mat) { const zm = (z0 + z1) / 2, at = (r, t, z) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r, z], D = Math.PI / 180;
  for (let k = 0; k < n; k++) { const t0 = (a0 + (a1 - a0) * k / n) * D, t1 = (a0 + (a1 - a0) * (k + 1) / n) * D, tm = (t0 + t1) / 2, rad = [Math.cos(tm), Math.sin(tm), 0];
    rtQuad(b, [at(r1, t0, z0), at(r1, t1, z0), at(r1, t1, z1), at(r1, t0, z1)], rad, col, mat);                     /* the top skin */
    rtQuad(b, [at(r0, t0, z0), at(r0, t1, z0), at(r0, t1, z1), at(r0, t0, z1)], [-rad[0], -rad[1], 0], col, mat);   /* the underside, facing the tyre */
    for (const z of [z0, z1]) rtQuad(b, [at(r0, t0, z), at(r1, t0, z), at(r1, t1, z), at(r0, t1, z)], [0, 0, z - zm], col, mat); }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const t = a * D; rtQuad(b, [at(r0, t, z0), at(r1, t, z0), at(r1, t, z1), at(r0, t, z1)], [-Math.sin(t) * s, Math.cos(t) * s, 0], col, mat); } }
function buildClassicTruck() { const b = MB(), PAINT = [214, 204, 182], FEND = [188, 179, 160], DARK = [34, 34, 36], CHROME = [200, 202, 206], GLASS = [26, 36, 48], WOOD = [156, 114, 72], POST = [112, 82, 52], LENS = [236, 232, 214], TAIL = [170, 30, 26];
  /* frame and running boards */
  mbBox(b, [-.3, .5, 0], [2.2, .1, .42], DARK, 10); for (const s of [-1, 1]) mbBox(b, [.3, .45, s * .92], [.68, .03, .16], DARK, 10);
  /* hood: tall at the cab, narrowing and dropping to the nose */
  rtLoft(b, [[1.05, rtHex(.66, .9, 1.46, .16)], [1.6, rtHex(.58, .9, 1.42, .16)], [2.14, rtHex(.38, .84, 1.26, .14)]], PAINT, 1, false, true);
  /* grille: an upright chrome shell with dark slots */
  rtLoft(b, [[2.12, rtHex(.34, .58, 1.24, .1)], [2.22, rtHex(.28, .62, 1.18, .1)]], CHROME, 2, false, true); for (let k = -2; k <= 2; k++) mbBox(b, [2.224, .9, k * .1], [.006, .22, .024], DARK, 10);
  /* cab: the body below the windows (open on top: the glasshouse sits on it), then the glasshouse with real window openings and a raked, split windscreen */
  rtLoft(b, [[-.35, rtHex(.8, .6, 1.32, .04)], [1.05, rtHex(.72, .6, 1.32, .04)]], PAINT, 1, true, true, ['0:2', '0:3', '0:4']);
  { const G = [[-.35, rtHex(.74, 1.32, 1.92, .14)], [.68, rtHex(.72, 1.32, 1.9, .14)], [1.04, rtHex(.7, 1.32, 1.4, .05)]], pt = (s, k) => [G[s][0], G[s][1][k][0], G[s][1][k][1]];
    rtLoft(b, G, PAINT, 1, false, true, ['0:0', '1:0', '0:1', '0:5', '1:1', '1:5', '1:3']);
    rtPanel(b, [pt(0, 1), pt(1, 1), pt(1, 2), pt(0, 2)], [[.12, .95, .14, .9]], [0, 0, 1], PAINT, 1, GLASS);                    /* door windows */
    rtPanel(b, [pt(0, 5), pt(1, 5), pt(1, 0), pt(0, 0)], [[.12, .95, .1, .86]], [0, 0, -1], PAINT, 1, GLASS);
    rtPanel(b, [pt(1, 1), pt(2, 1), pt(2, 2), pt(1, 2)], [[.05, .8, .14, .88]], [0, 0, 1], PAINT, 1, GLASS); rtPanel(b, [pt(1, 5), pt(2, 5), pt(2, 0), pt(1, 0)], [[.05, .8, .12, .86]], [0, 0, -1], PAINT, 1, GLASS);   /* quarter windows beside the windscreen */
    rtPanel(b, [pt(1, 3), pt(2, 3), pt(2, 4), pt(1, 4)], [[.1, .9, .05, .47], [.1, .9, .53, .95]], [.811, .584, 0], PAINT, 1, GLASS);   /* the split windscreen */
    rtPanel(b, [[-.35, 1.32, -.74], [-.35, 1.32, .74], [-.35, 1.78, .74], [-.35, 1.78, -.74]], [[.25, .75, .35, .9]], [-1, 0, 0], PAINT, 1, GLASS);   /* back of the cab and its window */
    rtQuad(b, [[-.35, 1.78, -.74], [-.35, 1.78, .74], [-.35, 1.92, .6], [-.35, 1.92, -.6]], [-1, 0, 0], PAINT, 1); }
  /* fenders: round ones over each wheel, standing proud of the body */
  for (const s of [-1, 1]) { const z0 = s > 0 ? .58 : -1.08, z1 = s > 0 ? 1.08 : -.58, r0 = s > 0 ? .8 : -1.1, r1 = s > 0 ? 1.1 : -.8;
    rtFender(b, TRUCK_BASE.wheelX[0], .48, .54, .67, 5, 180, z0, z1, 8, FEND, 1); rtFender(b, TRUCK_BASE.wheelX[1], .48, .54, .66, 0, 180, r0, r1, 8, FEND, 1); }   /* a shade darker than the body, so they read as separate */
  /* headlights: pods between the hood and the fenders */
  for (const s of [-1, 1]) { mbPrism(b, [1.9, 1.17, s * .56], [2.16, 1.17, s * .56], .07, .12, PAINT, 1, 6); mbBox(b, [2.166, 1.17, s * .56], [.006, .09, .09], LENS, 4); }
  /* bumpers */
  mbBox(b, [2.4, .56, 0], [.04, .06, 1.0], CHROME, 2); mbBox(b, [-2.72, .56, 0], [.04, .06, .95], CHROME, 2);
  /* the bed: a floor, painted lower rails and tailgate, wooden stake sides and headboard */
  mbBox(b, [-1.5, .8, 0], [1.12, .04, .78], POST, 10); mbBox(b, [-2.62, 1.0, 0], [.025, .18, .76], PAINT, 1);
  for (const s of [-1, 1]) { mbBox(b, [-1.5, .9, s * .76], [1.12, .08, .03], PAINT, 1); for (const y of [1.06, 1.22, 1.38]) mbBox(b, [-1.5, y, s * .76], [1.1, .055, .02], WOOD, 10);
    for (const x of [-2.5, -1.5, -.5]) mbBox(b, [x, 1.14, s * .79], [.03, .3, .015], POST, 10); mbBox(b, [-2.66, .92, s * .7], [.01, .05, .05], TAIL, 5); }
  for (const y of [1.06, 1.22, 1.38]) mbBox(b, [-.4, y, 0], [.02, .055, .76], WOOD, 10);
  const m = mbFinish(b); m.tris = b.i.length / 3; return m; }
/* a plain wheel: tyre, steel rim, chrome hub cap. Same size as the first truck's */
function buildClassicWheel() { const b = MB(), RO = .476, HW = .158, RR = .3, n = 12, TYRE = [30, 29, 28], RIM = [176, 170, 160], CHROME = [200, 202, 206], P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  for (let k = 0; k < n; k++) { const a0 = k / n * 2 * Math.PI, a1 = (k + 1) / n * 2 * Math.PI, am = (a0 + a1) / 2;
    rtQuad(b, [P(RO, a0, -HW), P(RO, a1, -HW), P(RO, a1, HW), P(RO, a0, HW)], [Math.cos(am), Math.sin(am), 0], TYRE, 8);
    for (const s of [-1, 1]) { rtQuad(b, [P(RO, a0, s * HW), P(RO, a1, s * HW), P(RR, a1, s * HW), P(RR, a0, s * HW)], [0, 0, s], TYRE, 8);
      rtQuad(b, [P(RR, a0, s * HW), P(RR, a1, s * HW), P(.11, a1, s * (HW - .05)), P(.11, a0, s * (HW - .05))], [0, 0, s], RIM, 9);
      rtTri(b, [P(.11, a0, s * (HW - .05)), P(.11, a1, s * (HW - .05)), [0, 0, s * (HW - .02)]], [0, 0, s], CHROME, 2); } }
  const m = mbFinish(b); m.tris = b.i.length / 3; return m; }
/* one even coat of the truck's colour: no stripes, no rust. Your own truck is blue unless you pick another paint */
/* the square truck's eight paint jobs: a = main colour, b = second, c = accent, pat = which pattern the shader paints (rtSkin in gl.js) */
const RT_SKINS = [
  { name: 'Two-tone red', who: 'Racer', a: [192, 40, 34], b: [234, 226, 204], c: [30, 30, 32], pat: 20 },
  { name: 'Rally stripes', who: 'Soldier', a: [34, 76, 162], b: [240, 240, 236], c: [30, 30, 32], pat: 21 },
  { name: 'Sunset stripes', who: 'Mummy', a: [238, 232, 216], b: [236, 130, 36], c: [200, 50, 34], pat: 22 },
  { name: 'Chequers', who: 'Chef', a: [238, 198, 40], b: [240, 240, 236], c: [24, 24, 26], pat: 23 },
  { name: 'Black and gold', who: 'Dracula', a: [30, 30, 32], b: [226, 176, 58], c: [196, 44, 36], pat: 24 },
  { name: 'Flames', who: 'Skull', a: [34, 28, 38], b: [232, 110, 28], c: [248, 208, 60], pat: 25 },
  { name: 'Works team', who: 'Skeleton', a: [238, 238, 234], b: [28, 120, 70], c: [20, 60, 110], pat: 26 },
  { name: 'Forest pinstripe', who: 'Werewolf', a: [36, 84, 58], b: [232, 224, 200], c: [26, 26, 28], pat: 27 },
  { name: 'Toxic waste', who: 'Hazmat', a: [96, 200, 44], b: [250, 212, 24], c: [24, 26, 24], pat: 28 },
  { name: 'Nightmare', who: 'Nightmare', a: [22, 14, 30], b: [168, 18, 44], c: [236, 232, 214], pat: 29 },
  { name: 'Yellow cab', who: 'Cabbie', a: [250, 200, 20], b: [24, 24, 26], c: [240, 240, 235], pat: 30 },
  { name: 'Purple glitter', who: 'Elvis', a: [96, 22, 176], b: [190, 110, 255], c: [255, 232, 255], pat: 31 },
  { name: 'Hellfire', who: 'Devil', a: [150, 10, 10], b: [255, 130, 20], c: [22, 10, 10], pat: 32 },
  { name: 'Silver service', who: 'Waiter', a: [224, 227, 232], b: [24, 24, 28], c: [200, 30, 40], pat: 33 },
  { name: 'Romania', who: 'Shepherd', a: [0, 43, 127], b: [252, 209, 22], c: [206, 17, 38], pat: 34 },
  { name: 'Lifeguard', who: 'Lifeguard', a: [214, 36, 32], b: [250, 238, 214], c: [250, 210, 30], pat: 35 },
  { name: 'Storm chaser', who: 'Chaser', a: [72, 88, 106], b: [250, 212, 30], c: [24, 28, 34], pat: 36 },
  { name: 'Lunar rover', who: 'Astronaut', a: [214, 216, 222], b: [232, 178, 52], c: [44, 48, 58], pat: 37 },
  { name: 'Old pickup', who: 'Teen couple', a: [86, 142, 130], b: [150, 72, 38], c: [214, 204, 172], pat: 38 },
  { name: 'Hansom cab', who: 'Gentleman', a: [28, 26, 30], b: [198, 160, 62], c: [112, 20, 36], pat: 39 }];
/* which paint job a truck wears: yours is the one picked on the menu; the others take the rest in turn. The race number goes with the paint job */
function rtSkinOf(mine, k) { const me = clamp(Math.round(+(S.raceSkin ?? 0)), 0, 19); return mine ? me : (me + 1 + ((k || 0) % 19)) % 20; }
function rtPaint(gl, U, cfg, mine, k) { if (!U.uPaint) return; if (typeof myWrapBind === 'function') myWrapBind(gl, U, mine);
  if (typeof myTruckPaint === 'function') { if (mine && myTruckPaint(gl, U)) return; myTruckOff(gl, U); }
  if (RACE.truckStyle === 'square') { const i = rtSkinOf(mine, k), K = RT_SKINS[i]; gl.uniform4f(U.uPaint, K.a[0] / 255, K.a[1] / 255, K.a[2] / 255, S.raceBody === 'rally' ? 2 : 1); gl.uniform4f(U.uPaintB, K.b[0] / 255, K.b[1] / 255, K.b[2] / 255, K.pat + (S.raceHigh ? 100 : 0)); gl.uniform4f(U.uPaintC, K.c[0] / 255, K.c[1] / 255, K.c[2] / 255, 1); if (U.uNum) gl.uniform1f(U.uNum, i + 1); return; }
  let c = LK_COLS[cfg.paint]; if (!c || (mine && cfg.paint === 'Factory cream')) c = RT_BLUE;
  gl.uniform4f(U.uPaint, c[0] / 255, c[1] / 255, c[2] / 255, 1); gl.uniform4f(U.uPaintB, c[0] / 255, c[1] / 255, c[2] / 255, 0); gl.uniform4f(U.uPaintC, c[0] / 255, c[1] / 255, c[2] / 255, 1); }

/* ===== the square truck: a boxy 1980s pickup in about 300 flat triangles =====
   Slab sides with square wheel openings, a flat hood, an upright cab with one-piece windscreen, a flat grille with stacked square
   lamps, chrome bumpers and a side trim strip, and a closed bed under a flat lid (the lid is the place for a painted sign later).
   No badges or lettering. Same wheel positions as the other trucks. */
const RT_RED = [200, 38, 32], RT_LIFT = .12;
/* a box like mbBox, but faces named in `skip` are not built */
function rtBox(b, c, h, rgb, mat, skip) { const F = [['px', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['nx', [-1, 0, 0], [0, 0, 1], [0, 1, 0]], ['py', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['ny', [0, -1, 0], [1, 0, 0], [0, 0, 1]], ['pz', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['nz', [0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  for (const [k, n, u, v] of F) { if (skip && skip.includes(k)) continue; const base = b.p.length / 3;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mbVert(b, [c[0] + (n[0] + u[0] * su + v[0] * sv) * h[0], c[1] + (n[1] + u[1] * su + v[1] * sv) * h[1], c[2] + (n[2] + u[2] * su + v[2] * sv) * h[2]], rgb, mat);
    b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
function buildSquareTruck(hi) { const b = MB(), PAINT = [214, 204, 182], DARK = [30, 30, 32], LID = [44, 44, 48], CHROME = [200, 202, 206], GLASS = [26, 36, 48], LENS = [236, 232, 214], TAIL = [170, 30, 26];
  const fx = TRUCK_BASE.wheelX[0], rx = TRUCK_BASE.wheelX[1], AW = .58, AT = 1.02, X0 = -2.65, X1 = 2.55, HW = .92, BELT = 1.24, CB = -.5, CF = .92;   /* arch half-width and top; body ends; half-width; belt line; cab back and screen base */
  /* skip = faces left out because another part always covers them (px front, nx back, py top, ny bottom, pz / nz the sides) */
  const bx = (c, h, col, mat, skip) => rtBox(b, c, h, col, mat, skip), box = (x0, x1, y0, y1, hw, col, mat, skip) => rtBox(b, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [(x1 - x0) / 2, (y1 - y0) / 2, hw], col, mat, skip);
  box(-2.4, 2.3, .42, .6, .5, DARK, 10, 'py'); box(X0 + .05, X1 - .05, .6, AT, .66, DARK, 10, 'px nx');                    /* frame, and the dark insides of the wheel wells */
  box(rx + AW, fx - AW, .55, AT, HW, PAINT, 1); box(fx + AW, X1, .58, AT, HW, PAINT, 1, 'py'); box(X0, rx - AW, .58, AT, HW, PAINT, 1, 'py');   /* the sides, between and beyond the square wheel openings */
  box(CF, X1, AT, BELT, HW, PAINT, 1, 'ny'); box(X0, CB, AT, BELT, HW, PAINT, 1, 'ny py'); box(X0, CB, BELT, BELT + .06, HW, PAINT, 1, 'ny');                 /* hood; bed; the flat lid over the bed */
  for (const s of [-1, 1]) { bx([(CB + CF) / 2, (AT + BELT) / 2, s * (HW - .02)], [(CF - CB) / 2, (BELT - AT) / 2, .02], PAINT, 1, 'ny');   /* door tops (the cab is hollow, for the view from inside) */
    bx([(rx + AW + fx - AW) / 2, .82, s * (HW + .005)], [(fx - rx) / 2 - AW, .02, .005], CHROME, 2, s > 0 ? 'nz' : 'pz'); }                              /* side trim strip */
  /* the cab's glasshouse: upright, slightly narrower at the roof, with real window openings */
  { const lo = [[BELT, -.9], [BELT, .9], [1.86, .76], [1.86, -.76]], G = [[CB, lo], [.42, lo], [CF, [[BELT, -.9], [BELT, .9], [BELT + .06, .88], [BELT + .06, -.88]]]], pt = (s, k) => [G[s][0], G[s][1][k][0], G[s][1][k][1]];
    rtLoft(b, G, PAINT, 1, false, true, ['0:0', '1:0', '0:1', '0:3', '1:1', '1:3', '1:2']);
    rtPanel(b, [pt(0, 1), pt(1, 1), pt(1, 2), pt(0, 2)], [[.14, .96, .12, .88]], [0, 0, 1], PAINT, 1, GLASS); rtPanel(b, [pt(0, 3), pt(1, 3), pt(1, 0), pt(0, 0)], [[.14, .96, .12, .88]], [0, 0, -1], PAINT, 1, GLASS);   /* door windows */
    rtQuad(b, [pt(1, 1), pt(2, 1), pt(2, 2), pt(1, 2)], [0, 0, 1], GLASS, 3); rtQuad(b, [pt(1, 3), pt(2, 3), pt(2, 0), pt(1, 0)], [0, 0, -1], GLASS, 3);                                                              /* the glass wedges beside the screen */
    rtPanel(b, [pt(1, 2), pt(2, 2), pt(2, 3), pt(1, 3)], [[.08, .92, .06, .94]], [.78, .62, 0], PAINT, 1, GLASS);                                                                                                       /* windscreen, one piece */
    rtPanel(b, [pt(0, 0), pt(0, 1), pt(0, 2), pt(0, 3)], [[.15, .85, .2, .85]], [-1, 0, 0], PAINT, 1, GLASS); }                                                                                                         /* back window */
  /* the face: chrome surround, dark grille, stacked square lamps; bumpers; tail lamps */
  bx([X1 + .01, 1.04, 0], [.01, .17, .86], CHROME, 2, 'nx'); bx([X1 + .022, 1.04, 0], [.004, .13, .6], DARK, 10, 'nx');
  for (const s of [-1, 1]) { for (const y of [1.11, .97]) bx([X1 + .024, y, s * .72], [.004, .055, .1], LENS, 4, 'nx'); bx([X0 - .008, 1.02, s * .83], [.008, .16, .07], TAIL, 5, 'px'); }
  mbBox(b, [X1 + .07, .72, 0], [.05, .09, .94], CHROME, 2); mbBox(b, [X0 - .07, .72, 0], [.05, .09, .94], CHROME, 2);
  /* high quality: a cab with seats, a dash and a wheel to look at through the see-through glass, and the driver himself: two flat cut-outs crossed in the driver's seat
     (one seen from the side, one from the front or back), drawn from the same pixel art as the baseline's painted-on driver (rtDrv in gl.js) */
  if (hi) { const SEAT = [58, 42, 36], DASH = [40, 40, 46];
    for (const z of [-.36, .36]) { bx([-.18, 1.2, z], [.27, .07, .27], SEAT, 10); bx([-.44, 1.34, z], [.05, .15, .25], SEAT, 10); }
    bx([.74, 1.36, 0], [.18, .1, .84], DASH, 10); bx([.62, 1.4, -.36], [.06, .03, .03], [22, 22, 24], 10); bx([.1, 1.1, 0], [.55, .02, .84], [34, 30, 28], 10);
    if (S.raceDrivers === false) rtQuad(b, [[-.37, 1.31, -.36], [.38, 1.31, -.36], [.38, 1.79, -.36], [-.37, 1.79, -.36]], [0, 0, 1], [255, 255, 255], 91);
    if (S.raceDrivers === false) rtQuad(b, [[-.1, 1.34, -.62], [-.1, 1.34, -.18], [-.1, 1.82, -.18], [-.1, 1.82, -.62]], [1, 0, 0], [255, 255, 255], 92); }
  for (let i = 1; i < b.p.length; i += 3) b.p[i] += RT_LIFT;   /* the whole body sits a little high on its wheels, 4x4 style, and is narrower than the tyres' outer edges: the wheels show from behind */
  const m = mbFinish(b); m.tris = b.i.length / 3; return m; }
/* its wheel: eight flat sides, a steel rim and a chrome centre */
function buildSquareWheel() { const b = MB(), RO = .476, HW = .158, n = 8, TYRE = [30, 29, 28], RIM = [176, 170, 160], CHROME = [200, 202, 206], P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  for (let k = 0; k < n; k++) { const a0 = k / n * 2 * Math.PI, a1 = (k + 1) / n * 2 * Math.PI, am = (a0 + a1) / 2;
    rtQuad(b, [P(RO, a0, -HW), P(RO, a1, -HW), P(RO, a1, HW), P(RO, a0, HW)], [Math.cos(am), Math.sin(am), 0], TYRE, 8);
    for (const s of [-1, 1]) { rtQuad(b, [P(RO, a0, s * HW), P(RO, a1, s * HW), P(.3, a1, s * HW), P(.3, a0, s * HW)], [0, 0, s], TYRE, 8);
      rtTri(b, [P(.3, a0, s * HW), P(.3, a1, s * HW), [0, 0, s * (HW - .04)]], [0, 0, s], k % 2 ? RIM : CHROME, k % 2 ? 9 : 2); } }
  const m = mbFinish(b); m.tris = b.i.length / 3; return m; }

/* ===== map skins: the same land and the same three courses, repainted =====
   pal = eight colours for the ground program: open ground (two tones), woods, road, wheel ruts, mud / water, rock, far hills.
   zen / hor = the sky overhead and at the horizon; fog = the haze. mode 0 = the original look, 1 = flat cartoon colours, 2 = the same with a rainbow road.
   Skins other than the first are cartoon-shaded: three flat steps of light, hard shadow edges, bolder outlines. They change the look only, not the grip. */
const RT_MAPS = [
  { name: 'Orchard (original)', mode: 0, wat: [[.30, .86, .82], [.03, .33, .52]] },
  { name: 'Beach', mode: 1, wat: [[.30, .92, .86], [.02, .36, .58]], scen: { k: 'palm', c: { t: [128, 96, 56], a: [38, 160, 60], b: [74, 192, 72] } }, pal: [.99, .93, .76, .97, .89, .70, .66, .84, .50, .90, .80, .58, .82, .70, .48, .08, .84, .86, .90, .87, .80, .80, .95, .92], zen: [.10, .52, .96], hor: [.66, .92, 1], fog: [.80, .96, .99] },
  { name: 'Snow', mode: 1, scen: { k: 'pine', c: { t: [90, 64, 44], a: [34, 104, 70], b: [250, 252, 255] } },  pal: [.95, .97, 1, .86, .90, .97, .70, .79, .88, .72, .79, .88, .58, .66, .79, .60, .83, .94, .55, .58, .65, .91, .94, .98], zen: [.34, .55, .84], hor: [.87, .93, .98], fog: [.89, .94, .98] },
  { name: 'Desert', mode: 1, scen: { k: 'cactus', c: { a: [60, 140, 70], b: [84, 164, 84] } },  pal: [.94, .62, .30, .86, .52, .24, .64, .52, .24, .99, .83, .56, .88, .70, .44, .56, .32, .18, .72, .34, .20, .93, .62, .36], zen: [.18, .48, .88], hor: [.99, .87, .62], fog: [.97, .85, .64] },
  { name: 'Autumn', mode: 1, scen: { k: 'round', c: { t: [96, 64, 40], a: [226, 120, 30], b: [200, 60, 30], c: [238, 176, 40] } },  pal: [.88, .62, .18, .80, .40, .14, .56, .26, .12, .64, .47, .30, .50, .36, .24, .34, .24, .16, .52, .50, .47, .82, .54, .22], zen: [.28, .50, .82], hor: [.99, .85, .66], fog: [.95, .83, .68] },
  /* Arizona (was Red planet): red-rock country, saguaros and buttes, Route 66 diners, motels and gas pumps */
  { name: 'Arizona', mode: 1, dry: false, scen: { k: 'arizona', c: { a: [60, 140, 70], b: [84, 164, 84], r: [[176, 72, 44], [214, 120, 72], [150, 58, 38], [232, 186, 140]], s: [120, 124, 70] } },  pal: [.86, .50, .30, .80, .44, .26, .52, .50, .30, .92, .74, .54, .80, .60, .42, .50, .30, .20, .66, .26, .16, .78, .42, .30], zen: [.16, .42, .84], hor: [.98, .82, .62], fog: [.96, .80, .62] },
  { name: 'Starlight run', mode: 2, night: true, scen: { k: 'crystal', c: { a: [90, 230, 255], b: [255, 110, 210], c: [170, 120, 255] } },  pal: [.05, .05, .13, .08, .06, .18, .04, .04, .10, 1, 1, 1, 1, 1, 1, .10, .30, .62, .15, .12, .26, .05, .05, .13], zen: [.02, .02, .08], hor: [.11, .06, .24], fog: [.07, .05, .16] },
  { name: 'Apple orchard', mode: 1, scen: { k: 'apple', dense: true, c: { t: [104, 70, 44], a: [60, 160, 50], b: [88, 188, 62], c: [226, 36, 36] } }, wat: [[.30, .86, .82], [.03, .33, .52]], pal: [.46, .78, .28, .40, .70, .24, .20, .55, .20, .80, .62, .40, .62, .46, .28, .20, .55, .90, .60, .60, .62, .55, .80, .40], zen: [.20, .50, .95], hor: [.75, .90, 1], fog: [.82, .93, .98] },
  { name: 'Lavender fields', mode: 1, scen: { k: 'round', c: { t: [92, 70, 52], a: [74, 112, 62], b: [104, 146, 76], c: [168, 132, 214] } }, wat: [[.42, .72, .86], [.10, .34, .58]], pal: [.62, .52, .80, .54, .44, .72, .24, .40, .22, .86, .74, .52, .72, .60, .42, .30, .52, .68, .80, .74, .62, .58, .58, .78], zen: [.24, .50, .92], hor: [.96, .86, .80], fog: [.93, .88, .92] },   /* replaced Toy box (still at the end of the list, shown only with the lookToyBox switch) */
  { name: 'Sunburst', mode: 1, scen: { k: 'spire', c: { a: [20, 90, 230], b: [230, 40, 40] } }, wat: [[.20, .60, 1], [.05, .20, .70]], pal: [1, .85, .15, .97, .78, .10, 1, .55, .10, .85, .15, .15, .60, .08, .10, .10, .40, .95, .10, .30, .80, 1, .70, .20], zen: [.20, .45, 1], hor: [1, .90, .50], fog: [1, .90, .60] },
  { name: 'Red rover', mode: 1, scen: { k: 'crystal', c: { a: [250, 215, 30], b: [40, 110, 240], c: [255, 255, 255] } }, wat: [[1, .85, .20], [.85, .45, .05]], pal: [.90, .12, .12, .80, .08, .10, .15, .35, .90, 1, .95, .80, .85, .75, .60, 1, .85, .20, .15, .35, .90, .95, .30, .20], zen: [.15, .30, .90], hor: [1, .85, .75], fog: [1, .88, .80] },
  { name: 'Candy land', mode: 1, scen: { k: 'candy', c: { t: [250, 240, 220], a: [255, 90, 150], b: [255, 255, 255] } }, pal: [.99, .76, .88, .97, .68, .82, .62, .95, .78, 1, .94, .78, .92, .80, .60, .56, .32, .20, .80, .70, .98, .88, .74, .96], zen: [.52, .68, 1], hor: [1, .84, .94], fog: [1, .88, .95] },
  { name: 'Volcano', mode: 1, scen: { k: 'spire', c: { a: [44, 36, 38], b: [96, 42, 30] } }, pal: [.20, .17, .17, .28, .20, .18, .36, .13, .08, .46, .41, .38, .30, .25, .24, 1, .45, .04, .13, .12, .13, .34, .14, .10], zen: [.20, .07, .10], hor: [.95, .42, .14], fog: [.56, .22, .12] },
  { name: 'Glacier', mode: 1, scen: { k: 'crystal', c: { a: [170, 225, 255], b: [120, 190, 250], c: [220, 245, 255] } }, pal: [.72, .93, 1, .62, .87, .98, .80, .95, 1, .30, .55, .84, .24, .46, .76, .08, .42, .86, .56, .70, .90, .62, .82, .96], zen: [.10, .30, .72], hor: [.62, .90, 1], fog: [.72, .92, 1] },
  { name: 'Jungle', mode: 1, wat: [[.24, .78, .68], [.03, .30, .42]], scen: { k: 'palm', c: { t: [96, 70, 44], a: [18, 110, 40], b: [40, 140, 50] } }, pal: [.20, .66, .20, .14, .54, .22, .05, .34, .12, .80, .56, .28, .62, .40, .20, .20, .58, .48, .46, .50, .40, .10, .42, .26], zen: [.18, .58, .88], hor: [.78, .95, .84], fog: [.64, .88, .74] }, { name: 'City block', mode: 1, scen: { k: 'city', c: {} }, pal: [.52,.52,.54, .46,.46,.50, .34,.36,.40, .20,.20,.23, .34,.32,.30, .30,.46,.62, .55,.55,.58, .50,.56,.66], zen: [.28,.52,.88], hor: [.80,.88,.96], fog: [.72,.78,.88] }, { name: 'Toxic waste', mode: 1, wat: [[.62,1,.12],[.10,.42,.06]], scen: { k: 'drum', c: { a: [250, 200, 20], b: [40, 44, 40], g: [120, 255, 40] } }, pal: [.30,.30,.34, .26,.24,.34, .16,.30,.14, .30,.11,.09, .13,.06,.06, .46,.95,.12, .34,.30,.38, .24,.34,.22], zen: [.20,.30,.18], hor: [.66,.86,.30], fog: [.50,.70,.26] }, { name: 'Amusement park', mode: 1, scen: { k: 'park', c: {} }, pal: [.36,.84,.34, .98,.80,.26, .92,.30,.52, .46,.44,.58, .34,.32,.46, .22,.62,1, .94,.42,.30, .56,.42,.92], zen: [.22,.48,1], hor: [1,.90,.78], fog: [.92,.82,.92] }, { name: 'Inside the body', mode: 1, wat: [[.86,.22,.30],[.30,.02,.08]], scen: { k: 'body', c: {} }, pal: [.96,.52,.68, .90,.38,.58, .76,.22,.42, .99,.82,.70, .90,.68,.58, .72,.10,.20, .62,.20,.32, .48,.10,.20], zen: [.34,.03,.07], hor: [.62,.12,.16], fog: [.52,.10,.14] }, { name: 'Nightmare', mode: 1, night: true, wat: [[.42,.04,.10],[.05,0,.03]], scen: { k: 'dead', dense: true, c: { t: [26, 16, 30], e: [255, 232, 60], w: [240, 240, 230], r: [210, 20, 32] } }, pal: [.14,.08,.18, .10,.06,.14, .06,.10,.10, .34,.30,.38, .22,.18,.26, .50,.04,.12, .16,.10,.20, .08,.04,.12], zen: [.02,0,.05], hor: [.40,.04,.10], fog: [.16,.02,.09] },
  { name: 'New York', mode: 1, scen: { k: 'city', c: { f: [[160,80,60],[140,70,56],[120,120,132],[176,150,116],[90,110,142],[204,192,172]], H0: 42, H1: 50, rows: 12 } }, pal: [.52,.52,.55, .44,.44,.48, .36,.38,.34, .17,.17,.20, .26,.26,.28, .30,.44,.58, .58,.58,.60, .50,.56,.66], zen: [.34,.52,.90], hor: [.96,.82,.66], fog: [.84,.76,.70] },
  { name: 'Las Vegas', mode: 1, night: true, scen: { k: 'vegas', c: { f: [[96,60,150],[60,70,150],[150,60,110],[50,90,130]], neon: true, H0: 13, H1: 12, rows: 4 } }, pal: [.46,.30,.22, .40,.26,.20, .30,.20,.20, .10,.10,.15, .20,.15,.20, .20,.10,.40, .40,.26,.30, .20,.10,.24], zen: [.02,0,.08], hor: [.56,.10,.44], fog: [.24,.05,.24] },
  { name: 'Hell', mode: 1, wat: [[1,.55,.10],[.62,.10,.02]], scen: { k: 'hell', dense: true, c: { a: [235, 70, 16], b: [255, 214, 50] } }, pal: [.20,.05,.05, .32,.08,.04, .12,.03,.03, .24,.20,.22, .12,.08,.08, .95,.38,.06, .42,.10,.08, .36,.06,.04], zen: [.14,.01,.01], hor: [.92,.30,.05], fog: [.52,.12,.04] },
  { name: 'Catering', mode: 1, wat: [[.62,.36,.14],[.32,.16,.06]], scen: { k: 'catering', dense: true, c: { s: [216, 220, 228], r: [196, 30, 40] } }, pal: [.97,.94,.88, .93,.89,.80, .84,.80,.74, .56,.10,.18, .40,.06,.12, .56,.32,.12, .76,.77,.82, .92,.86,.72], zen: [.62,.76,.96], hor: [1,.94,.82], fog: [.94,.88,.80] },
  { name: 'Romania', mode: 1, scen: { k: 'romania', dense: true, c: { t: [60, 42, 30], a: [20, 62, 44], b: [34, 88, 56] } }, pal: [.14,.28,.14, .18,.32,.16, .06,.16,.08, .42,.32,.24, .30,.22,.16, .20,.32,.42, .46,.46,.52, .20,.26,.36], zen: [.20,.24,.46], hor: [.80,.72,.78], fog: [.60,.60,.70] },
  { name: 'Hurricane', mode: 1, wat: [[.42,.56,.52],[.07,.16,.18]], scen: { k: 'storm', dense: true, c: { t: [70, 52, 36], a: [34, 62, 40], b: [54, 86, 52], d: [150, 156, 166] } }, pal: [.18,.30,.22, .22,.34,.26, .10,.20,.14, .24,.26,.30, .16,.18,.22, .36,.50,.48, .40,.44,.46, .30,.36,.38], zen: [.08,.11,.14], hor: [.50,.57,.55], fog: [.38,.44,.44] },
  { name: 'The Moon', mode: 1, night: true, dry: true, scen: { k: 'moon', dense: true, c: {} }, pal: [.66,.66,.68, .56,.56,.60, .34,.34,.38, .42,.42,.47, .30,.30,.34, .46,.46,.52, .50,.50,.55, .40,.40,.46], zen: [0,0,.01], hor: [.04,.04,.07], fog: [.05,.05,.08] },
  { name: 'Spooky forest', mode: 1, night: true, wat: [[.22,.34,.16],[.03,.08,.05]], scen: { k: 'spooky', dense: true, c: { t: [24, 18, 28], a: [14, 28, 26], b: [24, 44, 36] } }, pal: [.10,.16,.14, .08,.13,.12, .05,.09,.08, .26,.20,.18, .17,.13,.12, .16,.26,.14, .22,.22,.28, .08,.08,.16], zen: [.02,.02,.09], hor: [.20,.17,.34], fog: [.12,.14,.22] },
  { name: 'London 1890s', mode: 1, night: true, wat: [[.22,.26,.22],[.04,.06,.05]], scen: { k: 'london', c: { f: [[120,56,44],[92,72,62],[150,118,88],[104,64,56],[132,96,70]], H0: 12, H1: 6, rows: 3 } }, pal: [.30,.28,.26, .26,.25,.24, .20,.22,.20, .40,.36,.32, .28,.25,.22, .16,.20,.18, .36,.34,.34, .20,.22,.26], zen: [.03,.04,.07], hor: [.34,.32,.24], fog: [.26,.26,.22] },
  /* the tropics, all soft and bright: pale sands, turquoise and mint water, flowering bushes, no hard primary colours */
  { name: 'Lagoon', mode: 1, wat: [[.38, .96, .90], [.04, .46, .62]], scen: { k: 'tropic', c: { t: [150, 112, 72], a: [60, 186, 120], b: [96, 214, 140], c: [255, 128, 168], d: [255, 214, 120], e: [72, 200, 210] } }, pal: [1, .96, .88, .98, .92, .82, .48, .86, .62, .95, .86, .72, .86, .76, .62, .12, .88, .86, .93, .90, .86, .70, .95, .90], zen: [.16, .62, .95], hor: [.72, .96, 1], fog: [.84, .98, .98] },
  { name: 'Coral coast', mode: 1, wat: [[.50, .96, .86], [.10, .52, .62]], scen: { k: 'tropic', c: { t: [160, 116, 80], a: [70, 180, 130], b: [110, 206, 150], c: [255, 150, 130], d: [255, 236, 170], e: [255, 140, 120] } }, pal: [1, .84, .78, .99, .80, .74, .40, .80, .60, .98, .90, .80, .90, .74, .66, .30, .90, .82, .96, .86, .82, .78, .92, .86], zen: [.30, .64, .94], hor: [.96, .90, .92], fog: [.98, .92, .92] },
  { name: 'Sunset bay', mode: 1, wat: [[.42, .86, .86], [.12, .36, .56]], scen: { k: 'tropic', c: { t: [130, 92, 64], a: [56, 150, 104], b: [84, 176, 120], c: [255, 120, 150], d: [255, 190, 110], e: [180, 120, 220] } }, pal: [1, .86, .62, .98, .80, .58, .36, .64, .46, .96, .82, .66, .86, .68, .52, .20, .74, .80, .88, .76, .70, .80, .66, .78], zen: [.42, .46, .86], hor: [1, .78, .62], fog: [1, .84, .74] },
  { name: 'Hidden cove', mode: 1, wat: [[.30, .94, .86], [.02, .40, .52]], scen: { k: 'tropic', c: { t: [120, 92, 60], a: [36, 150, 100], b: [70, 182, 120], c: [255, 110, 160], d: [250, 240, 150], e: [120, 210, 190] } }, pal: [.62, .90, .58, .56, .84, .52, .20, .62, .42, .98, .92, .78, .88, .78, .62, .10, .80, .82, .72, .80, .76, .52, .84, .74], zen: [.12, .60, .92], hor: [.76, .98, .94], fog: [.78, .96, .92] },
  { name: 'Pineapple island', mode: 1, wat: [[.40, .95, .95], [.04, .42, .66]], scen: { k: 'tropic', c: { t: [156, 118, 70], a: [70, 190, 100], b: [120, 214, 110], c: [255, 170, 90], d: [255, 236, 120], e: [255, 196, 90] } }, pal: [1, .95, .70, .98, .90, .62, .46, .82, .40, .99, .88, .70, .90, .76, .56, .20, .86, .92, .94, .88, .74, .66, .90, .84], zen: [.18, .58, .98], hor: [.86, .97, 1], fog: [.90, .98, .96] },
  /* louder still: saturated turquoise water, bright white-gold sand, hot flowers; and Jamaica, golden sand with vivid greens (nothing dark) */
  { name: 'Turquoise reef', mode: 1, wat: [[.10, 1, .92], [0, .56, .78]], scen: { k: 'tropic', c: { t: [150, 104, 62], a: [0, 200, 120], b: [40, 236, 130], c: [255, 50, 150], d: [255, 222, 0], e: [0, 220, 235] } }, pal: [1, .95, .74, .99, .9, .64, .1, .8, .5, .99, .86, .62, .88, .72, .5, 0, .92, .9, .97, .93, .86, .3, .9, .82], zen: [0, .56, 1], hor: [.52, 1, 1], fog: [.7, 1, .97] },
  { name: 'Jamaica', mode: 1, wat: [[.05, 1, .82], [0, .5, .58]], scen: { k: 'tropic', c: { t: [140, 96, 50], a: [0, 176, 64], b: [70, 222, 40], c: [255, 40, 60], d: [255, 212, 0], e: [0, 190, 90] } }, pal: [1, .86, .48, .98, .8, .4, .06, .74, .24, .97, .76, .44, .82, .6, .34, 0, .86, .76, .99, .88, .64, .14, .8, .32], zen: [0, .5, 1], hor: [.62, .96, 1], fog: [.8, 1, .9] },
  /* the island's own looks (any look works on the island; these are made for it): tropical paradise, Hawaiian lava island, Scottish highland isle */
  { name: 'Paradise island', isle: 'tropic', mode: 1, wat: [[0, 1, .9], [0, .34, .78]], scen: { k: 'tropic', c: { t: [150, 108, 64], a: [10, 170, 70], b: [50, 210, 90], c: [255, 60, 150], d: [255, 214, 40], e: [0, 200, 230] } }, pal: [1, .95, .72, .98, .90, .62, .05, .62, .22, .95, .86, .66, .85, .72, .52, .10, .90, .85, .56, .50, .44, .10, .58, .32], zen: [0, .40, .98], hor: [.52, .88, 1], fog: [.70, .92, 1] },
  { name: 'Lava island', isle: 'lava', mode: 1, wat: [[.10, .80, .82], [0, .22, .42]], scen: { k: 'tropic', c: { t: [70, 56, 44], a: [20, 130, 60], b: [50, 160, 70], c: [255, 90, 40], d: [255, 190, 60], e: [255, 120, 40] } }, pal: [.20, .19, .20, .27, .25, .25, .12, .46, .20, .40, .36, .34, .26, .24, .24, .32, .12, .08, .13, .12, .13, .18, .36, .22], zen: [.16, .38, .74], hor: [.98, .70, .52], fog: [.84, .70, .64] },
  { name: 'Highland isle', isle: 'scot', mode: 1, wat: [[.28, .52, .56], [.03, .14, .22]], scen: { k: 'pine', c: { t: [80, 60, 44], a: [30, 70, 50], b: [220, 226, 230] } }, pal: [.40, .56, .30, .50, .40, .50, .14, .30, .18, .58, .54, .48, .44, .40, .34, .30, .26, .20, .50, .50, .52, .36, .44, .40], zen: [.34, .46, .64], hor: [.80, .84, .88], fog: [.80, .84, .88] },
  { name: 'Toy box', hidden: true, mode: 1, scen: { k: 'round', c: { t: [30, 70, 210], a: [230, 40, 40], b: [250, 210, 30], c: [40, 170, 70] } }, wat: [[.95, .30, .25], [.60, .05, .08]], pal: [.15, .40, .95, .10, .33, .85, .95, .80, .10, 1, .85, .15, .90, .65, .05, .90, .15, .15, .90, .20, .20, .30, .50, .95], zen: [.10, .30, .85], hor: [.60, .85, 1], fog: [.70, .88, 1] },
];
for (const K of RT_MAPS) if (K.pal) K.pal = new Float32Array(K.pal);
function rtMap() { return RT_MAPS[clamp(Math.round(+(S.raceMap ?? 0)), 0, RT_MAPS.length - 1)]; }
