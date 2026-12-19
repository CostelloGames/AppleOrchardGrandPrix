/* ===== the race recap: after the finish, the results sit over a replay of the race, cut like a broadcast =====
   The editor reads the recording for what happened (drivers thrown out, big hits, jumps, overtakes) and puts the right camera on each:
   a nearby driver's cab just before someone crashes out (you see him look), the ejection cam with a touch of slow motion, then his reaction;
   a wheel cam on a big hit; a long lens from the trackside on a jump; a camera low at the back of a truck as it gets passed. Between the
   moments: the leader's chase cam, the trackside cameras, the helicopter, and the cabs of drivers who are fighting each other. It loops. */
const RECAP = { on: false, el: null, R: null };
function recapCam(type, name, k, set) { const have = STUDIO.cams.find(c => c.auto && c.name === name); if (have) return have; const c = camDefaults(type); c.car = k; set(c); camAdd(c, name); c.slot = -1; c.auto = true; return c; }
function recapCamsFor(k) { const dir = (c, d) => { c.yaw = Math.atan2(d[2], d[0]); c.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); };
  return {
    chase: recapCam('chase', 'Auto · chase ' + k, k, c => { }),
    cab: recapCam('rigid', 'Auto · cab ' + k, k, c => { c.pos = [.6, 1.82, .1]; dir(c, [-.75, -.16, -.22]); c.lens.fov = 82; c.fx.shake = true; c.fx.shakeAmt = .5; c.fx.blur = false; c.ground.clear = .05; }),
    wheel: recapCam('gimbal', 'Auto · wheel ' + k, k, c => { c.pos = [.25, .5, -1.45]; c.yaw = .36; c.pitch = -.04; c.lens.fov = 74; c.ground.clear = .22; c.fx.lens = true; c.fx.lensAmt = 1; }),
    rear: recapCam('gimbal', 'Auto · rear ' + k, k, c => { c.pos = [-1.7, .55, 1.25]; dir(c, [-1, -.02, .06]); c.lens.fov = 78; c.ground.clear = .22; }),
    side: recapCam('rigid', 'Auto · side ' + k, k, c => { c.pos = [-.9, 1.3, 1.3]; dir(c, [1, -.06, -.13]); c.lens.fov = 70; c.fx.shakeAmt = .6; c.ground.clear = .1; }),
    heli: recapCam('orbit', 'Auto · helicopter ' + k, k, c => { c.orbit = { r: 55, h: 32, speed: 7, dir: 1, phase: k }; c.lens.fov = 24; c.stab.amt = .9; }) }; }
/* read the race and cut it */
function recapEdit(rec) { const D = recDur(rec), N = rec.n, F = rec.frames, cams = []; for (let k = 0; k < N; k++) cams.push(recapCamsFor(k));
  const ejCam = STUDIO.cams.find(c => c.type === 'eject'), track = STUDIO.cams.filter(c => c.group === 'trackside'), pos = (k, t) => recCar(rec, k, t).p;
  const nearestTo = (k, t, max) => { let b = -1, bd = max; for (let j = 0; j < N; j++) if (j !== k) { const d = V.len(V.sub(pos(j, t), pos(k, t))); if (d < bd) { bd = d; b = j; } } return b; };
  const trackNear = p => track.length ? track.reduce((a, c) => V.len(V.sub(c.pos, p)) < V.len(V.sub(a.pos, p)) ? c : a) : null;
  const leader = t => { const s = recStandings(rec, t); return s.length ? s[0] : 0; };
  /* the moments */
  const ev = []; for (const e of rec.ej || []) ev.push({ t: e.t0, k: e.k, kind: 'eject', pr: 10, tl: e.tl || 2 });
  const lastHit = {}, lastAir = {}; let lastSt = null;
  for (let i = 0; i < F.length; i += 5) { const f = F[i], t = f[0];
    for (let k = 0; k < N; k++) { const o = 1 + k * RF, imp = f[o + 17], x = f[o], y = f[o + 1], z = f[o + 2];
      if (imp > 6 && !(t - (lastHit[k] ?? -9) < 4)) { lastHit[k] = t; ev.push({ t, k, kind: 'hit', pr: 6 + Math.min(3, imp / 6) }); }
      if (y - groundH(x, z) > 2.2 && !(t - (lastAir[k] ?? -9) < 5)) { lastAir[k] = t; ev.push({ t, k, kind: 'air', pr: 4 }); } }
    if (i % 25 === 0) { const s = recStandings(rec, t); if (lastSt && t > 6) for (let p = 0; p < Math.min(3, s.length); p++) { const a = s[p], pb = lastSt.indexOf(a); if (pb > p) { ev.push({ t, k: a, b: s[p + 1] ?? lastSt[p], kind: 'pass', pr: 3 - p * .5 }); break; } } lastSt = s; } }
  ev.sort((a, b) => b.pr - a.pr);
  /* place the moments' shots (highest first, never on top of each other), then fill the gaps */
  const shots = [], free = (a, b) => a >= 0 && b <= D && shots.every(s => b <= s.a || a >= s.b), put = (a, b, cam, spd) => { a = Math.max(0, a); b = Math.min(D, b); if (b - a > .4 && free(a, b)) { shots.push({ a, b, cam, spd }); return true; } return false; };
  for (const e of ev) { const C = cams[e.k];
    if (e.kind === 'eject') { const w = nearestTo(e.k, e.t, 35), fl = Math.min(3, e.tl + .5);
      if (free(e.t - 1.3, e.t + fl + 1.6)) { if (w >= 0) put(e.t - 1.3, e.t, cams[w].cab.id); else put(e.t - 1.3, e.t, C.chase.id); if (ejCam) { put(e.t, e.t + 1.2, ejCam.id, .5); put(e.t + 1.2, e.t + fl, ejCam.id); } if (w >= 0) put(e.t + fl, e.t + fl + 1.6, cams[w].cab.id); } }
    else if (e.kind === 'hit') { const w = nearestTo(e.k, e.t, 25); if (put(e.t - 1.4, e.t + .2, C.wheel.id)) { put(e.t + .2, e.t + 1.4, C.side.id, .5); if (w >= 0) put(e.t + 1.4, e.t + 2.8, cams[w].cab.id); } }
    else if (e.kind === 'air') { const tc = trackNear(pos(e.k, e.t)); put(e.t - .8, e.t + 2.2, tc && V.len(V.sub(tc.pos, pos(e.k, e.t))) < 90 ? tc.id : C.heli.id); }
    else if (e.kind === 'pass' && e.b !== undefined && cams[e.b]) put(e.t - 2.2, e.t + .8, cams[e.b].rear.id); }
  /* the start and the finish */
  const st = STUDIO.cams.find(c => c.name && c.name.startsWith('Start straight')); put(0, 4, st ? st.id : cams[0].heli.id); put(D - 4, D, cams[0].chase.id);
  shots.sort((a, b) => a.a - b.a); const all = []; let t = 0, n = 0;
  const fillCam = t => { const L = leader(t), r = hash1(n * 7.3 + rec.n); n++;
    if (r < .3) return cams[L].chase.id; if (r < .55) { const tc = trackNear(pos(L, t)); if (tc) return tc.id; }
    if (r < .7) return cams[L].heli.id; for (let k = 0; k < N; k++) { const w = nearestTo(k, t, 12); if (w >= 0 && hash1(k + n) < .7) return cams[k].cab.id; } return cams[L].side.id; };
  for (const s of shots.concat([{ a: D, b: D }])) { while (s.a - t > 1.2) { const len = Math.min(s.a - t, 3 + hash1(t * 1.7) * 2.5); all.push({ t, cam: fillCam(t), sub: -1 }); t += len; if (s.a - t < 1.2) break; } if (s.b > s.a) { const c = { t: s.a, cam: s.cam, sub: -1 }; if (s.spd) { c.spd = s.spd; c.ease = .35; } all.push(c); t = s.b; } }
  return all.filter((c, i, A) => i === 0 || c.cam !== A[i - 1].cam || c.spd !== A[i - 1].spd); }
function recapStart(R) { if (RECAP.on || typeof replayStart !== 'function') return; const hud = document.getElementById('rallyhud'), html = hud ? hud.innerHTML : '';
  if (!replayStart()) return; RECAP.on = true; RECAP.R = R; STUDIO.showUI = false; try { STUDIO.cuts = recapEdit(REPLAY.rec); STUDIO.mode = 'program'; } catch (e) { console.warn('recap', e); }
  REPLAY.t = 0; REPLAY.playing = true; REPLAY.speed = 1;
  for (const id of ['rallyhud', 'rallyboard', 'msg', 'studio', 'replaybtn']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
  const el = RECAP.el = document.createElement('div'); el.id = 'recap'; el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;background:rgba(10,10,20,.72);color:#fff;font:14px ui-monospace,monospace;padding:16px 20px;border-radius:14px;max-width:80vw;max-height:80vh;overflow:auto;text-align:center';
  el.innerHTML = '<div style="font-size:12px;opacity:.7;margin-bottom:6px">RACE RECAP</div>' + html;
  const bar = document.createElement('div'); bar.style.cssText = 'margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap';
  const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:bold 14px ui-monospace,monospace;padding:8px 14px;border:0;border-radius:8px;cursor:pointer;background:#ffe24a;color:#16130a'; b.onclick = e => { e.stopPropagation(); f(); }; bar.append(b); };
  btn('Race again', () => recapEnd('again')); btn('Courses', () => recapEnd('menu')); btn('Hide results', () => { el.style.display = 'none'; }); btn('Open in the studio', () => recapEnd('studio'));
  el.append(bar); document.body.append(el); }
function recapEnd(how) { if (!RECAP.on) return; RECAP.on = false; if (RECAP.el) RECAP.el.remove(); RECAP.el = null; for (const id of ['rallyhud', 'rallyboard', 'msg', 'studio', 'replaybtn']) { const e = document.getElementById(id); if (e) e.style.visibility = ''; }
  if (how === 'studio') { STUDIO.showUI = true; STUDIO.mode = 'program'; REPLAY.playing = false; if (typeof stopRallyRace === 'function') { const keep = REPLAY.saved; stopRallyRace(); } return; }
  if (REPLAY.on) replayStop(); if (typeof stopRallyRace === 'function') stopRallyRace();
  if (how === 'again' && typeof startRallyRace === 'function') startRallyRace(); else if (typeof raceMenuShow === 'function') raceMenuShow(); }
/* keep it looping; if the studio was closed some other way (Esc), finish up */
setInterval(() => { if (!RECAP.on) return; if (!REPLAY.on) { recapEnd('menu'); return; } if (REPLAY.rec && REPLAY.t >= recDur(REPLAY.rec) - .05) { REPLAY.t = 0; REPLAY.playing = true; } }, 250);
