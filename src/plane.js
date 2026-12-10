/* ===== the plane: a high-wing four-seater, about the size of the classic trainer =====
   Wingspan 11 m, 8.3 m long, 1000 kg, 180 hp. Each wing half, the tailplane and the fin make their own lift and drag from
   the air moving over them, so it stalls, rolls, weathervanes and glides by itself; the controls only change their angles.
   Tricycle gear on sprung legs, nose wheel steered with the rudder, wheel brakes. */
/* mesh helpers (shared with Requiem) */
function earcut2(pts) { const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) idx.reverse();
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0; while (idx.length > 3 && guard++ < 5000) { let cut = false;
    for (let i = 0; i < idx.length; i++) { const i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length], a = pts[i0], b = pts[i1], c = pts[i2];
      if (cross(a, b, c) <= 1e-9) continue; let ok = true; for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; if (inside(pts[j], a, b, c)) { ok = false; break; } }
      if (ok) { out.push(i0, i1, i2); idx.splice(i, 1); cut = true; break; } }
    if (!cut) break; }
  if (idx.length === 3) out.push(idx[0], idx[1], idx[2]); return out; }
function extrudeXY(b, pts, z0, z1, col, mat, colIn) { const tri = earcut2(pts), n = pts.length;
  for (const [z, c] of [[z0, colIn || col], [z1, col]]) { const base = b.p.length / 3; for (const p of pts) mbVert(b, [p[0], p[1], z], c, mat); for (const i of tri) b.i.push(base + i); }
  for (let k = 0; k < n; k++) { const a = pts[k], c = pts[(k + 1) % n], base = b.p.length / 3;
    mbVert(b, [a[0], a[1], z0], col, mat); mbVert(b, [c[0], c[1], z0], col, mat); mbVert(b, [c[0], c[1], z1], col, mat); mbVert(b, [a[0], a[1], z1], col, mat); b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
function boxMM(b, lo, hi, col, mat, faces) { mbBox(b, [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2], col, mat, faces); }
function quad4(b, a, c, d, e, col, mat) { const i = [a, c, d, e].map(p => mbVert(b, p, col, mat)); b.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
const DRIVE = { plane: false };
const PLANE = { body: null, com: [.25, 1.3, 0], thr: 0, flaps: 0, flapT: 0, ail: 0, ele: 0, rud: 0, brake: 0, trim: 0, prop: 0, rpm: 0, speed: 0, alt: 0, vs: 0, aoa: 0, stall: false, crashT: 0, wheels: [], in: { pitch: 0, roll: 0, yaw: 0, brake: 0, thrUp: 0, thrDn: 0 } };
const RHO = 1.225;
/* aerodynamic surfaces, in the plane's model space: c = chord (forward), n = lift side, at = centre of pressure */
const PSURF = [
  { name: 'wingL', at: [.1, 2.27, -2.9], S: 8.1, AR: 7.5, inc: .03, c: [1, 0, 0], n: V.norm([0, 1, .09]), cd0: .012 },
  { name: 'wingR', at: [.1, 2.27, 2.9], S: 8.1, AR: 7.5, inc: .03, c: [1, 0, 0], n: V.norm([0, 1, -.09]), cd0: .012 },
  { name: 'htail', at: [-5.0, 1.55, 0], S: 3.4, AR: 3.5, inc: -.15, c: [1, 0, 0], n: [0, 1, 0], cd0: .01, wash: true },
  { name: 'vtail', at: [-5.0, 2.15, 0], S: 1.6, AR: 1.6, inc: 0, c: [1, 0, 0], n: [0, 0, 1], cd0: .01, wash: true }];
function liftCoef(a, AR, flap) { const sl = 2 * Math.PI * AR / (AR + 2), as = .27 - flap * .03, cl0 = flap * .55;
  const lin = cl0 + sl * clamp(a, -as, as), fp = 1.1 * Math.sin(2 * a), b = smooth(clamp((Math.abs(a) - as) / .12, 0, 1)); return lerp(lin, fp, b); }
function stepPlane(dt) { const P = PLANE, B = P.body, I = P.in, active = DRIVE.plane;
  const fwd = B.dirW([1, 0, 0]), up = B.dirW([0, 1, 0]), right = B.dirW([0, 0, 1]), W = p => B.toW(V.sub(p, P.com));
  /* the pilot's hands: the surfaces move at a finite rate */
  const mv = (cur, tgt, r) => cur + clamp(tgt - cur, -r * dt, r * dt);
  P.ail = mv(P.ail, active ? I.roll : 0, 4); P.ele = mv(P.ele, active ? I.pitch : 0, 4); P.rud = mv(P.rud, active ? I.yaw : 0, 4);
  if (active) P.thr = clamp(P.thr + (I.thrUp - I.thrDn) * .6 * dt, 0, 1); P.flaps = mv(P.flaps, P.flapT, .35);
  P.brake = active ? I.brake : 1;
  /* the engine and the propeller: full static pull about 2.4 kN, fading as the speed builds (power limited) */
  const v = V.dot(B.v, fwd); P.speed = v; P.rpm += ((700 + 1900 * P.thr) * (P.crashT > 0 ? 0 : 1) - P.rpm) * Math.min(1, dt * 2); P.prop += P.rpm / 60 * 6.283 * dt;
  const thrust = P.crashT > 0 ? 0 : P.thr * Math.min(3100, .8 * 134000 / Math.max(Math.abs(v), 12)); B.imp(V.mul(fwd, thrust * dt), W([2.6, 1.3, 0]));
  /* each surface */
  let aoaW = 0; const Js = [];   /* all surfaces see the same moment; their pushes are applied together afterwards */
  for (const s of PSURF) { const p = W(s.at), c = B.dirW(s.c), n = B.dirW(s.n), sp = V.cross(c, n);
    let u = B.velAt(p); if (s.wash) u = V.add(u, V.mul(c, P.thr * 22 * clamp(1 - Math.max(0, v) / 45, 0, 1)));   // the propeller's blast over the tail
    const up2 = V.sub(u, V.mul(sp, V.dot(u, sp))), sp2 = V.dot(up2, up2); if (sp2 < .25) continue; const ul = Math.sqrt(sp2);
    let a = Math.atan2(-V.dot(up2, n), V.dot(up2, c)) + s.inc, flap = 0;
    if (s.name === 'wingL') { a += P.ail * .09; flap = P.flaps; } else if (s.name === 'wingR') { a += -P.ail * .09; flap = P.flaps; } else if (s.name === 'htail') a += -(P.ele + P.trim) * .3; else a += P.rud * .3;
    if (s.name.startsWith('wing')) aoaW += a / 2;
    const CL = liftCoef(a, s.AR, flap), CD = s.cd0 + flap * .05 + CL * CL / (Math.PI * .8 * s.AR) + 1.1 * Math.sin(a) ** 2 * smooth(clamp((Math.abs(a) - .25) / .2, 0, 1));
    const q = .5 * RHO * sp2 * s.S, Ld = V.norm(V.cross(sp, up2)), Dd = V.mul(up2, -1 / ul);
    Js.push([V.mul(V.add(V.mul(Ld, CL * q), V.mul(Dd, CD * q)), dt), p]); }
  for (const [J, p] of Js) B.imp(J, p);
  P.aoa = aoaW; P.stall = Math.abs(aoaW) > .24 && Math.abs(v) > 8;
  /* the body's own drag */
  { const vv = B.v, sp = V.len(vv); if (sp > .5) { const fA = Math.abs(V.dot(vv, fwd)) / sp * .45 + Math.abs(V.dot(vv, right)) / sp * 3.5 + Math.abs(V.dot(vv, up)) / sp * 6; B.imp(V.mul(vv, -.5 * RHO * sp * fA * .5 * dt), W([-.5, 1.4, 0])); } }
  /* the wheels: sprung legs, free rolling, brakes, nose wheel steered by the rudder */
  for (const w of P.wheels) { const mount = W([w.x, w.y + .25, w.z]), reach = .25 + w.r + w.d0, tc = tyreContact(mount, up, fwd, right, reach, w.r, .08);
    if (!tc) { w.contact = false; w.hub = V.sub(mount, V.mul(up, reach - w.r)); w.comp = 0; w.w *= .995; w.ang += w.w * dt; continue; }
    const comp = Math.max(0, reach - tc.hit), cv = (comp - (w.comp || 0)) / dt; w.comp = comp; w.contact = true; w.hub = V.sub(mount, V.mul(up, tc.hit - w.r));
    const F = Math.min(2e5, Math.max(0, w.k * comp + w.c * cv)); B.imp(V.mul(up, F * dt), w.hub);
    const cp = tc.cp, n = groundN(cp[0], cp[2], cp[1] + .05), gt = groundType(cp[0], cp[2], cp[1] + .05), mu = .9 * GRIP[gt] * (S.snow ? .55 : 1);
    const st = w.nose ? P.rud * .45 * clamp(1 - Math.abs(v) / 30, .25, 1) : 0; w.steer = st;
    let fw = V.add(V.mul(fwd, Math.cos(st)), V.mul(right, Math.sin(st))); fw = V.norm(V.sub(fw, V.mul(n, V.dot(fw, n)))); const sd = V.cross(n, fw).map(x => -x);
    const vc = B.velAt(cp), vx = V.dot(vc, fw), vy = V.dot(vc, sd), kx = 1 / B.kAt(cp, fw), ky = 1 / B.kAt(cp, sd);
    const roll = gt === 0 || gt === 4 ? .045 : gt === 2 || gt === 3 ? .15 : .015;   // rolling drag: grass, mud, pavement
    let Jx = -Math.sign(vx) * Math.min(Math.abs(vx) * kx, F * dt * (roll + (w.nose ? 0 : P.brake * .7)));
    let Jy = -vy * ky * .8; const Jm = mu * F * dt, Jl = Math.hypot(Jx, Jy); if (Jl > Jm) { Jx *= Jm / Jl; Jy *= Jm / Jl; }
    B.imp(V.add(V.mul(fw, Jx), V.mul(sd, Jy)), cp); w.w = vx / w.r; w.ang += w.w * dt; w.vx = vx; }
  /* a hard hit on anything but the wheels is a crash: the engine stops */
  for (const c of CONTACTS) if ((c.B === B || c.A === B) && c.jn > 400 * dt * 60 && P.crashT <= 0 && Math.abs(v) > 6) { P.crashT = 1; P.thr = 0; P.crashAt = V.add(B.toL(c.p), P.com).map(v => +v.toFixed(2)); if (active) say('Crashed! The engine has stopped. ' + keyName('reset') + ' (Share) puts the plane back on the runway.', 5); }
  const g = groundH(B.x[0], B.x[2]); P.alt = B.x[1] - P.com[1] - g; P.vs = B.v[1]; }
function initPlane() { const P = PLANE, B = new Body(1000, [8.3, 2.7, 11]); B.com = P.com; B.mu = .5; B.e = .05; B.ld = 0; B.ad = .02; B.invIb = [1 / 1300, 1 / 2700, 1 / 1800]; P.body = B; const L = p => V.sub(p, P.com);
  B.obbs = [{ c: L([-1.4, 1.45, 0]), h: [4.1, .6, .55] }, { c: L([.1, 2.27, 0]), h: [.8, .08, 5.5] }, { c: L([-5.0, 1.55, 0]), h: [.45, .05, 1.7] }];
  B.pts = []; for (const p of [[2.7, 1.3, 0], [-5.8, 1.55, 0], [-5.0, .98, 0], [-5.45, 3.0, 0], [1.2, .85, .5], [1.2, .85, -.5], [-1.6, .85, .5], [-1.6, .85, -.5], [.9, 2.3, 5.5], [-.7, 2.3, 5.5], [.9, 2.3, -5.5], [-.7, 2.3, -5.5], [-5.0, 1.55, 1.7], [-5.0, 1.55, -1.7], [1.0, 2.35, 0], [2.5, 1.0, 0]]) B.pts.push(L(p));
  P.wheels = [{ x: 1.9, y: .23, z: 0, r: .23, nose: true, k: 3.6e4, c: 3e3, d0: .065 }, { x: -.25, y: .3, z: -1.25, r: .3, k: 6e4, c: 4.5e3, d0: .065 }, { x: -.25, y: .3, z: 1.25, r: .3, k: 6e4, c: 4.5e3, d0: .065 }].map(w => ({ ...w, w: 0, ang: 0, comp: 0, steer: 0 }));
  parkPlane(); MESH.plane = buildPlaneMeshes(); }
/* on the apron beside the south end of the east airstrip, nose to the north */
function parkPlane() { const P = PLANE, B = P.body, A = AIRSTRIPS[0], s = 30, o = -(A.w / 2 + 16), x = A.a[0] + A.dir[0] * s - A.dir[1] * o, z = A.a[1] + A.dir[1] * s + A.dir[0] * o, yaw = Math.atan2(-A.dir[1], A.dir[0]);
  B.q = Q.axis([0, 1, 0], yaw); B.v = [0, 0, 0]; B.w = [0, 0, 0]; B.x = V.add([x, groundH(x, z) + .02, z], Q.rot(B.q, P.com)); P.thr = 0; P.flaps = P.flapT = 0; P.crashT = 0; }
function lineUpPlane() { const P = PLANE, B = P.body, A = AIRSTRIPS.reduce((best, a) => { const d = Math.min(Math.hypot(B.x[0] - a.a[0], B.x[2] - a.a[1]), Math.hypot(B.x[0] - a.b[0], B.x[2] - a.b[1])); return !best || d < best.d ? { a, d } : best; }, null).a;
  const fromA = Math.hypot(B.x[0] - A.a[0], B.x[2] - A.a[1]) < Math.hypot(B.x[0] - A.b[0], B.x[2] - A.b[1]), st = fromA ? A.a : A.b, dir = fromA ? A.dir : A.dir.map(v => -v), x = st[0] + dir[0] * 25, z = st[1] + dir[1] * 25;
  B.q = Q.axis([0, 1, 0], Math.atan2(-dir[1], dir[0])); B.v = [0, 0, 0]; B.w = [0, 0, 0]; B.x = V.add([x, groundH(x, z) + .05, z], Q.rot(B.q, P.com)); P.thr = 0; P.crashT = 0; say('Lined up on ' + A.name + '.', 2); }

/* ---------- getting in and out, controls, camera, HUD ---------- */
const nearPlane = () => PLANE.body && V.len(V.sub(PLANE.body.x, TRUCK.body.x)) < 12 && Math.abs(TRUCK.speed) < 1.5;
function enterPlane(force) { if (!PLANE.body) return; if (!force && !nearPlane()) { say('Drive up to the plane first.', 2); return; } DRIVE.plane = true; CAM.oyaw = 0;
  say('In the plane. Throttle: R2 / L2 or ↑ ↓ · stick or W A S D: fly · L1 R1 or Z C: rudder · D-pad ← → or F V: flaps · ✕ or Space: brakes · ' + keyName('hitch') + ': get out · Circle: switch vehicle', 7); }
function leavePlane() { if (Math.abs(PLANE.speed) > 3 || PLANE.alt > 1.5) { say('Land and stop first.', 1.5); return; } DRIVE.plane = false; CAM.oyaw = 0; say('Back in the truck.', 1.5); }
function planePress(ids) { const out = [];
  for (const id of ids) { if (id === 'hitch' && hitchKeyDown()) leavePlane(); else if (id === 'reset') lineUpPlane();
    else if (id === 'lockR') { PLANE.flapT = Math.min(1, PLANE.flapT + .5); say('Flaps ' + Math.round(PLANE.flapT * 30) + '°', 1); } else if (id === 'lockF') { PLANE.flapT = Math.max(0, PLANE.flapT - .5); say('Flaps ' + Math.round(PLANE.flapT * 30) + '°', 1); }
    else if (['camera', 'map', 'panel', 'pause', 'telemetry'].includes(id)) out.push(id); }
  return out; }
function planeControls(dt, pad) { if (!DRIVE.plane) return; const P = PLANE, T = TRUCK, I = P.in; T.throttle = 0; T.brake = 1; T.hand = 1; T.steerIn = 0;
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [], gp = pads.find(p => p), dz = v => Math.abs(v) < .1 ? 0 : (v - Math.sign(v) * .1) / .9, key = c => KEYS.has(c) ? 1 : 0, bt = i => gp && gp.buttons[i] ? gp.buttons[i].value : 0;
  const lx = gp ? dz(gp.axes[0] || 0) : 0, ly = gp ? dz(gp.axes[1] || 0) : 0;
  /* keys ease in, so a tap is a small nudge */
  const ease = (cur, tgt) => cur + clamp(tgt - cur, -3 * dt, 3 * dt);
  KB.pr = ease(KB.pr || 0, key('KeyD') - key('KeyA')); KB.pp = ease(KB.pp || 0, key('KeyS') - key('KeyW')); KB.py = ease(KB.py || 0, key('KeyC') - key('KeyZ'));
  I.roll = clamp(lx + KB.pr, -1, 1); I.pitch = clamp(ly + KB.pp, -1, 1); I.yaw = clamp(bt(5) - bt(4) + KB.py, -1, 1);
  I.thrUp = Math.max(bt(7), key('ArrowUp'), key('ShiftLeft')); I.thrDn = Math.max(bt(6), key('ArrowDown'), key('ControlLeft')); I.brake = Math.max(bt(0), key('Space'));
  if (key('KeyF') && !KB.fl) { P.flapT = Math.min(1, P.flapT + .5); say('Flaps ' + Math.round(P.flapT * 30) + '°', 1); } if (key('KeyV') && !KB.fv) { P.flapT = Math.max(0, P.flapT - .5); say('Flaps ' + Math.round(P.flapT * 30) + '°', 1); } KB.fl = key('KeyF'); KB.fv = key('KeyV');
  if (P.crashT > 0) P.crashT -= dt * .05; }
function camFocus() { if (DRIVE.hoe && HOE.body) return hoeCamFocus();
  if (typeof RALLY !== 'undefined' && RALLY.race && RALLY.race.spectate && AIS.length) { const A = AIS.reduce((a, b) => b.prog > a.prog ? b : a), B = A.body; return { B, mp: V.sub(B.x, Q.rot(B.q, B.com)), f: B.dirW([1, 0, 0]), side: B.dirW([0, 0, 1]), speed: A.speed, thr: A.throttle, at: null, eye: B.toW(V.sub([.4, 1.6, -.4], B.com)), k: 1 }; } if (DRIVE.plane && PLANE.body) { const P = PLANE, B = P.body, W = p => B.toW(V.sub(p, P.com)), v = B.v, sp = Math.hypot(v[0], v[2]), f0 = B.dirW([1, 0, 0]);
    /* in flight the camera trails the path, on the ground the nose */
    const f = sp > 12 ? V.norm([v[0], 0, v[2]]) : V.norm([f0[0], 0, f0[2]]);
    return { plane: true, B, mp: W([0, 0, 0]), f, side: B.dirW([0, 0, 1]), speed: Math.max(sp, 2), thr: 1, at: W([-.5, 1.8, 0]), eye: W([.25, 1.78, -.27]), k: 2.1 }; }
  const B = TRUCK.body; return { B, mp: truckModelPos(), f: B.dirW([1, 0, 0]), side: B.dirW([0, 0, 1]), speed: TRUCK.speed, thr: TRUCK.throttle, at: null, eye: B.toW(V.sub([.4, 1.6 + (sv('cabEye') - 1) * .4, -.4], B.com)), k: 1 }; }
function planeHud() { if (!DRIVE.plane) return; const P = PLANE, kt = Math.round(Math.max(0, P.speed) * 1.944), ft = Math.round(Math.max(0, P.alt) * 3.28), vs = Math.round(P.vs * 196.9);
  const hh = Math.floor(CLOCK.t), mm = Math.floor((CLOCK.t - hh) * 60), hdg = Math.round(((Math.atan2(PLANE.body.dirW([1, 0, 0])[0], -PLANE.body.dirW([1, 0, 0])[2]) * 180 / Math.PI) + 360) % 360);
  document.getElementById('hud').innerHTML = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · Plane · <b>${kt} kt</b> · ${ft} ft · ${vs >= 0 ? '+' : ''}${vs} ft/min · heading ${String(hdg).padStart(3, '0')}° · throttle ${Math.round(P.thr * 100)}% · flaps ${Math.round(P.flaps * 30)}°${P.stall ? ' · <b style="color:#ff8060">STALL</b>' : ''}${P.crashT > 0 ? ' · <b style="color:#ff8060">CRASHED</b>' : ''}${Math.max(Math.abs(P.body.x[0]), Math.abs(P.body.x[2])) > 470 ? ' · <b style="color:#ffd060">EDGE OF THE MAP: turn back</b>' : ''}<br>` +
    `<span style="opacity:.6">${Math.round(P.rpm)} rpm · lift off about 55 kt · stick or W A S D: fly · R2 L2 or ↑ ↓: throttle · L1 R1 or Z C: rudder · ←→ or F V: flaps · ✕ or Space: brakes · ${keyName('hitch')}: get out · Circle: switch vehicle</span>`; }

/* ---------- drawing ---------- */
function buildPlaneMeshes() { const Wh = [236, 236, 230], Rd = [186, 40, 36], Bl = [40, 64, 120], K = [40, 40, 42], GL = [120, 140, 150], M = {};
  { const b = MB();
    /* the fuselage: cross sections lofted nose to tail; a red stripe along each side */
    const secs = [[2.6, 1.18, 1.42, .18], [2.35, 1.0, 1.62, .45], [1.45, .92, 1.72, .55], [.7, .85, 2.25, .58], [-.9, .85, 2.25, .58], [-1.6, .9, 2.0, .52], [-3.2, 1.15, 1.85, .34], [-5.0, 1.35, 1.75, .16], [-5.75, 1.42, 1.66, .07]];
    const ring = ([x, y0, y1, h]) => { const s0 = y0 + (y1 - y0) * .38, s1 = y0 + (y1 - y0) * .5; return [[x, y0, -h * .8], [x, s0, -h], [x, s1, -h], [x, y1, -h * .85], [x, y1, h * .85], [x, s1, h], [x, s0, h], [x, y0, h * .8]]; };
    const segCol = k => k === 1 || k === 5 ? Rd : Wh;
    for (let i = 0; i < secs.length - 1; i++) { const A = ring(secs[i]), C = ring(secs[i + 1]); for (let k = 0; k < 8; k++) { const k2 = (k + 1) % 8; quad4(b, A[k], A[k2], C[k2], C[k], segCol(k), 1); quad4(b, A[k], C[k], C[k2], A[k2], segCol(k), 1); } }
    { const A = ring(secs[0]); for (let k = 1; k < 7; k++) { quad4(b, A[0], A[k], A[k + 1], A[k + 1], Wh, 1); quad4(b, A[0], A[k + 1], A[k], A[k], Wh, 1); } }
    /* windscreen and side windows */
    quad4(b, [1.42, 1.72, -.5], [.75, 2.22, -.5], [.75, 2.22, .5], [1.42, 1.72, .5], GL, 3); quad4(b, [1.42, 1.72, .5], [.75, 2.22, .5], [.75, 2.22, -.5], [1.42, 1.72, -.5], GL, 3);
    for (const s of [-1, 1]) { boxMM(b, [-1.5, 1.55, s * .6 - .012], [.65, 2.1, s * .6 + .012], GL, 3); }
    /* the wing (high, a touch of dihedral) with red tips; struts */
    for (const s of [-1, 1]) { const zz = (a, c) => s > 0 ? [a, c] : [-c, -a];
      { const [z0, z1] = zz(.3, 5.2); boxMM(b, [-.7, 2.22, z0], [.9, 2.32, z1], Wh, 1); } { const [z0, z1] = zz(5.2, 5.5); boxMM(b, [-.6, 2.23, z0], [.85, 2.33, z1], Rd, 1); }
      mbPrism(b, [.25, 1.0, s * .55], [.25, 2.22, s * 2.7], .04, .04, Wh, 1, 5); }
    boxMM(b, [-.75, 2.2, -.62], [.95, 2.3, .62], Wh, 1);
    /* the tail: tailplane and fin */
    boxMM(b, [-5.55, 1.5, -1.75], [-4.65, 1.58, 1.75], Wh, 1); for (const s of [-1, 1]) boxMM(b, [-5.55, 1.5, s * 1.6 - .15], [-4.85, 1.59, s * 1.6 + .15], Rd, 1);
    extrudeXY(b, [[-5.75, 1.6], [-4.3, 1.6], [-5.2, 3.0], [-5.6, 3.0]], -.05, .05, Wh, 1); extrudeXY(b, [[-5.62, 2.6], [-5.07, 2.6], [-5.2, 3.0], [-5.6, 3.0]], -.06, .06, Bl, 1);
    /* landing gear: spring legs to the mains, the nose leg; wheel spats */
    for (const s of [-1, 1]) { mbPrism(b, [-.25, .9, s * .45], [-.25, .3, s * 1.25], .04, .03, K, 10, 5); boxMM(b, [-.6, .18, s * 1.25 - .1], [.15, .5, s * 1.25 + .1], Wh, 1); }
    mbPrism(b, [1.95, .95, 0], [1.9, .24, 0], .05, .04, [180, 180, 180], 2, 6);
    /* lights */
    boxMM(b, [.3, 2.24, 5.45], [.5, 2.32, 5.52], [60, 200, 80], 4); boxMM(b, [.3, 2.24, -5.52], [.5, 2.32, -5.45], [220, 50, 40], 4);
    M.body = mbFinish(b); }
  { const b = MB(); mbPrism(b, [-.05, 0, 0], [.3, 0, 0], .2, .05, [200, 200, 200], 2, 10); boxMM(b, [-.02, -.95, -.06], [.04, .95, .06], K, 10); M.prop = mbFinish(b); }
  { const b = MB(); mbPrism(b, [0, 0, 0], [.02, 0, 0], .97, .97, [150, 150, 150], 3, 16); M.disc = mbFinish(b); }
  return M; }
function drawPlane(gl, U, draw) { const P = PLANE, B = P.body; if (!B || !MESH.plane) return; const W = p => B.toW(V.sub(p, P.com)), cab = S.camMode === 'cab' && DRIVE.plane;
  gl.uniform1f(U.uSeeThrough, cab ? 1 : 0); draw(MESH.plane.body, U, M4.trs(W([0, 0, 0]), B.q)); gl.uniform1f(U.uSeeThrough, 0);
  const qp = Q.mul(B.q, Q.axis([1, 0, 0], P.prop)); draw(P.rpm > 1600 ? MESH.plane.disc : MESH.plane.prop, U, M4.trs(W([2.62, 1.3, 0]), P.rpm > 1600 ? B.q : qp));
  gl.uniform1f(U.uIsWheel, 1); for (const w of P.wheels) { if (!w.hub) continue; const sc = w.r / TRUCK_BASE.wheelR, q = Q.mul(Q.mul(B.q, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang)); draw(MESH.truck.wheel, U, M4.trs(w.hub, q, [sc, sc, .5])); } gl.uniform1f(U.uIsWheel, 0); }
function drawPlaneShadow(draw) { const P = PLANE, B = P.body; if (!B || !MESH.plane) return; draw(MESH.plane.body, M4.trs(B.toW(V.mul(P.com, -1)), B.q)); }
/* the engine sound follows the plane when you fly */
function planeAudio() { const P = PLANE; return { rpm: P.rpm, throttle: P.thr, brake: 0, low: false, speed: P.speed, gear: 1, wheels: P.wheels.map(w => ({ contact: w.contact, slip: 0, vy: 0, slide: 0, gt: 6, w: w.w, load: 0, mud: 0, comp: w.comp })), body: P.body }; }
