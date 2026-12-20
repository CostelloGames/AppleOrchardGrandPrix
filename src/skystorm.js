/* ===== skies you can pick, and a thunderstorm for any level =====
   The sky: the look's own, or one of a few picked skies. The storm: rain, heavy dark clouds, the light dimmed and the colours greyed,
   and lightning: thin jagged bolts out in the distance, with branches, a glow, a flicker, the whole sky lighting up, and thunder a moment later. */
const RACE_SKIES = [
  ['Look\u2019s own', null],
  ['Bright blue', { zen: [.02, .42, 1], hor: [.62, .9, 1], fog: [.78, .94, 1] }],
  ['Turquoise', { zen: [0, .62, .86], hor: [.5, 1, .94], fog: [.66, 1, .94] }],
  ['Sunset', { zen: [.22, .2, .62], hor: [1, .52, .22], fog: [1, .66, .44] }],
  ['Pink and purple', { zen: [.42, .16, .66], hor: [1, .56, .78], fog: [1, .7, .84] }],
  ['Golden hour', { zen: [.3, .5, .86], hor: [1, .82, .44], fog: [1, .88, .62] }],
  ['Overcast', { zen: [.46, .5, .56], hor: [.76, .78, .8], fog: [.74, .76, .78] }] ];
const STORM = { cv: null, bolts: [], next: 2, was: 0, on: false };
const stormMix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
{ const u = updateSky; updateSky = function () { u(); if (typeof RALLY === 'undefined') return;
    const sk = RACE_SKIES[clamp(+(S.raceSky ?? 0), 0, RACE_SKIES.length - 1)][1]; if (sk && RACE.cel) { SKY.zen = sk.zen; SKY.hor = sk.hor; SKY.fogC = sk.fog; }
    const on = !!S.raceStorm; STORM.on = on;
    /* the storm turns the weather on; turning it off puts the racing weather back */
    if (on) { S.rainOn = true; S.rain = Math.max(+(S.rain) || 0, 70); S.stormClouds = 100; S.stormLightning = true; S.clouds = 100; }
    else if (STORM.was) { for (const k of ['rainOn', 'stormClouds', 'stormLightning', 'clouds']) S[k] = RACE_FIXED[k]; }
    STORM.was = on;
    if (on && RACE.cel) { const g = [.3, .33, .38], k = .62 * Math.min(1, WX.storm || 0); SKY.zen = stormMix(SKY.zen, g.map(v => v * .55), k); SKY.hor = stormMix(SKY.hor, g, k); SKY.fogC = stormMix(SKY.fogC, [.36, .39, .44], k); } }; }

/* ---------- lightning ----------
   A bolt is a real thing out in the sky, 420–780 m away: a branching tree of jagged segments built in the world, from the cloud base to the
   ground, drawn into the scene (so hills and trucks in front hide it, and it stays put as the camera moves). While it burns, the clouds round
   it light up from inside; the land gets only a faint lift, no screen-wide flash. Each strike flickers: a leader, a dark gap, return strokes. */
function stormTree(p0, p1, w, depth, out) { const segs = [p0], n = 8 + depth * -2 + 6, L = V.len(V.sub(p1, p0));
  for (let i = 1; i < n; i++) { const t = i / n, j = L * .07 * (depth ? .7 : 1); segs.push([p0[0] + (p1[0] - p0[0]) * t + (Math.random() - .5) * j * 2, p0[1] + (p1[1] - p0[1]) * t + (Math.random() - .5) * j * .5, p0[2] + (p1[2] - p0[2]) * t + (Math.random() - .5) * j * 2]); }
  segs.push(p1); for (let i = 0; i < segs.length - 1; i++) out.push([segs[i], segs[i + 1], w * (1 - i / segs.length * .4)]);
  if (depth < 2) { const nb = depth ? 1 + (Math.random() < .5) : 3 + Math.floor(Math.random() * 3);
    for (let b = 0; b < nb; b++) { const s = segs[1 + Math.floor(Math.random() * (segs.length * .7))], dir = V.norm(V.sub(p1, p0)), side = V.norm([Math.random() - .5, 0, Math.random() - .5]), bl = L * (.18 + Math.random() * .25) / (depth + 1);
      const e = V.add(s, V.mul(V.norm(V.add(V.mul(dir, .8 + Math.random() * .4), V.mul(side, .7 + Math.random() * .8))), bl)); stormTree(s, e, w * .45, depth + 1, out); } } }
function stormBolt(big) { if (!CAM.vp) return; const f = V.sub(CAM.at, CAM.pos), yaw = Math.atan2(f[2], f[0]) + (Math.random() - .5) * 1.7, d = 420 + Math.random() * 360;
  const x = CAM.pos[0] + Math.cos(yaw) * d, z = CAM.pos[2] + Math.sin(yaw) * d, y0 = Math.max(SCEN && SCEN.wat ? SCEN.wat[0] : -50, groundH(clamp(x, -500, 500), clamp(z, -500, 500))), top = [x + (Math.random() - .5) * 110, Math.max(y0, CAM.pos[1]) + 140 + Math.random() * 70, z + (Math.random() - .5) * 110];
  const segs = []; stormTree(top, [x, y0, z], big ? 3.2 : 2.2, 0, segs);
  /* the strike's timeline: leader, gap, return strokes, fade (brightness 0..1 at each moment) */
  const life = big ? .75 : .5, strokes = big ? [[0, .07], [.16, .26], [.34, .5]] : [[0, .08], [.2, .34]];
  STORM.bolts.push({ segs, t: 0, life, strokes, mid: V.mul(V.add(top, [x, y0, z]), .5), big });
  setTimeout(() => { try { auNoiseHit(70 + Math.random() * 40, 1, 2.5 + Math.random() * 2, (big ? .45 : .25) * sv('volRain') * sv('vol'), 'lowpass'); } catch (e) { } }, 300 + d * 2.9); }
const boltI = B => { let a = 0; for (const [s, e] of B.strokes) { const u = B.t / B.life; if (u >= s && u <= e) a = Math.max(a, 1 - (u - s) / (e - s) * .5); } return a * (B.big ? 1 : .75); };
function stormDrawGL(gl, VP) { if (!STORM.bolts.length) return;
  if (!STORM.prog) { STORM.prog = R.prog(`layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP; out vec2 vU; void main(){ vU = aU; gl_Position = uVP * vec4(aP, 1.); }`,
      `in vec2 vU; out vec4 o; void main(){ float x = vU.x; float core = exp(-x * x * 40.), glow = exp(-x * x * 3.5) * .28; o = vec4(vec3(.82, .87, 1.) * glow + vec3(1.) * core, 1.) * vU.y; }`);
    STORM.buf = gl.createBuffer(); STORM.vao = gl.createVertexArray(); gl.bindVertexArray(STORM.vao); gl.bindBuffer(gl.ARRAY_BUFFER, STORM.buf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); }
  const out = []; for (const B of STORM.bolts) { const I = boltI(B); if (I <= .01) continue;
    for (const [a, b, w] of B.segs) { const dir = V.norm(V.sub(b, a)), mid = V.mul(V.add(a, b), .5), side = V.norm(V.cross(dir, V.norm(V.sub(CAM.pos, mid)))), W = w * 3.2, s = V.mul(side, W), A0 = V.sub(a, s), A1 = V.add(a, s), B0 = V.sub(b, s), B1 = V.add(b, s);
      for (const [p, u] of [[A0, -1], [A1, 1], [B1, 1], [A0, -1], [B1, 1], [B0, -1]]) out.push(p[0], p[1], p[2], u, I); } }
  if (!out.length) return; const P = STORM.prog; gl.useProgram(P.p); gl.uniformMatrix4fv(P.U.uVP, false, VP); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE); const dm = gl.getParameter(gl.DEPTH_WRITEMASK); gl.depthMask(false);
  gl.bindVertexArray(STORM.vao); gl.bindBuffer(gl.ARRAY_BUFFER, STORM.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, out.length / 5); gl.bindVertexArray(null); gl.depthMask(dm); }

function stormTick() { requestAnimationFrame(stormTick); const now = performance.now() / 1000, dt = Math.min(.1, now - (STORM.t || now)); STORM.t = now;
  const show = STORM.on && !(typeof MENU !== 'undefined' && MENU.open) && (WX.storm || 0) > .4;
  if (!show) { STORM.bolts = []; STORM.glow = null; return; }
  if (!S.pause || (typeof REPLAY !== 'undefined' && REPLAY.on)) { STORM.next -= dt; if (STORM.next < 0) { const big = Math.random() < .35; stormBolt(big); if (Math.random() < .3) setTimeout(() => stormBolt(false), 150 + Math.random() * 400); STORM.next = 2.5 + Math.random() * 6; }
    for (const B of STORM.bolts) B.t += dt; }
  STORM.bolts = STORM.bolts.filter(B => B.t < B.life);
  /* the brightest bolt lights its patch of cloud; the land gets a faint lift only */
  let best = null, bi = 0; for (const B of STORM.bolts) { const I = boltI(B); if (I > bi) { bi = I; best = B; } }
  STORM.glow = best ? { d: V.norm(V.sub(best.mid, CAM.pos)), i: bi } : null; if (typeof FLASH !== 'undefined') FLASH = Math.max(FLASH, bi * .05); }
requestAnimationFrame(stormTick);
