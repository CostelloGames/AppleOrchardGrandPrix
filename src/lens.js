/* ===== dirt and water on the lens (replay studio) =====
   A camera fixed to a truck can catch what the tyres throw: mud and dirt clods stick and stay a while, water drops bead up, slide down a little
   and dry off, snow and dust are pale specks. Each camera has its own switch (camera panel > LENS), on by default for the Wheel cam.
   Everything is worked out from the recording, a tenth of a second at a time over the last few seconds, with fixed random numbers, so a
   moment always looks the same: scrub back and forth and the same splats are there; cut away and back and the lens is as dirty as it should be.
   Drawn on a see-through layer laid over the picture, under the studio's panels. */
const LENS = { cv: null, cx: null, cache: new Map(), rec: null };
function lensHash(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
/* the splats that land in the tenth of a second numbered n, for truck k, camera at local position cp */
function lensHits(rec, cam, n) { const key = cam.id + ':' + n; if (LENS.cache.has(key)) return LENS.cache.get(key);
  const out = [], t = n / 10, k = cam.car, c = recCar(rec, k, t); if (!c) { LENS.cache.set(key, out); return out; }
  const camW = V.add(c.p, Q.rot(c.q, cam.pos)), fw = Q.rot(c.q, [1, 0, 0]), sgn = c.spd >= 0 ? 1 : -1, a = Math.abs(c.spd), amt = +(cam.fx.lensAmt ?? 1);
  c.wheels.forEach((w, j) => { if (!(w.cg > 0)) return; const kind = sprayKindOf({ hub: w.hub, gt: Math.round(w.cg - 1) }), slip = Math.min(1, Math.abs(w.slip || 0) / 7 + Math.abs(w.vy || 0) / 5);
    const rate = kind === 0 ? (a > 1.2 ? 12 + a * 4.5 : 0) : kind === 1 ? (a > .8 ? 8 + a * 3.5 + slip * 36 : 0) : kind === 2 ? (a > 2.5 || slip > .25 ? 3 + a * 1.4 + slip * 30 : 0) : kind === 3 ? (a > 6 ? a * .9 + slip * 20 : slip * 14) : (a > 6 ? a * .7 : 0);
    if (!rate) return; const d = V.sub(camW, w.hub), dist = V.len(d), behind = -(d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2]) * sgn;   /* spray goes backwards: a lens behind the tyre gets it */
    const near = Math.exp(-dist / 1.4) * (behind > 0 ? 1 : .15), p = Math.min(.95, rate * .1 * near * .12 * amt);
    for (let m = 0; m < 3; m++) if (lensHash(n * 4 + j, m * 9.1 + k) < p * (m ? .45 : 1)) { const h = q => lensHash(n * 13 + j * 3 + m, q);
      out.push({ t0: t, kind, x: h(1), y: .1 + h(2) * .85, r: (kind === 0 ? .025 + h(3) * .05 : kind === 4 ? .006 + h(3) * .012 : .012 + h(3) * .045) * (.7 + .3 * Math.min(amt, 2)),
        life: kind === 0 ? 2 + h(4) * 2 : kind === 1 ? 8 + h(4) * 6 : kind === 4 ? 2.5 + h(4) : kind === 3 ? 6 + h(4) * 4 : 5 + h(4) * 4, seed: h(5) * 1000, col: sprayCols(kind) }); } });
  if (LENS.cache.size > 20000) LENS.cache.clear(); LENS.cache.set(key, out); return out; }
function lensDraw() { const on = typeof REPLAY !== 'undefined' && REPLAY.on && typeof onAir === 'function';
  if (!LENS.cv) { LENS.cv = document.createElement('canvas'); LENS.cv.style.cssText = 'position:fixed;pointer-events:none;z-index:29;display:none'; document.body.appendChild(LENS.cv); LENS.cx = LENS.cv.getContext('2d'); }
  const air = on ? onAir(REPLAY.t) : null, cam = air && air.cam && air.cam.type !== 'cluster' ? air.cam : null;
  if (!cam || !camIsCar(cam) || !cam.fx || !cam.fx.lens || cam.car < 0) { if (LENS.cv.style.display !== 'none') LENS.cv.style.display = 'none'; return; }
  const rec = REPLAY.rec; if (LENS.rec !== rec) { LENS.cache.clear(); LENS.rec = rec; }
  const r = document.getElementById('cv').getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), C = LENS.cv, X = LENS.cx;
  if (C.width !== W || C.height !== H) { C.width = W; C.height = H; } C.style.left = r.left + 'px'; C.style.top = r.top + 'px'; C.style.width = W + 'px'; C.style.height = H + 'px'; C.style.display = '';
  X.clearRect(0, 0, W, H); const t = REPLAY.t, n1 = Math.floor(t * 10), all = [];
  for (let n = Math.max(0, n1 - 140); n <= n1; n++) for (const s of lensHits(rec, cam, n)) { const age = t - s.t0; if (age >= 0 && age < s.life) all.push([s, age]); }
  all.sort((a, b) => (a[0].kind === 0) - (b[0].kind === 0)); const S0 = Math.min(W, H) * 1.6;
  for (const [s, age] of all.slice(-160)) { const f = age / s.life, al = f < .6 ? 1 : 1 - (f - .6) / .4, R0 = s.r * S0, [cr, cg, cb] = s.col;
    if (s.kind === 0) {   /* a water drop: clear in the middle, a darker rim, a bright highlight; it slides down a little as it dries */
      const R = R0 * (1 - f * .35), x = s.x * W, y = (s.y + Math.min(.08, age * .025) * (s.seed % 1 > .4 ? 1 : 0)) * H;
      const g = X.createRadialGradient(x - R * .25, y - R * .3, R * .1, x, y, R); g.addColorStop(0, `rgba(255,255,255,${.1 * al})`); g.addColorStop(.75, `rgba(${cr * .6 | 0},${cg * .65 | 0},${cb * .7 | 0},${.18 * al})`); g.addColorStop(1, `rgba(20,30,40,${.45 * al})`);
      X.fillStyle = g; X.beginPath(); X.ellipse(x, y, R, R * (1.05 + (s.seed % 7) / 30), 0, 0, 7); X.fill();
      X.fillStyle = `rgba(255,255,255,${.7 * al})`; X.beginPath(); X.ellipse(x - R * .35, y - R * .4, R * .18, R * .11, -.6, 0, 7); X.fill(); continue; }
    /* a clod or speck: a lumpy blob with a few spatters round it */
    const x = s.x * W, y = s.y * H, sh = s.kind === 4 ? 1.15 : .8; X.fillStyle = `rgba(${cr * sh | 0},${cg * sh | 0},${cb * sh | 0},${(s.kind === 4 ? .55 : .93) * al})`;
    X.beginPath(); for (let i = 0; i <= 12; i++) { const an = i / 12 * 6.283, q = R0 * (.7 + .5 * lensHash(s.seed, i % 12)); i ? X.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q) : X.moveTo(x + Math.cos(an) * q, y + Math.sin(an) * q); } X.fill();
    if (s.kind !== 4) { X.strokeStyle = `rgba(${cr * .5 | 0},${cg * .5 | 0},${cb * .5 | 0},${.6 * al})`; X.lineWidth = Math.max(1, R0 * .12); X.stroke();
      for (let i = 0; i < 5; i++) { const an = lensHash(s.seed, 20 + i) * 6.283, dd = R0 * (1.2 + lensHash(s.seed, 30 + i) * 1.6); X.fillStyle = `rgba(${cr * .8 | 0},${cg * .8 | 0},${cb * .8 | 0},${.85 * al})`; X.beginPath(); X.arc(x + Math.cos(an) * dd, y + Math.sin(an) * dd, R0 * (.08 + lensHash(s.seed, 40 + i) * .14), 0, 7); X.fill(); } } } }
{ const o = studioFrame; studioFrame = function (dt) { o(dt); try { lensDraw(); } catch (e) { console.warn('lens', e); } }; }
{ const o = replayStop; replayStop = function () { const r = o.apply(this, arguments); if (LENS.cv) LENS.cv.style.display = 'none'; return r; }; }
