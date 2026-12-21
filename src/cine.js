/* ===== race day: the film before your first race =====
   From the moment you're in your truck until the lights go green, the camera tells the story: a drone sweeping over the grid, a pass over
   the cheering crowd, a low run down the line of trucks, close-ups of the drivers in their cabs (laughing, glaring, pulling faces, revving
   up), you and your truck, and the countdown 3, 2, 1. On GO it drops you straight into the driver's seat with the controls live.
   Crowd and engines build as it goes. Runs for the opening's race (INTRO.sync); the countdown itself is the race's own. */
const CINE = { on: false, face: {}, shots: [], t0: 0 };
{ const st = document.createElement('style'); st.textContent = 'body.cinehud #rallyhud, body.cinehud #rallyboard, body.cinehud #quickbtns, body.cinehud #racefps, body.cinehud #msg, body.cinehud #racemenuback, body.cinehud #replaybtn, body.cinehud button{visibility:hidden!important}'; document.head.append(st); }
function cineCars() { const out = [{ k: 0, T: TRUCK }]; AIS.forEach((A, i) => out.push({ k: i + 1, T: A })); return out.filter(c => c.T && c.T.body); }
function cineStart() { if (CINE.on) return; CINE.on = true; CINE.t0 = performance.now() / 1000; CINE.face = {}; CINE.lastCheer = 0; CINE.lastRev = 0; CINE.prevCam = S.camMode;
  const left = Math.max(6, INTRO.GO - introSongT()), cars = cineCars(), sh = [], add = (kind, len, k) => sh.push({ kind, len, k });
  /* the running order: wide and grand first, then the people, then you, then the countdown behind your truck */
  const opening = [['drone', 6], ['crowd', 5], ['grid', 5]]; let used = 0; for (const [k, l] of opening) { if (used + l > left - 9) break; add(k, l); used += l; }
  const ais = cars.filter(c => c.k > 0); let i = 0; while (used < left - 9 && ais.length) { add('face', 3.2, ais[i % ais.length].k); used += 3.2; i++; if (i === 2 && used < left - 9) { add('drone', 4.5); used += 4.5; } if (i === 4 && used < left - 9) { add('crowd', 4); used += 4; } }
  add('you', Math.max(3, left - used - 4.5)); add('hero', 4.5);
  { const ST = ['orbit', 'side', 'low', 'crane', 'passenger', 'sweep', 'push'], o = Math.floor(Math.random() * ST.length); let n = 0; for (const x of sh) if (x.kind === 'face') x.style = ST[(o + n++) % ST.length]; let m = 0; for (const x of sh) if (x.kind === 'face' && m++ % 3 !== 2) x.act = m % 2; const you = sh.find(x => x.kind === 'you'); if (you) you.style = 'orbit'; } CINE.shots = sh; CINE.end = CINE.t0 + left; requestAnimationFrame(cineFrame); }
function cineStop() { if (!CINE.on) return; CINE.on = false; document.body.classList.remove('cinehud'); CINE.face = {}; if (CINE.el) CINE.el.style.display = CINE.top.style.display = 'none'; if (CAM.force && CAM.force.cine) CAM.force = null; }
const CINE_FACES = [2, 78, 76, 3, 1, 75, 79, 11];   /* laughing, glaring, tongue out, grinning, grimacing, smug, shouting, raspberry */
function cineFrame() { if (!CINE.on) return; requestAnimationFrame(cineFrame); const R = RALLY.race;
  /* GO: straight into the driver's seat, controls live */
  if (!R || R.st !== 'count') { cineStop(); if (R && R.st === 'run') { setS('camMode', 'cab'); CAM.force = null; } return; }
  const now = performance.now() / 1000, t = now - CINE.t0, toGo = Math.max(0, INTRO.GO - introSongT()); let a = 0, shot = CINE.shots[CINE.shots.length - 1], st = 0; for (const s of CINE.shots) { if (t < a + s.len) { shot = s; st = a; break; } a += s.len; } const u = clamp((t - st) / shot.len, 0, 1), e = u * u * (3 - 2 * u);
  const cars = cineCars(), me = TRUCK.body, near = cars.filter(c => V.len(V.sub(c.T.body.x, me.x)) < 45), gx = near.reduce((s, c) => s + c.T.body.x[0], 0) / near.length, gz = near.reduce((s, c) => s + c.T.body.x[2], 0) / near.length, gy = groundH(gx, gz);   /* the grid around you (in the teaching race the others are strung out up the road) */
  const F = me.dirW([1, 0, 0]), f = V.norm([F[0], 0, F[2]]), sd = [-f[2], 0, f[0]]; let pos, at, fov, up;
  CINE.face = {}; for (const c of cars) if (c.k > 0) CINE.face[c.k] = CINE_FACES[(c.k * 3 + Math.floor(t / 2.2)) % CINE_FACES.length];   /* everyone's pulling faces at someone */
  if (shot.kind === 'drone') { const ang = st * .7 + e * 1.4, r = 40 - e * 10; pos = [gx + Math.cos(ang) * r, gy + 26 - e * 10, gz + Math.sin(ang) * r]; at = [gx, gy + 1, gz]; }
  else if (shot.kind === 'crowd') { /* over the heads of the spectators beside the grid, the trucks beyond them */ const props = (RALLY.props || []).filter(p => Math.hypot(p[0] - gx, p[1] - gz) < 60);
    const p0 = props.length ? props[0] : [gx + sd[0] * 14, gz + sd[2] * 14], p1 = props.length > 3 ? props[Math.min(props.length - 1, 6)] : [p0[0] + f[0] * 30, p0[1] + f[2] * 30], x = p0[0] + (p1[0] - p0[0]) * e, z = p0[1] + (p1[1] - p0[1]) * e;
    pos = [x, groundH(x, z) + 4.2 - e * 1.5, z]; at = [gx, gy + 1.2, gz]; }
  else if (shot.kind === 'grid') { /* low along the line of trucks, back to front, bumper height */ const back = near.reduce((m, c) => Math.min(m, V.dot(V.sub(c.T.body.x, [gx, 0, gz]), f)), 0) - 8, front = near.reduce((m, c) => Math.max(m, V.dot(V.sub(c.T.body.x, [gx, 0, gz]), f)), 0) + 8, along = back + (front - back) * e;
    const x = gx + f[0] * along + sd[0] * 6.5, z = gz + f[2] * along + sd[2] * 6.5; pos = [x, groundH(x, z) + .55, z]; at = [x - sd[0] * 6.5 + f[0] * 6, groundH(x, z) + 1.1, z - sd[2] * 6.5 + f[2] * 6]; }
  else if (shot.kind === 'face' || shot.kind === 'you') { /* each driver gets his own kind of shot: never the same move twice in a row */ const c = cars.find(x => x.k === (shot.kind === 'you' ? 0 : shot.k)) || cars[0], B = c.T.body;
    if (shot.act !== undefined && !shot.acted && typeof actStart === 'function') { shot.acted = true; actStart(c.k, shot.act); }   /* some of them crack a soda or light up for the camera */
    const r = cineDriverCam(shot.style || 'push', B, e, u, c.k); pos = r.pos; at = r.at; fov = r.fov; up = r.up;
    if (shot.kind === 'you') CINE.face[0] = [3, 80, 2][Math.floor(t / 1.6) % 3]; else CINE.face[c.k] = CINE_FACES[(c.k * 5 + Math.floor((t - st) / 1.1)) % CINE_FACES.length];
    if (now - CINE.lastRev > 1.4 && shot.kind === 'face') { CINE.lastRev = now; try { auTone(70, 210, .7, .16 * sv('vol'), 'sawtooth'); auTone(140, 380, .5, .07 * sv('vol'), 'square'); } catch (er) { } } }
  else { /* the hero shot: low behind your truck, the countdown on the gantry ahead */ const B = me, Fw = B.dirW([1, 0, 0]); pos = V.add(B.x, V.add(V.mul(Fw, -7 + e * 2), [0, 1.3 - e * .3, 0])); pos[1] = Math.max(pos[1], groundH(pos[0], pos[2]) + .5); at = V.add(B.x, V.add(V.mul(Fw, 12), [0, 1.2, 0])); }
  CAM.force = { pos, at, cine: true, fov, up }; document.body.classList.toggle('cinehud', toGo > 4.2);   /* the race's own countdown shows for the last few seconds */
  /* the clock to the green light, letterboxed like a broadcast */ let el = CINE.el; if (!el) { el = CINE.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:13vh;background:#000;z-index:25;display:flex;align-items:center;justify-content:center;font:bold 2.6vh ui-monospace,monospace;color:#ffd23a;letter-spacing:.2em;pointer-events:none'; document.body.append(el); const tp = CINE.top = document.createElement('div'); tp.style.cssText = 'position:fixed;left:0;right:0;top:0;height:13vh;background:#000;z-index:25;pointer-events:none'; document.body.append(tp); }
  el.style.display = CINE.top.style.display = ''; el.textContent = 'RACE DAY · FIGURE EIGHT · GREEN LIGHT IN ' + Math.floor(toGo / 60) + ':' + String(Math.ceil(toGo % 60) % 60).padStart(2, '0');
  /* the crowd builds: cheers more often and louder as GO comes */
  { if (now - CINE.lastCheer > clamp(toGo / 6, .9, 3)) { CINE.lastCheer = now; try { auNoiseHit(1300 + Math.random() * 600, .7, 1.6, (.12 + .25 * (1 - toGo / 50)) * sv('vol'), 'bandpass'); } catch (er) { } } } }

/* the driver shots. e = eased 0..1 through the shot, u = linear. pos/at in the world; fov in degrees; up tilted for a Dutch angle */
function cineDriverCam(style, B, e, u, k) { const com = B.com || [0, 0, 0], W = p => B.toW(V.sub(p, com)), Fw = B.dirW([1, 0, 0]), Sw = B.dirW([0, 0, 1]), Uw = B.dirW([0, 1, 0]), seat = W([-.12, 1.55, -.36]), add = (...v) => v.reduce((a, b) => V.add(a, b), [0, 0, 0]);
  const roll = a => { const rt = V.norm(V.cross(Fw, [0, 1, 0])); return V.norm(V.add(V.mul([0, 1, 0], Math.cos(a)), V.mul(rt, Math.sin(a)))); }, gnd = p => { p[1] = Math.max(p[1], groundH(p[0], p[2]) + .3); return p; };
  if (style === 'orbit') { /* Michael Bay: low and fast all the way round him, looking up, the horizon rolling */ const a = -1.2 + e * 3.6 + k, r = 4.4 - Math.sin(u * Math.PI) * .9;
    return { pos: gnd(add(B.x, V.mul(Fw, Math.cos(a) * r), V.mul(Sw, Math.sin(a) * r), [0, .5, 0])), at: add(seat, [0, .1, 0]), fov: 58, up: roll(Math.sin(u * Math.PI * 2) * .14) }; }
  if (style === 'side') { /* outside his window, sliding past it, close */ return { pos: add(seat, V.mul(Sw, -(2.3 - e * .9)), V.mul(Fw, .9 - e * 1.6), [0, .12, 0]), at: add(seat, V.mul(Fw, .2)), fov: 46 }; }
  if (style === 'low') { /* on the dirt in front of the bumper, looking up at him through the windscreen, rising */ return { pos: gnd(add(B.x, V.mul(Fw, 5 - e * 1.2), V.mul(Sw, -.5), [0, -.4 + e * .5, 0])), at: add(seat, [0, .25, 0]), fov: 68, up: roll(-.08) }; }
  if (style === 'tele') { /* a long lens from far off, his cab filling the frame, the background squashed */ return { pos: gnd(add(seat, V.mul(Fw, 24), V.mul(Sw, -9 - e * 3), [0, .8, 0])), at: add(seat, [0, .05, 0]), fov: 10 }; }
  if (style === 'crane') { /* down from high above onto the cab */ return { pos: add(seat, V.mul(Uw, 10 - e * 7.5), V.mul(Fw, 3.4 - e * 1.4), V.mul(Sw, -2.4)), at: seat, fov: 50 }; }
  if (style === 'passenger') { /* from the passenger seat: him, side on, the windscreen beyond */ return { pos: add(W([-.08, 1.72, .42]), V.mul(Fw, -.1 + e * .25)), at: add(seat, [0, .05, 0]), fov: 78, up: roll(.05) }; }
  if (style === 'sweep') { /* from behind the truck, up over the cab roof and down in front, looking at him all the way */ const p = add(B.x, V.mul(Fw, -5 + e * 10), V.mul(Sw, -1.6), V.mul(Uw, 1.8 + Math.sin(e * Math.PI) * 2.2)); return { pos: gnd(p), at: add(seat, V.mul(Fw, e > .5 ? 0 : .6)), fov: 64 }; }
  /* push: through the windscreen, a little to his side, slowly in */ const d = 3.4 - e * 1.1; return { pos: add(seat, V.mul(Fw, d), V.mul(Sw, -.55 + e * .2), [0, .32, 0]), at: add(seat, [0, .12, 0]) }; }
