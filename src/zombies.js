/* ===== zombies: at night they crowd the fences round the delivery places; the farmhands shoot; the truck knocks them flying ===== */
const ZR = 21;   // fence radius round each place
const ZOMB = { list: [], meshes: null, flashes: [], groanT: 0 };
/* a fence ring round every place, with a gate gap facing the nearest track */
function buildFences() { const b = MB(), gates = [];
  for (const P of PLACES) { let best = 1e9, ga = 0; for (let a = 0; a < Math.PI * 2; a += Math.PI / 72) { const d = roadDist(P.at[0] + Math.cos(a) * ZR, P.at[1] + Math.sin(a) * ZR)[0]; if (d < best) { best = d; ga = a; } }
    P.gate = ga; const gap = 3.6 / ZR, n = 44;
    for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, dm = Math.atan2(Math.sin((a0 + a1) / 2 - ga), Math.cos((a0 + a1) / 2 - ga)); if (Math.abs(dm) < gap) continue;
      const p0 = [P.at[0] + Math.cos(a0) * ZR, 0, P.at[1] + Math.sin(a0) * ZR], p1 = [P.at[0] + Math.cos(a1) * ZR, 0, P.at[1] + Math.sin(a1) * ZR]; p0[1] = groundH(p0[0], p0[2]); p1[1] = groundH(p1[0], p1[2]);
      mbBox(b, [p0[0], p0[1] + .85, p0[2]], [.08, .9, .08], [78, 66, 52], 32);
      for (const yy of [.45, 1.05, 1.6]) mbPrism(b, [p0[0], p0[1] + yy, p0[2]], [p1[0], p1[1] + yy, p1[2]], .04, .04, [96, 82, 64], 32, 4);
      for (let w = 0; w < 6; w++) { const t = w / 6; mbPrism(b, [p0[0] + (p1[0] - p0[0]) * t, p0[1] + .1, p0[2] + (p1[2] - p0[2]) * t], [p0[0] + (p1[0] - p0[0]) * (t + .08), p0[1] + 1.55, p0[2] + (p1[2] - p0[2]) * (t + .08)], .012, .012, [70, 70, 68], 2, 3); }   // wire
      const mx = (p0[0] + p1[0]) / 2, mz = (p0[2] + p1[2]) / 2; STATIC_BOXES.push({ c: [mx, (p0[1] + p1[1]) / 2 + .8, mz], h: [Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) / 2, .8, .06], yaw: -Math.atan2(p1[2] - p0[2], p1[0] - p0[0]) }); }
    /* gate posts, and a lamp over the gate */
    for (const s of [-1, 1]) { const a = ga + s * gap, x = P.at[0] + Math.cos(a) * ZR, z = P.at[1] + Math.sin(a) * ZR, y = groundH(x, z); mbBox(b, [x, y + 1.1, z], [.12, 1.15, .12], [70, 58, 46], 32); gates.push({ P, s, x, z, y, a }); }
    { const x = P.at[0] + Math.cos(ga + gap) * ZR, z = P.at[1] + Math.sin(ga + gap) * ZR, y = groundH(x, z); mbBox(b, [x, y + 2.4, z], [.07, .09, .07], [255, 255, 255], 38); LAMPS.push({ p: [x, y + 2.35, z], r: 9, col: [1, .85, .6], s: .9, bloom: 1 }); } }
  ZOMB.gates = gates; return mbFinish(b); }
/* the gate leaves: one mesh, drawn swung open or shut */
function buildGateMesh() { const b = MB(), L = 3.5; mbBox(b, [L / 2, .9, 0], [L / 2, .05, .04], [92, 78, 60], 32); mbBox(b, [L / 2, .2, 0], [L / 2, .05, .04], [92, 78, 60], 32); mbBox(b, [L / 2, 1.55, 0], [L / 2, .05, .04], [92, 78, 60], 32);
  for (let k = 0; k <= 5; k++) mbBox(b, [k * L / 5, .88, 0], [.04, .72, .035], [92, 78, 60], 32); mbPrism(b, [0, .2, 0], [L, 1.55, 0], .03, .03, [92, 78, 60], 32, 4); return mbFinish(b); }

/* zombie bodies: hunched, arms out; baked in a few walk and push poses and three sets of rags */
function buildZombieMeshes() { const pals = [[[112, 124, 98], [62, 52, 44], [52, 58, 70]], [[120, 118, 104], [70, 78, 92], [58, 50, 42]], [[98, 112, 92], [90, 84, 74], [40, 40, 44]]], M = { walk: [], push: [] };
  const pose = (pal, legA, armF, armUp, lean, b) => { const [skin, shirt, pants] = pal, hip = [0, .92, 0], sh = [Math.sin(lean) * .62, .92 + Math.cos(lean) * .62, 0];
    for (const s of [-1, 1]) { const a = legA * s, knee = [hip[0] + Math.sin(a) * .45, hip[1] - Math.cos(a) * .45, s * .11], foot = [knee[0] + Math.sin(a * .4) * .47, .02, s * .12];
      mbPrism(b, [hip[0], hip[1], s * .1], knee, .075, .065, pants, 35, 4); mbPrism(b, knee, foot, .06, .05, pants, 35, 4); mbBox(b, [foot[0] + .06, .04, foot[2]], [.11, .04, .055], [36, 32, 30], 10); }
    mbPrism(b, hip, sh, .15, .17, shirt, 35, 4); mbPrism(b, V.add(hip, [0, .3, 0]), V.add(sh, [-.02, -.1, 0]), .17, .14, shirt.map(v => v * .85), 35, 4);
    for (const s of [-1, 1]) { const shp = V.add(sh, [0, 0, s * .2]), f = armF * (s > 0 ? 1 : .9), el = V.add(shp, [.32 * f, -.12 + armUp * .1, s * .04]), hand = V.add(el, [.3 * f, -.05 + armUp * .15, -s * .03]);
      mbPrism(b, shp, el, .055, .05, shirt, 35, 4); mbPrism(b, el, hand, .045, .035, skin, 36, 4); }
    const hd = V.add(sh, [.09, .17, 0]); mbBox(b, hd, [.1, .12, .095], skin, 36, null, p => [p[0] * Math.cos(.35) - p[1] * Math.sin(.35), p[0] * Math.sin(.35) + p[1] * Math.cos(.35), p[2]]);
    for (const s of [-1, 1]) mbBox(b, V.add(hd, [.09, .03, s * .04]), [.012, .018, .018], [20, 16, 14], 10); mbBox(b, V.add(hd, [.09, -.05, 0]), [.01, .015, .04], [40, 20, 18], 10); };
  for (const pal of pals) { const w = [], p = [];
    for (let f = 0; f < 6; f++) { const b = MB(), ph = f / 6 * Math.PI * 2; pose(pal, Math.sin(ph) * .32, 1, Math.sin(ph) * .5, .38 + Math.cos(ph * 2) * .04, b); w.push(mbFinish(b, { a: new Float32Array(4), b: new Float32Array(4) })); }
    for (let f = 0; f < 4; f++) { const b = MB(), ph = f / 4 * Math.PI * 2; pose(pal, .05 + Math.sin(ph) * .05, 1.15, 1.4 + Math.sin(ph) * .4, .5 + Math.sin(ph) * .1, b); p.push(mbFinish(b, { a: new Float32Array(4), b: new Float32Array(4) })); }
    M.walk.push(w); M.push.push(p); }
  return M; }

function zombiesWanted() { return S.zombiesOn !== false && S.lite !== true && SKY.lampsOn > .5; }
function updateZombies(dt) { if (!ZOMB.meshes) return; const night = zombiesWanted(), want = Math.round(S.zombieCount ?? 24), tp = TRUCK.body.x, spd = sv('zombieSpeed');
  for (const P of PLACES) { const near = Math.hypot(P.at[0] - tp[0], P.at[1] - tp[2]) < 260; P.zs = P.zs || []; P.spawnT = (P.spawnT || 0) - dt;
    /* arriving after dark: most of the crowd is already at the fence */
    if (night && near && !P.zs.length && want > 0 && !P.crowded) { P.crowded = true; for (let k = 0; k < Math.round(want * .7); k++) { let a; do a = Math.random() * Math.PI * 2; while (Math.abs(Math.atan2(Math.sin(a - P.gate), Math.cos(a - P.gate))) < .3);
        const tr = ZR + 1 + Math.random() * 4.5, x = P.at[0] + Math.cos(a) * tr, zz = P.at[1] + Math.sin(a) * tr; P.zs.push({ P, x, z: zz, y: groundH(x, zz), a, yaw: Math.atan2(-(P.at[1] - zz), P.at[0] - x), st: 'push', t: Math.random() * 10, pal: Math.floor(Math.random() * 3), tr, sp: (.45 + Math.random() * .45) * spd, s: .92 + Math.random() * .16 }); } }
    if (!night) P.crowded = false;
    if (night && near && P.zs.length < want && P.spawnT <= 0) { P.spawnT = .25 + Math.random() * .5; let a; do a = Math.random() * Math.PI * 2; while (Math.abs(Math.atan2(Math.sin(a - P.gate), Math.cos(a - P.gate))) < .25 && Math.random() < .7);
      const r = ZR + 18 + Math.random() * 22, x = P.at[0] + Math.cos(a) * r, z = P.at[1] + Math.sin(a) * r;
      P.zs.push({ P, x, z, y: groundH(x, z), a, yaw: 0, st: 'walk', t: Math.random() * 10, pal: Math.floor(Math.random() * 3), tr: ZR + 1 + Math.random() * 4.5, sp: (.45 + Math.random() * .45) * spd, s: .92 + Math.random() * .16 }); }
    if (!near && !night) P.zs.length = 0;
    const Z = P.zs;
    for (let i = Z.length - 1; i >= 0; i--) { const z = Z[i]; z.t += dt;
      if (z.st === 'fly') { z.vy -= 9.81 * dt; z.x += z.vx * dt; z.z += z.vz * dt; z.y += z.vy * dt; z.spin += z.spinV * dt; const g = groundH(z.x, z.z); if (z.y <= g && z.vy < 0) { z.y = g; z.st = 'down'; z.down = 6 + Math.random() * 9; z.fall = z.spin; } continue; }
      if (z.st === 'down') { z.down -= dt; if (z.down <= 0) { z.st = 'rise'; z.rt = 0; } continue; }
      if (z.st === 'rise') { z.rt += dt / 1.6; if (z.rt >= 1) z.st = night ? 'walk' : 'leave'; continue; }
      if (!night && z.st !== 'leave') z.st = 'leave';
      const dx = z.x - P.at[0], dz = z.z - P.at[1], r = Math.hypot(dx, dz) || 1;
      let mx = 0, mz = 0;
      if (z.st === 'leave') { mx = dx / r; mz = dz / r; if (r > ZR + 60) { Z.splice(i, 1); continue; } }
      else { const tx = P.at[0] + Math.cos(z.a) * z.tr, tz = P.at[1] + Math.sin(z.a) * z.tr, ddx = tx - z.x, ddz = tz - z.z, dd = Math.hypot(ddx, ddz);
        if (dd > .3) { mx = ddx / dd; mz = ddz / dd; z.st = 'walk'; } else { z.st = 'push'; mx = -dx / r * .15; mz = -dz / r * .15; } }
      /* keep a little apart from each other */
      for (const o of Z) { if (o === z || o.st === 'down' || o.st === 'fly') continue; const ex = z.x - o.x, ez = z.z - o.z, e2 = ex * ex + ez * ez; if (e2 < .36 && e2 > 1e-6) { const e = Math.sqrt(e2); mx += ex / e * (.6 - e) * 2; mz += ez / e * (.6 - e) * 2; } }
      const v = z.st === 'push' ? .1 : z.sp; z.x += mx * v * dt; z.z += mz * v * dt;
      /* the fence holds them out (and the gate too: it is a strong gate) */
      const r2 = Math.hypot(z.x - P.at[0], z.z - P.at[1]); if (r2 < ZR + .7) { z.x = P.at[0] + (z.x - P.at[0]) / r2 * (ZR + .7); z.z = P.at[1] + (z.z - P.at[1]) / r2 * (ZR + .7); }
      z.y = groundH(z.x, z.z); const want2 = z.st === 'push' ? Math.atan2(-(P.at[1] - z.z), P.at[0] - z.x) : Math.atan2(-mz, mx); z.yaw += Math.atan2(Math.sin(want2 - z.yaw), Math.cos(want2 - z.yaw)) * Math.min(1, dt * 3); } }
  /* the truck (and trailer) knock them flying */
  const hitBy = (B, half, off) => { for (const P of PLACES) for (const z of P.zs || []) { if (z.st === 'fly') continue; const l = V.add(B.toL([z.x, z.y + .9, z.z]), off);
      if (Math.abs(l[0]) < half[0] + .25 && Math.abs(l[1] - half[1]) < half[1] + .9 && Math.abs(l[2]) < half[2] + .25) { const v = B.velAt([z.x, z.y + .9, z.z]), sp = Math.hypot(v[0], v[2]); if (sp < 1.5) { /* slow: just shove them aside */ const side = B.dirW([0, 0, Math.sign(l[2]) || 1]); z.x += side[0] * dt * 3; z.z += side[2] * dt * 3; continue; }
        z.st = 'fly'; z.vx = v[0] * 1.15 + (Math.random() - .5) * 2; z.vz = v[2] * 1.15 + (Math.random() - .5) * 2; z.vy = 2 + sp * .25 + Math.random() * 2; z.spin = 0; z.spinV = (Math.random() < .5 ? -1 : 1) * (5 + sp * .5); z.spinAx = V.norm([Math.random() - .5, 0, Math.random() - .5]);
        auNoiseHit(220, 1.2, .25, Math.min(.5, sp * .03) * sv('volCargo') * sv('vol'), 'lowpass'); auTone(110, 60, .2, Math.min(.2, sp * .015) * sv('vol')); } } };
  hitBy(TRUCK.body, [2.9, .95, 1.05], TRUCK.body.com); if (TRAILER.body) hitBy(TRAILER.body, [TRAILER.cfg.len / 2, .5, TRAILER.cfg.wid / 2], [0, 0, 0]);
  /* the farmhands shoot */
  for (const p of PEOPLE) { if (!p.place || p.smoker) continue; const P = PLACES.find(q => q.id === p.place), Z = (P.zs || []).filter(z => z.st === 'walk' || z.st === 'push');
    p.aiming = night && Z.length > 0 && S.zombieShoot !== false; if (!p.aiming) continue; p.shootT = (p.shootT ?? Math.random()) - dt;
    if (p.target && Z.includes(p.target)) { const want = Math.atan2(-(p.target.z - p.z), p.target.x - p.x); p.face += Math.atan2(Math.sin(want - p.face), Math.cos(want - p.face)) * Math.min(1, dt * 6); }
    if (p.shootT <= 0) { p.shootT = (.5 + Math.random() * 1.2) / sv('zombieShotRate'); let best = null, bd = 32; for (const z of Z) { const d = Math.hypot(z.x - p.x, z.z - p.z); if (d < bd && Math.random() < .7) { bd = d; best = z; } } p.target = best; if (!best) continue;
      const f = [Math.cos(p.face), 0, -Math.sin(p.face)], gun = [p.x + f[0] * .75, p.y + 1.45, p.z + f[2] * .75];
      ZOMB.flashes.push({ p: gun, t: .07 }); for (let k = 0; k < 4; k++) emit(V.add(gun, V.mul(f, .1 + k * .06)), [0, 0, 0], [255, 220, 140, 200], .001);
      const dc = V.len(V.sub(gun, CAM.pos)); auNoiseHit(900, .7, .18, Math.min(.45, 6 / (dc + 4)) * sv('vol'), 'lowpass'); auNoiseHit(3000, 1, .06, Math.min(.25, 3 / (dc + 4)) * sv('vol'), 'highpass');
      if (Math.random() < .3) { best.st = 'down'; best.down = 5 + Math.random() * 10; best.fall = -Math.PI / 2; } } }
  for (let i = ZOMB.flashes.length - 1; i >= 0; i--) { ZOMB.flashes[i].t -= dt; if (ZOMB.flashes[i].t <= 0) ZOMB.flashes.splice(i, 1); }
  /* groans from the crowd you are near */
  ZOMB.groanT -= dt; if (ZOMB.groanT <= 0 && night) { let n = 0, nd = 1e9; for (const P of PLACES) for (const z of P.zs || []) { const d = Math.hypot(z.x - CAM.pos[0], z.z - CAM.pos[2]); if (d < 40) n++; nd = Math.min(nd, d); }
    ZOMB.groanT = n ? 2.5 / Math.sqrt(n) * (.5 + Math.random()) : 1; if (n) { const f0 = 70 + Math.random() * 50; auTone(f0, f0 * (.75 + Math.random() * .2), .9 + Math.random() * .8, Math.min(.06, 1.5 / (nd + 6)) * sv('volNight') * sv('vol'), 'sawtooth', 5); } } }
/* draw them: walkers and pushers in batches by pose; the fallen, flying and rising one by one */
function drawZombies(gl, U, draw) { if (!ZOMB.meshes) return; const groups = new Map(), singles = [];
  for (const P of PLACES) for (const z of P.zs || []) { if (V.len(V.sub([z.x, z.y, z.z], CAM.pos)) > 170) continue;
    if (z.st === 'walk' || z.st === 'push' || z.st === 'leave') { const kind = z.st === 'push' ? 'push' : 'walk', fr = kind === 'push' ? Math.floor((z.t * 2.2) % 4) : Math.floor((z.t * z.sp * 4.5) % 6), key = kind + z.pal + '_' + fr;
      if (!groups.has(key)) groups.set(key, { m: ZOMB.meshes[kind][z.pal][fr], a: [], b: [] }); const g = groups.get(key); g.a.push(z.x, z.y, z.z, z.s); g.b.push(z.yaw, 0, 0, 0); }
    else singles.push(z); }
  for (const z of singles) { const base = Q.axis([0, 1, 0], z.yaw); let q, pos = [z.x, z.y, z.z];
    if (z.st === 'fly') q = Q.mul(Q.axis(z.spinAx, z.spin), base); else if (z.st === 'down') { q = Q.mul(base, Q.axis([0, 0, 1], -Math.PI / 2 * (z.fall > 0 ? -1 : 1))); pos = V.add(pos, [0, .14, 0]); }
    else { const k = 1 - smooth(Math.min(1, z.rt)); q = Q.mul(base, Q.axis([0, 0, 1], -Math.PI / 2 * k)); pos = V.add(pos, [0, .14 * k, 0]); }
    draw(ZOMB.meshes.walk[z.pal][0], U, M4.trs(pos, q, [z.s, z.s, z.s])); }
  return groups; }
function drawZombieGroups(gl, groups) { for (const [, g] of groups) { R.setInst(g.m, new Float32Array(g.a), new Float32Array(g.b)); gl.bindVertexArray(g.m.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.m.n, g.m.it, 0, g.m.inst); } }
