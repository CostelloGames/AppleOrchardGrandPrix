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
  /* the drawn lean: tan(lean) = speed x yaw rate / g, smoothed */
  const tgt = Math.abs(v) < 1.5 || !grounded ? (grounded ? 0 : T.bikeLean || 0) : clamp(Math.atan(-v * B.w[1] / g), -.9, .9);
  T.bikeLean = (T.bikeLean || 0) + (tgt - (T.bikeLean || 0)) * Math.min(1, dt * 6);
  /* falling off: a hard knock (a sudden change of speed), or tipped well past upright by something else */
  const dv = T._bv ? V.len(V.sub(B.v, T._bv)) : 0; T._bv = B.v.slice();
  if (T.bikeCrash > 0) { T.bikeCrash -= dt; T.bikeLean *= Math.max(0, 1 - dt * 2); return; }
  if (S.bikeFalls !== false && (up[1] < .45 || dv > (S.bikeKnock ?? 9))) { T.bikeCrash = 2.5; if (typeof say === 'function' && T === TRUCK) say('Off the bike!', 1.2); return; }
  /* hold it upright (and, in the air, damp the pitch a little so landings are on both wheels) */
  const wr = V.dot(B.w, fwd), k = grounded ? 240 : 60, c = grounded ? 30 : 12;
  B.w = V.add(B.w, V.mul(fwd, (-roll * k - wr * c) * dt));
  if (!grounded) { const pr = V.dot(B.w, right); B.w = V.sub(B.w, V.mul(right, pr * 1.5 * dt)); } }
function bikeWheels() { const mk = (front, x) => ({ front, side: 1, x, z: 0, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
  return [mk(true, BIKE_BASE.wheelX[0]), mk(false, BIKE_BASE.wheelX[1])]; }
function bikeSet(on) { const T = TRUCK, B = T.body; if (!B) return; const mp = truckModelPos();
  if (on) { T.base = BIKE_BASE; T.bike = true; T.topMul = 1.35; T.wheels = bikeWheels(); B.com = BIKE_BASE.com.slice(); B.setMass(BIKE_BASE.mass, BIKE_BASE.dims);
    B.x = V.add(mp, Q.rot(B.q, B.com)); B.obbs = [{ c: V.sub([0, .62, 0], B.com), h: [.95, .36, .3], mu: .5 }]; B.spheres = [{ c: V.sub([-.15, 1.45, 0], B.com), r: .3 }, { c: V.sub([.74, .34, 0], B.com), r: .34 }, { c: V.sub([-.72, .34, 0], B.com), r: .34 }]; T.bikeCrash = 0; }
  else { T.base = null; T.bike = false; T.topMul = 1; T.wheels = []; for (const [ix, ax] of TRUCK_BASE.wheelX.entries()) for (const s of [1, -1]) T.wheels.push({ ax: ix, front: ix === 0, side: s, x: ax, z: s * TRUCK_BASE.track, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
    B.com = TRUCK_BASE.com.slice(); B.x = V.add(mp, Q.rot(B.q, truckCom())); B._raise = undefined; applyTruckShape(); } }
frameStep('pre', 'bike swap', () => { const want = S.raceBike === true || (typeof rideIsBike === 'function' && rideIsBike()); if (TRUCK.body && want !== !!TRUCK.bike) bikeSet(want); if (TRUCK.bike && TRUCK.base !== BIKE_BASE) { TRUCK.base = BIKE_BASE; TRUCK.wheels = bikeWheels(); } });
/* ---- the picture: a dirt bike and its rider, built from boxes and tubes ---- */
function bikeMeshes() { if (MESH.bike) return MESH.bike;
  const P = (S.bikeCol && S.bikeCol.length === 3) ? S.bikeCol : [220, 40, 30], DK = [30, 30, 34], MT = [150, 150, 158], SEAT = [24, 24, 26], b = MB();
  /* frame, tank, seat, side plates, fenders, exhaust, bars, forks, headlight */
  mbBox(b, [.1, .72, 0], [.42, .14, .2], P, 11); mbBox(b, [.28, .9, 0], [.26, .12, .17], P, 11); mbBox(b, [-.28, .94, 0], [.42, .05, .14], SEAT, 11);
  mbBox(b, [-.42, .76, 0], [.26, .12, .2], P, 11); mbBox(b, [-.78, .74, 0], [.3, .03, .1], P, 11); mbBox(b, [.86, .62, 0], [.22, .03, .09], P, 11);
  mbPrism(b, [0, .5, .17], [-.86, .7, .2], .05, .05, MT, 11, 8); mbBox(b, [-.05, .48, 0], [.24, .16, .13], DK, 11);
  mbPrism(b, [.52, 1.12, 0], [.74, .36, 0], .04, .04, MT, 11, 8); mbBox(b, [.5, 1.16, 0], [.03, .03, .38], DK, 11); mbBox(b, [.62, 1.02, 0], [.05, .1, .12], P, 11); mbBox(b, [.66, 1.0, 0], [.02, .06, .08], [255, 250, 220], 39);
  mbPrism(b, [-.1, .5, 0], [-.72, .34, 0], .05, .05, MT, 11, 8);
  /* the rider: boots on the pegs, knees bent, leaning over the bars, helmet with a visor */
  const SUIT = [40, 44, 60], ACC = P, HEL = [235, 235, 235];
  for (const z of [-.2, .2]) { mbPrism(b, [-.15, .5, z], [.08, .78, z * .9], .07, .07, SUIT, 11, 8); mbPrism(b, [.08, .78, z * .9], [-.2, 1.0, z * .7], .08, .08, SUIT, 11, 8); mbBox(b, [-.13, .46, z], [.12, .06, .06], DK, 11); }
  mbBox(b, [-.12, 1.28, 0], [.16, .28, .2], ACC, 11, null, p => Q.rot(Q.axis([0, 0, 1], -.55), p)); mbBox(b, [-.08, 1.3, 0], [.17, .2, .21], SUIT, 11, null, p => Q.rot(Q.axis([0, 0, 1], -.55), p));
  for (const z of [-.26, .26]) mbPrism(b, [.02, 1.44, z * .8], [.48, 1.17, z * 1.3], .055, .05, SUIT, 11, 8);
  mbBox(b, [.12, 1.62, 0], [.15, .15, .14], HEL, 11); mbBox(b, [.25, 1.6, 0], [.03, .06, .11], [20, 24, 30], 11); mbBox(b, [.21, 1.52, 0], [.07, .03, .08], ACC, 11);
  const body = mbFinish(b);
  /* a wheel: knobbly tyre, rim, hub, spokes (axle along z) */
  const w = MB(), R = BIKE_BASE.wheelR; mbPrism(w, [0, 0, -.07], [0, 0, .07], R, R, [26, 26, 28], 11, 16); mbPrism(w, [0, 0, -.075], [0, 0, .075], R * .72, R * .72, MT, 11, 16); mbPrism(w, [0, 0, -.09], [0, 0, .09], .06, .06, [90, 90, 96], 11, 8);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mbBox(w, [Math.cos(a) * R * .38, Math.sin(a) * R * .38, 0], [R * .36, .008, .008], MT, 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; mbBox(w, [Math.cos(a) * R, Math.sin(a) * R, 0], [.03, .025, .075], [18, 18, 20], 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); }
  return (MESH.bike = { body, wheel: mbFinish(w) }); }
function bikeDraw(gl, U, draw) { const T = TRUCK, B = T.body, M = bikeMeshes(), mp = truckModelPos(), qd = T.bikeCrash > 0 ? B.q : Q.mul(B.q, Q.axis([1, 0, 0], T.bikeLean || 0)), qi = Q.inv(B.q);
  if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uSeeThrough) gl.uniform1f(U.uSeeThrough, 0);
  draw(M.body, U, M4.trs(mp, qd));
  for (const w of T.wheels) { const h0 = w.hub || B.toW(V.sub([w.x, BIKE_BASE.wheelR, 0], B.com)), hl = Q.rot(qi, V.sub(h0, mp)), hub = V.add(mp, Q.rot(qd, hl)), q = Q.mul(Q.mul(qd, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang)); draw(M.wheel, U, M4.trs(hub, q)); } }

/* helmets and the cape on your rider (career unlocks, or Settings outside the career) */
function bikeHelmetMesh(kind) { const C = MESH.bikeHelm || (MESH.bikeHelm = {}); if (C[kind] !== undefined) return C[kind]; const b = MB(), hx = .12, hy = 1.62;
  if (kind === 'mx') { mbBox(b, [hx + .17, hy + .1, 0], [.1, .015, .13], [230, 110, 20], 11); mbBox(b, [hx + .2, hy - .08, 0], [.05, .05, .08], [230, 110, 20], 11); }
  else if (kind === 'visor') { mbBox(b, [hx + .14, hy, 0], [.03, .08, .13], [200, 210, 225], 11); }
  else if (kind === 'devil') { mbBox(b, [hx, hy, 0], [.155, .155, .145], [170, 16, 14], 11); for (const s of [-1, 1]) mbPrism(b, [hx, hy + .12, s * .1], [hx - .05, hy + .32, s * .2], .05, .006, [236, 226, 200], 11, 5); }
  else if (kind === 'skull') { mbBox(b, [hx + .14, hy - .01, 0], [.025, .13, .12], [236, 232, 218], 11); for (const z of [-.05, .05]) mbBox(b, [hx + .165, hy + .02, z], [.01, .03, .03], [5, 5, 5], 11); mbBox(b, [hx + .165, hy - .08, 0], [.01, .015, .07], [5, 5, 5], 11); }
  else if (kind === 'crown') { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; mbPrism(b, [hx + Math.cos(a) * .11, hy + .15, Math.sin(a) * .11], [hx + Math.cos(a) * .11, hy + .27, Math.sin(a) * .11], .03, .008, [235, 190, 50], 11, 4); } mbBox(b, [hx, hy + .16, 0], [.12, .02, .12], [235, 190, 50], 11); }
  else return (C[kind] = null); return (C[kind] = mbFinish(b)); }
{ const o = bikeDraw; bikeDraw = function (gl, U, draw) { o(gl, U, draw); const T = TRUCK, B = T.body, mp = truckModelPos(), qd = T.bikeCrash > 0 ? B.q : Q.mul(B.q, Q.axis([1, 0, 0], T.bikeLean || 0));
  const hk = typeof riderHelmet === 'function' ? riderHelmet() : 'none', hm = hk !== 'none' ? bikeHelmetMesh(hk) : null; if (hm) draw(hm, U, M4.trs(mp, qd));
  const cc = typeof riderCape === 'function' ? riderCape() : null; if (cc && typeof capeStep === 'function') { const aL = V.add(mp, Q.rot(qd, [-.2, 1.45, -.17])), aR = V.add(mp, Q.rot(qd, [-.2, 1.45, .17])); T.cape = T.cape && T.cape.col === cc ? T.cape : { col: cc };
    const cdt = clamp(RTIME - (T.cape.lt ?? RTIME - 1 / 60), 1 / 240, 1 / 30); T.cape.lt = RTIME; capeStep(T.cape, aL, aR, B.v, cdt); capeDraw(draw, U, T.cape, cc); } }; }
