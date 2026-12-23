/* ===== IMPS: seven little demons on little motorbikes =====
   Half the height of a person, black or near-black, two little white eyes and no mouth, little horns (in the Nightmare character's
   spirit), each dressed his own way and on his own bike, and each with a cape that streams and flutters with the bike's speed (a chain of
   linked points pulled back by the wind and down by gravity, so it swings when they turn, brake or jump).
   They race as computer riders on the same motorcycle physics as the player's bike (scaled down). Who races:
   Settings > "Imps race on motorbikes" (raceImps): off / spooky looks / every race. They take the place of computer trucks. */
const IMP_BASE = Object.assign({}, BIKE_BASE, { mass: 150, com: [0, .46, 0], wheelX: [.56, -.54], wheelR: .27, mountY: .58, tyreW: .06, pMul: .13, bMul: .1, kMul: .15, dMul: .15, iMul: .14 });
const IMPS = [
  { name: 'Grizzle', bike: 'chopper', skin: [24, 24, 28], outfit: 'biker', cape: [150, 20, 20], body: [70, 44, 30] },
  { name: 'Snitch', bike: 'motocross', skin: [14, 14, 16], outfit: 'racer', cape: [230, 110, 20], body: [230, 110, 20] },
  { name: 'Mohawk', bike: 'sport', skin: [30, 30, 34], outfit: 'punk', cape: [20, 20, 22], body: [40, 40, 44] },
  { name: 'Pip', bike: 'scooter', skin: [20, 20, 24], outfit: 'scarf', cape: [110, 40, 150], body: [180, 170, 150] },
  { name: 'Sir Nub', bike: 'chopper', skin: [36, 36, 40], outfit: 'knight', cape: [30, 60, 150], body: [150, 150, 160] },
  { name: 'Barnacle', bike: 'motocross', skin: [18, 18, 20], outfit: 'pirate', cape: [20, 20, 20], body: [160, 30, 30] },
  { name: 'Lord Squib', bike: 'sport', skin: [12, 12, 14], outfit: 'king', cape: [120, 10, 60], body: [220, 180, 40] }];
function impsWanted() { const m = S.raceImps || 'spooky looks'; if (m === 'off') return 0; return m === 'every race' || SPECIAL_LOOKS.includes(rtMap().name) ? 7 : 0; }
function impMake(A, k) { const I = IMPS[k % IMPS.length], B = A.body, mp = V.sub(B.x, Q.rot(B.q, B.com)); A.special = 'imp'; A.imp = I; A.name = I.name; A.base = IMP_BASE;
  const mk = (front, x) => ({ front, side: 1, x, z: 0, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
  A.wheels = [mk(true, IMP_BASE.wheelX[0]), mk(false, IMP_BASE.wheelX[1])]; A.topMul = 1.3; A.mode = '2WD';
  B.com = IMP_BASE.com.slice(); B.setMass(IMP_BASE.mass, [1.4, .9, .5]); B.x = V.add(mp, Q.rot(B.q, B.com)); B.x[1] += .1;
  B.obbs = [{ c: V.sub([0, .45, 0], B.com), h: [.7, .25, .22], mu: .5 }]; B.spheres = [{ c: V.sub([-.05, .95, 0], B.com), r: .22 }]; A.cape = null; }
/* imps come after the Devil and the Reaper have taken their places: they fill the rest of the computer field, and seven more join if there's room */
{ const o = startRallyRace; startRallyRace = function () { const r = o.apply(this, arguments); try { const n = impsWanted(); if (n) { let k = 0; for (const A of AIS) if (!A.special && k < n) impMake(A, k++); } } catch (e) { console.warn('imps', e); } return r; }; }
/* ---- the cape: a 2 x 6 cloth of points hung from the shoulders, pulled back by the wind of the ride and down by gravity ---- */
function capeStep(C, aL, aR, vel, dt) { const N = 6, len = .12, g = Math.max(GRAV, .5);
  if (!C.p) { C.p = []; C.o = []; for (let i = 0; i < N; i++) for (const a of [aL, aR]) { const p = [a[0], a[1] - i * len, a[2]]; C.p.push(p); C.o.push(p.slice()); } }
  const t = (RTIME || 0), wind = V.mul(vel, -1), flut = .6 + Math.min(1, V.len(vel) / 15);
  for (let i = 2; i < C.p.length; i++) { const p = C.p[i], o = C.o[i], row = i >> 1, f = Math.sin(t * 13 + row * 1.3 + (i & 1) * .7) * flut;
    const acc = [wind[0] * .9 * (row / N) + f * (Math.random() - .5) * 2, -g + wind[1] * .3 + f * 1.4, wind[2] * .9 * (row / N) + f * (Math.random() - .5) * 2];
    const nx = [p[0] + (p[0] - o[0]) * .96 + acc[0] * dt * dt, p[1] + (p[1] - o[1]) * .96 + acc[1] * dt * dt, p[2] + (p[2] - o[2]) * .96 + acc[2] * dt * dt]; C.o[i] = p.slice(); C.p[i] = nx; }
  C.p[0] = aL.slice(); C.p[1] = aR.slice(); C.o[0] = aL.slice(); C.o[1] = aR.slice();
  const wd = V.len(V.sub(aL, aR));
  for (let it = 0; it < 4; it++) { for (let i = 2; i < C.p.length; i++) { const j = i - 2, a = C.p[j], b = C.p[i], d = V.sub(b, a), l = V.len(d) || 1e-4, k = (l - len) / l; const pin = j < 2; if (pin) C.p[i] = V.sub(b, V.mul(d, k)); else { C.p[i] = V.sub(b, V.mul(d, k * .5)); C.p[j] = V.add(a, V.mul(d, k * .5)); } }
    for (let r = 1; r < N; r++) { const a = C.p[r * 2], b = C.p[r * 2 + 1], d = V.sub(b, a), l = V.len(d) || 1e-4, k = (l - wd * (1 + r * .08)) / l * .5; C.p[r * 2] = V.add(a, V.mul(d, k)); C.p[r * 2 + 1] = V.sub(b, V.mul(d, k)); } } }
function capeDraw(draw, U, C, col) { if (!C.p || !MESH.capeBox) MESH.capeBox = MESH.capeBox || (() => { const b = MB(); mbBox(b, [0, 0, 0], [.5, .5, .5], [255, 255, 255], 11); return mbFinish(b); })(); if (!C.p) return;
  if (!C.mesh) { const b = MB(); mbBox(b, [0, 0, 0], [.5, .5, .5], col, 11); C.mesh = mbFinish(b); }
  for (let r = 0; r + 1 < C.p.length / 2; r++) { const a = V.mul(V.add(C.p[r * 2], C.p[r * 2 + 1]), .5), b = V.mul(V.add(C.p[r * 2 + 2], C.p[r * 2 + 3]), .5), w0 = V.sub(C.p[r * 2 + 1], C.p[r * 2]);
    const dn = V.sub(b, a), L = V.len(dn) || 1e-3, y = V.mul(dn, 1 / L), xw = V.len(w0) || .2, xv = V.norm(V.sub(w0, V.mul(y, V.dot(w0, y)))), zv = V.cross(xv, y);
    const q = qFromAxes(xv, y, zv); draw(C.mesh, U, M4.trs(V.mul(V.add(a, b), .5), q, [xw * 1.05, L * 1.15, .02])); } }
function qFromAxes(x, y, z) { const m00 = x[0], m11 = y[1], m22 = z[2], tr = m00 + m11 + m22; let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, .25 * s]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(y[0] + x[1]) / s, .25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, .25 * s, (x[1] - y[0]) / s]; } return Q.norm(q); }
/* ---- the pictures: each bike and each imp ---- */
function impBikeMesh(kind, b) { const MT = [150, 150, 158], DK = [26, 26, 28], R = IMP_BASE.wheelR, HORN = [236, 226, 200], RED = [180, 24, 20];
  const horns = (x, y, z) => { for (const s of [-1, 1]) mbPrism(b, [x, y, z + s * .06], [x - .05, y + .14, z + s * .14], .035, .005, HORN, 11, 5); };
  if (kind === 'chopper') { mbPrism(b, [.25, .78, 0], [.62, .27, 0], .025, .025, MT, 11, 6); mbBox(b, [.05, .58, 0], [.18, .08, .1], RED, 11); mbBox(b, [-.18, .52, 0], [.2, .04, .09], DK, 11); mbBox(b, [-.05, .36, 0], [.14, .1, .09], MT, 11);
    mbPrism(b, [.25, .78, -.05], [.12, 1.02, -.18], .015, .015, MT, 11, 5); mbPrism(b, [.25, .78, .05], [.12, 1.02, .18], .015, .015, MT, 11, 5); mbPrism(b, [-.1, .3, .1], [-.6, .34, .14], .03, .03, MT, 11, 6); horns(.3, .78, 0); mbBox(b, [.32, .72, 0], [.03, .04, .05], [255, 240, 200], 39); }
  else if (kind === 'motocross') { mbBox(b, [.05, .58, 0], [.25, .06, .08], [230, 110, 20], 11); mbBox(b, [-.2, .62, 0], [.24, .03, .07], DK, 11); mbBox(b, [.38, .7, 0], [.04, .1, .1], [240, 240, 240], 11); mbPrism(b, [.33, .8, 0], [.55, .28, 0], .02, .02, MT, 11, 6);
    mbBox(b, [.32, .82, 0], [.02, .02, .2], DK, 11); mbBox(b, [-.48, .52, 0], [.15, .02, .06], [230, 110, 20], 11); mbBox(b, [.52, .5, 0], [.12, .02, .05], [230, 110, 20], 11); horns(.36, .8, 0); }
  else if (kind === 'scooter') { mbBox(b, [-.12, .42, 0], [.3, .14, .16], [110, 190, 170], 11); mbBox(b, [-.15, .6, 0], [.2, .04, .1], DK, 11); mbBox(b, [.32, .5, 0], [.06, .28, .14], [110, 190, 170], 11); mbBox(b, [.34, .82, 0], [.04, .04, .16], MT, 11);
    mbBox(b, [.39, .72, 0], [.02, .05, .05], [255, 240, 200], 39); mbBox(b, [.1, .3, 0], [.18, .02, .14], DK, 11); horns(.36, .86, 0); }
  else { mbBox(b, [.15, .55, 0], [.3, .14, .12], [40, 40, 44], 11); mbBox(b, [.32, .66, 0], [.12, .12, .12], RED, 11, null, p => Q.rot(Q.axis([0, 0, 1], .5), p)); mbBox(b, [-.22, .6, 0], [.18, .04, .08], DK, 11); mbBox(b, [-.42, .66, 0], [.1, .05, .07], RED, 11);
    mbBox(b, [.44, .62, 0], [.02, .04, .06], [255, 240, 200], 39); mbPrism(b, [.36, .7, 0], [.55, .27, 0], .02, .02, MT, 11, 6); horns(.38, .74, 0); } }
function impRiderMesh(I, b, kind) { const SK = I.skin, EYE = [250, 250, 250], HORN = [60, 20, 20], O = I.body, seatY = kind === 'chopper' ? .56 : kind === 'scooter' ? .64 : .66, lean = kind === 'sport' ? .55 : kind === 'chopper' ? -.1 : .3, hx = kind === 'chopper' ? -.15 : -.08;
  const rot = p => Q.rot(Q.axis([0, 0, 1], -lean), p), at = (x, y, z) => { const r = rot([x, y, z]); return [hx + r[0], seatY + r[1], r[2]]; };
  mbBox(b, at(0, .14, 0), [.09, .14, .1], SK, 11, null, rot); mbBox(b, at(.02, .36, 0), [.1, .1, .1], SK, 11, null, rot);   /* body and a big head */
  for (const z of [-.04, .04]) mbBox(b, at(.12, .38, z), [.005, .02, .015], EYE, 39, null, rot);   /* little white eyes, no mouth */
  for (const s of [-1, 1]) mbPrism(b, at(.02, .45, s * .06), at(-.01, .55, s * .09), .025, .003, HORN, 11, 5);
  for (const s of [-1, 1]) { mbPrism(b, at(.03, .22, s * .09), at(.2, .2, s * .12), .025, .02, SK, 11, 5); mbPrism(b, [hx, seatY, s * .07], [hx + .18, seatY - .18, s * .1], .03, .025, SK, 11, 5); }
  /* outfits */
  const OUT = I.outfit;
  if (OUT === 'biker') { mbBox(b, at(0, .15, 0), [.1, .12, .105], O, 11, null, rot); mbBox(b, at(.02, .43, 0), [.105, .025, .105], [180, 20, 20], 11, null, rot); }
  if (OUT === 'racer') { mbBox(b, at(0, .15, 0), [.1, .13, .105], O, 11, null, rot); mbBox(b, at(.02, .37, 0), [.115, .115, .115], [240, 240, 240], 11, null, rot); mbBox(b, at(.13, .37, 0), [.01, .04, .08], [20, 24, 30], 11, null, rot); for (const z of [-.04, .04]) mbBox(b, at(.14, .38, z), [.005, .02, .015], EYE, 39, null, rot); }
  if (OUT === 'punk') { for (let k = 0; k < 5; k++) mbPrism(b, at(-.06 + k * .03, .46, 0), at(-.06 + k * .03, .56, 0), .02, .004, [220, 30, 40], 11, 4); mbBox(b, at(0, .15, 0), [.1, .12, .105], O, 11, null, rot); }
  if (OUT === 'scarf') { mbBox(b, at(.02, .27, 0), [.11, .03, .11], [220, 60, 60], 11, null, rot); mbBox(b, at(.02, .47, 0), [.09, .04, .09], [60, 120, 200], 11, null, rot); }
  if (OUT === 'knight') { mbBox(b, at(.02, .37, 0), [.11, .11, .11], O, 11, null, rot); mbBox(b, at(.13, .37, 0), [.005, .015, .08], [10, 10, 12], 11, null, rot); mbBox(b, at(0, .15, 0), [.1, .13, .105], O, 11, null, rot); mbPrism(b, at(.02, .48, 0), at(.02, .6, 0), .015, .015, [200, 30, 30], 11, 4); }
  if (OUT === 'pirate') { mbBox(b, at(.02, .44, 0), [.105, .03, .105], O, 11, null, rot); mbBox(b, at(.125, .39, -.04), [.005, .025, .025], [5, 5, 5], 11, null, rot); }
  if (OUT === 'king') { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; mbPrism(b, at(.02 + Math.cos(a) * .07, .46, Math.sin(a) * .07), at(.02 + Math.cos(a) * .07, .52, Math.sin(a) * .07), .02, .006, O, 11, 4); } mbBox(b, at(.02, .465, 0), [.075, .015, .075], O, 11, null, rot); }
  return { shoulders: [at(-.06, .26, -.09), at(-.06, .26, .09)] }; }
function impMeshes(I) { const C = MESH.impM || (MESH.impM = {}); if (C[I.name]) return C[I.name];
  const b = MB(); impBikeMesh(I.bike, b); const sh = impRiderMesh(I, b, I.bike);
  const w = MB(), R = IMP_BASE.wheelR * (I.bike === 'scooter' ? .75 : 1); mbPrism(w, [0, 0, -.05], [0, 0, .05], R, R, [24, 24, 26], 11, 14); mbPrism(w, [0, 0, -.055], [0, 0, .055], R * .6, R * .6, [150, 150, 158], 11, 10);
  return (C[I.name] = { body: mbFinish(b), wheel: mbFinish(w), shoulders: sh.shoulders }); }
function impsDraw(gl, U, draw) { for (const A of AIS) { if (A.special !== 'imp') continue; const B = A.body, M = impMeshes(A.imp), lag = PHYS.aiLag || 0, mp = V.add(V.sub(B.x, Q.rot(B.q, B.com)), [B.v[0] * lag, B.v[1] * lag, B.v[2] * lag]);
    const qd = A.bikeCrash > 0 ? B.q : Q.mul(B.q, Q.axis([1, 0, 0], A.bikeLean || 0)), qi = Q.inv(B.q);
    draw(M.body, U, M4.trs(mp, qd));
    for (const w of A.wheels) { const h0 = w.hub || B.toW(V.sub([w.x, IMP_BASE.wheelR, 0], B.com)), hub = V.add(mp, Q.rot(qd, Q.rot(qi, V.sub(h0, mp)))), q = Q.mul(Q.mul(qd, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang)); draw(M.wheel, U, M4.trs(hub, q)); }
    if (S.impCapes !== false) { const aL = V.add(mp, Q.rot(qd, M.shoulders[0])), aR = V.add(mp, Q.rot(qd, M.shoulders[1])); A.cape = A.cape || {}; const cdt = clamp(RTIME - (A.cape.lt ?? RTIME - 1 / 60), 1 / 240, 1 / 30); A.cape.lt = RTIME; capeStep(A.cape, aL, aR, B.v, cdt); capeDraw(draw, U, A.cape, A.imp.cape); } } }
{ const o = specialsDraw; specialsDraw = function (gl, U, draw) { o(gl, U, draw); try { impsDraw(gl, U, draw); } catch (e) { console.warn('imps draw', e); } }; }
{ const o = specialMeshes; specialMeshes = function (A) { if (A.special === 'imp') return impMeshes(A.imp); return o(A); }; }
