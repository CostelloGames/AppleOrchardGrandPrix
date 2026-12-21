/* ===== the replay studio: cameras, a live broadcast desk and a cut-by-cut editor, built on a recorded race =====
   A camera is a setup, never an animation: where it stands or what it is fixed to, what it follows, how steady it is, its lens. Everything it does
   at any moment is worked out from that setup and the recording, so a camera made halfway through works from the first second, and moving it
   moves it for the whole race. Anything that needs time to settle (lag, gimbal smoothing, focus pulls, ground clearance recovery, shake) is
   worked out again from the recording over the few seconds before the moment shown, so it comes out the same playing, reversed, or scrubbed. */
const KEYS36 = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP',
  'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'], KEYLAB = '1234567890QWERTYUIOPASDFGHJKLZXCVBNM';
const STUDIO = { cams: [], cuts: [], presets: [], nextId: 1, bank: 0, active: 0, sub: -1, mode: 'live', recBc: false, recBuf: null, selCut: -1, selCar: 0, edit: -1, keys: new Set(), view: null, prevView: null,
  showUI: true, slowOn: false, slowSpd: .25, slowEase: .35, rate: 1, trEase: .35, prevTarget: 1, fine: false, moveSpd: 8, rotSpd: 60, dofQ: 24, standings: true, waitKey: null, auto: new Map(), ui: null, recId: null, dirty: 0, pad: {} };
const CAM_TYPES = [['tripod', 'Tripod'], ['tracking', 'Tracking'], ['rigid', 'Rigid mount'], ['gimbal', 'Gimbal mount'], ['chase', 'Floating chase'], ['orbit', 'Orbit'], ['eject', 'Ejection cam'], ['cluster', 'Cluster cam'], ['drone', 'Drone']];
const TRACK_MODES = [['manual', 'Manual aim'], ['lead', 'Follow lead car'], ['last', 'Follow last car'], ['car', 'Follow this car'], ['nearest', 'Follow nearest car']];
const STAB_MODES = [['rigid', 'Fully rigid'], ['horizon', 'Horizon lock'], ['partial', 'Partial'], ['gimbal', 'Smooth gimbal']];

/* ---------- small maths ---------- */
const lerpV = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const dirFrom = (y, p) => [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)];
const yawOfQ = q => { const f = Q.rot(q, [1, 0, 0]); return Math.atan2(f[2], f[0]); };
const yawQ = h => Q.axis([0, 1, 0], -h);
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function upFor(f, roll) { let r = V.cross(f, [0, 1, 0]); if (V.len(r) < 1e-4) r = [0, 0, 1]; r = V.norm(r); const u = V.cross(r, f); return roll ? V.add(V.mul(u, Math.cos(roll)), V.mul(r, -Math.sin(roll))) : u; }
function rotAbout(v, ax, a) { const c = Math.cos(a), s = Math.sin(a), d = V.dot(ax, v); return V.add(V.add(V.mul(v, c), V.mul(V.cross(ax, v), s)), V.mul(ax, d * (1 - c))); }
const noiseS = (t, s) => Math.sin(t * 13.1 + s) * .5 + Math.sin(t * 23.7 + s * 2.1) * .3 + Math.sin(t * 41.3 + s * 3.7) * .2;
const hash1 = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/* the ground (and the bridge deck) under a point */
function studioGround(x, z, y) { let g = groundH(x, z); if (typeof rallyDeckAt === 'function') { const d = rallyDeckAt(x, z, y); if (d !== null && d > g) g = d; } return g; }

/* ---------- the recorded trucks ---------- */
/* a truck's place, turn and speed at t (light: no wheels), remembered for the frame */
const POSE = { key: '', m: new Map() };
function carPose(k, t) { const rec = REPLAY.rec; k = clamp(k | 0, 0, rec.n - 1); const key = rec.id + k + ':' + t; const h = POSE.m.get(key); if (h) return h; if (POSE.m.size > 4000) POSE.m.clear();
  const r = recAt(rec, t), [i, j, u] = r, A = rec.frames[i], B = rec.frames[j], o0 = 1 + k * RF, L = n => A[o0 + n] + (B[o0 + n] - A[o0 + n]) * u, q = nlerpQ([A[o0 + 3], A[o0 + 4], A[o0 + 5], A[o0 + 6]], [B[o0 + 3], B[o0 + 4], B[o0 + 5], B[o0 + 6]], u), p = [L(0), L(1), L(2)];
  const o = V.sub(p, Q.rot(q, rec.head.com || truckCom())), out = { o, q, p, v: [L(7), L(8), L(9)], c: V.add(o, Q.rot(q, [0, 1.05, 0])) }; POSE.m.set(key, out); return out; }
function carAccel(k, t, h) { const a = carPose(k, t + h).v, b = carPose(k, t - h).v; return V.mul(V.sub(a, b), 1 / (2 * h)); }
function carName(k) { const c = REPLAY.rec && REPLAY.rec.cars[k]; return c ? (c.name + (c.who ? ' · ' + c.who : '')) : 'Truck ' + (k + 1); }
function nearestCar(pos, t) { const rec = REPLAY.rec; let best = 0, bd = 1e9; for (let k = 0; k < rec.n; k++) { if (rec.cars[k].me && rec.race && rec.race.spectate) continue; const d = V.len(V.sub(carPose(k, t).c, pos)); if (d < bd) { bd = d; best = k; } } return best; }
function trackCar(tr, pos, t) { const rec = REPLAY.rec; if (!tr || tr.mode === 'manual') return -1; if (tr.mode === 'car') return clamp(tr.car | 0, 0, rec.n - 1);
  if (tr.mode === 'nearest') return nearestCar(pos, t); const s = recStandings(rec, t); if (!s.length) return 0; return tr.mode === 'lead' ? s[0] : s[s.length - 1]; }

/* a value that eases toward a moving goal with time constant tau, worked out afresh from the recording over the seconds before t (so it can be scrubbed) */
function easeSim(t, tau, goal, ang) { if (!(tau > .01)) return goal(t); const h = 1 / 30, t0 = Math.max(0, t - tau * 5); let s = goal(t0), last = t0;
  const step = (tt) => { const x = goal(tt), a = 1 - Math.exp(-(tt - last) / tau); last = tt;
    if (ang) s += wrapA(x - s) * a; else if (Array.isArray(s)) s = s.map((v, i) => v + (x[i] - v) * a); else s += (x - s) * a; };
  for (let tt = t0 + h; tt < t; tt += h) step(tt); step(t); return s; }

/* ---------- a camera: its setup ---------- */
function camDefaults(type) { return { id: STUDIO.nextId++, name: '', slot: -1, locked: false, type, car: 0, pos: [0, 2, 0], yaw: 0, pitch: 0, roll: 0,
  stab: { mode: type === 'gimbal' ? 'gimbal' : type === 'rigid' ? 'rigid' : 'horizon', amt: .7, resp: .35 },
  track: { mode: type === 'tracking' ? 'nearest' : 'manual', car: 0, offYaw: 0, offPitch: 0 },
  chase: { dist: 8, height: 2.6, side: 0, lagPos: .35, lagRot: .5, smooth: .15 }, orbit: { r: 9, h: 2.2, speed: 25, dir: 1, phase: 0 },
  lens: { fov: type === 'cluster' ? 8 : 50, focusMode: 'tracked', focusDist: 20, dof: type === 'cluster', dofAmt: 1.2, focusSpeed: .4 },
  fx: { shake: type === 'rigid', shakeAmt: 1, shakeSens: 1, blur: type === 'rigid' || type === 'chase', blurAmt: 1, shutter: 180 },
  ground: { clear: .35, recover: 1 }, subs: [], sel: 'auto', subIdx: 0, adjustSub: false }; }
function camFree() { const used = new Set(STUDIO.cams.map(c => c.slot)); let s = 0; while (used.has(s)) s++; return s; }
function camAdd(c, name) { c.slot = camFree(); c.name = name || (CAM_TYPES.find(x => x[0] === c.type) || [0, 'Camera'])[1] + ' ' + (c.slot + 1); STUDIO.cams.push(c); studioDirty(); return c; }
function camById(id) { return STUDIO.cams.find(c => c.id === id) || null; }
function camKey(c) { return c.slot < 0 ? '' : (Math.floor(c.slot / 36) > 0 ? 'B' + (Math.floor(c.slot / 36) + 1) + '·' : '') + KEYLAB[c.slot % 36]; }
function camIsCar(c) { return c.type === 'rigid' || c.type === 'gimbal'; }

/* ---------- a camera: what it sees at time t ---------- */
function camEval(cam, t, o) { o = o || {}; const base = o.base || null, st = cam.stab || { mode: 'rigid' }, sL = st.mode === 'rigid' ? 0 : st.mode === 'partial' ? clamp(+st.amt, 0, 1) : 1;
  let pos, f, up = [0, 1, 0], subject = -1, mount = -1, aimed = false;
  if (cam.type === 'tripod' || cam.type === 'tracking' || cam.type === 'sub') { pos = base ? V.add(base, cam.pos) : cam.pos.slice(); f = dirFrom(cam.yaw, cam.pitch); }
  else if (camIsCar(cam)) { const c = carPose(cam.car, t); mount = subject = cam.car; let h = yawOfQ(c.q);
    if (st.mode === 'gimbal' && st.resp > .01 && !o.fast) h = easeSim(t, st.resp, tt => yawOfQ(carPose(cam.car, tt).q), true);
    const hq = yawQ(h), pr = Q.rot(c.q, cam.pos), pl = Q.rot(hq, cam.pos); pos = V.add(c.o, lerpV(pr, pl, sL));
    const fl = dirFrom(cam.yaw, cam.pitch), ul = upFor(fl, cam.roll), fL = Q.rot(hq, fl); f = V.norm(lerpV(Q.rot(c.q, fl), fL, sL)); up = V.norm(lerpV(Q.rot(c.q, ul), upFor(fL, 0), sL)); }
  else if (cam.type === 'chase') { const C = cam.chase; mount = subject = cam.car; const T0 = o.fast ? 0 : Math.max(C.lagPos, C.lagRot, C.smooth) * 5, h0 = 1 / 30, t0 = Math.max(0, t - T0);
    const want = (cp, hh) => V.add(cp.o, Q.rot(yawQ(hh), [-C.dist, C.height, C.side])), look = (cp, hh) => V.add(cp.o, Q.rot(yawQ(hh), [1.2, 1.1, 0]));
    let c = carPose(cam.car, t0), hs = yawOfQ(c.q), ps = want(c, hs), ls = look(c, hs), last = t0;
    const step = tt => { c = carPose(cam.car, tt); const dt = tt - last; last = tt; hs += wrapA(yawOfQ(c.q) - hs) * (C.lagRot > .01 ? 1 - Math.exp(-dt / C.lagRot) : 1);
      ps = lerpV(ps, want(c, hs), C.lagPos > .01 ? 1 - Math.exp(-dt / C.lagPos) : 1); ls = lerpV(ls, look(c, hs), C.smooth > .01 ? 1 - Math.exp(-dt / C.smooth) : 1); };
    for (let tt = t0 + h0; tt < t; tt += h0) step(tt); step(t); pos = ps; f = V.norm(V.sub(ls, ps)); aimed = true; }
  else if (cam.type === 'drone') { const D = droneEval(cam, t); pos = D.pos; f = D.f; up = D.up; mount = -1; subject = D.k; aimed = true; }
  else if (cam.type === 'orbit') { const O = cam.orbit, c = carPose(cam.car, t), a = (O.phase + O.dir * O.speed * t) * Math.PI / 180; mount = subject = cam.car;
    pos = V.add(c.o, [Math.cos(a) * O.r, O.h, Math.sin(a) * O.r]); f = V.norm(V.sub(c.c, pos)); aimed = true; }
  else if (cam.type === 'eject') { mount = subject = cam.car; let a = null; for (let k = 0; k < REPLAY.rec.n && !a; k++) if (cam.car < 0 || k === cam.car) a = ejOfRec(REPLAY.rec, k, t);
    if (a) { const c = ejCamPose(a); pos = c.pos; f = V.norm(V.sub(c.at, c.pos)); up = c.up; mount = -1; subject = -1; aimed = true; }
    else { const c = carPose(Math.max(0, cam.car), t), hq = yawQ(yawOfQ(c.q)); pos = V.add(c.o, Q.rot(hq, [-7.5, 2.6, 0])); f = V.norm(V.sub(c.c, pos)); aimed = true; } }
  else { pos = (cam.pos || [0, 2, 0]).slice(); f = dirFrom(cam.yaw || 0, cam.pitch || 0); }
  /* shake: bumps, knocks and suspension for a mounted camera; the ground rumble of passing trucks for one on a stand */
  const fx = cam.fx || {}; let shk = 0;
  if (fx.shake && !o.noShake) { let e = 0;
    if (mount >= 0) { const a1 = carAccel(mount, t, 1 / 60), a2 = carAccel(mount, t, .2); e = V.len(V.sub(a1, a2)) + recCar(REPLAY.rec, mount, t).imp * 3; }
    else { const rec = REPLAY.rec; for (let k = 0; k < rec.n; k++) { const cp = carPose(k, t), d = V.len(V.sub(cp.c, pos)); e += Math.max(0, 1 - d / 30) * V.len(cp.v) * .7; } }
    shk = (+fx.shakeAmt || 0) * clamp(e * (+fx.shakeSens || 1) / 22, 0, 3) * (1 - .75 * (camIsCar(cam) ? sL : 0));
    if (shk > .001) { const r = V.norm(V.cross(f, up)); f = V.norm(V.add(f, V.add(V.mul(r, shk * .022 * noiseS(t, 1.3)), V.mul(up, shk * .022 * noiseS(t, 2.9))))); up = V.norm(V.add(up, V.mul(r, shk * .009 * noiseS(t, 4.1))));
      pos = V.add(pos, [shk * .03 * noiseS(t, 5.3), shk * .03 * noiseS(t, 6.7), shk * .03 * noiseS(t, 7.1)]); } }
  /* never in the ground: rise at once to clear it, sink back smoothly when the ground falls away (the moments before t are looked at again, so it scrubs) */
  const G = cam.ground || { clear: .35, recover: 1 }, clr = Math.max(.05, +G.clear || .35);
  /* a camera bolted to a truck stays bolted: it rolls with it and is never lifted off it to clear the ground */
  const bolted = mount >= 0 && (cam.type === 'rigid' || cam.type === 'gimbal');
  if (!o.noGround && !bolted) { const need = (p) => Math.max(0, studioGround(p[0], p[2], p[1]) + clr - p[1]); let r = need(pos);
    const moving = mount >= 0 || cam.type === 'chase' || cam.type === 'orbit' || cam.type === 'drone', rc = Math.max(.05, +G.recover || 1);
    if (moving) for (let k = 1; k <= 12; k++) { const tt = t - k * rc / 12; if (tt < 0) break; const q = camEval(cam, tt, { base, noGround: true, noShake: true, noTrack: true, noFocus: true, fast: true }).pos, w = 1 - k / 12; r = Math.max(r, need(q) * w * w); }
    if (r > 0) { const at0 = V.add(pos, V.mul(f, 12)); pos = [pos[0], pos[1] + r, pos[2]]; if (!aimed) f = V.norm(V.sub(at0, pos)); } }
  /* following a truck: only the aim turns, never the place; a change of target is a quick pan, not a jump */
  /* trackside long lenses don't lock on to a truck: they aim at the road, at a spot that glides along it after the nearest truck, and when
     that truck has gone it eases back up the road against the traffic to where the next ones are coming from, and they drive into it */
  const tr = cam.track; if (!o.noTrack && tr && tr.mode === 'nearest' && (cam.group === 'trackside' || cam.group === 'panner') && RALLY.path && S.studioRoadAim !== false) { const P = RALLY.path, M = P.length, W = 60;
    if (cam._ic === undefined) { let b = 0, bd = 1e9; for (let i = 0; i < M; i++) { const d = Math.hypot(P[i].x - pos[0], P[i].z - pos[2]); if (d < bd) { bd = d; b = i; } } cam._ic = b; }
    const ic = cam._ic, dir = rallyDir(), off = tt => { const rec = REPLAY.rec; let best = null;
      for (let k = 0; k < rec.n; k++) { if (rec.cars[k].me && rec.race && rec.race.spectate) continue; const c = carPose(k, tt).c; let bj = 0, bd = 1e9; for (let j = -W - 20; j <= W + 20; j += 2) { const q = P[(ic + j + M) % M], d = Math.hypot(q.x - c[0], q.z - c[2]); if (d < bd) { bd = d; bj = j; } }
        if (bd > 25) continue; const s = bj * dir; if (best === null || Math.abs(s) < Math.abs(best)) best = s; }
      return clamp(best === null ? -W : best, -W, W); };
    /* a soft spring, not a plain ease: it starts and stops gently (a plain ease sets off at full speed, which read as a jerk) */
    let sx, sv = 0; { const h = 1 / 30, t0 = Math.max(0, t - 6), w = 2.4; sx = off(t0); for (let tt = t0 + h; tt <= t + 1e-6; tt += h) { const g = off(tt); sv += (w * w * (g - sx) - 2 * w * sv) * h; sv = clamp(sv, -30, 30); sx += sv * h; } }
    const s = sx * dir, i0 = Math.floor(s), fr = s - i0, A = P[(ic + i0 + 2 * M) % M], B = P[(ic + i0 + 1 + 2 * M) % M], ax = A.x + (B.x - A.x) * fr, az = A.z + (B.z - A.z) * fr;
    f = V.norm(V.sub([ax, groundH(ax, az) + .8, az], pos)); up = [0, 1, 0]; aimed = true; subject = nearestCar(pos, t); }
  else if (!o.noTrack && tr && tr.mode !== 'manual') { const tk = trackCar(tr, pos, t);
    if (tk >= 0) { let P = carPose(tk, t).c; subject = tk;
      if (tr.mode !== 'car') { let k = 1; for (; k <= 16; k++) if (trackCar(tr, pos, t - k * .05) !== tk) break; if (k <= 16) { const old = trackCar(tr, pos, t - k * .05), w = smooth(clamp(((k - .5) * .05) / .8, 0, 1)); P = lerpV(carPose(old, t).c, P, w); } }
      f = V.norm(V.sub(P, pos)); if (!camIsCar(cam) || sL > .5) up = [0, 1, 0]; aimed = true; } }
  if (aimed && tr && (tr.offYaw || tr.offPitch)) { f = V.norm(rotAbout(f, up, -(tr.offYaw || 0))); const r = V.norm(V.cross(f, up)); f = V.norm(rotAbout(f, r, tr.offPitch || 0)); }
  up = V.norm(V.sub(up, V.mul(f, V.dot(up, f))));
  /* the lens: focus on the truck it follows, on the nearest truck, or at a set distance, pulling over focusSpeed seconds */
  const L = cam.lens || { fov: 50 }; let focus = +L.focusDist || 20;
  if (!o.noFocus && L.dof) { const raw = tt => { if (L.focusMode === 'manual') return +L.focusDist || 20; const k = L.focusMode === 'nearest' ? nearestCar(pos, tt) : (subject >= 0 ? subject : nearestCar(pos, tt)); return Math.max(1, V.len(V.sub(carPose(k, tt).c, pos))); };
    focus = easeSim(t, +L.focusSpeed || 0, raw); }
  let tz = 0; { const cu = STUDIO.mode === 'program' && STUDIO.cuts.length ? cutAt(t) : null; if (cu && cu.cam === cam.id) tz = Math.max(0, t - cu.t); else if (cam._t0 !== undefined) tz = Math.max(0, t - cam._t0); }   /* the slow zoom runs from when this camera was cut to */
  return { pos, f, up, fov: clamp((+L.fov || 50) + (+L.zoom || 0) * tz, 1, 120), focus, dof: !!L.dof, dofAmt: +L.dofAmt || 0, blur: !!fx.blur, blurAmt: +fx.blurAmt || 0, shutter: +fx.shutter || 180, subject, mount, cam }; }

/* ---------- the cluster: several cameras on one stand ---------- */
function clusterSubCam(cl, i) { const s = cl.subs[i]; return s ? Object.assign({ type: 'sub', ground: cl.ground, stab: { mode: 'horizon' } }, s) : null; }
function clusterScore(cl, i, t, pos) { const s = cl.subs[i], tk = trackCar(s.track, pos, t), rec = REPLAY.rec; if (tk < 0) return .05;
  const cp = carPose(tk, t), d = V.len(V.sub(cp.c, pos)), fovH = (s.lens.fov || 10) * Math.PI / 180 * 1.6, size = 5.4 / Math.max(.5, 2 * d * Math.tan(fovH / 2));
  let sc = Math.exp(-Math.pow(Math.log(size / .35), 2) / .9);
  for (let k = 1; k < 10; k++) { const p = lerpV(pos, cp.c, k / 10); if (groundH(p[0], p[2]) > p[1] + .25) { sc *= .04; break; } }   /* hidden by a hill */
  for (let j = 0; j < rec.n; j++) { if (j === tk) continue; const q = carPose(j, t).c, toT = V.sub(cp.c, pos), toJ = V.sub(q, pos), dj = V.len(toJ); if (dj < d - 3 && V.dot(V.norm(toT), V.norm(toJ)) > Math.cos(Math.atan2(1.4, dj))) sc *= .45; }   /* another truck in front of it */
  if (V.dot(cp.v, V.norm(V.sub(pos, cp.c))) > 2) sc *= 1.2;   /* coming toward the camera */
  const c2 = carPose(tk, t + .2).c, a1 = V.norm(V.sub(cp.c, pos)), a2 = V.norm(V.sub(c2, pos)), ang = Math.acos(clamp(V.dot(a1, a2), -1, 1)) / .2 * 180 / Math.PI; if (ang > 35) sc *= .55;   /* whipping across the frame */
  if (s.lens.dof && s.lens.focusMode === 'manual' && Math.abs(d - s.lens.focusDist) / Math.max(1, s.lens.focusDist) > .35) sc *= .5;   /* out of its set focus */
  return sc; }
/* the auto-director's picks for the whole race, worked out once per setup: hold each shot at least two and a half seconds, change only for a clearly better one */
function clusterAuto(cl) { const key = JSON.stringify([cl.pos, cl.subs]) + REPLAY.rec.id, have = STUDIO.auto.get(cl.id); if (have && have.key === key) return have.cuts;
  const D = recDur(REPLAY.rec), cuts = []; let cur = -1, since = -99, curS = 0;
  for (let t = 0; t <= D + 1e-6; t += .1) { const sc = cl.subs.map((s, i) => clusterScore(cl, i, t, V.add(cl.pos, s.pos))); let b = 0; sc.forEach((v, i) => { if (v > sc[b]) b = i; }); if (cur >= 0) curS = sc[cur];
    if (cur < 0 || (b !== cur && ((t - since >= 2.5 && sc[b] > curS * 1.3) || (curS < .08 && t - since >= .6)))) { cur = b; since = t; cuts.push([t, b]); } }
  STUDIO.auto.set(cl.id, { key, cuts }); return cuts; }
function clusterPick(cl, t) { if (!cl.subs.length) return -1; if (cl.sel === 'manual') return clamp(cl.subIdx | 0, 0, cl.subs.length - 1); const c = clusterAuto(cl); let k = 0; for (const [ct, i] of c) { if (ct <= t) k = i; else break; } return k; }
function clusterMake(n) { const c = camAdd(camDefaults('cluster'), 'Cluster ' + n); const v = STUDIO.view || viewNow(REPLAY.t); c.pos = v.pos.slice(); c.yaw = Math.atan2(v.f[2], v.f[0]);
  const r = [-Math.sin(c.yaw), 0, Math.cos(c.yaw)], rec = REPLAY.rec;
  for (let i = 0; i < n; i++) { const s = camDefaults('sub'); s.pos = V.mul(r, (i - (n - 1) / 2) * .7); s.pos[1] = (i % 2) * .35; s.yaw = c.yaw; s.pitch = 0; s.track = { mode: 'car', car: i % rec.n, offYaw: 0, offPitch: 0 }; s.lens = { fov: 8, focusMode: 'tracked', focusDist: 60, dof: true, dofAmt: 1.4, focusSpeed: .3 };
    s.fx = { shake: false, shakeAmt: .5, shakeSens: 1, blur: false, blurAmt: .6, shutter: 180 }; delete s.subs; delete s.slot; s.name = 'Lens ' + (i + 1); c.subs.push(s); } return c; }

/* ---------- slow motion ----------
   Each cut can have its own speed (and a camera can have a default speed used by its cuts). When the broadcast plays, the replay runs at
   the cut's speed; the change is a hard snap or a ramp, set on the slow cut (its ramp is used going in and coming out). The slow-mo key
   slows whatever is on screen, and while a broadcast is being recorded it writes the slow-down and speed-up onto the timeline. */
const SPD_OPTS = [[2, '2×'], [1.5, '1.5×'], [1, 'Full speed'], [.75, '¾×'], [.5, '½×'], [.33, '⅓×'], [.25, '¼×'], [.15, '0.15×'], [.1, '0.1×']];
const EASE_OPTS = [[0, 'Snap'], [.35, 'Quick ramp'], [1, 'Slow ramp']];
const spdLabel = v => { const o = SPD_OPTS.find(x => Math.abs(x[0] - v) < 1e-3); return o ? (o[0] === 1 ? '1×' : o[1]) : v + '×'; };
/* slow motion belongs to a cut on the timeline, never to a camera: a cut with no speed of its own plays at normal speed */
function cutSpeed(c) { return c && c.spd !== undefined && c.spd !== null ? c.spd : 1; }
function cutEase(c) { return c && c.ease !== undefined && c.ease !== null ? c.ease : .35; }
function studioRate(dt) { const t = REPLAY.t; let target = 1, ease = .35;
  if (STUDIO.slowOn) { target = STUDIO.slowSpd; ease = STUDIO.slowEase; }
  else if (STUDIO.mode === 'program' && STUDIO.cuts.length && !STUDIO.recBc) { const c = cutAt(t); target = cutSpeed(c); ease = cutEase(c); }
  if (target !== STUDIO.prevTarget) { STUDIO.trEase = target !== 1 ? ease : STUDIO.lastEase ?? ease; STUDIO.prevTarget = target; } if (target !== 1) STUDIO.lastEase = ease;
  const e = STUDIO.trEase; if (!(e > 0) || !(dt > 0)) STUDIO.rate = target; else { STUDIO.rate += (target - STUDIO.rate) * (1 - Math.exp(-dt / (e / 3))); if (Math.abs(STUDIO.rate - target) < .003) STUDIO.rate = target; }
  return STUDIO.rate; }
function recPush(c) { const L = STUDIO.recBuf.cuts, last = L[L.length - 1]; if (last && L.length > 1 && c.t - last.t < .2) { if (last.spd !== undefined && c.spd === undefined) { c.spd = last.spd; c.ease = last.ease; } L[L.length - 1] = Object.assign(c, { t: last.t }); } else L.push(c); }
function slowToggle(on) { on = on === undefined ? !STUDIO.slowOn : on; if (on === STUDIO.slowOn) return; STUDIO.slowOn = on;
  if (STUDIO.recBc && STUDIO.recBuf) recPush({ t: REPLAY.t, cam: STUDIO.active, sub: STUDIO.sub, spd: on ? STUDIO.slowSpd : 1, ease: STUDIO.slowEase });
  studioDraw(); }

/* ---------- which camera is on air ---------- */
function cutAt(t) { const C = STUDIO.cuts; let r = null; for (const c of C) { if (c.t <= t + 1e-6) r = c; else break; } return r || C[0] || null; }
function onAir(t) { let id = STUDIO.active, sub = STUDIO.sub; if (STUDIO.mode === 'program' && STUDIO.cuts.length && !STUDIO.recBc) { const c = cutAt(t); id = c.cam; sub = c.sub; }
  const cam = camById(id) || STUDIO.cams[0]; if (!cam) return null; let k = -1; if (cam.type === 'cluster') k = sub >= 0 ? sub : clusterPick(cam, t); return { cam, k }; }
function viewNow(t, air) { air = air || onAir(t); if (!air) return null; const { cam, k } = air;
  if (cam.type === 'cluster') { const s = clusterSubCam(cam, k); if (!s) return camEval(cam, t); const v = camEval(s, t, { base: cam.pos }); v.cam = cam; v.k = k; return v; } return camEval(cam, t); }

/* ---------- direct control: whichever camera is on screen is the one you drive ---------- */
function camControl(dt) { const air = onAir(REPLAY.t); if (!air) return; let cam = air.cam; if (cam.locked) return;
  const K = STUDIO.keys, sh = K.has('ShiftLeft') || K.has('ShiftRight'), fine = STUDIO.fine || K.has('ControlLeft') || K.has('ControlRight') ? .1 : 1, P = STUDIO.pad;
  let mx = 0, my = 0, mh = 0, rx = 0, ry = 0;
  if (!sh) { if (K.has('ArrowUp')) my += 1; if (K.has('ArrowDown')) my -= 1; if (K.has('ArrowLeft')) mx -= 1; if (K.has('ArrowRight')) mx += 1; }
  else { if (K.has('ArrowUp')) ry += 1; if (K.has('ArrowDown')) ry -= 1; if (K.has('ArrowLeft')) rx -= 1; if (K.has('ArrowRight')) rx += 1; }
  if (K.has('PageUp')) mh += 1; if (K.has('PageDown')) mh -= 1;
  mx += P.lx || 0; my += -(P.ly || 0); rx += P.rx || 0; ry += -(P.ry || 0); mh += (P.r1 ? 1 : 0) - (P.l1 ? 1 : 0); rx += STUDIO.mdx || 0; ry += STUDIO.mdy || 0; STUDIO.mdx = STUDIO.mdy = 0;
  if (!mx && !my && !mh && !rx && !ry) return;
  const v = STUDIO.view; if (!v) return; const mv = STUDIO.moveSpd * fine * dt, rv = STUDIO.rotSpd * Math.PI / 180 * fine * dt;
  const fh = V.norm([v.f[0], 0, v.f[2]]), rt = V.norm(V.cross(fh, [0, 1, 0])), d = V.add(V.add(V.mul(fh, my * mv), V.mul(rt, mx * mv)), [0, mh * mv, 0]);
  const sub = cam.type === 'cluster' && cam.adjustSub && air.k >= 0 ? cam.subs[air.k] : null, tgt = sub || cam;
  if (tgt === cam && cam.type === 'cluster') cam.pos = V.add(cam.pos, d);
  else if (tgt.type === 'tripod' || tgt.type === 'tracking' || tgt.type === 'sub') tgt.pos = V.add(tgt.pos, d);
  else if (camIsCar(tgt)) { const c = carPose(tgt.car, REPLAY.t), sL = tgt.stab.mode === 'rigid' ? 0 : tgt.stab.mode === 'partial' ? tgt.stab.amt : 1, qr = sL > .5 ? yawQ(yawOfQ(c.q)) : c.q; tgt.pos = V.add(tgt.pos, Q.rot(Q.inv(qr), d)); }
  else if (tgt.type === 'chase') { tgt.chase.dist = Math.max(.5, tgt.chase.dist - my * mv); tgt.chase.side += mx * mv; tgt.chase.height += mh * mv; }
  else if (tgt.type === 'orbit') { tgt.orbit.r = Math.max(.5, tgt.orbit.r - my * mv); tgt.orbit.phase += mx * mv * 6; tgt.orbit.h += mh * mv; }
  if (rx || ry) { const aimed = tgt.type === 'chase' || tgt.type === 'orbit' || (tgt.track && tgt.track.mode !== 'manual');
    if (aimed) { tgt.track.offYaw = (tgt.track.offYaw || 0) + rx * rv; tgt.track.offPitch = clamp((tgt.track.offPitch || 0) + ry * rv, -1.4, 1.4); }
    else if (camIsCar(tgt)) { tgt.yaw += rx * rv; tgt.pitch = clamp(tgt.pitch + ry * rv, -1.5, 1.5); }
    else { tgt.yaw += rx * rv; tgt.pitch = clamp(tgt.pitch + ry * rv, -1.5, 1.5); } }
  studioDirty(); }
/* fix a camera where it is now: to a truck (it then rides along exactly as placed) or to the world */
function camAnchor(cam, k, t) { const v = camEval(cam, t, { noShake: true }); if (k < 0) { cam.type = cam.track.mode !== 'manual' ? 'tracking' : 'tripod'; cam.pos = v.pos.slice(); cam.yaw = Math.atan2(v.f[2], v.f[0]); cam.pitch = Math.asin(clamp(v.f[1], -1, 1)); cam.roll = 0; studioDirty(); return; }
  const c = carPose(k, t), qi = Q.inv(c.q), fl = Q.rot(qi, v.f), ul = Q.rot(qi, v.up); cam.type = camIsCar(cam) ? cam.type : 'rigid'; cam.car = k; cam.stab.mode = cam.type === 'gimbal' ? cam.stab.mode : 'rigid';
  cam.pos = Q.rot(qi, V.sub(v.pos, c.o)); cam.yaw = Math.atan2(fl[2], fl[0]); cam.pitch = Math.asin(clamp(fl[1], -1, 1)); const u0 = upFor(fl, 0), r0 = V.norm(V.cross(fl, u0)); cam.roll = -Math.atan2(V.dot(ul, r0), V.dot(ul, u0));
  if (cam.track.mode !== 'manual' && cam.track.mode !== 'car') cam.track.mode = 'manual'; studioDirty(); }
/* change a camera's kind and keep the shot as close as it can */
function camSetType(cam, type, t) { if (type === cam.type) return; const v = camEval(cam, t, { noShake: true }), car = cam.car ?? 0; const D = camDefaults(type);
  if (type === 'cluster') { say('Make a cluster with the Cluster button: it needs its lenses.', 2.5); return; }
  cam.type = type; if (type === 'tripod' || type === 'tracking') { cam.pos = v.pos.slice(); cam.yaw = Math.atan2(v.f[2], v.f[0]); cam.pitch = Math.asin(clamp(v.f[1], -1, 1)); if (type === 'tracking' && cam.track.mode === 'manual') cam.track.mode = 'nearest'; if (type === 'tripod') cam.track.mode = 'manual'; }
  else if (camIsCar(cam)) { cam.stab = Object.assign({}, D.stab); camAnchor(cam, v.subject >= 0 ? v.subject : nearestCar(v.pos, t), t); cam.type = type; cam.stab.mode = D.stab.mode; }
  else { cam.car = v.subject >= 0 ? v.subject : nearestCar(v.pos, t); cam.track.mode = 'manual'; cam.track.offYaw = cam.track.offPitch = 0; }
  studioDirty(); }
/* a mounting saved as a preset, in units of the truck's size, so it fits any truck in the race */
function presetSave(cam) { if (!camIsCar(cam)) { say('Mount the camera on a truck first (Anchor), then save it as a preset.', 3); return; } const d = TRUCK_BASE.dims, h = [d[0] / 2, d[1], d[2] / 2];
  const p = { name: cam.name + ' mount', type: cam.type, pos: cam.pos.map((v, i) => v / h[i]), yaw: cam.yaw, pitch: cam.pitch, roll: cam.roll, stab: Object.assign({}, cam.stab), lens: Object.assign({}, cam.lens), fx: Object.assign({}, cam.fx) };
  STUDIO.presets.push(p); studioDirty(); say('Saved the mounting "' + p.name + '".', 2); return p; }
function presetApplyAll(p) { if (!p) return; const d = TRUCK_BASE.dims, h = [d[0] / 2, d[1], d[2] / 2], rec = REPLAY.rec; let made = 0;
  for (let k = 0; k < rec.n; k++) { const c = camDefaults(p.type); Object.assign(c, { car: k, pos: p.pos.map((v, i) => v * h[i]), yaw: p.yaw, pitch: p.pitch, roll: p.roll, stab: Object.assign({}, p.stab), lens: Object.assign({}, p.lens), fx: Object.assign({}, p.fx) }); camAdd(c, p.name.replace(/ mount$/, '') + ' · ' + rec.cars[k].name); made++; }
  say(made + ' cameras made, one on each truck, with keys ' + STUDIO.cams.slice(-made).map(camKey).join(' '), 3.5); studioDraw(); }

/* ---------- cutting ---------- */
function camCut(id, sub) { { const c0 = camById(id); if (c0) c0._t0 = REPLAY.t; } STUDIO.active = id; STUDIO.sub = sub === undefined ? -1 : sub; STUDIO.edit = -1;
  if (STUDIO.recBc && STUDIO.recBuf) recPush(Object.assign({ t: REPLAY.t, cam: id, sub: STUDIO.sub }, STUDIO.slowOn ? { spd: STUDIO.slowSpd, ease: STUDIO.slowEase } : {})); else if (STUDIO.mode === 'program') STUDIO.mode = 'live'; studioDraw(); }
function bcRecord(on) { if (on === STUDIO.recBc) return; if (on) { STUDIO.recBc = true; STUDIO.mode = 'live'; STUDIO.recBuf = { t0: REPLAY.t, cuts: [Object.assign({ t: REPLAY.t, cam: STUDIO.active, sub: STUDIO.sub }, STUDIO.slowOn ? { spd: STUDIO.slowSpd, ease: STUDIO.slowEase } : {})] }; if (!REPLAY.playing) { REPLAY.playing = true; if (REPLAY.speed <= 0) REPLAY.speed = 1; } }
  else { const B = STUDIO.recBuf, t1 = Math.max(REPLAY.t, B.t0); STUDIO.recBc = false; STUDIO.recBuf = null; const after = cutAt(t1 + 1e-4), keep = STUDIO.cuts.filter(c => c.t < B.t0 - 1e-6 || c.t > t1 + 1e-6);
    const add = B.cuts.filter(c => c.t <= t1 + 1e-6); if (after && !keep.some(c => Math.abs(c.t - t1) < 1e-3) && t1 < recDur(REPLAY.rec) - .05) add.push({ t: t1 + 1e-3, cam: after.cam, sub: after.sub });
    STUDIO.cuts = keep.concat(add).sort((a, b) => a.t - b.t); STUDIO.cuts = STUDIO.cuts.filter((c, i, A) => i === 0 || !(c.cam === A[i - 1].cam && c.sub === A[i - 1].sub && cutSpeed(c) === cutSpeed(A[i - 1]))); STUDIO.mode = 'program'; say('Broadcast recorded: ' + add.length + ' cut' + (add.length === 1 ? '' : 's') + '. Playing it back in Program.', 2.5); studioDirty(); }
  studioDraw(); }
function cutInsert() { const t = REPLAY.t, i = STUDIO.cuts.findIndex(c => Math.abs(c.t - t) < .02), c = { t, cam: STUDIO.active, sub: STUDIO.sub }; if (i >= 0) STUDIO.cuts[i] = c; else STUDIO.cuts.push(c); STUDIO.cuts.sort((a, b) => a.t - b.t); STUDIO.selCut = STUDIO.cuts.indexOf(c); studioDirty(); studioDraw(); }
function cutDelete() { if (STUDIO.selCut < 0) return; STUDIO.cuts.splice(STUDIO.selCut, 1); STUDIO.selCut = -1; studioDirty(); studioDraw(); }

/* ---------- panning cameras: 37 more tripods round every course, the kind a TV crew scatters about: over the spectators' shoulders, low by
   the verge, up on a bank, and away down the road past a bend. They don't zoom; they pan smoothly with the trucks as they go by (they glide
   along the road like the trackside lenses, never snap from truck to truck). Key Y, press again for the next one ---------- */
function studioPanners() { if (!RALLY.path) return; if (STUDIO.cams.some(c => c.group === 'panner' && !c.pv2)) STUDIO.cams = STUDIO.cams.filter(c => c.group !== 'panner'); if (STUDIO.cams.some(c => c.group === 'panner')) return; const P = RALLY.path, M = P.length, hw = RALLY.hw, props = RALLY.props || [], seed = (RALLY.course ? RALLY.course.name.length * 7.7 : 1) + M * .013;
  const clear = (x, z, m) => { for (let i = 0; i < M; i += 2) if (Math.hypot(P[i].x - x, P[i].z - z) < hw + m) return false; return Math.abs(x) < 495 && Math.abs(z) < 495; };
  const used = STUDIO.cams.find(c => c.slot === 15); if (used) used.slot = -1; let n = 0, tries = 0;
  while (n < 37 && tries < 600) { tries++; const r = hash1(seed + tries * 3.71), r2 = hash1(seed + tries * 9.13), r3 = hash1(seed + tries * 1.37), kind = [0, 1, 0, 1, 1, 2, 0, 3][tries % 8];   /* mostly right at the roadside */ let x, z, y, label;
    if (kind === 0 && props.length) { const [px, pz] = props[Math.floor(r * props.length) % props.length], q = P[rallyNearest(px, pz)[0]], dx = px - q.x, dz = pz - q.z, dl = Math.hypot(dx, dz) || 1;
      x = px + dx / dl * (1.6 + r2); z = pz + dz / dl * (1.6 + r2); y = 1.65; label = 'Over the crowd'; }                       /* behind a spectator, looking past them */
    else { const i = Math.floor(r * M), q = P[i], sd = r2 < .5 ? 1 : -1, off = kind === 1 ? hw + 4 + r3 * 5 : kind === 2 ? hw + 10 + r3 * 14 : hw + 22 + r3 * 20;
      x = q.x + q.n[0] * sd * off; z = q.z + q.n[1] * sd * off; y = kind === 1 ? .7 + r3 * .5 : kind === 2 ? 1.6 + r3 * 2.5 : 2 + r3 * 4; label = kind === 1 ? 'Low by the verge' : kind === 2 ? 'Up on the bank' : 'Down the road'; }
    if (!clear(x, z, kind === 0 ? 3 : 3.5) || STUDIO.cams.some(c => c.group === 'panner' && Math.hypot(c.pos[0] - x, c.pos[2] - z) < 18)) continue;
    /* it has to see the road: up and down the road from where it stands, nothing (a bank, a cutting wall, a hill) in the way */
    { const ey = groundH(x, z) + y, ni = rallyNearest(x, z)[0]; let ok = 0; for (const di of [-12, -6, 0, 6, 12]) { const q = P[(ni + di + M) % M], ty = groundH(q.x, q.z) + 1; let vis = true;
        for (let f = .08; f < .95; f += .08) { const gx = x + (q.x - x) * f, gz = z + (q.z - z) * f; if (groundH(gx, gz) > ey + (ty - ey) * f + .1) { vis = false; break; } } if (vis) ok++; } if (ok < 4) continue; }
    const c = camDefaults('tripod'); c.pos = [x, groundH(x, z) + y, z]; const q = P[rallyNearest(x, z)[0]]; c.yaw = Math.atan2(q.z - z, q.x - x); c.pitch = 0; c.track.mode = 'nearest';
    c.lens.fov = kind <= 1 ? 50 + r3 * 16 : 36 + r3 * 20; c.lens.dof = r2 > .6; c.lens.dofAmt = .8; c.lens.focusMode = 'nearest'; c.group = 'panner'; c.pv2 = true; camAdd(c, 'Pan ' + (n + 1) + ' · ' + label); c.slot = n ? -1 : 15; n++; }
  if (used) used.slot = camFree(); }
/* ---------- drones ----------
   rise:    the classic pan up. It hovers low by the road ahead of the truck, then climbs straight up, tilting down to keep the truck, as the
            trucks go by underneath and the course opens out below
   rotate:  circles the truck, low and steady, banking a little into the circle
   acro:    the FPV pilot. Dives in from high behind, sweeps down to the truck, a full circle round it, flies off ahead with a barrel roll, then
            (if there is a bridge in reach) down the cutting and under the bridge, up into a loop, upside down over the top, and back down behind
            the truck. With no bridge in reach it does the loop anyway. Its tilt is a real drone's: it leans the way it is pushing, so turns
            bank it and the loop turns it upside down */
function droneT0(cam, t) { const cu = STUDIO.mode === 'program' && STUDIO.cuts.length ? cutAt(t) : null; if (cu && cu.cam === cam.id) return cu.t; return cam._t0 !== undefined ? cam._t0 : 0; }
/* the drone's sense of 'ahead' is the way the truck is travelling over the last and next half second, not the way its body points, so a
   drifting or spinning truck doesn't swing the drone round with it */
function droneFrame(k, t) { const c = carPose(k, t), a = carPose(k, Math.max(0, t - .5)).o, b = carPose(k, t + .5).o; let F = [b[0] - a[0], 0, b[2] - a[2]], l = Math.hypot(F[0], F[2]);
  if (l < 2) { const F0 = Q.rot(c.q, [1, 0, 0]); F = [F0[0], 0, F0[2]]; l = Math.hypot(F[0], F[2]) || 1; } F = [F[0] / l, 0, F[2] / l]; return { c, F, S: [-F[2], 0, F[0]] }; }
/* where the operator points it: a soft spring on a spot a little ahead of the truck (room for the road it is heading into), with a dead zone:
   while the truck stays inside the middle of the picture the drone doesn't chase it at all; only when it drifts out does the drone ease round */
function droneAim(k, t, t0, pos) { const h = 1 / 30, ts = Math.max(t0, t - 5), w = 1.7, raw = tt => { const c = carPose(k, tt), F = droneFrame(k, tt).F, sp = Math.min(25, V.len(c.v)); return V.add(c.c, V.mul(F, sp * .45)); };
  let p = raw(ts), v = [0, 0, 0]; for (let tt = ts + h; tt <= t + 1e-6; tt += h) { const g = raw(tt), e = V.sub(g, p), el = V.len(e), dz = Math.max(1, V.len(V.sub(g, pos)) * .09);
    const goal = el > dz ? V.sub(g, V.mul(e, dz / el)) : p; v = V.add(v, V.mul(V.sub(V.mul(V.sub(goal, p), w * w), V.mul(v, 2 * w)), h)); p = V.add(p, V.mul(v, h)); } return p; }
function droneKeys(cam, k, t0) { const key = k + ':' + t0.toFixed(3) + ':' + (cam.drone && cam.drone.mode); if (cam._dk && cam._dk.key === key) return cam._dk.K;
  const rel = (t, f, s, h) => { const { c, F, S } = droneFrame(k, t); return [c.o[0] + F[0] * f + S[0] * s, c.o[1] + h, c.o[2] + F[2] * f + S[2] * s]; }, K = [];
  K.push([0, rel(t0, -45, 20, 28)], [2.2, rel(t0 + 2.2, -12, 5, 3.5)]);
  for (let i = 0; i <= 5; i++) { const a = -Math.PI * .5 + .45 + i * Math.PI * 1.19 / 5, tt = t0 + 2.9 + i * .7, { c, F, S } = droneFrame(k, tt), r = 9;
    K.push([tt - t0, [c.o[0] + (S[0] * Math.cos(a) + F[0] * Math.sin(a)) * r, c.o[1] + 2.2, c.o[2] + (S[2] * Math.cos(a) + F[2] * Math.sin(a)) * r]]); }
  const off = rel(t0 + 7.4, 22, 0, 5); K.push([7.4, off]);
  /* the bridge: under the deck, along the low road through the cutting */
  /* the bridge: down the low road through the cutting and under the deck, following the road's own line (so it never clips the walls) */
  let U = null; if (RALLY.bridge && RALLY.decks.length && RALLY.path && isFinite(RALLY.sLow)) { const D = RALLY.decks[0], P = RALLY.path, M = P.length; let li = -1, bd = 1e9;
    P.forEach((p, i) => { const d = Math.hypot(p.x - D.c[0], p.z - D.c[1]); if (rallyDs(p.s, RALLY.sLow) < 30 && d < bd) { bd = d; li = i; } });
    if (li >= 0) { const pt = j => { const p = P[(li + j + M) % M], gy = groundH(p.x, p.z), top = D.y0; return [p.x, gy + clamp((top - gy) * .4, 1.6, 4), p.z]; }; U = { pt }; } }
  /* under the bridge only if the truck it is filming goes under it in the next few seconds: then it drops in behind the truck and follows it
     through, low on its tail, and pulls up into the loop the other side. A truck that isn't going that way gets no bridge run */
  let tu = -1; if (U) { const u0 = U.pt(0); let bd = 1e9; for (let tt = t0 + 7.6; tt < t0 + 12; tt += .1) { const c = carPose(k, tt).o, d = Math.hypot(c[0] - u0[0], c[2] - u0[2]); if (d < bd && c[1] < u0[1] + 2) { bd = d; tu = tt; } } if (bd > 7) tu = -1; }
  if (tu > 0) { const r = tu - t0; K.push([r - 1.6, rel(tu - 1.6, -10, 0, 3)], [r - .8, rel(tu - .8, -8, 0, 2.2)], [r, rel(tu, -7, 0, 2)], [r + .8, rel(tu + .8, -8, 0, 2.4)]);
    const { F } = droneFrame(k, tu + .8), a = rel(tu + .8, 6, 0, 3); K.push([r + 2, V.add(a, [0, 16, 0])], [r + 3.2, V.add(V.add(a, V.mul(F, -14)), [0, 26, 0])], [r + 4.8, rel(tu + 4.8, -14, 3, 6)]); K.under = [r - 2, r + 1.1]; }
  else { const { F } = droneFrame(k, t0 + 7.4), a = V.add(off, V.mul(F, 26)); K.push([8.6, V.add(a, [0, 10, 0])], [9.8, V.add(a, [0, 30, 0])], [11, V.add(V.add(a, V.mul(F, -22)), [0, 30, 0])], [12.4, rel(t0 + 12.4, -12, 3, 7)]); }
  K.push([K[K.length - 1][0] + 1.6, rel(t0 + K[K.length - 1][0] + 1.6, -12, 2, 4.5)]);
  cam._dk = { key, K }; return K; }
function droneAt(K, u) { const n = K.length; if (u <= K[0][0]) return K[0][1]; if (u >= K[n - 1][0]) return K[n - 1][1];
  let i = 0; while (i < n - 2 && K[i + 1][0] < u) i++; const t1 = K[i][0], t2 = K[i + 1][0], s = (u - t1) / (t2 - t1), P1 = K[i][1], P2 = K[i + 1][1], P0 = i > 0 ? K[i - 1] : K[i], P3 = i + 2 < n ? K[i + 2] : K[i + 1];
  const m1 = V.mul(V.sub(P2, P0[1]), (t2 - t1) / Math.max(.01, t2 - P0[0])), m2 = V.mul(V.sub(P3[1], P1), (t2 - t1) / Math.max(.01, P3[0] - t1)), s2 = s * s, s3 = s2 * s;
  return V.add(V.add(V.mul(P1, 2 * s3 - 3 * s2 + 1), V.mul(m1, s3 - 2 * s2 + s)), V.add(V.mul(P2, -2 * s3 + 3 * s2), V.mul(m2, s3 - s2))); }
function droneEval(cam, t) { const D = cam.drone || (cam.drone = { mode: 'rise' }), k = clamp(cam.car | 0, 0, REPLAY.rec.n - 1), t0 = droneT0(cam, t), u = Math.max(0, t - t0), c = carPose(k, t);
  let pos, look, up = [0, 1, 0];
  if (D.mode === 'rotate') { /* circles a smoothed centre (the truck's bumps and twitches don't shake the circle), at a steady world turn rate */
    const cs = droneAim(k, t, t0, c.c), { S } = droneFrame(k, t0), a0 = Math.atan2(S[2], S[0]), a = a0 + (D.phase || 0) + u * .4, r = 15, h = 5 + Math.sin(u * .5) * 1.2;
    pos = [cs[0] + Math.cos(a) * r, c.o[1] + h, cs[2] + Math.sin(a) * r]; look = V.norm(V.sub(cs, pos)); up = [0, 1, 0]; }
  else if (D.mode === 'acro') { /* the sweep: swoops in from high and wide, eases down into a low circle round the truck and keeps circling.
       Level horizon the whole way: no banking, no rolls, no loops */
    const cs = droneAim(k, t, t0, c.c), { S } = droneFrame(k, t0), a0 = Math.atan2(-S[2], -S[0]), e = smooth(clamp(u / 4, 0, 1)), a = a0 + u * .32, r = 38 + (13 - 38) * e, h = 24 + (4.5 - 24) * e + Math.sin(u * .4) * .8 * e;
    pos = [cs[0] + Math.cos(a) * r, c.o[1] + h, cs[2] + Math.sin(a) * r]; look = V.norm(V.sub(cs, pos)); up = [0, 1, 0]; }
  else { /* rise */ const s = droneFrame(k, t0), base = [s.c.o[0] + s.F[0] * 34 + s.S[0] * (RALLY.hw + 9), 0, s.c.o[2] + s.F[2] * 34 + s.S[2] * (RALLY.hw + 9)], g = groundH(base[0], base[2]), e = smooth(clamp(u / 9, 0, 1));
    pos = [base[0] - s.F[0] * u * .8, g + 1.4 + 42 * e * e * (3 - 2 * e) / 1, base[2] - s.F[2] * u * .8]; look = V.norm(V.sub(droneAim(k, t, t0, pos), pos)); }
  if (Math.abs(V.dot(up, look)) > .98) up = upFor(look, 0); return { pos, f: look, up, k }; }
function clampLen(v, m) { const l = V.len(v); return l > m ? V.mul(v, m / l) : v; }
function studioDrones() { if (STUDIO.cams.some(c => c.group === 'drone')) return; const used = STUDIO.cams.find(c => c.slot === 14); if (used) used.slot = -1;
  [['rise', 'Drone · rise'], ['rotate', 'Drone · rotate'], ['acro', 'Drone · sweep']].forEach(([m, nm], i) => { const c = camDefaults('drone'); c.car = 0; c.drone = { mode: m }; c.lens.fov = m === 'acro' ? 92 : m === 'rise' ? 40 : 46; c.group = 'drone'; c.fx.shake = false; c.ground.clear = .6; camAdd(c, nm); c.slot = i ? -1 : 14; });
  if (used) used.slot = camFree(); }
/* ---------- the camera bug: bottom right, thin and see-through like a broadcast feed's ident, saying which camera is on air and how it is
   set up, so anyone watching can place one like it ---------- */
function camBug(v, air) { let el = document.getElementById('cambug'); const on = REPLAY.on && S.raceCamBug !== false && v && air;
  if (!on) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'cambug'; el.style.cssText = 'position:fixed;right:16px;bottom:14px;z-index:35;pointer-events:none;text-align:right;color:rgba(255,255,255,.62);font:300 11px/1.45 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;text-shadow:0 0 3px rgba(0,0,0,.45)'; document.body.append(el); }
  const c = air.cam, nm = (c.name || '').replace(/^Auto · /, ''), key = c.slot >= 0 && c.slot < 36 ? KEYS36[c.slot].replace(/^(Digit|Key)/, '') : '', fov = v.fov, mm = 12 / Math.tan(fov * Math.PI / 360);
  const kind = c.group === 'straight' ? 'Tripod · locked off' : c.group === 'headon' ? 'Tripod · locked off · head-on' : c.group === 'crowd' ? 'Tripod · crowd eye level' : c.group === 'trackside' ? 'Tracking · pans along the road' : c.group === 'panner' ? 'Tripod · pans with the trucks' :
    c.type === 'rigid' || c.type === 'gimbal' ? 'Bolted to truck ' + ((c.car | 0) + 1) : c.type === 'drone' ? 'Drone · ' + ({ rise: 'rise', rotate: 'rotate', acro: 'sweep' }[(c.drone || {}).mode] || 'rise') + ' · truck ' + ((c.car | 0) + 1) : c.type === 'orbit' ? 'Helicopter · orbiting truck ' + ((c.car | 0) + 1) : c.type === 'tracking' ? 'Tracking · ' + (c.track.mode === 'car' ? 'locked on truck ' + ((c.track.car | 0) + 1) : 'nearest truck') : (CAM_TYPES.find(x => x[0] === c.type) || [0, c.type])[1];
  const yaw = ((Math.atan2(v.f[2], v.f[0]) * 180 / Math.PI) + 360) % 360, pit = Math.asin(clamp(v.f[1], -1, 1)) * 180 / Math.PI, gh = v.pos[1] - groundH(v.pos[0], v.pos[2]);
  const subj = v.subject >= 0 ? V.len(V.sub(carPose(v.subject, REPLAY.t).c, v.pos)) : -1, spd = REPLAY.speed !== 1 ? ' · ' + (Math.round(REPLAY.speed * 100) / 100) + '× speed' : '';
  const ln = (s, o) => '<div style="opacity:' + o + '">' + s + '</div>';
  el.innerHTML = ln('<span style="font-weight:400;letter-spacing:.14em">Cam ' + (c.id + 1) + '</span> · ' + nm + (key ? ' · key ' + key : ''), 1) + ln(kind, .85) +
    ln(fov.toFixed(1) + '° · ' + Math.round(mm) + ' mm' + (v.dof ? ' · depth of field ' + v.dofAmt.toFixed(1) + ' · focus ' + Math.round(v.focus) + ' m' : ' · no depth of field') + (+c.lens.zoom ? ' · slow zoom' : ''), .75) +
    ln('Height ' + gh.toFixed(1) + ' m · aim ' + Math.round(yaw) + '° · tilt ' + (pit >= 0 ? '+' : '') + pit.toFixed(1) + '°' + (subj >= 0 ? ' · subject ' + Math.round(subj) + ' m' : ''), .65) +
    ln('X ' + v.pos[0].toFixed(1) + ' · Y ' + v.pos[1].toFixed(1) + ' · Z ' + v.pos[2].toFixed(1) + spd, .55);
  el.style.display = ''; }
/* ---------- each frame in the studio ---------- */
function studioFrame(dt) { studioPad(); camControl(dt); const t = REPLAY.t, air = onAir(t), v = viewNow(t, air);
  if (!v) { CAM.pos = [0, 30, 0]; CAM.at = [1, 30, 0]; CAM.up = [0, 1, 0]; CAM.fov = 50; return; }
  STUDIO.view = v; CAM.pos = v.pos; CAM.at = V.add(v.pos, V.mul(v.f, 10)); CAM.up = v.up; CAM.fov = v.fov;
  /* the same camera a shutter-time earlier, for motion blur: how far the picture moved while the shutter was open */
  if (v.blur && v.blurAmt > 0) { const ex = v.shutter / 360 / 30, pv = air.cam.type === 'cluster' ? camEval(clusterSubCam(air.cam, air.k), t - ex, { base: air.cam.pos, noFocus: true }) : camEval(air.cam, t - ex, { noFocus: true }); STUDIO.prevView = pv; STUDIO.blurEx = ex; } else STUDIO.prevView = null;
  if (STUDIO.recBc && (REPLAY.speed <= 0 || !REPLAY.playing)) bcRecord(false);
  const now = performance.now(); if (!(now - (STUDIO.hudT || 0) < 60)) { STUDIO.hudT = now; studioHud(); camBug(v, air); } }
function studioPad() { const P = STUDIO.pad; P.lx = P.ly = P.rx = P.ry = 0; P.l1 = P.r1 = false; const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(g => g && g.connected); if (!gp) return;
  const dz = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86, a = gp.axes, b = i => gp.buttons[i] && gp.buttons[i].pressed, was = P.was || [];
  P.lx = dz(a[0] || 0); P.ly = dz(a[1] || 0); P.rx = dz(a[2] || 0); P.ry = dz(a[3] || 0); P.l1 = b(4); P.r1 = b(5);
  const edge = i => b(i) && !was[i];
  if (edge(0)) REPLAY.playing = !REPLAY.playing; if (edge(3)) bcRecord(!STUDIO.recBc); if (edge(1)) cutInsert(); if (edge(2)) STUDIO.fine = !STUDIO.fine; if (edge(10)) STUDIO.fine = !STUDIO.fine;
  if (edge(14) || edge(15)) { const L = studioBankCams(); const i = L.findIndex(c => c.id === STUDIO.active); const n = L[(i + (edge(15) ? 1 : -1) + L.length) % L.length]; if (n) camCut(n.id); }
  if (edge(12) || edge(13)) { const c = camById(STUDIO.active); if (c && c.type === 'cluster' && c.subs.length) camCut(c.id, ((STUDIO.sub < 0 ? clusterPick(c, REPLAY.t) : STUDIO.sub) + (edge(13) ? 1 : -1) + c.subs.length) % c.subs.length); }
  if (edge(9)) replayStop();
  const lt = gp.buttons[6] ? gp.buttons[6].value : 0, rt = gp.buttons[7] ? gp.buttons[7].value : 0; if (lt > .1 || rt > .1) { REPLAY.playing = true; REPLAY.speed = rt > lt ? 1 + rt * 3 : -(lt * 4); P.trig = true; } else if (P.trig) { P.trig = false; REPLAY.speed = 1; }
  P.was = gp.buttons.map(x => x.pressed); }
function studioBankCams() { return STUDIO.cams.filter(c => Math.floor(c.slot / 36) === STUDIO.bank).sort((a, b) => a.slot - b.slot); }

/* ---------- opening, closing, keeping ---------- */
function studioOpen(rec) { if (STUDIO.recId !== rec.id) { const saved = store.get('studioProject:' + rec.id, null) || store.get('studioProject', null); if (saved && saved.rec === rec.id) studioLoadProject(saved); else if (!STUDIO.cams.length || STUDIO.recId) studioStarterCams(rec); STUDIO.recId = rec.id; }
  STUDIO.cuts.sort((a, b) => a.t - b.t); if (!camById(STUDIO.active)) STUDIO.active = STUDIO.cams[0] ? STUDIO.cams[0].id : 0; studioUI(); studioDraw(); say('Replay studio: number and letter keys cut between cameras · arrows move the camera on screen · Space plays · Esc leaves', 5); }
function studioClose() { if (STUDIO.recBc) bcRecord(false); if (STUDIO.ui) STUDIO.ui.root.style.display = 'none'; STUDIO.view = STUDIO.prevView = null; }
function studioStarterCams(rec) { STUDIO.cams = []; STUDIO.cuts = []; STUDIO.nextId = 1; STUDIO.auto.clear(); const t = Math.min(6, recDur(rec) * .2), P = RALLY.path, M = P.length;
  { const c = camDefaults('chase'); c.car = 0; camAdd(c, 'Chase · ' + rec.cars[0].name); }
  { const c = camDefaults('rigid'); c.car = 0; c.pos = [1.45, 1.78, 0]; c.yaw = 0; c.pitch = -.1; c.lens.fov = 62; camAdd(c, 'Hood cam'); }
  { const c = camDefaults('tracking'); const p = P[(RALLY.startIdx + Math.round(M * .03)) % M]; c.pos = [p.x + p.n[0] * 14, groundH(p.x + p.n[0] * 14, p.z + p.n[1] * 14) + 3.5, p.z + p.n[1] * 14]; c.track.mode = 'lead'; c.lens.fov = 30; camAdd(c, 'Start straight · leader'); }
  { const c = camDefaults('orbit'); c.car = 0; camAdd(c, 'Orbit · ' + rec.cars[0].name); }
  { const c = camDefaults('eject'); c.car = -1; c.lens.fov = 64; camAdd(c, 'Ejection cam'); }
  { const c = camDefaults('rigid'); c.car = 0; c.pos = [.6, 1.82, .1]; const d = [-.75, -.16, -.22]; c.yaw = Math.atan2(d[2], d[0]); c.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); c.lens.fov = 82; c.fx.shake = true; c.fx.shakeAmt = .5; c.fx.blur = false; c.ground.clear = .05; camAdd(c, 'Cab cam · facing the drivers'); }
  { const c = camDefaults('rigid'); c.car = 0; c.pos = [.25, .5, -1.45]; c.yaw = .36; c.pitch = -.04; c.lens.fov = 74; c.ground.clear = .22; c.fx.lens = true; c.fx.lensAmt = 1; camAdd(c, 'Wheel cam'); }
  studioTrackside(); studioBroadcast(); studioHeadOn(); studioCrowd(); studioStraights(); studioDrones(); studioPanners();
  STUDIO.active = STUDIO.cams[0].id; STUDIO.sub = -1; }
/* 30 long-lens cameras standing back from the track all the way round, both sides, at different distances and heights. Key 8 cuts to the one
   nearest your truck; press 8 again and it jumps to another one close by */
function studioTrackside() { const P = RALLY.path, M = P.length, N = 30;
  for (let i = 0; i < N; i++) { const p = P[(RALLY.startIdx + Math.round(M * (i + .5) / N)) % M], sd = i % 2 ? 1 : -1, d = 34 + ((i * 7) % 4) * 8, x = clamp(p.x + p.n[0] * d * sd, -495, 495), z = clamp(p.z + p.n[1] * d * sd, -495, 495);
    const c = camDefaults('tracking'); c.pos = [x, groundH(x, z) + 6 + ((i * 5) % 4) * 2.5, z]; c.track.mode = 'nearest'; c.lens.fov = 12 + ((i * 3) % 4) * 3; c.lens.dof = true; c.lens.dofAmt = 1; c.group = 'trackside';
    camAdd(c, 'Trackside ' + (i + 1)); c.slot = i ? 36 + i : 7; } }
/* the rest of a broadcast: a camera bolted to the side of the truck, one low by the back wheel looking back (for whoever is crashing behind), and the helicopter */
function studioBroadcast() { const has = n => STUDIO.cams.some(c => c.name === n), dir = (c, d) => { c.yaw = Math.atan2(d[2], d[0]); c.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); };
  if (!has('Side mount')) { const c = camDefaults('rigid'); c.car = 0; c.pos = [-.9, 1.3, 1.3]; dir(c, [1, -.06, -.13]); c.lens.fov = 70; c.fx.shakeAmt = .6; c.ground.clear = .1; camAdd(c, 'Side mount'); }
  { const old = STUDIO.cams.find(c => c.name === 'Rear wheel · looking back'); if (old) { old.type = 'rigid'; old.pos = [-.45, 2.05, 0]; dir(old, [-1, -.2, 0]); old.lens.fov = 72; old.name = 'Rear window · looking back'; } }   /* the wheel one didn't work: out the back window instead */
  if (!has('Rear window · looking back')) { const c = camDefaults('rigid'); c.car = 0; c.pos = [-.45, 2.05, 0]; dir(c, [-1, -.2, 0]); c.lens.fov = 72; c.fx.shake = true; c.fx.shakeAmt = .35; camAdd(c, 'Rear window · looking back'); }
  if (!has('Helicopter')) { const c = camDefaults('orbit'); c.car = 0; c.orbit = { r: 55, h: 32, speed: 7, dir: 1, phase: 0 }; c.lens.fov = 24; c.stab.amt = .9; camAdd(c, 'Helicopter'); } }
/* head-on long lenses: at the end of every long straight, off to the side and low, looking back up it at the corner the trucks come round,
   so they drift round in the distance and haul straight at the camera, squashed together by the long lens. Fixed aim: they never pan */
function studioHeadOn() { STUDIO.cams = STUDIO.cams.filter(c => c.group !== 'headon' || c.hv === 2); if (STUDIO.cams.some(c => c.group === 'headon')) return;
  /* dead centre down each long straight, from beyond its far end (out past the bend, off the road), at headlight height, never moving or tracking:
     the trucks come down the whole straight at the lens */
  const P = RALLY.path, M = P.length, d = rallyDir(), hw = RALLY.hw, runs = [];
  const sm = P.map((p, i) => { let a = 0; for (let j = -8; j <= 8; j++) a += Math.abs(P[(i + j + M) % M].k); return a / 17; });
  let st = -1; for (let i = 0; i < M * 2; i++) { const j = i % M, ok = sm[j] < .006; if (ok && st < 0) st = i; if ((!ok || i === M * 2 - 1) && st >= 0) { const len = (i - st) * 2; if (len >= 60 && st < M) runs.push([st, i - 1]); st = -1; } }
  const offRoad = (x, z) => { let b = 1e9; for (let i = 0; i < M; i += 2) { const q = P[i]; b = Math.min(b, Math.hypot(q.x - x, q.z - z)); } return b > hw + 3; };
  let n = 0; for (const [a, b] of runs.slice(0, 10)) { const iA = (d > 0 ? a : b) % M, iB = (d > 0 ? b : a) % M, A = P[iA], B = P[iB], ux = B.x - A.x, uz = B.z - A.z, L0 = Math.hypot(ux, uz), u = [ux / L0, uz / L0];
    let s2 = hw + 6, x = 0, z = 0; for (; s2 < 160; s2 += 2) { x = B.x + u[0] * s2; z = B.z + u[1] * s2; if (Math.abs(x) > 495 || Math.abs(z) > 495 || offRoad(x, z)) break; }
    x = clamp(x, -495, 495); z = clamp(z, -495, 495); const y = Math.max(groundH(x, z), SCEN.wat ? SCEN.wat[0] : -1e9) + .7, ty = groundH(A.x, A.z) + .7, dx = A.x - x, dz = A.z - z, L = Math.hypot(dx, dz);
    const c = camDefaults('tripod'); c.pos = [x, y, z]; c.yaw = Math.atan2(dz, dx); c.pitch = Math.atan2(ty - y, L); c.track.mode = 'manual'; c.lens.fov = clamp(700 / L, 5, 16); c.lens.dof = false; c.group = 'headon'; c.hv = 2; c.span = [iA, iB];
    camAdd(c, 'Head-on ' + (n + 1)); c.slot = n ? 72 + n : 11; n++; } }
/* Straightaway shots: locked off (never moves, never pans), from beyond the far end of a straight at bumper-to-headlight height, zoomed right
   in on the bend at the other end, where the trucks come round into the straight. Shallow depth of field, focus pulling onto the nearest
   truck, so they come out of the haze and sharpen as they charge at the lens. Key R, press again for the next one */
const q2n = (p, i) => p.n[i];   /* a path point's sideways direction */
function studioStraights() { if (STUDIO.cams.some(c => c.group === 'straight')) return; const P = RALLY.path, M = P.length, d = rallyDir(), hw = RALLY.hw, runs = [];
  const sm = P.map((p, i) => { let a = 0; for (let j = -6; j <= 6; j++) a += Math.abs(P[(i + j + M) % M].k); return a / 13; });
  let st = -1; for (let i = 0; i < M * 2; i++) { const j = i % M, ok = sm[j] < .009; if (ok && st < 0) st = i; if ((!ok || i === M * 2 - 1) && st >= 0) { const len = (i - st) * 2; if (len >= 40 && st < M) { if (i - 1 >= M && runs.length && runs[0][0] === 0) runs.shift(); runs.push([st, i - 1]); } st = -1; } }
  const offRoad = (x, z) => { let b = 1e9; for (let i = 0; i < M; i += 2) { const q = P[i]; b = Math.min(b, Math.hypot(q.x - x, q.z - z)); } return b > hw + 3; };
  const used = STUDIO.cams.find(c => c.slot === 13); if (used) used.slot = -1;
  let n = 0; for (const [a, b] of runs.slice(0, 12)) { const iA = (d > 0 ? a : b) % M, iB = (d > 0 ? b : a) % M, A = P[iA], B = P[iB], ux = B.x - A.x, uz = B.z - A.z, L0 = Math.hypot(ux, uz), u = [ux / L0, uz / L0];
    /* just off the road at the end of the straight, on the inside of the bend that follows (the outside has the chevron boards), right at the edge of the road (the crowd and the chevrons stand further out), ten metres back from the bend, looking back up the straight almost dead along it */
    /* try spots either side of the road and from 6 to 40 m back from the bend, and take the one with the fewest spectators or boards in the
       picture close to the lens (they would be big out-of-focus blobs) */
    const props = RALLY.props || [], L1 = Math.hypot(A.x - B.x, A.z - B.z), hf = Math.atan(16 / L1) * 1.9 + .05; let x = 0, z = 0, bs = 1e9;
    for (const sd of [1, -1]) for (const back of [6, 10, 16, 24, 32, 40]) for (const lat of [hw - .6, hw + 1.2]) { if (back > L1 - 20) continue; const j = (iB - Math.round(back / 2) * (d > 0 ? 1 : -1) + M) % M, q = P[j];
      const cx = q.x + q.n[0] * sd * lat, cz = q.z + q.n[1] * sd * lat, fx = A.x - cx, fz = A.z - cz, fl = Math.hypot(fx, fz); let sc = back * .02 + (lat > hw ? .3 : 0) + (sd !== (Math.sign(P[(iB + 6 * (d > 0 ? 1 : -1) + M) % M].k) || 1) ? .2 : 0);
      for (const [px, pz] of props) { const rx = px - cx, rz = pz - cz, al = (rx * fx + rz * fz) / fl; if (al < .5 || al > 70) continue; const ang = Math.abs(Math.atan2(rx * fz - rz * fx, fl * al)); if (ang < hf) sc += (70 - al) / 10; }
      if (sc < bs) { bs = sc; x = cx; z = cz; } }
    x = clamp(x, -495, 495); z = clamp(z, -495, 495);
    let y = Math.max(groundH(x, z), SCEN.wat ? SCEN.wat[0] : -1e9) + .9; const ty = groundH(A.x, A.z) + 1, dx = A.x - x, dz = A.z - z, L = Math.hypot(dx, dz);
    /* lift it only as much as it needs to see over any rise in the ground between it and the bend */
    { const y0 = y; for (let f = .05; f < .85; f += .025) { const need = groundH(x + dx * f, z + dz * f) + .5; y = Math.max(y, (need - ty * f) / (1 - f)); } y = Math.min(y, y0 + 3); }
    const c = camDefaults('tripod'); c.pos = [x, y, z]; c.yaw = Math.atan2(dz, dx); c.pitch = Math.atan2(ty - y, L); c.track.mode = 'manual';
    c.lens.fov = clamp(2 * Math.atan(16 / L) * 180 / Math.PI, 3, 14);   /* about 32 m of road across the picture at the bend */
    c.lens.dof = true; c.lens.dofAmt = 1.6; c.lens.focusMode = 'nearest'; c.lens.focusSpeed = .5; c.group = 'straight'; c.span = [iA, iB];
    camAdd(c, 'Straightaway ' + (n + 1)); if (n === 0) { STUDIO.cams.forEach(o => { if (o !== c && o.slot === 13) o.slot = camFree(); }); c.slot = 13; } else c.slot = -1; n++; }
  if (used) used.slot = camFree(); }
/* the crowd's view: a camera at eye height just behind the spectators on the outside of each bend, looking over their shoulders at the road,
   so the trucks blast past right in front of them. Fixed aim */
function studioCrowd() { if (STUDIO.cams.some(c => c.group === 'crowd')) return; const P = RALLY.path, M = P.length, hw = RALLY.hw, picks = [];
  const ord = P.map((p, i) => i).sort((a, b) => Math.abs(P[b].k) - Math.abs(P[a].k)); for (const i of ord) { if (picks.every(j => Math.min(Math.abs(j - i), M - Math.abs(j - i)) > 40)) picks.push(i); if (picks.length >= 10) break; }
  picks.forEach((i, n) => { const p = P[i], sd = Math.sign(p.k) || 1, off = hw + 10, x = clamp(p.x + p.n[0] * off * sd, -495, 495), z = clamp(p.z + p.n[1] * off * sd, -495, 495), y = groundH(x, z) + 1.65;
    const ty = groundH(p.x, p.z) + .9, dx = p.x - x, dz = p.z - z, L = Math.hypot(dx, dz), c = camDefaults('tripod'); c.pos = [x, y, z]; c.yaw = Math.atan2(dz, dx); c.pitch = Math.atan2(ty - y, L); c.track.mode = 'manual';
    c.lens.fov = 48; c.fx.shake = true; c.fx.shakeAmt = .25; c.group = 'crowd'; c.at = i; camAdd(c, 'Crowd ' + (n + 1)); c.slot = n ? 90 + n : 12; }); }
function studioCutTrackside() { const R = REPLAY, G = STUDIO.cams.filter(c => c.group === 'trackside'); if (!G.length) return; const me = R.rec && recCar(R.rec, 0, R.t); if (!me) { camCut(G[0].id); return; }
  const s = G.slice().sort((a, b) => V.len(V.sub(a.pos, me.p)) - V.len(V.sub(b.pos, me.p))), n = Math.min(s.length, 5), cur = s.findIndex(c => c.id === STUDIO.active);
  camCut((cur < 0 || cur >= n ? s[0] : s[(cur + 1) % n]).id); }
function studioProject() { return { v: 1, rec: STUDIO.recId, cams: STUDIO.cams, cuts: STUDIO.cuts, presets: STUDIO.presets, nextId: STUDIO.nextId, active: STUDIO.active }; }
function studioLoadProject(p) { STUDIO.cams = p.cams || []; for (const c of STUDIO.cams) if (c.type === 'gimbal') { c.type = 'rigid'; c.stab = { mode: 'rigid', amt: .7, resp: .35 }; }   /* no gimbals: cameras on a truck are bolted on */ STUDIO.cuts = (p.cuts || []).sort((a, b) => a.t - b.t); STUDIO.presets = p.presets || []; STUDIO.nextId = p.nextId || (Math.max(0, ...STUDIO.cams.map(c => c.id)) + 1); STUDIO.active = p.active || (STUDIO.cams[0] && STUDIO.cams[0].id); STUDIO.auto.clear();
  /* older projects: key 8 becomes the trackside cameras (the old halfway camera keeps its shots, on a spare key), and the broadcast cameras are added */
  if (RALLY.path && !STUDIO.cams.some(c => c.group === 'trackside')) { const old = STUDIO.cams.find(c => c.slot === 7); if (old) old.slot = -1; studioTrackside(); if (old) old.slot = camFree(); }
  if (RALLY.path) { studioBroadcast(); studioHeadOn(); studioCrowd(); studioStraights(); studioDrones(); studioPanners(); } }
function studioDirty() { STUDIO.dirty = performance.now(); }
setInterval(() => { if (STUDIO.dirty && performance.now() - STUDIO.dirty > 800 && STUDIO.recId) { STUDIO.dirty = 0; store.set('studioProject:' + STUDIO.recId, studioProject()); } }, 500);
/* saving a race keeps it in this browser (listed in the menu under Saved races, edits and all); a file can be downloaded too */
async function studioSaveRace(askName) { const rec = REPLAY.rec; if (!rec) return; const def = (rec.head.courseName || 'Race') + ' · ' + new Date(rec.head.date || Date.now()).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const name = askName === false ? def : ((await askText('Name this race:', def)) || ''); if (!name) return; say('Saving the race…', 2); const blob = await recToBlob(rec);
  try { await IDB.put('races', rec.id, { name, blob, when: Date.now(), size: blob.size }); store.set('studioProject:' + rec.id, studioProject()); say('Saved "' + name + '". Open it any time from the menu: Saved races.', 4); } catch (e) { say('This browser would not keep the race (' + (e.message || e) + '). Use Download race file instead.', 5); } }
async function studioDownloadRace() { const rec = REPLAY.rec; if (!rec) return; const blob = await recToBlob(rec); downloadBlob(blob, 'orchard-race-' + (rec.head.courseName || 'race').replace(/[^A-Za-z0-9]+/g, '-') + '-' + rec.id + '.aogp'); }
async function studioOpenKept(k) { try { const v = await IDB.get('races', k); if (!v) return; const rec = await recFromBuffer(await v.blob.arrayBuffer()); REC.last = rec; replayStart(rec); } catch (e) { say('Could not open that race: ' + (e.message || e), 4); } }
async function studioLoadRace() { const f = await pickFile('.aogp,application/octet-stream'); if (!f) return; try { const rec = await recFromBuffer(await f.arrayBuffer()); REC.last = rec; replayStart(rec); } catch (e) { say('Could not open that file: ' + e.message, 4); } }
async function studioKeptRaces() { try { const ks = await IDB.keys('races'), out = []; for (const k of ks) { const v = await IDB.get('races', k); out.push({ k, name: v.name, when: v.when || 0, size: v.size || (v.blob && v.blob.size) || 0 }); } return out.sort((a, b) => b.when - a.when); } catch (e) { return []; } }
function studioSaveProject() { const p = studioProject(); store.set('studioProject:' + p.rec, p); downloadBlob(new Blob([JSON.stringify(p)], { type: 'application/json' }), 'orchard-broadcast-' + (p.rec || 'project') + '.json'); say('Broadcast project saved (cameras, cuts and presets).', 2.5); }
async function studioOpenProject() { const f = await pickFile('.json,application/json'); if (!f) return; try { const p = JSON.parse(await f.text()); if (p.rec && REPLAY.rec && p.rec !== REPLAY.rec.id) say('That project was made on a different race; its cameras are loaded anyway.', 3.5); studioLoadProject(p); studioDraw(); } catch (e) { say('Could not open that project: ' + e.message, 4); } }

/* ---------- keys and mouse while the studio is open ---------- */
const STUDIO_KEYS = new Set(['Space', 'Comma', 'Period', 'Minus', 'Equal', 'Home', 'End', 'Tab', 'Enter', 'Backquote', 'Escape', 'Backslash', 'Delete', 'Insert', 'BracketLeft', 'BracketRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Slash', 'Quote', ...KEYS36]);
const SPEEDS = [-4, -2, -1, -.5, -.25, .1, .25, .5, 1, 2, 4];
addEventListener('keydown', e => { if (!REPLAY.on || document.getElementById('askbox') || (typeof RECAP !== 'undefined' && RECAP.chain)) return; const tag = e.target && e.target.tagName; if ((tag === 'INPUT' && e.target.type === 'text') || tag === 'SELECT' || tag === 'TEXTAREA') { if (e.code === 'Escape') e.target.blur(); return; }
  STUDIO.keys.add(e.code); if (!STUDIO_KEYS.has(e.code) && !e.code.startsWith('Shift') && !e.code.startsWith('Control')) { e.stopImmediatePropagation(); return; }
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat && !e.code.startsWith('Arrow') && !e.code.startsWith('Page') && e.code !== 'Comma' && e.code !== 'Period') return;
  const c = e.code, sh = e.shiftKey, R = REPLAY;
  if (STUDIO.waitKey) { const i = KEYS36.indexOf(c); if (i >= 0) { const cam = camById(STUDIO.waitKey), slot = STUDIO.bank * 36 + i, other = STUDIO.cams.find(x => x.slot === slot); if (other && other !== cam) other.slot = cam.slot; cam.slot = slot; studioDirty(); } STUDIO.waitKey = null; studioDraw(); return; }
  const ki = KEYS36.indexOf(c);
  if (ki >= 0 && sh && ki <= 9) { const cam = camById(STUDIO.active); if (cam && cam.type === 'cluster') { if (ki === 9) camCut(cam.id, -1); else if (ki < cam.subs.length) camCut(cam.id, ki); } return; }
  if (ki >= 0) { const cam = STUDIO.cams.find(x => x.slot === STUDIO.bank * 36 + ki); if (cam && cam.group === 'trackside') studioCutTrackside(); else if (cam && (cam.group === 'headon' || cam.group === 'crowd' || cam.group === 'straight' || cam.group === 'drone' || cam.group === 'panner')) { const G = STUDIO.cams.filter(c => c.group === cam.group), i = G.findIndex(c => c.id === STUDIO.active); camCut(G[(i + 1) % G.length].id); } else if (cam) camCut(cam.id); return; }
  if (c === 'Space') R.playing = !R.playing; else if (c === 'Comma' || c === 'Period') { R.playing = false; R.t = clamp(R.t + (c === 'Period' ? 1 : -1) / 60, 0, recDur(R.rec)); }
  else if (c === 'Minus' || c === 'Equal') { let i = SPEEDS.findIndex(s => s >= R.speed - 1e-6); if (i < 0) i = SPEEDS.length - 1; R.speed = SPEEDS[clamp(i + (c === 'Equal' ? (SPEEDS[i] > R.speed + 1e-6 ? 0 : 1) : -1), 0, SPEEDS.length - 1)]; R.playing = true; }
  else if (c === 'Home') R.t = 0; else if (c === 'End') R.t = recDur(R.rec); else if (c === 'Tab') { STUDIO.bank = (STUDIO.bank + 1) % Math.max(1, Math.ceil((Math.max(0, ...STUDIO.cams.map(x => x.slot)) + 1) / 36) + 1); }
  else if (c === 'Enter') bcRecord(!STUDIO.recBc); else if (c === 'Backquote') STUDIO.mode = STUDIO.mode === 'program' ? 'live' : 'program';
  else if (c === 'Escape') { replayStop(); return; } else if (c === 'Backslash') STUDIO.showUI = !STUDIO.showUI; else if (c === 'Delete') cutDelete(); else if (c === 'Insert') cutInsert();
  else if (c === 'BracketLeft' || c === 'BracketRight') { const v = onAir(R.t); if (v) { const L = v.cam.type === 'cluster' && v.k >= 0 ? v.cam.subs[v.k].lens : v.cam.lens; L.fov = clamp(L.fov * (c === 'BracketRight' ? .85 : 1.18), 1, 120); studioDirty(); } }
  else if (c === 'Slash') STUDIO.fine = !STUDIO.fine; else if (c === 'Quote') slowToggle();
  studioDraw(); }, true);
addEventListener('keyup', e => { STUDIO.keys.delete(e.code); if (REPLAY.on) e.stopImmediatePropagation(); }, true);
addEventListener('blur', () => STUDIO.keys.clear());
addEventListener('pointerdown', e => { if (!REPLAY.on || e.target.id !== 'cv') return; STUDIO.drag = [e.clientX, e.clientY]; e.stopImmediatePropagation(); }, true);
addEventListener('pointermove', e => { if (!REPLAY.on || !STUDIO.drag) return; const dx = e.clientX - STUDIO.drag[0], dy = e.clientY - STUDIO.drag[1]; STUDIO.drag = [e.clientX, e.clientY]; STUDIO.mdx = (STUDIO.mdx || 0) + dx * .9; STUDIO.mdy = (STUDIO.mdy || 0) - dy * .9; e.stopImmediatePropagation(); }, true);
addEventListener('pointerup', e => { if (!REPLAY.on || !STUDIO.drag) return; STUDIO.drag = null; e.stopImmediatePropagation(); }, true);
addEventListener('wheel', e => { if (!REPLAY.on || e.target.id !== 'cv') return; const v = onAir(REPLAY.t); if (v) { const L = v.cam.type === 'cluster' && v.k >= 0 ? v.cam.subs[v.k].lens : v.cam.lens; L.fov = clamp(L.fov * (e.deltaY > 0 ? 1.08 : .93), 1, 120); studioDirty(); } e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, passive: false });

/* ---------- the panels ---------- */
const getP = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o), setP = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
function studioUI() { if (STUDIO.ui) { STUDIO.ui.root.style.display = ''; return; }
  const css = document.createElement('style'); css.textContent = `body.replaying #ui > :not(#msg), body.replaying #camang, body.replaying #rallyhud, body.replaying #rallyboard, body.replaying #rallystart, body.replaying #quickbtns, body.replaying #racemenuback, body.replaying #aitele, body.replaying #paceedit, body.replaying #replaybtn { display: none !important }
  #studio { position: fixed; inset: 0; z-index: 30; pointer-events: none; font: 12px ui-monospace, Menlo, Consolas, monospace; color: #f2ead8 }
  #studio .sxpn { pointer-events: auto; background: rgba(10,12,16,.84); border: 1px solid rgba(255,255,255,.12); border-radius: 8px; box-sizing: border-box }
  #studio button { font: inherit; color: inherit; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.22); border-radius: 6px; padding: 3px 7px; cursor: pointer; margin: 1px }
  #studio button.on { background: rgba(255,226,74,.22); border-color: #ffe24a } #studio button.rec { background: #b3121e; border-color: #ff5a5a }
  #studio .sxtop { position: absolute; left: 6px; right: 6px; top: 6px; padding: 4px 8px; display: flex; flex-wrap: wrap; gap: 4px; align-items: center }
  #studio .sxtop b { color: #ffe24a } #studio .tc { min-width: 120px; text-align: center }
  #studio .sxbank { position: absolute; left: 6px; top: 50px; width: 214px; max-height: calc(100% - 170px); overflow: auto; padding: 6px }
  #studio .sxbank .cam { display: flex; gap: 6px; align-items: center; padding: 3px 4px; border-radius: 5px; cursor: pointer } #studio .sxbank .cam.on { background: rgba(255,226,74,.2) }
  #studio .kc { display: inline-block; min-width: 18px; text-align: center; background: #f2ead8; color: #111; border-radius: 3px; font-weight: 700; padding: 0 3px }
  #studio .sxinsp { position: absolute; right: 6px; top: 50px; width: 300px; max-height: calc(100% - 170px); overflow: auto; padding: 6px }
  #studio .sxinsp h4 { margin: 8px 0 3px; color: #ffe24a; font-size: 12px; letter-spacing: .05em } #studio .sxinsp .r { display: flex; align-items: center; gap: 6px; margin: 2px 0 } #studio .sxinsp .r > span:first-child { width: 92px; opacity: .8; flex: none }
  #studio input[type=range] { flex: 1; min-width: 60px } #studio input[type=text], #studio select { font: inherit; background: #1b1f26; color: inherit; border: 1px solid rgba(255,255,255,.25); border-radius: 4px; flex: 1; min-width: 0 }
  #studio .vv { width: 44px; text-align: right; opacity: .9 }
  #studio .sxtl { position: absolute; left: 6px; right: 6px; bottom: 6px; padding: 5px 8px } #studio .sxtl canvas { width: 100%; height: 58px; display: block; cursor: pointer }
  #studio .sxstand { position: absolute; left: 228px; top: 50px; padding: 4px 8px; font-size: 12px; line-height: 1.45 } #studio .hint { opacity: .65; font-size: 11px }
  #studio.hid .sxpn:not(.sxtop) { display: none } #studio.hid .sxtop > :not(.keep) { display: none }`;
  document.head.append(css);
  const root = document.createElement('div'); root.id = 'studio'; document.body.append(root);
  const mk = (cls, parent) => { const d = document.createElement('div'); d.className = cls; (parent || root).append(d); return d; };
  STUDIO.ui = { root, top: mk('sxpn sxtop'), bank: mk('sxpn sxbank'), insp: mk('sxpn sxinsp'), stand: mk('sxpn sxstand'), tl: mk('sxpn sxtl') };
  const cv = document.createElement('canvas'); STUDIO.ui.tl.append(cv); STUDIO.ui.cv = cv; STUDIO.ui.tlb = document.createElement('div'); STUDIO.ui.tl.append(STUDIO.ui.tlb);
  let drag = null; const tAt = x => { const r = cv.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1) * recDur(REPLAY.rec); }, xAt = t => t / Math.max(.001, recDur(REPLAY.rec)) * cv.getBoundingClientRect().width;
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; cv.setPointerCapture(e.pointerId);
    if (y > 20) { const i = STUDIO.cuts.findIndex(c => Math.abs(xAt(c.t) - x) < 6); if (i >= 0) { STUDIO.selCut = i; drag = { cut: STUDIO.cuts[i] }; studioDraw(); return; }
      let k = -1; STUDIO.cuts.forEach((c, j) => { if (xAt(c.t) <= x) k = j; }); STUDIO.selCut = k; }
    if (STUDIO.recBc) bcRecord(false); drag = { seek: true }; REPLAY.t = tAt(e.clientX); studioDraw(); });
  cv.addEventListener('pointermove', e => { if (!drag) return; if (drag.seek) { REPLAY.t = tAt(e.clientX); return; } const C = STUDIO.cuts, i = C.indexOf(drag.cut), lo = i > 0 ? C[i - 1].t + .05 : 0, hi = i < C.length - 1 ? C[i + 1].t - .05 : recDur(REPLAY.rec); drag.cut.t = clamp(tAt(e.clientX), lo, hi); studioDirty(); });
  cv.addEventListener('pointerup', () => { drag = null; studioDraw(); });
  cv.addEventListener('dblclick', e => { if (STUDIO.selCut >= 0) { const c = STUDIO.cuts[STUDIO.selCut]; c.cam = STUDIO.active; c.sub = STUDIO.sub; studioDirty(); studioDraw(); } }); }
function btn(p, label, fn, cls, title) { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; if (title) b.title = title; b.onclick = e => { fn(e); studioDraw(); }; p.append(b); return b; }
function fmtTime(t) { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }
function studioDraw() { if (!STUDIO.ui || !REPLAY.on) return; const U = STUDIO.ui, R = REPLAY, rec = R.rec; U.root.classList.toggle('hid', !STUDIO.showUI);
  /* the transport bar */
  U.top.textContent = ''; const tb = (l, f, c, t) => btn(U.top, l, f, c, t);
  const ttl = document.createElement('b'); ttl.textContent = 'REPLAY STUDIO'; ttl.className = 'keep'; U.top.append(ttl);
  tb('⏮', () => R.t = 0, '', 'Start (Home)'); tb('◀︎|', () => { R.playing = false; R.t = Math.max(0, R.t - 1 / 60); }, '', 'Back one frame ( , )');
  tb(R.playing ? '❚❚' : '▶', () => R.playing = !R.playing, 'keep', 'Play / pause (Space)'); tb('|▶︎', () => { R.playing = false; R.t = Math.min(recDur(rec), R.t + 1 / 60); }, '', 'Forward one frame ( . )');
  const tc = document.createElement('span'); tc.className = 'tc keep'; tc.id = 'stc'; U.top.append(tc);
  tb('−', () => { const e = new KeyboardEvent('keydown', { code: 'Minus' }); dispatchEvent(e); }, '', 'Slower / reverse ( - )'); const sp = document.createElement('span'); sp.id = 'sspd'; U.top.append(sp); tb('+', () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'Equal' })); }, '', 'Faster ( = )');
  tb(STUDIO.slowOn ? 'SLOW-MO ON (\')' : 'Slow-mo (\')', () => slowToggle(), STUDIO.slowOn ? 'on keep' : 'keep', 'Slow everything down now; while recording the broadcast, the slow-down goes onto the timeline');
  { const ss = document.createElement('select'); ss.className = 'keep'; ss.title = 'How slow the slow-mo key goes'; for (const [v, n] of SPD_OPTS.filter(x => x[0] < 1)) { const o = document.createElement('option'); o.value = v; o.textContent = n; ss.append(o); } ss.value = STUDIO.slowSpd; ss.style.flex = 'none'; ss.onchange = () => { STUDIO.slowSpd = +ss.value; studioDirty(); }; U.top.append(ss);
    const se = document.createElement('select'); se.className = 'keep'; se.title = 'How the slow-mo key goes in and out'; for (const [v, n] of EASE_OPTS) { const o = document.createElement('option'); o.value = v; o.textContent = n; se.append(o); } se.value = STUDIO.slowEase; se.style.flex = 'none'; se.onchange = () => { STUDIO.slowEase = +se.value; studioDirty(); }; U.top.append(se); }
  tb('Loop', () => R.loop = !R.loop, R.loop ? 'on' : ''); tb(STUDIO.recBc ? '● REC broadcast' : '● Record broadcast', () => bcRecord(!STUDIO.recBc), STUDIO.recBc ? 'rec keep' : 'keep', 'Record your cuts onto the broadcast (Enter)');
  tb(STUDIO.mode === 'program' ? 'Program (edit plays)' : 'Live (you cut)', () => STUDIO.mode = STUDIO.mode === 'program' ? 'live' : 'program', STUDIO.mode === 'program' ? 'on keep' : 'keep', 'Program plays the edited broadcast; Live is you switching (` key)');
  tb('💾 Save race', () => studioSaveRace(), 'keep', 'Keep this race in the browser to come back and edit; find it in the menu under Saved races'); tb('Download race file', () => studioDownloadRace()); tb('Open race file', () => studioLoadRace()); tb('Save project', () => studioSaveProject()); tb('Open project', () => studioOpenProject());
  tb('Hide panels (\\)', () => STUDIO.showUI = !STUDIO.showUI, 'keep'); tb('Copy this camera for Claude', () => { const c = camById(STUDIO.active); if (!c) return; const t = 'Camera settings: ' + JSON.stringify(Object.assign({}, c, { id: undefined, slot: undefined, _t0: undefined })); try { navigator.clipboard.writeText(t); } catch (e) { } say('Copied the settings for ' + c.name + ': paste them to Claude', 4); }, 'keep'); tb('Exit (Esc)', () => replayStop(), 'keep');
  { const h = U.top.offsetHeight + 12 + 'px'; U.bank.style.top = U.insp.style.top = U.stand.style.top = h; const bh = U.tl.offsetHeight + U.top.offsetHeight + 30 + 'px'; U.bank.style.maxHeight = U.insp.style.maxHeight = 'calc(100% - ' + bh + ')'; }
  /* the camera bank */
  U.bank.textContent = ''; const bh = document.createElement('div'); bh.innerHTML = `<b style="color:#ffe24a">Cameras</b> · bank ${STUDIO.bank + 1} <span class="hint">(Tab: next bank)</span>`; U.bank.append(bh);
  for (const c of studioBankCams()) { const d = document.createElement('div'), on = c.id === (onAir(R.t) || {}).cam?.id; d.className = 'cam' + (on ? ' on' : ''); d.innerHTML = `<span class="kc">${KEYLAB[c.slot % 36]}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${c.name.replace(/</g, '&lt;')}</span>${c.locked ? '🔒' : ''}`; d.title = (CAM_TYPES.find(x => x[0] === c.type) || [0, ''])[1]; d.onclick = () => camCut(c.id); U.bank.append(d); }
  const nb = document.createElement('div'); nb.style.marginTop = '6px'; nb.innerHTML = '<span class="hint">New camera here:</span><br>'; U.bank.append(nb);
  const newCam = type => { const v = STUDIO.view || viewNow(R.t), c = camDefaults(type); if (type === 'tripod' || type === 'tracking') { c.pos = v.pos.slice(); c.yaw = Math.atan2(v.f[2], v.f[0]); c.pitch = Math.asin(clamp(v.f[1], -1, 1)); }
    else if (camIsCar(c)) { c.track.mode = 'manual'; const k = v.subject >= 0 ? v.subject : nearestCar(v.pos, R.t); c.type = 'tripod'; c.pos = v.pos.slice(); c.yaw = Math.atan2(v.f[2], v.f[0]); c.pitch = Math.asin(clamp(v.f[1], -1, 1)); camAnchor(c, k, R.t); c.type = type; c.stab.mode = type === 'gimbal' ? 'gimbal' : 'rigid'; }
    else { c.car = v.subject >= 0 ? v.subject : nearestCar(v.pos, R.t); } camAdd(c); camCut(c.id); };
  for (const [ty, nm] of CAM_TYPES) if (ty !== 'cluster') btn(nb, nm, () => newCam(ty)); btn(nb, 'Cluster ×5', () => camCut(clusterMake(5).id)); btn(nb, 'Cluster ×7', () => camCut(clusterMake(7).id));
  btn(nb, 'Cluster ×…', async () => { const n = clamp(parseInt(await askText('How many lenses in the cluster?', '10')) || 0, 0, 24); if (n) camCut(clusterMake(n).id); });
  const hl = document.createElement('div'); hl.className = 'hint'; hl.style.marginTop = '6px'; hl.innerHTML = 'Keys: 1–0, Q–P, A–L, Z–M cut · Shift+1–9 a cluster lens (Shift+0 auto) · arrows move · Shift+arrows aim · PgUp/PgDn height · Ctrl or / fine · [ ] zoom · drag to aim · wheel zoom · Space play · , . frame · − = speed · Enter record · \' slow-mo · ` program/live · Ins add cut · Del remove cut<br>Pad: left stick move, right stick aim, R1/L1 up/down, A play, Y record, B add cut, X fine, D-pad cameras, triggers scrub'; U.bank.append(hl);
  studioInspector(); studioTimeline(); studioHud(); }
function studioInspector() { const U = STUDIO.ui, R = REPLAY, rec = R.rec, air = onAir(R.t); U.insp.textContent = ''; if (!air) return; const cam = air.cam, sub = cam.type === 'cluster' && air.k >= 0 ? cam.subs[air.k] : null;
  const P = U.insp, sec = t => { const h = document.createElement('h4'); h.textContent = t; P.append(h); }, row = (label) => { const r = document.createElement('div'); r.className = 'r'; const s = document.createElement('span'); s.textContent = label; r.append(s); P.append(r); return r; };
  const ch = () => { studioDirty(); }, carOpts = () => rec.cars.map((c, k) => [k, (k + 1) + ' ' + carName(k)]);
  const num = (o, path, label, a, b, step, fmt, after) => { const r = row(label), i = document.createElement('input'); i.type = 'range'; i.min = a; i.max = b; i.step = step; i.value = getP(o, path); const v = document.createElement('span'); v.className = 'vv'; const sh = () => v.textContent = fmt ? fmt(+i.value) : (+i.value).toFixed(step < 1 ? 2 : 0); sh();
    i.oninput = () => { if (cam.locked) { i.value = getP(o, path); return; } setP(o, path, +i.value); sh(); ch(); if (after) after(); }; r.append(i, v); return i; };
  const sel = (o, path, label, opts, after) => { const r = row(label), s = document.createElement('select'); for (const [v, n] of opts) { const op = document.createElement('option'); op.value = v; op.textContent = n; s.append(op); } s.value = getP(o, path); s.onchange = () => { if (cam.locked) { s.value = getP(o, path); return; } const v = typeof getP(o, path) === 'number' ? +s.value : s.value; setP(o, path, v); ch(); if (after) after(v); studioDraw(); }; r.append(s); return s; };
  const chk = (o, path, label) => { const r = row(label), i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!getP(o, path); i.onchange = () => { if (cam.locked) { i.checked = !!getP(o, path); return; } setP(o, path, i.checked); ch(); studioDraw(); }; r.append(i); return i; };
  sec('ON AIR'); { const r = row('Name'), i = document.createElement('input'); i.type = 'text'; i.value = cam.name; i.onchange = () => { cam.name = i.value; ch(); studioDraw(); }; r.append(i); }
  { const r = row('Key'); const k = document.createElement('span'); k.className = 'kc'; k.textContent = camKey(cam); r.append(k); btn(r, STUDIO.waitKey === cam.id ? 'press a key…' : 'Change', () => STUDIO.waitKey = cam.id); }
  { const r = row('Kind'), s = document.createElement('select'); for (const [v, n] of CAM_TYPES) { const op = document.createElement('option'); op.value = v; op.textContent = n; s.append(op); } s.value = cam.type; s.disabled = cam.type === 'cluster'; s.onchange = () => { if (!cam.locked) camSetType(cam, s.value, R.t); studioDraw(); }; r.append(s); }
  { const r = row(''); btn(r, cam.locked ? '🔒 Locked' : 'Lock', () => { cam.locked = !cam.locked; ch(); }, cam.locked ? 'on' : ''); btn(r, 'Copy', () => { const c = JSON.parse(JSON.stringify(cam)); c.id = STUDIO.nextId++; camAdd(c, cam.name + ' copy'); camCut(c.id); });
    btn(r, 'Delete', () => { if (STUDIO.cams.length < 2) return; STUDIO.cams.splice(STUDIO.cams.indexOf(cam), 1); STUDIO.cuts = STUDIO.cuts.filter(c => c.cam !== cam.id); STUDIO.active = STUDIO.cams[0].id; ch(); });
    btn(r, '▲', () => { const L = studioBankCams(), i = L.indexOf(cam); if (i > 0) { const s = L[i - 1].slot; L[i - 1].slot = cam.slot; cam.slot = s; ch(); } }, '', 'Earlier in the bank'); btn(r, '▼', () => { const L = studioBankCams(), i = L.indexOf(cam); if (i >= 0 && i < L.length - 1) { const s = L[i + 1].slot; L[i + 1].slot = cam.slot; cam.slot = s; ch(); } }, '', 'Later in the bank'); }
  if (cam.type === 'cluster') { sec('CLUSTER'); sel(cam, 'sel', 'Choosing', [['auto', 'Automatic (best shot)'], ['manual', 'Manual']]);
    { const r = row('Lens'); cam.subs.forEach((s, i) => btn(r, String(i + 1), () => { cam.subIdx = i; camCut(cam.id, i); }, air.k === i ? 'on' : '', s.name + ' → ' + (s.track.mode === 'car' ? carName(s.track.car) : s.track.mode))); btn(r, 'Auto', () => camCut(cam.id, -1), STUDIO.sub < 0 ? 'on' : ''); }
    { const r = row(''); btn(r, 'Each lens on a different truck', () => { cam.subs.forEach((s, i) => { s.track.mode = 'car'; s.track.car = i % rec.n; }); ch(); }); }
    { const r = row(''); btn(r, '+ lens', () => { const s = JSON.parse(JSON.stringify(cam.subs[cam.subs.length - 1] || camDefaults('sub'))); s.pos = V.add(s.pos, [.6, 0, 0]); s.name = 'Lens ' + (cam.subs.length + 1); cam.subs.push(s); ch(); }); btn(r, '− lens', () => { if (cam.subs.length > 1) cam.subs.pop(); ch(); }); }
    chk(cam, 'adjustSub', 'Move one lens'); { const r = row(''); const h = document.createElement('span'); h.className = 'hint'; h.textContent = cam.adjustSub ? 'The controls move only the lens on screen' : 'The controls move the whole stand'; r.append(h); }
    { const r = row(''); btn(r, 'Put the auto cuts on the broadcast', () => { const a = clusterAuto(cam); STUDIO.cuts = STUDIO.cuts.filter(c => c.cam !== cam.id); for (const [t, i] of a) STUDIO.cuts.push({ t, cam: cam.id, sub: i }); STUDIO.cuts.sort((x, y) => x.t - y.t); STUDIO.mode = 'program'; ch(); say(a.length + ' cuts from the auto-director are now on the timeline, to edit.', 3); }); } }
  const T = sub || cam;
  if (sub) { sec('THIS LENS · ' + sub.name); }
  if (!sub && cam.type === 'drone') { sec('DRONE'); sel(cam, 'drone.mode', 'Move', [['rise', 'Rise (pan up)'], ['rotate', 'Rotate (circle the truck)'], ['acro', 'Sweep (swoops in, then circles)']]); sel(cam, 'car', 'Truck', carOpts()); }
  if (!sub && (camIsCar(cam) || cam.type === 'chase' || cam.type === 'orbit')) { sec('MOUNT'); sel(cam, 'car', 'Truck', carOpts()); }
  if (!sub && cam.type === 'eject') { sec('EJECTION'); sel(cam, 'car', 'Watches', [[-1, 'Any truck'], ...carOpts()]); }
  if (!sub && camIsCar(cam)) { sel(cam, 'stab.mode', 'Steadying', STAB_MODES); if (cam.stab.mode === 'partial') num(cam, 'stab.amt', 'Absorbs', 0, 1, .05, v => Math.round(v * 100) + '%'); if (cam.stab.mode === 'gimbal') num(cam, 'stab.resp', 'Follow time', 0, 2, .05, v => v.toFixed(2) + 's');
    { const r = row('Arm'); const s = document.createElement('span'); s.className = 'hint'; s.textContent = V.len(cam.pos).toFixed(1) + ' m (' + (V.len(cam.pos) * 3.281).toFixed(0) + ' ft) from the truck'; r.append(s); } }
  if (!sub && cam.type !== 'cluster') { sec('ANCHOR'); { const r = row('Selected truck'), s = document.createElement('select'); for (const [v, n] of carOpts()) { const op = document.createElement('option'); op.value = v; op.textContent = n; s.append(op); } s.value = STUDIO.selCar; s.onchange = () => STUDIO.selCar = +s.value; r.append(s); }
    { const r = row(''); btn(r, 'To nearest truck', () => !cam.locked && camAnchor(cam, nearestCar((STUDIO.view || {}).pos || [0, 0, 0], R.t), R.t)); btn(r, 'To selected truck', () => !cam.locked && camAnchor(cam, STUDIO.selCar, R.t)); btn(r, 'To the world', () => !cam.locked && camAnchor(cam, -1, R.t)); }
    { const r = row('Presets'); btn(r, 'Save this mounting', () => presetSave(cam)); }
    if (STUDIO.presets.length) { const r = row(''), s = document.createElement('select'); STUDIO.presets.forEach((p, i) => { const op = document.createElement('option'); op.value = i; op.textContent = p.name; s.append(op); }); r.append(s); btn(r, 'On every truck', () => presetApplyAll(STUDIO.presets[+s.value])); } }
  if (!sub && cam.type === 'chase') { sec('CHASE'); num(cam, 'chase.dist', 'Distance', .5, 60, .1, v => v.toFixed(1) + 'm'); num(cam, 'chase.height', 'Height', -1, 30, .1, v => v.toFixed(1) + 'm'); num(cam, 'chase.side', 'Offset', -20, 20, .1, v => v.toFixed(1) + 'm');
    num(cam, 'chase.lagPos', 'Move lag', 0, 3, .05, v => v.toFixed(2) + 's'); num(cam, 'chase.lagRot', 'Turn lag', 0, 3, .05, v => v.toFixed(2) + 's'); num(cam, 'chase.smooth', 'Smoothing', 0, 2, .05, v => v.toFixed(2) + 's'); }
  if (!sub && cam.type === 'orbit') { sec('ORBIT'); num(cam, 'orbit.r', 'Radius', 1, 80, .1, v => v.toFixed(1) + 'm'); num(cam, 'orbit.h', 'Height', -1, 40, .1, v => v.toFixed(1) + 'm'); num(cam, 'orbit.speed', 'Speed', 0, 180, 1, v => v + '°/s'); sel(cam, 'orbit.dir', 'Direction', [[1, 'Anticlockwise'], [-1, 'Clockwise']]); num(cam, 'orbit.phase', 'Start angle', -360, 360, 1, v => v + '°'); }
  if (cam.type !== 'orbit' && cam.type !== 'chase' && cam.type !== 'eject') { sec('TRACKING'); sel(T, 'track.mode', 'Follows', TRACK_MODES, v => { if (v !== 'manual' && !sub && cam.type === 'tripod') cam.type = 'tracking'; if (v === 'manual' && !sub && cam.type === 'tracking') cam.type = 'tripod'; });
    if (T.track.mode === 'car') sel(T, 'track.car', 'Truck', carOpts()); }
  if (T.track && (T.track.offYaw || T.track.offPitch)) { const r = row('Framing'); btn(r, 'Re-centre', () => { T.track.offYaw = T.track.offPitch = 0; ch(); }); }
  sec('LENS'); num(T, 'lens.zoom', 'Slow zoom (degrees a second: + widens, − tightens)', -15, 15, .25, v => (+v).toFixed(2));
  num(T, 'lens.fov', 'Focal length', 1, 120, .5, v => Math.round(12 / Math.tan(v * Math.PI / 360)) + 'mm', null).oninput = function () { setP(T, 'lens.fov', +this.value); this.nextSibling.textContent = Math.round(12 / Math.tan(this.value * Math.PI / 360)) + 'mm'; ch(); };
  chk(T, 'lens.dof', 'Depth of field'); if (T.lens.dof) { num(T, 'lens.dofAmt', 'Blur', 0, 3, .05); sel(T, 'lens.focusMode', 'Focus on', [['tracked', 'The truck it follows'], ['nearest', 'The nearest truck'], ['manual', 'A set distance']]); if (T.lens.focusMode === 'manual') num(T, 'lens.focusDist', 'Distance', 1, 400, .5, v => v.toFixed(1) + 'm'); num(T, 'lens.focusSpeed', 'Focus pull', 0, 3, .05, v => v.toFixed(2) + 's'); }
  sec('SHAKE AND BLUR'); chk(T, 'fx.shake', 'Shake'); if (T.fx.shake) { num(T, 'fx.shakeAmt', 'Intensity', 0, 4, .05); num(T, 'fx.shakeSens', 'Sensitivity', 0, 4, .05); }
  chk(T, 'fx.blur', 'Motion blur'); if (T.fx.blur) { num(T, 'fx.blurAmt', 'Intensity', 0, 3, .05); num(T, 'fx.shutter', 'Shutter', 10, 360, 5, v => v + '°'); }
  if (camIsCar(T)) { sec('DIRT ON THE LENS'); chk(T, 'fx.lens', 'Dirt and water on the lens'); if (T.fx.lens) num(T, 'fx.lensAmt', 'Amount', 0, 3, .05); }
  sec('GROUND'); num(cam, 'ground.clear', 'Clearance', .05, 3, .05, v => v.toFixed(2) + 'm'); num(cam, 'ground.recover', 'Recovery', .1, 4, .05, v => v.toFixed(2) + 's');
  sec('CONTROLS'); num(STUDIO, 'moveSpd', 'Move speed', .2, 60, .1, v => v.toFixed(1) + 'm/s'); num(STUDIO, 'rotSpd', 'Turn speed', 2, 180, 1, v => v + '°/s'); chk(STUDIO, 'fine', 'Fine (×0.1)');
  sel(STUDIO, 'dofQ', 'DOF quality', [[12, 'Low'], [24, 'Medium'], [40, 'High']]); chk(STUDIO, 'standings', 'Race order'); }
function studioTimeline() { const U = STUDIO.ui; U.tlb.textContent = ''; const b = (l, f, c, t) => btn(U.tlb, l, f, c, t);
  b('Add cut here (Ins)', cutInsert); b('Remove cut (Del)', cutDelete, '', 'Remove the selected cut'); b('Cut uses on-air camera', () => { if (STUDIO.selCut >= 0) { const c = STUDIO.cuts[STUDIO.selCut]; c.cam = STUDIO.active; c.sub = STUDIO.sub; studioDirty(); } }, '', 'Or double-click the cut');
  b('Clear all cuts', async () => { if (await askYes('Remove every cut from the broadcast?')) { STUDIO.cuts = []; STUDIO.selCut = -1; studioDirty(); studioDraw(); } });
  if (STUDIO.selCut >= 0 && STUDIO.cuts[STUDIO.selCut]) { const c = STUDIO.cuts[STUDIO.selCut], lab = document.createElement('span'); lab.textContent = '  This cut plays at '; U.tlb.append(lab);
    const sp = document.createElement('select');
    for (const [v, n] of SPD_OPTS) { const o = document.createElement('option'); o.value = v; o.textContent = n; sp.append(o); } sp.value = cutSpeed(c); sp.style.flex = 'none';
    sp.onchange = () => { c.spd = +sp.value === 1 ? undefined : +sp.value; studioDirty(); studioDraw(); }; U.tlb.append(sp);
    const ep = document.createElement('select'); for (const [v, n] of EASE_OPTS) { const o = document.createElement('option'); o.value = v; o.textContent = n; ep.append(o); } ep.value = cutEase(c); ep.style.flex = 'none'; ep.title = 'Into and out of this cut\'s speed: a hard snap or a ramp';
    ep.onchange = () => { c.ease = +ep.value; studioDirty(); }; U.tlb.append(ep); }
  const h = document.createElement('span'); h.className = 'hint'; h.textContent = '  Click the strip to jump · drag a cut line to move it · the original race recording is never changed'; U.tlb.append(h); }
function studioHud() { const U = STUDIO.ui; if (!U || !REPLAY.on) return; const R = REPLAY, rec = R.rec, D = recDur(rec), cv = U.cv;
  const tc = document.getElementById('stc'); if (tc) tc.textContent = fmtTime(R.t) + ' / ' + fmtTime(D); const sp = document.getElementById('sspd'); if (sp) { const k = Math.abs(R.speed) * (STUDIO.rate || 1); sp.textContent = (R.speed < 0 ? '◀ ' : '') + (Math.round(k * 100) / 100) + '×' + (Math.abs((STUDIO.rate || 1) - 1) > .01 ? ' slow-mo' : ''); }
  /* the timeline: a ruler, the cuts as coloured blocks, the playhead */
  const w = Math.max(50, cv.clientWidth), h = 58; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); const X = t => t / Math.max(.001, D) * w;
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, w, 18); g.fillStyle = '#c8bfa8'; g.font = '10px monospace'; const step = D > 240 ? 30 : D > 90 ? 10 : 5;
  for (let s = 0; s <= D; s += step) { g.fillRect(X(s), 12, 1, 6); g.fillText(fmtTime(s).replace(/\.\d+$/, ''), X(s) + 2, 10); }
  const C = STUDIO.cuts, col = id => `hsl(${(id * 67) % 360},55%,45%)`;
  g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, 22, w, 34);
  C.forEach((c, i) => { const x0 = X(c.t), x1 = i < C.length - 1 ? X(C[i + 1].t) : w, cam = camById(c.cam); g.fillStyle = cam ? col(cam.id) : '#555'; g.fillRect(x0, 22, x1 - x0, 34); g.fillStyle = i === STUDIO.selCut ? '#ffe24a' : 'rgba(0,0,0,.6)'; g.fillRect(x0, 22, i === STUDIO.selCut ? 3 : 1, 34);
    const sv2 = cutSpeed(c); if (sv2 < 1) { g.fillStyle = 'rgba(255,255,255,.16)'; for (let xx = x0 - 34; xx < x1; xx += 8) { g.beginPath(); g.moveTo(Math.max(x0, xx), 56); g.lineTo(Math.max(x0, Math.min(x1, xx + 34)), 22); g.lineTo(Math.max(x0, Math.min(x1, xx + 37)), 22); g.lineTo(Math.max(x0, xx + 3), 56); g.fill(); } }
    g.fillStyle = '#fff'; if (x1 - x0 > 30) g.fillText((sv2 !== 1 ? '⏱ ' + spdLabel(sv2) + ' · ' : '') + (cam ? camKey(cam) + ' ' + cam.name : '?') + (c.sub >= 0 ? ' · lens ' + (c.sub + 1) : ''), x0 + 4, 42, x1 - x0 - 6); });
  if (STUDIO.recBc && STUDIO.recBuf) { g.fillStyle = 'rgba(255,40,40,.5)'; g.fillRect(X(STUDIO.recBuf.t0), 22, X(R.t) - X(STUDIO.recBuf.t0), 34); }
  g.fillStyle = '#ffe24a'; g.fillRect(X(R.t) - 1, 0, 2, h);
  /* the running order, as at this moment of the race */
  if (STUDIO.standings && STUDIO.showUI) { const s = recStandings(rec, R.t), air = onAir(R.t); U.stand.style.display = ''; U.stand.innerHTML = '<b style="color:#ffe24a">ORDER</b><br>' + s.map((k, i) => `${i + 1}. ${rec.cars[k].name}${STUDIO.view && STUDIO.view.subject === k ? ' ◀' : ''}`).join('<br>') + (air ? `<br><span class="hint">on air: ${camKey(air.cam)} ${air.cam.name}${air.k >= 0 ? ' · lens ' + (air.k + 1) : ''}</span>` : ''); }
  else U.stand.style.display = 'none';
  if (STUDIO.lastAir !== (onAir(R.t) || {}).cam) { STUDIO.lastAir = (onAir(R.t) || {}).cam; studioDraw(); } }
setInterval(() => { const el = document.getElementById('cambug'); if (el && !REPLAY.on) el.style.display = 'none'; }, 250);   /* the camera bug goes when the replay does */
