/* ===== ejection: spin or roll the truck hard enough and the driver flies out =====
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
  if (dt <= ev.tl) return { st: 'fly', p, v, dt, ev }; if (dt <= ev.tl + 1.4) { p[1] = groundH(p[0], p[2]) + .3; return { st: 'land', p, v, dt, ev }; } return { st: 'done', p, v, dt, ev }; }
/* which ejection, if any, is going on for truck k at time t of a recording */
function ejOfRec(rec, k, t) { if (!rec || !rec.ej) return null; for (const ev of rec.ej) if (ev.k === k) { const a = ejAt(ev, t); if (a && a.st !== 'done') return a; } return null; }
/* the ejection for truck k now, live or in the replay */
function ejNow(k) { if (REPLAY.on) return ejOfRec(REPLAY.rec, k, REPLAY.t); if (EJ.cur && EJ.cur.k === k) { const a = ejAt(EJ.cur, TIME); return a && a.st !== 'done' ? a : null; } return null; }
/* the camera that rides the arc: ahead of him along his flight, a little above, looking back at his face */
function ejCamPose(a) { const head = V.add(a.p, [0, .3, 0]); let vh = V.norm(a.v); if (a.st === 'land') vh = V.norm([a.v[0], 0, a.v[2]]);
  let u = V.sub([0, 1, 0], V.mul(vh, vh[1])); u = V.len(u) < .05 ? [1, 0, 0] : V.norm(u); const side = V.norm(V.cross(vh, u));
  const k = a.st === 'land' ? smooth(clamp((a.dt - a.ev.tl) / .8, 0, 1)) : 0, wob = Math.sin(a.dt * 7) * .12;
  const pos = V.add(head, V.add(V.add(V.mul(vh, 1.7 + 2.3 * k), V.mul(u, .85 + 1.4 * k)), V.mul(side, .35 + wob)));
  return { pos, at: head, up: V.norm(V.add(u, V.mul(side, wob * .5))) }; }

/* ---- live: watch the player's truck, throw him out, run the shot, put the truck back ---- */
function ejStart(k, T) { const B = T.body, rec = REC.cur, q = B.q, o = V.sub(B.x, Q.rot(q, B.com)), seat = V.add(o, Q.rot(q, [-.12, 1.43, -.36]));
  const out = B.dirW([0, 0, -1]), up = [0, 1, 0], v0 = V.add(V.add(V.mul(B.v, .7), V.mul(out, 4.5)), V.mul(up, 7.5 + Math.min(4, V.len(B.w))));
  const ev = { k, t0: TIME, p0: seat, v0, skin: k === 0 ? rtSkinOf(true, 0) : rtSkinOf(false, k - 1) }; EJ.cur = ev;
  if (rec) { rec.ej = rec.ej || []; rec.ej.push({ k, t0: TIME - rec.T0, p0: seat, v0, skin: ev.skin }); }
  try { auNoiseHit(200, 1, 1.4, .5 * sv('vol'), 'bandpass'); } catch (e) { } if (typeof announce === 'function') announce('Ejected!'); }
function ejTick(dt) { if (!ejOn() || !TRUCK.body || S.pause || (typeof MENU !== 'undefined' && MENU.open) || DRIVE.plane || DRIVE.hoe) return; EJ.cool = Math.max(0, EJ.cool - dt);
  if (EJ.cur) { const a = ejAt(EJ.cur, TIME); if (!a || a.st === 'done') { EJ.cur = null; EJ.cool = 2.5; resetTruck(); } return; }
  if (EJ.cool > 0 || (RALLY.race && RALLY.race.st === 'count')) return; const B = TRUCK.body, up = B.dirW([0, 1, 0]), yawR = V.dot(B.w, up), roll = V.len(V.sub(B.w, V.mul(up, yawR)));
  const th = (+(S.raceEjectAt ?? 100)) / 100; if ((roll > 3.4 * th && up[1] < .6) || Math.abs(yawR) > 5 * th) ejStart(0, TRUCK); }
{ const o = updateCamera; updateCamera = function (dt) { if (REPLAY.on) return o(dt); try { ejTick(dt); } catch (e) { console.warn('eject', e); } o(dt);
    if (EJ.cur && S.raceEjectCam !== false) { const a = ejAt(EJ.cur, TIME); if (a && a.st !== 'done') { const c = ejCamPose(a); CAM.pos = c.pos; CAM.at = c.at; CAM.up = c.up; CAM.fov = 64; } } }; }

/* ---- drawing the flier: the same pixel driver on a taller card (room for legs), head-first along his flight, facing the camera ---- */
function ejMesh() { if (EJ.mesh) return EJ.mesh; const b = MB(), v = [[-12, -8], [12, -8], [12, 13], [-12, 13]].map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return EJ.mesh = mbFinish(b); }
function ejDraw(gl, U, draw, a, k) { if (!U.uDrvA) return; const cam = CAM.pos, hip = a.p, N = V.norm(V.sub(cam, hip)); let vh = a.st === 'land' ? [0, 1, 0] : V.norm(a.v);
  let Up = V.sub(vh, V.mul(N, V.dot(vh, N))); if (V.len(Up) < .05) Up = V.sub([0, 1, 0], V.mul(N, N[1])); Up = V.norm(Up); const R = V.norm(V.cross(Up, N)), s = .04;
  const M = [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N[0], N[1], N[2], 0, hip[0], hip[1], hip[2], 1];
  rtPaint(gl, U, null, k === 0, k - 1); const ph = a.dt * (a.st === 'fly' ? 13 : 3);
  gl.uniform4f(U.uDrvA, 0, 1, 1, a.st === 'fly' ? 2 : 3); gl.uniform4f(U.uDrvB, Math.sin(ph), Math.sin(ph * 1.37 + 1), 0, 0); gl.uniform4f(U.uDrvC, 0, 1, 0, 0); drvDeluxeSet(gl, U, clamp(a.ev.skin ?? 0, 0, 19), a.st === 'fly' ? 6 : 2); draw(ejMesh(), U, M); if (U.uDrvT) gl.uniform4f(U.uDrvT, 0, 0, 0, 0); lkPaintOff(gl, U); }
{ const o = drawPlane; drawPlane = function (gl, U, draw) { o(gl, U, draw); if (!ejOn()) return; try { const n = REPLAY.on ? REPLAY.rec.n : 1 + AIS.length; for (let k = 0; k < n; k++) { const a = ejNow(k); if (a) ejDraw(gl, U, draw, a, k); } } catch (e) { console.warn('eject draw', e); } }; }
/* the seat is empty while he is out */
{ const o = drvDraw; drvDraw = function (gl, U, draw, T, k, mp, q, noDriver) { return o(gl, U, draw, T, k, mp, q, noDriver || (ejOn() && !!ejNow(k))); }; }
