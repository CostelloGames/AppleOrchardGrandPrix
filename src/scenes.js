/* ===== street scenes: little moments that play out on the sidewalk while you walk =====
   Each scene is a few of the street's people driven frame by frame for a while (a.fr = the frame to show). When it's over
   they simply carry on as ordinary people (walkers), standing exactly where the scene left them, so nothing pops.
   Scenes start at random, mostly some way ahead of you (12-40 m), so you see them from down the sidewalk, which is how
   flat sprites look their best; groups that are just hanging out break up and go their own ways as you get close.
   - two guys talking, then they slap hands and walk off in opposite directions
   - the bouncers at VELVET throwing a guy out onto the sidewalk
   - someone walking past a stoop slaps hands with the guy sitting on it
   - knots of people hanging round parked cars and on corners, and someone in a long coat questioning a couple of people:
     they come apart into ordinary walkers when you come near
   - people asleep on the ground and slumped against the walls, in the alleys and the doorways */
const SCN = { list: [], next: 3, bounceNext: 8, t: 0 };
const scnCast = names => { const i = FPS_CAST.indexOf(names[Math.floor(Math.random() * names.length)]); return i >= 0 ? i : Math.floor(Math.random() * FPS_CAST.length); };
const MEN = ['Drifter', 'Hood', 'Scav', 'Mechanic', 'Buzzcut', 'Big beard', 'Greaser', 'Biker', 'Hunter', 'Letterman', 'Goth boy', 'Rockabilly', 'Street samurai'];
const WOMEN = new Set(['Party girl', 'Clubber', 'Dancer', 'Night walker', 'Socialite', 'Cocktail dress', 'Heiress', 'Businesswoman', 'Goth', 'Netrunner', 'Poodle skirt', 'Beehive', 'Housewife', 'Sock hop', 'Woman in black', 'Curly', 'Widow', 'Girl', 'Grandmother', 'Cook']);
const ANY = () => Math.floor(Math.random() * FPS_CAST.length);
function scnWalker(p, dz) { delete p.fr; delete p.frFlip; p.mover = true; p.walk = true; p.lane = Math.max(STR.walkW[0] + .4, Math.min(STR.walkE[1] - .4, p.x)); if (p.lane > STR.walkW[1] - .3 && p.lane < STR.walkE[0] + .3) p.lane = p.x < STR.cx ? STR.walkW[1] - .5 : STR.walkE[0] + .5;
  p.dz = dz; p.dir = dz > 0 ? Math.PI / 2 : -Math.PI / 2; p.sp = .85 + Math.random() * .5; p.beh = 'walk'; p.pause = 0; p.y0 = STR.y; delete p.group; delete p.scene; }
const scnMe = () => DRIVE.foot && FOOT.me ? [FOOT.me.x, FOOT.me.z] : [CAM.pos[0], CAM.pos[2]];
/* a spot on a sidewalk some way from you, clear of stoops and doors */
function scnSpot(minD, maxD) { const [mx, mz] = scnMe();
  for (let k = 0; k < 20; k++) { const s = Math.random() < .5 ? -1 : 1, z = STR.z0 + 6 + Math.random() * (STR.z1 - STR.z0 - 12), x = s < 0 ? STR.walkW[0] + .9 + Math.random() * 1.6 : STR.walkE[0] + .9 + Math.random() * 1.6, d = Math.hypot(x - mx, z - mz);
    if (d < minD || d > maxD) continue; if (STR.stoops.some(S => Math.abs((S.z0 + S.z1) / 2 - z) < 1.6)) continue; if (STR.peds.some(p => !p.mover && Math.hypot(p.x - x, p.z - z) < 1.6)) continue; return { x, z, s }; }
  return null; }
/* ---- the scenes ---- */
function scnHandshake() { const sp = scnSpot(12, 38); if (!sp) return; const a = { cast: scnCast(MEN), x: sp.x, z: sp.z - .5, dir: Math.PI / 2, t: 0, sph: Math.random() * 4, beh: 'talk', y0: STR.y, scene: 1 }, b = { cast: scnCast(MEN), x: sp.x, z: sp.z + .5, dir: -Math.PI / 2, t: 0, sph: Math.random() * 4, beh: 'talk', y0: STR.y, scene: 1 };
  STR.peds.push(a, b); SCN.list.push({ kind: 'shake', t: 0, talk: 4 + Math.random() * 5, a, b }); }
function scnBounce() { if (typeof CLUB === 'undefined' || !CLUB.on) return; const [mx, mz] = scnMe(), dz = CLUB.z0 + 1.2, d = Math.hypot(mx - 405, mz - dz); if (d < 12 || d > 45) return;
  const g = { cast: scnCast(MEN), x: 404.6, z: dz, dir: Math.PI, t: 0, fr: 58, y0: STR.y, scene: 1 }, b1 = { cast: Math.max(0, FPS_CAST.indexOf('Bouncer')), x: 403.9, z: dz - .3, dir: 0, t: 0, fr: 55, y0: STR.y, scene: 1 },
    b2 = { cast: Math.max(0, FPS_CAST.indexOf('Bouncer')), x: 403.7, z: dz + .35, dir: 0, t: 0, fr: 55, y0: STR.y, scene: 1 };
  STR.peds.push(g, b1, b2); SCN.list.push({ kind: 'bounce', t: 0, g, b1, b2, dz }); }
function scnStoop() { const sitters = STR.peds.filter(p => p.beh === 'sit' && !p.home && !p.club); for (const s of sitters) {
    const w = STR.peds.find(p => p.mover && !p.pause && Math.abs(p.z - s.z) < 2.5 && Math.abs(p.x - s.x) < 2.2 && Math.sign(p.z - s.z) === -Math.sign(p.dz)); if (!w || Math.random() < .5) continue;
    SCN.list.push({ kind: 'stoop', t: 0, w, s }); w.pause = 99; w.walk = false; return; } }
function scnStep(dt) { if (!STR.peds.length) return; SCN.t += dt;
  const [mx, mz] = scnMe(); if (Math.abs(mx - STR.cx) > 40 || Math.abs(mz - STR.cz) > 90) return;
  /* new scenes now and then */
  if ((SCN.next -= dt) <= 0) { SCN.next = 6 + Math.random() * 12; if (SCN.list.filter(s => s.kind === 'shake').length < 3) scnHandshake(); if (Math.random() < .5) scnStoop(); }
  if ((SCN.bounceNext -= dt) <= 0) { SCN.bounceNext = 35 + Math.random() * 60; if (!SCN.list.some(s => s.kind === 'bounce')) scnBounce(); }
  /* play them */
  for (let i = SCN.list.length - 1; i >= 0; i--) { const S2 = SCN.list[i]; S2.t += dt; const t = S2.t;
    if (S2.kind === 'shake') { const { a, b } = S2, u = t - S2.talk;
      if (u < 0) continue;
      const f = u < .35 ? 52 : u < .6 ? 53 : u < .95 ? 54 : -1; if (f > 0) { if (!S2.close) { S2.close = 1; const zc = (a.z + b.z) / 2; a.z = zc - .36; b.z = zc + .36; } a.fr = f; b.fr = f; continue; }
      scnWalker(a, -1); scnWalker(b, 1); SCN.list.splice(i, 1); }
    else if (S2.kind === 'bounce') { const { g, b1, b2, dz } = S2;
      if (t < .9) { const k = t / .9; g.x = 404.6 + k * 2.4; b1.x = 403.9 + k * 1.6; b2.x = 403.7 + k * 1.5; g.fr = 58; b1.fr = b2.fr = 55 + (Math.floor(t * 6) % 2); }
      else if (t < 1.3) { g.x = 407 + (t - .9) * 2.2; g.fr = 58; b1.fr = b2.fr = 56; }
      else if (t < 3.6) { g.fr = 59; b1.fr = t > 2 ? 57 : 0; b2.fr = 0; }
      else if (t < 5.2) { g.fr = 59; for (const bb of [b1, b2]) { delete bb.fr; bb.walk = true; bb.dir = Math.PI; bb.x -= dt * 1.4; bb.t += dt; } }
      else if (t < 6.4) { g.fr = 39; for (const bb of [b1, b2]) { const k = STR.peds.indexOf(bb); if (k >= 0) STR.peds.splice(k, 1); } }
      else { scnWalker(g, Math.random() < .5 ? 1 : -1); SCN.list.splice(i, 1); } }
    else if (S2.kind === 'stoop') { const { w, s } = S2; w.dir = s.x > w.x ? 0 : Math.PI;
      if (t < 1.2) { w.fr = t < .45 ? 52 : t < .7 ? 53 : 54; s.beh = 'talk'; }
      else { delete w.fr; w.pause = 0; w.walk = true; w.dir = w.dz > 0 ? Math.PI / 2 : -Math.PI / 2; s.beh = 'sit'; SCN.list.splice(i, 1); } } }
  /* heads turn: a man walking by a woman looks her over as she passes, and so does whoever's walking with him */
  for (const p of STR.peds) if (p.lookT > 0) p.lookT -= dt;
  if ((SCN.lookNext = (SCN.lookNext ?? 0) - dt) <= 0) { SCN.lookNext = .25;
    const women = STR.peds.filter(p => p.mover && WOMEN.has(FPS_CAST[p.cast]));
    for (const m of STR.peds) { if (!m.mover || m.lookT > 0 || WOMEN.has(FPS_CAST[m.cast])) continue; const w = women.find(q => Math.abs(q.z - m.z) < 2.2 && Math.abs(q.x - m.x) < 1.6);
      if (w && Math.random() < .55) { m.lookT = 1.4 + Math.random(); for (const n of STR.peds) if (n !== m && n.mover && !WOMEN.has(FPS_CAST[n.cast]) && Math.abs(n.z - m.z) < 1.8 && Math.abs(n.x - m.x) < 1.2) n.lookT = m.lookT + .3; } } }
  /* groups that are hanging out come apart when you get near */
  for (const p of STR.peds) if (p.group && !p.leaving) { const d = Math.hypot(p.x - mx, p.z - mz); if (d < (p.breakR || 6)) p.leaving = .2 + Math.random() * 1.4; }
  for (const p of STR.peds) if (p.leaving !== undefined && p.group) { p.leaving -= dt; if (p.leaving <= 0) { const dz = Math.sign(p.z - mz) || 1; scnWalker(p, Math.random() < .7 ? dz : -dz); delete p.leaving; } } }
{ const ss = strStep; strStep = function (dt) { ss(dt); try { scnStep(dt); } catch (e) { console.warn('scenes', e); } }; }
/* ---- the people who are always there: groups to break up, sleepers, the slumped ---- */
{ const sp = strPeople; strPeople = function () { sp(); SCN.list.length = 0; for (let i = STR.peds.length - 1; i >= 0; i--) if (STR.peds[i].scene) STR.peds.splice(i, 1);
  const R = rng(2468), y0 = STR.y, cars = (STR.cars || []).slice(); let gid = 1;
  /* guys leaning on parked cars, smoking and talking */
  for (let k = 0; k < 4 && cars.length; k++) { const C = cars.splice(Math.floor(R() * cars.length), 1)[0], s = C.x < STR.cx ? -1 : 1, x = s < 0 ? STR.walkW[1] - .35 : STR.walkE[0] + .35;
    for (let j = 0; j < 2 + (R() < .4 ? 1 : 0); j++) STR.peds.push({ cast: scnCast(MEN), x, z: C.z - .8 + j * .8, dir: j % 2 ? -Math.PI / 2 : Math.PI / 2, t: R() * 9, sph: R() * 5, beh: j === 0 ? 'smoke' : 'talk', y0, group: gid, breakR: 6, laugher: j === 1 }); gid++; }
  /* four friends hanging round laughing */
  for (let k = 0; k < 3; k++) { const s = R() < .5 ? -1 : 1, z = STR.z0 + 15 + R() * 90, x = s < 0 ? STR.walkW[0] + 1.8 : STR.walkE[0] + 1.6;
    if (STR.stoops.some(S => Math.abs((S.z0 + S.z1) / 2 - z) < 2)) continue;
    for (let j = 0; j < 4; j++) { const a = j / 4 * 6.283; STR.peds.push({ cast: scnCast(MEN), x: x + Math.cos(a) * .55, z: z + Math.sin(a) * .55, dir: a + Math.PI, t: R() * 9, sph: R() * 5, beh: j === 2 ? 'smoke' : 'talk', y0, group: gid, breakR: 7, laugher: j === 1, patter: j === 3 }); } gid++; }
  /* a man in a long coat questioning two people, pointing down the street */
  { const z = STR.z0 + 60, x = STR.walkW[0] + 1.4; STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf('Police officer')), x, z, dir: Math.PI / 2, t: 0, sph: 0, beh: 'talk', y0, group: gid, breakR: 5, asker: 1 },
      { cast: scnCast(MEN), x, z: z + .9, dir: -Math.PI / 2, t: 1, sph: 2, beh: 'talk', y0, group: gid, breakR: 5 }, { cast: scnCast(['Woman in black', 'Raincoat', 'Curly']), x: x + .6, z: z + .7, dir: -Math.PI / 2, t: 2, sph: 4, beh: 'lean', y0, group: gid, breakR: 5 }); gid++; }
  /* asleep on the ground and slumped against the walls: in the alley by his building, in doorways, by the bins */
  const down = ['Panhandler', 'Drifter', 'Old man', 'Scav', 'Raincoat'];
  const spots = []; for (const B of STR.bldg) { if (B.home || B.club || R() < .55) continue; const fx = B.side < 0 ? STR.faceW : STR.faceE, out = -B.side; spots.push([fx + out * .45, B.z0 + .8 + R() * (B.z1 - B.z0 - 1.6), out]); }
  if (typeof HM !== 'undefined' && HM.on) spots.push([421, (HM.gz0 + HM.z0) / 2, 1], [426.5, (HM.gz0 + HM.z0) / 2, -1]);
  spots.forEach(([x, z, out], i) => { const sleep = i % 3 === 0; STR.peds.push({ cast: scnCast(down), x, z, dir: out > 0 ? 0 : Math.PI, t: R() * 9, sph: R() * 4, beh: sleep ? 'sleep' : 'slump', y0, fl0: R() < .5 ? 1 : -1 }); }); }; }
/* the man in the long coat points now and then while he talks */
{ const fcf = fpsCastFrame; fpsCastFrame = function (a, cx, cz) {
  if (a.group && !a.walk && a.leaving === undefined) { const q = (a.t + (a.sph || 0) * 3) % 8; if (a.laugher && q < 1.8) return [68 + (Math.floor(q * 3) % 2), fcf(a, cx, cz)[1]]; if (a.patter && q > 2.2 && q < 3.1) return [70 + (Math.floor(q * 4) % 2), fcf(a, cx, cz)[1]]; }
  if (a.walk && a.lookT > 0) { const r = fcf(a, cx, cz); return [64 + Math.floor(a.t * 7) % 4, r[1]]; } if (a.asker && !a.walk && !a.leaving && a.group && (a.t % 5) < 1.2) { const r = fcf(a, cx, cz); return [57, r[1]]; } return fcf(a, cx, cz); }; }

/* ---- litter: paper and wrappers on the street round you; a gust picks them up and sends them tumbling along ---- */
const LIT = { bits: [], gust: 0, gustT: 4, mesh: null };
function litStep(dt) { const [mx, mz] = scnMe(); if (Math.abs(mx - STR.cx) > 30 || Math.abs(mz - STR.cz) > 70) { LIT.bits.length = 0; return; }
  if (!LIT.bits.length) for (let i = 0; i < 18; i++) LIT.bits.push({ x: STR.walkW[0] + Math.random() * (STR.walkE[1] - STR.walkW[0]), z: mz + (Math.random() - .5) * 30, r: Math.random() * 6.28, sp: 0, tilt: 0, kind: i % 3 });
  if ((LIT.gustT -= dt) <= 0) { LIT.gust = .8 + Math.random() * 1.6 * (.5 + WX.wind); LIT.gustT = 5 + Math.random() * 9; } LIT.gust = Math.max(0, LIT.gust - dt * .45);
  const wx = .35, wz = 1;
  for (const b of LIT.bits) { const push = LIT.gust * (.6 + .8 * ((b.kind + 1) / 3)); b.sp += (push - b.sp) * Math.min(1, dt * 2.5);
    b.x += wx * b.sp * dt; b.z += wz * b.sp * dt; b.r += b.sp * dt * 6; b.tilt = Math.min(1, b.sp * .6);
    if (b.x > STR.walkE[1] - .2) b.x = STR.walkW[0] + .2; if (Math.abs(b.z - mz) > 16) b.z = mz - Math.sign(b.z - mz) * 15.5 + (Math.random() - .5) * 2; } }
function litDraw(gl, U, draw) { if (!LIT.bits.length) return; if (!LIT.mesh) { LIT.mesh = [[226, 222, 206], [190, 60, 50], [160, 170, 190]].map(c => { const b = MB(); mbBox(b, [0, 0, 0], [.08, .004, .06], c, 32); mbBox(b, [.05, .004, .02], [.03, .003, .02], c.map(v => v * .8), 32); return mbFinish(b); }); }
  for (const b of LIT.bits) { const y = groundH(b.x, b.z) + .02 + b.tilt * Math.abs(Math.sin(b.r * 1.3)) * .25; const q = Q.mul(Q.axis([0, 1, 0], b.r), Q.axis([1, 0, 0], b.tilt * Math.sin(b.r * 2) * 1.4));
    draw(LIT.mesh[b.kind], U, M4.trs([b.x, y, b.z], q, [1, 1, 1])); } }
{ const ss = strStep; strStep = function (dt) { ss(dt); try { litStep(dt); } catch (e) {} }; }
{ const fd = fpsDraw; fpsDraw = function (gl, U, draw) { fd(gl, U, draw); try { litDraw(gl, U, draw); } catch (e) {} }; }

/* the family you call with 1-7 stroll from one light to the next near where you called them: walk over, stand under it a few seconds
   (the smokers light up), then pick another. They only stop to face you when you walk right up to them. */
(function () { const step0 = footStepMates;
  const lampsNear = (x, z) => LAMPS.filter(l => l.r > 0 && l.r < 100 && l.p[1] < 9 && !l.club && Math.hypot(l.p[0] - x, l.p[2] - z) < 16);
  const pick = a => { const L = lampsNear(a.hx, a.hz); for (let tries = 0; tries < 8; tries++) {
      let tx, tz; if (L.length) { const l = L[Math.floor(Math.random() * L.length)], an = Math.random() * 6.28, d = .7 + Math.random() * 1.3; tx = l.p[0] + Math.cos(an) * d; tz = l.p[2] + Math.sin(an) * d; }
      else { const an = Math.random() * 6.28, d = 2 + Math.random() * 6; tx = a.hx + Math.cos(an) * d; tz = a.hz + Math.sin(an) * d; }
      if (Math.hypot(tx - a.x, tz - a.z) < 1.5 || footBlocked(tx, tz, groundH(tx, tz))) continue; a.tx = tx; a.tz = tz; return; }
    a.tx = a.x; a.tz = a.z; };
  footStepMates = function (dt) { const fam = FOOT.mates.filter(a => a.who !== undefined && !a.dance), sty = FOOT.mates.filter(a => a.sty !== undefined), rest = FOOT.mates;
    for (const a of sty) { a.t += dt; if (S.styWalk !== false) { a.ang += dt * .55 * a.sg; a.x = a.cx + Math.cos(a.ang) * .9; a.z = a.cz + Math.sin(a.ang) * .9; a.dir = a.ang + a.sg * Math.PI / 2; a.walk = true; }
      else { a.walk = false; a.x += (a.cx - a.x) * Math.min(1, dt * 3); a.z += (a.cz - a.z) * Math.min(1, dt * 3); a.dir += dt * .35; } }
    FOOT.mates = rest.filter(a => !fam.includes(a) && a.sty === undefined); step0(dt); FOOT.mates = rest;
    const me = DRIVE.foot ? FOOT.me : null;
    for (const a of fam) { a.t += dt;
      if (me && Math.hypot(me.x - a.x, me.z - a.z) < 1.4) { a.walk = false; a.dir = Math.atan2(me.z - a.z, me.x - a.x); continue; }
      if (a.tx === undefined) { a.wait = 1 + Math.random() * 2; pick(a); }
      if (a.wait > 0) { a.wait -= dt; a.walk = false; if (a.wait <= 0) pick(a); continue; }
      const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
      if (d < .15) { a.wait = 2.5 + Math.random() * 4; a.walk = false; continue; }
      const sp = Math.min(d, 1.15 * dt), nx = a.x + dx / d * sp, nz = a.z + dz / d * sp;
      if (footBlocked(nx, nz, groundH(nx, nz))) { a.wait = .4; a.walk = false; continue; }
      a.walk = true; a.x = nx; a.z = nz; const want = Math.atan2(dz, dx); let dd = want - a.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); a.dir += dd * Math.min(1, dt * 8); } };
})();

/* the hand-drawn five (from the model sheets) in a row in the warehouse, walking slow circles so you see them from every side under your lights.
   "they walk circles" off: they stand and slowly turn */
function styleLineup(on = true) { FOOT.mates = FOOT.mates.filter(a => a.sty === undefined); if (!on) return;
  for (let ci = 0; ci < 5; ci++) { const cx = 484 + ci * 4, cz = 282;
    FOOT.mates.push({ sty: ci, cx, cz, x: cx + .9, z: cz, ang: ci * 1.3, sg: ci % 2 ? 1 : -1, dir: 0, t: Math.random() * 3, walk: true, hx: cx, hz: cz }); }
  try { say('The hand-drawn five: cloaked lead, elder son, detective, bouncer, heiress', 4); } catch (e) {} }
{ const wg0 = whGoto; whGoto = function () { const r = wg0.apply(this, arguments); try { if (S.styLineup !== false && !FOOT.mates.some(a => a.sty !== undefined)) styleLineup(true); } catch (e) {} return r; }; }

/* the 1 key brings the guy (his own sprite sheet), 2-7 the Generation 6 people, instead of the family */
{ const fm0 = footMate; footMate = function (who) { const r = fm0.apply(this, arguments); if (FOOT.mates.length && who >= 0 && who <= 6) { const m = FOOT.mates[FOOT.mates.length - 1]; m.smoke = false; m.dance = false;
      if (who === 0) m.hero = true; else m.g6 = who - 1;   /* keys 2-7: Generation 6 */
      try { say((who === 0 ? 'Him' : G6_NAMES[who - 1]) + ' · ' + FOOT.mates.length + ' people', 1); } catch (e) {} } return r; }; }

/* O / Shift+O (R1 / L1 on a pad): flip through the Generation 6 characters, numbered #1-16 */
const SKINS = [['hero', 0, 'Him']].concat(G6_NAMES.slice(0, G6_GEN6).map((n, i) => ['g6', i, n]));   /* Generation 7 taken out (Dec 9) */   /* the switcher holds Generation 6 only: him (#1) and the 15 (#2-16) */
function footSkinApply() { const m = FOOT.me; if (!m) return; if (!SKINS[FOOT.skin || 0]) FOOT.skin = 0; const [k, i] = SKINS[FOOT.skin || 0];
  delete m.hero; delete m.g6; delete m.sty; delete m.cast; delete m.pose; m.gun = false;
  if (k === 'hero') { m.hero = true; m.gun = !!FOOT.gun; } else if (k === 'g7pose') { m.g6 = G6_GEN6 + G7_POSES[i][1]; m.pose = i; } else if (k === 'g6') m.g6 = i; else if (k === 'fam') m.who = i; else if (k === 'sty') m.sty = i; else m.cast = i;
  if (k !== 'fam') m.who = m.who ?? 1; }
function footSkin(n) { FOOT.skin = ((n % SKINS.length) + SKINS.length) % SKINS.length; footSkinApply(); say('#' + (FOOT.skin + 1) + ' ' + SKINS[FOOT.skin][2] + '  (of ' + SKINS.length + ' · O / R1 next, Shift+O / L1 back)', 1.8); }
{ const fo1 = footOut; footOut = function () { const r = fo1.apply(this, arguments); footSkinApply(); return r; }; }
/* 8: the second Generation 6 batch, all nine at once, round you */
function footBatch() { for (let k = 6; k < 15; k++) { footMate(1); const a = FOOT.mates[FOOT.mates.length - 1]; if (a) { delete a.hero; a.g6 = k; } } say('The new nine · ' + FOOT.mates.length + ' people', 1.4); }

/* the sprite car test: two of ChatGPT's car sprites next to a real parked car, one right in front of it, one alongside it (double-parked),
   both pointing the same way, so you can walk round and compare them against the 3D car */
const SPRCAR = { list: [] };
function sprCarPlace() { SPRCAR.list = []; if (!STR.cars || !STR.cars.length) return; const z0 = STR.z0 + 18;
  const ref = STR.cars.filter(c => c.x > STR.roadX[0] + 2).sort((a, b) => Math.abs(a.z - z0) - Math.abs(b.z - z0))[0] || STR.cars[0]; SPRCAR.ref = ref;
  const ahead = STR.cars.some(c => c !== ref && Math.abs(c.x - ref.x) < 1 && c.z > ref.z && c.z - ref.z < 10.2) ? -5.2 : 5.2, y = STR.y;
  SPRCAR.list.push({ carSpr: true, x: ref.x, z: ref.z + ahead, y, hd: 0, t: 0 }, { carSpr: true, x: ref.x - 2.2, z: ref.z, y, hd: 0, t: 0 }); }
{ const fa0 = fpsAll; fpsAll = function () { const L = fa0.apply(this, arguments); if (S.sprCars !== false && S.mercCar === false && typeof STR !== 'undefined' && STR.cars && DRIVE.foot) { if (!SPRCAR.list.length) sprCarPlace(); return L.concat(SPRCAR.list); } return L; }; }
function sprCarGoto() { if (!DRIVE.foot || !FOOT.me) strGoto(); sprCarPlace(); const r = SPRCAR.ref; if (!r) return; const m = FOOT.me; m.x = r.x - 1.1; m.z = r.z - 7; m.dir = Math.PI / 2; FOOT.cy = null;
  say('The test cars: one in front of the parked car, one beside it', 3); }
/* ---------- downtown's hours: who is out when, and when the club plays ----------
   Each Generation 6 person has a crowd: the day crowd (suits, office workers, students), the street regulars (out at any hour), the night crowd
   (punks, party clothes), the cops, and the lingerie/slit-dress girls. Each crowd has its hours; a person is out when their own fixed dice roll
   is under their crowd's share for the hour. The club opens at 9 pm and closes at 2 am: the music stops, the room empties, the streets clear. */
const TOWN_CROWD = (() => { const C = {}, put = (k, names) => names.forEach(n => { const i = G6_NAMES.indexOf(n); if (i >= 0) C[i] = k; });
  put('night', ['Punk', 'Studded punk', 'Punk 2', 'Red dress', 'Boombox', 'Gold chain', 'Red hood']); put('any', ['Drifter', 'Cap hoodie', 'Tracksuit', 'Leather jacket']);
  put('cop', ['Police officer']); put('risque', ['Lingerie', 'Slit dress', 'Pink shorts', 'Fishnets', 'Bunny mask']); put('night', ['Shirtless mohawk', 'Tattooed', 'Red mohawk']); put('any', ['White hoodie', 'Hoodie teen', 'Brown puffer', 'Bearded jacket', 'Old puffer man']); return G6_NAMES.map((_, i) => C[i] || 'day'); })();
const townHour = () => ((+(S.timeOfDay ?? 12)) % 24 + 24) % 24;
const ramp = (h, a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
function clubOpen(h = townHour()) { return S.townHours === false || h >= 21 || h < 2; }
function crowdShare(k, h) {
  if (k === 'day') return h < 6 ? (h < 2 ? .08 : 0) : h < 9 ? ramp(h, 6, 9) : h < 18 ? 1 : h < 21 ? 1 - .75 * ramp(h, 18, 21) : .2;
  if (k === 'any') return h >= 2 && h < 6 ? .12 : .55;
  if (k === 'night') return h >= 2 && h < 6 ? 0 : h < 17 && h >= 6 ? .06 : h < 20 && h >= 17 ? .06 + .94 * ramp(h, 17, 20) : 1;
  if (k === 'cop') return h >= 2 && h < 6 ? 0 : h >= 20 || h < 2 ? 1 : .12;
  if (k === 'risque') return h >= 22 || h < 2 ? 1 : h >= 20 && h < 22 ? ramp(h, 20, 22) : 0;
  return 1; }
/* a downtown person who isn't out at this hour */
function townAway(p) { if (S.townHours === false || p.cast === undefined || p.home || p.sty !== undefined || p.g6 !== undefined) return false;
  if (p.club) return !clubOpen(); if (!fpsTownG6(p)) return false;
  if (p.rr === undefined) p.rr = Math.abs(Math.sin((p.x || 0) * 12.99 + (p.z || 0) * 78.23 + (p.cast || 0) * 3.7) * 43758.55) % 1;
  return p.rr >= crowdShare(TOWN_CROWD[p.g6k], townHour()); }
/* cops stay cops, and the club's people are night people */
{ const tg = fpsTownG6; fpsTownG6 = function (a) { if (a && a.g6k === undefined && a.cast !== undefined && S.g6Town !== false && a.g6 === undefined && a.sty === undefined && !(typeof FOOT !== 'undefined' && a === FOOT.me)) {
    const nm = FPS_CAST[a.cast], same = G6_NAMES.indexOf(nm); if (same >= 0) a.g6k = same; else if (nm === 'Night walker' || nm === 'Party girl') a.g6k = G6_NAMES.indexOf(Math.random() < .5 ? 'Lingerie' : 'Slit dress');
    else if (a.club) { const N = TOWN_CROWD.map((k, i) => k === 'night' || k === 'risque' ? i : -1).filter(i => i >= 0); a.g6k = N[Math.floor(Math.abs(Math.sin((a.x || 0) * 3.3 + (a.z || 0) * 7.1)) * 1e4) % N.length]; } }
  return tg.apply(this, arguments); }; }
{ const fa = fpsAll; fpsAll = function () { return fa.apply(this, arguments).filter(p => !townAway(p)); }; }
/* ---------- walkers keep their distance: from you, from the camera, and from each other (three sliders, 0 = walk straight through) ---------- */
