/* ===== water: see-through splash sheets off the tyres, and ripples on the puddles =====
   A tyre going through water throws a long thin V of water out of the wheel well: each wing a triangle from where the tyre touches the water, fanning out
   sideways, up and back. Once thrown, a wing flies on its own (turning the wheel only aims the next one). It starts as a thick glassy sheet and, further out,
   tears into drops and mist, spreading wider and fading. The front tyres throw more than the rear. It is drawn into the same picture as the rain, behind
   anything nearer (the truck's own body hides it). Behind the truck the puddle boils with ripples instead of tyre marks. Settings > Water splash. */
const SPL = { w: [], r: [], t: 0, rt: null, prog: null, buf: null, vao: null };
function splS(k, d) { const v = +S[k]; return Number.isFinite(v) ? v : d; }
/* on looks that paint the mud as water (the beach looks: turquoise where the mud would be), the mud counts as water too */
function splashMudWet() { const K = typeof rtMap === 'function' ? rtMap() : null, p = K && K.pal; return !!(p && p[17] > p[15] + .15 && p[17] > .45); }
/* ---------- surface wetness, the same numbers the ground shader paints with, so the tyres throw water exactly where it looks wet ---------- */
const h2j = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnj = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h2j(i, j), b = h2j(i + 1, j), c = h2j(i, j + 1), d = h2j(i + 1, j + 1); return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy; };
/* how wet this look is: 1 on a look whose mud is painted as water, plus rain */
function wetLook() { const K = typeof rtMap === 'function' ? rtMap() : null; if (!K || !K.mode || S.snow) return 0; return clamp((splashMudWet() ? 1 : 0) + (WX.rain || 0) * .8 + (WX.storm || 0) * .5, 0, 1); }
function mudAt(x, z) { const N = MAP.n, fx = clamp((x + MAP.half) / MAP.cell, 0, N), fz = clamp((z + MAP.half) / MAP.cell, 0, N), i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz)), u = fx - i, v = fz - j, g = (a, b) => GF[((j + b) * (N + 1) + i + a) * 4 + 1] / 255;
  return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v; }
/* the mud that's painted as water: the shader's own test (field plus two noises) */
function paintedWater(x, z) { return mudAt(x, z) + (vnj(x * .7, z * .7) - .5) * .3 + (vnj(x * 3.1, z * 3.1) - .5) * .2 > .45; }
function wetAt(x, z) { const L = wetLook(); if (L < .01) return 0; const pt = smooth(clamp((vnj(x * .05, z * .05) * .6 + vnj(x * .17 + 3, z * .17 + 1) * .4 - .5) / .16, 0, 1)), halo = smooth(clamp((mudAt(x, z) - .12) / .24, 0, 1)); return L * Math.max(pt, halo); }
/* water flies off a tyre in a real puddle, on mud painted as water (only where it is painted), and in the ruts that hold water on wet ground */
function splashWet(g, x, z) { if (g === 3) return true; if (x === undefined) return g === 2 && splashMudWet();
  if (g === 2 && splashMudWet()) return paintedWater(x, z);
  if (g === 1 && wetAt(x, z) > .6 && vnj(x * .6, z * .6) > .7) return true; return false; }
function splashOn() { return S.raceSplash !== false; }
function splashEmit(B, fwd, right, up, hub, wheelSteer, cg, R0, dt, isFront, key, v, slip = 0) {
  const a = Math.hypot(v[0], v[2]); if (a < 1.5) return; const wet = splashWet(cg, hub[0], hub[2]) || (SCEN.wat && hub[1] - R0 < SCEN.wat[0] + .1); if (!wet) { SPL[key] = 0; return; }
  const sgn = (v[0] * fwd[0] + v[2] * fwd[2]) >= 0 ? 1 : -1, st = wheelSteer || 0, fw = V.norm([fwd[0] * Math.cos(st) + right[0] * Math.sin(st), 0, fwd[2] * Math.cos(st) + right[2] * Math.sin(st)]);
  const rt = V.norm([-fw[2], 0, fw[0]]), side = Math.sign((hub[0] - B[0]) * rt[0] + (hub[2] - B[2]) * rt[2]) || 1, gy = SCEN.wat && hub[1] - R0 < SCEN.wat[0] + .1 ? SCEN.wat[0] : groundH(hub[0], hub[2]);
  const c = [hub[0], gy + .02, hub[2]], sz = splS('splashSize', 1) * (isFront ? 1 : splS('splashRear', 0.6)), sp = splS('splashSpeed', 1), wd = splS('splashWidth', 1), sc = splS('splashScatter', 1);
  /* one wing, out the side of the truck only: nothing is thrown in under it, so no water shows through behind the truck */
  SPL[key] = (SPL[key] || 0) + dt; const every = Math.max(.018, .05 - a * .0012); if (SPL[key] < every) return; SPL[key] = 0;
  /* how the tyre is going through: rolling (the plain V), spinning up under power (a taller tail thrown straight back), or braking (it shoves a low wave out ahead and wide) */
  const gas = splS('splashGas', 1), spin = clamp(slip * sgn / 6, 0, 1), brake = clamp(-slip * sgn / 4, 0, 1), slow = clamp(1 - a / 8, 0, 1);
  if (SPL.w.length < 700) for (const [s, k] of [[side, 1]]) { const j = () => (Math.random() - .5) * sc * (.6 + a * .05);
    const out = rt.map(x => x * s), back = -sgn * (1 - 1.6 * brake), wide = 1 + brake * .8 + slow * .3, tall = 1 + spin * .9 * gas - brake * .45 - slow * .4;
    const e1 = [0, 1, 2].map(i => (out[i] * (1.3 + .17 * a) * wd * wide * (1 - spin * .4) + [0, 1, 0][i] * (1.7 + .12 * a) * tall + fw[i] * back * .2 * a) * sp * sz * k * 1.6 + v[i] * .5 + j());
    const e2 = [0, 1, 2].map(i => (out[i] * (.45 + .06 * a) * wd * wide + [0, 1, 0][i] * (.9 + .06 * a) * tall + fw[i] * back * (.5 + spin * .5 * gas) * a) * sp * sz * k * 1.6 + v[i] * .5 + j());
    /* never inward: whatever the scatter, both edges keep heading out the side, and the wing starts at the outside face of the tyre */
    for (const e of [e1, e2]) { const o = (e[0] - v[0] * .5) * out[0] + (e[2] - v[2] * .5) * out[2], need = .6 * sp * sz; if (o < need) { e[0] += out[0] * (need - o); e[2] += out[2] * (need - o); } }
    const c2 = [c[0] + out[0] * .3, c[1], c[2] + out[2] * .3];
    SPL.w.push({ p0: c2.slice(), p1: c2.slice(), p2: c2.slice(), v0: v.map(x => x * .35), v1: e1, v2: e2, t: 0, life: (.55 + Math.random() * .2) * splS('splashLife', 1) * (.7 + .3 * sz), a: (isFront ? 1 : .75) * k, seed: Math.random() }); }
  /* ripples: rings racing out from the tyre, a big slow swell now and then */
  if (S.raceRipples !== false && SPL.r.length < 600) { SPL.r.push({ c, t: 0, life: 1.1 + Math.random() * .5, r0: .25, gr: (1.6 + a * .07) * splS('rippleSize', 1), seed: Math.random() });
    if (Math.random() < .3) SPL.r.push({ c: c.map((x, i) => x + (i === 1 ? 0 : (Math.random() - .5) * .8)), t: 0, life: 2.2, r0: .6, gr: (1 + a * .05) * splS('rippleSize', 1), seed: Math.random() + 1 }); } }
/* drifting through water: the side of the truck sliding into it hits the water like a bat, a wall of it thrown out sideways along that whole side */
function splashDrift(Bx, fwd, right, hubs, wet, v, dt, key) { const lat = v[0] * right[0] + v[2] * right[2], al = Math.abs(lat), k = splS('splashDrift', 1); if (al < 1 || k <= 0) { SPL[key] = 0; return; }
  const s = Math.sign(lat), lead = hubs.filter((h, i) => wet[i] && ((h[0] - Bx[0]) * right[0] + (h[2] - Bx[2]) * right[2]) * s > 0); if (!lead.length) return;
  SPL[key] = (SPL[key] || 0) + dt; if (SPL[key] < .03) return; SPL[key] = 0; const out = right.map(x => x * s), f = [fwd[0], 0, fwd[2]], sz = splS('splashSize', 1) * k, sp = splS('splashSpeed', 1), wd = splS('splashWidth', 1), sc = splS('splashScatter', 1);
  /* the same big triangles the tyres throw going straight, but all off the side sliding into the water, bigger, each a different size */
  const ga = h => SCEN.wat && h[1] < SCEN.wat[0] + .6 ? SCEN.wat[0] : groundH(h[0], h[2]), fs = v[0] * f[0] + v[2] * f[2], hf = lead[0];
  for (const h of lead) for (let m = 0; m < 2; m++) { const vr = .6 + Math.random() * .9, c = [h[0] + out[0] * .3, ga(h) + .03, h[2] + out[2] * .3], j = () => (Math.random() - .5) * sc * (.6 + al * .05), along = (Math.random() - .5) * .8;
    /* hit like a ball: the water leaves faster than the truck is sliding, so it flies out ahead of the side, never trailing behind it */
    const e1 = [0, 1, 2].map(i => v[i] + (out[i] * (.9 * al + 3) * wd + [0, 1, 0][i] * (1.7 + .12 * al) + f[i] * (along * al * .3 - fs * .2)) * sp * sz * vr + j());
    const e2 = [0, 1, 2].map(i => v[i] + (out[i] * (.5 * al + 1.5) * wd + [0, 1, 0][i] * (.9 + .06 * al) + f[i] * ((along - .5) * al * .4 - fs * .4)) * sp * sz * vr + j());
    SPL.w.push({ p0: c.slice(), p1: c.slice(), p2: c.slice(), v0: v.map(x => x * .8), v1: e1, v2: e2, t: 0, life: (.55 + Math.random() * .25) * splS('splashLife', 1) * (.8 + .2 * vr), a: 1, seed: Math.random() }); }
  if (S.raceRipples !== false && SPL.r.length < 640) { const h = hf; SPL.r.push({ c: [h[0] + out[0] * 1.5, groundH(h[0], h[2]) + .02, h[2] + out[2] * 1.5], t: 0, life: 1.6, r0: .8, gr: (2 + al * .15) * splS('rippleSize', 1), seed: Math.random() + 3 }); } }
/* a curtain: a wall of water whose foot runs from b1 to b2 on the water and whose top edge is thrown off with velocities t1, t2 (two triangles) */
function splashCurtain(b1, b2, t1, t2, vb, life) { if (SPL.w.length > 900) return; const seed = Math.random();
  SPL.w.push({ p0: b1.slice(), p1: b1.slice(), p2: b2.slice(), v0: vb.slice(), v1: t1.slice(), v2: t2.slice(), t: 0, life, a: 1, seed });
  SPL.w.push({ p0: b2.slice(), p1: b2.slice(), p2: b1.slice(), v0: vb.slice(), v1: t2.slice(), v2: t1.slice(), t: 0, life, a: 1, seed: seed + .37 }); }
function splashSim(dt) { if (!(dt > 0)) return; const g = 9.8 * .8;
  for (const W of SPL.w) { W.t += dt; for (const [p, v, gr] of [[W.p0, W.v0, 0], [W.p1, W.v1, 1], [W.p2, W.v2, 1]]) { if (gr) { v[1] -= g * dt; const d = 1 - dt * .8; v[0] *= d; v[2] *= d; } for (let i = 0; i < 3; i++) p[i] += v[i] * dt; } }
  for (const Rr of SPL.r) Rr.t += dt / Math.max(.2, splS('rippleLife', 2));   /* ripples last longer with the duration slider */ SPL.w = SPL.w.filter(W => W.t < W.life); SPL.r = SPL.r.filter(Rr => Rr.t < Rr.life); }
function splashGather(dt) { const R0 = TRUCK_BASE.wheelR * sv('wheelSize');
  if (typeof REPLAY !== 'undefined' && REPLAY.on && REPLAY.rec) { const rec = REPLAY.rec; for (let k = 0; k < rec.n; k++) { const C = recCar(rec, k, REPLAY.t); if (!C) continue; const fwd = Q.rot(C.q, [1, 0, 0]), right = Q.rot(C.q, [0, 0, 1]);
      if (camSeenDist(Math.hypot(C.p[0] - CAM.pos[0], C.p[2] - CAM.pos[2])) > 90) continue; splashDrift(C.p, fwd, right, C.wheels.map(w => w.hub), C.wheels.map(w => splashWet(w.cg, w.hub[0], w.hub[2])), C.v, dt, 'd' + k); C.wheels.forEach((w, i) => splashEmit(C.p, fwd, right, [0, 1, 0], w.hub, w.steer, w.cg, R0, dt, i < 2 || Math.abs(w.steer) > .001, 'k' + k + '_' + i, C.v, w.slip || 0)); } return; }
  const list = [TRUCK]; if (typeof AIS !== 'undefined') for (const A of AIS) list.push(A);
  for (const T of list) { const B = T.body; if (!B || !T.wheels || camSeenDist(Math.hypot(B.x[0] - CAM.pos[0], B.x[2] - CAM.pos[2])) > 90) continue; const fwd = B.dirW([1, 0, 0]), right = B.dirW([0, 0, 1]);
    if (T.wheels.every(w => w.hub)) splashDrift(B.x, fwd, right, T.wheels.map(w => w.hub), T.wheels.map(w => w.contact && splashWet(w.gt, w.hub[0], w.hub[2])), B.v, dt, 'd' + (T === TRUCK ? 'p' : AIS.indexOf(T)));
    T.wheels.forEach((w, i) => { if (!w.contact || !w.hub) return; splashEmit(B.x, fwd, right, [0, 1, 0], w.hub, w.steer, w.gt, R0, dt, !!w.front, (T === TRUCK ? 'p' : 'a' + AIS.indexOf(T)) + '_' + i, B.v, w.slip || 0); }); } }
function splashDraw(gl, VP) { if (!splashOn()) { SPL.w.length = 0; SPL.r.length = 0; return; }
  const now = performance.now() / 1000; let dt = S.pause ? 0 : Math.min(.05, SPL.t ? now - SPL.t : .016); SPL.t = now;
  if (typeof REPLAY !== 'undefined' && REPLAY.on) { const d = REPLAY.t - (SPL.rt ?? -9); SPL.rt = REPLAY.t; dt = d > 0 && d < .25 ? d : 0; if (d < 0 || d > .25) { SPL.w.length = 0; SPL.r.length = 0; } } else SPL.rt = null;
  if (dt > 0) { splashGather(dt); splashSim(dt); } if (!SPL.w.length && !SPL.r.length) return;
  if (!SPL.prog) { SPL.prog = R.prog(`layout(location=0) in vec3 aP; layout(location=1) in vec4 aU; layout(location=2) in float aA; uniform mat4 uVP; out vec4 vU; out float vA;
      void main(){ vU = aU; vA = aA; gl_Position = uVP * vec4(aP, 1.); }`,
    `in vec4 vU; in float vA; out vec4 o; uniform vec3 uCol; uniform float uAlpha;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ float a; vec3 c = uCol;
        if (vU.z < .5) { float u = vU.x, v = vU.y, s = vU.w;
          /* the sheet: thick and glassy near the tyre with streaks running out along it; further out it tears into drops and mist */
          float streak = .55 + .45 * sin(v * 38. + s * 40.) * sin(v * 13. - s * 7.);
          vec2 q = vec2(u * 14., v * 22.) + s * 31.; vec2 cell = floor(q), f = fract(q) - .5; float r = h1(cell), drop = smoothstep(.32, .12, length(f + (vec2(h1(cell + 3.), h1(cell + 7.)) - .5) * .5)) * step(.45, r);
          float tear = smoothstep(.3, .75, u), mist = .35 * (1. - u);
          a = mix(.9 * streak + .15, drop + mist, tear) * smoothstep(0., .12, min(v, 1. - v) + u * .1) * smoothstep(0., .06, u);
          c = mix(c, vec3(1.), .25 + .45 * drop * tear + .3 * smoothstep(.02, .0, abs(v - .5) - .45 + u * .4) );
          a *= vA; }
        else { vec2 p = vU.xy; float d = length(p), s = vU.w;
          /* ripples: a few sharp bright crests with darker troughs between, rough as if churned */
          float w = sin(d * 22. - s * 9. + sin(atan(p.y, p.x) * 5. + s * 20.) * .6);
          a = smoothstep(1., .82, d) * smoothstep(.0, .35, d) * vA; float crest = smoothstep(.55, 1., w); a *= crest * .9 + .15; c = mix(c, vec3(1.), crest * .5); }
        o = vec4(c, clamp(a * uAlpha, 0., 1.)); }`); SPL.buf = gl.createBuffer(); SPL.vao = gl.createVertexArray(); gl.bindVertexArray(SPL.vao); gl.bindBuffer(gl.ARRAY_BUFFER, SPL.buf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28); gl.bindVertexArray(null); }
  const out = new Float32Array((SPL.w.length * 3 + SPL.r.length * 6) * 8); let n = 0; const put = (p, u, v, k, s, al) => { out.set([p[0], p[1], p[2], u, v, k, s, al], n * 8); n++; };
  for (const W of SPL.w) { const f = W.t / W.life, al = W.a * (1 - f) * (1 - f) * Math.min(1, W.t * 25); put(W.p0, 0, .5, 0, W.seed, al); put(W.p1, 1, 0, 0, W.seed, al); put(W.p2, 1, 1, 0, W.seed, al); }
  for (const Rr of SPL.r) { const f = Rr.t / Rr.life, rad = Rr.r0 + Rr.gr * Rr.t * (1 - f * .4), al = (1 - f) * (1 - f) * splS('rippleAlpha', .9) / Math.max(.05, splS('splashAlpha', .55)), [x, y, z] = Rr.c, P = (i, j) => [x + i * rad, y, z + j * rad];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) put(P(i, j), i, j, 1, Rr.seed, al); }
  const lum = clamp((SKY.amb[0] + SKY.amb[1] + SKY.amb[2]) / 3 + (SKY.keyC[0] + SKY.keyC[1] + SKY.keyC[2]) / 3 * 1.1, .25, 1.15), base = [.93, .97, 1].map((v, i) => (v * .85 + SKY.hor[i] * .15) * Math.max(.75, lum));   /* white water: it has to read against turquoise puddles */
  const P = SPL.prog; gl.useProgram(P.p); gl.uniformMatrix4fv(P.U.uVP, false, VP); gl.uniform3fv(P.U.uCol, base); gl.uniform1f(P.U.uAlpha, splS('splashAlpha', 0.55));
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(SPL.vao); gl.bindBuffer(gl.ARRAY_BUFFER, SPL.buf); gl.bufferData(gl.ARRAY_BUFFER, out.subarray(0, n * 8), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n); gl.bindVertexArray(null);
  gl.blendFunc(gl.ONE, gl.ONE); }

/* a truck rolling into water: the water catches it. No puffs: a mountain of see-through water heaved up from under the truck and shoved out ahead in a
   big V, both sides, plus a churned wave of ripples */
function splashBlast(B, k) { if (!splashOn()) return; const v = B.v, a = Math.hypot(v[0], v[2]); if (a < 1) return; const d = [v[0] / a, 0, v[2] / a], sd = [-d[2], 0, d[0]], gy = groundH(B.x[0], B.x[2]), sz = splS('splashSize', 1), sp = splS('splashSpeed', 1);
  const f = (3 + a * .7) * sp * sz * k, h = (4.5 + a * .5) * sp * sz * Math.sqrt(k), nose = [B.x[0] + d[0] * 1.4, gy + .03, B.x[2] + d[2] * 1.4], r = () => (Math.random() - .5) * 1.5;
  for (let L = 0; L < 1 + Math.floor(k * 1.5); L++) for (const s of [-1, 1]) { const vr = .6 + Math.random() * .8, tip = [B.x[0] + sd[0] * s * (1.2 + Math.random()) - d[0] * (.2 + Math.random()), gy + .03, B.x[2] + sd[2] * s * (1.2 + Math.random()) - d[2] * (.2 + Math.random())];
    /* each arm of the V: its foot from the nose back to the side, thrown forward and out */
    splashCurtain(nose, tip, [d[0] * f * vr + sd[0] * s * f * .25 * vr + r(), h * vr * (.9 + Math.random() * .3), d[2] * f * vr + sd[2] * s * f * .25 * vr + r()], [d[0] * f * .5 * vr + sd[0] * s * f * .7 * vr + r(), h * vr * (.7 + Math.random() * .3), d[2] * f * .5 * vr + sd[2] * s * f * .7 * vr + r()], v.map(x => x * .4), (.8 + Math.random() * .4) * splS('splashLife', 1)); }
  /* and a heave of water straight up from under the truck */
  const lft = [B.x[0] + sd[0] * 1.2, gy + .03, B.x[2] + sd[2] * 1.2], rgt = [B.x[0] - sd[0] * 1.2, gy + .03, B.x[2] - sd[2] * 1.2];
  splashCurtain(lft, rgt, [d[0] * f * .4 + sd[0] * 2 + r(), h * 1.3, d[2] * f * .4 + sd[2] * 2 + r()], [d[0] * f * .4 - sd[0] * 2 + r(), h * 1.3, d[2] * f * .4 - sd[2] * 2 + r()], v.map(x => x * .4), (.9 + Math.random() * .3) * splS('splashLife', 1));
  if (S.raceRipples !== false && SPL.r.length < 640) SPL.r.push({ c: [B.x[0] + d[0], gy + .02, B.x[2] + d[2]], t: 0, life: 2.6, r0: 1.5, gr: (4 + a * .2) * splS('rippleSize', 1), seed: Math.random() + 2 }); }
