/* ===== mud on the windscreen: thrown up by the truck ahead (and by your own front wheels in puddles), it sticks until the wipers sweep it off =====
   The mud lives in a small map laid over the windscreen (u across, v up, in metres). Each texel: R,G = which way it bends the view, B = shade, A = how thick.
   The glass shader reads it, smears the world behind it, and tints it brown. Only the arcs the blades sweep get cleared. */
const MUD = { W: 128, H: 40, size: [1.82, .58], data: null, tex: null, dirty: true, lastTh: [0, 0], rate: 0, cover: 0 };
function mudInit() { MUD.data = new Uint8Array(MUD.W * MUD.H * 4); }
/* one splat: a few overlapping blobs with ragged edges, sometimes a drip running down */
function mudSplat(u, v, r, a) { const mw = (S.mudWater ?? 50) / 100; r *= .5 + (S.mudCover ?? 50) / 100 * 1.5; a *= .35 + .65 * mw; const D = MUD.data, W = MUD.W, H = MUD.H, cu = u / MUD.size[0] * W, cv = v / MUD.size[1] * H, rr = r / MUD.size[0] * W, shade = 90 + Math.random() * 120, dx = 128 + (Math.random() - .5) * 220, dy = 128 + (Math.random() - .5) * 220;
  const blobs = [[cu, cv, rr]]; for (let k = 0; k < 2 + Math.random() * 4; k++) { const an = Math.random() * 6.28, d = rr * (.4 + Math.random() * .9); blobs.push([cu + Math.cos(an) * d, cv + Math.sin(an) * d * .7, rr * (.25 + Math.random() * .55)]); }
  if (Math.random() < .35) { const len = rr * (1 + Math.random() * 3); for (let t = 0; t < len; t += .7) blobs.push([cu + Math.sin(t * .7) * .4, cv - t, Math.max(.6, rr * .18)]); }
  for (const [bx, by, br] of blobs) for (let y = Math.floor(by - br - 1); y <= by + br + 1; y++) for (let x = Math.floor(bx - br - 1); x <= bx + br + 1; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const dd = Math.hypot(x - bx, (y - by) * 1.1) / br, edge = 1 - dd + (hash2(x * .37, y * .91) - .5) * .5; if (edge <= 0) continue; const o = (y * W + x) * 4, add = Math.min(1, edge * 2) * a * 255;
    D[o] = dx; D[o + 1] = dy; D[o + 2] = (D[o + 2] * D[o + 3] + shade * add) / Math.max(1, D[o + 3] + add); D[o + 3] = Math.min(235, D[o + 3] + add); }
  MUD.dirty = true; }
/* the blades: clear the arc each one swept since last frame (same pivots and sweep as the glass shader) */
function mudWipe() { if (!WIPE.on) { MUD.lastTh = null; return; } const A = 1.95, P = WIPE.P, tau = WIPE.t % P, th = A * (1 - Math.cos(Math.PI * 2 * tau / P)) * .5, prev = MUD.lastTh ?? th; MUD.lastTh = th;
  const lo = Math.min(prev, th) - .03, hi = Math.max(prev, th) + .03, D = MUD.data, W = MUD.W, H = MUD.H; let any = false;
  for (const pu of [.5, 1.32]) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (!D[o + 3]) continue; const u = (x + .5) / W * MUD.size[0], v = (y + .5) / H * MUD.size[1], du = u - pu, dv = v + .03, r = Math.hypot(du, dv);
    if (r > .3 + .5 * (S.wiperCover ?? 60) / 100) continue; const phi = Math.atan2(dv, -du); if (phi >= lo && phi <= hi) { D[o + 3] = D[o + 3] > 30 && Math.random() < .08 ? 18 : 0; any = true; } }   /* a faint smear is sometimes left behind */
  if (any) MUD.dirty = true; }
/* where mud comes from: the truck ahead going through mud or water, and your own wheels in a puddle */
function mudTick(dt) { if (!MUD.data) mudInit(); if (S.windshieldMud === false) { if (MUD.cover) { MUD.data.fill(0); MUD.dirty = true; MUD.cover = 0; } return; }
  const B = TRUCK.body, f = B.dirW([1, 0, 0]); let rate = 0;
  const thrower = (V2, I) => { const dx = V2.x[0] - B.x[0], dz = V2.x[2] - B.x[2], d = Math.hypot(dx, dz); if (d > 30 || d < 3) return 0; const ahead = (dx * f[0] + dz * f[2]) / d; if (ahead < .85) return 0;
    return (I || 0) * .9 * (1 - d / 32) * ahead; };
  if (S.opponentMud === true && S.tyreSpray !== false && typeof AIS !== 'undefined') for (const A of AIS) rate += thrower(A.body, A.sprayI);
  TRUCK.mudBody = Math.min(1, TRUCK.mudBody + rate * dt * .004);   /* the hood and grille get it too */
  rate *= (S.mudSplat ?? 100) / 100;
  { const wet = TRUCK.wheels.filter(w => w.front && w.contact && w.gt === 3).length; if (wet && Math.abs(TRUCK.speed) > 7) rate += wet * (Math.abs(TRUCK.speed) - 7) * .05; }
  MUD.rate = rate; if (rate > .5 && S.autoWasher !== false && WIPE.wash <= 0) WIPE.wash = 3.5; let n = rate * dt; while (n > 0) { if (Math.random() < n) mudSplat(Math.random() * MUD.size[0], Math.pow(Math.random(), 1.4) * MUD.size[1] * .95, .012 + Math.random() * Math.random() * .07, .35 + Math.random() * .5); n -= 1; }
  mudWipe(); if (MUD.dirty) { let c = 0; for (let k = 3; k < MUD.data.length; k += 16) c += MUD.data[k]; MUD.cover = c / (MUD.data.length / 16) / 255; } }
/* hand the map to the glass shader */
function mudBind(gl, UP) { if (!MUD.data) mudInit(); if (!MUD.tex) MUD.tex = R.tex(MUD.W, MUD.H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, MUD.data);
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, MUD.tex); if (MUD.dirty) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MUD.W, MUD.H, gl.RGBA, gl.UNSIGNED_BYTE, MUD.data); MUD.dirty = false; }
  gl.uniform1i(UP.uMud, 6); gl.uniform2f(UP.uMudSz, MUD.size[0], MUD.size[1]); gl.uniform1f(UP.uMudOn, S.windshieldMud === false ? 0 : Math.max(.05, (S.mudOpacity ?? 60) / 100)); if (UP.uMudWater) gl.uniform1f(UP.uMudWater, (S.mudWater ?? 50) / 100); }
/* the test button: a faceful of mud from nobody, then the washer if it's on auto */
function mudTest() { if (!MUD.data) mudInit(); for (let k = 0; k < 28 * Math.max(.3, (S.mudSplat ?? 100) / 100); k++) mudSplat(Math.random() * MUD.size[0], Math.pow(Math.random(), 1.2) * MUD.size[1] * .95, .015 + Math.random() * Math.random() * .08, .4 + Math.random() * .5);
  if (S.autoWasher !== false) WIPE.wash = 3.5; }
