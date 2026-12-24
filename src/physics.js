/* ===== physics: rigid bodies, contacts, the truck, the trailer, cargo ===== */
let GRAV = 9.81;
class Body {
  constructor(mass, dims) { this.x = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.obbs = []; this.spheres = []; this.pts = []; this.mu = .6; this.e = .1; this.ld = .02; this.ad = .05;
    this.setMass(mass, dims); this.bound = 1; this.active = true; }
  setMass(m, d) { this.m = m; this.invM = m > 0 ? 1 / m : 0; this.dims = d; const [L, H, W] = d; this.Ib = [m / 12 * (H * H + W * W), m / 12 * (L * L + W * W), m / 12 * (L * L + H * H)]; this.invIb = this.Ib.map(v => v > 0 ? 1 / v : 0); }
  toW(p) { return V.add(this.x, Q.rot(this.q, p)); }
  dirW(d) { return Q.rot(this.q, d); }
  toL(p) { return Q.rot(Q.inv(this.q), V.sub(p, this.x)); }
  invIw(v) { const l = Q.rot(Q.inv(this.q), v); return Q.rot(this.q, [l[0] * this.invIb[0], l[1] * this.invIb[1], l[2] * this.invIb[2]]); }
  velAt(p) { return V.add(this.v, V.cross(this.w, V.sub(p, this.x))); }
  imp(J, p) { if (!this.invM) return; this.v = V.add(this.v, V.mul(J, this.invM)); this.w = V.add(this.w, this.invIw(V.cross(V.sub(p, this.x), J))); }
  /* how hard it is to change the speed at p along n */
  kAt(p, n) { if (!this.invM) return 0; const r = V.sub(p, this.x), rn = V.cross(r, n); return this.invM + V.dot(V.cross(this.invIw(rn), r), n); }
  integrate(dt) { this.x = V.add(this.x, V.mul(this.v, dt)); this.q = Q.integ(this.q, this.w, dt); }
}
/* contacts: built each step, then solved a few times with accumulated impulses */
let CONTACTS = [];
function addContact(A, B, p, n, pen, mu, e, sv) { CONTACTS.push({ A, B, p, n, pen, mu, e, sv, jn: 0, jt: [0, 0, 0], kN: (A ? A.kAt(p, n) : 0) + (B ? B.kAt(p, n) : 0) }); }
function solveContacts(dt, it) {
  for (const c of CONTACTS) { const { A, B, p, n } = c;
    const vA = () => { const v = A ? A.velAt(p) : [0, 0, 0]; return c.sv ? V.add(v, c.sv) : v; };
    const vr = V.sub(B ? B.velAt(p) : [0, 0, 0], vA()), vn = V.dot(vr, n);
    const bias = Math.max(0, c.pen - .006) * .25 / ((B && B._dt) || dt), rest = it === 0 && vn < -1.2 ? -c.e * vn : 0;
    let dj = (-vn + bias + rest) / c.kN, nj = Math.max(0, c.jn + dj); dj = nj - c.jn; c.jn = nj;
    if (dj) { const J = V.mul(n, dj); if (B) B.imp(J, p); if (A) A.imp(V.mul(J, -1), p); }
    /* friction */
    const vr2 = V.sub(B ? B.velAt(p) : [0, 0, 0], vA()), vt = V.sub(vr2, V.mul(n, V.dot(vr2, n))), vtl = V.len(vt);
    if (vtl > 1e-6) { const t = V.mul(vt, 1 / vtl), kT = (A ? A.kAt(p, t) : 0) + (B ? B.kAt(p, t) : 0); let nt = V.sub(c.jt, V.mul(t, vtl / kT)); const lim = c.mu * c.jn, l = V.len(nt);
      if (l > lim) nt = V.mul(nt, lim / l); const dJ = V.sub(nt, c.jt); c.jt = nt; if (B) B.imp(dJ, p); if (A) A.imp(V.mul(dJ, -1), p); } } }
/* a point (or sphere) against the world: the ground, tree trunks, buildings */
/* boxes: the static boxes worth testing for this body (physicsStep gathers the ones in reach once per body, in the same order as the full list).
   Low-spec mode (S.lite): no trees, rocks or stumps, and only the race courses' own boxes (bridge rails and walls). */
function worldContacts(B, p, r, mu, boxes) { const lite = S.lite === true;
  const h = groundH(p[0], p[2], p[1]); if (p[1] - r < h + .02) { const n = groundN(p[0], p[2], p[1]), pen = (h - (p[1] - r)) * n[1]; if (pen > -.02) addContact(null, B, V.sub(p, V.mul(n, r)), n, pen, mu * GRIP[groundType(p[0], p[2], p[1])], B.e); }
  if (!lite) for (const T of treesNear(p[0], p[2])) { const dx = p[0] - T.x, dz = p[2] - T.z, d = Math.hypot(dx, dz), rr = T.r + r; if (d < rr && p[1] < T.y + 4 + T.s * 2 && d > 1e-4) addContact(null, B, [p[0] - dx / d * r, p[1], p[2] - dz / d * r], [dx / d, 0, dz / d], rr - d, .5, .1); }
  if (!lite) for (const O of obstNear(p[0], p[2])) { const dx = p[0] - O.x, dz = p[2] - O.z, d = Math.hypot(dx, dz), rr = O.r + r; if (d < rr && d > 1e-4 && p[1] - r < O.y + O.h) {
      const top = O.y + O.h - (p[1] - r), side = rr - d; if (top < side && top < .25) addContact(null, B, [p[0], O.y + O.h, p[2]], [0, 1, 0], top, .7, .1); else addContact(null, B, [p[0] - dx / d * r, p[1], p[2] - dz / d * r], [dx / d, 0, dz / d], side, .6, .1); } }
  for (const S of boxes || STATIC_BOXES) { const dx = p[0] - S.c[0], dz = p[2] - S.c[2]; if (dx * dx + dz * dz > 120) continue; obbPoint(null, S.c, S.yq || (S.yq = Q.axis([0, 1, 0], S.yaw)), S.h, B, p, r, .6); } }
/* a point or sphere inside an oriented box: push it out the nearest face */
function obbPoint(A, c, q, h, B, p, r, mu, sv) { const l = Q.rot(Q.inv(q), V.sub(p, c));
  const e0 = r > 0 ? 0 : .004, pen = [h[0] + r + e0 - Math.abs(l[0]), h[1] + r + e0 - Math.abs(l[1]), h[2] + r + e0 - Math.abs(l[2])]; if (pen[0] <= 0 || pen[1] <= 0 || pen[2] <= 0) return false;
  /* a sphere near an edge: use the closest point instead of the face */
  let k = pen[0] < pen[1] ? (pen[0] < pen[2] ? 0 : 2) : (pen[1] < pen[2] ? 1 : 2); const ax = [0, 0, 0]; ax[k] = Math.sign(l[k]) || 1;
  if (r > 0) { const cl = [clamp(l[0], -h[0], h[0]), clamp(l[1], -h[1], h[1]), clamp(l[2], -h[2], h[2])], dv = V.sub(l, cl), dl = V.len(dv);
    if (dl > 1e-4) { if (dl >= r) return false; const n = Q.rot(q, V.mul(dv, 1 / dl)); addContact(A, B, V.add(c, Q.rot(q, cl)), n, r - dl, mu, .1, sv && sv(p)); return true; } }
  const n = Q.rot(q, ax), pc = V.sub(p, V.mul(n, r)); addContact(A, B, pc, n, pen[k], mu, .1, sv && sv(pc)); return true; }
/* body against body: B's points and spheres inside A's boxes */
function pairContacts(A, Bd) { const pW = Bd._wp || [], sW = Bd._ws || [];
  for (const o of A.obbs) { const c = A.toW(o.c), rad = V.len(o.h) + 1; { const ex = Bd.x[0] - c[0], ey = Bd.x[1] - c[1], ez = Bd.x[2] - c[2], reach = rad * 1.7321 + (Bd.bound || 1e9); if (ex * ex + ey * ey + ez * ez > reach * reach) continue; }   /* the other body cannot reach this box at all */
    const mu = Math.sqrt((o.mu || A.mu) * Bd.mu), oq = o.q ? Q.mul(A.q, o.q) : A.q;
    for (const p of pW) { if (Math.abs(p[0] - c[0]) > rad || Math.abs(p[1] - c[1]) > rad || Math.abs(p[2] - c[2]) > rad) continue; obbPoint(A, c, oq, o.h, Bd, p, 0, mu, o.sv); }
    for (const s of sW) { if (V.len(V.sub(s.p, c)) > rad + s.r) continue; obbPoint(A, c, oq, o.h, Bd, s.p, s.r, mu, o.sv); } } }

/* ---------- the truck ---------- */
const S = {};          // the settings, 0–500, 100 = normal (filled by the panel)
/* settings that must never reach zero (they divide something, or a zero size breaks the physics) */
const SV_MIN = { topSpeed: .05, wheelSize: .15, mass: .02, darkness: .05, tMass: .02, tLen: .25, tWid: .3, tWheel: .2, lowRatio: .05, wheelWidth: .1 };
/* each setting is worked out once a frame and remembered (the physics asks for the same few hundreds of times a step) */
let SV_CACHE = Object.create(null);
function sv(k) { const c = SV_CACHE[k]; if (c !== undefined) return c; const v = (+(S[k] ?? 100)) / 100; return SV_CACHE[k] = Number.isFinite(v) ? Math.max(v, SV_MIN[k] || 0) : 1; }
const TRUCK = { body: null, wheels: [], rpm: 800, gear: 1, low: false, throttle: 0, brake: 0, steer: 0, hand: 0, mode: '4H', lockF: false, lockR: false, lockC: true, lights: true, reverse: false, speed: 0, odo: 0, mudBody: 0 };
const TRUCK_BASE = { mass: 2100, dims: [5.4, 1.7, 2.0], com: [.15, .78, 0], wheelX: [1.68, -1.62], track: .86, wheelR: .46, mountY: .94 };
const GEARS = [3.5, 2.2, 1.5, 1.0, .78], REV = 3.8, FINAL = 3.7, LOWR = 2.7;
function truckCom() { return [TRUCK_BASE.com[0] + (sv('comX') - 1) * .8, TRUCK_BASE.com[1] + (sv('comY') - 1) * .8, TRUCK_BASE.com[2] + (sv('comZ') - 1) * .5]; }
function truckLift() { return (sv('lift') - 1) * .2; }
/* how much higher the body sits than stock: lift, bigger wheels, ride height */
function bodyRaise() { return truckLift() + (sv('wheelSize') - 1) * TRUCK_BASE.wheelR + .3 * (sv('rideHeight') - 1); }
/* the truck's colliders, in model space (the model origin is on the ground under the middle of the wheelbase) */
function truckShape() { const L = 0;
  const obbs = [{ c: [-1.39, .7 + L, 0], h: [1.17, .1, .87], mu: .6 },                                // bed floor
    { c: [-1.39, 1.0 + L, .93], h: [1.25, .22, .06] }, { c: [-1.39, 1.0 + L, -.93], h: [1.25, .22, .06] }, // bed sides
    { c: [-.16, 1.05 + L, 0], h: [.06, .35, .99] }, { c: [-2.62, 1.0 + L, 0], h: [.06, .22, .99] },        // cab back, tailgate
    { c: [.6, 1.45, 0].map((v, i) => i === 1 ? v + L : v), h: [.72, .5, .99] },                         // cab
    { c: [1.9, 1.0 + L, 0], h: [.85, .3, .99] }];                                                        // hood and fenders
  if (S.stakeSides ?? true) obbs.push({ c: [-1.39, 1.55 + L, .95], h: [1.25, .34, .05] }, { c: [-1.39, 1.55 + L, -.95], h: [1.25, .34, .05] }, { c: [-2.65, 1.55 + L, 0], h: [.05, .34, 1.0] });   // wooden stake sides
  const sp = []; const S2 = (x, y, z, r) => sp.push({ c: [x, y + L, z], r });
  for (const s of [-1, 1]) { S2(2.72, .66, s * .9, .14); S2(2.35, 1.15, s * .62, .22); S2(1.0, 1.85, s * .78, .14); S2(.05, 1.85, s * .78, .14); S2(-2.72, .7, s * .9, .12); S2(-2.6, 1.15, s * 1.0, .1); S2(-.2, 1.15, s * 1.0, .1);
    S2(-1.3, .78, s * 1.0, .12); S2(.6, .8, s * 1.0, .14); S2(1.5, .95, s * 1.0, .14); }
  S2(.5, 1.92, 0, .2); S2(0, .42, 0, .16); S2(-1.5, .48, 0, .14); S2(1.5, .5, 0, .14); S2(1.68, .46 - L * 0, 0, .14); S2(-1.62, .46 - L * 0, 0, .14);
  return { obbs, spheres: sp }; }
function makeTruck(x, z, yaw) { const B = new Body(TRUCK_BASE.mass, TRUCK_BASE.dims); const com = truckCom(); B.com = com;
  B.q = Q.axis([0, 1, 0], yaw); B.x = V.add([x, groundH(x, z) + .3, z], Q.rot(B.q, com)); B.mu = .5; B.e = .05;
  TRUCK.body = B; TRUCK.wheels = [];
  for (const [ix, ax] of TRUCK_BASE.wheelX.entries()) for (const s of [1, -1]) TRUCK.wheels.push({ ax: ix, front: ix === 0, side: s, x: ax, z: s * TRUCK_BASE.track, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
  applyTruckShape(); }
function applyTruckShape() { const B = TRUCK.body, com = truckCom(), sh = truckShape();
  /* moving the centre of mass: keep the model where it is */
  if (B.com) { const d = V.sub(com, B.com); B.x = V.add(B.x, Q.rot(B.q, d)); }
  const raise = bodyRaise(), dr = raise - (B._raise ?? raise); B._raise = raise;
  if (dr) { const upv = [0, dr, 0]; B.x = V.add(B.x, upv); for (const c of (typeof CARGO !== 'undefined' ? CARGO : [])) if (c.state === 'bed') c.body.x = V.add(c.body.x, upv); }
  B.com = com; B.setMass(TRUCK_BASE.mass * sv('mass'), TRUCK_BASE.dims);
  B.obbs = sh.obbs.map(o => ({ c: V.sub(o.c, com), h: o.h, mu: o.mu })); B.spheres = sh.spheres.map(s => ({ c: V.sub(s.c, com), r: s.r })); }
/* where the model's origin is in the world (for drawing) */
function truckModelPos() { const B = TRUCK.body; return V.sub(B.x, Q.rot(B.q, B.com)); }


/* where a tyre meets the ground: test points along and across the tyre's footprint, so it climbs a curb edge
   as the tyre reaches it (instead of only when the axle is over it). Returns the distance along "down"
   from the mount to the ground point under the wheel, and that ground point. */
function tyreContact(mount, up, fwd, right, reach, wR, halfW) {
  if (up[1] < .15) return null;
  const fl = Math.hypot(fwd[0], fwd[2]) || 1, fh = [fwd[0] / fl, 0, fwd[2] / fl], rh = [-fh[2], 0, fh[0]];
  const c0 = V.sub(mount, V.mul(up, reach - wR)); let best = -1e9, bp = null, bsc = 9;
  for (const fx of [-.85, -.55, -.25, 0, .25, .55, .85]) { const dx = fx * wR, lift = Math.sqrt(wR * wR - dx * dx);
    for (const sz of [-.8, 0, .8]) { const px = c0[0] + fh[0] * dx + rh[0] * sz * halfW, pz = c0[2] + fh[2] * dx + rh[2] * sz * halfW, g = groundH(px, pz, c0[1]), need = g + lift;
      /* on a tie (flat ground) take the sample nearest the middle of the tyre: picking one edge put every tyre's grip off to the same side, which pulled the truck one way under braking and the other under power */
      const sc = Math.abs(fx) + Math.abs(sz); if (need > best + 1e-4 || (Math.abs(need - best) <= 1e-4 && sc < bsc)) { best = need; bp = [px, g, pz]; bsc = sc; } } }
  if (best <= c0[1]) return null;
  /* the wheel centre has to rise to "best": how far down from the mount that is, plus the radius */
  const hit = (mount[1] - best) / up[1] + wR; return { hit: Math.max(-1, hit), cp: bp }; }
function torqueCurve(rpm) { if (rpm > 5000) return 0; if (rpm < 2800) return .72 + .28 * (rpm - 600) / 2200; return 1 - .22 * (rpm - 2800) / 2200; }
function stepTruck(dt, T = TRUCK) { const TBs = T.base || TRUCK_BASE, B = T.body, wR = TBs.wheelR * sv('wheelSize'), I = 1.6 * sv('wheelSize') * sv('wheelSize') * (TBs.iMul || 1);
  const up = B.dirW([0, 1, 0]), fwd = B.dirW([1, 0, 0]), right = B.dirW([0, 0, 1]);
  /* the suspension: ride height sets where the springs hold the body; travel is how far each wheel can move (half down, half up);
     lift puts spacers between axle and body, so the suspension works the same, only higher */
  const rest = .3 * sv('rideHeight'), stroke = .41 * sv('travel'), nat = rest + .26 + wR, reach = Math.max(.71 + wR + (stroke - .41) * .5, wR + .1);
  const lift = truckLift();
  /* steering: the front wheels turn, less at speed */
  const spd = V.dot(B.v, fwd); T.speed = spd;
  const lock = .62 * sv('steerLock') / (1 + Math.max(0, Math.abs(spd) - 4) * .04 * sv('steerSpeedSens')) / (TBs.lockK ? 1 + Math.max(0, Math.abs(spd) - 3) * TBs.lockK : 1);
  const target = T.steerIn * lock, rate = (Math.abs(T.steerIn) > .01 ? 2.2 * sv('steerSpeed') : 3 * sv('steerReturn')) * dt;
  T.steer += clamp(target - T.steer, -rate, rate);
  /* engine and gearbox */
  const driven = T.wheels.filter(w => TBs.rearOnly ? !w.front : T.mode !== '2WD' || !w.front);
  const ratio = (T.reverse ? -REV : GEARS[T.gear - 1]) * FINAL / sv('topSpeed') / (T.topMul || 1) * (T.low ? LOWR * sv('lowRatio') : 1);
  let wAvg = 0; for (const w of driven) wAvg += w.w; wAvg /= driven.length;
  if (!T.park) T.rpm = Math.min(9000, Math.max(750, Math.abs(wAvg * ratio) * 60 / (2 * Math.PI)));
  if (!T.reverse && !T.manual) { if (T.rpm > (T.throttle > .85 ? 4300 : 3300) && T.gear < 5) T.gear++; else if (T.rpm < 1700 && T.gear > 1) T.gear--; }
  if (T.park) T.rpm = 750 + T.throttle * 3800;   /* in park the throttle only revs the engine */
  let Te = T.park ? 0 : T.throttle * 430 * (TBs.pMul || 1) * sv('power') * torqueCurve(T.rpm) * (T.powerMul || 1);
  /* a race launch: the clutch dropped with the engine revved hands the wheels a burst of extra torque for a moment (see rallyTick) */
  if (T.launchT > 0) { T.launchT -= dt; if (!T.park && T.throttle > .3) Te *= T.launchK; }
  if (T.throttle < .05 && !T.park) Te = -T.rpm / 5000 * 70 * (TBs.pMul || 1) * sv('engineBrake') * Math.sign(wAvg * ratio || 1) * Math.min(1, Math.abs(wAvg) * 2);
  const Td = Te * ratio * .9;
  /* split the torque: centre, then each axle */
  const front = T.wheels.filter(w => w.front), rear = T.wheels.filter(w => !w.front);
  let fShare = TBs.rearOnly ? 0 : T.mode === '2WD' ? 0 : T.mode === 'AWD' ? .4 : .5;
  for (const w of T.wheels) w.drive = Td * (w.front ? fShare : 1 - fShare) / (w.front ? front.length : rear.length);
  /* the suspension and the tyres */
  for (const w of T.wheels) {
    const mount = B.toW(V.sub([w.x, TBs.mountY - lift, w.z], B.com)), L = reach;
    /* find the ground under the tyre */
    let hit = -1, n = [0, 1, 0]; const tc = tyreContact(mount, up, fwd, right, reach, wR, (TBs.tyreW || .16) * sv('wheelSize') * sv('wheelWidth')); const found = !!tc; if (found) hit = tc.hit;
    w.prevComp = w.comp;
    const hub = V.sub(mount, V.mul(up, !found ? reach - wR : hit - wR));
    w.hub = hub; w.contact = found;
    if (TBs.driveCap && w.drive && w.prevLoad > 0) { const cap = w.prevLoad * 1.05 * (T.gripMul || 1) * (TBs.dg || 1) * wR * TBs.driveCap; w.drive = clamp(w.drive, -cap, cap); }   /* traction control: no more drive than the tyre can put down */
    w.w += w.drive * dt / I;
    /* brakes */
    const bal = (S.brakeBias ?? 60) / 100, bt = (T.hold ? 1 : T.brake) * 2600 * (TBs.bMul || 1) * sv('brake') * (T.brakeMul || 1) * (w.front ? bal : 1 - bal) * 2 + (!w.front ? T.hand * 6000 * (TBs.bMul || 1) * sv('handbrake') : 0);
    const dw = bt * dt / I; w.w = Math.abs(w.w) <= dw ? 0 : w.w - Math.sign(w.w) * dw;
    w.w *= 1 - .002 * dt;
    if (!w.contact) { w.tp = 0; w.comp = nat - reach; w.bump = false; w.load = 0; w.slip = 0; w.slide = 0; continue; }
    const cp = tc.cp; const g = groundN(cp[0], cp[2], cp[1] + .05); n = g;
    w.comp = nat - hit; w.tp = (reach - hit) / stroke; const cv = (w.comp - w.prevComp) / dt; w.cv = cv; const over = (reach - stroke) - hit; w.bump = over > 0;
    const ax = w.front ? 'F' : 'R', kS = 62000 * (TBs.kMul || 1) * sv('spring' + ax) * sv('mass'), cD = 5200 * (TBs.dMul || 1) * sv('damp' + ax) * Math.sqrt(sv('mass'));
    /* springs set taller than the wheels can drop are held by the droop limit: that extra push only comes in once the wheel is loaded */
    const pre = nat - reach, cd = reach - hit; let F = pre > 0 ? kS * (cd + pre * Math.min(1, cd / .03)) + cD * cv : kS * Math.max(0, w.comp) + (w.comp > 0 ? cD * cv : 0);
    F = Math.min(F, kS * 2.5 + 60000); if (over > 0) F += over * kS * 8 + Math.max(0, cv) * cD;
    /* anti-roll: resist the two sides of an axle moving differently */
    const other = T.wheels.find(o => o !== w && o.front === w.front); if (other) F += (w.comp - (other.comp || 0)) * 16000 * sv('antiRoll' + ax);
    F = Math.max(0, F); w.load = F; w.prevLoad = F;
    B.imp(V.mul(up, F * dt), hub);
    /* the tyre: forward and sideways grip, sharing one friction circle */
    w.gt = groundType(cp[0], cp[2], cp[1] + .05);
    let mu = 1.05 * (T.gripMul || 1) * sv(w.front ? 'gripF' : 'gripR') * GRIP[w.gt] * (w.gt === 2 || w.gt === 3 ? sv('mudGrip') : 1) * (S.snow ? .55 : 1) * (1 - .15 * (sv('wet') - 1) * .5);
    const st = w.front ? T.steer * (1 + w.side * T.steer * .12) : 0; w.steer = st;
    let fw = V.add(V.mul(fwd, Math.cos(st)), V.mul(right, Math.sin(st))); fw = V.norm(V.sub(fw, V.mul(n, V.dot(fw, n)))); const sd = V.cross(n, fw).map(v => -v);
    const vc = B.velAt(cp), vx = V.dot(vc, fw), vy = V.dot(vc, sd);
    const kx = 1 / (B.kAt(cp, fw) + wR * wR / I), ky = 1 / B.kAt(cp, sd);
    /* a wheel held still (park, or brakes/handbrake strong enough) grips like a block: the wheel doesn't give, so the truck doesn't creep downhill */
    const isDriven = TBs.rearOnly ? !w.front : T.mode !== '2WD' || !w.front, holdImp = (T.park && isDriven) ? Infinity : (w.w === 0 && bt > 0 ? bt * dt : 0);
    let held = false, Jx = (w.w * wR - vx) * kx; if (holdImp > 0 && w.w === 0) { const Jh = -vx / B.kAt(cp, fw); if (Math.abs(Jh) * wR <= holdImp) { Jx = Jh; held = true; } }
    let Jy = -vy * ky * .9; const Jmax = mu * F * dt;
    /* once a tyre breaks loose it grips less until it hooks up again: that is what lets the truck drift and spin donuts */
    const kin = clamp(.72 * sv('slideGrip') * (TBs.kinMul || 1), .05, 1.5), axG = TBs.dg || 1, Jl = Math.hypot(Jx / axG, Jy), lim = w.sliding ? Jmax * kin : Jmax; w.slide = 0;
    if (Jl > lim) { /* sliding: friction pushes against the way the tyre is actually slipping (wheelspin forward, skid sideways) */
      const sx = w.w * wR - vx, sy = -vy, sl = Math.hypot(sx, sy) || 1, wantX = Jx / Jl, wantY = Jy / Jl, k = clamp(sl * 1.5, 0, 1);   /* barely slipping: keep the old direction */
      let dx = (sx / sl) * k + wantX * (1 - k), dy = (sy / sl) * k + wantY * (1 - k); const dl = Math.hypot(dx, dy) || 1;
      Jx = Jmax * kin * dx / dl * axG; Jy = Jmax * kin * dy / dl; w.slide = Jl / Math.max(Jmax, 1) - 1; w.sliding = true; } else w.sliding = false;
    /* bikes: the back tyre can't push harder than the weight ahead of it holds the front down; past that it spins (a burnout), no wheelie.
       Only the forward push is capped, so the tyre's grip for turning is untouched */
    if (T.bikeWhl > 0 && S.bikeArcade === false && !w.front && Jx > 0) Jx = Math.min(Jx, T.bikeWhl * B.m * GRAV * dt);
    /* rolling resistance, more in mud */
    Jx -= Math.sign(vx) * Math.min(Math.abs(vx) * kx, F * dt * (.012 + (w.gt >= 2 && w.gt <= 3 ? .05 : 0) * sv('mudDrag')));
    if (TBs.balance && S.bikeArcade !== false) { Jx = 0; Jy = 0; }   /* arcade bike: the tyres don't push; bikeArcade drives it */
    B.imp(V.add(V.mul(fw, Jx), V.mul(sd, Jy)), cp);
    /* anti-squat (bikes): the swingarm and chain carry the back tyre's push into the frame, so driving hard doesn't fold the soft springs and
       tip the nose up. The pitch-up from the drive is taken back out while the front wheel is down; once it's up, a wheelie is real physics */
    if (T.bikeAS > 0 && !w.front && Jx > 0) { const pz = B.dirW([0, 0, 1]), Lp = V.dot(V.cross(V.sub(cp, B.x), V.mul(fw, Jx)), pz) * T.bikeAS; B.w = V.sub(B.w, B.invIw(V.mul(pz, Lp))); }
    if (!held) w.w -= Jx * wR / I; w.slip = w.w * wR - vx; w.vx = vx; w.vy = vy; }
  /* locked differentials: the locked wheels turn together */
  const lockPair = (a, b) => { const m = (a.w + b.w) / 2; a.w = b.w = m; };
  if (T.lockF && T.mode !== '2WD' && front.length > 1) lockPair(front[0], front[1]);
  if (T.lockR && rear.length > 1) lockPair(rear[0], rear[1]);
  if ((T.mode === '4H' || T.mode === '4L') && T.lockC !== false && !TBs.rearOnly) { const mf = (front[0].w + front[1].w) / 2, mr = (rear[0].w + rear[1].w) / 2, m = (mf + mr) / 2; for (const w of front) w.w += m - mf; for (const w of rear) w.w += m - mr; }
  /* park locks the gearbox: the driven wheels can't turn */
  if (T.park) for (const w of driven) w.w = 0;
  /* the handbrake grabs the rear wheels after the diffs, so it works in 4WD too */
  if (T.hand > .05) for (const w of rear) { const dw = T.hand * 6000 * (TBs.bMul || 1) * sv('handbrake') * dt / I; w.w = Math.abs(w.w) <= dw ? 0 : w.w - Math.sign(w.w) * dw; }
  /* the rev limiter */
  const wMax = 5200 * 2 * Math.PI / 60 / Math.abs(ratio); for (const w of driven) if (Math.abs(w.w) > wMax * 1.02 && T.throttle > .05) w.w = Math.sign(w.w) * wMax * 1.02;
  for (const w of T.wheels) { const dist = w.w * wR * dt; w.ang += dist / wR * sv('spinVis'); if (w.contact) T.odo += Math.abs(dist) / 4; }
  /* unstick: high-centred (upright, on the gas, wheels not getting a bite, going nowhere) for over a second, and the truck gets a gentle shove the way you're driving.
     Nothing changes while you're actually moving */
  const loaded = T.wheels.filter(w => w.contact && w.load > 500).length, hsp = Math.hypot(B.v[0], B.v[2]);
  if ((S.raceUnstick ?? true) && !T.park && T.throttle > .3 && up[1] > .6 && hsp < 1.2 && loaded < T.wheels.length - 1) T.stuckT = (T.stuckT || 0) + dt; else T.stuckT = 0;
  /* lean: only while high-centred (upright, nearly stopped, wheels hanging with no bite for a moment), the left stick rocks the truck's weight
     forward, back or to either side so a wheel can dig in and grab. Pushing the stick at any other time does nothing new */
  { const hc = T === TRUCK && S.raceLean !== false && !T.park && !T.frozen && up[1] > .55 && hsp < 1.8 && loaded < T.wheels.length - 1 && T.wheels.some(w => !w.contact || w.load < 300);
    T.hcT = hc ? (T.hcT || 0) + dt : 0;
    if (T.hcT > .35) { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p), dz = v => Math.abs(v) < .2 ? 0 : (v - Math.sign(v) * .2) / .8;
      const lx = gp ? dz(gp.axes[0] || 0) : 0, ly = gp ? dz(gp.axes[1] || 0) : 0, k = (S.raceLeanAmt ?? 1) * 3.2 * dt;
      const pr = V.dot(B.w, right), rl = V.dot(B.w, fwd);
      if (ly && Math.abs(pr) < .9) B.w = V.add(B.w, V.mul(right, ly * k));    /* stick forward: nose down; back: nose up */
      if (lx && Math.abs(rl) < .9) B.w = V.add(B.w, V.mul(fwd, lx * k)); } }   /* stick left or right: that side down */
  /* water drags at the tyres (slider), and a truck rolling over into a puddle is caught: a blast of water and it stops */
  { let wetN = 0; for (const w of T.wheels) if (w.contact && w.gt === 3) wetN++;   /* only real puddles drag: mud painted as water on the beach looks splashes but doesn't slow you */ const dr = (S.raceWaterDrag ?? .5) * .08 * wetN; if (dr > 0) { const k = Math.max(0, 1 - dr * dt); B.v[0] *= k; B.v[2] *= k; }
    /* in the water anywhere under the body (its middle or any corner), low, tipped well over and still moving */
    const wetAt = (x, z) => { const g = groundType(x, z); return g === 3 || (g === 2 && typeof splashMudWet === 'function' && splashMudWet()) || (typeof SCEN !== 'undefined' && SCEN.wat && groundH(x, z) < SCEN.wat[0]); };
    const inW = [[0, 0], [1.6, .9], [1.6, -.9], [-1.6, .9], [-1.6, -.9]].some(([a, b]) => wetAt(B.x[0] + fwd[0] * a + right[0] * b, B.x[2] + fwd[2] * a + right[2] * b));
    const lowB = B.x[1] - groundH(B.x[0], B.x[2]) < 2.6, hs = Math.hypot(B.v[0], B.v[2]);
    if (!(inW && lowB && up[1] < .7 && hs > 1.5)) T.wasCaught = false;
    if (inW && lowB && up[1] < .7 && hs > 1.5 && (S.raceWaterCatch ?? true)) { if (!T.wasCaught && typeof splashBlast === 'function') { T.wasCaught = true; splashBlast(B, 2.5 * Math.max(1, hs / 8) * (S.raceWaterBlast ?? 1)); T.blastT = .06; }   /* the moment it hits: the big one */ const k = Math.exp(-dt * 5 * (S.raceWaterStop ?? 1)); B.v[0] *= k; B.v[2] *= k; T.blastT = (T.blastT || 0) - dt; if (T.blastT <= 0 && typeof splashBlast === 'function') { splashBlast(B, Math.min(2.5, hs / 8) * (S.raceWaterBlast ?? 1)); T.blastT = .06; } } }
  /* a jump-start penalty: the truck is dead on the line, whatever you press */
  if (T.frozen) { B.v[0] = 0; B.v[2] = 0; if (B.v[1] > 0) B.v[1] = 0; B.w = [0, 0, 0]; for (const w of T.wheels) w.w = 0; }
  if (TBs.balance) TBs.balance(T, B, dt, up, fwd, right);
  if (T.stuckT > 1.2) { const s = T.reverse ? -1 : 1, fh = Math.hypot(fwd[0], fwd[2]) || 1, a = 4 * Math.min(1, (T.stuckT - 1.2) * 2) * T.throttle;
    B.v[0] += fwd[0] / fh * s * a * dt; B.v[2] += fwd[2] / fh * s * a * dt; B.v[1] += .8 * dt; } }

/* ---------- the trailer ---------- */
const TRAILER = { body: null, hitched: false, wheels: [], cfg: null };
function trailerCfg() { if ((S.trailerType || '').startsWith('Equipment')) { /* the equipment trailer: long low deck, tandem axles, stiff springs, strong brakes, two ramps at the back */
    const len = 6.6, deckY = .72, rl = 3.6; return { equip: true, len, wid: 2.5, wall: .06, deckY, tongue: 1.9, hitchY: .55 + bodyRaise(), wheelR: .34, axles: [.45, -.5], mass: 1800 * sv('tMass'), kMul: 7, brakeMul: 3,
      ramp: { len: rl, zc: .95, hw: .33, slope: (deckY - .03) / Math.sqrt(rl * rl - (deckY - .03) ** 2), dx: Math.sqrt(rl * rl - (deckY - .03) ** 2) } }; }
  const len = 4.6 * sv('tLen'), wid = 2.2 * sv('tWid'), wR = .36 * sv('tWheel');
  const axC = -len * .5 + len * .42 * sv('tAxle'), axles = (S.tAxles || 1) > 1 ? [axC + .5, axC - .5] : [axC];
  return { len, wid, wall: .45 * sv('tWall'), deckY: wR + .38 * sv('tRide') + .1, tongue: 1.4 * sv('tTongue'), hitchY: .55 + bodyRaise(), wheelR: wR, axles, mass: 650 * sv('tMass') }; }
function makeTrailer(x, z, yaw) { const c = trailerCfg(); TRAILER.cfg = c; const B = new Body(c.mass, [c.len, .6, c.wid]); B.q = Q.axis([0, 1, 0], yaw);
  B.x = [x, groundH(x, z) + c.deckY + .3, z]; B.mu = .6; TRAILER.body = B; trailerShape(); }
function trailerShape() { const c = TRAILER.cfg, B = TRAILER.body, L = c.len / 2, W = c.wid / 2;
  B.setMass(c.mass, [c.len, .6, c.wid]);
  /* the body's centre is the middle of the deck, a little above it */
  B.obbs = [{ c: [0, c.deckY - .12, 0], h: [L, .12, W], mu: .6 }, { c: [0, c.deckY + c.wall / 2, W + .03], h: [L, c.wall / 2 + .04, .07] }, { c: [0, c.deckY + c.wall / 2, -W - .03], h: [L, c.wall / 2 + .04, .07] },
    { c: [L + .03, c.deckY + c.wall / 2, 0], h: [.07, c.wall / 2 + .04, W] }, { c: [-L - .03, c.deckY + c.wall / 2, 0], h: [.07, c.wall / 2 + .04, W] }].map(o => ({ ...o, c: V.sub(o.c, [0, c.deckY, 0]) }));
  if (c.equip) { B.obbs = B.obbs.slice(0, 3); B.obbs.push({ c: [L - .05, .5, 0], h: [.05, .5, W] }); }   /* no rear wall (the deck runs onto the ramps); a headboard at the front stops the load */
  trailerRampObbs();
  const sp = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) sp.push({ c: [sx * L, -.15, sz * W], r: .1 }), sp.push({ c: [sx * L, c.wall, sz * W], r: .08 });
  sp.push({ c: [0, -.2, 0], r: .12 }); B.spheres = sp;
  TRAILER.wheels = []; for (const ax of c.axles) for (const s of [1, -1]) TRAILER.wheels.push({ x: ax, z: s * (W + .14), side: s, comp: 0, prevComp: 0, ang: 0, contact: false, load: 0, mud: 0, slide: 0 }); }
/* the equipment trailer's ramps: down when it is parked, slid in under the deck when it is hitched */
function trailerRampObbs() { const c = TRAILER.cfg, B = TRAILER.body, L = c.len / 2; B.obbs = B.obbs.filter(o => !o.ramp); c.rampsIn = !!(c.ramp && TRAILER.hitched);
  if (c.ramp && !c.rampsIn) { const r = c.ramp, th = Math.atan(r.slope); for (const s of [-1, 1]) B.obbs.push({ ramp: true, c: [-L - r.dx / 2 + Math.sin(th) * .04, -r.dx / 2 * r.slope - Math.cos(th) * .04, s * r.zc], q: Q.axis([0, 0, 1], th), h: [r.len / 2, .04, r.hw], mu: .7 }); } }
function trailerRampsSync() { const c = TRAILER.cfg; if (!c || !c.ramp || !TRAILER.body || c.rampsIn === TRAILER.hitched) return; trailerRampObbs(); MESH.trailer = buildTrailerMesh(c); }
function trailerHitchL() { const c = TRAILER.cfg; return [c.len / 2 + c.tongue, c.hitchY - c.deckY, 0]; }
const TRUCK_HITCH = () => [-2.98, .55, 0];
function stepTrailer(dt) { const B = TRAILER.body, c = TRAILER.cfg; if (!B) return;
  const up = B.dirW([0, 1, 0]), fwd = B.dirW([1, 0, 0]), stroke = .2 * sv('tTravel'), wR = c.wheelR, nat = .45 + wR, reach = nat + (stroke - .2) * .5;
  for (const w of TRAILER.wheels) { const mount = B.toW([w.x, wR + .45 - c.deckY, w.z]), L = reach;
    const tc = tyreContact(mount, up, fwd, B.dirW([0, 0, 1]), reach, wR, .14 * sv('tWheel')); let hit = tc ? tc.hit : -1;
    w.prevComp = w.comp; w.contact = !!tc; w.hub = V.sub(mount, V.mul(up, !tc ? reach - wR : hit - wR));
    if (!w.contact) { w.comp = nat - reach; w.load = 0; continue; }
    const cp = tc.cp, n = groundN(cp[0], cp[2], cp[1] + .05); w.comp = nat - hit; const cv = (w.comp - w.prevComp) / dt; w.cv = cv; const over = (reach - stroke) - hit;
    const k = 30000 * sv('tSpring') * sv('tMass') * (c.kMul || 1), d = 2600 * sv('tDamp') * Math.sqrt(sv('tMass') * (c.kMul || 1)); let F = k * Math.max(0, w.comp) + (w.comp > 0 ? d * cv : 0); if (over > 0) F += over * k * 8 + Math.max(0, cv) * d;
    const other = TRAILER.wheels.find(o => o !== w && o.x === w.x); F += (w.comp - other.comp) * 8000 * sv('tAntiRoll'); F = Math.max(0, F); w.load = F;
    B.imp(V.mul(up, F * dt), w.hub);
    let fw = V.norm(V.sub(fwd, V.mul(n, V.dot(fwd, n)))); const sd = V.cross(n, fw).map(v => -v), vc = B.velAt(cp), vx = V.dot(vc, fw), vy = V.dot(vc, sd);
    const gt = groundType(cp[0], cp[2], cp[1] + .05), mu = 1.0 * sv('tGrip') * GRIP[gt];
    const brakeOn = TRAILER.hitched ? TRUCK.brake * sv('tBrake') : c.equip ? 1 : 0;   /* a parked equipment trailer has its brakes on */
    let Jy = -vy / B.kAt(cp, sd) * .9, Jx = -vx / B.kAt(cp, fw) * Math.min(1, brakeOn * .25 * (c.brakeMul || 1) + .004 + (gt === 2 || gt === 3 ? .02 : 0));
    if (c.equip) { /* heavy loads: rolling resistance proportional to the load on the tyre, not to the trailer's speed */
      const Jstop = -vx / B.kAt(cp, fw), Jroll = (.015 + (gt === 2 || gt === 3 ? .08 : 0)) * F * dt;
      Jx = Jstop * Math.min(1, brakeOn * .25 * c.brakeMul); Jx += Math.sign(Jstop - Jx) * Math.min(Math.abs(Jstop - Jx), Jroll); }
    const Jm = mu * F * dt, Jl = Math.hypot(Jx, Jy); w.slide = 0; if (Jl > Jm) { const s = Jm / Jl * .92; Jx *= s; Jy *= s; w.slide = Jl / Math.max(Jm, 1) - 1; }
    B.imp(V.add(V.mul(fw, Jx), V.mul(sd, Jy)), cp); w.ang += vx * dt / wR * sv('spinVis'); w.gt = gt; w.vx = vx; } }
/* the hitch: a ball joint, with a little play if you want it */
function solveHitch(dt) { if (!TRAILER.hitched || !TRAILER.body) return; const A = TRUCK.body, B = TRAILER.body;
  const pa = A.toW(V.sub(TRUCK_HITCH(), A.com)), pb = B.toW(trailerHitchL()); let err = V.sub(pb, pa); const el = V.len(err), play = .05 * (sv('tPlay') - 1);
  if (el <= Math.max(0, play) && play > 0) return; if (play > 0) err = V.mul(err, (el - play) / el);
  const p = V.mul(V.add(pa, pb), .5);
  for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const k = A.kAt(p, ax) + B.kAt(p, ax), vr = V.dot(V.sub(B.velAt(pb), A.velAt(pa)), ax), j = -(vr + V.dot(err, ax) * .3 / dt) / k;
    A.imp(V.mul(ax, -j), pa); B.imp(V.mul(ax, j), pb); } }

/* ---------- cargo ---------- */
const CARGO = []; let CARGO_ID = 1;
function makeCargo(type, pos, yaw, over) { const T = CARGO_TYPES[type], R2 = rng(CARGO_ID * 7 + 3);
  const size = (over && over.size) || T.size.slice(), kg = (over && over.kg) || Math.round(T.kg[0] + R2() * (T.kg[1] - T.kg[0]));
  const B = new Body(kg, size); B.q = Q.axis([0, 1, 0], yaw || 0); B.x = pos.slice();
  const c = { id: CARGO_ID++, type, body: B, size, kg, fType: (over && over.fType) || ({ crate: 'wood', box: 'cardboard', bin: 'wood', sack: 'sack', barrel: 'wood', stove: 'metal', fridge: 'metal', hay: 'sack', tools: 'metal', jugs: 'wood' })[type] || T.fType || 'wood',
    friction: 100, bounce: Math.round(T.bounce * 500), slideDamp: 100, spinDamp: 100, fragility: Math.round((T.fragile || .15) * 100), damage: 0, job: over && over.job, state: 'ground' };
  B.cargo = c; setCargo(c); CARGO.push(c); return c; }
function setCargo(c) { const B = c.body; B.setMass(c.kg, c.size); const h = c.size.map(v => v / 2);
  B.mu = FRICTION_TYPES[c.fType] * c.friction / 100; B.e = c.bounce / 500 * .8; B.ld = .02 * c.slideDamp / 100; B.ad = .05 * c.spinDamp / 100;
  B.obbs = [{ c: [0, 0, 0], h }]; B.pts = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const nz = (i !== 0) + (j !== 0) + (k !== 0); if (nz >= 1) B.pts.push([i * h[0], j * h[1], k * h[2]]); } }

/* ---------- the step ---------- */
const PHYS = { dt: 1 / 180, acc: 0, slow: 1, contactsLast: 0, impacts: [] };
function physicsStep(dt) {
  GRAV = 9.81 * sv('gravity') * (typeof moonGravK === 'function' ? moonGravK() : 1);
  /* low-spec mode: the plane and the backhoe only move while you are in them, and cargo lying on the ground holds still */
  const lite = S.lite === true, planeOn = PLANE.body && !(lite && !DRIVE.plane), hoeOn = HOE.body && !(lite && !DRIVE.hoe);
  /* lighter physics for the AI trucks (the racing game, Settings): they are stepped on every other physics step, each of their steps twice as long, so they cost half.
     Your own truck still runs every step, exactly as before */
  const aiHalf = typeof RACE !== 'undefined' && RACE.aiHalf && S.raceAiLight2 === true && typeof AIS !== 'undefined' && AIS.length > 0; PHYS.tick = (PHYS.tick || 0) + 1;
  const aiOn = !aiHalf || (PHYS.tick & 1) === 0, adt = aiHalf ? 2 * dt : dt; PHYS.aiLag = aiHalf && !aiOn ? dt : 0;
  const bodies = [TRUCK.body]; if (typeof AIS !== 'undefined' && aiOn) for (const A of AIS) bodies.push(A.body); if (TRAILER.body) bodies.push(TRAILER.body); if (planeOn) bodies.push(PLANE.body); if (hoeOn) bodies.push(HOE.body);
  const tp = TRUCK.body.x; const awake = CARGO.filter(c => { const d = Math.min(Math.hypot(c.body.x[0] - tp[0], c.body.x[2] - tp[2]), HOE.body ? Math.hypot(c.body.x[0] - HOE.body.x[0], c.body.x[2] - HOE.body.x[2]) : 1e9); c.body.active = lite ? c.state !== 'ground' : d < 160 || c.state !== 'ground'; return c.body.active; });
  /* rocks that have settled sleep: they hold still as solid scenery until something pushes them or the rock under them moves */
  const sleepers = []; for (const c of awake) (c.sleep ? sleepers : bodies).push(c.body);
  for (const B of bodies) { B._dt = aiHalf && B.racer ? adt : dt; B.v[1] -= GRAV * B._dt; }
  stepTruck(dt); if (typeof AIS !== 'undefined' && aiOn) for (const A of AIS) { aiDrive(adt, A); stepTruck(adt, A); } stepTrailer(dt); if (planeOn) stepPlane(dt); if (hoeOn) stepHoe(dt);
  /* world-space points and spheres */
  for (const B of bodies) { B._wp = B.pts.map(p => B.toW(p)); B._ws = B.spheres.map(s => ({ p: B.toW(s.c), r: s.r, mu: s.mu })); /* how far the body reaches from its centre: it is rigid, so this is worked out once and kept until its shape changes */
    if (B._bp !== B.pts || B._bs !== B.spheres || B._bn !== B.pts.length + B.spheres.length) { let bd = 0; for (const p of B._wp) bd = Math.max(bd, V.len(V.sub(p, B.x))); for (const s of B._ws) bd = Math.max(bd, V.len(V.sub(s.p, B.x)) + s.r); B._bound = bd + 1e-6; B._bp = B.pts; B._bs = B.spheres; B._bn = B.pts.length + B.spheres.length; } B.bound = B._bound; }
  CONTACTS = [];
  /* the static boxes within reach of each body, gathered once (every point of a body lies within B.bound of its centre, and a box only counts within sqrt(120) of a point) */
  const boxSrc = lite ? STATIC_BOXES.filter(q => q.rally) : STATIC_BOXES;
  for (const B of bodies) { const reach = (B.bound + 11) * (B.bound + 11), bx = B.x[0], bz = B.x[2], near = []; for (const q of boxSrc) { const dx = bx - q.c[0], dz = bz - q.c[2]; if (dx * dx + dz * dz <= reach) near.push(q); }
    for (const p of B._wp) worldContacts(B, p, 0, B.mu, near); for (const s of B._ws) worldContacts(B, s.p, s.r, (s.mu || B.mu) * .8, near); if (B.gpts) for (const p of B.gpts) worldContacts(B, B.toW(p), 0, B.mu, boxSrc); }
  /* a truck just put back on the road is a ghost for three seconds: the other racers pass through it */
  const racer = B => B === TRUCK.body || B.racer;
  /* ...and it stays a ghost, however long, until no other truck is overlapping it: it only turns solid once they have separated */
  for (const B of bodies) if (B.ghostT > 0) { B.ghostT -= B._dt; if (B.ghostT < .05 && racer(B) && bodies.some(O => O !== B && racer(O) && V.len(V.sub(O.x, B.x)) < 6)) B.ghostT = .05; }
  for (const A of bodies) for (const Bd of bodies) { if (A === Bd) continue; if ((A.ghostT > 0 || Bd.ghostT > 0) && racer(A) && racer(Bd)) continue; if (V.len(V.sub(A.x, Bd.x)) > A.bound + Bd.bound + (A.cargo && Bd.cargo && A.cargo.type === 'rock' && Bd.cargo.type === 'rock' ? .05 : 1)) continue;
    if (TRAILER.hitched && ((A === TRUCK.body && Bd === TRAILER.body) || (Bd === TRUCK.body && A === TRAILER.body))) { /* the hitch handles these two; still keep the trailer's front out of the bed */ if (A !== TRUCK.body) continue; }
    pairContacts(A, Bd); }
  for (const Sl of sleepers) for (const Bd of bodies) { if (V.len(V.sub(Sl.x, Bd.x)) > Sl.bound + Bd.bound + .3) continue; pairContacts(Sl, Bd); pairContacts(Bd, Sl); }
  /* the jack under the tongue when unhitched */
  if (TRAILER.body && !TRAILER.hitched) { const B = TRAILER.body, jp = B.toW(V.add(trailerHitchL(), [-.5, -.55, 0])); worldContacts(B, jp, .06, 1.5, boxSrc); }
  const pre = CONTACTS.map(c => c.B ? V.dot(c.B.velAt(c.p), c.n) - (c.A ? V.dot(c.A.velAt(c.p), c.n) : 0) : 0);
  if (hoeOn) hoeChainUpdate();
  for (let it = 0; it < 8; it++) { solveContacts(dt, it); solveHitch(dt); if (HOE.chain && hoeOn) solveHoeChain(dt); }
  /* bumps: how hard things hit (for sounds and damage) */
  for (let i = 0; i < CONTACTS.length; i++) { const c = CONTACTS[i]; if (pre[i] < -1.2 && c.jn > 0) PHYS.impacts.push({ B: c.B, A: c.A, v: -pre[i], p: c.p }); }
  if (typeof rockSleep === "function") rockSleep(bodies, sleepers, dt);
  for (const B of bodies) { const bdt = B._dt; B.v = V.mul(B.v, 1 - B.ld * bdt); B.w = V.mul(B.w, 1 - B.ad * bdt * 4); const wl = V.len(B.w); if (wl > 30) B.w = V.mul(B.w, 30 / wl); B.integrate(bdt); }
  for (const B of bodies) if (!B.x.every(Number.isFinite) || !B.v.every(Number.isFinite) || !B.q.every(Number.isFinite)) { B.v = [0, 0, 0]; B.w = [0, 0, 0]; if (!B.q.every(Number.isFinite)) B.q = [0, 0, 0, 1]; if (!B.x.every(Number.isFinite)) B.x = B._lastGood || [0, 30, 0]; } else B._lastGood = B.x.slice();
  for (const w of TRUCK.wheels) if (!Number.isFinite(w.w)) w.w = 0;
  PHYS.contactsLast = CONTACTS.length; }
