/* ===== the race recap: after the finish, the results sit over a replay of the race, cut like a broadcast =====
   The editor reads the recording for what happened (drivers thrown out, big hits, jumps, overtakes) and puts the right camera on each:
   a nearby driver's cab just before someone crashes out (you see him look), the ejection cam with a touch of slow motion, then his reaction;
   a wheel cam on a big hit; a long lens from the trackside on a jump; a camera low at the back of a truck as it gets passed. Between the
   moments: cameras bolted to the trucks (side, bonnet, cab, wheel, back), the trackside cameras, the helicopter, and the cabs of drivers who are fighting each other. It loops. */
const RECAP = { on: false, el: null, R: null };
function recapCam(type, name, k, set) { const have = STUDIO.cams.find(c => c.auto && c.name === name); if (have) return have; const c = camDefaults(type); c.car = k; set(c); camAdd(c, name); c.slot = -1; c.auto = true; return c; }
function recapCamsFor(k) { const dir = (c, d) => { c.yaw = Math.atan2(d[2], d[0]); c.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); };
  return {
    cab: recapCam('rigid', 'Auto · cab ' + k, k, c => { c.pos = [.6, 1.82, .1]; dir(c, [-.75, -.16, -.22]); c.lens.fov = 82; c.fx.shake = true; c.fx.shakeAmt = .5; c.fx.blur = false; c.ground.clear = .05; }),
    wheel: recapCam('rigid', 'Auto · wheel ' + k, k, c => { c.pos = [.25, .5, -1.45]; c.yaw = .36; c.pitch = -.04; c.lens.fov = 74; c.ground.clear = .22; c.fx.lens = true; c.fx.lensAmt = 1; }),
    rear: recapCam('rigid', 'Auto · rear window ' + k, k, c => { c.pos = [-.45, 2.05, 0]; dir(c, [-1, -.2, 0]); c.lens.fov = 72; c.fx.shake = true; c.fx.shakeAmt = .35; }),   /* out the back window, over the bed and the back wheels */
    side: recapCam('rigid', 'Auto · side ' + k, k, c => { c.pos = [-.9, 1.3, 1.3]; dir(c, [1, -.06, -.13]); c.lens.fov = 70; c.fx.shakeAmt = .6; c.ground.clear = .1; }),
    hood: recapCam('rigid', 'Auto · hood ' + k, k, c => { c.pos = [1.45, 1.78, 0]; c.yaw = 0; c.pitch = -.1; c.lens.fov = 62; }),
    heli: recapCam('orbit', 'Auto · helicopter ' + k, k, c => { c.orbit = { r: 55, h: 32, speed: 7, dir: 1, phase: k }; c.lens.fov = 24; c.stab.amt = .9; }) }; }
/* read the race and cut it */
function recapEdit(rec) { if (!store.get('recapTests2', 0)) { store.set('recapTests2', 1); setS('raceRecapDrone', false); setS('raceRecapStraight', false); }   /* the drone and straightaway test switches go back off once, so the full recap (now with the panning tripods) plays */ const D = recDur(rec), N = rec.n, F = rec.frames, cams = []; for (let k = 0; k < N; k++) cams.push(recapCamsFor(k));
  const ejCam = STUDIO.cams.find(c => c.type === 'eject'), track = STUDIO.cams.filter(c => c.group === 'trackside'), pos = (k, t) => recCar(rec, k, t).p;
  const nearestTo = (k, t, max) => { let b = -1, bd = max; for (let j = 0; j < N; j++) if (j !== k) { const d = V.len(V.sub(pos(j, t), pos(k, t))); if (d < bd) { bd = d; b = j; } } return b; };
  const trackNear = p => track.length ? track.reduce((a, c) => V.len(V.sub(c.pos, p)) < V.len(V.sub(a.pos, p)) ? c : a) : null;
  const leader = t => { const s = recStandings(rec, t); return s.length ? s[0] : 0; };
  const pans = STUDIO.cams.filter(c => c.group === 'panner'), panNear = (k, t) => { const p = pos(k, t + 1), q = pos(k, t + 3); let best = null, bd = 1e9;
      for (const c of pans) { const d = Math.min(V.len(V.sub(c.pos, p)), V.len(V.sub(c.pos, q))); if (d < bd && d > 6 && d < 70) { bd = d; best = c; } } return best; };
  /* the moments */
  const ev = []; for (const e of rec.ej || []) ev.push({ t: e.t0, k: e.k, kind: 'eject', pr: 10, tl: e.tl || 2 });
  const lastHit = {}, lastAir = {}; let lastSt = null, lastPack = -99;
  for (let i = 0; i < F.length; i += 5) { const f = F[i], t = f[0];
    for (let k = 0; k < N; k++) { const o = 1 + k * RF, imp = f[o + 17], x = f[o], y = f[o + 1], z = f[o + 2];
      if (imp > 6 && !(t - (lastHit[k] ?? -9) < 4)) { lastHit[k] = t; ev.push({ t, k, kind: 'hit', pr: 6 + Math.min(3, imp / 6) }); }
      if (y - groundH(x, z) > 2.2 && !(t - (lastAir[k] ?? -9) < 5)) { lastAir[k] = t; ev.push({ t, k, kind: 'air', pr: 4 }); } }
    /* a pack drifting: two or more trucks sliding sideways within a few lengths of each other. The middle one of the bunch is the shot */
    if (t - lastPack > 7) { const sl = []; for (let k = 0; k < N; k++) { const o = 1 + k * RF, q = [f[o + 3], f[o + 4], f[o + 5], f[o + 6]], v = [f[o + 7], f[o + 8], f[o + 9]], l = Q.rot(Q.inv(q), v); if (Math.hypot(v[0], v[2]) > 6 && Math.abs(l[2]) > 2.5) sl.push(k); }
      for (const k of sl) { const grp = sl.filter(j => V.len(V.sub([f[1 + j * RF], f[2 + j * RF], f[3 + j * RF]], [f[1 + k * RF], f[2 + k * RF], f[3 + k * RF]])) < 14); if (grp.length >= 2) { grp.sort((a, b) => f[1 + b * RF + 14] - f[1 + a * RF + 14]); ev.push({ t, k: grp[Math.floor(grp.length / 2)], kind: 'pack', pr: 7 + grp.length * .3 }); lastPack = t; break; } } }
    if (i % 25 === 0) { const s = recStandings(rec, t); if (lastSt && t > 6) for (let p = 0; p < Math.min(3, s.length); p++) { const a = s[p], pb = lastSt.indexOf(a); if (pb > p) { ev.push({ t, k: a, b: s[p + 1] ?? lastSt[p], kind: 'pass', pr: 3 - p * .5 }); break; } } lastSt = s; } }
  ev.sort((a, b) => b.pr - a.pr);
  /* place the moments' shots (highest first, never on top of each other), then fill the gaps */
  const shots = [], free = (a, b) => a >= 0 && b <= D && shots.every(s => b <= s.a || a >= s.b), put = (a, b, cam, spd) => { a = Math.max(0, a); b = Math.min(D, b); if (b - a > .4 && free(a, b)) { shots.push({ a, b, cam, spd }); return true; } return false; };
  for (const e of ev) { const C = cams[e.k];
    if (e.kind === 'eject') { const w = nearestTo(e.k, e.t, 35), fl = Math.min(3, e.tl + .5);
      /* when did he start to lose it? Look back from the ejection for the moment the truck tipped past 45 degrees */
      let rs = e.t - .8; for (let tt = e.t; tt > e.t - 6 && tt > 0; tt -= .1) { const q = recCar(rec, e.k, tt).q; if (Q.rot(q, [0, 1, 0])[1] > .7) { rs = tt; break; } }
      rs = Math.min(rs, e.t - 1.1);   /* at least a second on his panicking face */ const a0 = Math.max(0, rs - 4.5), tcA = trackNear(pos(e.k, rs - 1.5)), tcB = trackNear(pos(e.k, e.t + fl * .5));
      /* his drive (the camera on his side), the outside from a distance, back in over the bonnet as he loses it, his face panicking as it goes over,
         then thrown out seen from a distance (or from another driver's bonnet if he can see it), then that driver's reaction. No ejection cam */
      let seeW = false; if (w >= 0) { const wq = recCar(rec, w, e.t).q, l = Q.rot(Q.inv(wq), V.sub(pos(e.k, e.t), pos(w, e.t))); seeW = l[0] > 4 && Math.abs(l[2]) < l[0] * .6; }
      if (free(a0, e.t + fl + 1.6)) { put(a0, rs - 2.8, C.side.id); put(rs - 2.8, rs - 1.2, tcA && V.len(V.sub(tcA.pos, pos(e.k, rs))) < 110 ? tcA.id : C.heli.id); put(rs - 1.2, rs, C.hood.id); 
        /* any other truck that can see him: its bonnet camera if he is ahead of it, its back-wheel camera if he is behind it */
        const seen = []; for (let j = 0; j < N; j++) if (j !== e.k) { const pj = pos(j, e.t), d = V.len(V.sub(pos(e.k, e.t), pj)); if (d > 70) continue; const l = Q.rot(Q.inv(recCar(rec, j, e.t).q), V.sub(pos(e.k, e.t), pj));
          if (l[0] > 4 && Math.abs(l[2]) < l[0] * .7) seen.push(cams[j].hood.id); else if (l[0] < -4 && Math.abs(l[2]) < -l[0] * .7) seen.push(cams[j].rear.id); }
        const far = seen.length ? seen[Math.floor(hash1(e.t * 3.3 + e.k) * seen.length) % seen.length] : seeW ? cams[w].hood.id : tcB && V.len(V.sub(tcB.pos, pos(e.k, e.t))) < 110 ? tcB.id : C.heli.id; const tcNear = tcB && V.len(V.sub(tcB.pos, pos(e.k, e.t))) < 90;
        /* a camera that sees him get tossed comes first: cut to it just before he leaves the seat. Only if nothing can see him do we stay in his cab
           until he is out (so you see him go), then a distant shot */
        if (seen.length || seeW || tcNear) { put(rs, e.t - .25, C.cab.id, .7); put(e.t - .25, e.t + 1.2, far, .5); put(e.t + 1.2, e.t + fl + .3, far); }
        else { put(rs, e.t + .6, C.cab.id, .7); put(e.t + .6, e.t + 1.6, far, .5); put(e.t + 1.6, e.t + fl + .3, far); }
        if (w >= 0) put(e.t + fl, e.t + fl + 1.6, cams[w].cab.id); } }
    else if (e.kind === 'hit') { const w = nearestTo(e.k, e.t, 25); if (put(e.t - 1.4, e.t + .2, C.wheel.id)) { put(e.t + .2, e.t + 1.4, C.side.id, .5); if (w >= 0) put(e.t + 1.4, e.t + 2.8, cams[w].cab.id); } }
    else if (e.kind === 'pack') { const tc = trackNear(pos(e.k, e.t)); if (tc) { const c = recapCam('tracking', 'Auto · tele ' + e.k + ' ' + e.t.toFixed(1), e.k, c => { c.pos = tc.pos.slice(); c.track.mode = 'car'; c.track.car = e.k; c.lens.fov = 9; c.lens.dof = true; c.lens.dofAmt = 1.2; });
        put(e.t - .8, e.t + 2.6, c.id, .45); } }   /* a long lens locked on the middle truck of the drifting pack, in slow motion */
    else if (e.kind === 'air' && hash1(e.t * 2.1) < .6 && panNear(e.k, e.t - 1)) put(e.t - .8, e.t + 2.2, panNear(e.k, e.t - 1).id);
    else if (e.kind === 'air') { const tc = trackNear(pos(e.k, e.t)); put(e.t - .8, e.t + 2.2, tc && V.len(V.sub(tc.pos, pos(e.k, e.t))) < 90 ? tc.id : C.heli.id); }
    else if (e.kind === 'pass' && e.b !== undefined && cams[e.b]) { const pc = hash1(e.t * 4.7) < .5 ? panNear(e.k, e.t - 2) : null; put(e.t - 2.2, e.t + .8, pc ? pc.id : cams[e.b].rear.id); } }
  /* the start and the finish */
  const st = STUDIO.cams.find(c => c.name && c.name.startsWith('Start straight')); put(0, 4, st ? st.id : cams[0].heli.id); { const tc = trackNear(pos(0, D - 2)); put(D - 4, D, tc ? tc.id : cams[0].hood.id); }
  shots.sort((a, b) => a.a - b.a); const all = []; let t = 0, n = 0;
  const heads = STUDIO.cams.filter(c => c.group === 'headon' && c.span), onRun = (c, t) => { for (let k = 0; k < N; k++) { const p = pos(k, t), A = RALLY.path[c.span[0]], B = RALLY.path[c.span[1]], ab = [B.x - A.x, B.z - A.z], L2 = ab[0] * ab[0] + ab[1] * ab[1], u = ((p[0] - A.x) * ab[0] + (p[2] - A.z) * ab[1]) / L2; if (u > -.15 && u < .55) return true; } return false; };
  const crowd = STUDIO.cams.filter(c => c.group === 'crowd'), passing = t => crowd.find(c => { for (let k = 0; k < N; k++) { const p = RALLY.path[c.at], q = pos(k, t + .8); if (Math.hypot(q[0] - p.x, q[2] - p.z) < 10) return true; } return false; });
  const fillCam = t => { const L = leader(t), r = hash1(n * 7.3 + rec.n); n++; if (hash1(n * 5.9 + 2) < .6) { const pc = panNear(L, t); if (pc) return pc.id; }   /* a panning tripod near the leader, nearly half the time */ if (r > .75) { const cr = passing(t); if (cr) return cr.id; }   /* over the spectators' shoulders as a truck blasts past */ if (r < .45) { const h = heads.find(c => onRun(c, t)); if (h) return h.id; }   /* trucks coming up a straight: the head-on long lens */
    if (r < .3) return hash1(n * 3.1) < .5 ? cams[L].side.id : cams[L].hood.id; if (r < .68) { const tc = trackNear(pos(L, t)); if (tc) return tc.id; }
    if (r < .76) return cams[L].heli.id; for (let k = 0; k < N; k++) { const w = nearestTo(k, t, 12); if (w >= 0 && hash1(k + n) < .7) return cams[k].cab.id; } return cams[L].side.id; };
  for (const s of shots.concat([{ a: D, b: D }])) { while (s.a - t > 1.2) { const len = Math.min(s.a - t, 3 + hash1(t * 1.7) * 2.5); all.push({ t, cam: fillCam(t), sub: -1 }); t += len; if (s.a - t < 1.2) break; } if (s.b > s.a) { const c = { t: s.a, cam: s.cam, sub: -1, fixed: true }; if (s.spd) { c.spd = s.spd; c.ease = .35; } all.push(c); t = s.b; } }
  /* a long lens following "the nearest truck" swings round when a different truck becomes the nearest: never let it. At that moment cut instead,
     to the camera on the side of the truck it would have swung to */
  const out = []; all.forEach((c, i) => { out.push(c); const cam = STUDIO.cams.find(x => x.id === c.cam); if (!cam || !cam.track || cam.track.mode !== 'nearest') return;
    const end = i + 1 < all.length ? all[i + 1].t : D; let who = nearestCar(cam.pos, c.t + .05);
    for (let tt = c.t + .1; tt < end - .3; tt += .1) { const w = nearestCar(cam.pos, tt); if (w !== who) { out.push({ t: tt, cam: cams[w].side.id, sub: -1 }); break; } } });
  /* never show a truck driving through another (the see-through moments after a reset): while two trucks overlap, cut to the bonnet of
     the truck furthest away, then back to what was on */
  for (let t2 = 0; t2 < D; t2 += .2) { let hit = null; for (let a = 0; a < N && !hit; a++) for (let b = a + 1; b < N; b++) if (V.len(V.sub(pos(a, t2), pos(b, t2))) < 2.4) { hit = [a, b]; break; }
    if (!hit) continue; let t3 = t2; while (t3 < D) { t3 += .2; if (V.len(V.sub(pos(hit[0], t3), pos(hit[1], t3))) >= 2.4) break; }
    const p0 = pos(hit[0], t2); let far = -1, fd = 0; for (let k = 0; k < N; k++) { const d = V.len(V.sub(pos(k, t2), p0)); if (d > fd) { fd = d; far = k; } }
    if (far >= 0 && fd > 40) { let cur = out[0]; for (const c of out) if (c.t <= t3 + .3) cur = c; out.push({ t: Math.max(0, t2 - .3), cam: cams[far].hood.id, sub: -1, fixed: true }, { t: t3 + .3, cam: cur.cam, sub: -1, fixed: true }); out.sort((x, y) => x.t - y.t);
      out.splice(0, out.length, ...out.filter(c => c.fixed || c.t < t2 - .3 || c.t > t3 + .3)); }
    t2 = t3 + .5; }
  /* variety: never cut from one kind of camera to the same kind (wheel cam to wheel cam, side mount to side mount), and never back to a camera
     used in the last few cuts. A filler shot that would repeat is swapped: after a camera on a truck, a broadcast one; after a broadcast one, a truck */
  const kind = id => { const c = STUDIO.cams.find(x => x.id === id); if (!c) return '?'; if (c.group) return c.group; const m = /Auto · (\w+)/.exec(c.name || ''); return m ? m[1] : c.type; };
  const mounted = k => ['side', 'hood', 'cab', 'wheel', 'rear'].includes(k);
  for (let i = 1; i < out.length; i++) { const c = out[i]; if (c.fixed) continue; const pk = kind(out[i - 1].cam), recent = out.slice(Math.max(0, i - 4), i).map(x => x.cam);
    if (kind(c.cam) !== pk && !recent.includes(c.cam)) continue; const L = leader(c.t), opts = [];
    if (mounted(pk)) { const tc = trackNear(pos(L, c.t)); if (tc) opts.push(tc.id); const h = heads.find(x => onRun(x, c.t)); if (h) opts.push(h.id); opts.push(cams[L].heli.id); }
    else { for (let k = 0; k < N; k++) { const w = nearestTo(k, c.t, 15); if (w >= 0) opts.push(cams[k].cab.id); } opts.push(cams[L].side.id, cams[L].hood.id, cams[L].wheel.id, cams[L].rear.id); }
    const pick = opts.find(id => kind(id) !== pk && !recent.includes(id)); if (pick) c.cam = pick; }
  /* test switch: long-distance cameras only. Each shot keeps its moment but is seen from far off: the head-on camera if the truck is on its
     straight, else the nearest trackside long lens, else the helicopter */
  if (S.raceRecapLong) for (const c of out) { const cam = STUDIO.cams.find(x => x.id === c.cam); if (!cam || cam.group === 'trackside' || cam.group === 'headon' || cam.track && cam.track.mode === 'car' && cam.lens.fov < 20) continue;
    const k = cam.car >= 0 ? cam.car : leader(c.t), p = pos(k, c.t), h = heads.find(x => { const A = RALLY.path[x.span[0]], B = RALLY.path[x.span[1]], ab = [B.x - A.x, B.z - A.z], L2 = ab[0] * ab[0] + ab[1] * ab[1], u = ((p[0] - A.x) * ab[0] + (p[2] - A.z) * ab[1]) / L2; return u > -.15 && u < .9; });
    const tc = trackNear(p); c.cam = h ? h.id : tc && V.len(V.sub(tc.pos, p)) < 150 ? tc.id : cams[k].heli.id; }
  /* test switch: straightaway shots only. At each moment the straightaway camera whose straight a truck is on (or about to come onto) is
     the shot; it holds while trucks are on it */
  if (S.raceRecapStraight) { const G = STUDIO.cams.filter(c => c.group === 'straight' && c.span);
    if (G.length) { const _on = (c, t) => { const A = RALLY.path[c.span[0]], B = RALLY.path[c.span[1]], ab = [B.x - A.x, B.z - A.z], L2 = ab[0] * ab[0] + ab[1] * ab[1], L = Math.sqrt(L2); let best = -1;
        for (let k = 0; k < N; k++) { const p = pos(k, t), u = ((p[0] - A.x) * ab[0] + (p[2] - A.z) * ab[1]) / L2, side = Math.abs((p[0] - A.x) * ab[1] - (p[2] - A.z) * ab[0]) / L; if (u > -25 / L && u < 1 && side < 30) best = Math.max(best, 1 - u); } return best; };
      /* how well a camera sees the race at a moment: the trucks inside its picture (and not too far), the one furthest up the straight scoring
         most, so a cut lands just as a truck comes round the bend */
      const sees = (c, t) => { const f = [Math.cos(c.pitch) * Math.cos(c.yaw), Math.sin(c.pitch), Math.cos(c.pitch) * Math.sin(c.yaw)], h = c.lens.fov * Math.PI / 360 * 1.6; let v = -1;
        for (let k = 0; k < N; k++) { const r = V.sub(pos(k, t), c.pos), dd = V.len(r), along = V.dot(r, f); if (along < 6 || dd > 400 || Math.acos(Math.min(1, along / dd)) > h) continue; v = Math.max(v, dd); } return v; };
      const sc = []; let cur = null, since = 0; for (let t = 0; t < D; t += .25) { const live = cur && sees(cur, t) >= 0; if (live && t - since < 7) continue;
        let pick = null, pv = -1; for (const c of G) { if (c === cur && live) continue; const v = sees(c, t + .4); if (v > pv) { pv = v; pick = c; } } if (pick && pv >= 0) { sc.push({ t, cam: pick.id, sub: -1 }); cur = pick; since = t; } }
      if (sc.length) { sc[0].t = 0; out.splice(0, out.length, ...sc); } } }
  /* test switch: drone shots only (wins over the other test switches). Acrobatic on the leader, then the rise, then rotate, round again */
  if (S.raceRecapDrone) { const dr = (m, k) => recapCam('drone', 'Auto · drone ' + m + ' ' + k, k, c => { c.drone = { mode: m }; c.lens.fov = m === 'acro' ? 92 : m === 'rise' ? 40 : 46; c.fx.shake = false; c.fx.blur = false; c.ground.clear = .6; c.group = 'drone'; });
    const sc = []; let t = 0, i = 0; while (t < D - 1) { const m = ['acro', 'rise', 'rotate'][i % 3], len = m === 'acro' ? 15 : m === 'rise' ? 9 : 7, k = leader(t); sc.push({ t, cam: dr(m, k).id, sub: -1, fixed: true }); t += len; i++; }
    out.splice(0, out.length, ...sc); }
  /* immersion: a camera standing on the ground (tripod, trackside, crowd, head-on, straightaway, panning) never shows a truck driving through
     a spectator or a board, or through the camera itself. Look ahead through each such shot; just before it would happen, cut away to the
     side camera of the truck that's on screen (pinned, so the beat doesn't nudge it later) */
  if (S.recapSpriteCut === true) { const props = RALLY.props || [], onGround = c => c && (c.type === 'tripod' || c.type === 'tracking') && !camIsCar(c);
    const fix = []; out.sort((a, b) => a.t - b.t);
    for (let i = 0; i < out.length; i++) { const c = out[i], cam = STUDIO.cams.find(x => x.id === c.cam); if (!onGround(cam)) continue; const end = i + 1 < out.length ? out[i + 1].t : D;
      for (let tt = c.t + .1; tt < end; tt += .1) { let bad = -1;
        for (let k = 0; k < N && bad < 0; k++) { const p = pos(k, tt), d = V.len(V.sub(p, cam.pos)); if (d < 3.5) { bad = k; break; } if (d > 90) continue;
          const v = camEval(cam, tt, { fast: true, noGround: true }), r = V.sub(p, v.pos); if (V.dot(r, v.f) < d * Math.cos(v.fov * Math.PI / 180 * .75)) continue;   /* not in the picture */
          for (const [px, pz] of props) if (Math.abs(px - p[0]) < 1.7 && Math.abs(pz - p[2]) < 1.7) { bad = k; break; } }
        if (bad >= 0) { const ct = Math.max(c.t + .3, tt - .5); if (ct < end - .2) fix.push({ t: ct, cam: cams[bad].side.id, sub: -1, fixed: true }); break; } } }
    if (fix.length) { out.push(...fix); out.sort((a, b) => a.t - b.t); } }
  /* ---------- broadcast rules (switch, on): every shot has trucks in it, several wherever possible; never an empty road.
     Open on a drone over the field; whenever five or more trucks are bunched, go to a drone circling the middle of the bunch. Otherwise long
     track shots (the trackside long lenses, head-on and straightaway cameras) and side-of-track shots (the panning tripods, the crowd
     cameras), alternating, each chosen for how many trucks it shows for the whole shot. Ejections keep their own sequence. ---------- */
  if (S.recapBroadcast !== false && !S.raceRecapDrone && !S.raceRecapStraight && !S.raceRecapLong) { const tan = Math.tan, ar = innerWidth / Math.max(1, innerHeight);
    /* can the camera actually see it: no hill, bank or cutting wall in between (the ground along the line of sight stays below it) */
    const clearView = (a, b) => { for (let f = .06; f < .97; f += .06) { const x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f; if (groundH(x, z) > y + .15) return false; } return true; };
    /* roadside only (the switch can bring the long lenses back): a bystander's view, trucks flying past close, from the verge or over the crowd */
    const road = c => c.group === 'crowd' || (c.group === 'panner' && /Over the crowd|Low by the verge/.test(c.name));
    const longC = S.recapLongToo ? STUDIO.cams.filter(c => c.group === 'trackside' || c.group === 'headon' || c.group === 'straight') : STUDIO.cams.filter(c => road(c) && /crowd/i.test(c.name)), sideC = STUDIO.cams.filter(c => road(c) && !longC.includes(c));
    const dr = (m, k) => recapCam('drone', 'Auto · drone ' + m + ' ' + k, k, c => { c.drone = { mode: m }; c.lens.fov = m === 'rise' ? 40 : 46; c.fx.shake = false; c.fx.blur = false; c.ground.clear = .6; c.group = 'drone'; });
    /* how many trucks a camera has in its picture at a moment. A panning camera points at the truck nearest it; a fixed one where it's set */
    const sees = (c, t) => { const hf = Math.atan(tan(c.lens.fov * Math.PI / 360) * ar) * .92, vf = c.lens.fov * Math.PI / 360 * .92, far = Math.min(260, 22 / tan(c.lens.fov * Math.PI / 360));
      let f; if (c.track && c.track.mode !== 'manual') { const k = nearestCar(c.pos, t); f = V.norm(V.sub(pos(k, t), c.pos)); } else f = dirFrom(c.yaw, c.pitch);
      let n = 0; for (let k = 0; k < N; k++) { const r = V.sub(pos(k, t), c.pos), d = V.len(r); if (d < 4 || d > far) continue; const fx = V.dot(r, f); if (fx <= 0) continue;
        const side = V.norm([f[2], 0, -f[0]]), x = Math.abs(V.dot(r, side)) / fx, y = Math.abs(r[1] - f[1] * fx) / fx; if (Math.atan(x) < hf && Math.atan(y) < vf + .2) n++; } return n; };
    /* a shot's worth: the fewest trucks it shows at any point (sampled), a little credit for the average */
    const worth = (c, a, b) => { let mn = 99, sum = 0, m = 0; for (let t = a; t <= b; t += .5) { const n = sees(c, t); mn = Math.min(mn, n); sum += n; m++; } return mn + sum / m * .15; };
    const bunch = t => { let best = -1, bn = 0; for (let k = 0; k < N; k++) { let n = 0; for (let j = 0; j < N; j++) if (V.len(V.sub(pos(j, t), pos(k, t))) < 45) n++; if (n > bn) { bn = n; best = k; } } return [best, bn]; };
    /* ejection sequences from the edit above stay as they are */
    const ejW = (rec.ej || []).map(e => [Math.max(0, e.t0 - 5), e.t0 + Math.min(3, (e.tl || 2) + .5) + 1.8]), inEj = t => ejW.some(([a, b]) => t >= a - .2 && t < b);
    const keep = out.filter(c => inEj(c.t)), sc = [];
    /* in the ejection sequences too: no long lenses unless asked; a bystander's camera by the road where it happens instead */
    if (!S.recapLongToo) for (const c of keep) { const cam = STUDIO.cams.find(x => x.id === c.cam); if (!cam || !(['trackside', 'headon', 'straight'].includes(cam.group) || /Auto · tele/.test(cam.name || ''))) continue;
      const k = cam.track && cam.track.mode === 'car' ? cam.track.car : nearestCar(cam.pos, c.t + .5), p = pos(k, c.t + .8), P = RALLY.path, M = P.length, ni = rallyNearest(p[0], p[2])[0], q = P[(ni + 6 * rallyDir() + M) % M], sd = hash1(c.t) < .5 ? 1 : -1, off = RALLY.hw + 4;
      const x = q.x + q.n[0] * sd * off, z = q.z + q.n[1] * sd * off; c.cam = recapCam('tripod', 'Auto · roadside ej ' + c.t.toFixed(1), k, cc => { cc.pos = [x, groundH(x, z) + 1.6, z]; cc.yaw = Math.atan2(p[2] - z, p[0] - x); cc.pitch = 0; cc.track.mode = 'car'; cc.track.car = k; cc.lens.fov = 50; cc.lens.dof = false; cc.group = 'panner'; cc.pv2 = true; }).id; } let t = 0, lastG = 'side', recent = [];
    { const [k] = bunch(0); sc.push({ t: 0, cam: dr('rise', Math.max(0, k)).id, sub: -1, fixed: true }); t = 5; }   /* open on a drone rising over the grid */
    while (t < D - 1) { const w = ejW.find(([a, b]) => t >= a - .2 && t < b); if (w) { t = w[1]; continue; }
      const len = Math.min(D - t, 3.2 + hash1(t * 1.3) * 1.6), nx = ejW.find(([a]) => a > t && a < t + len), b = nx ? nx[0] : t + len; if (b - t < .8) { t = b; continue; }
      const [bk, bn] = bunch(t + (b - t) / 2);
      if (bn >= Math.min(5, N) && N >= 3 && !(sc.length && /drone/.test((STUDIO.cams.find(x => x.id === sc[sc.length - 1].cam) || {}).name || ''))) { sc.push({ t, cam: dr(hash1(t) < .5 ? 'rotate' : 'acro', bk).id, sub: -1 }); t = b; continue; }
      /* long and side shots by turns; the best of the group for trucks in picture, never one of the last few cameras */
      /* a bystander's camera put down where the pack is about to pass: at the roadside, at head height, ahead of the leader by about half
         the shot's worth of driving, so the trucks come at it, fly past and go away. It pans with them (gliding along the road) */
      const extra = []; { const L = leader(t), p0 = pos(L, t), v = V.len(V.sub(pos(L, t + .5), p0)) * 2, P = RALLY.path, M = P.length, ni = rallyNearest(p0[0], p0[2])[0], dir = rallyDir();
        for (const ahead of [.45, .6]) { const q = P[(ni + Math.round(v * (b - t) * ahead / 2) * dir + 4 * M) % M], sd = hash1(t * 3.7 + ahead) < .5 ? 1 : -1, off = RALLY.hw + 3 + hash1(t * 5.1) * 3;
          const x = q.x + q.n[0] * sd * off, z = q.z + q.n[1] * sd * off; if (Math.abs(x) > 495 || Math.abs(z) > 495) continue;
          const c = recapCam('tripod', 'Auto · roadside ' + t.toFixed(1) + ' ' + ahead, L, c => { c.pos = [x, groundH(x, z) + 1.6, z]; c.yaw = Math.atan2(q.z - z, q.x - x); c.pitch = 0; c.track.mode = 'nearest'; c.lens.fov = 55; c.lens.dof = false; c.group = 'panner'; c.pv2 = true; }); extra.push(c); } }
      const grp = lastG === 'side' ? [longC, sideC.concat(extra)] : [sideC.concat(extra), longC]; let pick = null, pv = -1;
      /* rank every camera roughly, then check the best few properly: what the camera really frames, as it will move, every half second */
      const real = (c, tt) => { const v = camEval(c, tt, {}), r = V.norm(V.cross(v.f, v.up)), u = V.cross(r, v.f), tv = tan(v.fov * Math.PI / 360); let n = 0;
        for (let k = 0; k < N; k++) { const d = V.sub(pos(k, tt), v.pos), z = V.dot(d, v.f); if (z < 2 || z > (S.recapLongToo ? 300 : 42)) continue; if (Math.abs(V.dot(d, r) / z / (tv * ar)) < .9 && Math.abs(V.dot(d, u) / z / tv) < .9 && clearView(v.pos, V.add(pos(k, tt), [0, .8, 0]))) n++; } return n; };
      const realWorth = c => { let mn = 99, sum = 0, m = 0; for (let tt = t + .2; tt < b; tt += .5) { const n = real(c, tt); mn = Math.min(mn, n); sum += n; m++; } return mn + sum / Math.max(1, m) * .15; };
      for (const G of grp) { const ranked = G.filter(c => !recent.includes(c.id)).map(c => [c, worth(c, t, b) + (extra.includes(c) ? 5 : 0)]).sort((x, y) => y[1] - x[1]).slice(0, 5);
        for (const [c] of ranked) { const v = realWorth(c) + (extra.includes(c) ? .6 : 0); if (v > pv) { pv = v; pick = c; } } if (pv >= Math.min(2, N)) break; }
      if (!pick || pv < 1) { const L = leader(t); pick = cams[L].side; }   /* no roadside camera has anyone: ride along on the side of the leader */
      sc.push({ t, cam: pick.id, sub: -1 }); recent = [pick.id].concat(recent).slice(0, 4); lastG = longC.includes(pick) ? 'long' : 'side'; t = b; }
    out.splice(0, out.length, ...sc.concat(keep).sort((a, b) => a.t - b.t)); }
  /* on the beat: the radio starts the song with the recap, so the cuts that aren't pinned to a moment move to the nearest half bar of the music
     (worked out in real time, so the slow-motion stretches are allowed for) */
  const song = typeof RADIO !== 'undefined' && S.raceRadio !== false ? RADIO.songs[RADIO.i] : null;
  if (song && song.bpm) { const step = 120 / song.bpm; let wall = 0, prevT = 0, spd = 1;
    for (let i = 0; i < out.length; i++) { const c = out[i]; wall += (c.t - prevT) / spd; prevT = c.t;
      if (i > 0 && !c.fixed) { const wb = song.beat0 + Math.round((wall - song.beat0) / step) * step, nt = c.t + (wb - wall) * spd, lo = out[i - 1].t + .5, hi = i + 1 < out.length ? out[i + 1].t - .5 : D;
        if (nt > lo && nt < hi) { wall = wb; c.t = nt; prevT = nt; } }
      spd = c.spd || 1; } }
  return out.filter((c, i, A) => i === 0 || c.cam !== A[i - 1].cam || c.spd !== A[i - 1].spd); }
function recapStart(R) { if (RECAP.on || typeof replayStart !== 'function') return; const hud = document.getElementById('rallyhud'), html = hud ? hud.innerHTML : '';
  if (!replayStart()) return; RECAP.on = true; RECAP.R = R; STUDIO.showUI = false; try { STUDIO.cuts = recapEdit(REPLAY.rec); STUDIO.mode = 'program'; } catch (e) { console.warn('recap', e); }
  REPLAY.t = 0; REPLAY.playing = true; REPLAY.speed = 1;
  if (typeof RADIO !== 'undefined' && RADIO.el) { try { RADIO.el.currentTime = 0; RADIO.shown = ''; } catch (e) { } }   /* the song from the top under the recap */
  for (const id of ['rallyhud', 'rallyboard', 'msg', 'studio', 'replaybtn']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
  const el = RECAP.el = document.createElement('div'); el.id = 'recap'; el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;background:rgba(10,10,20,.72);color:#fff;font:14px ui-monospace,monospace;padding:16px 20px;border-radius:14px;max-width:80vw;max-height:80vh;overflow:auto;text-align:center';
  el.innerHTML = '<div style="font-size:12px;opacity:.7;margin-bottom:6px">RACE RECAP</div>' + html;
  const bar = document.createElement('div'); bar.style.cssText = 'margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap';
  const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:bold 14px ui-monospace,monospace;padding:8px 14px;border:0;border-radius:8px;cursor:pointer;background:#ffe24a;color:#16130a'; b.onclick = e => { e.stopPropagation(); f(); }; bar.append(b); };
  /* CONTINUE (✕ / Enter) goes on: in the career to the podium, the money and the service bay, whose NEXT RACE moves you on; outside it, back to the menu */
  const cont = () => recapEnd(typeof careerOn === 'function' && careerOn() ? 'again' : 'menu'); RECAP.cont = cont;
  btn('CONTINUE ▶  (✕ / Enter)', cont); if (!(typeof careerOn === 'function' && careerOn())) btn('Race this track again', () => recapEnd('again')); btn('Main menu', () => recapEnd('menu')); btn('Hide results', () => { el.style.display = 'none'; });  btn('Open in the studio', () => recapEnd('studio'));
  el.append(bar); document.body.append(el);
  /* after four seconds the results tuck away small into the top right corner, so the recap plays clear; click them to bring them back */
  el.style.transition = 'all .8s ease'; const tuck = () => { if (!RECAP.on || RECAP.el !== el) return; Object.assign(el.style, { left: 'auto', right: '10px', top: '10px', transform: 'scale(.55)', transformOrigin: 'top right', opacity: '.7' }); el.dataset.tucked = '1'; };
  const centre = () => { Object.assign(el.style, { left: '50%', right: 'auto', top: '50%', transform: 'translate(-50%,-50%)', transformOrigin: '', opacity: '1' }); el.dataset.tucked = ''; clearTimeout(RECAP.tt); RECAP.tt = setTimeout(tuck, 6000); };
  el.onclick = () => { if (el.dataset.tucked) centre(); }; RECAP.tt = setTimeout(tuck, 4000); }
function recapEnd(how) { if (!RECAP.on) return; RECAP.on = false; if (RECAP.el) RECAP.el.remove(); RECAP.el = null; for (const id of ['rallyhud', 'rallyboard', 'msg', 'studio', 'replaybtn']) { const e = document.getElementById(id); if (e) e.style.visibility = ''; }
  if (how === 'studio') { STUDIO.showUI = true; STUDIO.mode = 'program'; REPLAY.playing = false; if (typeof stopRallyRace === 'function') { const keep = REPLAY.saved; stopRallyRace(); } return; }
  if (REPLAY.on) replayStop(); if (typeof stopRallyRace === 'function') stopRallyRace();
  if (how === 'again' && typeof startRallyRace === 'function') startRallyRace(); else if (typeof raceMenuShow === 'function') raceMenuShow(); }
/* keep it looping; if the studio was closed some other way (Esc), finish up */
setInterval(() => { if (!RECAP.on) return; if (!REPLAY.on) { recapEnd('menu'); return; } if (REPLAY.rec && REPLAY.t >= recDur(REPLAY.rec) - .05) { REPLAY.t = 0; REPLAY.playing = true; if (typeof RADIO !== 'undefined' && RADIO.el) try { RADIO.el.currentTime = 0; } catch (e) { } } }, 250);

/* ===== the classic recap: the very first version of the recap's editing, back by request (switch: Settings > "Recap: classic edit", on by default;
   off = the later broadcast-rules edit above). Same cameras and order of moments as the first build: ejections, big hits, jumps, passes,
   filled with the leader's chase cam, trackside cameras, the helicopter and the cabs of drivers fighting each other. ===== */
function recapCam0(type, name, k, set) { const have = STUDIO.cams.find(c => c.auto && c.name === name); if (have) { if (type === 'rigid' && have.type !== 'rigid') { have.type = 'rigid'; have.stab = { mode: 'rigid', amt: .7, resp: .35 }; } return have; } const c = camDefaults(type); c.car = k; set(c); camAdd(c, name); c.slot = -1; c.auto = true; return c; }
function recapCamsFor0(k) { const dir = (c, d) => { c.yaw = Math.atan2(d[2], d[0]); c.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); };
  return {
    chase: recapCam0('chase', 'Classic · chase ' + k, k, c => { }),
    cab: recapCam0('rigid', 'Classic · eyes ' + k, k, c => { c.pos = [.4, 1.6, -.4]; dir(c, [1, -.04, 0]); c.lens.fov = 70; c.fx.shake = true; c.fx.shakeAmt = .5; c.fx.blur = false; c.ground.clear = .05; }),   /* what the driver sees: his eyes, out through the windscreen */
    cabBack: recapCam0('rigid', 'Classic · eyes looking back ' + k, k, c => { c.pos = [.4, 1.6, -.4]; dir(c, [-1, -.04, .05]); c.lens.fov = 70; c.fx.shake = true; c.fx.shakeAmt = .5; c.fx.blur = false; c.ground.clear = .05; }),   /* the driver turned round (R3) */
    wheel: recapCam0('rigid', 'Classic · wheel ' + k, k, c => { c.pos = [.25, .5, -1.45]; c.yaw = .36; c.pitch = -.04; c.lens.fov = 74; c.ground.clear = .22; c.fx.lens = true; c.fx.lensAmt = 1; }),
    rear: recapCam0('rigid', 'Classic · rear ' + k, k, c => { c.pos = [-1.7, .55, 1.25]; dir(c, [-1, -.02, .06]); c.lens.fov = 78; c.ground.clear = .22; }),
    side: recapCam0('rigid', 'Classic · side ' + k, k, c => { c.pos = [-.9, 1.3, 1.3]; dir(c, [1, -.06, -.13]); c.lens.fov = 70; c.fx.shakeAmt = .6; c.ground.clear = .1; }),
    /* bolted out on his bonnet, looking back in through the windscreen at his face: his reaction */
    face: recapCam0('rigid', 'Classic · face ' + k, k, c => { c.pos = [2.7, 2.1, -.3]; dir(c, [-2.82, -.4, .32]); c.lens.fov = 40; c.fx.shake = true; c.fx.shakeAmt = .35; c.fx.blur = false; c.ground.clear = .05; }),
    heli: recapCam0('orbit', 'Classic · helicopter ' + k, k, c => { c.orbit = { r: 55, h: 32, speed: 7, dir: 1, phase: k }; c.lens.fov = 24; c.stab.amt = .9; }) }; }
/* read the race and cut it */
function recapEdit0(rec) { const D = recDur(rec), N = rec.n, F = rec.frames, cams = []; for (let k = 0; k < N; k++) cams.push(recapCamsFor0(k));
  const ejCam = STUDIO.cams.find(c => c.type === 'eject'), track = []   /* no long trackside lenses (taken out: they didn't work) */, pos = (k, t) => recCar(rec, k, t).p;
  const nearestTo = (k, t, max) => { let b = -1, bd = max; for (let j = 0; j < N; j++) if (j !== k) { const d = V.len(V.sub(pos(j, t), pos(k, t))); if (d < bd) { bd = d; b = j; } } return b; };
  const trackNear = p => track.length ? track.reduce((a, c) => V.len(V.sub(c.pos, p)) < V.len(V.sub(a.pos, p)) ? c : a) : null;
  /* is truck j behind truck w (so w's driver has to look back to see it)? w's heading from where it was a moment before */
  const behindOf = (w, j, t) => { const a = pos(w, Math.max(0, t - .3)), b = pos(w, t), h = V.sub(b, a), d = V.sub(pos(j, t), b); return h[0] * d[0] + h[2] * d[2] < 0; };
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
      if (free(e.t - 1.3, e.t + fl + 1.6)) { const wc = w >= 0 ? (behindOf(w, e.k, e.t) ? cams[w].cabBack : cams[w].cab) : null; if (w >= 0) put(e.t - 1.3, e.t, wc.id); else put(e.t - 1.3, e.t, C.chase.id); if (ejCam) { put(e.t, e.t + 1.2, ejCam.id, .5); put(e.t + 1.2, e.t + fl, ejCam.id); } if (w >= 0) put(e.t + fl, e.t + fl + 1.8, cams[w].face.id); } }
    else if (e.kind === 'hit') { const w = nearestTo(e.k, e.t, 25); if (put(e.t - 1.4, e.t + .2, C.wheel.id)) { put(e.t + .2, e.t + 1.4, C.side.id, .5); put(e.t + 1.4, e.t + 2.8, C.face.id); if (w >= 0) put(e.t + 2.8, e.t + 4, cams[w].face.id); } }
    else if (e.kind === 'air') { const tc = trackNear(pos(e.k, e.t)); put(e.t - .8, e.t + 2.2, tc && V.len(V.sub(tc.pos, pos(e.k, e.t))) < 90 ? tc.id : C.heli.id); }
    else if (e.kind === 'pass' && e.b !== undefined && cams[e.b]) { if (put(e.t - 2.2, e.t + .8, cams[e.b].rear.id)) put(e.t + .8, e.t + 2.6, cams[e.b].face.id); } }
  /* the start and the finish */
  put(0, 4, cams[0].heli.id); put(D - 4, D, cams[0].chase.id);
  shots.sort((a, b) => a.a - b.a); const all = []; let t = 0, n = 0;
  const fillCam = t => { const L = leader(t), r = hash1(n * 7.3 + rec.n); n++;
    /* mostly faces: the leader's, or a driver with someone right on him */
    if (r < .4) { if (hash1(n * 3.1) < .5) return cams[L].face.id; for (let k = 0; k < N; k++) { const w = nearestTo(k, t, 15); if (w >= 0 && hash1(k + n * 1.7) < .6) return cams[k].face.id; } return cams[L].face.id; }
    if (r < .55) return cams[L].chase.id; if (r < .68) { const tc = trackNear(pos(L, t)); if (tc) return tc.id; }
    if (r < .76) return cams[L].heli.id; for (let k = 0; k < N; k++) { const w = nearestTo(k, t, 12); if (w >= 0 && hash1(k + n) < .7) return cams[k].cab.id; } return cams[L].side.id; };
  for (const s of shots.concat([{ a: D, b: D }])) { while (s.a - t > 1.2) { const len = Math.min(s.a - t, 3 + hash1(t * 1.7) * 2.5); all.push({ t, cam: fillCam(t), sub: -1 }); t += len; if (s.a - t < 1.2) break; } if (s.b > s.a) { const c = { t: s.a, cam: s.cam, sub: -1 }; if (s.spd) { c.spd = s.spd; c.ease = .35; } all.push(c); t = s.b; } }
  return all.filter((c, i, A) => i === 0 || c.cam !== A[i - 1].cam || c.spd !== A[i - 1].spd); }
{ const _re = recapEdit; recapEdit = function (rec) { return S.recapClassic !== false ? recapEdit0(rec) : _re(rec); }; }

/* leaving the replay: first the end-of-race screens (YOU WON! / podium, payout, high scores), then whatever was picked */
{ const _end = recapEnd; recapEnd = function (how) { const R = RECAP.R; if (RECAP.on && R && R.after && !R.afterDone) { R.afterDone = true; RECAP.chain = true; if (RECAP.el) RECAP.el.style.display = 'none'; R.after(() => { RECAP.chain = false; _end(how); }); return; } return _end(how); }; }

/* which truck the replay is looking at his face in right now (its glass is left out so he can be seen) */
function recapFaceK() { if (typeof REPLAY === 'undefined' || !REPLAY.on || !STUDIO.cuts || STUDIO.mode !== 'program') return -1; let cur = null; for (const c of STUDIO.cuts) { if (c.t <= REPLAY.t) cur = c; else break; }
  if (!cur) return -1; if (cur._fk === undefined) { const m = STUDIO.cams.find(x => x.id === cur.cam); cur._fk = m && /face/.test(m.name || '') ? m.car : -1; } return cur._fk; }
