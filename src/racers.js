/* ===== SPECIAL RACERS: the Devil's truck and the Grim Reaper's hearse =====
   THE DEVIL: a demon-shark monster truck half again the size of the others (bigger body, wheels and hit box, and heavier, with the power to
   match). Bat wings sweep back off the cab like flags, horns curl off the roof, the grille is a mouth full of teeth, the headlamps are
   slanted glowing eyes and red gill slits glow down the front wings. Two colours: black with red, or red with black.
   THE GRIM REAPER: a skull in a black hoodie, cigarette lit, scythe sticking up out of the window, in a black hearse of a pickup, normal size,
   with a coffin loose in the open bed. Nothing scripted: roll the hearse or hit something hard enough and the coffin comes out and tumbles
   down the road; it's back in the bed when he's put back on the road (or after half a minute).
   Who races: Settings > "The Devil and the Reaper race" (raceSpecials): off / spooky looks (Hell, Nightmare, Spooky forest) / every race.
   They take the place of the last one or two computer trucks. */
const SPECIAL_LOOKS = ['Hell', 'Nightmare', 'Spooky forest'];
const DEVIL_K = 1.5;
const DEVIL_BASE = Object.assign({}, TRUCK_BASE, { mass: TRUCK_BASE.mass * 2.4, wheelR: TRUCK_BASE.wheelR * DEVIL_K, mountY: TRUCK_BASE.mountY * DEVIL_K, kMul: 2.4, dMul: 1.6, bMul: 2.4, pMul: 2.7, iMul: 2.4 * DEVIL_K * DEVIL_K, tyreW: .16 * DEVIL_K });
function specialsWanted() { const m = S.raceSpecials || 'spooky looks'; if (m === 'off') return 0; if (m === 'every race') return 2; return SPECIAL_LOOKS.includes(rtMap().name) ? 2 : 0; }
function specialMake(A, kind) { A.special = kind; const B = A.body, mp = V.sub(B.x, Q.rot(B.q, B.com));
  if (kind === 'reaper') { A.name = 'The Reaper'; A.coffin = { st: 'bed' }; return; }
  A.name = 'The Devil'; A.devilRed = Math.random() < .5; A.base = DEVIL_BASE;
  for (const w of A.wheels) { w.x = TRUCK_BASE.wheelX[w.ax] * DEVIL_K; w.z = w.side * TRUCK_BASE.track * DEVIL_K; w.ax = undefined; }
  B.com = TRUCK_BASE.com.map(v => v * DEVIL_K); B.setMass(DEVIL_BASE.mass, TRUCK_BASE.dims.map(v => v * DEVIL_K)); B.x = V.add(mp, Q.rot(B.q, B.com)); B.x[1] += .4;
  const sh = truckShape(), c0 = truckCom(); B.obbs = sh.obbs.map(o => ({ c: V.sub(V.mul(V.add(o.c, [0, 0, 0]), DEVIL_K), B.com), h: o.h.map(v => v * DEVIL_K), mu: o.mu })); B.spheres = sh.spheres.map(s => ({ c: V.sub(V.mul(s.c, DEVIL_K), B.com), r: s.r * DEVIL_K })); }
{ const o = startRallyRace; startRallyRace = function () { const r = o.apply(this, arguments); try { const n = Math.min(specialsWanted(), AIS.length); if (n >= 1) specialMake(AIS[AIS.length - 1], 'devil'); if (n >= 2) specialMake(AIS[AIS.length - 2], 'reaper'); } catch (e) { console.warn('specials', e); } return r; }; }
/* the stock drawing skips them; they're drawn here */
function withoutSpecials(fn) { const sp = AIS.filter(A => A.special); if (!sp.length) return fn(); const keep = AIS.slice(); AIS.length = 0; for (const A of keep) if (!A.special) AIS.push(A); try { return fn(); } finally { AIS.length = 0; for (const A of keep) AIS.push(A); } }
{ const o = aiDraw; aiDraw = function (gl, U, draw) { const r = withoutSpecials(() => o(gl, U, draw)); try { specialsDraw(gl, U, draw); } catch (e) { console.warn('specials draw', e); } return r; }; }
{ const o = aiShadow; aiShadow = function (draw) { const r = withoutSpecials(() => o(draw)); try { for (const A of AIS) if (A.special) { const M = specialMeshes(A); draw(M.body, M4.trs(V.sub(A.body.x, Q.rot(A.body.q, A.body.com)), A.body.q, A.special === 'devil' ? [DEVIL_K, DEVIL_K, DEVIL_K] : undefined)); } } catch (e) { } return r; }; }
{ const o = drawPlane; drawPlane = function () { return withoutSpecials(() => o.apply(this, arguments)); }; }
/* ---- building the pictures ---- */
function rTri(b, p0, p1, p2, col, mat) { const n = b.p.length / 3; mbVert(b, p0, col, mat); mbVert(b, p1, col, mat); mbVert(b, p2, col, mat); b.i.push(n, n + 1, n + 2, n, n + 2, n + 1); }
function rTruckBase(b, MAIN, TRIM, GLASS, open) {   /* a pickup in stock-truck units: +x forward, wheels at x 1.68 / -1.62, 0.86 either side, ground at y 0 */
  mbBox(b, [0, .82, 0], [2.65, .3, .98], MAIN, 11);                      /* the body sides and floor */
  mbBox(b, [1.75, 1.2, 0], [.9, .12, .94], MAIN, 11);                    /* the bonnet */
  mbBox(b, [.35, 1.55, 0], [.55, .45, .92], MAIN, 11);                   /* the cab */
  mbBox(b, [.86, 1.6, 0], [.03, .3, .8], GLASS, 11); for (const z of [-.93, .93]) mbBox(b, [.38, 1.62, z], [.42, .26, .02], GLASS, 11);
  mbBox(b, [-.18, 1.62, 0], [.03, .24, .8], GLASS, 11);
  if (open) { mbBox(b, [-1.62, 1.0, .95], [1.02, .32, .04], MAIN, 11); mbBox(b, [-1.62, 1.0, -.95], [1.02, .32, .04], MAIN, 11); mbBox(b, [-2.62, .98, 0], [.04, .28, .94], MAIN, 11); mbBox(b, [-1.62, 1.12, 0], [1.0, .02, .92], [30, 28, 30], 11); }
  mbBox(b, [2.66, .78, 0], [.08, .1, 1.0], TRIM, 11); mbBox(b, [-2.68, .74, 0], [.06, .08, .98], TRIM, 11);
  for (const x of [1.68, -1.62]) for (const z of [-1, 1]) mbBox(b, [x, 1.04, z * .98], [.62, .08, .06], TRIM, 11); }
function rWheel(R, RIM) { const w = MB(); mbPrism(w, [0, 0, -.17], [0, 0, .17], R, R, [22, 22, 24], 11, 18); mbPrism(w, [0, 0, -.18], [0, 0, .18], R * .62, R * .62, RIM, 11, 12);
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; mbBox(w, [Math.cos(a) * R, Math.sin(a) * R, 0], [.05, .04, .17], [14, 14, 16], 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); } return mbFinish(w); }
function devilMesh(red) { const MAIN = red ? [150, 16, 14] : [22, 20, 24], ACC = red ? [24, 20, 22] : [170, 16, 14], GLOW = [255, 60, 20], b = MB();
  rTruckBase(b, MAIN, ACC, [20, 6, 6], true);
  const BONEC = [236, 226, 200], TOOTH = [240, 232, 210], DARK = [8, 4, 4];
  /* the mouth: a black maw across the grille, lips, a full row of teeth top and bottom and two long fangs */
  mbBox(b, [2.7, .98, 0], [.04, .2, .8], DARK, 11); mbBox(b, [2.71, 1.2, 0], [.03, .025, .82], ACC, 11); mbBox(b, [2.71, .76, 0], [.03, .025, .82], ACC, 11);
  for (let k = 0; k < 15; k++) { const z = -.74 + k * .106, w = .045; rTri(b, [2.73, 1.18, z - w], [2.73, 1.18, z + w], [2.745, 1.05 - .02 * Math.sin(k * 1.7), z], TOOTH, 11); rTri(b, [2.73, .78, z - w], [2.73, .78, z + w], [2.745, .9 + .02 * Math.cos(k * 1.3), z], TOOTH, 11); }
  for (const s of [-1, 1]) { mbPrism(b, [2.735, 1.19, s * .42], [2.75, .86, s * .4], .045, .006, TOOTH, 11, 6); mbPrism(b, [2.735, .77, s * .2], [2.75, .98, s * .21], .035, .005, TOOTH, 11, 6); }
  /* eyes: slanted glowing slits under heavy brow ridges */
  for (const s of [-1, 1]) { mbBox(b, [2.62, 1.26, s * .55], [.05, .06, .22], GLOW, 39, null, p => Q.rot(Q.axis([1, 0, 0], s * .35), p)); mbBox(b, [2.6, 1.31, s * .55], [.07, .03, .26], ACC, 11, null, p => Q.rot(Q.axis([1, 0, 0], s * .35), p)); mbBox(b, [2.645, 1.255, s * .55], [.012, .025, .1], [255, 230, 120], 39, null, p => Q.rot(Q.axis([1, 0, 0], s * .35), p)); }
  /* gills: four curved red slits down each front wing, with raised edges */
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = 1.62 - k * .22, tilt = p => Q.rot(Q.axis([0, 0, 1], .35), p); mbBox(b, [x, 1.0, s * .99], [.025, .17 - k * .015, .02], GLOW, 39, null, tilt); mbBox(b, [x + .04, 1.0, s * 1.0], [.012, .18 - k * .015, .025], ACC, 11, null, tilt); }
  /* horns off the cab roof: thick ribbed bases curling up, out and back to sharp tips (smooth, many segments) */
  for (const s of [-1, 1]) { const C = [[.72, 1.96, .55], [.66, 2.16, .66], [.56, 2.36, .77], [.42, 2.53, .86], [.25, 2.66, .91], [.06, 2.75, .91], [-.12, 2.8, .86], [-.28, 2.81, .78], [-.4, 2.78, .7]]; let r = .17;
    for (let k = 0; k < C.length - 1; k++) { const p0 = [C[k][0], C[k][1], s * C[k][2]], p1 = [C[k + 1][0], C[k + 1][1], s * C[k + 1][2]], r1 = r * .8;
      mbPrism(b, p0, p1, r, r1, k % 2 ? BONEC : [222, 210, 182], 11, 10); if (k < 4) mbPrism(b, p0, V.add(p0, V.mul(V.sub(p1, p0), .18)), r * 1.06, r * 1.04, [190, 176, 150], 11, 10); r = r1; } }
  /* spikes: a row along each bed rail, a ridge of them down the hood and over the cab roof */
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const x = -.7 - k * .3, h = .26 + .08 * Math.sin(k * 2.1); mbPrism(b, [x, 1.32, s * .95], [x - .06, 1.32 + h, s * 1.03], .075, .008, ACC, 11, 8); }
  for (let k = 0; k < 5; k++) mbPrism(b, [2.2 - k * .3, 1.38 + k * .02, 0], [2.14 - k * .3, 1.56 + k * .02, 0], .06, .006, ACC, 11, 8);
  for (let k = 0; k < 4; k++) mbPrism(b, [.55 - k * .3, 1.97, 0], [.48 - k * .3, 2.18 - k * .02, 0], .065, .006, ACC, 11, 8);
  /* exhaust stacks behind the cab, glowing at the top */
  for (const s of [-1, 1]) { mbPrism(b, [-.35, 1.2, s * .8], [-.35, 2.35, s * .8], .07, .07, [40, 36, 40], 11, 10); mbPrism(b, [-.35, 2.35, s * .8], [-.35, 2.42, s * .8], .085, .085, ACC, 11, 10); mbPrism(b, [-.35, 2.42, s * .8], [-.35, 2.62, s * .8], .06, .01, GLOW, 39, 8, [255, 200, 60]); }
  /* bat wings: jointed finger bones, a scalloped membrane between them, a clawed thumb; sweeping back and out off the cab like flags */
  const MEM = red ? [60, 8, 10] : [110, 12, 14], MEM2 = red ? [44, 6, 8] : [84, 8, 10], BONE = [16, 14, 16];
  for (const s of [-1, 1]) { const sh = [-.05, 1.9, s * .9], el = [-.9, 2.55, s * 1.4], tips = [[-2.8, 3.0, s * 2.1], [-3.3, 2.15, s * 2.35], [-2.9, 1.4, s * 1.9], [-1.9, 1.2, s * 1.35]];
    mbPrism(b, sh, el, .085, .065, BONE, 11, 8); mbPrism(b, el, V.add(el, [.15, .32, s * .05]), .05, .008, BONEC, 11, 6);   /* arm and thumb claw */
    const knuck = []; for (const t of tips) { const mid = V.add(el, V.mul(V.sub(t, el), .5)), bend = V.add(mid, [0, .12, 0]); mbPrism(b, el, bend, .05, .04, BONE, 11, 7); mbPrism(b, bend, t, .04, .015, BONE, 11, 7); knuck.push(bend); }
    /* membrane: each panel between two fingers is a fan of thin slices, its trailing edge scalloped inward */
    const anchor = [sh, ...tips];
    for (let k = 0; k < anchor.length - 1; k++) { const a = anchor[k], c = anchor[k + 1], N = 6;
      for (let n = 0; n < N; n++) { const t0 = n / N, t1 = (n + 1) / N, sc = t => .38 * Math.sin(t * Math.PI), edge = t => { const p = V.add(a, V.mul(V.sub(c, a), t)); return [p[0] + sc(t), p[1] - .04 * sc(t), p[2] - s * .18 * sc(t)]; };
        rTri(b, el, edge(t0), edge(t1), (n + k) % 2 ? MEM : MEM2, 11); } } }
  /* the tail: a curling segmented devil's tail off the back with a spade tip */
  { let p0 = [-2.62, 1.2, .62]; const T = [[-2.75, 1.55, .66], [-2.82, 1.9, .7], [-2.8, 2.2, .72], [-2.7, 2.42, .72], [-2.56, 2.55, .7]]; let r = .045;
    for (const p1 of T) { mbPrism(b, p0, p1, r, r * .88, ACC, 11, 8); p0 = p1; r *= .88; }
    const t = p0; rTri(b, [t[0] + .02, t[1] + .26, t[2]], [t[0] - .16, t[1] + .02, t[2]], [t[0] + .2, t[1] + .02, t[2]], ACC, 11); rTri(b, [t[0] - .16, t[1] + .02, t[2]], [t[0], t[1] - .06, t[2]], [t[0] + .2, t[1] + .02, t[2]], ACC, 11); }
  return mbFinish(b); }
function hearseMesh() { const MAIN = [14, 14, 16], TRIM = [200, 200, 206], b = MB(); rTruckBase(b, MAIN, TRIM, [30, 26, 40], true);
  /* violet curtains, chrome hearse landau bars on the cab sides, a skull on the grille */
  for (const s of [-1, 1]) { mbBox(b, [.38, 1.62, s * .91], [.4, .24, .01], [70, 40, 96], 11); mbPrism(b, [-.05, 1.75, s * .94], [.2, 1.5, s * .94], .025, .025, TRIM, 11, 6); mbPrism(b, [.2, 1.5, s * .94], [.45, 1.75, s * .94], .025, .025, TRIM, 11, 6); }
  mbBox(b, [2.7, 1.0, 0], [.04, .16, .2], [232, 228, 214], 11); for (const z of [-.08, .08]) mbBox(b, [2.73, 1.03, z], [.02, .04, .04], [10, 10, 10], 11); mbBox(b, [2.73, .93, 0], [.02, .02, .1], [10, 10, 10], 11);
  for (const s of [-1, 1]) mbBox(b, [2.64, 1.22, s * .6], [.04, .07, .16], [255, 250, 230], 39);
  /* the Reaper in the driving seat: hoodie, skull face, a cigarette with a glowing tip, and the scythe up out of the window */
  const HOOD = [20, 20, 24], BONEC = [236, 232, 218]; mbBox(b, [.28, 1.66, -.42], [.2, .26, .2], HOOD, 11); mbBox(b, [.32, 2.0, -.42], [.17, .17, .16], HOOD, 11);
  mbBox(b, [.43, 1.97, -.42], [.06, .12, .1], BONEC, 11); for (const z of [-.46, -.38]) mbBox(b, [.49, 2.0, z], [.01, .03, .025], [5, 5, 5], 11);
  mbBox(b, [.53, 1.91, -.4], [.08, .012, .012], [240, 240, 240], 11); mbBox(b, [.62, 1.91, -.4], [.012, .014, .014], [255, 110, 30], 39);
  mbPrism(b, [.3, 1.4, -1.0], [-.3, 3.3, -1.12], .03, .03, [80, 60, 40], 11, 6);
  { const top = [-.3, 3.3, -1.12]; let p0 = top; for (let k = 1; k <= 5; k++) { const a = k / 5 * 1.6, p1 = [-.3 + Math.sin(a) * 1.1, 3.3 - (1 - Math.cos(a)) * .5, -1.12]; mbPrism(b, p0, p1, .05 - k * .007, .045 - k * .007, [190, 196, 204], 11, 4); p0 = p1; } }
  return mbFinish(b); }
function coffinMesh() { const b = MB(), W = [74, 42, 26], D = [52, 28, 16], BR = [200, 160, 60];
  mbBox(b, [0, 0, 0], [.95, .18, .3], W, 11); mbBox(b, [.35, 0, 0], [.2, .19, .34], W, 11); mbBox(b, [0, .19, 0], [.92, .02, .28], D, 11);
  mbBox(b, [.3, .22, 0], [.03, .01, .16], BR, 11); mbBox(b, [.3, .22, 0], [.1, .01, .03], BR, 11); for (const x of [-.6, -.1, .4]) for (const z of [-.33, .33]) mbBox(b, [x, .02, z], [.07, .02, .02], BR, 11); return mbFinish(b); }
function specialMeshes(A) { const C = MESH.specials || (MESH.specials = {}); if (A.special === 'reaper') return C.reaper || (C.reaper = { body: hearseMesh(), wheel: rWheel(TRUCK_BASE.wheelR, [200, 200, 206]), coffin: coffinMesh() });
  const k = A.devilRed ? 'devilR' : 'devilB'; return C[k] || (C[k] = { body: devilMesh(A.devilRed), wheel: rWheel(TRUCK_BASE.wheelR, A.devilRed ? [24, 20, 22] : [170, 16, 14]) }); }
function specialsDraw(gl, U, draw) { if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uSeeThrough) gl.uniform1f(U.uSeeThrough, 0);
  for (const A of AIS) { if (!A.special) continue; const B = A.body, lag = PHYS.aiLag || 0, mp = V.add(V.sub(B.x, Q.rot(B.q, B.com)), [B.v[0] * lag, B.v[1] * lag, B.v[2] * lag]), M = specialMeshes(A), sc = A.special === 'devil' ? DEVIL_K : 1;
    draw(M.body, U, M4.trs(mp, B.q, sc !== 1 ? [sc, sc, sc] : undefined));
    for (const w of A.wheels) { if (!w.hub) continue; const q = Q.mul(Q.mul(B.q, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang)); draw(M.wheel, U, M4.trs(w.hub, q, sc !== 1 ? [sc, sc, sc] : undefined)); }
    if (A.special === 'reaper') { const c = A.coffin; if (c.st === 'bed') draw(M.coffin, U, M4.trs(V.add(mp, Q.rot(B.q, [-1.6, 1.33, 0])), B.q)); else draw(M.coffin, U, M4.trs(c.x, c.q)); } } }
/* the coffin: loose in the bed; out it goes when the hearse rolls or takes a big hit, then it tumbles on its own */
frameStep('pre', 'reaper coffin', (dt) => { dt = Math.min(dt || 1 / 60, 1 / 20); for (const A of AIS) { if (A.special !== 'reaper') continue; const c = A.coffin, B = A.body, up = B.dirW([0, 1, 0]);
  const dv = A._cv ? V.len(V.sub(B.v, A._cv)) : 0; A._cv = B.v.slice();
  if (c.st === 'bed') { if (up[1] < .25 || dv > (S.coffinKnock ?? 7) || (B.v[1] > 6 && up[1] < .7)) { const mp = V.sub(B.x, Q.rot(B.q, B.com)); c.st = 'out'; c.t = 0; c.x = V.add(mp, Q.rot(B.q, [-1.6, 1.4, 0])); c.v = V.add(B.v, [(Math.random() - .5) * 3, 3 + Math.random() * 3, (Math.random() - .5) * 3]); c.q = B.q.slice(); c.w = [(Math.random() - .5) * 8, (Math.random() - .5) * 5, (Math.random() - .5) * 8]; } continue; }
  c.t += dt; c.v[1] -= GRAV * dt; c.x = V.add(c.x, V.mul(c.v, dt)); const wl = V.len(c.w); if (wl > 1e-3) c.q = Q.norm(Q.mul(Q.axis(V.mul(c.w, 1 / wl), wl * dt), c.q));
  const g = groundH(c.x[0], c.x[2]) + .2; if (c.x[1] < g) { c.x[1] = g; if (c.v[1] < 0) c.v[1] = -c.v[1] * .3; c.v[0] *= .8; c.v[2] *= .8; c.w = V.mul(c.w, .75); if (V.len(c.v) < 1.2) { c.v = [0, 0, 0]; c.w = [0, 0, 0]; const f = c.q; } }
  if (c.t > (S.coffinBack ?? 30) || (A.flipT === 0 && c.t > 4 && up[1] > .9 && A._reset)) { c.st = 'bed'; A._reset = false; } } });
if (typeof aiReset === 'function') { const o = aiReset; aiReset = function (A) { const r = o.apply(this, arguments);
  /* a reset rebuilds the racer as a stock truck: make it what it was again (the Devil's big truck, an imp's bike, a test bike) */
  if (A && A.tfOut !== undefined && !(typeof TF !== 'undefined' && TF.now)) return r;   /* the reset was only put off (the fade-out): nothing was rebuilt yet, so nothing to put back */
  try { if (A && A.special === 'reaper' && A.coffin) { A.coffin.st = 'bed'; }
    if (A && A.special === 'devil') { const red = A.devilRed; A.special = null; specialMake(A, 'devil'); A.devilRed = red; }
    if (A && A.special === 'imp' && A.imp && typeof impMake === 'function') { A.special = null; impMake(A, IMPS.indexOf(A.imp)); }
    if (A && A.special === 'testbike' && typeof bikeAiMake === 'function') bikeAiMake(A); } catch (e) { console.warn('special reset', e); }
  return r; }; }
