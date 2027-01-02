/* ===== the drivers, alive in their cabs (High quality) =====
   Each driver is the same little 8-bit character that is painted on the Baseline glass, now standing on a flat card in the driver's seat that
   turns about the truck's up axis to face the camera, and shows the drawing for the side it is seen from: face, three-quarter, profile, three-
   quarter back, back of the head. The cab, dash and glass hide it as they would a real person. Its hands are on a wheel that turns with the real
   steering; its body leans, pitches and bounces, and its head bobbles, on springs driven by the truck's own recorded motion. Faces blink, glance,
   grin, gasp and laugh where the drawing has a face to do it with. Everything is worked out from the recording at the moment shown, so a
   replay shows exactly the same thing at the same moment, forwards, backwards or scrubbed. */
const DRV = { mesh: null, cache: new Map(), tex: null, img: null };
/* the Deluxe sheet as a texture (unit 9), made once the picture has loaded */
function drvTex(gl) { if (DRV.tex) return DRV.tex; if (!DRV.img) { DRV.img = new Image(); DRV.img.src = DELUXE_PNG; } if (!DRV.img.complete || !DRV.img.naturalWidth) return null;
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, DRV.img);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.activeTexture(gl.TEXTURE0); return DRV.tex = t; }
/* bind the sheet and say which character and face to use; returns whether the Deluxe art is on */
function drvDeluxeSet(gl, U, row, face) { const t = S.raceDeluxe !== false && U.uDrvT ? drvTex(gl) : null; if (!U.uDrvT) return false; if (!t) { gl.uniform4f(U.uDrvT, 0, 0, 0, 0); return false; }
  gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U.uDrvTex, 9); gl.activeTexture(gl.TEXTURE0); const band = Math.floor(face / 35), f34 = DRV_NO34 ? -1 : DRV_34(face);   /* the atlas is in bands of 35 columns; w carries the three-quarter frame, if there is one */
  gl.uniform4f(U.uDrvT, 1, row + band * 21, face % 35, f34 >= 0 ? row * 128 + f34 + 1 : 0); return true; }
/* the second Deluxe sheet (flying bodies, torsos), on its own texture so neither sheet grows past 4096 px */
function drvTex2(gl) { if (DRV.tex2) return DRV.tex2; if (typeof DELUXE2_PNG === 'undefined') return null; if (!DRV.img2) { DRV.img2 = new Image(); DRV.img2.src = DELUXE2_PNG; } if (!DRV.img2.complete || !DRV.img2.naturalWidth) return null;
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, DRV.img2);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.activeTexture(gl.TEXTURE0); return DRV.tex2 = t; }
function drvDeluxe2Set(gl, U, row, col) { if (!U.uDrvT || !U.uDrvTex2 || S.raceDeluxe === false) return false; const t = drvTex2(gl); if (!t) return false;
  gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U.uDrvTex2, 10); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.uDrvT, 2, row, col, 0); return true; }
/* a glance at the mirror: his eyes dart up to it for about half a second, every three seconds or so, at uneven times */
function drvDart(t, k) { const n = Math.floor((t + k * 1.3) / 3), ph = (t + k * 1.3) / 3 - n, at = .15 + .55 * hash1(n * 3.7 + k); return ph >= at && ph < at + .15; }
/* the three-quarter drawing of a front face, where the owner's sheets have one (-1 where not: then the front one is squeezed) */
function DRV_34(f) { return f === 0 || f === 70 ? 82 : f >= 7 && f <= 14 ? f + 8 : f >= 38 && f <= 53 ? f + 16 : f >= 71 && f <= 81 ? f + 12 : -1; }
function drvMesh() { if (DRV.mesh) return DRV.mesh; const b = MB(), v = [[-11, -14], [11, -14], [11, 14], [-11, 14]]   /* tall enough for the plain body below the drawing */.map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return DRV.mesh = mbFinish(b); }
/* velocity and rotation only, for the springs: no wheel objects made */
function recVQ(rec, k, t) { const r = recAt(rec, t); if (!r) return null; const [i, j, u] = r, A = rec.frames[i], B = rec.frames[j], o = 1 + k * RF;
  return { v: [A[o + 7] + (B[o + 7] - A[o + 7]) * u, A[o + 8] + (B[o + 8] - A[o + 8]) * u, A[o + 9] + (B[o + 9] - A[o + 9]) * u], q: nlerpQ([A[o + 3], A[o + 4], A[o + 5], A[o + 6]], [B[o + 3], B[o + 4], B[o + 5], B[o + 6]], u) }; }
function recAir(rec, k, i) { const F = rec.frames[i], o = 1 + k * RF + 18; return F[o + 5] === 0 && F[o + RW + 5] === 0 && F[o + 2 * RW + 5] === 0 && F[o + 3 * RW + 5] === 0; }
/* the driver at time t of recording rec: steering, body and head offsets (in the drawing's pixels, in the truck's frame), expression */
function drvState(rec, k, t) { const out = { steer: 0, b: [0, 0, 0], h: [0, 0, 0], ex: 0, blink: 0, glance: 0, face: 0 };
  if (!rec || !rec.frames.length || k >= rec.n) return out; const key = rec.id + ':' + k + ':' + t.toFixed(4), c0 = DRV.cache.get(key); if (c0) return c0;
  const c = recCar(rec, k, t); out.steer = c.steer;
  /* springs: the body on the seat, the head on the body, pushed by the truck's acceleration (worked out over the last 1.6 seconds) */
  const h = 1 / 60, t0 = Math.max(0, t - 1.6), kb = 100, cb = 7, kh = 260, chh = 5.8; let b = [0, 0, 0], bv = [0, 0, 0], hd = [0, 0, 0], hv = [0, 0, 0];
  let prev = recVQ(rec, k, t0);
  for (let tt = t0 + h; tt <= t + 1e-6; tt += h) { const cur = recVQ(rec, k, tt), aw = V.mul(V.sub(cur.v, prev.v), 1 / h), al = Q.rot(Q.inv(cur.q), aw); prev = cur;
    for (let a = 0; a < 3; a++) { const in1 = -clamp(al[a], -60, 60), ab = -kb * b[a] - cb * bv[a] + in1; bv[a] += ab * h; b[a] = clamp(b[a] + bv[a] * h, -.14, .14);
      const ah = -kh * hd[a] - chh * hv[a] - ab * .8; hv[a] += ah * h; hd[a] = clamp(hd[a] + hv[a] * h, -.1, .1); } }
  out.b = [b[0] * 26, b[1] * 22, b[2] * 26]; out.h = [hd[0] * 24, hd[1] * 18, hd[2] * 24];
  /* faces: a gasp in the air or after a knock, a laugh after landing a jump, a grin in a hard corner or out in front */
  const r = recAt(rec, t), i = r[0], F = rec.frames; let air = recAir(rec, k, i), knock = 0, lastAir = -1, airLen = 0;
  for (let j = i; j >= 0 && F[j][0] > t - 2.5; j--) { if (F[j][0] > t - .8) knock = Math.max(knock, F[j][1 + k * RF + 17]); if (recAir(rec, k, j)) { if (lastAir < 0) lastAir = F[j][0]; airLen = lastAir - F[j][0]; } else if (lastAir >= 0) break; }
  const lat = (() => { const a = recVQ(rec, k, t), z = recVQ(rec, k, Math.max(0, t - .4)), aw = V.mul(V.sub(a.v, z.v), 1 / .4); return Q.rot(Q.inv(a.q), aw)[2]; })(), st = recStandings(rec, t);
  if (air || knock > 3) out.ex = 1; else if (lastAir >= 0 && t - lastAir < 1.4 && airLen > .25) out.ex = Math.floor(t * 7) % 2 ? 1 : 2;
  else if (Math.abs(lat) > 6.5 || (st[0] === k && st.length > 1 && hash1(Math.floor(t / 4) + k * 3.1) < .35)) out.ex = 2;
  /* the Deluxe faces: shocked in the air, laughing just after a jump, angry after a knock, panicked upside down, smiling in a hard corner or in front, sad at the back */
  { const up = Q.rot(recVQ(rec, k, t).q, [0, 1, 0])[1], last = st.length > 1 && st[st.length - 1] === k && t > 8 && hash1(Math.floor(t / 5) + k * 1.3) < .5;
    /* the last few seconds: was it upside down (dizzy now), has it been stopped (asleep), is another truck right alongside (squint) */
    let wasOver = false, still = t > 4; for (let j = i; j >= 0 && F[j][0] > t - 4; j -= 3) { const o = 1 + k * RF, f = F[j], q = [f[o + 3], f[o + 4], f[o + 5], f[o + 6]];
      if (F[j][0] > t - 2.5 && Q.rot(q, [0, 1, 0])[1] < .35) wasOver = true; if (Math.abs(f[o + 13]) > .6) still = false; }
    /* what he looks at: a flying driver within 30 m comes first, else the nearest truck within 12 m; eyes to whichever side it is on
       (frame 8 = his right, 9 = his left; anything behind him = 9, as if checking the mirror) */
    let look = 0, rammed = false; { const mc = recCar(rec, k, t), me = mc.p, qi = Q.inv(mc.q), side = p => { const l = Q.rot(qi, V.sub(p, me)); return l[0] < -2 ? (Math.abs(l[2]) < 1.2 ? (V.len(l) < 7 && hash1(Math.floor(t / 2) + k * 3.3) < .5 ? 77 : drvDart(t, k) ? 42 : 0) : l[2] > 0 ? 45 : 44) : l[2] > 0 ? 8 : 9; };   /* right on his tail: sometimes a nervous sweat */   /* behind: the mirror, or over that shoulder */
      var behindHit = false, dazed = false, incoming = false;
      { let kn = 0, tk = 0, big = 0; for (let j = i; j >= 0 && F[j][0] > t - 2.5; j--) { const v = F[j][1 + k * RF + 17]; if (F[j][0] > t - 1.6 && v > kn) { kn = v; tk = F[j][0]; } big = Math.max(big, v); }
        if (kn > 4.5) for (let j = 0; j < rec.n && !rammed; j++) if (j !== k) { const p = recCar(rec, j, t).p; if (V.len(V.sub(p, me)) < 9) { rammed = true; if (Q.rot(qi, V.sub(p, me))[0] < -1 && t - tk < .6) behindHit = true; } }   /* hit from behind: whiplash first */
        if (big > 9 && kn < 9) dazed = true; }   /* a really hard knock a moment ago: stars */
      var mug = 0, closeCall = false; let bd = 30; for (const ev of rec.ej || []) { if (ev.k === k) continue;
        /* someone crashes out near him: a gasp, then he laughs, or taunts if he was right there (he caused it). The only time he mugs */
        { const dt0 = t - ev.t0; if (dt0 >= 0 && dt0 < 2.6 && ev.p0 && V.len(V.sub(ev.p0, me)) < 25) { const near = V.len(V.sub(recCar(rec, ev.k, ev.t0).p, recCar(rec, k, ev.t0).p)) < 8; mug = dt0 < .7 ? 2 : near ? 76 : 3; } } const a = typeof ejAt === 'function' ? ejAt(ev, t) : null; if (a && a.st === 'fly') { const d = V.len(V.sub(a.p, me)); if (d < bd) { bd = d; look = 46; } const lp = ejAt(ev, ev.t0 + ev.tl).p, l = Q.rot(qi, V.sub(lp, me)); if (l[0] > 0 && l[0] < 25 && Math.abs(l[2]) < 4) incoming = true; } }   /* a flier going over: watching; one coming down on the road ahead: INCOMING */
      if (!look) { bd = 22; for (let j = 0; j < rec.n; j++) if (j !== k && !(rec.cars[j].me && rec.race && rec.race.spectate)) { const o = recCar(rec, j, t), p = o.p, d = V.len(V.sub(p, me)); if (d < 3.2 && V.len(V.sub(o.v, mc.v)) > 4) closeCall = true; if (d < bd && (d < 6 || V.len(V.sub(o.v, mc.v)) > 2 || Q.rot(qi, V.sub(p, me))[0] < -2)) { bd = d; look = side(p); } }   /* one going past, right on top of him, or anyone behind: he keeps checking the mirror */ } }
    const spd = Math.abs(recCar(rec, k, t).spd), lead = st[0] === k && st.length > 1, show = hash1(Math.floor(t / 3) + k * 2.3) < .5;
    const fin = F[i][1 + k * RF + 16] > 0, place = st.indexOf(k), st2 = recStandings(rec, Math.max(0, t - 2)), passed = t > 6 && st2.indexOf(k) > place && place >= 0;
    out.face = air ? [12, 77, 2][Math.floor(hash1(k * 3.7 + Math.floor(t / 2)) * 3) % 3] :   /* weightless off a jump: tense, bracing, gulping, sweating */ (lastAir >= 0 && t - lastAir < 1.4 && airLen > .25) ? 3 : behindHit ? 74 : rammed ? 41 : dazed ? 81 : fin ? (place === 0 ? 79 : place >= st.length / 2 ? 80 : 4) : incoming ? 72 : mug ? mug : closeCall ? (hash1(k + Math.floor(t)) < .5 ? 77 : 12) : knock > 3 ? [38, 39, 40][Math.floor(hash1(Math.floor(t * 1.5) + k * 5.1) * 3) % 3] :   /* rammed: yelling at them; any other hit: wince, ouch or furious */ up < .35 ? 6 : (wasOver && up > .6) ? 13 : up < .6 ? 12 : (t < 4 && spd < 1) ? (hash1(k * 7.7) < .5 ? 78 : 12)
      : look ? look : passed ? 75 : out.ex === 2 ? 10 : last ? 1 : still ? 14 : (drvDart(t * .8, k + 3) ? 42 : 0); }   /* racing, not mugging: squinting into hard corners, angry at the back, a quick look in the mirror now and then */
  const ph = (t * .23 + k * .37) % 1; out.blink = ph < .03 && !out.ex ? 1 : 0;
  const win = Math.floor((t + k * 1.7) / 2.7), g = hash1(win * 7.1 + k); if (g < .3 && ((t + k * 1.7) / 2.7) % 1 < .33) out.glance = hash1(g * 13.7) > .5 ? 1 : -1;
  if (!out.face) out.face = out.blink ? 7 : out.glance < 0 ? 8 : out.glance > 0 ? 9 : 0;
  if (DRV.cache.size > 400) DRV.cache.clear(); DRV.cache.set(key, out); return out; }
/* which recording and moment the drivers are drawn from: the replay, or the race being recorded right now */
function drvSource() { if (REPLAY.on) return [REPLAY.rec, REPLAY.t]; if (REC.cur && REC.cur.frames.length) return [REC.cur, TIME - REC.cur.T0]; return [null, 0]; }
/* the girlfriend doesn't react like him: she screams on the jumps, is cross with him when he laughs at a crash, sad when he is gloating,
   sweating while he squints, glancing about while he checks the mirror */
function drvPasFace(f, t) { const M = { 71: 47, 12: 48, 3: 1, 76: 5, 75: 4, 10: 77, 42: (Math.floor(t * 1.3) % 2 ? 8 : 9), 1: 5, 77: 2, 79: 3, 80: 1 }; return M[f] !== undefined ? M[f] : f; }
let DRV_NOPAS = false, DRV_NO34 = false;   /* DRV_NO34: in your own cab, the faces are the front drawings (the owner prefers them there) */   /* set while the passenger is out of the truck */
/* draw one driver (and, in the old pickup, the passenger) in truck T (the player is k = 0, AI truck k-1 is k) */
function drvDraw(gl, U, draw, T, k, mp, q, noDriver) { if (!U.uDrvA) return; const B = T.body, origin = mp, cam = CAM.pos, dCam = camSeenDist(V.len(V.sub(B.x, cam))); if (dCam > 55) return;
  const [rec, t] = drvSource(); let st = dCam < 35 && S.raceDrvAnim !== false ? drvState(rec, k, t) : { steer: rec ? 0 : 0, b: [0, 0, 0], h: [0, 0, 0], ex: 0, blink: 0, glance: 0 };
  /* in the cab, live: when you look round, so does he (behind you = the mirror: eyes to the right as you see him) */
  if (typeof EJ !== 'undefined' && EJ.cut && EJ.cut.k === k && !REPLAY.on) st = Object.assign({}, st, { face: TIME - EJ.cut.t0 < 1.1 ? 2 : 3 });   /* the reaction shot: a gasp, then a laugh */
  if (typeof CINE !== 'undefined' && CINE.on && CINE.face[k] !== undefined) st = Object.assign({}, st, { face: CINE.face[k] }); { const af = typeof actFace === 'function' ? actFace(k) : 0; if (af) st = Object.assign({}, st, { face: af }); }   /* a soda or a cigarette on the go */   /* the race-day film picks their faces */
  if (k === 0 && S.camMode === 'cab' && !REPLAY.on && V.len(V.sub(CAM.pos, TRUCK.body.x)) < 1.6 && rec) { const y = Math.atan2(Math.sin(CAM.oyaw + (CAM.lookBack ? Math.PI : 0)), Math.cos(CAM.oyaw + (CAM.lookBack ? Math.PI : 0)));
    if (Math.abs(y) > .6 && [0, 4, 7, 8, 9, 14, 42, 44, 45].includes(st.face || 0)) { st = Object.assign({}, st, { face: Math.abs(y) > 2.6 ? (drvDart(TIME, 0) ? 42 : st.face) : Math.abs(y) > 1.7 ? (y > 0 ? 44 : 45) : y > 0 ? 9 : 8 }); } }   /* behind you: the mirror; back over a shoulder: that shoulder */
  if (!rec && T.wheels) { const fr = T.wheels.filter(w => w.front); st.steer = fr.length ? clamp(fr.reduce((s, w) => s + (w.steer || 0), 0) / fr.length / .55, -1, 1) : 0; }
  const skin = k === 0 ? drvMyRow() : rtSkinOf(false, k - 1), seats = [[-.12, 1.43, -.36, 0]]; if (skin === 18) seats.push([-.12, 1.43, .36, 1]);
  rtPaint(gl, U, null, k === 0, k - 1);
  for (const [px, py, pz, pas] of seats) { if ((noDriver && !pas) || (pas && DRV_NOPAS)) continue; const pv = [px, py, pz], pw = V.add(origin, Q.rot(q, pv)), cl = Q.rot(Q.inv(q), V.sub(cam, pw)), n = V.norm([cl[0], 0, cl[2]]), Rl = [n[2], 0, -n[0]];
    const ang = Math.atan2(n[2], n[0]) * 180 / Math.PI, a = Math.abs(ang), sec = a < 22.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : a < 157.5 ? 3 : 4;
    const Rw = Q.rot(q, Rl), Uw = Q.rot(q, [0, 1, 0]), Nw = Q.rot(q, n), s = .04, M = [Rw[0] * s, Rw[1] * s, Rw[2] * s, 0, Uw[0] * s, Uw[1] * s, Uw[2] * s, 0, Nw[0], Nw[1], Nw[2], 0, pw[0], pw[1], pw[2], 1];
    const bx = st.b[0] * Rl[0] + st.b[2] * Rl[2], hx = st.h[0] * Rl[0] + st.h[2] * Rl[2], side = sec === 2 ? (cl[2] < 0 ? 1 : -1) : Math.sign(Rl[0]) || 1;
    gl.uniform4f(U.uDrvA, sec, Math.sign(Rl[0]) || 1, side, pas); gl.uniform4f(U.uDrvB, pas ? 0 : st.steer, clamp(bx, -2.6, 2.6), clamp(st.b[1], -1.6, 1.6), clamp(hx, -2, 2));
    gl.uniform4f(U.uDrvC, clamp(st.h[1], -1.4, 1.4), pas ? (st.ex === 1 ? 1 : 0) : st.ex, st.blink, sec <= 1 ? st.glance : 0); drvDeluxeSet(gl, U, pas ? 20 : drvRowC(skin), pas ? drvPasFace(st.face || 0, t) : (st.face || 0)); if (typeof ejBodyCols === 'function') { ejBodyCols(gl, U, pas ? 20 : drvRowC(skin), false); { const r0 = DELUXE_BODY[pas ? 20 : drvRowC(skin)]; gl.uniform4f(U.uDrvE, r0[0][0] / 255, r0[0][1] / 255, r0[0][2] / 255, n[2]); gl.uniform4f(U.uDrvG, r0[2][0] / 255, r0[2][1] / 255, r0[2][2] / 255, n[0]); }   /* where the truck's forward points in the picture, for the wheel */ { const f = st.face || 0, both = [53, 71, 72, 73].includes(f), one = [41, 51, 76, 79, 80].includes(f) || f >= 2000, c = DELUXE_BODY[pas ? 20 : drvRowC(skin)][1];
      gl.uniform4f(U.uDrvF, c[0] / 255, c[1] / 255, c[2] / 255, (S.raceWheelFlat ? 1 : 0) + (both || one ? 2 : 0) + (both ? 4 : 0)); }
      /* the Section 9 torso under him, leaning with the steering */
      if (U.uDrvTorso) { const t2 = S.raceTorso !== false && U.uDrvTex2 ? drvTex2(gl) : null; if (t2) { gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, t2); gl.uniform1i(U.uDrvTex2, 10); gl.activeTexture(gl.TEXTURE0);
          const sv0 = (st.steer ?? 0), lean = sv0 > .35 ? 22 : sv0 < -.35 ? 21 : 20; gl.uniform2f(U.uDrvTorso, lean, pas ? 20 : drvRowC(skin)); if (!pas && skin === 21) gl.uniform2f(U.uDrvTorso, -1, 0); } else gl.uniform2f(U.uDrvTorso, -1, 0); } }   /* faces drawn with a hand up: that hand comes off the wheel */ draw(drvMesh(), U, M); }
  if (U.uDrvT) gl.uniform4f(U.uDrvT, 0, 0, 0, 0); if (U.uDrvTorso) gl.uniform2f(U.uDrvTorso, -1, 0);
  lkPaintOff(gl, U); }
function drvOn() { return !!S.raceHigh && RACE.newTruck && S.raceDrivers !== false; }
/* hooked in after the trucks are drawn */
{ const o = drawPlane; drawPlane = function (gl, U, draw) { o(gl, U, draw); const rearCab = CAM.lookBack && S.camMode === 'cab' && !REPLAY.on && !TRUCK.bike && RACE.newTruck && S.raceDrivers !== false && V.len(V.sub(CAM.pos, TRUCK.body.x)) < 1.6; if (!drvOn() && !rearCab) return; try {
    { const B = TRUCK.body; DRV_NO34 = S.camMode === 'cab' && !REPLAY.on && V.len(V.sub(CAM.pos, TRUCK.body.x)) < 1.6; try { if (!TRUCK.bike) drvDraw(gl, U, draw, TRUCK, 0, truckModelPos(), B.q, DRV_NO34 && !rearCab); } finally { DRV_NO34 = false; } }
    if (!drvOn()) return;
    const lag = PHYS.aiLag || 0; AIS.forEach((A, i) => { const B = A.body, ex = [B.v[0] * lag, B.v[1] * lag, B.v[2] * lag]; gl.uniform1f(U.uCabSlot,A.cabSlot??-1); drvDraw(gl, U, draw, A, i + 1, V.add(V.sub(B.x, Q.rot(B.q, B.com)), ex), B.q); });
  } catch (e) { console.warn('drivers', e); } finally { gl.uniform1f(U.uCabSlot,-1); } }; }
/* switching the animated drivers off brings back the flat painted cut-outs in the High trucks */
if (typeof UI !== 'undefined' && UI.onChange) UI.onChange.push(k => { if (k !== 'raceDrivers' || !MESH.truck || !MESH.truck.sq) return; const T = MESH.truck; T.sq.hi = buildSquareTruck(true); if (T.rl) T.rl.hi = buildRallyTruck(true); if (T.hc) T.hc.hi = buildHatchCar(true); T.body = null; raceQuality(); });
