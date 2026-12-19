/* ===== crash and impact sounds, made here from sound waves (no recordings) =====
   Truck into truck: a metal crunch (a thump, a scrape of noise and a few clanging metal tones that don't sit in tune with each other),
   with glass tinkling on a really hard one. Truck onto the ground (a hard landing, the roof or a side slamming down in a roll): a deep
   body thump, heavier the harder it hits. Louder the harder the hit and the closer the camera. In the replay the same hits play from
   the recording. Switch: Settings > Sound > Crash sounds, with its own volume. */
const CRS = { last: new Map(), rt: null };
function crsVol(p, v, base) { const d = p ? V.len(V.sub(p, CAM.pos)) : 10; return sv('vol') * (S.raceCrashVol ?? 1) * base * Math.min(1.6, v / 8) / (1 + d / 15); }
function crsThud(p, v) { const vol = crsVol(p, v, .7); if (vol < .01) return; auNoiseHit(80 + Math.random() * 30, .7, .22 + Math.min(.3, v * .02), vol, 'lowpass'); auTone(75, 38, .22, vol * .8, 'sine');
  if (v > 6) auNoiseHit(400 + Math.random() * 200, 1.2, .12, vol * .35, 'bandpass'); }   /* a hard one rattles the body panels too */
function crsCrunch(p, v) { const vol = crsVol(p, v, .75); if (vol < .01) return; auNoiseHit(110, .8, .2, vol * .9, 'lowpass'); auNoiseHit(1100 + Math.random() * 500, 1.8, .16, vol * .7, 'bandpass');
  auNoiseHit(3200, .7, .1 + Math.min(.25, v * .015), vol * .35, 'highpass');   /* the scrape */
  const b = 300 + Math.random() * 160; for (const m of [1, 1.47, 2.13, 2.9]) auTone(b * m, b * m * .97, .25 + Math.random() * .2, vol * .16, 'triangle');   /* clanging, out of tune */
  if (v > 8) for (let i = 0; i < 7; i++) setTimeout(() => auTone(2600 + Math.random() * 2600, 2500 + Math.random() * 2000, .05 + Math.random() * .06, vol * .1, 'sine'), 30 + Math.random() * 260); }   /* glass */
function crsPlay(key, p, v, metal, now) { if ((CRS.last.get(key) || -9) > now - (metal ? .25 : .18)) return; CRS.last.set(key, now); (metal ? crsCrunch : crsThud)(p, v); }
function crsTick() { if (S.raceCrash === false || !AU.ctx || AU.ctx.state !== 'running') return; const now = performance.now() / 1000;
  if (typeof REPLAY !== 'undefined' && REPLAY.on) { /* from the recording: each truck's hardest knock this frame; another truck right there = metal */
    const R = REPLAY, rec = R.rec; if (!R.playing || R.speed <= 0 || !rec) { CRS.rt = R.t; return; } const t0 = CRS.rt ?? R.t, t1 = R.t; CRS.rt = t1; if (!(t1 > t0) || t1 - t0 > .3) return;
    const F = rec.frames, [i1] = recAt(rec, t1); for (let k = 0; k < rec.n; k++) { let kn = 0; for (let j = i1; j >= 0 && F[j][0] > t0; j--) kn = Math.max(kn, F[j][1 + k * RF + 17]); if (kn < 2.5) continue;
      const me = recCar(rec, k, t1).p; let other = -1; for (let j = 0; j < rec.n && other < 0; j++) if (j !== k && V.len(V.sub(recCar(rec, j, t1).p, me)) < 6.5) other = j;
      crsPlay(other >= 0 ? 'm' + Math.min(k, other) + '-' + Math.max(k, other) : 'r' + k, me, kn, other >= 0, now); } return; }   /* two trucks in one crash: one crunch */
  CRS.rt = null; if (typeof PHYS === 'undefined' || !PHYS.impacts || !PHYS.impacts.length) return;
  const trucks = new Set([TRUCK.body, ...(typeof AIS !== 'undefined' ? AIS.map(a => a.body) : [])]), best = new Map();
  for (const im of PHYS.impacts) { const ta = im.A && trucks.has(im.A), tb = im.B && trucks.has(im.B); if (!ta && !tb) continue; const metal = ta && tb, key = metal ? 'm' : (tb ? im.B : im.A), b = best.get(key);
    if (!b || im.v > b.v) best.set(key, { v: im.v, p: im.p, metal }); }
  for (const [key, b] of best) if (b.v > (b.metal ? 1.5 : 3)) crsPlay(key, b.p, b.v, b.metal, now); }
{ const o = updateCamera; updateCamera = function (dt) { o(dt); try { crsTick(); } catch (e) { console.warn('crash sound', e); } }; }
