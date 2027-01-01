/* ===== MOTORCYCLE (prototype): play as a dirt bike =====
   Same tyres, suspension, engine and gearbox code as the trucks (physics.js stepTruck), with two wheels in line and everything scaled
   for a 230 kg bike with its rider: springs, damping, brakes, wheel inertia and power.
   Two wheels can't stand on their own, so a rider's balance is added: the bike leans into a turn by the angle the speed and the steering
   call for (lean = atan(v^2 / (r g))), held there like a rider would, softer in the air so it lands upright. Get thrown far enough off that
   (a big hit, a bad landing, a roll) and the rider lets go: the bike falls over, and R / the touchpad puts you back up as usual.
   Switch: "Play as a motorcycle" (raceBike, off). The computer trucks stay trucks. */
const BIKE_BASE = { mass: 230, dims: [2.0, 1.2, .7], com: [0, .58, 0], wheelX: [.74, -.72], wheelR: .34, mountY: .74, tyreW: .07,
  kMul: .22, dMul: .2, bMul: .14, iMul: .22, pMul: .17, rearOnly: true, lockK: .16, balance: bikeBalance };
function bikeBalance(T, B, dt, up, fwd, right) { if (T.frozen) return;
  /* the body is held upright (a narrow vehicle that won't tip on its own); the lean you see is drawn from how hard it's really turning.
     A big hit, a bad landing or getting rolled lets go: the bike falls over */
  const fl = Math.hypot(fwd[0], fwd[2]) || 1, fh = [fwd[0] / fl, 0, fwd[2] / fl], rh = [-fh[2], 0, fh[0]], grounded = T.wheels.some(w => w.contact), g = Math.max(GRAV, .5);
  const roll = Math.asin(clamp(V.dot(up, rh), -1, 1)), v = V.dot(B.v, fh);
  /* no wheelie past what the bike's shape allows: the back tyre can only push as hard as the weight ahead of it holds the front down
     (weight x distance from the rear axle to the centre of mass / its height). Push harder and the tyre spins up (a burnout) instead of the
     front lifting, so a longer swingarm wheelies less. The rider can shift his weight: stick forward holds the front down more, stick back lets it come up */
  { const rwW = T.wheels.find(w => !w.front); if (S.bikeWheelie !== false && S.bikeArcade === false && rwW && grounded) { const rp = B.toW(V.sub([rwW.x, 0, 0], B.com)), gy = groundH(rp[0], rp[2], rp[1]), dx = Math.max(0, (B.x[0] - rp[0]) * fh[0] + (B.x[2] - rp[2]) * fh[2]), h = Math.max(.35, B.x[1] - gy), sk = bikeStickY(); T.bikeWhl = dx / h * (.92 + .8 * Math.max(0, -sk));
    const fwW = T.wheels.find(w => w.front); T.bikeAS = fwW && fwW.contact ? clamp(+(S.bikeWheelieK ?? 100) / 100, 0, 1.5) * (1 - Math.max(0, -sk)) : 0;
    if (sk > 0) B.w = V.sub(B.w, V.mul(right, sk * 2.2 * dt)); } else { T.bikeWhl = 0; T.bikeAS = 0; } }   /* stick forward: his weight goes over the bars, nose down */
  /* the drawn lean: tan(lean) = speed x yaw rate / g, smoothed */
  /* in the air the bars still lean the bike: steer before you land and it's already tipped into the next turn (he torques it over with his body) */
  const tgt = !grounded ? clamp((T.steerIn || 0) * .75 * (S.bikeAirLean ?? 1), -.9, .9) : Math.abs(v) < 1.5 ? 0 : clamp(S.bikeArcade !== false && T.bikeLatA !== undefined ? Math.atan(-T.bikeLatA / g) : Math.atan(v * v * Math.tan((T.wheels.find(w => w.front) || {}).steer || 0) / (1.46 * g)), -1, 1);   /* drawn from where he's steering, so he always leans INTO the turn (not from the yaw, which flips sign when the back steps out) */
  T.bikeLean = (T.bikeLean || 0) + (tgt - (T.bikeLean || 0)) * Math.min(1, dt * (grounded ? 5 : 3.5));   /* the bars turn first, the lean follows a moment later */
  /* falling off: a hard knock (a sudden change of speed), or tipped well past upright by something else */
  const dv = T._bv ? V.len(V.sub(B.v, T._bv)) : 0; T._bv0 = T._bv; T._bv = B.v.slice();
  if (T.bikeCrash > 0) { T.bikeCrash -= dt; T.bikeLean *= Math.max(0, 1 - dt * 2); return; }
  { const jump = T._bx ? V.len(V.sub(B.x, T._bx)) : 0; T._bx = B.x.slice(); if (jump > 3) T.bikeGrace = .8; if (T.bikeGrace > 0) T.bikeGrace -= dt; }
  if (S.bikeFalls === true && !(T.bikeGrace > 0) && (up[1] < .45 * Math.min(1.6, +(S.bikeCrashSens ?? 100) / 100) || dv > 9 * 100 / Math.max(10, +(S.bikeCrashSens ?? 100)))) { T.bikeCrash = 2.5; if (T === TRUCK) { if (typeof say === 'function') say('Off the bike! (' + (up[1] < .45 ? 'tipped over' : Math.abs(B.v[1] - (T._bv0 || [0, 0, 0])[1]) > dv * .7 ? 'hard landing' : 'hit something') + ')', 1.6);
      /* thrown off: the same flight and ragdoll as a truck ejection (he's put back on the bike when it's done) */
      if (S.bikeEject !== false && typeof ejStart === 'function' && typeof ejOn === 'function' && ejOn() && typeof EJ !== 'undefined' && !EJ.cur && !(typeof REPLAY !== 'undefined' && REPLAY.on)) try { ejStart(0, TRUCK); } catch (e) { console.warn('bike eject', e); } } return; }
  /* hold it upright (and, in the air, damp the pitch a little so landings are on both wheels) */
  const wr = V.dot(B.w, fwd), k = grounded ? 240 : 60, c = grounded ? 30 : 12;
  B.w = V.add(B.w, V.mul(fwd, (-roll * k - wr * c) * dt));
  if (S.bikeArcade !== false) { bikeArcade(T, B, dt, up, fwd, right, grounded); T.bikeAir = grounded ? Math.max(0, (T.bikeAir || 0) - dt * 3) : Math.min(1, (T.bikeAir || 0) + dt * 4); return; }
  /* wheelie control: back wheel down, front up and the nose climbing past ~25° under power: ease off so it can't loop over */
  if (S.bikeWheelie !== false) { const fwW = T.wheels.find(w => w.front), rwW = T.wheels.find(w => !w.front), pitch = Math.asin(clamp(fwd[1], -1, 1)); if (rwW && rwW.contact && fwW && !fwW.contact && pitch > .42) { T.throttle = (T.throttle || 0) * .25; B.w = V.sub(B.w, V.mul(right, Math.min(V.dot(B.w, right), 0) * 0 + Math.max(0, V.dot(B.w, right)) * 4 * dt)); } }
  /* stability: on the ground the bike turns as much as the steering asks and no more (a landing in a whoop can't swing it round) */
  if (grounded && (T.bikeStab ?? 1) > 0) { const wantYaw = -v * Math.tan(T.steer || 0) / 1.46, k = clamp(6 * (T.bikeStab ?? 1) * dt, 0, 1); B.w[1] += (wantYaw - B.w[1]) * k; }
  /* traction control: when the back tyre spins up past the limit, ease the power so it drives instead of stepping out */
  if (grounded && T.bikeTC && T.bikeTC !== 'off') { const rw = T.wheels.find(w => !w.front), lim = { low: 5, medium: 2.5, high: 1.2 }[T.bikeTC] || 2.5; if (rw && rw.contact && Math.abs(rw.slip || 0) > lim) { T.throttle = (T.throttle || 0) * .5; rw.w -= Math.sign(rw.w) * Math.min(Math.abs(rw.w), (Math.abs(rw.slip) - lim) / (BIKE_BASE.wheelR || .34)); }  }
  /* in the air: throttle lifts the nose (the spinning back wheel), the brake drops it, the stick tips it either way; a little damping */
  if (!grounded) { const pr = V.dot(B.w, right), stick = bikeStickY(); const k2 = S.bikeAirPitch ?? 1; B.w = V.add(B.w, V.mul(right, ((T.throttle || 0) * 2.6 - (T.brake || 0) * 3.2 - stick * 3.4) * k2 * dt - pr * .8 * dt)); }
  T.bikeAir = grounded ? Math.max(0, (T.bikeAir || 0) - dt * 3) : Math.min(1, (T.bikeAir || 0) + dt * 4); }
function bikeStickY() { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); let y = gp ? gp.axes[1] || 0 : 0; if (Math.abs(y) < .2) y = 0; return clamp(-y, -1, 1); }   /* + = forward (nose down) */
const BIKE_KEYS = {}; addEventListener('keydown', e => { BIKE_KEYS[e.code] = true; }); addEventListener('keyup', e => { BIKE_KEYS[e.code] = false; });
function bikeWheels() { const mk = (front, x) => ({ front, side: 1, x, z: 0, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
  return [mk(true, BIKE_BASE.wheelX[0]), mk(false, BIKE_BASE.wheelX[1])]; }
function bikeSet(on) { const T = TRUCK, B = T.body; T.flatTurn = T.flatSlip = T.flatBars = 0; if (!B) return; const mp = truckModelPos();
  if (on) { T.base = BIKE_BASE; T.bike = true; T.topMul = 1.35; T.wheels = bikeWheels(); B.com = BIKE_BASE.com.slice(); B.setMass(BIKE_BASE.mass, BIKE_BASE.dims);
    B.x = V.add(mp, Q.rot(B.q, B.com)); B.obbs = [{ c: V.sub([0, .62, 0], B.com), h: [.95, .36, .3], mu: .5 }]; B.spheres = [{ c: V.sub([-.15, 1.45, 0], B.com), r: .3 }, { c: V.sub([.74, .49, 0], B.com), r: .19 }, { c: V.sub([-.72, .49, 0], B.com), r: .19 }]; T.bikeCrash = 0; }
  else { T.base = null; T.bike = false; T.topMul = 1; T.wheels = []; for (const [ix, ax] of TRUCK_BASE.wheelX.entries()) for (const s of [1, -1]) T.wheels.push({ ax: ix, front: ix === 0, side: s, x: ax, z: s * TRUCK_BASE.track, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
    B.com = TRUCK_BASE.com.slice(); B.x = V.add(mp, Q.rot(B.q, truckCom())); B._raise = undefined; applyTruckShape(); } }
frameStep('pre', 'bike swap', () => { const want = S.raceBike === true || (typeof rideIsBike === 'function' && rideIsBike()); if (TRUCK.body && want !== !!TRUCK.bike) bikeSet(want); if (TRUCK.bike && TRUCK.base !== BIKE_BASE) { TRUCK.base = BIKE_BASE; TRUCK.wheels = bikeWheels(); } });
/* ---- the bike's shape: every part adjustable on the BIKE SETUP page (wheel size, forks, rake, swingarm, ride height, bars),
   and the physics follows the shape (wheelbase, wheel size, height), plus power, grip, tyres, suspension and weight ---- */
function bikeGeo() { const n = (k, d) => { const v = +S[k]; return Number.isFinite(v) ? v : d; };
  const wsz = n('bikeWheel', 100) / 100, fork = n('bikeFork', 100) / 100, rake = n('bikeRake', 25) * Math.PI / 180, arm = n('bikeArm', 100) / 100, ride = n('bikeRide', 0) / 100, reach = n('bikeReach', 0) / 100, bw = n('bikeBarW', 100) / 100;
  const R = .34 * wsz, FL = .78 * fork, axY = R, rx = -.72 * arm, piv = [-.06, .52 + ride], head = [0, 0], fx0 = .74;
  /* the head sits above and behind the front axle along the rake; the front axle sits forward of the head */
  const headY = Math.max(axY + FL * Math.cos(rake), .95 + ride), fax = .5 + FL * Math.sin(rake) * (headY - axY) / (FL * Math.cos(rake) || 1) * .0 + (headY - axY) * Math.tan(rake), H = [.52 + ride * .2, headY];
  const fa = [H[0] + (headY - axY) * Math.tan(rake), axY];
  const seat = [-.28 - .15 * (arm - 1), .94 + ride + (R - .34) * .6], bars = [H[0] + .02 - reach, H[1] + .1], hw = .38 * bw;
  return { wsz, fork, rake, arm, ride, reach, bw, R, rx, fa, H, piv, seat, bars, hw, peg: [-.15, .5 + ride * .7 + (R - .34) * .4],
    slide: n('bikeSlide', 100) / 100, dg: n('bikeDriveGrip', 250) / 100, stab: n('bikeStab', 100) / 100, top: n('bikeTop', 100) / 100, tc: S.bikeTC || 'medium', tw: n('bikeTyreW', 100) / 100, power: n('bikePower', 100) / 100, grip: n('bikeGrip', 100) / 100, tyre: S.bikeTyre || 'knobby', stiff: n('bikeSusp', 100) / 100, weight: n('bikeWeight', 100) / 100, damp: n('bikeDamp', 100) / 100, arcade: S.bikeArcade !== false,
    key: ['bikeDriveGrip', 'bikeStab', 'bikeSlide', 'bikeTop', 'bikeTC', 'bikeTyreW', 'bikeWheel', 'bikeFork', 'bikeRake', 'bikeArm', 'bikeRide', 'bikeReach', 'bikeBarW', 'bikePower', 'bikeGrip', 'bikeTyre', 'bikeSusp', 'bikeWeight', 'bikeDamp', 'bikeArcade'].map(k => S[k]).join('|') }; }
/* the physics follows the shape and the tuning */
function bikeApply(T) { const G = bikeGeo(); if (T._geoKey === G.key && T.base === BIKE_BASE) return; T._geoKey = G.key; const B = T.body; T.bikeGrace = 1.2; T._bv = null;
  BIKE_BASE.wheelR = G.R; BIKE_BASE.wheelX = [G.fa[0], G.rx]; BIKE_BASE.mass = 230 * G.weight; BIKE_BASE.pMul = .17 * G.power * G.wsz; BIKE_BASE.kMul = .22 * (.35 + .65 * Math.sqrt(G.stiff)) * G.weight;   /* stiffness 1 = very soft, 100 = stock, 1000 = rock hard */
  /* the suspension mount stays where the wheels can always reach the ground (ride height lifts the frame and the weight, drawn above the wheels);
     softer springs sag more, so the mount is raised by the extra sag and the bike sits at the same height whatever the stiffness */
  { const sag = (BIKE_BASE.mass * 9.81 / 2) / (62000 * BIKE_BASE.kMul), sag0 = (230 * 9.81 / 2) / (62000 * .22); BIKE_BASE.mountY = G.R + .4 + clamp(sag - sag0, 0, .3); } BIKE_BASE.dMul = .2 * Math.sqrt((.35 + .65 * Math.sqrt(G.stiff)) * G.weight) * G.damp * (G.arcade ? 1.6 : 1); BIKE_BASE.arcade = G.arcade; T.bkG = G;
  BIKE_BASE.iMul = .22 * G.wsz * G.wsz; BIKE_BASE.kinMul = G.slide; BIKE_BASE.driveCap = G.tc === 'off' ? 0 : ({ low: 1.6, medium: 1.25, high: 1.05 }[G.tc] || 1.25); BIKE_BASE.dg = G.dg; T.bikeStab = G.stab; T.topMul = 1.35 * G.top; T.bikeTC = G.tc; BIKE_BASE.tyreW = .07 * G.tw; T.gripMul = G.grip * (G.tyre === 'road' ? 1.12 : G.tyre === 'slick' ? 1.22 : 1); T.mudMul = G.tyre === 'road' ? .7 : G.tyre === 'slick' ? .5 : 1;
  if (T.wheels && T.wheels.length === 2) { T.wheels[0].x = G.fa[0]; T.wheels[1].x = G.rx; }
  if (B) { const mp = truckModelPos(); B.com = [(G.fa[0] + G.rx) / 2 * .3, .58 + G.ride + (G.R - .34) * .6, 0]; B.setMass(BIKE_BASE.mass, [G.fa[0] - G.rx + .6, 1.2, .7]); B.x = V.add(mp, Q.rot(B.q, B.com));
    B.obbs = [{ c: V.sub([(G.fa[0] + G.rx) / 2, .62 + G.ride, 0], B.com), h: [(G.fa[0] - G.rx) / 2 + .2, .36, .3], mu: .5 }]; B.spheres = [{ c: V.sub([G.seat[0] + .1, G.seat[1] + .5, 0], B.com), r: .3 }, { c: V.sub([G.fa[0], G.R + .15, 0], B.com), r: G.R * .55 }, { c: V.sub([G.rx, G.R + .15, 0], B.com), r: G.R * .55 }]; } }
frameStep('pre', 'bike shape', () => { if (TRUCK.bike) bikeApply(TRUCK); });
function bikeMeshes() { const G = bikeGeo(), C = MESH.bikeG || (MESH.bikeG = {}); if (C.key === G.key && C.m) return C.m;
  const P = (S.bikeCol && S.bikeCol.length === 3) ? S.bikeCol : [220, 40, 30], DK = [30, 30, 34], MT = [150, 150, 158], SEAT = [24, 24, 26], b = MB(), H = [G.H[0], G.H[1], 0], piv = [G.piv[0], G.piv[1], 0];
  /* frame: the main tube from the head down to the swingarm pivot, the tank on it, the seat, side plates, engine, exhaust, rear fender */
  mbPrism(b, H, piv, .045, .045, P, 11, 8); mbPrism(b, [H[0] - .05, H[1] - .08, 0], [G.seat[0] + .1, G.seat[1] - .08, 0], .04, .04, P, 11, 8);
  mbBox(b, [(H[0] + G.seat[0]) / 2 + .12, (H[1] + G.seat[1]) / 2 + .02, 0], [.24, .1, .16], P, 11); mbBox(b, [G.seat[0], G.seat[1], 0], [.36, .05, .14], SEAT, 11);
  mbBox(b, [G.seat[0] - .12, G.seat[1] - .16, 0], [.24, .12, .18], P, 11); mbBox(b, [piv[0], piv[1] - .04, 0], [.24, .16, .13], DK, 11);
  /* the swingarm back to the rear axle, the rear fender over the tyre */
  mbBox(b, [G.rx + .05, G.R + G.R * 1.15, 0], [G.R * .9, .03, .1], P, 11);
  mbPrism(b, [piv[0] - .05, piv[1] - .05, .17], [G.rx - .1, G.R + .25, .2], .05, .05, MT, 11, 8);
  // Finned cylinder, crank covers and heat shield.
  for (const side of [-1,1]) {
    mbPrism(b,[piv[0],piv[1],side*.13],[piv[0],piv[1],side*.166],.115,.105,MT,11,12);
    for(let j=0;j<4;j++) mbBox(b,[piv[0]+.13,piv[1]+.04+j*.032,side*.137],[.1,.008,.012],MT,11);
  }
  mbPrism(b,[piv[0]-.22,piv[1]+.04,.21],[G.rx-.07,G.R+.25,.22],.065,.071,DK,11,10);
  const body = mbFinish(b);
  /* the front end (turns with the steering): forks from the head to the axle, the triple clamp, risers, bars, front fender, headlight, number plate */
  const f = MB(), fa = [G.fa[0] - H[0], G.fa[1] - H[1], 0], bars = [G.bars[0] - H[0], G.bars[1] - H[1], 0];
  for (const z of [-.07, .07]) mbPrism(f, [0, .04, z], [fa[0] * .55, fa[1] * .55, z], .04, .04, MT, 11, 6);   /* the upper fork tubes; the lower sliders are drawn live with the wheel */
  mbBox(f, [0, .02, 0], [.05, .03, .1], DK, 11); mbPrism(f, [0, .04, 0], bars, .02, .02, MT, 11, 5); mbBox(f, bars, [.025, .025, G.hw], DK, 11);
  for (const s of [-1, 1]) mbBox(f, [bars[0], bars[1], s * (G.hw - .04)], [.035, .035, .05], [20, 20, 22], 11);
  mbBox(f, [fa[0] + .04, fa[1] + G.R * 1.15, 0], [G.R * .7, .025, .09], P, 11); mbBox(f, [.1, -.08, 0], [.05, .1, .12], P, 11); mbBox(f, [.14, -.1, 0], [.02, .06, .08], [255, 250, 220], 39);
  const front = mbFinish(f);
  /* a wheel at unit size (axle along z), scaled to the wheel size when drawn: solid black sides, rim, hub, spokes, knobbly tread */
  const w = MB(), R = .34, disc = (z, r, col) => { for (let k = 0; k < 20; k++) { const a0 = k / 20 * Math.PI * 2, a1 = (k + 1) / 20 * Math.PI * 2; rTri2(w, [0, 0, z], [Math.cos(a0) * r, Math.sin(a0) * r, z], [Math.cos(a1) * r, Math.sin(a1) * r, z], col); } };
  mbPrism(w, [0, 0, -.07], [0, 0, .07], R, R, [26, 26, 28], 11, 20); disc(-.071, R, [18, 18, 20]); disc(.071, R, [18, 18, 20]);
  disc(-.074, R * .7, [70, 70, 76]); disc(.074, R * .7, [70, 70, 76]); mbPrism(w, [0, 0, -.09], [0, 0, .09], .06, .06, [150, 150, 158], 11, 8);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; for (const z of [-.078, .078]) mbBox(w, [Math.cos(a) * R * .38, Math.sin(a) * R * .38, z], [R * .34, .008, .004], MT, 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); }
  if (G.tyre === 'knobby') for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; mbBox(w, [Math.cos(a) * R, Math.sin(a) * R, 0], [.028, .022, .075], [14, 14, 16], 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); }
  C.key = G.key; return (C.m = { body, front, wheel: mbFinish(w), G }); }
function rTri2(b, p0, p1, p2, col) { const n = b.p.length / 3; mbVert(b, p0, col, 11); mbVert(b, p1, col, 11); mbVert(b, p2, col, 11); b.i.push(n, n + 1, n + 2, n, n + 2, n + 1); }
function bikeDraw(gl, U, draw) { gl_ = gl; const T = TRUCK, B = T.body, M = bikeMeshes(), G = M.G, mp = truckModelPos(), qd = T.bikeCrash > 0 ? B.q : Q.mul(B.q, Q.axis([1, 0, 0], T.bikeLean || 0)), qi = Q.inv(B.q);
  if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uSeeThrough) gl.uniform1f(U.uSeeThrough, 0);
  draw(M.body, U, M4.trs(mp, qd));
  /* the front end turns about the steering axis (along the forks) by the front wheel's steering angle */
  const fw = T.wheels.find(w => w.front), st = T===TRUCK && S.bikeFlat && S.bikeArcade!==false && Number.isFinite(T.flatBars) ? T.flatBars : fw ? Math.max(-.9, Math.min(.9, (fw.steer || 0) * (+(S.bikeBarAnim ?? 250) / 100))) : 0,   /* drawn only: the bars and front wheel show the steering this many times bigger (BIKE SETUP · HANDLEBAR TURN LOOK) */ ax = V.norm([G.H[0] - G.fa[0], G.H[1] - G.fa[1], 0]), qf = Q.mul(qd, Q.axis(ax, -st));
  draw(M.front, U, M4.trs(V.add(mp, Q.rot(qd, [G.H[0], G.H[1], 0])), qf)); T._barQ = qf;
  if (S.bikeRiderPose === false) { } else bikeRiderDraw(draw, U, T, mp, qd);
  const sc = G.R / .34; for (const w of T.wheels) { const h0 = w.hub || B.toW(V.sub([w.x, G.R, 0], B.com)), hy = clamp(Q.rot(qi, V.sub(h0, mp))[1], G.R - .25, G.R + .25);
    /* the front wheel rides on the fork line (sliding along it with the suspension), the back wheel on the end of the swingarm */
    const tr = Math.tan(G.rake), loc = w.front ? [G.fa[0] + (G.fa[1] - hy) * tr, hy, 0] : [G.rx, hy, 0], hub = V.add(mp, Q.rot(qd, w.front ? V.add([G.H[0], G.H[1], 0], Q.rot(Q.mul(Q.inv(qd), qf), V.sub(loc, [G.H[0], G.H[1], 0]))) : loc));
    const q = Q.mul(w.front ? qf : qd, Q.axis([0, 0, 1], -w.ang)); draw(M.wheel, U, M4.trs(hub, q, [sc, sc, G.tw]));
    /* the suspension you can see: the swingarm pivots at the frame and swings with the back wheel; the fork sliders run up the fork tubes from the front axle */
    const MT = [150, 150, 158], pr = Q.rot(qd, [0, 0, 1]);
    if (!w.front) { for (const z of [-.08, .08]) bikeSeg(draw, U, V.add(mp, Q.rot(qd, [G.piv[0], G.piv[1] - .02, z])), V.add(hub, V.mul(pr, z)), .06, MT, 'arm'); }
    else { const fr = Q.rot(qf, [0, 0, 1]), ax2 = V.norm(V.sub(V.add(mp, Q.rot(qd, [G.H[0], G.H[1], 0])), hub)); for (const z of [-.07, .07]) bikeSeg(draw, U, V.add(hub, V.mul(fr, z)), V.add(V.add(hub, V.mul(fr, z)), V.mul(ax2, .42)), .075, [190, 190, 196], 'slider'); } } }
/* helmets and the cape on your rider (career unlocks, or Settings outside the career) */
function bikeHelmetMesh(kind) { const C = MESH.bikeHelm || (MESH.bikeHelm = {}); if (C[kind] !== undefined) return C[kind]; const b = MB(), hx = .12, hy = 1.62;
  if (kind === 'mx') { mbBox(b, [hx + .17, hy + .1, 0], [.1, .015, .13], [230, 110, 20], 11); mbBox(b, [hx + .2, hy - .08, 0], [.05, .05, .08], [230, 110, 20], 11); }
  else if (kind === 'visor') { mbBox(b, [hx + .14, hy, 0], [.03, .08, .13], [200, 210, 225], 11); }
  else if (kind === 'devil') { mbBox(b, [hx, hy, 0], [.155, .155, .145], [170, 16, 14], 11); for (const s of [-1, 1]) mbPrism(b, [hx, hy + .12, s * .1], [hx - .05, hy + .32, s * .2], .05, .006, [236, 226, 200], 11, 5); }
  else if (kind === 'skull') { mbBox(b, [hx + .14, hy - .01, 0], [.025, .13, .12], [236, 232, 218], 11); for (const z of [-.05, .05]) mbBox(b, [hx + .165, hy + .02, z], [.01, .03, .03], [5, 5, 5], 11); mbBox(b, [hx + .165, hy - .08, 0], [.01, .015, .07], [5, 5, 5], 11); }
  else if (kind === 'crown') { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mbPrism(b, [hx + Math.cos(a) * .11, hy + .15, Math.sin(a) * .11], [hx + Math.cos(a) * .11, hy + .27, Math.sin(a) * .11], .03, .008, [235, 190, 50], 11, 4); } mbBox(b, [hx, hy + .16, 0], [.12, .02, .12], [235, 190, 50], 11); }
  else return (C[kind] = null); return (C[kind] = mbFinish(b)); }
{ const o = bikeDraw; bikeDraw = function (gl, U, draw) { o(gl, U, draw); const T = TRUCK, B = T.body, mp = truckModelPos(), qd = T.bikeCrash > 0 ? B.q : Q.mul(B.q, Q.axis([1, 0, 0], T.bikeLean || 0));
  const hk = typeof riderHelmet === 'function' ? riderHelmet() : 'none', hm = hk !== 'none' ? bikeHelmetMesh(hk) : null; const posed = S.bikeRiderPose !== false && T._headL, hoff = posed ? V.sub(T._headL, [.12, 1.62, 0]) : [0, 0, 0]; if (hm && !(S.bikeRiderPose !== false && T.bikeCrash > 0)) draw(hm, U, M4.trs(V.add(mp, Q.rot(qd, hoff)), qd));
  const cc = typeof riderCape === 'function' ? riderCape() : null; if (cc && typeof capeStep === 'function') { const cl = posed && T._chestL ? T._chestL : [-.05, 1.45, 0], aL = V.add(mp, Q.rot(qd, [cl[0] - .12, cl[1], -.17])), aR = V.add(mp, Q.rot(qd, [cl[0] - .12, cl[1], .17])); T.cape = T.cape && T.cape.col === cc ? T.cape : { col: cc };
    const cdt = clamp(RTIME - (T.cape.lt ?? RTIME - 1 / 60), 1 / 240, 1 / 30); T.cape.lt = RTIME; capeStep(T.cape, aL, aR, B.v, cdt); capeDraw(draw, U, T.cape, cc); } }; }

/* ---- the rider, posed every frame: hips on the seat (up off it in the air), torso leaning with the stick, hands on the bars,
   feet on the pegs, and the inside leg out the harder you lean into a turn ---- */
function bikeSeg(draw, U, a, b, th, col, key) { const C = MESH.bikeSeg || (MESH.bikeSeg = {}); const m = C[key] || (C[key] = (() => { const bb = MB(); mbBox(bb, [0, 0, 0], [.5, .5, .5], col, 11); return mbFinish(bb); })());
  const d = V.sub(b, a), L = V.len(d) || 1e-3, y = V.mul(d, 1 / L), ref = Math.abs(y[1]) < .9 ? [0, 1, 0] : [1, 0, 0], x = V.norm(V.cross(ref, y)), z = V.cross(x, y);
  draw(m, U, M4.trs(V.mul(V.add(a, b), .5), qFromAxes(x, y, z), [th, L, th])); }
function ik2(a, t, l1, l2, pole) { const d = V.sub(t, a), D = clamp(V.len(d), .01, l1 + l2 - .001), dn = V.mul(d, 1 / (V.len(d) || 1)), ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const pv = V.norm(V.sub(pole, V.mul(dn, V.dot(pole, dn)))); return V.add(a, V.add(V.mul(dn, ca * l1), V.mul(pv, sa * l1))); }
let gl_ = null; function bikeRiderDraw(draw, U, T, mp, qd) { const W = p => V.add(mp, Q.rot(qd, p)), WD = v => Q.rot(qd, v), P = (S.bikeCol && S.bikeCol.length === 3) ? S.bikeCol : [220, 40, 30], SUIT = [40, 44, 60], BOOT = [30, 30, 34], HEL = [235, 235, 235];
  if (T.bikeCrash > 0) { T._headL = null; return; }   /* thrown off: he's not on the bike */
  const air = T.bikeAir || 0, stick = bikeStickY(), lean = T.bikeLean || 0, side = Math.sign(lean) || 1, legOut = Math.max(clamp((Math.abs(lean) - .17) / .35, 0, 1), T.bikeDrift || 0) * (1 - air);
  T._rp = T._rp || { lean: 0, fwd: 0 }; T._rp.fwd += (stick - T._rp.fwd) * .15;
  /* hips: on the seat, up and back off it in the air (knees soak up the landing); body shifts to the inside of a turn */
  const G = bikeGeo(); /* standing up and shoving the bike down: he stays upright in the world while the bike tips away under him (up to ~45°), legs and arms stretched out */
  const push = T.bikePush || 0, bp = Math.asin(clamp(T.body.dirW([1, 0, 0])[1], -1, 1)), keep = push * clamp(bp, -.9, .9);
  const hip = [G.seat[0] + .06 - .08 * air + .06 * T._rp.fwd + .26 * push + .35 * Math.max(0, keep), G.seat[1] + .04 + .26 * air + .38 * push, side * .08 * legOut];
  const tAng = .55 + .35 * T._rp.fwd + .15 * air - .3 * push + keep, spine = [Math.sin(tAng) * .5, Math.cos(tAng) * .5, side * .04 * legOut], chest = V.add(hip, spine), neck = V.add(hip, V.mul(spine, 1.18));
  const sprite = S.bikeRiderLook === 'sprite' && typeof drvDraw === 'function' && typeof drvOn === 'function' && drvOn();
  if (sprite) { const pv = [-.12, 1.43, -.36], want = W(V.add(hip, [.02, .02, 0])); try { drvDraw(gl_ || R.gl, U, draw, T, 0, V.sub(want, Q.rot(qd, pv)), qd, false); } catch (e) { } }
  if (!sprite) bikeSeg(draw, U, W(hip), W(chest), .3, P, 'torso'); if (!sprite) bikeSeg(draw, U, W(V.add(hip, V.mul(spine, .2))), W(V.add(hip, V.mul(spine, .75))), .33, SUIT, 'waist');
  const head = V.add(neck, [.06, .13, 0]); T._headL = head; T._chestL = chest; if (!sprite) { bikeSeg(draw, U, W(V.add(head, [0, -.13, 0])), W(V.add(head, [0, .15, 0])), .29, HEL, 'helm'); bikeSeg(draw, U, W(V.add(head, [.13, -.02, 0])), W(V.add(head, [.13, .06, 0])), .2, [20, 24, 30], 'visor'); } else T._headL = null;
  for (const s of [-1, 1]) { const qf = T._barQ ? Q.mul(Q.inv(qd), T._barQ) : [0, 0, 0, 1], hand = V.add([G.H[0], G.H[1], 0], Q.rot(qf, [G.bars[0] - G.H[0], G.bars[1] - G.H[1], s * (G.hw - .05)])), sh = V.add(chest, [0, -.02, s * .2]), armL = Math.max(.3, V.len(V.sub(hand, sh)) * .56), el = ik2(sh, hand, armL, armL, [-.4, -.3, s * .8]);
    bikeSeg(draw, U, W(sh), W(el), .1, SUIT, 'arm'); bikeSeg(draw, U, W(el), W(hand), .09, SUIT, 'arm'); bikeSeg(draw, U, W(V.add(hand, [-.02, 0, 0])), W(V.add(hand, [.03, 0, 0])), .1, BOOT, 'glove');
    const out = s === side ? legOut : 0, hp = V.add(hip, [0, -.05, s * .12]), foot = out > 0 ? V.add(V.mul([G.peg[0], G.peg[1], s * .2], 1 - out), V.mul([G.peg[0] + .55, .3, s * .62], out)) : [G.peg[0] + .04 * air, G.peg[1], s * .2], legL = Math.max(.44, V.len(V.sub(foot, hp)) * .55);
    const kn = ik2(hp, foot, legL, legL, [1, .2, s * .5]); bikeSeg(draw, U, W(hp), W(kn), .14, SUIT, 'thigh'); bikeSeg(draw, U, W(kn), W(foot), .12, SUIT, 'shin'); bikeSeg(draw, U, W(V.add(foot, [-.05, -.03, 0])), W(V.add(foot, [.12, -.03, 0])), .12, BOOT, 'boot'); } }

{ const o = resetTruck; resetTruck = function () { const r = o.apply(this, arguments); if (TRUCK.bike) { TRUCK.flatTurn = TRUCK.flatSlip = TRUCK.flatBars = 0; TRUCK.bikeCrash = 0; TRUCK.bikeLean = 0; TRUCK._bv = null; TRUCK.bikeGrace = 1; } return r; }; }
/* the bike (and the imps' bikes) ignore the truck's setup sliders (lift, wheel size, ride height, springs, gearing/top speed, power, grip...):
   a light bike on a monster truck's gearing barely moves. It has its own BIKE SETUP instead. */
const BIKE_NEUTRAL = ['steerLock', 'steerSpeed', 'steerReturn', 'steerSpeedSens', 'brake', 'engineBrake', 'handbrake', 'mudGrip', 'mudDrag', 'wet', 'throttleRamp', 'wheelSize', 'wheelWidth', 'lift', 'rideHeight', 'travel', 'springF', 'springR', 'dampF', 'dampR', 'antiRollF', 'antiRollR', 'mass', 'gripF', 'gripR', 'power', 'topSpeed', 'comX', 'comY', 'comZ', 'lowRatio', 'slideGrip'];
{ const o = stepTruck; stepTruck = function (dt, T = TRUCK) { if (!T || !T.base || !T.base.balance || S.bikeOwnSetup === false) return o(dt, T); const keep = {};
    for (const k of BIKE_NEUTRAL) { keep[k] = SV_CACHE[k]; SV_CACHE[k] = 1; } try { return o(dt, T); } finally { for (const k of BIKE_NEUTRAL) { if (keep[k] === undefined) delete SV_CACHE[k]; else SV_CACHE[k] = keep[k]; } } }; }
/* a live readout while you ride (switch bikeDebug, on for now): speed, steering in and out, wheels touching, gear, crash state */
{ let el = null; setInterval(() => { const T = TRUCK, on = T.bike && S.bikeDebug !== false && !(typeof MENU !== 'undefined' && MENU.open);
    if (!el) { el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:25;font:bold 12px ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.55);padding:4px 10px;border-radius:8px;pointer-events:none'; document.body.append(el); }
    el.style.display = on ? 'block' : 'none'; if (!on || !T.body) return; const B = T.body, up = B.dirW([0, 1, 0]);
    el.textContent = `BIKE ${(Math.hypot(B.v[0], B.v[2]) * 3.6) | 0} km/h · steer in ${(T.steerIn || 0).toFixed(2)} → ${(T.steer * 57.3).toFixed(0)}° · wheels ${T.wheels.map(w => w.contact ? '●' : '○').join('')} · gear ${T.park ? 'P' : T.gear} · ${(T.throttle || 0).toFixed(1)} gas · ${T.bikeCrash > 0 ? 'OFF THE BIKE' : up[1] < .6 ? 'tipping' : 'upright'}${typeof EJ !== 'undefined' && EJ.cur ? ' · ejected' : ''}`; }, 150); }

/* a computer rider on your bike setup (used by the race tests and the TESTED setup) */
function bikeAiMake(A) { const B = A.body, mp = V.sub(B.x, Q.rot(B.q, B.com)); A.special = A.special || 'testbike'; A.base = BIKE_BASE; A.wheels = bikeWheels(); A.mode = '2WD'; A.topMul = TRUCK.topMul || 1.35; A.gripMul = TRUCK.gripMul || 1; A.bikeTC = TRUCK.bikeTC || 'medium'; A.bikeStab = TRUCK.bikeStab ?? 1;
  B.com = BIKE_BASE.com.slice(); B.setMass(BIKE_BASE.mass, [1.8, 1.2, .7]); B.x = V.add(mp, Q.rot(B.q, B.com)); B.x[1] += .1; B.obbs = [{ c: V.sub([0, .62, 0], B.com), h: [.95, .36, .3], mu: .5 }]; B.spheres = [{ c: V.sub([-.15, 1.45, 0], B.com), r: .3 }]; A.bikeCrash = 0; A.bikeGrace = 1; A._bv = null; }

/* one time: falling off is switched off for everyone until the crash rules are worked out (the owner can turn it back on in BIKE SETUP) */
try { if (!S.bikeFallsV2) { setS('bikeFalls', false); setS('bikeFallsV2', 1); } } catch (e) {}

/* ARCADE BIKE (BIKE SETUP · PHYSICS: ARCADE, the default; TYRE SIM is the old tyre-by-tyre physics).
   Done the way the classic motocross games do it: the springs, the jumps, gravity and the bumps are still real, but the tyres don't
   wrestle the bike. On the ground it goes where it points: the gas pulls it along the ground up to its top speed, sideways sliding is
   soaked up by the grip, and it turns as tight as the steering asks (up to what the grip can hold, then it drifts wide). It can't fall over,
   the lean is drawn, and in the air the stick (and the gas and brake) pitch it so you can set it down on the back wheel. */
// Rear drive and cornering share a traction budget. No scripted turn or timer.
function counterGain() { return clamp(+(S.bikeCounter ?? 100),0,200)/100; }
function flatTrackLoad(T,G,vf,vs,rate,drive,mud,dt) {
  const steer=clamp(T.steerIn||0,-1,1), throttle=clamp(T.throttle||0,0,1);
  const load=clamp((vf-5)/6,0,1), corner=clamp(Math.abs(steer)*2,0,1);
  const grip=16*Math.pow(G.grip/3,.4)*mud;
  const demand=Math.hypot(drive*throttle/Math.sqrt(G.dg/4),vf*rate)/Math.max(1,grip);
  const tc=({off:1,low:.92,medium:.8,high:.42})[G.tc]??.8;
  const power=clamp((demand-1)*3,0,1)*throttle*tc;
  const target=load*corner*Math.max(power,clamp((T.hand||0)*(S.bikeWhip??100)/100,0,1));
  const old=T.flatSlip||0;
  T.flatSlip=old+(target-old)*(1-Math.exp(-dt*(target>old?8:5)));
  // Ground velocity at the front axle in the chassis frame. Positive steer
  // points right, while positive lateral speed and yaw point left.
  const frontAngle=Math.atan2(-vs-rate*(G.fa[0]-T.body.com[0]),Math.max(3,vf));
  // Hold the original turn only while rear slip still supports it. Reversing
  // the stick now catches the slide instead of requesting an opposite lean.
  const rearAngle=Math.atan2(vs+rate*(G.rx-T.body.com[0]),Math.max(3,vf));
  if (!T.flatTurn && T.flatSlip>.18 && Math.abs(rearAngle)>.055 && rearAngle*rate<0)
    T.flatTurn=Math.sign(rearAngle);
  if (!counterGain() || T.flatSlip<.09 || T.flatTurn*rearAngle<.028 || vf<5) T.flatTurn=0;
  const counter=Math.max(0,-(T.flatTurn||0)*steer);
  const normal=clamp((T.steer||0)*(S.bikeBarAnim??250)/100,-.9,.9);
  const blend=clamp(T.flatSlip*2,0,1)*load*Math.min(1,counterGain());
  const bars=normal+(clamp(frontAngle*Math.max(1,counterGain())-(T.flatTurn||0)*counter*.18*counterGain(),-.42,.42)-normal)*blend;
  T.flatBars=(T.flatBars??normal)+(bars-(T.flatBars??normal))*(1-Math.exp(-dt*18));
  return T.flatSlip;
}
function bikeArcade(T, B, dt, up, fwd, right, grounded) {
  const G = (T === TRUCK || T.special === 'testbike') ? (T.bkG || (T.bkG = bikeGeo())) : BIKE_STOCK_G, rw = T.wheels.find(w => !w.front), fw = T.wheels.find(w => w.front), wR = T.base.wheelR || BIKE_BASE.wheelR || .34;
  const flat=T===TRUCK && S.bikeFlat && !T.park && !T.reverse && fw?.contact && rw?.contact && grounded;
  if (T===TRUCK && !flat) { T.flatTurn=0; T.flatSlip=0; T.flatBars=undefined; }
  const stick = (T === TRUCK) ? bikeStickY() : 0;
  if (grounded) T.bikePush = Math.max(0, (T.bikePush || 0) - dt * 3.5);   /* still standing as the wheel touches, then sits back down */
  if (!grounded) { /* air: pitch with the stick, the gas (nose up) and the brake (nose down); a little yaw from the bars; damped */
    const back = Math.max(0, -stick), pr = V.dot(B.w, right), k2 = S.bikeAirPitch ?? 1; B.w = V.add(B.w, V.mul(right, ((T.throttle || 0) * 2.2 - (T.brake || 0) * 2.8 - stick * 6.5 - stick * back * 7) * k2 * dt - pr * (stick ? .25 : 1.2) * dt));   /* the longer you hold the stick, the further it pitches */
    /* leaning back in the air: he stands up and shoves the bike down with his feet, so the back wheel reaches the ground sooner and bites */
    T.bikePush = (T.bikePush || 0) + (back - (T.bikePush || 0)) * Math.min(1, dt * 16); if (back > 0 && B.v[1] < 6) B.v[1] -= back * 8 * (S.bikePushDown ?? 1) * dt;
    B.w[1] += ((-(T.steer || 0) * (T === TRUCK ? 1.2 : 0)) - B.w[1]) * Math.min(1, dt * 2); return; }   /* computer riders keep their heading in the air */
  const n = groundN(B.x[0], B.x[2]); let f = V.sub(fwd, V.mul(n, V.dot(fwd, n))); const fl = V.len(f) || 1; f = V.mul(f, 1 / fl); const s = V.norm(V.cross(n, f));
  let vf = V.dot(B.v, f), vs = V.dot(B.v, s);
  /* speed: hard pull from low down, fading toward the top speed; more power than the tyre can take spins the back wheel (a burnout) */
  const mud = rw && rw.contact && rw.gt >= 2 && rw.gt <= 3 ? .72 * (T.mudMul || 1) + (1 - (T.mudMul || 1)) * .2 : 1;
  const vmax = 40 * G.top * mud, aPow = 7.5 * Math.pow(G.power, .6), aGrip = 13 * Math.pow(G.dg / 2.5, .5) * G.grip, aMax = Math.min(aPow, aGrip);
  let spin = 0;
  if (T.park) { vf *= Math.max(0, 1 - dt * 8); vs *= Math.max(0, 1 - dt * 8); }
  else if (T.reverse) { if ((T.throttle || 0) > .05) vf += (-6 - vf) * Math.min(1, dt * 1.5) * T.throttle; }
  else if ((T.throttle || 0) > .02 && rw && rw.contact) { const x = clamp(vf / vmax, -1, 1.2); vf += T.throttle * aMax * Math.max(0, 1 - x * x) * dt; spin = aPow > aGrip ? (aPow - aGrip) / aPow : 0; }
  if ((T.brake || 0) > .02) { const d = 14 * T.brake * dt; vf = Math.abs(vf) <= d ? 0 : vf - Math.sign(vf) * d; }
  vf -= Math.sign(vf) * Math.min(Math.abs(vf), (.35 + .0007 * vf * vf + (mud < 1 ? 1.5 : 0)) * dt);   /* rolling and air drag */
  /* sideways: the grip soaks up a slide; a big slide (or slide grip turned down) lets it drift */
  /* tap the handbrake (X, as on the truck): the back tyre lets go for a moment and the tail whips out into the turn; he sticks his leg out.
     A tap gives a short slide that grips back up by itself; holding it keeps the back loose (BIKE SETUP · REAR SLIDE sets how much) */
  const whipK = +(S.bikeWhip ?? 100) / 100; T.bikeDrift = (T.hand || 0) > .1 && whipK > 0 ? 1 : Math.max(0, (T.bikeDrift || 0) - dt * 2.2); const dr = T.bikeDrift * Math.min(1, whipK);
  if ((T.hand || 0) > .1) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3 * dt);   /* a little scrub off the locked rear */
  const slide=flat ? flatTrackLoad(T,G,vf,vs,V.dot(B.w,n),aMax*Math.max(0,1-(vf/vmax)**2),mud,dt) : 0;
  const release=flat ? slide : Math.max(dr,T.bikeDrift||0);
  const latK = 9 * G.grip * (Math.abs(vs) > 3 ? .45 + .55 * G.slide : 1); { const vs0 = vs; const gripRate=flat ? 1/(1/latK+slide*.18) : latK*(1-.85*dr);
      vs *= Math.exp(-gripRate*dt); if (release > 0) { /* never more than the speed it had going in (a slide can't make it faster), and never past top speed */
      const sp0 = Math.hypot(vf, vs0), room = Math.sqrt(Math.max(0, sp0 * sp0 * .995 - vs * vs)), want = Math.abs(vf) + Math.abs(vs0 - vs) * .6;
      vf = Math.sign(vf || 1) * Math.min(want, Math.max(Math.abs(vf), Math.min(room, vmax))); } }   /* coming out of a slide carries most of the speed on forward
  /* turning: as tight as the bars ask, but never more sideways pull than the grip holds (it runs wide instead of tipping) */
  const L = Math.max(1, ((T.base.wheelX || BIKE_BASE.wheelX)[0] - (T.base.wheelX || BIKE_BASE.wheelX)[1]) || 1.46), st = T.steer || 0;
  /* at speed the bars barely turn, so the turn comes from the lean: full stick asks for a full-lean turn (about 55°), held back only by the grip */
  const latMax = 9.81 * 2.4 * G.grip, sIn = clamp(T.steerIn || 0, -1, 1), yawGeo = -vf * Math.tan(st) / L, yawLean = -Math.sign(vf) * sIn * 9.81 * 2.0 * (+(S.bikeTurn ?? 100) / 100) / Math.max(4, Math.abs(vf));
  let yaw = Math.abs(yawLean) > Math.abs(yawGeo) && Math.abs(vf) > 4 ? yawLean : yawGeo; if (Math.abs(vf * yaw) > latMax) yaw = Math.sign(yaw) * latMax / Math.max(1, Math.abs(vf));
  if (!(fw && fw.contact)) yaw *= .5;   /* front up (a wheelie, or bouncing): less steering */
  if (flat) {
    // Outward steering stabilizes yaw; no bonus rotation from the arcade handbrake.
    if (T.flatTurn && T.flatTurn*sIn<=0) {
      const catchInput=Math.abs(sIn);
      yaw=-T.flatTurn*Math.max(0,-T.flatTurn*V.dot(B.w,n))*(1-Math.min(.95,.55*catchInput*counterGain()));
    }
    const correction=clamp((T.flatBars||0)*Math.sign(yaw),0,.32);
    yaw*=1+slide*(.14-1.4*correction*Math.min(1,counterGain()));
    spin=Math.max(spin,slide*.32);
  } else if (dr > 0 && Math.abs(vf) > 3) yaw = yaw * (1 + 1.0 * dr * whipK) + (-Math.sign(vf) * Math.sign(st || 0) * .7 * dr * whipK);   /* the tail swings round: more turn than the bars alone */
  /* landing already leaned into a turn: it bites straight away (the lean you set in the air carries into the corner) */
  if (Math.abs(T.bikeLean || 0) > .2 && Math.sign(T.bikeLean) === Math.sign(st || T.bikeLean) && Math.abs(yaw) < Math.abs(Math.tan(T.bikeLean)) * 9.81 / Math.max(4, Math.abs(vf)) * .6) yaw = -Math.sign(vf) * Math.sign(T.bikeLean) * Math.min(latMax / Math.max(4, Math.abs(vf)), Math.abs(Math.tan(T.bikeLean)) * 9.81 / Math.max(4, Math.abs(vf)) * .6);
  T.bikeLatA = vf * yaw;   /* the drawn lean follows the turn it is actually making */
  const wn = V.dot(B.w, n); B.w = V.add(B.w, V.mul(n, (yaw - wn) * Math.min(1, dt * 6)));   /* the bike follows the bars a beat behind, not instantly */
  /* the normal-direction velocity is the springs' business; only the along-ground part is set */
  const vn = V.dot(B.v, n); B.v = V.add(V.add(V.mul(f, vf), V.mul(s, vs)), V.mul(n, vn));
  /* pitch on the ground: the springs follow the bumps; the stick shifts his weight (forward holds the nose down, back lifts it) */
  if (stick) B.w = V.sub(B.w, V.mul(right, stick * 2.6 * dt));
  /* the wheels roll at road speed (the back spins faster in a burnout) so the engine note, spin and dust all follow */
  for (const w of T.wheels) if (w.contact) { w.w = vf / wR * (w.front ? 1 : 1 + spin * 1.5 * (T.throttle || 0)); w.slip = w.front ? 0 : spin * 10 * (T.throttle || 0); }
  T.bikeSpin = spin; }

/* the computer's own bikes (imps) ride on stock arcade tuning, whatever the player has set on his */
const BIKE_STOCK_G = { top: .97, power: 1, dg: 2.5, grip: 1, slide: 1 };
