/* ===== habits: drivers crack a soda or light up on the straights, and toss it out the window =====
   The owner's frames (act_data.js) are drawn exactly like the Deluxe faces: the same cab cell, the right hand off the wheel (the game's
   own wheel and left hand stay). Now and then on a straight, with nobody close, a driver works through one: soda (reach, can up, crack it,
   drink, "ahh" with the can out the window, hand back) or cigarette (cigarette up, light it, smoke, blow, another drag, flick it, hand back).
   The can and the butt fly out of the window with the truck's speed, tumble, bounce and roll in the road; the butt sparks when it lands.
   In the race-day film some of the drivers' close-ups are one of these. Your own custom driver has no frames for it yet (the Deluxe drivers do).
   Switch: Settings > "Drivers' habits (soda, cigarettes)" (raceHabits). */
const ACT = { tex: null, img: null, st: [], props: [], mesh: {} };
const ACT_SEQ = [[.5, .45, .55, 1.4, 1, .5], [.6, .8, 1.1, 1.2, 1.1, .6, .5]], ACT_TOSS = [[4, .55], [5, .3]];   /* [frame, seconds into it] when it leaves the hand */
function actTex(gl) { if (ACT.tex) return ACT.tex; if (!ACT.img) { ACT.img = new Image(); ACT.img.src = ACT_PNG; } if (!ACT.img.complete || !ACT.img.naturalWidth) return null;
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ACT.img);
  for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
  gl.activeTexture(gl.TEXTURE0); return ACT.tex = t; }
/* face codes 2000+column carry an action frame; the Deluxe setter draws them from this sheet */
{ const d1 = drvDeluxeSet; drvDeluxeSet = function (gl, U, row, face) { if (face < 2000 || row > 19 || row < 0) return d1(gl, U, row, face < 2000 ? face : 0); if (!U.uDrvT || S.raceDeluxe === false) return d1(gl, U, row, 0); const t = actTex(gl); if (!t) return d1(gl, U, row, 0);
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U.uDrvTex, 9); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.uDrvT, 1, row, face - 2000, 0); return true; }; }
function actFrame(a) { const seq = ACT_SEQ[a.kind]; let t = a.t; for (let f = 0; f < seq.length; f++) { if (t < seq[f]) return f; t -= seq[f]; } return -1; }
function actFace(k) { const a = ACT.st[k]; if (!a || a.kind < 0) return 0; const f = actFrame(a); return f < 0 ? 0 : 2000 + (a.kind ? 6 : 0) + f; }
function actCars() { const out = [{ k: 0, T: TRUCK, row: typeof drvMyRow === 'function' ? drvMyRow() : rtSkinOf(true, 0) }]; if (typeof AIS !== 'undefined') AIS.forEach((A, i) => out.push({ k: i + 1, T: A, row: rtSkinOf(false, i) })); return out; }
function actStart(k, kind) { ACT.st[k] = { kind, t: 0, tossed: false, next: 25 + Math.random() * 40 }; }
function actTick(dt) { if (!(dt > 0)) return; const R = typeof RALLY !== 'undefined' ? RALLY.race : null, on = S.raceHabits !== false && R && !(typeof REPLAY !== 'undefined' && REPLAY.on);
  for (const c of actCars()) { const B = c.T.body; if (!B) continue; let a = ACT.st[c.k]; if (!a) a = ACT.st[c.k] = { kind: -1, t: 0, next: 8 + Math.random() * 30 };
    if (a.kind >= 0) { a.t += dt; const f = actFrame(a);
      if (!a.tossed && f >= 0) { const [tf, ts] = ACT_TOSS[a.kind]; let t0 = 0; for (let q = 0; q < tf; q++) t0 += ACT_SEQ[a.kind][q]; if (a.t > t0 + ts) { a.tossed = true; actToss(B, a.kind); } }
      if (f < 0) { a.kind = -1; a.t = 0; } continue; }
    if (!on || R.st !== 'run' || c.row > 19 || c.row < 0) continue; a.next -= dt; if (a.next > 0) continue;
    /* only when it's calm: moving, all wheels down, a straight ahead, nobody alongside */
    const spd = Math.abs(c.T.speed || 0), down = (c.T.wheels || []).every(w => w.contact), P = RALLY.path, M = P.length, d = rallyDir(), i = c.T === TRUCK ? (R.idx || 0) : (c.T.idx || 0);
    let kmax = 0; for (let q = 2; q < 30; q += 3) kmax = Math.max(kmax, Math.abs(P[(i + d * q + M * 4) % M].k || 0)); const close = actCars().some(o => o.k !== c.k && o.T.body && V.len(V.sub(o.T.body.x, B.x)) < 10);
    if (spd > 7 && down && kmax < 1 / 120 && !close) actStart(c.k, Math.random() < .5 ? 0 : 1); else a.next = 2; } }
/* out of the driver's window */
function actToss(B, kind) { const com = B.com || [0, 0, 0], p = B.toW(V.sub([-.05, 1.55, -.95], com)), side = B.dirW([0, 0, -1]), up = B.dirW([0, 1, 0]);
  const v = V.add(V.add(V.mul(B.v, .95), V.mul(side, 2.2 + Math.random() * 1.2)), V.mul(up, 1.4 + Math.random()));
  ACT.props.push({ kind, p, v, ax: V.norm([Math.random() - .5, Math.random() - .5, Math.random() - .5]), ang: 0, spin: 8 + Math.random() * 10, life: kind ? 6 : 14, t: 0, rest: false, spark: 0 }); if (ACT.props.length > 30) ACT.props.shift(); }
function actProps(dt) { if (!(dt > 0)) return; for (const o of ACT.props) { o.t += dt; if (o.spark > 0) o.spark -= dt; if (o.rest) continue; o.v[1] -= 9.81 * dt; o.p = V.add(o.p, V.mul(o.v, dt)); o.ang += o.spin * dt;
    const g = groundH(o.p[0], o.p[2], o.p[1]); if (o.p[1] < g + .04) { o.p[1] = g + .04; if (o.v[1] < -1.2) { if (o.kind === 1 && !o.hit) o.spark = .35; o.hit = true; try { if (typeof AU !== 'undefined' && AU.ctx && V.len(V.sub(CAM.pos, o.p)) < 30) auNoiseHit(o.kind ? 2600 : 1500, 6, .06, .03); } catch (e) { } }
      o.v[1] = -o.v[1] * .35; o.v[0] *= .7; o.v[2] *= .7; o.spin *= .6; if (Math.hypot(o.v[0], o.v[2]) < .3 && Math.abs(o.v[1]) < .5) o.rest = true; } }
  ACT.props = ACT.props.filter(o => o.t < o.life); }
function actMeshes() { if (ACT.mesh.can) return ACT.mesh; const can = MB(); mbBox(can, [0, 0, 0], [.033, .06, .033], [220, 30, 36], 10); mbBox(can, [0, .012, 0], [.0335, .014, .0335], [250, 250, 248], 10); mbBox(can, [0, .061, 0], [.028, .003, .028], [190, 192, 198], 10);
  const butt = MB(); mbBox(butt, [0, 0, 0], [.03, .007, .007], [244, 240, 230], 10); mbBox(butt, [.033, 0, 0], [.006, .0075, .0075], [255, 120, 30], 39); mbBox(butt, [-.025, 0, 0], [.01, .0072, .0072], [214, 150, 80], 10);
  const sp = MB(); for (let q = 0; q < 6; q++) { const a = q * 1.047; mbBox(sp, [Math.cos(a) * .08, .03 + (q % 2) * .04, Math.sin(a) * .08], [.012, .012, .012], [255, 190, 60], 39); }
  ACT.mesh = { can: mbFinish(can), butt: mbFinish(butt), spark: mbFinish(sp) }; return ACT.mesh; }
{ const o = drawPlane; drawPlane = function (gl, U, draw) { o(gl, U, draw); if (!ACT.props.length) return; try { const m = actMeshes();
    for (const p of ACT.props) { const q = Q.axis(p.ax, p.ang); draw(p.kind ? m.butt : m.can, U, M4.trs(p.p, q)); if (p.spark > 0) draw(m.spark, U, M4.trs(p.p, Q.axis([0, 1, 0], p.t * 9))); } } catch (e) { } }; }
/* hooked into the race tick and the per-frame physics-free bits (runs in races, the film before the start, and the opening reel) */
{ const _rt = rallyTick; rallyTick = function (dt) { const r = _rt.apply(this, arguments); try { actTick(dt); actProps(dt); } catch (e) { } return r; }; }
