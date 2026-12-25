/* ===== the track wears in =====
   Every wheel that rolls over the ground leaves a little wear where it touched. Lap by lap the racing line turns darker and churned:
   lightly after the first lap, a bit more each lap after. It's only the look; it doesn't make the track any harder to drive.
   Starts fresh each race. Switch: S.trackWear (on). A 512 x 512 map over the whole world, 2 m to a square, kept on the graphics card. */
const TWEAR = { N: 512, a: null, tex: null, dirty: false, t: 0, race: null };
function wearReset() { if (!TWEAR.a) TWEAR.a = new Float32Array(TWEAR.N * TWEAR.N); else TWEAR.a.fill(0); TWEAR.b = new Uint8Array(TWEAR.N * TWEAR.N); TWEAR.dirty = true; }
function wearAdd(x, z, amt) { const N = TWEAR.N, h = MAP.half, u = (x / (2 * h) + .5) * N - .5, v = (z / (2 * h) + .5) * N - .5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const put = (ii, jj, w) => { if (ii < 0 || jj < 0 || ii >= N || jj >= N) return; const k = jj * N + ii; TWEAR.a[k] = Math.min(1, TWEAR.a[k] + amt * w); };
  put(i, j, (1 - fu) * (1 - fv)); put(i + 1, j, fu * (1 - fv)); put(i, j + 1, (1 - fu) * fv); put(i + 1, j + 1, fu * fv); TWEAR.dirty = true; }
frameStep('post', 'track wear', dt => { if (S.trackWear === false || !TWEAR.a && !(RALLY.race)) return; const R = RALLY.race;
  if (R !== TWEAR.race) { TWEAR.race = R; wearReset(); }
  if (!R || R.st !== 'run' || (typeof REPLAY !== 'undefined' && REPLAY.on)) return;
  /* about 1/300 of full wear for each wheel pass: a dozen laps with a full field takes the racing line most of the way */
  const k = .0045 / 2;
  for (const T of [TRUCK, ...(typeof AIS !== 'undefined' ? AIS : [])]) { const B = T.body; if (!B || !T.wheels) continue; const sp = Math.hypot(B.v[0], B.v[2]); if (sp < 2) continue;
    for (const w of T.wheels) if (w.contact && w.hub) wearAdd(w.hub[0], w.hub[2], k * sp * dt * (1 + Math.min(1.5, Math.abs(w.slip || 0) * .15))); } });
function wearUpload(gl) { if (!TWEAR.a) wearReset(); const N = TWEAR.N;
  if (!TWEAR.tex) { TWEAR.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, TWEAR.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, TWEAR.b);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); TWEAR.dirty = true; }
  if (TWEAR.dirty && TIME - TWEAR.t > .5) { TWEAR.t = TIME; TWEAR.dirty = false; const a = TWEAR.a, b = TWEAR.b; for (let k = 0; k < a.length; k++) b[k] = a[k] * 255;
    gl.bindTexture(gl.TEXTURE_2D, TWEAR.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RED, gl.UNSIGNED_BYTE, b); } }
{ const gb = groundTexBind; groundTexBind = function (gl, U) { gb(gl, U); if (!U.uWearOn) return; const on = S.trackWear !== false && !!TWEAR.race;
  gl.uniform1f(U.uWearOn, on ? 1 : 0); gl.uniform1i(U.uWear, 13); if (on) { gl.activeTexture(gl.TEXTURE13); wearUpload(gl); gl.bindTexture(gl.TEXTURE_2D, TWEAR.tex); gl.activeTexture(gl.TEXTURE0); } }; }
