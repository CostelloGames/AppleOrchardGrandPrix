/* ===== the nightclub: VELVET, across the street from the road works =====
   The purple-lit building on the west side becomes a club: its front window and door are open, and inside a packed dance floor
   under coloured lights that sweep and strobe, a mirror ball, a bar along one wall, a DJ at the back. The music comes out into the
   street: muffled and bassy from down the block, louder by the door, full inside. */
const CLUB = { on: false, cols: [], lamps: [], music: null };
{ const sp = strPlan; strPlan = function () { const was = STR.planned; sp(); if (was) return; try {
  const B = STR.bldg.filter(b => b.side < 0 && b.kind === 'shop' && !b.home).sort((a, b) => Math.abs((a.z0 + a.z1) / 2 - (STR.z0 + 84)) - Math.abs((b.z0 + b.z1) / 2 - (STR.z0 + 84)))[0]; if (!B) return;
  B.club = true; B.shop = ['VELVET', [255, 60, 210]]; B.awning = [60, 20, 60]; B.broken = false; B.basement = false; B.homeDoor = 1.2;
  Object.assign(CLUB, { on: true, B, z0: B.z0, z1: B.z1, y0: STR.y + .15 }); } catch (e) { console.warn('club plan', e); } }; }
const CX = d => 405 - d;                        // d metres in from the club's front wall
function clubMesh(b) { const B = CLUB.B, y0 = CLUB.y0, z0 = B.z0, z1 = B.z1, w = z1 - z0, R = rng(808), W = [255, 255, 255], Yc = y0 + 3.05; CLUB.cols = []; CLUB.lamps = [];
  for (let i = LAMPS.length - 1; i >= 0; i--) if (LAMPS[i].club) LAMPS.splice(i, 1);
  const bx = (d0, d1, za, zb, ya, yb, col, mat, solid) => { const c = [CX((d0 + d1) / 2), (ya + yb) / 2, (za + zb) / 2], h = [Math.abs(d1 - d0) / 2, (yb - ya) / 2, Math.abs(zb - za) / 2]; mbBox(b, c, h, col, mat ?? 32); if (solid) CLUB.cols.push({ c, h, yaw: 0, str: 1, club: 1 }); };
  const dz = z0 + 1.2;   // the door, near the north end; the rest of the front is one big open window
  /* the shell: front wall with a door and a wide open window, side walls, back wall, ceiling */
  bx(0, .2, z0, dz - .55, y0, Yc, B.wall, 63, true); bx(0, .2, dz + .55, z0 + 1.9, y0, Yc, B.wall, 63, true); bx(0, .2, z0 + 1.9, z1, y0, y0 + .7, B.wall, 63, true); bx(0, .2, z0 + 1.9, z1, y0 + 2.6, Yc, B.wall, 63);
  CLUB.cols.push({ c: [CX(.1), y0 + 1.6, (z0 + 1.9 + z1) / 2], h: [.1, 1.6, (z1 - z0 - 1.9) / 2], yaw: 0, str: 1, club: 1 });   // you can't climb in the window
  bx(0, .2, dz - .55, dz + .55, y0 + 2.2, Yc, B.wall, 63); for (let z = z0 + 2.4; z < z1 - .2; z += 1.2) bx(.05, .15, z - .03, z + .03, y0 + .7, y0 + 2.6, [20, 18, 22], 10);
  bx(.2, 9, z0, z0 + .2, y0, Yc, [26, 18, 30], 32, true); bx(.2, 9, z1 - .2, z1, y0, Yc, [26, 18, 30], 32, true); bx(8.8, 9, z0, z1, y0, Yc, [20, 14, 24], 32, true);
  bx(0, 9, z0, z1, Yc, Yc + .15, [16, 12, 18], 10);
  /* the floor: black boards by the walls, a dance floor of glowing squares in the middle */
  bx(.2, 8.8, z0 + .2, z1 - .2, y0 - .02, y0, [24, 20, 26], 70);
  const pal = [[255, 40, 160], [60, 200, 255], [255, 200, 40], [140, 60, 255], [40, 255, 140]];
  for (let d = 2.2; d < 6.6; d += .5) for (let z = z0 + 1.0; z < z1 - 1.0; z += .5) mbBox(b, [CX(d + .25), y0 + .006, z + .25], [.23, .006, .23], pal[Math.floor(R() * pal.length)].map(v => v * (.08 + R() * .14)), 45);
  /* the bar along the north wall, bottles lit from below, stools */
  bx(1.2, 6.0, z0 + .2, z0 + .8, y0, y0 + 1.05, [40, 20, 30], 32, true); bx(1.15, 6.05, z0 + .15, z0 + .9, y0 + 1.05, y0 + 1.1, [80, 60, 70], 2);
  bx(1.2, 6.0, z0 + .2, z0 + .24, y0 + 1.1, y0 + 2.4, [30, 14, 24], 32); bx(1.2, 6.0, z0 + .25, z0 + .27, y0 + 1.15, y0 + 1.18, [255, 60, 200], 45);
  for (let d = 1.3; d < 5.9; d += .12) for (const sy of [1.4, 1.85]) if (R() < .85) mbBox(b, [CX(d), y0 + sy, z0 + .32], [.03, .12, .03], [[120, 70, 20], [40, 90, 50], [200, 200, 190], [90, 20, 30]][Math.floor(R() * 4)].map(v => v * (.7 + R() * .5)), R() < .4 ? 2 : 32);
  for (const sy of [1.25, 1.7]) bx(1.2, 6.0, z0 + .24, z0 + .42, y0 + sy, y0 + sy + .02, [60, 40, 50], 2);
  for (let d = 1.6; d < 5.8; d += .8) { mbPrism(b, [CX(d), y0, z0 + 1.15], [CX(d), y0 + .75, z0 + 1.15], .03, .03, [150, 150, 150], 2, 6); mbPrism(b, [CX(d), y0 + .75, z0 + 1.15], [CX(d), y0 + .8, z0 + 1.15], .18, .18, [120, 20, 40], 32, 10); }
  /* two go-go boxes against the south wall, lit from below */
  for (const d of [3.0, 6.2]) { bx(d - .4, d + .4, z1 - 1.15, z1 - .35, y0, y0 + .62, [24, 18, 28], 32, true); bx(d - .42, d + .42, z1 - 1.17, z1 - .33, y0 + .6, y0 + .62, [255, 60, 200], 45); { const l = { p: [CX(d), y0 + .4, z1 - .75], r: 2.5, col: [1, .3, .8], s: .8, always: true, k: 1, str: 1, club: 1, near: 30, pri: 1.6, fixed: 1 }; LAMPS.push(l); CLUB.lamps.push(l); } }
  /* the DJ at the back: a riser, the booth with its glowing decks, speaker stacks either side */
  bx(7.4, 8.8, z0 + 1.2, z1 - 1.2, y0, y0 + .35, [20, 16, 22], 32, true); bx(7.2, 7.5, (z0 + z1) / 2 - 1.2, (z0 + z1) / 2 + 1.2, y0 + .35, y0 + 1.3, [30, 24, 34], 32, true);
  bx(7.25, 7.45, (z0 + z1) / 2 - 1.0, (z0 + z1) / 2 + 1.0, y0 + 1.3, y0 + 1.33, [60, 220, 255], 45); for (const s of [-.5, .5]) mbPrism(b, [CX(7.35), y0 + 1.33, (z0 + z1) / 2 + s], [CX(7.35), y0 + 1.36, (z0 + z1) / 2 + s], .16, .16, [30, 30, 30], 10, 12);
  for (const zs of [z0 + .55, z1 - .55]) { bx(7.0, 8.0, zs - .35, zs + .35, y0, y0 + 2.2, [16, 16, 18], 10, true); for (const sy of [.5, 1.2, 1.8]) mbPrism(b, [CX(6.99), y0 + sy, zs], [CX(6.98), y0 + sy, zs], .2, .2, [40, 40, 46], 2, 12); }
  /* neon tubes round the room, the mirror ball, lights on a truss */
  for (const [za, col] of [[z0 + .22, [255, 40, 200]], [z1 - .22, [60, 180, 255]]]) bx(.4, 8.6, za - .02, za + .02, Yc - .25, Yc - .21, col, 45);
  bx(.4, 8.6, z1 - .24, z1 - .2, y0 + .3, y0 + .33, [140, 60, 255], 45);
  const bz = (z0 + z1) / 2, bd = 4.4; mbPrism(b, [CX(bd), Yc, bz], [CX(bd), Yc - .45, bz], .006, .006, [60, 60, 60], 2, 3);
  for (let i = 0; i < 4; i++) mbPrism(b, [CX(bd), Yc - .45 - i * .1, bz], [CX(bd), Yc - .55 - i * .1, bz], .12 + Math.sin((i + .5) / 4 * Math.PI) * .12, .12 + Math.sin((i + 1.5) / 4 * Math.PI) * .12, [190, 200, 210], 2, 10);
  for (let d = 1.5; d < 8; d += 2) bx(d - .03, d + .03, z0 + .4, z1 - .4, Yc - .3, Yc - .24, [40, 40, 44], 2);
  for (let i = 0; i < 6; i++) bx(1.5 + i * 1.2 - .08, 1.5 + i * 1.2 + .08, bz - .1 + (i % 2) * .2 - .08, bz - .1 + (i % 2) * .2 + .08, Yc - .45, Yc - .3, [30, 30, 30], 10);
  /* the lights: three wash lights that sweep through colours, one strobe; they're real light, so the dancers catch them */
  const L = (d, z, y, r, col, s, extra) => { const l = Object.assign({ p: [CX(d), y, z], r, col: col.slice(), s, always: true, k: 1, str: 1, club: 1, near: 30, pri: 1.6 }, extra || {}); LAMPS.push(l); CLUB.lamps.push(l); return l; };
  L(2.5, bz - 1.2, Yc - .6, 7, [1, .2, .8], 1.2, { ph: 0 }); L(5.5, bz + 1.2, Yc - .6, 7, [.2, .7, 1], 1.2, { ph: 2.1 }); L(4.0, bz, Yc - .5, 6, [.6, .3, 1], 1.0, { ph: 4.2 }); L(7.6, bz, y0 + 1.6, 4, [1, 1, 1], 0, { strobe: 1 });
  L(3.6, z0 + .7, y0 + 1.6, 3.5, [1, .45, .7], .6, { fixed: 1 });
  /* a bouncer's rope by the door outside, a velvet sign */
  for (const zz of [dz + .8, dz + 2.2]) { mbPrism(b, [405.5, y0, zz], [405.5, y0 + .9, zz], .03, .03, [190, 160, 80], 2, 6); }
  mbPrism(b, [405.5, y0 + .85, dz + .8], [405.5, y0 + .75, dz + 1.5], .02, .02, [140, 20, 40], 32, 6); mbPrism(b, [405.5, y0 + .75, dz + 1.5], [405.5, y0 + .85, dz + 2.2], .02, .02, [140, 20, 40], 32, 6);
  CLUB.cols.push({ c: [405.5, y0 + .5, dz + 1.5], h: [.05, .5, .75], yaw: 0, str: 1, club: 1 }); }
{ const sb = strBuilding; strBuilding = function (b, B) { sb(b, B); if (B.club) try { clubMesh(b); } catch (e) { console.warn('club', e); } }; }
{ const sc = strColliders; strColliders = function () { sc(); for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].club) STATIC_BOXES.splice(i, 1); for (const c of CLUB.cols) STATIC_BOXES.push(c);
  if (CLUB.on) { const B = CLUB.B, y = STR.y, H = B.floors * 3.2 + .6; STATIC_BOXES.push({ c: [(B.x0 + B.x1) / 2, y + 3.35 + (H - 3.35) / 2, (B.z0 + B.z1) / 2], h: [(B.x1 - B.x0) / 2, (H - 3.35) / 2, (B.z1 - B.z0) / 2], yaw: 0, str: 1, club: 1 }); } }; }
/* the crowd: a packed dance floor, a few at the bar, the DJ, a bouncer outside */
{ const sp = strPeople; strPeople = function () { sp(); if (!CLUB.on) return; const R = rng(4040), B = CLUB.B, y0 = CLUB.y0, bz = (B.z0 + B.z1) / 2, n = Math.round(18 * Math.max(.3, +(S.population ?? 100) / 100));
  const cast = () => Math.floor(R() * FPS_CAST.length);
  for (let i = 0; i < n; i++) STR.peds.push({ cast: cast(), x: CX(2.4 + R() * 4), z: B.z0 + 1.2 + R() * (B.z1 - B.z0 - 2.4), dir: R() * 6.28, t: R() * 9, sph: R() * 6, beh: 'dance', style: ['hype', 'sway', 'pump', 'chill', 'pump', 'sway'][Math.floor(R() * 6)], tempo: [.5, 1, 1, 1, .5, 2][Math.floor(R() * 6)], fy: y0, fy0: y0, club: 1 });
  /* the go-go dancers up on their boxes, and a crew in matching outfits doing a routine in sync */
  for (const [d, c] of [[3.0, 'Dancer'], [6.2, 'Party girl']]) STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf(c)), x: CX(d), z: B.z1 - .75, dir: 0, t: 0, sph: d, beh: 'dance', style: 'gogo', tempo: 2, fy: y0 + .62, fy0: y0 + .62, club: 1 });
  const crew = Math.max(0, FPS_CAST.indexOf('Clubber')); for (let i = 0; i < 4; i++) STR.peds.push({ cast: crew, x: CX(4.6), z: bz - 1.35 + i * .9, dir: 0, t: 0, sph: 0, beh: 'dance', style: 'hype', tempo: 1, sync: true, fy: y0, fy0: y0, club: 1 });
  for (let i = 0; i < 4; i++) STR.peds.push({ cast: cast(), x: CX(1.6 + i * 1.1), z: B.z0 + 1.15, dir: -Math.PI / 2, t: R() * 9, sph: R() * 5, beh: R() < .5 ? 'talk' : 'lean', fy: y0, club: 1 });
  STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf('Hood')), x: CX(7.9), z: bz, dir: 0, t: 0, sph: 1, beh: 'dance', fy: y0 + .35, fy0: y0 + .35, club: 1 });
  STR.peds.push({ cast: Math.max(0, FPS_CAST.indexOf('Big beard')), x: 406.0, z: B.z0 + 2.6, dir: 0, t: 0, sph: 2, beh: 'lean', fy: y0, club: 1 }); }; }
/* dancers bounce on the beat */
{ const ss = strStep; strStep = function (dt) { ss(dt); if (!CLUB.on) return; const beat = (CLUB.t || 0); for (const p of STR.peds) if (p.club && p.beh === 'dance') p.fy = p.fy0 + Math.abs(Math.sin((beat * 124 / 60) * Math.PI + p.sph * .3)) * .06; }; }
/* the lights sweep through colours on the beat, and the strobe flashes */
{ const lf = lightsForFrame; lightsForFrame = function (VP, W2, H2) { if (CLUB.on && CLUB.lamps.length) { const t = performance.now() / 1000; CLUB.t = t; const beat = t * 124 / 60;
    for (const l of CLUB.lamps) { if (l.fixed) continue; if (l.strobe) { l.s = (beat % 4 > 3.5 && (beat * 8) % 1 < .4) ? 2.2 : 0; continue; }
      const h = (t * .12 + l.ph / 6.28) % 1, c = [Math.abs(h * 6 - 3) - 1, 2 - Math.abs(h * 6 - 2), 2 - Math.abs(h * 6 - 4)].map(v => Math.max(0, Math.min(1, v)));
      l.col = c.map(v => .15 + v * .85); l.s = 1.0 + .5 * Math.pow(Math.max(0, Math.cos(beat * Math.PI)), 6); } }
  return lf(VP, W2, H2); }; }
/* ---------- the music: a four-on-the-floor loop made on the spot; muffled and bassy outside, full in the room ---------- */
function clubMusic() { if (!AU.ctx || CLUB.music) return; const C = AU.ctx, g = C.createGain(), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 800; g.gain.value = 0; g.connect(lp); lp.connect(AU.bus || AU.out);
  const M = CLUB.music = { g, lp, next: C.currentTime + .1, step: 0 }, spb = 60 / 124 / 4;
  const kick = t => { const o = C.createOscillator(), a = C.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); a.gain.setValueAtTime(1, t); a.gain.exponentialRampToValueAtTime(.001, t + .32); o.connect(a); a.connect(g); o.start(t); o.stop(t + .35); };
  const hat = (t, v) => { const s = C.createBufferSource(); s.buffer = AU.noiseBuf; const f = C.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const a = C.createGain(); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(f); f.connect(a); a.connect(g); s.start(t, Math.random()); s.stop(t + .06); };
  const BASS = [41.2, 41.2, 49, 41.2, 55, 41.2, 49, 36.7], CH = [[220, 261.6, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 311.1]];
  const bass = (t, f) => { const o = C.createOscillator(), fl = C.createBiquadFilter(), a = C.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(140, t + .18); a.gain.setValueAtTime(.32, t); a.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(fl); fl.connect(a); a.connect(g); o.start(t); o.stop(t + .25); };
  const stab = (t, ch) => { for (const f of ch) { const o = C.createOscillator(), a = C.createGain(); o.type = 'square'; o.frequency.value = f; a.gain.setValueAtTime(.045, t); a.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(a); a.connect(g); o.start(t); o.stop(t + .18); } };
  M.tick = () => { while (M.next < C.currentTime + .25) { const s = M.step % 16, bar = Math.floor(M.step / 16) % 4, t = M.next;
      if (s % 4 === 0) kick(t); if (s % 4 === 2) hat(t, .22); else if (s % 2 === 1) hat(t, .07); if (s % 2 === 0) bass(t, BASS[(s / 2 + bar * 3) % 8]); if (s === 6 || s === 14 || (bar === 3 && s === 11)) stab(t, CH[bar]);
      M.next += spb; M.step++; } }; }
setInterval(() => { try { if (!CLUB.on || !AU.ctx) return; if (!CLUB.music) clubMusic(); const M = CLUB.music; M.tick();
  const p = DRIVE.foot && FOOT.me ? [FOOT.me.x, FOOT.me.z] : [CAM.pos[0], CAM.pos[2]], B = CLUB.B, bz = (B.z0 + B.z1) / 2, inside = p[0] < 405 && p[0] > 396 && p[1] > B.z0 && p[1] < B.z1;
  const d = inside ? 0 : Math.hypot(p[0] - 405, p[1] - (B.z0 + 1.2)), C = AU.ctx, vol = inside ? .55 : .55 / (1 + d * .22) * (d > 70 ? 0 : 1), cut = inside ? 16000 : 350 + 2400 / (1 + d * .6);
  M.g.gain.setTargetAtTime(vol * (S.musicOn === false || (typeof clubOpen === 'function' && !clubOpen()) ? 0 : 1), C.currentTime, .15); M.lp.frequency.setTargetAtTime(cut, C.currentTime, .15); } catch (e) {} }, 80);
function clubGoto() { if (!CLUB.on) return; if (!DRIVE.foot || !FOOT.me) strGoto(); const m = FOOT.me; m.x = 407.5; m.z = CLUB.B.z0 + 1.2; m.hy = null; if (typeof HM !== 'undefined') HM.ref = null; m.dir = Math.PI; FOOT.cy = null; say('VELVET · the club', 2); }
