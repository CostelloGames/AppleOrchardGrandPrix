/* ===== race-only build: the course picker =====
   The game opens here. Pick a course, the laps and how many AI trucks, and race. When the race ends you come back here. */
const MENU = { el: null, i: 0, open: false, busy: false, laps: '3', ai: '3', skin: '1', map: '1', pad: {}, timer: 0 };
const MENU_NOTES = { 'Figure eight': 'Bridge, jumps and mud', 'Ridge sprint': 'Up and over the ridge', 'Speedway': 'Flat, smooth and fast', 'Big oval': 'Wide and smooth, grandstands', 'Whoopsie Daisy': 'Doubles, walls to ride, big jump', 'Super 7': 'Up the hill, along, and round a giant berm', 'Big Air': 'A giant loop round the oval: monster jumps' };
/* this game is always dry and clear, with no extra effects: these settings are fixed every time it starts (the sun's place is not: see below) */
const RACE_FIXED = { timeRun: false, weatherAuto: false, rainOn: false, stormClouds: 0, stormLightning: false, lightning: false, clouds: 20, fog: 100, snow: false,
  shadowDark: 62, dust: 0, dustFine: 0, dustMotesOn: false, lensBlur: 0, carPix: 0, letterbox: 0, tyreSpray: false, ghostOn: false, beads: 0, mudSpray: 0, windshieldMud: false, glassDrops: 0, rim: 0, beamGlow: 0, autoLights: false, lights: false };
const RACE_HIDE = ['Time and weather', 'Lights'];
function raceMenuInit() {
  // Remember explicit off switches before the startup preset restores its defaults.
  const sprayOff = ['raceSpray','tyreSpray','windshieldMud'].filter(k => S[k] === false);
  for (const k in RACE_FIXED) setS(k, RACE_FIXED[k]);
  const forceMax = new URLSearchParams(location.search).get('graphics') === 'max';
  if (forceMax || ['max', 'allon'].includes(S.gfxPreset)) {
    setS('gfxPreset', forceMax ? 'max' : S.gfxPreset);
  }
  if (sunsetPreview) { setS('weatherAuto',false); setS('rainOn',false); }
  for (const k of sprayOff) setS(k, false);
  /* the Graphics switches in Settings */
  const gfx = () => { S.shadows = S.raceShadows !== false; RACE.shadowSoft = S.raceSoft !== false ? 1.3 : 0; RACE.sunShade = S.raceShade !== false;
    if (S.raceTracks === false && (TRACKS.seg.length || MESH.tracks)) { TRACKS.seg.length = 0; TRACKS.head = 0; TRACKS.dirty = false; if (MESH.tracks) { R.gl.deleteVertexArray(MESH.tracks.vao); MESH.tracks = null; } } }; gfx(); UI.onChange.push(k => { if (k.startsWith('race')) gfx(); });
  /* the sun is yours to move: Settings, Sun (time of day and direction). It stays where you leave it */
  const sunSet = () => { const t = clamp(+(S.raceTime ?? 15.5), 6.5, 18); S.timeOfDay = t; CLOCK.t = t; S.sunAz = +(S.raceSunAz ?? 200); }; sunSet(); UI.onChange.push(k => { if (k === 'raceTime' || k === 'raceSunAz') sunSet(); }); WX.rain = 0; TRUCK.wet = 0;
  for (const sec of document.querySelectorAll('.sec')) { const h = sec.querySelector('h4'); if (h && RACE_HIDE.includes(h.textContent.trim())) sec.style.display = 'none'; }
  const st = document.createElement('style');
  st.textContent = '#job,#rallystart,#qbWeather{display:none!important}'
    + '#racemenu{position:fixed;inset:0;z-index:20;display:flex;align-items:stretch;justify-content:flex-start;pointer-events:none;color:#f2ead8;font:15px ui-monospace,Menlo,Consolas,monospace}'
    + '#racemenu .panel{pointer-events:auto;width:min(470px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:12px 16px 18px;display:flex;flex-direction:column;gap:8px;text-align:center;background:linear-gradient(90deg,rgba(8,10,14,.93),rgba(8,10,14,.8))}'
    + '#racemenu .cap{position:fixed;right:14px;bottom:12px;max-width:min(520px,60vw);text-align:right;font-size:15px;line-height:1.5;padding:8px 12px;background:rgba(8,10,14,.62);border-radius:10px;pointer-events:none}'
    + '#racemenu .cap b{color:#ffe24a}'
    + '#racemenu h1{margin:0;font-size:clamp(18px,2.6vw,25px);letter-spacing:.03em;color:#ffe24a}'
    + '#racemenu h2{margin:6px 0 0;font-size:13px;letter-spacing:.12em;text-transform:uppercase;opacity:.7;text-align:left}'
    + '#racemenu .courses{display:flex;flex-direction:column;gap:6px;width:100%}'
    + '#racemenu button{font:inherit;color:inherit;background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.25);border-radius:10px;padding:8px 12px;min-height:40px;cursor:pointer}'
    + '#racemenu button.on{border-color:#ffe24a;background:rgba(255,226,74,.16)}'
    + '#racemenu .courses button{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:18px;text-align:left}'
    + '#racemenu .courses small{opacity:.7;font-size:13px;text-align:right}'
    + '#racemenu .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}'
    + '#racemenu .row button{padding:6px 10px;min-width:42px}'
    + '#racemenu .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px;width:100%}'
    + '#racemenu .grid button{display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:5px;min-height:0;font-size:12px;line-height:1.2}'
    + '#racemenu .grid .sw{display:flex;height:16px;border-radius:5px;overflow:hidden}#racemenu .grid .sw i{flex:1}'
    + '#racemenu .go{font-size:20px;background:#ffe24a;color:#16130a;border-color:#ffe24a;width:100%;font-weight:700;position:sticky;bottom:0;box-shadow:0 -10px 14px rgba(8,10,14,.9)}'
    + '#racemenu .hint{opacity:.65;font-size:12px;max-width:520px;line-height:1.5}'
    + '#racemenuback{position:fixed;right:10px;top:46px;z-index:7;font:13px ui-monospace,Menlo,Consolas,monospace;color:#f2ead8;background:rgba(10,12,16,.7);border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:8px 12px;min-height:40px;cursor:pointer}';
  document.head.append(st);
  JOB.cur = null; newJob = function () {};                       /* no delivery jobs here */
  TRAILER.body = null; TRAILER.hitched = false; MESH.trailer = null; CARGO.length = 0;   /* no trailer and no cargo: nothing to simulate or draw */
  try { if (UI.help) UI.help.style.display = 'none'; if (UI.dev) UI.dev.style.display = 'none'; } catch (e) {}
  MENU.qual = S.raceHigh ? 'High' : 'Baseline'; MENU.skin = String(clamp(Math.round(+(S.raceSkin ?? 0)), 0, 19) + 1); MENU.map = String(clamp(Math.round(+(S.raceMap ?? 0)), 0, RT_MAPS.length - 1) + 1); MENU.laps = String(S.rallyLaps || '3'); MENU.ai = S.aiOn === false ? '0' : String(S.aiCount || '3'); MENU.i = Math.max(0, COURSES.findIndex(c => c.name === (S.rallyCourse || 'Figure eight')));
  { const sr = stopRallyRace; stopRallyRace = function () { sr(); if (!MENU.busy) raceMenuShow(); }; }
  const m = document.createElement('div'); m.id = 'racemenu'; MENU.el = m; document.body.append(m);
  const back = document.createElement('button'); back.id = 'racemenuback'; back.textContent = '☰ Courses'; back.onclick = () => stopRallyRace(); document.body.append(back); MENU.back = back;
  addEventListener('keydown', e => { if (!MENU.open || (typeof GM !== 'undefined' && GM.show)) return; const n = COURSES.length;
    if (e.code === 'ArrowDown') { raceMenuPick((MENU.i + 1) % n); e.preventDefault(); } else if (e.code === 'ArrowUp') { raceMenuPick((MENU.i + n - 1) % n); e.preventDefault(); }
    else if (e.code === 'Enter') { raceMenuGo(); e.preventDefault(); } e.stopPropagation(); }, true);
  raceMenuShow(); }
function raceMenuDraw() { const m = MENU.el, op = m.querySelector('.panel'), keepY = op ? op.scrollTop : 0, keepM = m.scrollTop; m.textContent = '';
  requestAnimationFrame(() => { const np = m.querySelector('.panel'); if (np) np.scrollTop = keepY; m.scrollTop = keepM; });   /* picking something keeps the menu where it was */
  const add = (p, tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; p.append(e); return e; };
  const P = add(m, 'div', '', 'panel'), rgb = c => 'rgb(' + c.map(v => Math.round(v)).join(',') + ')', sk = RT_SKINS[+MENU.skin - 1], mk = RT_MAPS[+MENU.map - 1], C0 = COURSES[MENU.i];
  add(P, 'h1', 'Apple Orchard Grand Prix');
  /* your career: the bank, your record, and the way into the garage and shop */
  if (typeof careerOn === 'function' && careerOn()) { const C = car(), cr = add(P, 'div', '', 'row'); cr.style.cssText = 'justify-content:space-between;width:100%;align-items:center';
    add(cr, 'span', '$' + C.money.toLocaleString() + ' · ' + C.races + ' races · ' + C.wins + ' wins').style.cssText = 'color:#7ef07a;font-weight:bold';
    const gb = add(cr, 'button', '🔧 Garage & shop'); gb.style.cssText = 'background:#7ef07a;color:#0a1a0a;font-weight:bold'; gb.onclick = () => garageOpen(); }
  add(P, 'h2', 'Level');
  const cs = add(P, 'div', '', 'courses');
  COURSES.forEach((C, i) => { const b = add(cs, 'button', '', i === MENU.i ? 'on' : ''); add(b, 'span', C.name); add(b, 'small', MENU_NOTES[C.name] || ''); b.onclick = () => raceMenuPick(i); });
  const row = (label, opts, key) => { const r = add(P, 'div', '', 'row'); add(r, 'span', label); for (const o of opts) { const b = add(r, 'button', o, MENU[key] === o ? 'on' : ''); b.onclick = () => { MENU[key] = o; if (key === 'qual') setS('raceHigh', o === 'High'); if (key === 'body') { chooseRaceRide(o === 'Car' ? 'hatch' : 'truck'); if (o !== 'Car') setS('raceBody', o === 'Rally' ? 'rally' : 'block'); raceQuality(); } raceMenuDraw(); }; } };
  row('Laps', ['1', '3', '5'], 'laps'); row('AI trucks', ['0', '1', '3', '5', '7'], 'ai');
  /* the map looks: a strip of its ground, road, water and sky colours on each */
  add(P, 'h2', 'Map look'); { const g = add(P, 'div', '', 'grid');
    RT_MAPS.forEach((K, i) => { if (K.hidden) return; const b = add(g, 'button', '', MENU.map === String(i + 1) ? 'on' : ''), sw = add(b, 'div', '', 'sw'), p = K.pal, col = p ? [[p[0], p[1], p[2]], [p[9], p[10], p[11]], [p[15], p[16], p[17]], K.zen] : [[.4, .55, .25], [.5, .45, .35], [.3, .8, .8], [.3, .5, .85]];
      for (const c of col) add(sw, 'i').style.background = rgb(c.map(v => v * 255)); add(b, 'span', K.name.replace(' (original)', '')); b.onclick = () => { MENU.map = String(i + 1); setS('raceMap', i); raceMenuDraw(); }; }); }
  /* the sky, and a thunderstorm for any level */
  { const r = add(P, 'div', '', 'row'); add(r, 'span', 'Sky'); RACE_SKIES.forEach(([n], i) => { const b = add(r, 'button', n, +(S.raceSky ?? 0) === i ? 'on' : ''); b.onclick = () => { setS('raceSky', i); raceMenuDraw(); }; }); }
  { const r = add(P, 'div', '', 'row'); add(r, 'span', 'Ejection'); for (const [n, v] of [['On', true], ['Off', false]]) { const b = add(r, 'button', n, (S.raceEject !== false) === v ? 'on' : ''); b.onclick = () => { setS('raceEject', v); raceMenuDraw(); }; } }
  { const r = add(P, 'div', '', 'row'); add(r, 'span', 'Weather'); for (const [n, v] of [['Clear', false], ['Thunderstorm', true]]) { const b = add(r, 'button', n, !!S.raceStorm === v ? 'on' : ''); b.onclick = () => { setS('raceStorm', v); raceMenuDraw(); }; } }
  /* the trucks: the paint colours, and who is driving */
  add(P, 'h2', 'Truck'); { const g = add(P, 'div', '', 'grid');
    RT_SKINS.forEach((K, i) => { const b = add(g, 'button', '', MENU.skin === String(i + 1) ? 'on' : ''), sw = add(b, 'div', '', 'sw'); for (const c of [K.a, K.b, K.c]) add(sw, 'i').style.background = rgb(c); add(b, 'span', (i + 1) + ' ' + K.who); b.onclick = () => { MENU.skin = String(i + 1); setS('raceSkin', i); raceMenuDraw(); }; }); }
  MENU.body = S.raceBody === 'rally' ? 'Rally' : S.raceBody === 'hatch' ? 'Car' : 'Block'; row('Body', ['Block', 'Rally', 'Car'], 'body'); add(P, 'div', MENU.body === 'Rally' ? 'Rally: the detailed rally truck, about 3,000 triangles. Same wheels, same hit box.' : 'Block: the light block truck, fastest', 'hint');
  row('Quality', ['Baseline', 'High'], 'qual'); add(P, 'div', MENU.qual === 'High' ? 'High: see-through windows, a cab, and a driver you can see' : 'Baseline: fastest, the driver is painted on the glass', 'hint');
  add(P, 'button', 'Race', 'go').onclick = () => raceMenuGo();
  { const r = add(P, 'div', '', 'row'); if (REC.last) add(r, 'button', 'Replay studio: last race').onclick = () => replayStart(REC.last); add(r, 'button', 'Open a race file').onclick = () => studioLoadRace(); }
  /* races kept in this browser with 💾 Save race in the replay studio: open one to keep editing it */
  { const box = add(P, 'div', '', 'saved'); box.style.cssText = 'width:100%;text-align:left'; studioKeptRaces().then(L => { if (!L.length) return; add(box, 'h2', 'Saved races');
      for (const it of L) { const r = add(box, 'div', '', 'row'); r.style.cssText = 'justify-content:space-between;flex-wrap:nowrap'; const o = add(r, 'button', it.name); o.style.cssText = 'flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'; o.onclick = () => studioOpenKept(it.k);
        const d = add(r, 'button', '✕'); d.title = 'Delete this saved race'; d.onclick = async () => { if (!(await askYes('Delete "' + it.name + '"?'))) return; await IDB.del('races', it.k); store.set('studioProject:' + it.k, null); raceMenuDraw(); }; } }); }
  { const sb = add(P, 'button', 'Speed test (15 seconds)'); sb.onclick = () => { sb.textContent = 'Testing… hold on'; setTimeout(() => { try { raceBench(); } catch (e) { MENU.bench = 'The speed test could not run: ' + (e && e.message || e); raceMenuDraw(); } }, 60); }; }
  if (MENU.bench) { const t = add(P, 'div', '', 'hint'); t.style.cssText = 'opacity:1;font-size:13px;text-align:left;white-space:pre-wrap;background:rgba(0,0,0,.5);padding:10px 14px;border-radius:8px;width:100%;box-sizing:border-box'; t.textContent = MENU.bench; }
  add(P, 'div', 'W / S or the triggers: throttle and brake · A / D or the stick: steer · Space: handbrake · R or the touchpad button: back on the track · C: camera', 'hint');
  /* what you are looking at, over the live picture of your truck on the start line */
  const cap = add(m, 'div', '', 'cap'); cap.innerHTML = '<b>' + C0.name + '</b> · ' + mk.name.replace(' (original)', '') + '<br>' + sk.name + ' · driver: <b>' + sk.who + '</b>'; }
/* behind the menu the camera slowly circles your truck on the start line, so you see the paint, the driver and the level you've picked */
function menuCam() { const B = TRUCK.body; if (!B || !MENU.open) return; if (typeof INTRO !== 'undefined' && INTRO.rl) return;   /* the opening reel films its own race */ if (MENU.map2) MENU.map2.style.display = (typeof INTRO !== 'undefined' && INTRO.on) ? 'none' : MENU.map2.style.display; if (typeof INTRO !== 'undefined' && INTRO.on && INTRO.cam) { CAM.force = INTRO.cam; return; }
  if (bikeSetupCamera(B)) return;
  /* picking a track: a drone sweeps round the real track, slowly and for as long as you look, under its yellow diagram (the garage shows your truck instead) */
  if (!(typeof GAR !== 'undefined' && GAR.on) && S.menuDrone !== false) { const C = COURSES[MENU.i], P = (C && C.path) || RALLY.path; if (P && P.length) { if (!C.mbox) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } C.mbox = [x0, x1, z0, z1]; }
      const [x0, x1, z0, z1] = C.mbox, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ext = Math.max(x1 - x0, z1 - z0, 150), t = performance.now() / 1000, a = t * .07, r = ext * (.42 + .08 * Math.sin(t * .05)), gy = groundH(cx, cz), h = ext * .17 + 30 + Math.sin(t * .09) * ext * .05;
      CAM.force = { pos: [cx + Math.cos(a) * r, gy + h, cz + Math.sin(a) * r], at: [cx - Math.cos(a) * r * .15, gy, cz - Math.sin(a) * r * .15], menu: true, drone: true };
      /* every so often the drone drops down for a close pass over the track's showpiece, then climbs back out */
      const cyc = t % 24; if (cyc > 15 && P === RALLY.path) { try { CAM.force = featureShot(C, (cyc - 15) / 9, Math.floor(t / 24) % 2 ? 1 : -1); } catch (e) { } }
      menuMap(C, P); return; } }
  if (MENU.map2) MENU.map2.style.display = 'none'; const t = performance.now() / 1000, a = t * .32, r = S.raceHigh ? 6.8 : 7.8, c = B.x, ca = Math.cos(a), sa = Math.sin(a), pos = [c[0] + ca * r, c[1] + 2.5 + Math.sin(t * .4) * .4, c[2] + sa * r];
  const rt = V.norm(V.cross(V.norm(V.sub([c[0], c[1] + .9, c[2]], pos)), [0, 1, 0])), W = innerWidth, sh = W > 760 ? 2.1 : 0; CAM.force = { pos, at: [c[0] - rt[0] * sh, c[1] + .9, c[2] - rt[2] * sh], menu: true }; }

/* a track's showpiece for close drone clips: the bridge on the figure eight, otherwise the spot where the road
   heaves most (jumps, whoops, berms) or, on flat tracks, its tightest banked turn */
function trackFeature(C) { if (C.feat && C.feat.n === RALLY.path.length) return C.feat; const P = RALLY.path, n = P.length; let best = -1, bi = 0;
  if (RALLY.decks && RALLY.decks.length && C.bridge) { const D = RALLY.decks[0]; let bd = 1e9; for (let j = 0; j < n; j++) { const d = Math.hypot(P[j].x - D.c[0], P[j].z - D.c[1]); if (d < bd) { bd = d; bi = j; } } }
  else { const h = P.map(p => groundH(p.x, p.z)), k = 6; for (let j = 0; j < n; j++) { const a = P[(j - k + n) % n], b = P[j], c = P[(j + k) % n], v = Math.abs(h[(j - k + n) % n] - 2 * h[j] + h[(j + k) % n]),
      t = Math.abs(Math.atan2(Math.sin(Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x)), Math.cos(Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x)))), sc = v * 3 + t; if (sc > best) { best = sc; bi = j; } } }
  return C.feat = { i: bi, n }; }
/* u 0..1: a low drone slides along the road past the showpiece, off to one side, keeping it in frame */
function featureShot(C, u, side) { const P = RALLY.path, n = P.length, F = trackFeature(C), p = P[F.i], q = P[(F.i + 4) % n], o = P[(F.i - 4 + n) % n], dl = Math.hypot(q.x - o.x, q.z - o.z) || 1, d = [(q.x - o.x) / dl, (q.z - o.z) / dl], nx = -d[1] * side, nz = d[0] * side,
    gy = groundH(p.x, p.z), s = -26 + 52 * u, px = p.x + d[0] * s + nx * 22, pz = p.z + d[1] * s + nz * 22;
  return { pos: [px, Math.max(gy, groundH(px, pz)) + 10 + 4 * Math.sin(u * 3.1), pz], at: [p.x + d[0] * s * .35, gy + 1.5, p.z + d[1] * s * .35], menu: true, drone: true }; }
/* the yellow diagram of the picked track, over the drone picture: the line of the road and where the start is */
function menuMap(C, P) { let cv = MENU.map2; if (!cv) { cv = MENU.map2 = document.createElement('canvas'); cv.width = cv.height = 260; cv.style.cssText = 'position:fixed;right:16px;top:60px;width:min(26vw,260px);height:min(26vw,260px);z-index:9;pointer-events:none'; document.body.append(cv); }
  cv.style.display = MENU.open && !(typeof INTRO !== 'undefined' && INTRO.on) && !(typeof CC !== 'undefined' && CC.on) ? '' : 'none'; if (cv._c === C.name) return; cv._c = C.name; const g = cv.getContext("2d"), [x0, x1, z0, z1] = C.mbox, sc = 220 / Math.max(x1 - x0, z1 - z0), ox = 130 - (x0 + x1) / 2 * sc, oz = 130 - (z0 + z1) / 2 * sc;
  g.clearRect(0, 0, 260, 260); g.lineCap = g.lineJoin = 'round'; const line = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); P.forEach((p, j) => j ? g.lineTo(ox + p.x * sc, oz + p.z * sc) : g.moveTo(ox + p.x * sc, oz + p.z * sc)); g.closePath(); g.stroke(); };
  line(11, 'rgba(0,0,0,.55)'); line(6, '#ffd23a'); const s = P[RALLY.startIdx || 0] || P[0]; g.fillStyle = '#fff'; g.fillRect(ox + s.x * sc - 5, oz + s.z * sc - 5, 10, 10);
  g.font = 'bold 15px ui-monospace,monospace'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(C.name.toUpperCase(), 130, 250); g.fillStyle = '#ffd23a'; g.fillText(C.name.toUpperCase(), 130, 250); }
/* choosing a course puts the truck on its start line, so you see the course behind the menu */
function raceMenuPick(i) { MENU.i = i; const C = COURSES[i]; setS('rallyCourse', C.name); if (MESH.rallyBy) MESH.rally = MESH.rallyBy[C.name]; try { rallyGoto(); TRUCK.park = true; const m = document.getElementById('msg'); if (m) m.style.display = 'none'; } catch (e) { console.warn('menu course', e); } raceMenuDraw(); }
function raceMenuShow() { MENU.open = true; MENU.el.style.display = 'flex'; MENU.back.style.display = 'none'; raceMenuPick(MENU.i);
  clearInterval(MENU.timer); MENU.timer = setInterval(raceMenuPad, 100); }
function raceMenuGo() { if (!MENU.open) return; MENU.open = false; if (MENU.map2) MENU.map2.style.display = 'none'; MENU.busy = true; clearInterval(MENU.timer); MENU.el.style.display = 'none'; MENU.back.style.display = ''; if (CAM.force && CAM.force.menu) CAM.force = null;
  try { audioStart(); } catch (e) {}
  setS('rallyLaps', MENU.laps); setS('aiOn', MENU.ai !== '0'); if (MENU.ai !== '0') setS('aiCount', MENU.ai);
  if (COURSES[MENU.i]) setS('rallyCourse', COURSES[MENU.i].name);
  if (!TRUCK.bike) { setS('camMode','cab'); CAM.oyaw = CAM.opitch = 0; }
  try { startRallyRace(); } finally { MENU.busy = false; } }
/* a controller works the menu: up and down choose, the bottom face button (Cross) starts. Only polled while the menu is open */
function raceMenuPad() { if (!MENU.open || (typeof GM !== 'undefined' && GM.show)) return; const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p); if (!gp) return;
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ay = gp.axes[1] || 0, now = { up: b(12) || ay < -.6, down: b(13) || ay > .6, go: b(0) }, was = MENU.pad, n = COURSES.length; MENU.pad = now;
  if (now.down && !was.down) raceMenuPick((MENU.i + 1) % n); if (now.up && !was.up) raceMenuPick((MENU.i + n - 1) % n); if (now.go && !was.go) raceMenuGo(); }
/* scenery this build leaves out is never built */
{ const g = buildGrass; buildGrass = function () { return RACE.grass ? g() : null; }; }
{ const c = buildClutter; buildClutter = function () { return RACE.clutter ? c() : null; }; }
{ const a = buildAirstrips; buildAirstrips = function () { return RACE.strips ? a() : null; }; }
{ const h = buildHillMesh; buildHillMesh = function () { const f = mbFinish; mbFinish = mbFinishChunked; try { return h.apply(this, arguments); } finally { mbFinish = f; } }; }   /* the hill model is cut into squares too */
/* left out of the racing game altogether: the farm buildings, the test lot, the people standing at the farms, the cargo models and the tree models */
buildPlaces = function () { return null; }; buildLotMesh = function () { return null; }; addPeople = function () {}; buildCargoMeshes = function () { return {}; };
{ const t = buildTrees; buildTrees = function () { return RACE.trees ? t() : null; }; }
/* trees and clutter this build doesn't draw can't be hit either (they were invisible walls off the course) */
{ const tn = treesNear; treesNear = function (x, z) { return RACE.trees ? tn(x, z) : []; }; }
/* The speed test: how long this computer's graphics chip really takes to draw one frame, and how much of that each part is.
   It draws the view behind the menu over and over, waiting for the chip to finish each time, first whole and then with one part left out.
   Nothing here runs during a race. */
function raceBench() { const gl = R.gl, px = new Uint8Array(4), out = [];
  const time = () => { const ts = []; for (let i = 0; i < 3; i++) { render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } for (let i = 0; i < 45; i++) { const t = performance.now(); render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t); } ts.sort((a, c) => a - c); return ts[22]; };   /* the middle one of 45 readings: steadier than a few */
  const whole = time(), row = (name, ms) => out.push(name.padEnd(20) + ms.toFixed(1).padStart(6) + ' ms');
  row('Whole frame', whole); out.push('  (room for about ' + Math.round(1000 / Math.max(whole, .1)) + ' frames a second)');
  { const f = drawGround; drawGround = function () {}; row('  ground', Math.max(0, whole - time())); drawGround = f; }
  { const c = MESH.rally, h = MESH.hill; MESH.rally = null; MESH.hill = null; row('  course and signs', Math.max(0, whole - time())); MESH.rally = c; MESH.hill = h; }
  { const b = MESH.truck.body, w = MESH.truck.wheel, a = aiDraw; MESH.truck.body = null; MESH.truck.wheel = null; aiDraw = function () {}; row('  trucks', Math.max(0, whole - time())); MESH.truck.body = b; MESH.truck.wheel = w; aiDraw = a; }
  { const da = gl.drawArrays; gl.drawArrays = function (m, f, n) { if (m === gl.TRIANGLES && n === 3) return; return da.call(gl, m, f, n); }; row('  lighting step', Math.max(0, whole - time())); gl.drawArrays = da; }
  { const s0 = S.shadows; S.shadows = false; row('  shadows', Math.max(0, whole - time())); S.shadows = s0; }
  { const r0 = S.pixH; S.pixH = 144; row('At 144 pixel rows', time()); S.pixH = r0; render(); }
  { const e = gl.getExtension('WEBGL_debug_renderer_info'); out.push('Chip: ' + String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 60)); }
  MENU.bench = out.join('\n'); raceMenuDraw(); }
/* The frame counter (top right, during a race): the real test of "never under 60". Once a second it shows the frames drawn in that second
   and how many frames in the last ten seconds came late (took longer than a sixtieth of a second and a bit). */
{ const f0 = frame; let last = 0, n = 0, t0 = 0, el = null; const late = [];
  frame = function (now) { if (last) { const d = now - last; n++; if (d > 21) late.push(now); } last = now;
    if (now - t0 >= 1000) { while (late.length && now - late[0] > 10000) late.shift(); if (!el) { el = document.createElement('div'); el.id = 'racefps'; el.style.cssText = 'position:fixed;right:118px;top:50px;z-index:7;font:12px ui-monospace,Menlo,Consolas,monospace;color:#f2ead8;background:rgba(10,12,16,.6);border-radius:6px;padding:4px 8px;pointer-events:none'; document.body.append(el); }
      el.style.display = S.raceCounter === false ? 'none' : ''; el.textContent = Math.round(n * 1000 / (now - t0)) + ' frames a second · ' + late.length + ' late in the last 10 s'; el.style.color = late.length > 30 ? '#ff8a6a' : late.length ? '#ffd070' : '#9be89b'; n = 0; t0 = now; }
    return f0(now); }; }
/* no ghost truck: your best lap is not recorded as a see-through truck and none is drawn (lap times and bests are still kept) */
ghostTick = function () {}; ghostDraw = function () {};
/* tyre tracks can be switched off (Settings, Graphics): then none are laid down and the ones on the ground are cleared */
{ const a = addTrack; addTrack = function () { if (S.raceTracks === false) return; return a.apply(this, arguments); }; }
/* the map skin's sky, haze and cartoon look, applied after the game has worked out the day's own sky */
{ const u = updateSky; updateSky = function () { u(); const K = rtMap(); raceQuality(); if (MENU.open) menuCam(); else if (CAM.force && CAM.force.menu) CAM.force = null; sceneryCheck(); if (typeof bridgeCheck === 'function') bridgeCheck(); waterCheck(); try { if (SCEN.wat && TRUCK.body && TRUCK.body.x[1] < SCEN.wat[0] - 2.4 && RALLY.race && RALLY.race.st === 'run') resetTruck(); } catch (e) { } RACE.cel = K.mode > 0; RACE.outlineK = K.mode > 0 ? 1.5 : 1; RACE.skyNight = !!K.night; if (K.mode > 0) { SKY.zen = K.zen; SKY.hor = K.hor; SKY.fogC = K.fog; SKY.glow = K.night ? [0, 0, 0] : SKY.glow; } }; }

/* the truck's body mesh: the baseline one, or the high-quality one with a cab and a flat-cut driver in it */
function raceQuality() { const T = MESH.truck; if (!T || !T.sq) return; const K = S.raceBody === 'rally' && T.rl ? T.rl : S.raceBody === 'hatch' && T.hc ? T.hc : T.sq, want = S.raceHigh ? K.hi : K.lo; if (T.body !== want) T.body = want; if (T.wheel !== K.wheel) T.wheel = K.wheel; const f = K.far || null; if ((T.far && T.far.body) !== f) T.far = f ? { body: f } : null; }

/* a button to the replay studio whenever there is a race to watch (during a race it pauses and shows the race so far) */
setInterval(() => { let b = document.getElementById('replaybtn'); const show = !REPLAY.on && (REC.last || (REC.cur && REC.cur.frames.length > 60)) && !(typeof MENU !== 'undefined' && MENU.open);
  if (!b) { b = document.createElement('button'); b.id = 'replaybtn'; b.textContent = '🎬 Replay studio'; b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:21;font:13px ui-monospace,monospace;color:#16130a;background:#ffe24a;border:0;border-radius:8px;padding:6px 10px;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.5)'; b.onclick = () => replayStart(); document.body.append(b); }
  b.style.display = show ? '' : 'none'; }, 400);
