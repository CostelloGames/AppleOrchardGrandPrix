/* ===== dust haze: soft, see-through clouds of dust rolling up behind the trucks =====
   In place of the cartoon dust puffs on dirt, sand and dry ground (mud, water and clods of grass still throw their own spray):
   faint soft-edged clouds that start small at the tyres, swell to several metres, drift with the wind and the truck's slipstream, and fade.
   Drawn as soft round sprites blended over the scene, behind anything nearer. Cheap: at most 700 at once.
   Switch: Settings > Graphics > "Dust behind the trucks" (dustStyle): haze (default) / cartoon puffs / both. Basic graphics uses the puffs. */
const HZ = { max: 700, n: 0, d: new Float32Array(700 * 12), prog: null, vao: null, buf: null, out: new Float32Array(700 * 8), t: 0 };
function hazeOn() { if (S.raceSpray === false) return false; const m = S.dustStyle || 'haze'; return m === 'haze' || m === 'both'; }
{ const o = sprayEmit; sprayEmit = function (B, w, spd, dt, near) { if ((S.dustStyle || 'haze') === 'haze' && w && w.contact && w.hub) { const k = sprayKindOf(w); if (k === 2 || k === 4) return; } return o.apply(this, arguments); }; }
function hazeEmit(T, dt) { const B = T.body; if (!B) return; const spd = Math.hypot(B.v[0], B.v[2]); if (spd < 3.5) return; const up = B.dirW([0, 1, 0]), fwd = B.dirW([1, 0, 0]);
  for (const w of T.wheels) { if (!w.contact || !w.hub || w.front) continue; const k = sprayKindOf(w); if (k !== 2 && k !== 4) continue;
    w._hz = (w._hz || 0) + dt * Math.min(14, (spd - 3) * .9) * (S.hazeAmt ?? 1); while (w._hz >= 1) { w._hz -= 1; if (HZ.n >= HZ.max) return; const i = HZ.n++, o = i * 12, c = sprayCols(k);
      HZ.d[o] = w.hub[0] - up[0] * .3 + (Math.random() - .5) * .6; HZ.d[o + 1] = w.hub[1] - .25; HZ.d[o + 2] = w.hub[2] - up[2] * .3 + (Math.random() - .5) * .6;
      HZ.d[o + 3] = B.v[0] * .25 - fwd[0] * 1.5 + (Math.random() - .5) * 1.6; HZ.d[o + 4] = .6 + Math.random() * 1.2; HZ.d[o + 5] = B.v[2] * .25 - fwd[2] * 1.5 + (Math.random() - .5) * 1.6;
      HZ.d[o + 6] = 0; HZ.d[o + 7] = 2.4 + Math.random() * 2.2; HZ.d[o + 8] = 3 + Math.random() * 3.5; HZ.d[o + 9] = c[0] / 255; HZ.d[o + 10] = c[1] / 255; HZ.d[o + 11] = c[2] / 255; } } }
function hazeSim(dt) { const wx = (typeof WX !== 'undefined' ? WX.wind : 0) || 0;
  for (let i = 0; i < HZ.n; i++) { const o = i * 12; HZ.d[o + 6] += dt; if (HZ.d[o + 6] >= HZ.d[o + 7]) { HZ.n--; if (i < HZ.n) { HZ.d.copyWithin(o, HZ.n * 12, HZ.n * 12 + 12); i--; } continue; }
    const k = Math.exp(-dt * 1.4); HZ.d[o + 3] = HZ.d[o + 3] * k + wx * .8 * dt; HZ.d[o + 4] = HZ.d[o + 4] * k + .15 * dt; HZ.d[o + 5] = HZ.d[o + 5] * k + wx * .4 * dt;
    HZ.d[o] += HZ.d[o + 3] * dt; HZ.d[o + 1] += HZ.d[o + 4] * dt; HZ.d[o + 2] += HZ.d[o + 5] * dt; } }
function hazeDraw(gl, VP) { if (!hazeOn()) { HZ.n = 0; return; }
  const now = performance.now() / 1000, dt = S.pause || (typeof REPLAY !== 'undefined' && REPLAY.on) ? 0 : Math.min(.05, HZ.t ? now - HZ.t : .016); HZ.t = now;
  if (dt > 0) { hazeEmit(TRUCK, dt); if (S.opponentMud === true && typeof AIS !== 'undefined') for (const A of AIS) hazeEmit(A, dt); hazeSim(dt); }
  if (!HZ.n) return;
  if (!HZ.prog) { HZ.prog = R.prog(`layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uPx; out vec4 vC;
      void main(){ vec4 c = uVP * vec4(aP.xyz, 1.); gl_Position = c; gl_PointSize = clamp(aP.w * uPx / max(c.w, .5), 1., 512.); vC = aC; }`,
      `in vec4 vC; out vec4 o; void main(){ vec2 d = gl_PointCoord * 2. - 1.; float r = dot(d, d); if (r > 1.) discard; float a = vC.a * (1. - r) * (1. - r); o = vec4(vC.rgb * a, a); }`);
    HZ.vao = gl.createVertexArray(); gl.bindVertexArray(HZ.vao); HZ.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, HZ.buf); gl.bufferData(gl.ARRAY_BUFFER, HZ.out.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null); }
  const lit = typeof LIGHT !== 'undefined' && LIGHT.sun ? 1 : .85;
  for (let i = 0; i < HZ.n; i++) { const o = i * 12, q = i * 8, t = HZ.d[o + 6] / HZ.d[o + 7], sz = .8 + (HZ.d[o + 8] - .8) * Math.sqrt(t), a = (S.hazeAlpha ?? ({ 'very see-through': .07, 'see-through': .13, medium: .2, thick: .3 })[S.dustSee || 'see-through'] ?? .13) * Math.min(1, t * 6) * (1 - t);
    HZ.out[q] = HZ.d[o]; HZ.out[q + 1] = HZ.d[o + 1] + sz * .3; HZ.out[q + 2] = HZ.d[o + 2]; HZ.out[q + 3] = sz; HZ.out[q + 4] = HZ.d[o + 9] * lit; HZ.out[q + 5] = HZ.d[o + 10] * lit; HZ.out[q + 6] = HZ.d[o + 11] * lit; HZ.out[q + 7] = a; }
  gl.useProgram(HZ.prog.p); gl.uniformMatrix4fv(HZ.prog.U.uVP, false, VP); gl.uniform1f(HZ.prog.U.uPx, gl.drawingBufferHeight * 1.2);
  gl.bindVertexArray(HZ.vao); gl.bindBuffer(gl.ARRAY_BUFFER, HZ.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, HZ.out, 0, HZ.n * 8);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, HZ.n); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(null); }
{ const o = splashDraw; splashDraw = function (gl, VP) { o(gl, VP); try { hazeDraw(gl, VP); } catch (e) { console.warn('haze', e); } }; }
