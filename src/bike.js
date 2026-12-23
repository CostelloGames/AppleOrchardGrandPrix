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
  /* in the air: throttle lifts the nose (the spinning back wheel), the brake drops it, the stick tips it either way; a little damping */
  if (!grounded) { const pr = V.dot(B.w, right), stick = bikeStickY(); const k2 = S.bikeAirPitch ?? 1; B.w = V.add(B.w, V.mul(right, ((T.throttle || 0) * 2.6 - (T.brake || 0) * 3.2 - stick * 3.4) * k2 * dt - pr * .8 * dt)); }
  T.bikeAir = grounded ? Math.max(0, (T.bikeAir || 0) - dt * 3) : Math.min(1, (T.bikeAir || 0) + dt * 4); }
function bikeStickY() { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); let y = gp ? gp.axes[1] || 0 : 0; if (Math.abs(y) < .2) y = 0; if (BIKE_KEYS.KeyW) y -= 1; if (BIKE_KEYS.KeyS) y += 1; return clamp(-y, -1, 1); }   /* + = forward (nose down) */
const BIKE_KEYS = {}; addEventListener('keydown', e => { BIKE_KEYS[e.code] = true; }); addEventListener('keyup', e => { BIKE_KEYS[e.code] = false; });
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
  /* the rider is drawn separately, posed every frame (bikeRiderDraw); with the switch off he's the old fixed figure */
  const rb = MB(); { const b = rb;
  /* the rider: boots on the pegs, knees bent, leaning over the bars, helmet with a visor */
    const SUIT = [40, 44, 60], ACC = P, HEL = [235, 235, 235];
  for (const z of [-.2, .2]) { mbPrism(b, [-.15, .5, z], [.08, .78, z * .9], .07, .07, SUIT, 11, 8); mbPrism(b, [.08, .78, z * .9], [-.2, 1.0, z * .7], .08, .08, SUIT, 11, 8); mbBox(b, [-.13, .46, z], [.12, .06, .06], DK, 11); }
  mbBox(b, [-.12, 1.28, 0], [.16, .28, .2], ACC, 11, null, p => Q.rot(Q.axis([0, 0, 1], -.55), p)); mbBox(b, [-.08, 1.3, 0], [.17, .2, .21], SUIT, 11, null, p => Q.rot(Q.axis([0, 0, 1], -.55), p));
  for (const z of [-.26, .26]) mbPrism(b, [.02, 1.44, z * .8], [.48, 1.17, z * 1.3], .055, .05, SUIT, 11, 8);
  mbBox(b, [.12, 1.62, 0], [.15, .15, .14], HEL, 11); mbBox(b, [.25, 1.6, 0], [.03, .06, .11], [20, 24, 30], 11); mbBox(b, [.21, 1.52, 0], [.07, .03, .08], ACC, 11);
  } const riderFixed = mbFinish(rb);
  const body = mbFinish(b);
  /* a wheel: knobbly tyre, rim, hub, spokes (axle along z) */
  const w = MB(), R = BIKE_BASE.wheelR; mbPrism(w, [0, 0, -.07], [0, 0, .07], R, R, [26, 26, 28], 11, 16); mbPrism(w, [0, 0, -.075], [0, 0, .075], R * .72, R * .72, MT, 11, 16); mbPrism(w, [0, 0, -.09], [0, 0, .09], .06, .06, [90, 90, 96], 11, 8);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mbBox(w, [Math.cos(a) * R * .38, Math.sin(a) * R * .38, 0], [R * .36, .008, .008], MT, 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; mbBox(w, [Math.cos(a) * R, Math.sin(a) * R, 0], [.03, .025, .075], [18, 18, 20], 11, null, p => Q.rot(Q.axis([0, 0, 1], a), p)); }
  return (MESH.bike = { body, wheel: mbFinish(w), riderFixed }); }
function bikeDraw(gl, U, draw) { const T = TRUCK, B = T.body, M = bikeMeshes(), mp = truckModelPos(), qd = T.bikeCrash > 0 ? B.q : Q.mul(B.q, Q.axis([1, 0, 0], T.bikeLean || 0)), qi = Q.inv(B.q);
  if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uSeeThrough) gl.uniform1f(U.uSeeThrough, 0);
  draw(M.body, U, M4.trs(mp, qd)); if (S.bikeRiderPose === false) draw(M.riderFixed, U, M4.trs(mp, qd)); else bikeRiderDraw(draw, U, T, mp, qd);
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
function bikeRiderDraw(draw, U, T, mp, qd) { const W = p => V.add(mp, Q.rot(qd, p)), WD = v => Q.rot(qd, v), P = (S.bikeCol && S.bikeCol.length === 3) ? S.bikeCol : [220, 40, 30], SUIT = [40, 44, 60], BOOT = [30, 30, 34], HEL = [235, 235, 235];
  if (T.bikeCrash > 0) { T._headL = null; return; }   /* thrown off: he's not on the bike */
  const air = T.bikeAir || 0, stick = bikeStickY(), lean = T.bikeLean || 0, side = Math.sign(lean) || 1, legOut = clamp((Math.abs(lean) - .17) / .35, 0, 1) * (1 - air);
  T._rp = T._rp || { lean: 0, fwd: 0 }; T._rp.fwd += (stick - T._rp.fwd) * .15;
  /* hips: on the seat, up and back off it in the air (knees soak up the landing); body shifts to the inside of a turn */
  const hip = [-.22 - .08 * air - .06 * T._rp.fwd * -1, .98 + .26 * air, side * .08 * legOut];
  const tAng = .55 + .35 * T._rp.fwd + .15 * air, spine = [Math.sin(tAng) * .5, Math.cos(tAng) * .5, side * .04 * legOut], chest = V.add(hip, spine), neck = V.add(hip, V.mul(spine, 1.18));
  bikeSeg(draw, U, W(hip), W(chest), .3, P, 'torso'); bikeSeg(draw, U, W(V.add(hip, V.mul(spine, .2))), W(V.add(hip, V.mul(spine, .75))), .33, SUIT, 'waist');
  const head = V.add(neck, [.06, .13, 0]); T._headL = head; T._chestL = chest; bikeSeg(draw, U, W(V.add(head, [0, -.13, 0])), W(V.add(head, [0, .15, 0])), .29, HEL, 'helm'); bikeSeg(draw, U, W(V.add(head, [.13, -.02, 0])), W(V.add(head, [.13, .06, 0])), .2, [20, 24, 30], 'visor');
  for (const s of [-1, 1]) { const sh = V.add(chest, [0, -.02, s * .2]), hand = [.5, 1.16, s * .36], el = ik2(sh, hand, .3, .3, [-.4, -.3, s * .8]);
    bikeSeg(draw, U, W(sh), W(el), .1, SUIT, 'arm'); bikeSeg(draw, U, W(el), W(hand), .09, SUIT, 'arm'); bikeSeg(draw, U, W(V.add(hand, [-.02, 0, 0])), W(V.add(hand, [.03, 0, 0])), .1, BOOT, 'glove');
    const out = s === side ? legOut : 0, hp = V.add(hip, [0, -.05, s * .12]), foot = out > 0 ? V.add(V.mul([-.12, .48, s * .2], 1 - out), V.mul([.42, .3, s * .62], out)) : [-.12 + .04 * air, .48, s * .2];
    const kn = ik2(hp, foot, .44, .46, [1, .2, s * .5]); bikeSeg(draw, U, W(hp), W(kn), .14, SUIT, 'thigh'); bikeSeg(draw, U, W(kn), W(foot), .12, SUIT, 'shin'); bikeSeg(draw, U, W(V.add(foot, [-.05, -.03, 0])), W(V.add(foot, [.12, -.03, 0])), .12, BOOT, 'boot'); } }
