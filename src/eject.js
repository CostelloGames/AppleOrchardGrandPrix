/* ===== ejection: roll a truck over (about a roll and a half) and its driver flies out; he lands with a splat, X-eyed, and tumbles to a stop =====
   He leaves through the driver's window on a thrown arc (the truck's own speed, plus up and out), arms and legs flailing, screaming. A camera
   rides the arc just ahead of his face, looking back at him, so he comes up at you with his little body trailing behind. He lands, sits a
   moment, and the truck is put back on the course with him in it. The flight is a plain arc from where and how he left, so it is written
   into the race recording as one small event and plays back exactly the same in the replay studio. Switch: Settings > Graphics. */
const EJ = { cur: null, cool: 0, G: -8.5 };
function ejOn() { return S.raceEject !== false && RACE.newTruck; }
/* where an ejected driver is at `now` (same clock as ev.t0): his hips, his heading, and whether he is flying, landed or done */
function ejAt(ev, now) { const dt = now - ev.t0; if (dt < 0) return null;
  if (ev.tl === undefined) { let t = 0; for (; t < 6; t += 1 / 120) { const y = ev.p0[1] + ev.v0[1] * t + .5 * EJ.G * t * t, x = ev.p0[0] + ev.v0[0] * t, z = ev.p0[2] + ev.v0[2] * t; if (t > .25 && y < groundH(x, z) + .3) break; } ev.tl = t; }
  const ft = Math.min(dt, ev.tl), p = [ev.p0[0] + ev.v0[0] * ft, ev.p0[1] + ev.v0[1] * ft + .5 * EJ.G * ft * ft, ev.p0[2] + ev.v0[2] * ft], v = [ev.v0[0], ev.v0[1] + EJ.G * ft, ev.v0[2]];
  if (dt <= ev.tl) return { st: 'fly', p, v, dt, ev };
  /* he hits the ground, bounces and tumbles on along it, limp, slowing to a stop */
  const lt = dt - ev.tl, vh = Math.hypot(v[0], v[2]), hd = vh > .1 ? [v[0] / vh, 0, v[2] / vh] : [1, 0, 0], tau = .5, d = Math.min(vh, 16) * tau * (1 - Math.exp(-Math.min(lt, 2.6) / tau));
  const q = [p[0] + hd[0] * d, 0, p[2] + hd[2] * d]; q[1] = groundH(q[0], q[2]) + .3 + Math.abs(Math.sin(lt * Math.PI / .32)) * .75 * Math.exp(-lt * 2.6);
  const vq = V.mul(hd, Math.min(vh, 16) * Math.exp(-lt / tau)); if (lt <= 2.6) return { st: 'land', p: q, v: vq, dt, ev, lt, roll: d }; return { st: 'done', p: q, v: vq, dt, ev, lt, roll: d }; }
/* which ejection, if any, is going on for truck k at time t of a recording */
function ejOfRec(rec, k, t, pas) { if (!rec || !rec.ej) return null; for (const ev of rec.ej) if (ev.k === k && !ev.pas === !pas) { const a = ejAt(ev, t); if (a && a.st !== 'done') return a; } return null; }
/* the ejection for truck k now, live or in the replay */
function ejNow(k, pas) { if (REPLAY.on) return ejOfRec(REPLAY.rec, k, REPLAY.t, pas); return ejLive(k, pas); }
/* the camera that rides the arc: ahead of him along his flight, a little above, looking back at his face */
function ejCamPose(a) { const head = V.add(a.p, [0, .3, 0]); let vh = V.norm(a.v); if (a.st === 'land') vh = V.norm([a.v[0], 0, a.v[2]]);
  let u = V.sub([0, 1, 0], V.mul(vh, vh[1])); u = V.len(u) < .05 ? [1, 0, 0] : V.norm(u); const side = V.norm(V.cross(vh, u));
  const k = a.st === 'land' ? smooth(clamp((a.dt - a.ev.tl) / .8, 0, 1)) : 0, wob = Math.sin(a.dt * 7) * .12;
  const pos = V.add(head, V.add(V.add(V.mul(vh, 1.7 + .6 * k), V.mul(u, .85 + .9 * k)), V.mul(side, .35 + wob)));   /* on the ground it stays close enough to see his face */
  const f = V.norm(V.sub(head, pos)); let uw = V.sub([0, 1, 0], V.mul(f, f[1])); if (V.len(uw) < .3) uw = V.sub(u, V.mul(f, V.dot(u, f))); uw = V.norm(uw);
  return { pos, at: head, up: V.norm(V.add(uw, V.mul(side, wob * .3))) }; }

/* Dirt: the colour of the ground right where he lands (grass soil, road dirt, mud, rock dust, water), from the map's own colours */
function groundCol(p) { const gt = groundType(p[0], p[2]), h = groundH(p[0], p[2]); if (SCEN.wat && h < SCEN.wat[0] - .05) return sprayCols(0); return sprayCols(gt === 3 ? 0 : gt === 2 ? 1 : gt === 1 ? 2 : (gt === 0 || gt === 4) ? 3 : 4); }
function splatCols(p) { const m = S.raceSplat || 'Dirt'; if (m === 'Snow') return [[244, 248, 255], [212, 226, 244], [255, 255, 255]]; if (m === 'Blood') return [[196, 12, 22], [140, 6, 14], [230, 40, 40]];
  const c = p ? groundCol(p) : sprayCols(3); return [c, c.map(v => v * .8), c.map(v => Math.min(255, v * 1.2))]; }
/* what he ends up covered in: the same stuff, worked out once from where he lands */
function ejCoat(ev) { if (ev.coat && ev.coatM === S.raceSplat) return ev.coat; ejAt(ev, ev.t0); const t = ev.tl, p = [ev.p0[0] + ev.v0[0] * t, 0, ev.p0[2] + ev.v0[2] * t]; ev.coatM = S.raceSplat; return ev.coat = splatCols(p)[1]; }
function splat(p, v, n, big) { if (S.raceSpray === false || typeof SPR === 'undefined') return; const cols = splatCols(p);
  for (let k = 0; k < n; k++) { const i = SPR.n < SPR.max ? SPR.n++ : Math.floor(Math.random() * SPR.max),   /* when the tyre dust has filled every slot, the splat takes some of them */ o = i * 3, a = Math.random() * 6.283, s = (.6 + Math.random()) * (big ? 4.2 : 1.6), c = cols[k % 3];
    SPR.p[o] = p[0] + Math.cos(a) * .25; SPR.p[o + 1] = p[1] - .15; SPR.p[o + 2] = p[2] + Math.sin(a) * .25;
    SPR.v[o] = Math.cos(a) * s + v[0] * .35; SPR.v[o + 1] = (big ? 3.5 : 1.6) + Math.random() * (big ? 4.5 : 1.8); SPR.v[o + 2] = Math.sin(a) * s + v[2] * .35;
    SPR.age[i] = 0; SPR.life[i] = (big ? 1.1 : .6) + Math.random() * .5; SPR.size[i] = (big ? .38 : .2) + Math.random() * (big ? .5 : .2); SPR.kind[i] = 1; SPR.rgb[o] = c[0]; SPR.rgb[o + 1] = c[1]; SPR.rgb[o + 2] = c[2]; } }
function ejSplats(ev) { const a = ejAt(ev, TIME); if (!a || a.st !== 'land') return; if (!ev.splat) { ev.splat = 1; splat(a.p, a.v, 70, true); try { auNoiseHit(120, 1, .9, .55 * sv('vol'), 'lowpass'); } catch (e) { } return; }
  const b = Math.floor(a.lt / .32); if (b > (ev.bn || 0) && a.lt < 1.8) { ev.bn = b; splat(a.p, a.v, 10, false); } }
/* in a replay: the splats of every recorded ejection whose landing (or a bounce after it) falls between replay times a and b */
function ejRecSplats(rec, a, b) { for (const ev of (rec && rec.ej) || []) { ejAt(ev, ev.t0); const L = ev.t0 + ev.tl;
  for (let n = 0; n <= 5; n++) { const tb = L + n * .32 + 1e-4; if (tb > a && tb <= b) { const s = ejAt(ev, tb); if (s) splat(s.p, s.v, n ? 10 : 70, !n); } } } }
/* ---- live: every truck is watched; a driver goes out only after the truck has really rolled (or flipped end over end) about
   a roll and a half without settling back on its wheels. A hard knock or a spin is not enough. ---- */
EJ.live = []; EJ.rs = new Map(); EJ.coolK = new Map();
function ejCars() { return [TRUCK, ...AIS]; }
function ejLive(k, pas) { for (const ev of EJ.live) if (ev.k === k && !ev.pas === !pas) { const a = ejAt(ev, TIME); if (a && a.st !== 'done') return a; } return null; }
function ejStart(k, T) { const B = T.body, rec = REC.cur, q = B.q, o = V.sub(B.x, Q.rot(q, B.com)), seat = V.add(o, Q.rot(q, [-.12, 1.43, -.36]));
  const out = B.dirW([0, 0, -1]), v0 = V.add(V.add(V.mul(B.v, .7), V.mul(out, 4.5)), [0, 7.5 + Math.min(4, V.len(B.w)), 0]);
  const ev = { k, t0: TIME, p0: seat, v0, skin: k === 0 ? rtSkinOf(true, 0) : rtSkinOf(false, k - 1) }; EJ.live.push(ev); if (k === 0) EJ.cur = ev;
  if (rec) { rec.ej = rec.ej || []; rec.ej.push({ k, t0: TIME - rec.T0, p0: seat, v0, skin: ev.skin }); }
  /* the old pickup's passenger goes too: out of her own side, a little slower and lower, so the two land apart */
  if (ev.skin === 18) { const ps = V.add(o, Q.rot(q, [-.12, 1.43, .36])), pv = V.add(V.add(V.mul(B.v, .6), V.mul(B.dirW([0, 0, 1]), 4)), [0, 6.5 + Math.min(4, V.len(B.w)), 0]);
    EJ.live.push({ k, t0: TIME, p0: ps, v0: pv, skin: 18, pas: 1 }); if (rec) rec.ej.push({ k, t0: TIME - rec.T0, p0: ps, v0: pv, skin: 18, pas: 1 }); }
  const near = V.len(V.sub(seat, CAM.pos)) < 45; try { if (near) auNoiseHit(200, 1, 1.4, .5 * sv('vol'), 'bandpass'); } catch (e) { }
  if (typeof announce === 'function') announce(k === 0 ? 'Ejected!' : ((AIS[k - 1] && AIS[k - 1].name) || 'A truck') + ': driver ejected!'); }
function ejTick(dt) { if (!ejOn() || !TRUCK.body || S.pause || (typeof MENU !== 'undefined' && MENU.open) || DRIVE.plane || DRIVE.hoe) return;
  /* finished flights: the truck goes back on the course with its driver */
  for (const ev of EJ.live) ejSplats(ev);
  EJ.live = EJ.live.filter(ev => { const a = ejAt(ev, TIME); if (a && a.st !== 'done') return true; if (ev.pas) return false; EJ.coolK.set(ev.k, TIME + 2.5); EJ.rs.delete(ev.k);
    if (ev.k === 0) { EJ.cur = null; resetTruck(); } else { const A = AIS[ev.k - 1]; if (A) { A.ejected = false; aiReset(A); } } return false; });
  if (RALLY.race && RALLY.race.st === 'count') return; const need = Math.max(.25, +(S.raceEjectRolls ?? 1.5)) * 2 * Math.PI;
  ejCars().forEach((T, k) => { const B = T.body; if (!B || ejLive(k) || (EJ.coolK.get(k) || 0) > TIME) return; let st = EJ.rs.get(k); if (!st) EJ.rs.set(k, st = { roll: 0, calm: 0 });
    /* how far the truck has turned over, in any direction (sideways, end over end, or a diagonal tumble): the angle its roof swings through */
    const up = B.dirW([0, 1, 0]), on = (T.wheels || []).filter(w => w.contact).length, upright = up[1] > .8 && on >= 3;
    if (!upright) st.roll += V.len(V.cross(B.w, up)) * dt;
    if (upright) { st.calm += dt; if (st.calm > .5) st.roll = 0; } else st.calm = 0;
    if (st.roll >= need) { if (k > 0 && AIS[k - 1]) AIS[k - 1].ejected = true; ejStart(k, T); } }); }
/* an AI truck whose driver is out is not put back by its own "I'm upside down" rule until he has landed */
{ const o = aiReset; aiReset = function (A) { if (A && A.ejected) return; return o(A); }; }
{ const o = updateCamera; updateCamera = function (dt) { if (REPLAY.on) return o(dt); try { ejTick(dt); } catch (e) { console.warn('eject', e); } o(dt);
    if (EJ.cur && S.raceEjectCam !== false) { const a = ejAt(EJ.cur, TIME); if (a && a.st !== 'done') { const c = ejCamPose(a); CAM.pos = c.pos; CAM.at = c.at; CAM.up = c.up; CAM.fov = 64; } } }; }

/* ---- drawing the flier: the same pixel driver on a taller card (room for legs), head-first along his flight, facing the camera ---- */
function ejMesh() { if (EJ.mesh) return EJ.mesh; const b = MB(), v = [[-12, -8], [12, -8], [12, 13], [-12, 13]].map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return EJ.mesh = mbFinish(b); }
/* he starts near upright and turns slowly in front of the camera: each flight its own start tilt, speed and direction (worked out from the
   event, so the replay matches); on landing he rights himself */
function ejSpin(a) { const ev = a.ev, h1 = hash1(ev.t0 * 7.31 + ev.k * 3.7 + (ev.pas ? 5.3 : 0)), h2 = hash1(ev.t0 * 3.17 + ev.k * 1.9 + (ev.pas ? 2.9 : 0)), a0 = (h1 - .5) * 1.1, w = (h2 < .5 ? -1 : 1) * (.9 + 1.4 * Math.abs(h2 - .5) * 2);
  if (a.st === 'fly') return a0 + w * a.dt; const at = a0 + w * ev.tl, lt = a.dt - ev.tl, s = w < 0 ? -1 : 1, roll = at + s * 7 * .55 * (1 - Math.exp(-lt / .55));
  const lie = Math.round((at + s * 7 * .55 - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; return roll + (lie - roll) * smooth(clamp((lt - 1) / .6, 0, 1)); }
/* on the ground, with the Deluxe art: the owner's whole-body sprites. While he is still sliding he goes through the 8-frame roll (one frame per
   ~15 cm he travels, so a fast landing rolls him over and over); once he stops he lies in one of the 7 landed poses, picked per ejection */
function ejBodyMesh() { if (EJ.bmesh) return EJ.bmesh; const b = MB(), v = [[-20, -2], [20, -2], [20, 38], [-20, 38]].map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return EJ.bmesh = mbFinish(b); }
function ejDrawBody(gl, U, draw, a, k) { const ev = a.ev, row = ev.pas ? 20 : clamp(ev.skin ?? 0, 0, 19), sp = V.len(a.v);
  const col = sp > .7 ? 30 + Math.floor(a.roll / .15) % 8 : 23 + Math.floor(hash1(ev.t0 * 5.77 + ev.k * 2.3 + (ev.pas ? 4.1 : 0)) * 7) % 7;
  if (!drvDeluxeSet(gl, U, row, col)) return false; const g = [a.p[0], a.p[1] - .3, a.p[2]], cam = CAM.pos, N0 = V.sub(cam, g); N0[1] = Math.max(N0[1], 0); let N = V.len(N0) < .01 ? [0, 0, 1] : V.norm(N0);
  let Up = V.norm(V.sub([0, 1, 0], V.mul(N, N[1]))); if (!(V.len(Up) > .1)) Up = [0, 1, 0]; const R = V.norm(V.cross(Up, N)), s = .04;
  const fl = sp > .7 ? (V.dot(a.v, R) < 0 ? 1 : -1) : (hash1(ev.t0 * 2.1 + ev.k) < .5 ? 1 : -1);   /* rolling: head first the way he goes; lying: either way round */
  const M = [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N[0], N[1], N[2], 0, g[0], g[1], g[2], 1];
  rtPaint(gl, U, null, k === 0, k - 1); gl.uniform4f(U.uDrvA, 0, 1, 1, 4); gl.uniform4f(U.uDrvB, fl, 0, 0, 0); gl.uniform4f(U.uDrvC, 0, 1, 0, 0);
  if (U.uDrvD) { const c = ejCoat(ev); gl.uniform4f(U.uDrvD, c[0] / 255, c[1] / 255, c[2] / 255, clamp(.25 + a.lt * .25, 0, .5)); }
  draw(ejBodyMesh(), U, M); gl.uniform4f(U.uDrvT, 0, 0, 0, 0); if (U.uDrvD) gl.uniform4f(U.uDrvD, 0, 0, 0, 0); lkPaintOff(gl, U); return true; }
function ejDraw(gl, U, draw, a, k) { if (!U.uDrvA) return; if (a.st === 'land' && ejDrawBody(gl, U, draw, a, k)) return; const cam = CAM.pos, hip = a.p, N = V.norm(V.sub(cam, hip));
  let U0 = V.sub([0, 1, 0], V.mul(N, N[1])); if (V.len(U0) < .05) U0 = V.sub(CAM.up || [0, 0, 1], V.mul(N, V.dot(CAM.up || [0, 0, 1], N))); U0 = V.norm(U0); const R0 = V.norm(V.cross(U0, N)), an = ejSpin(a);
  const Up = V.norm(V.add(V.mul(U0, Math.cos(an)), V.mul(R0, Math.sin(an)))), R = V.norm(V.cross(Up, N)), s = .04;
  const M = [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N[0], N[1], N[2], 0, hip[0], hip[1], hip[2], 1];
  rtPaint(gl, U, null, k === 0, k - 1); const ph = a.dt * (a.st === 'fly' ? 13 : 3);
  gl.uniform4f(U.uDrvA, 0, 1, 1, a.st === 'fly' ? 2 : 3); gl.uniform4f(U.uDrvB, Math.sin(ph), Math.sin(ph * 1.37 + 1), 0, 0); gl.uniform4f(U.uDrvC, 0, 1, 0, 0); drvDeluxeSet(gl, U, a.ev.pas ? 20 : clamp(a.ev.skin ?? 0, 0, 19), a.st === 'fly' ? 6 : 0);
  if (U.uDrvD) { const c = ejCoat(a.ev), amt = a.st === 'land' ? clamp(.25 + a.lt * .25, 0, .5) : 0; gl.uniform4f(U.uDrvD, c[0] / 255, c[1] / 255, c[2] / 255, amt); }
  draw(ejMesh(), U, M); if (U.uDrvT) gl.uniform4f(U.uDrvT, 0, 0, 0, 0); if (U.uDrvD) gl.uniform4f(U.uDrvD, 0, 0, 0, 0); lkPaintOff(gl, U); }
{ const o = drawPlane; drawPlane = function (gl, U, draw) { o(gl, U, draw); if (!ejOn()) return; try { const L = REPLAY.on ? (REPLAY.rec.ej || []) : EJ.live, now = REPLAY.on ? REPLAY.t : TIME; for (const ev of L) { const a = ejAt(ev, now); if (a && a.st !== 'done' && V.len(V.sub(a.p, CAM.pos)) < 140) ejDraw(gl, U, draw, a, ev.k); } } catch (e) { console.warn('eject draw', e); } }; }
/* the seat is empty while he is out */
{ const o = drvDraw; drvDraw = function (gl, U, draw, T, k, mp, q, noDriver) { DRV_NOPAS = ejOn() && !!ejNow(k, 1); try { return o(gl, U, draw, T, k, mp, q, noDriver || (ejOn() && !!ejNow(k))); } finally { DRV_NOPAS = false; } }; }
