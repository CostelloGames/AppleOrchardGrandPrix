/* ===== tyre spray: flat-coloured cartoon puffs thrown off the tyres =====
   Mud, dirt, grass clods, dust or water, by what each tyre is on (and by the map look's own colours). A puff starts small at the bottom of the tyre where it
   meets the ground and is flung back along the way the tyre is pointing, so a turn throws it out the other side; more speed and more wheelspin mean more of it.
   In a puddle or the sea the puffs are big and come thick, so they hide the tyres. They are drawn as plain camera-facing octagons into the same picture as the
   trucks, so they get the same cartoon shading and the same bold outline. Switch: Settings > Graphics > Cartoon tyre spray. */
const SPR = { max: 520, n: 0, p: new Float32Array(520 * 3), v: new Float32Array(520 * 3), age: new Float32Array(520), life: new Float32Array(520), size: new Float32Array(520), rgb: new Uint8Array(520 * 3), kind: new Uint8Array(520), t: 0, vao: null };
function sprayCols(kind) { const K = rtMap(), P = K.pal, f = (i, d, m) => (P ? [P[i] * 255, P[i + 1] * 255, P[i + 2] * 255] : d).map(v => Math.min(255, v * (m || 1)));
  if (kind === 0) return f(15, [205, 232, 248], 1).map(v => v + (255 - v) * .55);                 /* water: the map's water colour, much paler */
  if (kind === 1) return f(12, [92, 66, 46], .85);                                               /* mud: the dark of the ruts */
  if (kind === 2) return f(9, [150, 122, 92], .95);                                              /* dirt: the road's own colour */
  if (kind === 3) return f(12, [96, 82, 52], 1);                                                 /* clods thrown from grass: soil under it */
  return f(18, [160, 156, 148], 1); }                                                            /* dust off rock and concrete */
function sprayKindOf(w) { if (S.raceSplash !== false && w.gt === 2 && typeof splashMudWet === 'function' && splashMudWet() && (!w.hub || paintedWater(w.hub[0], w.hub[2]))) return 0; if (w.hub && (w.gt === 1 || w.gt === 0) && typeof wetAt === 'function' && wetAt(w.hub[0], w.hub[2]) > .5) return 0;   /* damp ground: no dust */ if (SCEN.wat && w.hub[1] - .45 < SCEN.wat[0] + .1) return 0; const g = w.gt; return g === 3 ? 0 : g === 2 ? 1 : g === 1 ? 2 : (g === 0 || g === 4) ? 3 : 4; }
function sprayEmit(B, w, spd, dt, near) {
  if (!w.contact || !w.hub) return; const kind = sprayKindOf(w), up = [0, 1, 0], a = Math.abs(spd), slip = Math.min(1, Math.abs(w.slip || 0) / 7 + Math.abs(w.vy || 0) / 5);
  let rate = kind === 0 ? (a > 1.2 && S.raceSplash === false ? 12 + a * 4.5 : 0) : kind === 1 ? (a > .8 ? 8 + a * 3.5 + slip * 36 : 0) : kind === 2 ? (a > 2.5 || slip > .25 ? 3 + a * 1.4 + slip * 30 : 0) : kind === 3 ? (a > 6 ? a * .9 + slip * 20 : slip * 14) : (a > 6 ? a * .7 : 0);
  rate *= near; w._sp = (w._sp || 0) + rate * dt; if (w._sp < 1) return; const fwd = B.dirW([1, 0, 0]), right = B.dirW([0, 0, 1]), st = w.steer || 0, sgn = spd >= 0 ? 1 : -1;
  const fw = V.norm([fwd[0] * Math.cos(st) + right[0] * Math.sin(st), 0, fwd[2] * Math.cos(st) + right[2] * Math.sin(st)]), c = sprayCols(kind);
  while (w._sp >= 1 && SPR.n < SPR.max) { w._sp -= 1; const i = SPR.n++, o = i * 3, r1 = Math.random(), r2 = Math.random(), r3 = Math.random(), big = kind === 0 ? 1 : .55, tone = .84 + Math.random() * .3;
    const px = w.hub[0] + (right[0] * (r1 - .5) * .2) - fw[0] * sgn * .3, py = w.hub[1] - .4 + r2 * .06, pz = w.hub[2] + (right[2] * (r1 - .5) * .2) - fw[2] * sgn * .3;
    const out = -sgn * (a * (kind === 0 ? .32 : .22) + 1.2 + r3 * 1.6), upv = (kind === 0 ? 2 : 1.4) + r2 * (kind === 0 ? 2.2 : 2.2) + a * .08;
    SPR.p[o] = px; SPR.p[o + 1] = py; SPR.p[o + 2] = pz; SPR.v[o] = fw[0] * out + B.v[0] * .55 + right[0] * (r1 - .5) * 1.6; SPR.v[o + 1] = upv + B.v[1] * .4; SPR.v[o + 2] = fw[2] * out + B.v[2] * .55 + right[2] * (r1 - .5) * 1.6;
    SPR.age[i] = 0; SPR.life[i] = (kind === 0 ? .55 : .75) + r3 * .3; SPR.size[i] = (kind === 0 ? .28 : .15) + r2 * (kind === 0 ? .26 : .14) * big; SPR.kind[i] = kind;
    SPR.rgb[o] = Math.min(255, c[0] * tone); SPR.rgb[o + 1] = Math.min(255, c[1] * tone); SPR.rgb[o + 2] = Math.min(255, c[2] * tone); } if (w._sp > 3) w._sp = 0; }
function spraySim(dt) { if (!(dt > 0)) return;
    const cam = CAM.pos, list = [TRUCK]; if (S.opponentMud === true && typeof AIS !== 'undefined' && AIS.length) for (const A of AIS) list.push(A);
    if (S.raceSpray !== false) for (const T of list) { const B = T.body; if (!B || !T.wheels) continue; const d = camSeenDist(Math.hypot(B.x[0] - cam[0], B.x[2] - cam[2])); if (d > 70) continue; const near = T === TRUCK ? 1 : d > 40 ? .3 : .65, fwd = B.dirW([1, 0, 0]), spd = B.v[0] * fwd[0] + B.v[2] * fwd[2];
      for (const w of T.wheels) sprayEmit(B, w, spd, dt, near); }
    for (let i = 0; i < SPR.n; i++) { if (S.raceSpray === false && SPR.kind[i] !== 2) SPR.life[i] = 0; SPR.age[i] += dt; const o = i * 3; if (SPR.age[i] >= SPR.life[i]) { SPR.life[i] = 0; continue; }
      const k = SPR.kind[i]; SPR.v[o + 1] -= 9.8 * (k === 2 ? .28 : k === 0 ? .75 : 1) * dt; const dr = 1 - dt * (k === 0 ? 1.4 : 1.1); SPR.v[o] *= dr; SPR.v[o + 2] *= dr; SPR.p[o] += SPR.v[o] * dt; SPR.p[o + 1] += SPR.v[o + 1] * dt; SPR.p[o + 2] += SPR.v[o + 2] * dt;
      if (SPR.v[o + 1] < 0 && SPR.p[o + 1] < groundH(SPR.p[o], SPR.p[o + 2]) + .03) SPR.life[i] = 0; }
    let w = 0; for (let i = 0; i < SPR.n; i++) if (SPR.life[i] > 0) { if (w !== i) { SPR.p.copyWithin(w * 3, i * 3, i * 3 + 3); SPR.v.copyWithin(w * 3, i * 3, i * 3 + 3); SPR.rgb.copyWithin(w * 3, i * 3, i * 3 + 3); SPR.age[w] = SPR.age[i]; SPR.life[w] = SPR.life[i]; SPR.size[w] = SPR.size[i]; SPR.kind[w] = SPR.kind[i]; } w++; } SPR.n = w; }
/* called once a frame while the objects are drawn: move the puffs, throw new ones, build the little mesh and draw it */
function sprayDraw(gl, U, ID) {
  if (S.raceSpray === false && !SPR.n) return;
  const now = performance.now() / 1000; let dt = S.pause ? 0 : Math.min(.05, SPR.t ? now - SPR.t : .016); SPR.t = now;
  /* in a replay the puffs run on the replay's own clock, so they slow down in slow motion and stop when it is paused; after a jump
     (scrubbing, a cut back in time) the last half second before the new moment is thrown again from the recording, so the dust is already there */
  if (typeof REPLAY !== 'undefined' && REPLAY.on) { const R = REPLAY, d = R.t - (SPR.rt ?? -9); SPR.rt = R.t; dt = 0;
    const ej = (x, y) => { if (typeof ejRecSplats === 'function' && S.raceEject !== false) ejRecSplats(R.rec, x, y); };   /* the ejected driver's landing splat */
    if (d > 0 && d < .25) { dt = Math.min(.05, d); ej(R.t - d, R.t); } else if (d !== 0) { SPR.n = 0; SPR.pre = true; try { for (let s = Math.max(0, R.t - 1.2); s < R.t; s += 1 / 30) { replayApply(R.rec, s); ej(s - 1 / 30, s); spraySim(1 / 30); } } finally { SPR.pre = false; } replayApply(R.rec, R.t); } }
  else SPR.rt = undefined;
  spraySim(dt);
  if (!SPR.n) return;
  if (!SPR.vao) { const NV = SPR.max * 9, idx = new Uint16Array(SPR.max * 24); for (let i = 0; i < SPR.max; i++) for (let k = 0; k < 8; k++) { const q = i * 24 + k * 3; idx[q] = i * 9; idx[q + 1] = i * 9 + 1 + k; idx[q + 2] = i * 9 + 1 + (k + 1) % 8; }
    SPR.vao = gl.createVertexArray(); gl.bindVertexArray(SPR.vao); SPR.bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, SPR.bp); gl.bufferData(gl.ARRAY_BUFFER, NV * 12, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    SPR.bc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, SPR.bc); gl.bufferData(gl.ARRAY_BUFFER, NV * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    const bu = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bu); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(NV * 2).fill(.999), gl.STATIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); SPR.pos = new Float32Array(NV * 3); SPR.col = new Uint8Array(NV * 4); }
  const fc = V.norm(V.sub(CAM.at, CAM.pos)), rc = V.norm(V.cross(fc, [0, 1, 0])), uc = V.cross(rc, fc), P = SPR.pos, C = SPR.col;
  for (let i = 0; i < SPR.n; i++) { const o = i * 3, k = i * 9, t = SPR.age[i] / SPR.life[i], grow = t < .3 ? t / .3 : 1 - (t - .3) / .7 * .85, r = SPR.size[i] * Math.max(.05, grow), cx = SPR.p[o], cy = SPR.p[o + 1], cz = SPR.p[o + 2], rot = i * 1.7;
    P[k * 3] = cx; P[k * 3 + 1] = cy; P[k * 3 + 2] = cz; for (let j = 0; j < 9; j++) { C[(k + j) * 4] = SPR.rgb[o]; C[(k + j) * 4 + 1] = SPR.rgb[o + 1]; C[(k + j) * 4 + 2] = SPR.rgb[o + 2]; C[(k + j) * 4 + 3] = 10; }
    for (let j = 0; j < 8; j++) { const a = rot + j * Math.PI / 4, ca = Math.cos(a) * r, sa = Math.sin(a) * r, q = (k + 1 + j) * 3; P[q] = cx + rc[0] * ca + uc[0] * sa; P[q + 1] = cy + rc[1] * ca + uc[1] * sa; P[q + 2] = cz + rc[2] * ca + uc[2] * sa; } }
  gl.bindVertexArray(SPR.vao); gl.bindBuffer(gl.ARRAY_BUFFER, SPR.bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P, 0, SPR.n * 27); gl.bindBuffer(gl.ARRAY_BUFFER, SPR.bc); gl.bufferSubData(gl.ARRAY_BUFFER, 0, C, 0, SPR.n * 36);
  if (U.uPaint) gl.uniform4f(U.uPaint, 0, 0, 0, 0); if (U.uIsWheel) gl.uniform1f(U.uIsWheel, 0); if (U.uMud) gl.uniform1f(U.uMud, 0); if (U.uMudBox) gl.uniform4f(U.uMudBox, 0, 1, 0, 0); if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uLamp) gl.uniform1f(U.uLamp, 0);
  gl.uniformMatrix4fv(U.uM, false, ID); gl.drawElements(gl.TRIANGLES, SPR.n * 24, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); }
