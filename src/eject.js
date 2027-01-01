/* ===== ejection: roll a truck over (about a roll and a half) and its driver flies out; he lands with a splat, X-eyed, and tumbles to a stop =====
   He leaves through the driver's window on a thrown arc (the truck's own speed, plus up and out), arms and legs flailing, screaming. A camera
   rides the arc just ahead of his face, looking back at him, so he comes up at you with his little body trailing behind. He lands, sits a
   moment, and the truck is put back on the course with him in it. The flight is a plain arc from where and how he left, so it is written
   into the race recording as one small event and plays back exactly the same in the replay studio. Switch: Settings > Graphics. */
const EJ = { cur: null, cool: 0, G: -8.5 };
function ejOn() { return S.raceEject !== false && RACE.newTruck; }
/* where an ejected driver is at `now` (same clock as ev.t0): his hips, his heading, and whether he is flying, landed or done */
function ejQuick() { return S.raceLandBack !== false; }   /* "After landing: straight back in the truck" (the owner's choice) or lie there as a ragdoll */
function ejAt(ev, now) { const r = ejAt0(ev, now); if (r && ejQuick() && r.st !== 'fly') { if (r.rag) { r.fi = 0; const P = r.rag; r.p = [P.p[0], P.p[1], P.p[2]]; r.v = [0, 0, 0]; } if (r.dt > ev.tl + .45) r.st = 'done'; }   /* lands, stops dead, gone */ if (r && ev.end !== undefined && r.dt > ev.end) r.st = 'done'; if (r && ev.dead && r.st === 'fly') r.dead = true; return r; }
function ejAt0(ev, now) { const dt = now - ev.t0; if (dt < 0) return null;
  if (ev.tl === undefined) { let t = 0; for (; t < 6; t += 1 / 120) { const y = ev.p0[1] + ev.v0[1] * t + .5 * EJ.G * t * t, x = ev.p0[0] + ev.v0[0] * t, z = ev.p0[2] + ev.v0[2] * t; if (t > .25 && y < groundH(x, z, y) + .3) break; } ev.tl = t; }
  const ft = Math.min(dt, ev.tl), p = [ev.p0[0] + ev.v0[0] * ft, ev.p0[1] + ev.v0[1] * ft + .5 * EJ.G * ft * ft, ev.p0[2] + ev.v0[2] * ft], v = [ev.v0[0], ev.v0[1] + EJ.G * ft, ev.v0[2]];
  if (dt <= ev.tl) return { st: 'fly', p, v, dt, ev };
  /* on the ground: the worked-out path (bounces, rolls, lying still, a slow roll down a slope) */
  const P = ejPath(ev), lt = dt - ev.tl, n = P.n, i = Math.min(n - 1, Math.floor(lt * 60)), o = i * 3, f = P.F[i];
  const q = [P.p[o], P.p[o + 1], P.p[o + 2]], vq = [P.v[o], P.v[o + 1], P.v[o + 2]], r = { p: q, v: vq, dt, ev, lt, roll: P.roll[i], mode: f & 3, pose: f >> 2 }; if (P.rag) { r.rag = P; r.fi = i; }
  r.st = lt * 60 >= n ? 'done' : 'land'; return r; }
/* What happens after he first hits the ground, worked out once per ejection (so the replay is the same) at 60 steps a second:
   - each time he hits, some hits bounce him back up (more likely when he comes down hard); in the air he holds one stiff landed pose
     until he comes down again;
   - on the ground he rolls along (the roll frames turn with the distance), slowed by the ground; on a slope steep enough he keeps rolling
     slowly downhill; once he has stopped he lies there in a landed pose for a few seconds.
   Every hit is noted (where, and how fast he came down) for the dust, the blood and the mark it leaves. Modes: 0 rolling, 1 in the air (bounce), 2 lying. */
function ejRagOn() { return S.raceRagdoll !== false && S.raceDeluxe !== false; }
function ejPath(ev) { const rag = ejRagOn(); if (ev.path && !!ev.path.rag === rag) return ev.path; if (rag) return ev.path = ejRagPath(ev); const G = EJ.G, dt = 1 / 60, tl = ev.tl;
  const p = [ev.p0[0] + ev.v0[0] * tl, 0, ev.p0[2] + ev.v0[2] * tl], v = [ev.v0[0], ev.v0[1] + G * tl, ev.v0[2]]; p[1] = groundH(p[0], p[2], ev.p0[1] + ev.v0[1] * tl + .5 * G * tl * tl) + .3;   /* on the bridge deck if he came down on it */
  const H = q => hash1(ev.t0 * 3.71 + ev.k * 1.37 + (ev.pas ? 7.7 : 0) + q * 5.19), MAX = 60 * 14, out = { p: new Float32Array(MAX * 3), v: new Float32Array(MAX * 3), roll: new Float32Array(MAX), F: new Uint16Array(MAX), imp: [], n: 0 };
  let air = false, pose = 0, roll = 0, still = 0, n = 0;
  const hit = () => { const vi = Math.max(0, -v[1]), k = out.imp.length; out.imp.push({ t: n * dt, p: [p[0], p[1] - .3, p[2]], vi, dir: V.norm([v[0] || 1e-3, 0, v[2]]) });
    const chance = k === 0 ? .25 + Math.min(.6, vi / 22) : k < 3 ? .35 : 0;   /* the harder he comes down, the likelier a bounce */
    if (vi > 3.2 && H(10 + k) < chance) { air = true; v[1] = Math.min(5.5, vi * (.38 + .22 * H(20 + k))); v[0] *= .72; v[2] *= .72; pose = Math.floor(H(30 + k) * 7) % 7; }
    else { air = false; v[1] = 0; v[0] *= .8; v[2] *= .8; } };
  hit(); const lie = Math.floor(H(99) * 7) % 7;
  for (; n < MAX; n++) {
    if (air) { v[1] += G * dt; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt; const g = groundH(p[0], p[2], p[1]) + .3; if (p[1] <= g && v[1] < 0) { p[1] = g; hit(); } }
    else { const e = .4, gx = (groundH(p[0] + e, p[2], p[1]) - groundH(p[0] - e, p[2], p[1])) / (2 * e), gz = (groundH(p[0], p[2] + e, p[1]) - groundH(p[0], p[2] - e, p[1])) / (2 * e);
      const sp = Math.hypot(v[0], v[2]), ax = -9.8 * gx, az = -9.8 * gz, sa = Math.hypot(ax, az), fr = 1.6 + 1.2 * sp;   /* downhill pull; rolling drag */
      if (sp < .05 && sa < 3) { v[0] = v[2] = 0; }   /* too flat to start him rolling again */
      else { const ux = sp > 1e-3 ? v[0] / sp : 0, uz = sp > 1e-3 ? v[2] / sp : 0; v[0] += (ax - ux * fr) * dt; v[2] += (az - uz * fr) * dt; const s2 = Math.hypot(v[0], v[2]); if (sp > 1e-3 && (v[0] * ux + v[2] * uz) < 0 && sa < 3) { v[0] = v[2] = 0; } roll += s2 * dt; }
      p[0] += v[0] * dt; p[2] += v[2] * dt; p[1] = groundH(p[0], p[2], p[1]) + .3; v[1] = 0; }
    const sp = Math.hypot(v[0], v[2]), mode = air ? 1 : sp > .25 ? 0 : 2; still = mode === 2 ? still + dt : 0;
    const o = n * 3; out.p[o] = p[0]; out.p[o + 1] = p[1]; out.p[o + 2] = p[2]; out.v[o] = v[0]; out.v[o + 1] = v[1]; out.v[o + 2] = v[2]; out.roll[n] = roll; out.F[n] = mode | ((mode === 1 ? pose : lie) << 2);
    if (still > (+S.raceLieTime || 4)) { n++; break; } }
  out.n = n; out.sev = Math.max(0, ...out.imp.map(m => ejSev(m.vi))); return ev.path = out; }
/* how bad a hit is, for the blood: nothing from an ordinary roll-out, more and more from a long drop */
function ejSev(vi) { return clamp((vi - 11.5) / 7, 0, 1); }
/* which ejection, if any, is going on for truck k at time t of a recording */
function ejOfRec(rec, k, t, pas) { if (!rec || !rec.ej) return null; for (const ev of rec.ej) if (ev.k === k && !ev.pas === !pas) { const a = ejAt(ev, t); if (a && a.st !== 'done') return a; } return null; }
/* the ejection for truck k now, live or in the replay */
function ejNow(k, pas) { if (REPLAY.on) return ejOfRec(REPLAY.rec, k, REPLAY.t, pas); return ejLive(k, pas); }
/* the camera that rides the arc: ahead of him along his flight, a little above, looking back at his face */
function ejCamPose(a) { const head = V.add(a.p, [0, .3, 0]), ev = a.ev, raw = a.st === 'land' ? [a.v[0], 0, a.v[2]] : a.v;
  /* the way he is going; once he has stopped (the body lies still) keep the last good heading: a zero heading made the camera fail and show only blue sky */
  let vh = V.len(raw) > .3 ? V.norm(raw) : (ev._camH || V.norm([ev.v0[0] || 1, 0, ev.v0[2]])); if (!vh.every(Number.isFinite)) vh = [1, 0, 0]; ev._camH = vh;
  let u = V.sub([0, 1, 0], V.mul(vh, vh[1])); u = V.len(u) < .05 ? [1, 0, 0] : V.norm(u); const side = V.norm(V.cross(vh, u));
  /* the camera's own settings (Settings > Ejection camera): how far in front, how high, off to the side, swung round him, how much it shakes, a slow zoom */
  const ES = (n, d) => { const v = +S[n]; return Number.isFinite(v) ? v : d; }, sh = ES('ejCamShake', 1), zm = ES('ejCamZoom', 0), dist = clamp(ES('ejCamDist', 1.7) + zm * a.dt, .5, 25);
  const k = a.st === 'land' ? smooth(clamp((a.dt - a.ev.tl) / .8, 0, 1)) : 0, wob = (Math.sin(a.dt * 7) * .12 + (Math.sin(a.dt * 23.1) * .04 + Math.sin(a.dt * 31.7 + 1) * .03) * (sh > 1 ? sh - 1 : 0)) * sh;
  let off = V.add(V.add(V.mul(vh, dist + .6 * k), V.mul(u, ES('ejCamHeight', .85) + .9 * k)), V.mul(side, ES('ejCamSide', .35) + wob));
  { const g = ES('ejCamAngle', 0) * Math.PI / 180; if (g) { const c = Math.cos(g), s = Math.sin(g); off = [off[0] * c - off[2] * s, off[1], off[0] * s + off[2] * c]; } }   /* swung round him: 0 = in front of his face, 90 = his side, 180 = behind */
  const pos = V.add(head, off);   /* on the ground it stays close enough to see his face */
  const f = V.norm(V.sub(head, pos)); let uw = V.sub([0, 1, 0], V.mul(f, f[1])); if (V.len(uw) < .3) uw = V.sub(u, V.mul(f, V.dot(u, f))); uw = V.norm(uw);
  return { pos, at: head, up: V.norm(V.add(uw, V.mul(side, wob * .3))) }; }

/* Dirt: the colour of the ground right where he lands (grass soil, road dirt, mud, rock dust, water), from the map's own colours */
function groundCol(p) { const gt = groundType(p[0], p[2]), h = groundH(p[0], p[2]); if (SCEN.wat && h < SCEN.wat[0] - .05) return sprayCols(0); return sprayCols(gt === 3 ? 0 : gt === 2 ? 1 : gt === 1 ? 2 : (gt === 0 || gt === 4) ? 3 : 4); }
function splatCols(p) { const m = S.raceSplat || 'Dirt'; if (m === 'Snow') return [[244, 248, 255], [212, 226, 244], [255, 255, 255]];
  const c = p ? groundCol(p) : sprayCols(3); return [c, c.map(v => v * .8), c.map(v => Math.min(255, v * 1.2))]; }
const BLOOD = [[196, 12, 22], [140, 6, 14], [230, 40, 40]];
/* what he ends up covered in: snow on Snow; on Blood, blood if he came down hard enough to bleed, else the ground; otherwise the ground where he lands */
function ejCoat(ev) { const m = S.raceSplat || 'Dirt'; if (ev.coat && ev.coatM === m) return ev.coat; ejAt(ev, ev.t0); const P = ejPath(ev); ev.coatM = m;
  return ev.coat = m === 'Blood' && P.sev > .15 ? BLOOD[1] : splatCols(P.imp[0].p)[1]; }
function puff(p, v, c, spd, up, life, size, kind = 1) { const i = SPR.n < SPR.max ? SPR.n++ : Math.floor(Math.random() * SPR.max), o = i * 3, a = Math.random() * 6.283, s = (.6 + Math.random()) * spd;   /* takes a tyre-dust slot when they are all used */
  SPR.p[o] = p[0] + Math.cos(a) * .25; SPR.p[o + 1] = p[1]; SPR.p[o + 2] = p[2] + Math.sin(a) * .25; SPR.v[o] = Math.cos(a) * s + v[0] * .35; SPR.v[o + 1] = up * (.5 + Math.random()); SPR.v[o + 2] = Math.sin(a) * s + v[2] * .35;
  SPR.age[i] = 0; SPR.life[i] = life * (.7 + Math.random() * .6); SPR.size[i] = size * (.6 + Math.random() * .8); SPR.kind[i] = kind; SPR.rgb[o] = c[0]; SPR.rgb[o + 1] = c[1]; SPR.rgb[o + 2] = c[2]; }
/* one hit on the ground: a pop of dust the size of the hit; on Blood, little drops of blood as well, only from a hard hit, more the harder it was */
function ejHit(m, ev) { if (typeof voxOof === 'function') try { voxOof(m.p, m.vi, !!ev.pas); } catch (e) { }
  /* the crowd's joke and the cutaway don't depend on the dust being switched on */
  if (ejQuick() && m.t === 0 && !REPLAY.on && ev.k === 0 && !ev.pas) { if (typeof quipShow === 'function') quipShow(ev); ejCutStart(m.p); }
  if (S.raceSpray === false || typeof SPR === 'undefined') return; const p = [m.p[0], m.p[1] + .15, m.p[2]], v = V.mul(m.dir, 2), cols = splatCols(m.p), big = m.vi > 6;
  const giant = ejQuick() && m.t === 0, n = giant ? 110 : Math.round(clamp(8 + m.vi * 4.5, 8, 70));   /* the quick landing: one giant poof */
  for (let k = 0; k < n; k++) puff(p, v, cols[k % 3], giant ? 6.5 : big ? 4.2 : 1.8, giant ? 7.5 : big ? 6 : 2.6, giant ? 1.5 : big ? 1.1 : .7, giant ? .8 : big ? .55 : .3);

  const sev = ejSev(m.vi); if ((S.raceSplat || 'Dirt') === 'Blood' && sev > 0) { const nb = Math.round(25 + sev * 140); for (let k = 0; k < nb; k++) puff([p[0], p[1] + .1, p[2]], v, BLOOD[k % 3], 2 + sev * 4, 3 + sev * 4, .8, .05); }
  if (!REPLAY.on) EJ.marks.push({ rid: REC.cur && REC.cur.id, p: m.p, dir: m.dir, vi: m.vi, sev: (S.raceSplat || 'Dirt') === 'Blood' ? sev : 0, col: (S.raceSplat === 'Snow' ? [226, 232, 242] : groundCol(m.p)).map(c => c * .62), seed: m.t * 13.7 + ev.t0 }); if (EJ.marks.length > 80) EJ.marks.shift(); }
EJ.marks = [];
function ejSplats(ev) { const a = ejAt(ev, TIME); if (!a || a.st === 'fly') return; const P = ejPath(ev), lt = TIME - ev.t0 - ev.tl; ev.ii = ev.ii || 0;
  while (ev.ii < P.imp.length && P.imp[ev.ii].t <= lt && !(ev.end !== undefined && ev.tl + P.imp[ev.ii].t > ev.end)) { const m = P.imp[ev.ii]; ejHit(m, ev); try { if (V.len(V.sub(m.p, CAM.pos)) < 60) auNoiseHit(120, 1, .9, (ev.ii ? .25 : .55) * Math.min(1.4, m.vi / 9) * sv('vol'), 'lowpass'); } catch (e) { } ev.ii++; } }
/* in a replay: the hits of every recorded ejection that fall between replay times a and b */
function ejRecSplats(rec, a, b) { for (const ev of (rec && rec.ej) || []) { ejAt(ev, ev.t0); const L = ev.t0 + ev.tl; for (const m of ejPath(ev).imp) { const tb = L + m.t + 1e-4; if (ev.end !== undefined && tb > ev.t0 + ev.end) continue; if (tb > a && tb <= b) ejHit(m, ev); } } }
/* ---- marks left on the ground where a body hit: a dark dent the shape of a body along the way he was going, and on Blood a red splotch
   with spatters round it the size of the hit. They stay for the race (in a replay, every hit up to the moment shown). ---- */
function ejMarkList() { if (REPLAY.on) { const R = REPLAY, L = []; for (const ev of (R.rec && R.rec.ej) || []) { ejAt(ev, ev.t0); const P = ejPath(ev), L0 = ev.t0 + ev.tl;
      for (const m of P.imp) if (L0 + m.t <= R.t && !(ev.end !== undefined && L0 + m.t > ev.t0 + ev.end)) L.push({ p: m.p, dir: m.dir, vi: m.vi, sev: (S.raceSplat || 'Dirt') === 'Blood' ? ejSev(m.vi) : 0, col: (S.raceSplat === 'Snow' ? [226, 232, 242] : groundCol(m.p)).map(c => c * .62), seed: m.t * 13.7 + ev.t0 }); } return L; }
  const id = REC.cur && REC.cur.id; return EJ.marks.filter(m => m.rid === id); }
function ejMarksDraw(gl, U, ID) { const L = ejMarkList(); if (!L.length) return; const key = L.length + ':' + (S.raceSplat || '') + ':' + (REPLAY.on ? 'r' : 'l');
  if (key !== EJ.mkKey) { EJ.mkKey = key; const P = [], C = [], I = [];
    const blob = (cx, cz, ax, az, a, b, col, seed, nv, hy) => { hy = hy || .045; const c0 = P.length / 3; P.push(cx, groundH(cx, cz) + hy, cz); C.push(col[0], col[1], col[2], 10);
      for (let j = 0; j < nv; j++) { const t = j / nv * 6.283, r = .75 + .35 * hash1(seed + j * 1.37), lx = Math.cos(t) * a * r, lz = Math.sin(t) * b * r, x = cx + ax * lx - az * lz, z = cz + az * lx + ax * lz;
        P.push(x, groundH(x, z) + hy, z); C.push(col[0], col[1], col[2], 10); I.push(c0, c0 + 1 + j, c0 + 1 + (j + 1) % nv); } };
    for (const m of L) { const ax = m.dir[0], az = m.dir[2], len = Math.min(1.5, .65 + m.vi * .05);
      blob(m.p[0], m.p[2], ax, az, len * .5, .26, m.col, m.seed, 14);
      if (m.sev > 0) { const br = .22 + m.sev * .5; blob(m.p[0] + ax * .1, m.p[2] + az * .1, ax, az, br, br * .8, BLOOD[1], m.seed + 50, 14, .07);
        const ns = Math.round(3 + m.sev * 12); for (let k = 0; k < ns; k++) { const an = hash1(m.seed + k * 3.1) * 6.283, d = br + .15 + hash1(m.seed + k * 7.7) * (.4 + m.sev * 1.2), r = .04 + hash1(m.seed + k * 5.3) * .09;
          blob(m.p[0] + Math.cos(an) * d, m.p[2] + Math.sin(an) * d, 1, 0, r, r, BLOOD[k % 2], m.seed + k * 9, 7, .07); } } }
    EJ.mkP = new Float32Array(P); EJ.mkC = new Uint8Array(C); EJ.mkI = new Uint16Array(I.length ? I : [0]); EJ.mkN = I.length; EJ.mkDirty = true; }
  if (!EJ.mkVao) { EJ.mkVao = gl.createVertexArray(); gl.bindVertexArray(EJ.mkVao); EJ.mkBp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, EJ.mkBp); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    EJ.mkBc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, EJ.mkBc); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    EJ.mkBu = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, EJ.mkBu); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0); EJ.mkBi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, EJ.mkBi); gl.bindVertexArray(null); }
  gl.bindVertexArray(EJ.mkVao); if (EJ.mkDirty) { EJ.mkDirty = false; gl.bindBuffer(gl.ARRAY_BUFFER, EJ.mkBp); gl.bufferData(gl.ARRAY_BUFFER, EJ.mkP, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, EJ.mkBc); gl.bufferData(gl.ARRAY_BUFFER, EJ.mkC, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, EJ.mkBu); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(EJ.mkP.length / 3 * 2).fill(.999), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, EJ.mkBi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, EJ.mkI, gl.DYNAMIC_DRAW); }
  if (U.uPaint) gl.uniform4f(U.uPaint, 0, 0, 0, 0); if (U.uIsWheel) gl.uniform1f(U.uIsWheel, 0); if (U.uMud) gl.uniform1f(U.uMud, 0); if (U.uMudBox) gl.uniform4f(U.uMudBox, 0, 1, 0, 0); if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uLamp) gl.uniform1f(U.uLamp, 0);
  gl.uniformMatrix4fv(U.uM, false, ID); if (EJ.mkN) gl.drawElements(gl.TRIANGLES, EJ.mkN, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); }
/* ---- live: every truck is watched; a driver goes out only after the truck has really rolled (or flipped end over end) about
   a roll and a half without settling back on its wheels. A hard knock or a spin is not enough. ---- */
EJ.live = []; EJ.rs = new Map(); EJ.coolK = new Map();
function ejCars() { return [TRUCK, ...AIS]; }
function ejLive(k, pas) { for (const ev of EJ.live) if (ev.k === k && !ev.pas === !pas) { const a = ejAt(ev, TIME); if (a && a.st !== 'done') return a; } return null; }
/* out through their own window: the driver's side for the driver, the other side for the passenger, always thrown UP and out, never into the
   ground. The faster the truck is tumbling, the harder and higher they are flung. */
function ejLaunch(T, pas) { const B = T.body, q = B.q, o = V.sub(B.x, Q.rot(q, B.com)), side = pas ? 1 : -1, w = Math.min(14, V.len(B.w));
  const win = V.add(o, Q.rot(q, [-.12, 1.45, side * .95])), g = groundH(win[0], win[2]); if (win[1] < g + .9) win[1] = g + .9;   /* the window, or just above the ground if it is face down */
  const s = B.dirW([0, 0, side]); let h = [s[0], 0, s[2]]; if (Math.hypot(h[0], h[2]) < .3) { const f = B.dirW([1, 0, 0]); h = V.cross([f[0], 0, f[2]], [0, side, 0]); }   /* window pointing at the sky or the dirt: straight out sideways */
  h = V.norm(h); const up = (5 + 1.5 * w) * Math.sqrt(Math.max(.05, +(S.raceEjectHeight ?? .5))),   /* the slider scales how HIGH he goes (height goes with speed squared) */ v0 = V.add(V.add([B.v[0] * .6, 0, B.v[2] * .6], V.mul(h, 3 + .35 * w)), [0, up + Math.max(0, B.v[1] * .5), 0]); ejAim(T, win, v0); return { p0: win, v0 }; }
/* now and then (the "Ejection: aim at oncoming trucks" chance) the throw is nudged, within what a roll could plausibly give, so he comes down
   on the road just in front of another truck that is coming up: where that truck will be by the time he lands. Only the sideways part of the
   throw changes, and only by a believable amount; if no truck can be reached like that, he flies where he would have anyway. */
function ejAim(T, p0, v0) { if (Math.random() >= +(S.raceEjectAim ?? .1)) return; const G = EJ.G, vy = v0[1], g0 = groundH(p0[0], p0[2]);
  const Tl = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * G * (p0[1] - g0 - .3)))) / -G, nat = Math.hypot(v0[0], v0[2]); if (!(Tl > .6)) return; let best = null;
  for (const O of [TRUCK, ...AIS]) { if (O === T || !O.body) continue; const Bo = O.body, sp = Math.hypot(Bo.v[0], Bo.v[2]); if (sp < 6) continue;
    const fw = V.norm([Bo.v[0], 0, Bo.v[2]]), at = V.add(Bo.x, V.mul(fw, sp * Tl + 5 + sp * .35)), need = [(at[0] - p0[0]) / Tl, 0, (at[2] - p0[2]) / Tl];
    const dv = Math.hypot(need[0] - v0[0], need[2] - v0[2]); if (dv > 4 + nat * .45) continue; if (!best || dv < best.dv) best = { dv, need }; }
  if (best) { v0[0] = best.need[0]; v0[2] = best.need[2]; } }
function ejStart(k, T, pas) { const rec = REC.cur, L = ejLaunch(T, pas), seat = L.p0, v0 = L.v0, skin = k === 0 ? drvMyRow() : rtSkinOf(false, k - 1);
  const ws = +V.len(T.body.w).toFixed(2), ev = { k, t0: TIME, p0: seat, v0, skin, ws }; if (pas) ev.pas = 1; EJ.live.push(ev); if (k === 0 && !pas) EJ.cur = ev;
  if (rec) { rec.ej = rec.ej || []; const r = { k, t0: TIME - rec.T0, p0: seat, v0, skin, ws }; if (pas) r.pas = 1; rec.ej.push(r); }
  if (pas) { try { if (V.len(V.sub(seat, CAM.pos)) < 45) auNoiseHit(260, 1, 1.2, .45 * sv('vol'), 'bandpass'); } catch (e) { } return; }
  const near = V.len(V.sub(seat, CAM.pos)) < 45; try { if (near) auNoiseHit(200, 1, 1.4, .5 * sv('vol'), 'bandpass'); } catch (e) { }
  if (typeof announce === 'function' && S.raceEjectSay === true) announce(k === 0 ? 'Ejected!' : ((AIS[k - 1] && AIS[k - 1].name) || 'A truck') + ': driver ejected!'); }
function ejTick(dt) { if (!ejOn() || !TRUCK.body || S.pause || (typeof MENU !== 'undefined' && MENU.open) || DRIVE.plane || DRIVE.hoe) return;
  /* finished flights: the truck goes back on the course with its driver */
  for (const ev of EJ.live) ejSplats(ev);
  EJ.live = EJ.live.filter(ev => { const a = ejAt(ev, TIME); if (a && a.st !== 'done') return true; if (ev.pas || ev.handoff) return false; EJ.coolK.set(ev.k, TIME + 2.5); EJ.rs.delete(ev.k);
    if (ev.k === 0) { EJ.cur = null; resetTruck(); } else { const A = AIS[ev.k - 1]; if (A) { A.ejected = false; aiReset(A); } } return false; });
  if (RALLY.race && RALLY.race.st === 'count') return; const need = Math.max(.25, +(S.raceEjectRolls ?? 1.5)) * 2 * Math.PI;
  /* the old pickup's passenger holds on for one more full turn after the driver has gone; if the truck is still going over, out she goes */
  ejCars().forEach((T, k) => { const B = T.body, d = B && ejLive(k); if (!d || d.ev.pDone || (k === 0 ? drvMyRow() : rtSkinOf(false, k - 1)) !== 18) return; const up = B.dirW([0, 1, 0]);
    if (up[1] > .8 && (T.wheels || []).filter(w => w.contact).length >= 3) { d.ev.pCalm = (d.ev.pCalm || 0) + dt; if (d.ev.pCalm > .5) d.ev.pDone = 1; return; } d.ev.pCalm = 0;   /* back on its wheels: she stays in */
    d.ev.pRoll = (d.ev.pRoll || 0) + V.len(V.cross(B.w, up)) * dt; if (d.ev.pRoll >= 2 * Math.PI) { d.ev.pDone = 1; ejStart(k, T, true); } });
  ejCars().forEach((T, k) => { const B = T.body; if (!B || ejLive(k) || (EJ.coolK.get(k) || 0) > TIME) return; if (T.base && T.base.balance) return;   /* bikes have their own crash rules (two wheels never count as "upright" here) */ let st = EJ.rs.get(k); if (!st) EJ.rs.set(k, st = { roll: 0, calm: 0 });
    /* how far the truck has turned over, in any direction (sideways, end over end, or a diagonal tumble): the angle its roof swings through */
    const up = B.dirW([0, 1, 0]), on = (T.wheels || []).filter(w => w.contact).length, upright = up[1] > .8 && on >= 3;
    if (!upright) { st.roll += V.len(V.cross(B.w, up)) * dt; st.vmax = Math.max(st.vmax || 0, V.len(B.v) * 3.6); }
    if (upright) { st.calm += dt; if (st.calm > .5) { st.roll = 0; st.vmax = 0; } } else st.calm = 0;
    /* only a crash fast enough throws him out: the truck must have been doing at least the set speed at some point while it was going over */
    if (st.roll >= need && (st.vmax || 0) >= +(S.raceEjectSpeed ?? 20)) { if (k > 0 && AIS[k - 1]) AIS[k - 1].ejected = true; ejStart(k, T); } }); }
/* an AI truck whose driver is out is not put back by its own "I'm upside down" rule until he has landed */
{ const o = aiReset; aiReset = function (A) { if (A && A.ejected) return; return o(A); }; }
frameStep('pre', 'eject', dt => { if (!REPLAY.on) ejTick(dt); });
frameStep('post', 'eject camera', () => { if (REPLAY.on) return;
    if (EJ.cur && S.raceEjectCam !== false) { const a = ejAt(EJ.cur, TIME); if (a && a.st !== 'done') { const c = ejCamPose(a); CAM.pos = c.pos; CAM.at = c.at; CAM.up = c.up; CAM.fov = clamp((+S.ejCamFov || 64) + (+S.ejCamZoomLens || 0) * a.dt, 5, 120); } } });

/* ---- drawing the flier: the same pixel driver on a taller card (room for legs), head-first along his flight, facing the camera ---- */
function ejMesh() { if (EJ.mesh) return EJ.mesh; const b = MB(), v = [[-12, -8], [12, -8], [12, 13], [-12, 13]].map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return EJ.mesh = mbFinish(b); }
/* in the air: terrified the whole way (Panicked). Some of them (about 4 in 10, picked per ejection) wince in pain partway up and then their
   heart gives out: eyes X'd out, mouth hanging open, arms and legs gone still, before they ever hit the ground. 0 terrified, 1 pain, 2 dead */
function ejHeart(ev, dt) { if (ev.dead) return 2; ejAt(ev, ev.t0); if (ev.tl < .9) return 0; const r = hash1(ev.t0 * 9.13 + ev.k * 4.1 + (ev.pas ? 3.3 : 0));
  if (r < .3) { const td = ev.tl * (.5 + .25 * hash1(ev.t0 * 2.77 + ev.k)); return dt >= td ? 2 : dt >= td - .45 ? 1 : 0; }   /* the heart gives out */
  if (r < .6 && ev.tl > 1.4) { for (const [a, b] of ejFaints(ev)) { if (dt >= a && dt < b) return 3; if (dt >= b && dt < b + .6) return 4; } }   /* faints, comes to screaming */
  return 0; }
/* the flier's face (Deluxe columns): a moment of panic, then screaming into the wind (two frames flapping); the heart attack before he dies
   (then X eyes); out cold, then coming round; and some, near the end of a long flight, accept their fate or pray */
function ejFlyFace(ev, dt, hf) { if (ev.dead && dt < .45) return 73; if (hf === 1) return 51;   /* just knocked off a bonnet: smacked */ if (hf === 2) return 2; if (hf === 3) return 49; if (hf === 4) return 50; if (dt < .3) return 6; if (hf === 0 && dt > ev.tl - .45 && hash1(ev.t0 * 5.3 + ev.k) < .5) return 71;   /* about to hit the ground: bracing */
  const h = hash1(ev.t0 * 7.9 + ev.k * 2.3 + (ev.pas ? 4.4 : 0)); if (hf === 0 && ev.tl > 1.6 && h < .25 && dt > ev.tl * .55) return h < .125 ? 52 : 53;
  return Math.floor(dt * 9) % 2 ? 48 : 47; }
/* the faints of a flier who passes out: [start, end] times into the flight; he comes round before he lands, sometimes more than once */
function ejFaints(ev) { if (ev._fs) return ev._fs; const L = [], H = q => hash1(ev.t0 * 4.37 + ev.k * 1.9 + (ev.pas ? 2.2 : 0) + q * 3.3); let t = ev.tl * (.12 + .15 * H(1));
  for (let n = 0; n < 4; n++) { const len = .45 + .4 * H(2 + n), e = t + len; if (e > ev.tl - .35) break; L.push([t, e]); t = e + .6 + .5 * H(10 + n); } return ev._fs = L; }
/* he starts near upright and turns slowly in front of the camera: each flight its own start tilt, speed and direction (worked out from the
   event, so the replay matches); on landing he rights himself */
function ejSpin(a) { const ev = a.ev, h1 = hash1(ev.t0 * 7.31 + ev.k * 3.7 + (ev.pas ? 5.3 : 0)), h2 = hash1(ev.t0 * 3.17 + ev.k * 1.9 + (ev.pas ? 2.9 : 0)), a0 = (h1 - .5) * 1.1, w = -(.9 + 1.4 * Math.abs(h2 - .5) * 2);   /* always counterclockwise */
  /* the whip: he leaves spinning as hard as the truck was tumbling (clockwise), and the spin dies away quickly to the slow turn */
  const W0 = clamp((ev.ws ?? 10) * +(S.raceEjectSpin ?? 1.6), 4, 40), tau = .45,   /* the slider scales it */ whip = t => -W0 * tau * (1 - Math.exp(-t / tau));   /* counterclockwise on screen */
  if (a.st === 'fly') return a0 + w * a.dt + whip(a.dt); const at = a0 + w * ev.tl + whip(ev.tl), lt = a.dt - ev.tl, s = w < 0 ? -1 : 1, roll = at + s * 7 * .55 * (1 - Math.exp(-lt / .55));
  const lie = Math.round((at + s * 7 * .55 - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; return roll + (lie - roll) * smooth(clamp((lt - 1) / .6, 0, 1)); }
/* on the ground, with the Deluxe art: the owner's whole-body sprites. While he is still sliding he goes through the 8-frame roll (one frame per
   ~15 cm he travels, so a fast landing rolls him over and over); once he stops he lies in one of the 7 landed poses, picked per ejection */
function ejBodyMesh() { if (EJ.bmesh) return EJ.bmesh; const b = MB(), v = [[-20, -2], [20, -2], [20, 38], [-20, 38]].map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return EJ.bmesh = mbFinish(b); }
function ejDrawBody(gl, U, draw, a, k) { const ev = a.ev, row = ev.pas ? 20 : drvRowC(ev.skin), sp = V.len(a.v);
  const col = a.mode === 0 ? 30 + Math.floor(a.roll / .15) % 8 : 23 + a.pose;
  if (!drvDeluxeSet(gl, U, row, col)) return false; const g = [a.p[0], a.p[1] - .3, a.p[2]], cam = CAM.pos, N0 = V.sub(cam, g); N0[1] = Math.max(N0[1], 0); let N = V.len(N0) < .01 ? [0, 0, 1] : V.norm(N0);
  let Up = V.norm(V.sub([0, 1, 0], V.mul(N, N[1]))); if (!(V.len(Up) > .1)) Up = [0, 1, 0]; const R = V.norm(V.cross(Up, N)), s = .04;
  const fl = a.mode !== 2 && sp > .3 ? (V.dot(a.v, R) < 0 ? 1 : -1) : (hash1(ev.t0 * 2.1 + ev.k) < .5 ? 1 : -1);   /* rolling: head first the way he goes; lying: either way round */
  const M = [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N[0], N[1], N[2], 0, g[0], g[1], g[2], 1];
  rtPaint(gl, U, null, k === 0, k - 1); gl.uniform4f(U.uDrvA, 0, 1, 1, 4); gl.uniform4f(U.uDrvB, fl, 0, 0, 0); gl.uniform4f(U.uDrvC, 0, 1, 0, 0);
  if (U.uDrvD) { const c = ejCoat(ev); gl.uniform4f(U.uDrvD, c[0] / 255, c[1] / 255, c[2] / 255, clamp(.25 + a.lt * .25, 0, .5)); }
  draw(ejBodyMesh(), U, M); gl.uniform4f(U.uDrvT, 0, 0, 0, 0); if (U.uDrvD) gl.uniform4f(U.uDrvD, 0, 0, 0, 0); lkPaintOff(gl, U); return true; }
/* which Section 8 flying body: the face's mood picks the pose; otherwise arms windmilling and legs kicking, and once he is tipped past sideways,
   eyes hunting for the ground (down, up, left or right, wherever the ground is on his drawing) */
function ejFlyPose(ev, dt, hf, an) { const ff = ejFlyFace(ev, dt, hf);
  if (hf === 2) return 8; const M = { 73: 0, 6: 0, 51: 9, 49: 7, 50: 1, 71: 5, 52: 11, 53: 6 }; if (M[ff] !== undefined) return M[ff];
  const c = Math.cos(an), sn = Math.sin(an); if (c < .4) return c < -.6 ? 17 : (sn > 0 ? 19 : 18);
  const seg = Math.floor(dt / .7), h = hash1(ev.t0 * 3.1 + ev.k + seg * 1.7); if (h < .18) return 10; if (h < .26) return 1; if (h < .32) return 3;
  return 12 + Math.floor(dt * 11) % 4; }
function ejFlyMesh() { if (EJ.fmesh) return EJ.fmesh; const b = MB(), v = [[-20, -20], [20, -20], [20, 20], [-20, 20]].map(p => mbVert(b, [p[0], p[1], 0], [255, 255, 255], 95)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); return EJ.fmesh = mbFinish(b); }
function ejDrawFly(gl, U, draw, a, k) { if (a.st !== 'fly' || S.raceFlyBodies === false) return false; const row = a.ev.pas ? 20 : drvRowC(a.ev.skin), hf = ejHeart(a.ev, a.dt), an = ejSpin(a);
  if (!drvDeluxe2Set(gl, U, row, ejFlyPose(a.ev, a.dt, hf, an))) return false; const cam = CAM.pos, hip = a.p, N = V.norm(V.sub(cam, hip));
  let U0 = V.sub([0, 1, 0], V.mul(N, N[1])); if (V.len(U0) < .05) U0 = V.sub(CAM.up || [0, 0, 1], V.mul(N, V.dot(CAM.up || [0, 0, 1], N))); U0 = V.norm(U0); const R0 = V.norm(V.cross(U0, N));
  const Up = V.norm(V.add(V.mul(U0, Math.cos(an)), V.mul(R0, Math.sin(an)))), R = V.norm(V.cross(Up, N)), s = .04, M = [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N[0], N[1], N[2], 0, hip[0], hip[1], hip[2], 1];
  rtPaint(gl, U, null, k === 0, k - 1); gl.uniform4f(U.uDrvA, 0, 1, 1, 4); gl.uniform4f(U.uDrvB, 1, 0, 0, 0); gl.uniform4f(U.uDrvC, 0, 1, 0, 32); if (U.uDrvD) gl.uniform4f(U.uDrvD, 0, 0, 0, 0);
  draw(ejFlyMesh(), U, M); gl.uniform4f(U.uDrvT, 0, 0, 0, 0); gl.uniform4f(U.uDrvC, 0, 0, 0, 0); lkPaintOff(gl, U); return true; }
function ejDraw(gl, U, draw, a, k) { if (!U.uDrvA) return; if (a.st === 'land' && a.rag) { ejDrawRag(gl, U, draw, a, k); return; } if (a.st === 'land' && ejDrawBody(gl, U, draw, a, k)) return; if (ejDrawFly(gl, U, draw, a, k)) return; const cam = CAM.pos, hip = a.p, N = V.norm(V.sub(cam, hip));
  let U0 = V.sub([0, 1, 0], V.mul(N, N[1])); if (V.len(U0) < .05) U0 = V.sub(CAM.up || [0, 0, 1], V.mul(N, V.dot(CAM.up || [0, 0, 1], N))); U0 = V.norm(U0); const R0 = V.norm(V.cross(U0, N)), an = ejSpin(a);
  const Up = V.norm(V.add(V.mul(U0, Math.cos(an)), V.mul(R0, Math.sin(an)))), R = V.norm(V.cross(Up, N)), s = .04;
  const M = [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N[0], N[1], N[2], 0, hip[0], hip[1], hip[2], 1];
  rtPaint(gl, U, null, k === 0, k - 1); const hf = a.st === 'fly' ? ejHeart(a.ev, a.dt) : 0, limp = hf === 2 || hf === 3, ph = a.dt * (a.st === 'fly' ? 13 : 3);
  /* limp (dead or out cold): arms and legs drift slowly in the wind, not frozen; otherwise flailing */
  const bx = limp ? .55 + .3 * Math.sin(a.dt * 2.3) : Math.sin(ph), by = limp ? -.55 + .3 * Math.sin(a.dt * 1.9 + 1) : Math.sin(ph * 1.37 + 1);
  gl.uniform4f(U.uDrvA, 0, 1, 1, a.st === 'fly' ? 2 : 3); gl.uniform4f(U.uDrvB, bx, by, 0, 0); gl.uniform4f(U.uDrvC, 0, 1, hf === 2 ? 1 : 0, 0);
  const row = a.ev.pas ? 20 : drvRowC(a.ev.skin), ff = a.st !== 'fly' ? 0 : ejFlyFace(a.ev, a.dt, hf); drvDeluxeSet(gl, U, row, ff); ejBodyCols(gl, U, row, false);
  if (U.uDrvG && [41, 51, 53, 71, 72, 73].includes(ff)) { const c = DELUXE_BODY[row]; gl.uniform4f(U.uDrvG, c[2][0] / 255, c[2][1] / 255, c[2][2] / 255, 1); }   /* praying, clutching his chest, hands up: the drawing has its hands, so no stick arms */
  if (U.uDrvD) { const c = ejCoat(a.ev), amt = a.st === 'land' ? clamp(.25 + a.lt * .25, 0, .5) : 0; gl.uniform4f(U.uDrvD, c[0] / 255, c[1] / 255, c[2] / 255, amt); }
  draw(ejMesh(), U, M); if (U.uDrvT) gl.uniform4f(U.uDrvT, 0, 0, 0, 0); if (U.uDrvD) gl.uniform4f(U.uDrvD, 0, 0, 0, 0); if (U.uDrvE) gl.uniform4f(U.uDrvE, 0, 0, 0, 0); lkPaintOff(gl, U); }
{ const o = drawPlane; drawPlane = function (gl, U, draw) { o(gl, U, draw); if (!ejOn()) return; try { ejMarksDraw(gl, U, EJ.ID || (EJ.ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]))); } catch (e) { console.warn('marks', e); } try { const L = REPLAY.on ? (REPLAY.rec.ej || []) : EJ.live, now = REPLAY.on ? REPLAY.t : TIME; for (const ev of L) { const a = ejAt(ev, now); if (a && a.st !== 'done' && V.len(V.sub(a.p, CAM.pos)) < 140) ejDraw(gl, U, draw, a, ev.k); } } catch (e) { console.warn('eject draw', e); } }; }
/* the seat is empty while he is out */
{ const o = drvDraw; drvDraw = function (gl, U, draw, T, k, mp, q, noDriver) { DRV_NOPAS = ejOn() && !!ejNow(k, 1); try { return o(gl, U, draw, T, k, mp, q, noDriver || (ejOn() && !!ejNow(k))); } finally { DRV_NOPAS = false; } }; }

/* ===== ragdoll: on the ground the body is a little physics puppet instead of the drawn poses =====
   14 points (head, neck, shoulders, elbows, hands, hips, knees, feet) joined by fixed lengths: the head, shoulders and hips are held in one
   stiff block, the arms and legs swing free at the joints. Gravity pulls, the ground pushes back and drags, so he bounces, flops, rolls over
   and over, slides down slopes and comes to rest any way up. Worked out once per ejection at 60 steps a second from where and how fast he
   lands, with a spin picked per ejection, so the replay is the same. Drawn as cartoon arms, legs and body in the character's own colours,
   with his Deluxe head on top, dead (X eyes), turning with the body. Switch: Settings > Graphics > Ragdoll bodies. */
const RAG = { L: [[0, .62, 0], [0, .42, 0], [0, .38, -.17], [0, .38, .17], [0, .1, -.09], [0, .1, .09], [.04, .24, -.25], [.08, .12, -.27], [.04, .24, .25], [.08, .12, .27], [.06, -.04, -.1], [0, -.18, -.11], [.06, -.04, .1], [0, -.18, .11]],
  R: [.2, .06, .06, .06, .07, .07, .045, .05, .045, .05, .05, .06, .05, .06], BLOCK: [0, 1, 2, 3, 4, 5], LIMB: [[2, 6], [6, 7], [3, 8], [8, 9], [4, 10], [10, 11], [5, 12], [12, 13]] };
function ejRagPath(ev) { const G = EJ.G, dt = 1 / 60, tl = ev.tl, N = 14, MAX = 60 * 14, H = q => hash1(ev.t0 * 3.71 + ev.k * 1.37 + (ev.pas ? 7.7 : 0) + q * 5.19);
  const v0 = [ev.v0[0], ev.v0[1] + G * tl, ev.v0[2]], c0 = [ev.p0[0] + ev.v0[0] * tl, 0, ev.p0[2] + ev.v0[2] * tl]; c0[1] = groundH(c0[0], c0[2], ev.p0[1] + ev.v0[1] * tl + .5 * G * tl * tl) + .32;
  /* a random way up to land in, and a tumble about a random axis, faster the faster he came in */
  const ax = V.norm([H(1) - .5, H(2) - .5, H(3) - .5]), an = (H(4) - .5) * 1.2, qa = [ax[0] * Math.sin(an / 2), ax[1] * Math.sin(an / 2), ax[2] * Math.sin(an / 2), Math.cos(an / 2)];
  const hd = V.norm([v0[0] || .01, 0, v0[2]]), yaw = Math.atan2(-hd[2], hd[0]), qy = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
  const wax = V.norm(V.add(V.cross([0, 1, 0], hd), V.mul([H(5) - .5, H(6) - .5, H(7) - .5], .8))), wm = Math.min(14, 3 + V.len(v0) * .45), w = V.mul(wax, wm);
  const x = new Float32Array(N * 3), px = new Float32Array(N * 3), rot = p => Q.rot(qy, Q.rot(qa, p)), cen = rot([0, .1, 0]);
  for (let i = 0; i < N; i++) { const r = V.sub(rot(RAG.L[i]), cen), p = V.add(c0, r), vel = V.add(v0, V.cross(w, r)); x.set(p, i * 3); px.set(V.sub(p, V.mul(vel, dt)), i * 3); }
  const rest = []; const pair = (a, b) => rest.push([a, b, V.len(V.sub(RAG.L[a], RAG.L[b]))]);
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) pair(a, b); for (const [a, b] of RAG.LIMB) pair(a, b); pair(2, 7); pair(3, 9); pair(4, 11); pair(5, 13);   /* the last four only stop elbows and knees folding flat */
  const lim = rest.slice(-4).map(r => r[2]); for (let j = 0; j < 4; j++) rest[rest.length - 4 + j][3] = 1;
  const out = { rag: true, N, pts: new Float32Array(MAX * N * 3), p: new Float32Array(MAX * 3), v: new Float32Array(MAX * 3), roll: new Float32Array(MAX), F: new Uint16Array(MAX), imp: [], n: 0 };
  out.imp.push({ t: 0, p: [c0[0], c0[1] - .32, c0[2]], vi: Math.max(0, -v0[1]), dir: hd }); let lastHit = 0, still = 0, n = 0;
  let held = false;
  for (; n < MAX; n++) { const t = n * dt; if (held) { out.pts.copyWithin(n * N * 3, (n - 1) * N * 3, n * N * 3); out.p.copyWithin(n * 3, (n - 1) * 3, n * 3); still += dt; if (still > .6 + (+S.raceLieTime || 4)) { n++; break; } continue; }
    for (let i = 0; i < N; i++) { const o = i * 3, vx = (x[o] - px[o]) * .995, vy = (x[o + 1] - px[o + 1]) * .995, vz = (x[o + 2] - px[o + 2]) * .995; px[o] = x[o]; px[o + 1] = x[o + 1]; px[o + 2] = x[o + 2]; x[o] += vx; x[o + 1] += vy + G * dt * dt; x[o + 2] += vz; }
    for (let it = 0; it < 6; it++) { for (const c of rest) { const a = c[0] * 3, b = c[1] * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
        if (c[3] && d >= c[2] * .55) continue; const k = (c[3] ? (d - c[2] * .55) : (d - c[2])) / d * .5; x[a] += dx * k; x[a + 1] += dy * k; x[a + 2] += dz * k; x[b] -= dx * k; x[b + 1] -= dy * k; x[b + 2] -= dz * k; }
      for (let i = 0; i < N; i++) { const o = i * 3, g = groundH(x[o], x[o + 2], x[o + 1] + .5) + RAG.R[i]; if (x[o + 1] < g) { const vy = (x[o + 1] - px[o + 1]) / dt;
          if (it === 0 && (i === 0 || i === 4) && vy < -3 && t - lastHit > .35 && t > .2) { lastHit = t; out.imp.push({ t, p: [x[o], g - RAG.R[i], x[o + 2]], vi: -vy, dir: V.norm([x[o] - px[o] || .01, 0, x[o + 2] - px[o + 2]]) }); }
          x[o + 1] = g; px[o + 1] = vy < 0 ? g + vy * dt * .32 : g;   /* stopped by the ground, with a little bounce */ if (it === 0) { const f = +(S.raceRagGrip ?? .05); px[o] += (x[o] - px[o]) * f; px[o + 2] += (x[o + 2] - px[o + 2]) * f; } }   /* drag along the ground, once a step */ } }   /* drag along the ground */
    let cx = 0, cy = 0, cz = 0, sp = 0; for (let i = 0; i < N; i++) { const o = i * 3; cx += x[o]; cy += x[o + 1]; cz += x[o + 2]; sp = Math.max(sp, Math.hypot(x[o] - px[o], x[o + 1] - px[o + 1], x[o + 2] - px[o + 2]) / dt); }
    out.pts.set(x, n * N * 3); const o = n * 3; out.p[o] = cx / N; out.p[o + 1] = cy / N; out.p[o + 2] = cz / N;
    const o4 = 4 * 3, o5 = 5 * 3; out.v[o] = (x[o4] + x[o5] - px[o4] - px[o5]) / 2 / dt; out.v[o + 1] = 0; out.v[o + 2] = (x[o4 + 2] + x[o5 + 2] - px[o4 + 2] - px[o5 + 2]) / 2 / dt;
    still = sp < .25 ? still + dt : 0; if (still > .6) held = true;   /* settled: from here he lies exactly still */
    if (still > .6 + (+S.raceLieTime || 4)) { n++; break; } }
  out.n = n; out.sev = Math.max(0, ...out.imp.map(m => ejSev(m.vi))); return out; }
/* the body's colours for the shader (flier's arms and legs) */
function ejBodyCols(gl, U, row, headOnly) { if (!U.uDrvE || typeof DELUXE_BODY === 'undefined') return; const c = DELUXE_BODY[row] || DELUXE_BODY[0];
  gl.uniform4f(U.uDrvE, c[0][0] / 255, c[0][1] / 255, c[0][2] / 255, headOnly ? 1 : 0); gl.uniform4f(U.uDrvF, c[1][0] / 255, c[1][1] / 255, c[1][2] / 255, 0); gl.uniform4f(U.uDrvG, c[2][0] / 255, c[2][1] / 255, c[2][2] / 255, 0); }
/* flat-coloured shapes built each frame (camera-facing limbs, joints), drawn like the tyre spray: one small reusable buffer set */
function flatDraw(gl, U, h, P, C, I) { if (!I.length) return; if (!h.vao) { h.vao = gl.createVertexArray(); gl.bindVertexArray(h.vao); h.bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, h.bp); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    h.bc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, h.bc); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0); h.bu = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, h.bu); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    h.bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h.bi); gl.bindVertexArray(null); }
  gl.bindVertexArray(h.vao); gl.bindBuffer(gl.ARRAY_BUFFER, h.bp); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, h.bc); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(C), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, h.bu); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P.length / 3 * 2).fill(.999), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.DYNAMIC_DRAW);
  if (U.uPaint) gl.uniform4f(U.uPaint, 0, 0, 0, 0); if (U.uIsWheel) gl.uniform1f(U.uIsWheel, 0); if (U.uMud) gl.uniform1f(U.uMud, 0); if (U.uMudBox) gl.uniform4f(U.uMudBox, 0, 1, 0, 0); if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uLamp) gl.uniform1f(U.uLamp, 0);
  gl.uniformMatrix4fv(U.uM, false, EJ.ID || (EJ.ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]))); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); }
function ejDrawRag(gl, U, draw, a, k) { const P = a.rag, N = P.N, b = a.fi * N * 3, pt = i => [P.pts[b + i * 3], P.pts[b + i * 3 + 1], P.pts[b + i * 3 + 2]], ev = a.ev, row = ev.pas ? 20 : drvRowC(ev.skin);
  const cols = (typeof DELUXE_BODY !== 'undefined' && DELUXE_BODY[row]) || [[200, 40, 40], [40, 40, 60], [230, 190, 150]], coat = ejCoat(ev), ca = clamp(.25 + a.lt * .25, 0, .5) * .6;
  const tint = c => c.map((v, j) => Math.round(v + (coat[j] - v) * ca)), shirt = tint(cols[0]), pants = tint(cols[1]), hand = tint(cols[2]), shoe = pants.map(v => v * .45);
  const cam = CAM.pos, Pv = [], Cv = [], Iv = [];
  const vert = (p, c) => { Pv.push(p[0], p[1], p[2]); Cv.push(c[0], c[1], c[2], 10); return Pv.length / 3 - 1; };
  const disc = (p, r, c) => { const n = V.norm(V.sub(cam, p)), u = V.norm(V.cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = V.cross(n, u), c0 = vert(p, c);
    for (let j = 0; j < 8; j++) { const t = j / 8 * 6.283; vert(V.add(p, V.add(V.mul(u, Math.cos(t) * r), V.mul(w, Math.sin(t) * r))), c); Iv.push(c0, c0 + 1 + j, c0 + 1 + (j + 1) % 8); } };
  const seg = (p, q, r, c) => { const d = V.sub(q, p), n = V.norm(V.sub(cam, V.mul(V.add(p, q), .5))); let s = V.cross(d, n); if (V.len(s) < 1e-5) s = V.cross([0, 1, 0], n); s = V.mul(V.norm(s), r);
    const i0 = vert(V.add(p, s), c), i1 = vert(V.sub(p, s), c), i2 = vert(V.sub(q, s), c), i3 = vert(V.add(q, s), c); Iv.push(i0, i1, i2, i0, i2, i3); disc(p, r, c); disc(q, r, c); };
  const X = []; for (let i = 0; i < N; i++) X.push(pt(i)); const mid = (i, j) => V.mul(V.add(X[i], X[j]), .5);
  /* the same little figure as in the air: his Deluxe head-and-shoulders card, laid the way the body lies, with plain stick arms and legs
     (fixed lengths, as drawn on the flier) swinging where the physics puts his hands and feet */
  const hp = mid(4, 5), sh = mid(2, 3), N0 = V.norm(V.sub(cam, hp)), tu = V.sub(sh, hp); let Up = V.sub(tu, V.mul(N0, V.dot(tu, N0)));
  if (V.len(Up) < .35 * V.len(tu) && ev._up) Up = ev._up; Up = V.len(Up) < 1e-4 ? [0, 1, 0] : V.norm(Up);   /* lying straight at the camera: keep the way he was turned */
  if (ev._up && V.dot(ev._up, Up) < .995) Up = V.norm(V.add(V.mul(ev._up, .6), V.mul(Up, .4))); ev._up = Up;   /* turn smoothly, never snap */
  /* the first quarter second on the ground: ease over from how he was turned and where he was in the air, so the landing does not jump */
  if (a.lt < .25) { const f = ejAt0(ev, ev.t0 + ev.tl - 1e-4), pf = f.p, Nf = V.norm(V.sub(cam, pf)); let U0 = V.sub([0, 1, 0], V.mul(Nf, Nf[1])); U0 = V.len(U0) < .05 ? Up : V.norm(U0);
    const R0 = V.norm(V.cross(U0, Nf)), an = ejSpin({ ev, st: 'fly', dt: ev.tl }), UpF = V.norm(V.add(V.mul(U0, Math.cos(an)), V.mul(R0, Math.sin(an)))), w = smooth(clamp(a.lt / .25, 0, 1));
    Up = V.norm(V.add(V.mul(UpF, 1 - w), V.mul(Up, w))); for (let j = 0; j < 3; j++) hp[j] = pf[j] * (1 - w) + hp[j] * w; ev._up = Up; }
  const R = V.norm(V.cross(Up, N0)), u = .04, at = (x, y) => V.add(hp, V.add(V.mul(R, x * u), V.mul(Up, y * u)));
  const dirTo = (from, a, b, len) => { let d = V.sub(X[b], X[a]); d = V.len(d) < 1e-4 ? V.mul(Up, -1) : V.norm(d); return V.add(from, V.mul(d, len * u)); };
  const sL = at(-4.6, 3.2), sR = at(4.6, 3.2), hL = at(-2, .5), hR = at(2, .5), aL = dirTo(sL, 2, 7, 5.2), aR = dirTo(sR, 3, 9, 5.2), fL = dirTo(hL, 4, 11, 7), fR = dirTo(hR, 5, 13, 7);
  if (a.lt < .25) { /* hands and feet ease over from where they were flailing in the air at the moment he landed */
    const hf = ejHeart(ev, ev.tl), limp = hf === 2 || hf === 3, ph = ev.tl * 13, bx = limp ? .55 + .3 * Math.sin(ev.tl * 2.3) : Math.sin(ph), by = limp ? -.55 + .3 * Math.sin(ev.tl * 1.9 + 1) : Math.sin(ph * 1.37 + 1);
    const a1 = 2.3 + 1.1 * bx, a2 = .84 - 1.1 * by, l1 = .55 * bx, l2 = .55 * by, w = smooth(clamp(a.lt / .25, 0, 1)), mix = (P, x, y) => { const F = at(x, y); for (let j = 0; j < 3; j++) P[j] = F[j] * (1 - w) + P[j] * w; };
    mix(aL, -4.6 + 5.2 * Math.cos(a1), 3.2 + 5.2 * Math.sin(a1)); mix(aR, 4.6 + 5.2 * Math.cos(a2), 3.2 + 5.2 * Math.sin(a2)); mix(fL, -2.6 - 2.2 * Math.sin(l1), -6.5 + Math.abs(l1)); mix(fR, 2.6 + 2.2 * Math.sin(l2), -6.5 + Math.abs(l2)); }
  /* the card stands up toward the camera; lift the whole figure so no corner of it sinks into the ground */
  let lift = 0; for (const q of [at(-7, -1.7), at(7, -1.7), at(-7, 12.6), at(7, 12.6), aL, aR, fL, fR]) lift = Math.max(lift, groundH(q[0], q[2]) + .03 - q[1]);
  const LF = [0, lift, 0]; for (const q of [sL, sR, hL, hR, aL, aR, fL, fR, hp]) { q[1] += lift; }
  seg(hL, fL, .95 * u, pants); seg(hR, fR, .95 * u, pants); seg(sL, aL, .9 * u, shirt); seg(sR, aR, .9 * u, shirt); disc(aL, 1.2 * u, hand); disc(aR, 1.2 * u, hand);
  flatDraw(gl, U, EJ.rh || (EJ.rh = {}), Pv, Cv, Iv);
  /* the head-and-shoulders card, dead (X eyes), just in front of the sticks so they come out from behind it */
  if (!drvDeluxeSet(gl, U, row, 0)) return; const o = V.add(hp, V.mul(N0, .05)), s = .04;   /* hp already lifted */
  rtPaint(gl, U, null, k === 0, k - 1); gl.uniform4f(U.uDrvA, 0, 1, 1, 3); gl.uniform4f(U.uDrvB, 0, 0, 0, 0); gl.uniform4f(U.uDrvC, 0, 1, 0, 0); ejBodyCols(gl, U, row, true);
  if (U.uDrvD) gl.uniform4f(U.uDrvD, coat[0] / 255, coat[1] / 255, coat[2] / 255, clamp(.25 + a.lt * .25, 0, .5));
  draw(ejMesh(), U, [R[0] * s, R[1] * s, R[2] * s, 0, Up[0] * s, Up[1] * s, Up[2] * s, 0, N0[0], N0[1], N0[2], 0, o[0], o[1], o[2], 1]);
  gl.uniform4f(U.uDrvT, 0, 0, 0, 0); if (U.uDrvD) gl.uniform4f(U.uDrvD, 0, 0, 0, 0); if (U.uDrvE) gl.uniform4f(U.uDrvE, 0, 0, 0, 0); lkPaintOff(gl, U); }

/* ---- skip: press Look behind while you are flying or lying there and you are back in your truck straight away ---- */
function ejSkip() { const ev = EJ.cur; if (!ev || REPLAY.on) return; const dt = TIME - ev.t0; ev.end = dt; const rec = REC.cur; if (rec && rec.ej) for (const r of rec.ej) if (r.k === ev.k && !r.pas && Math.abs(r.t0 - (ev.t0 - rec.T0)) < 1e-3) r.end = dt; }
{ let prev = false; frameStep('pre', 'eject skip on look-back', () => { const lb = !!CAM.lookBack; if (lb && !prev && EJ.cur && !REPLAY.on) ejSkip(); prev = lb; }); }
/* ---- hit by a truck: a flier (or a body on the ground) that a truck runs into is knocked on: thrown up and forward off the bonnet,
   dead from then on. The old flight ends there and a new one starts, both written into the recording, so the replay shows the same. ---- */
function ejHits() { if (REPLAY.on || !ejOn()) return; const cars = [TRUCK, ...AIS], rec = REC.cur;
  for (const ev of EJ.live.slice()) { if (ev.end !== undefined) continue; const a = ejAt(ev, TIME); if (!a || a.st === 'done') continue;
    for (let k = 0; k < cars.length; k++) { const T = cars[k], B = T.body; if (!B || (k === ev.k && TIME - ev.t0 < 1.2)) continue; const sp = Math.hypot(B.v[0], B.v[2]); if (sp < 4) continue;
      const l = Q.rot(Q.inv(B.q), V.sub(a.p, B.x)); if (Math.abs(l[0]) > 2.9 || Math.abs(l[2]) > 1.15 || l[1] < -1.2 || l[1] > 1.6) continue;
      const fw = B.dirW([1, 0, 0]), up = 3.5 + sp * .3, v0 = [B.v[0] * 1.1 + (Math.random() - .5) * 3, up, B.v[2] * 1.1 + (Math.random() - .5) * 3], p0 = V.add(a.p, V.add(V.mul(fw, .6), [0, .4, 0]));
      const dt = TIME - ev.t0, nev = { k: ev.k, t0: TIME, p0, v0, skin: ev.skin, dead: 1 }; if (ev.pas) nev.pas = 1; ev.end = dt; ev.handoff = 1;
      if (rec && rec.ej) { for (const r of rec.ej) if (r.k === ev.k && !r.pas === !ev.pas && Math.abs(r.t0 - (ev.t0 - rec.T0)) < 1e-3) r.end = dt; const r2 = { k: ev.k, t0: TIME - rec.T0, p0, v0, skin: ev.skin, dead: 1 }; if (ev.pas) r2.pas = 1; rec.ej.push(r2); }
      EJ.live.push(nev); if (EJ.cur === ev) EJ.cur = nev; try { if (typeof voxOof === 'function') voxOof(a.p, 14, !!ev.pas); auNoiseHit(140, 1, .5, .5 * sv('vol'), 'lowpass'); } catch (e) { }
      if (typeof splat === 'function') splat(a.p, B.v, 30, true); break; } } }
frameStep('post', 'eject hits', () => ejHits());

/* ---- nobody at the wheel: while a driver is out of his truck it does not drive (no throttle, no steering, brakes on) ---- */
{ const o = controls; controls = function (dt) { o(dt); if (typeof REPLAY !== 'undefined' && REPLAY.on) return; if (ejOn() && ejLive(0)) { TRUCK.throttle = 0; TRUCK.brake = .6; TRUCK.steerIn = 0; } }; }
{ const o = aiDrive; aiDrive = function (dt, A) { o(dt, A); if (A && A.ejected) { A.throttle = 0; A.brake = .6; A.steerIn = 0; } }; }
/* ---- "Right the truck" (the PlayStation centre button / touchpad by default) while you are thrown out: straight back into the race ---- */
{ const o = resetTruck; resetTruck = function () { if (EJ.cur && ejLive(0) && !(typeof REPLAY !== 'undefined' && REPLAY.on) && !EJ.inReset) { ejSkip(); EJ.inReset = true; try { EJ.live = EJ.live.filter(ev => { if (ev === EJ.cur || (ev.k === 0 && !ev.pas)) return false; return true; }); EJ.cur = null; EJ.coolK.set(0, TIME + 2.5); EJ.rs.delete(0); return o.apply(this, arguments); } finally { EJ.inReset = false; } } return o.apply(this, arguments); }; }

/* ---- the cutaway: the moment you hit the ground you are back in your truck, with a line on screen ---- */
const QUIPS = ['JESUS, SLOW DOWN.', 'THE BRAKE IS THE ONE NEXT TO THE GAS.', 'SEATBELTS: STILL OPTIONAL.', 'YOUR INSURANCE HAS BEEN NOTIFIED.', "THAT'S ONE WAY TO LEAVE A TRUCK.",
  'GRAVITY 1, YOU 0.', 'TRY KEEPING THE SHINY SIDE UP.', "WALKING WOULD'VE BEEN FASTER.", 'YOUR MOTHER WOULD BE SO PROUD.', 'NICE LANDING. NOT.', 'FLIGHT CANCELLED.', 'THE ROAD IS DOWN THERE, CHAMP.',
  'WHEELS GO ON THE BOTTOM.', 'TEN OUT OF TEN. FOR STYLE.', 'HAVE YOU TRIED NOT DOING THAT?'];
function quipShow(ev) { let el = document.getElementById('quip'); if (!el) { el = document.createElement('div'); el.id = 'quip';
    el.style.cssText = 'position:fixed;left:50%;top:76%;transform:translate(-50%,-50%) scale(.6);z-index:40;pointer-events:none;font:900 44px/1.1 ui-monospace,Menlo,Consolas,monospace;color:#fff;text-align:center;letter-spacing:2px;-webkit-text-stroke:3px #000;paint-order:stroke fill;text-shadow:0 6px 0 #000;opacity:0;transition:transform .18s cubic-bezier(.3,1.8,.5,1),opacity .18s;max-width:90vw';
    document.body.appendChild(el); }
  el.textContent = typeof quipPick === 'function' ? quipPick(ev) : QUIPS[Math.floor(Math.random() * QUIPS.length)];
  el.style.opacity = '1'; el.style.transform = 'translate(-50%,-50%) scale(1)'; clearTimeout(EJ.qt); EJ.qt = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%,-50%) scale(.85)'; }, 2300);
  if (S.raceSplat === 'Blood') try { auNoiseHit(90, .7, .3, .6 * sv('vol'), 'lowpass'); } catch (e) { } }

/* ---- the reaction shot: when you hit the ground, cut to the nearest other driver in his cab for a couple of seconds: a gasp, then a laugh.
   The same driver for the whole shot. Switch: Settings > Graphics > Reaction shot. ---- */
function ejCutStart(p) { if (S.raceCutaway === false || typeof AIS === 'undefined' || !AIS.length) return; let best = -1, bd = 1e9;
  AIS.forEach((A, i) => { if (!A.body || A.ejected) return; const d = V.len(V.sub(A.body.x, p)) + (A.body.ghostT > 0 ? 500 : 0); if (d < bd) { bd = d; best = i; } });   /* prefer one that has not just been put back on the road */ if (best < 0) return;
  EJ.cut = { k: best + 1, t0: TIME, until: TIME + +(S.raceCutTime ?? 2.4) }; if (AIS[best].body) AIS[best].body.ghostT = 0; }   /* never see-through on camera */
function ejCutCam() { const C = EJ.cut; if (!C || REPLAY.on) return false; if (TIME > C.until) { EJ.cut = null; return false; } const A = AIS[C.k - 1]; if (!A || !A.body) { EJ.cut = null; return false; }
  const B = A.body, lag = PHYS.aiLag || 0, W = lp => V.add(B.toW(V.sub(lp, B.com)), V.mul(B.v, lag)), up = B.dirW([0, 1, 0]);   /* fixed to the truck as it is DRAWN (AI trucks are drawn a touch ahead of their physics on the lighter AI physics), so no jitter and never inside the bonnet */ const tp = W([1.2 + +(S.raceCutDist ?? 1.5), 1.75 + +(S.raceCutHeight ?? .4), -.3]), ta = W([-.12, 1.7, -.36]), k = clamp(+(S.raceCutSmooth ?? .5), 0, .95);
  /* steadied: the camera eases after its spot on the bonnet instead of being bolted to it (the "steadiness" slider) */
  if (!C.p || TIME - C.t0 < .05) { C.p = tp; C.a = ta; } else { C.p = V.add(V.mul(C.p, k), V.mul(tp, 1 - k)); C.a = V.add(V.mul(C.a, k), V.mul(ta, 1 - k)); }
  CAM.pos = C.p; CAM.at = C.a; CAM.up = up; CAM.fov = 50;   /* out on the bonnet, looking in through the windscreen */ return true; }
frameStep('post', 'eject cutaway', () => { try { ejCutCam(); } catch (e) { EJ.cut = null; } });

/* during a reaction shot (the cut to another driver), any other truck right up against the camera is faded out of the picture instead of
   filling it as a big blank block; trucks a few metres off are drawn as normal */
function ejCutBlock(B) { if (typeof EJ === 'undefined' || !EJ.cut || !B || !CAM.pos) return 0; const d = V.len(V.sub(B.x, CAM.pos)); return clamp((4.6 - d) / 1.6, 0, 1); }
