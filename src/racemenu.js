/* ===== race-only build: the course picker =====
   The game opens here. Pick a course, the laps and how many AI trucks, and race. When the race ends you come back here. */
const MENU = { el: null, i: 0, open: false, busy: false, laps: '3', ai: '3', skin: '1', map: '1', pad: {}, timer: 0 };
const MENU_NOTES = { 'Figure eight': 'Bridge, jumps and mud', 'Ridge sprint': 'Up and over the ridge', 'Speedway': 'Flat, smooth and fast' };
/* this game is always dry and clear, with no extra effects: these settings are fixed every time it starts (the sun's place is not: see below) */
const RACE_FIXED = { timeRun: false, weatherAuto: false, rainOn: false, stormClouds: 0, stormLightning: false, lightning: false, clouds: 20, fog: 100, snow: false,
  shadowDark: 62, dust: 0, dustFine: 0, dustMotesOn: false, lensBlur: 0, carPix: 0, letterbox: 0, tyreSpray: false, ghostOn: false, beads: 0, mudSpray: 0, windshieldMud: false, glassDrops: 0, rim: 0, beamGlow: 0, autoLights: false, lights: false };
const RACE_HIDE = ['Time and weather', 'Lights'];
function raceMenuInit() {
  for (const k in RACE_FIXED) setS(k, RACE_FIXED[k]);
  /* the Graphics switches in Settings */
  const gfx = () => { S.shadows = S.raceShadows !== false; RACE.shadowSoft = S.raceSoft !== false ? 1.3 : 0; RACE.sunShade = S.raceShade !== false;
    if (S.raceTracks === false && (TRACKS.seg.length || MESH.tracks)) { TRACKS.seg.length = 0; TRACKS.head = 0; TRACKS.dirty = false; if (MESH.tracks) { R.gl.deleteVertexArray(MESH.tracks.vao); MESH.tracks = null; } } }; gfx(); UI.onChange.push(k => { if (k.startsWith('race')) gfx(); });
  /* the sun is yours to move: Settings, Sun (time of day and direction). It stays where you leave it */
  const sunSet = () => { const t = clamp(+(S.raceTime ?? 15.5), 6.5, 17.5); S.timeOfDay = t; CLOCK.t = t; S.sunAz = +(S.raceSunAz ?? 200); }; sunSet(); UI.onChange.push(k => { if (k === 'raceTime' || k === 'raceSunAz') sunSet(); }); WX.rain = 0; TRUCK.wet = 0;
  for (const sec of document.querySelectorAll('.sec')) { const h = sec.querySelector('h4'); if (h && RACE_HIDE.includes(h.textContent.trim())) sec.style.display = 'none'; }
  const st = document.createElement('style');
  st.textContent = '#job,#rallystart,#qbWeather{display:none!important}'
    + '#racemenu{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:7px;padding:10px 16px;box-sizing:border-box;background:linear-gradient(rgba(8,10,14,.82),rgba(8,10,14,.55));color:#f2ead8;font:15px ui-monospace,Menlo,Consolas,monospace;text-align:center;overflow:auto}'
    + '#racemenu::before,#racemenu::after{content:"";flex:1 0 0}'
    + '#racemenu h1{margin:0;font-size:clamp(24px,5vw,44px);letter-spacing:.04em;color:#ffe24a}'
    + '#racemenu .courses{display:flex;flex-direction:column;gap:6px;width:min(440px,100%)}'
    + '#racemenu button{font:inherit;color:inherit;background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.25);border-radius:10px;padding:8px 12px;min-height:40px;cursor:pointer}'
    + '#racemenu button.on{border-color:#ffe24a;background:rgba(255,226,74,.16)}'
    + '#racemenu .courses button{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:18px;text-align:left}'
    + '#racemenu .courses small{opacity:.7;font-size:13px;text-align:right}'
    + '#racemenu .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}'
    + '#racemenu .row button{padding:6px 10px;min-width:42px}'
    + '#racemenu .go{font-size:20px;background:#ffe24a;color:#16130a;border-color:#ffe24a;width:min(440px,100%);font-weight:700}'
    + '#racemenu .hint{opacity:.65;font-size:12px;max-width:520px;line-height:1.5}'
    + '#racemenuback{position:fixed;right:10px;top:46px;z-index:7;font:13px ui-monospace,Menlo,Consolas,monospace;color:#f2ead8;background:rgba(10,12,16,.7);border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:8px 12px;min-height:40px;cursor:pointer}';
  document.head.append(st);
  JOB.cur = null; newJob = function () {};                       /* no delivery jobs here */
  TRAILER.body = null; TRAILER.hitched = false; MESH.trailer = null; CARGO.length = 0;   /* no trailer and no cargo: nothing to simulate or draw */
  try { if (UI.help) UI.help.style.display = 'none'; if (UI.dev) UI.dev.style.display = 'none'; } catch (e) {}
  MENU.skin = String(clamp(Math.round(+(S.raceSkin ?? 0)), 0, 7) + 1); MENU.map = String(clamp(Math.round(+(S.raceMap ?? 0)), 0, RT_MAPS.length - 1) + 1); MENU.laps = String(S.rallyLaps || '3'); MENU.ai = S.aiOn === false ? '0' : String(S.aiCount || '3'); MENU.i = Math.max(0, COURSES.findIndex(c => c.name === (S.rallyCourse || 'Figure eight')));
  { const sr = stopRallyRace; stopRallyRace = function () { sr(); if (!MENU.busy) raceMenuShow(); }; }
  const m = document.createElement('div'); m.id = 'racemenu'; MENU.el = m; document.body.append(m);
  const back = document.createElement('button'); back.id = 'racemenuback'; back.textContent = '☰ Courses'; back.onclick = () => stopRallyRace(); document.body.append(back); MENU.back = back;
  addEventListener('keydown', e => { if (!MENU.open) return; const n = COURSES.length;
    if (e.code === 'ArrowDown') { raceMenuPick((MENU.i + 1) % n); e.preventDefault(); } else if (e.code === 'ArrowUp') { raceMenuPick((MENU.i + n - 1) % n); e.preventDefault(); }
    else if (e.code === 'Enter') { raceMenuGo(); e.preventDefault(); } e.stopPropagation(); }, true);
  raceMenuShow(); }
function raceMenuDraw() { const m = MENU.el; m.textContent = '';
  const add = (p, tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; p.append(e); return e; };
  add(m, 'h1', 'Apple Orchard Grand Prix');
  const cs = add(m, 'div', '', 'courses');
  COURSES.forEach((C, i) => { const b = add(cs, 'button', '', i === MENU.i ? 'on' : ''); add(b, 'span', C.name); add(b, 'small', MENU_NOTES[C.name] || ''); b.onclick = () => raceMenuPick(i); });
  const row = (label, opts, key) => { const r = add(m, 'div', '', 'row'); add(r, 'span', label); for (const o of opts) { const b = add(r, 'button', o, MENU[key] === o ? 'on' : ''); b.onclick = () => { MENU[key] = o; if (key === 'skin') setS('raceSkin', +o - 1); if (key === 'map') setS('raceMap', +o - 1); raceMenuDraw(); }; } };
  row('Laps', ['1', '3', '5'], 'laps'); row('AI trucks', ['0', '1', '3', '5', '7'], 'ai'); row('Paint', ['1', '2', '3', '4', '5', '6', '7', '8'], 'skin'); add(m, 'div', RT_SKINS[+MENU.skin - 1].name + ' - driver: ' + RT_SKINS[+MENU.skin - 1].who, 'hint').style.opacity = '1';
  row('Map look', RT_MAPS.map((_, i) => String(i + 1)), 'map'); add(m, 'div', RT_MAPS[+MENU.map - 1].name, 'hint').style.opacity = '1';
  add(m, 'button', 'Race', 'go').onclick = () => raceMenuGo();
  { const sb = add(m, 'button', 'Speed test (15 seconds)'); sb.onclick = () => { sb.textContent = 'Testing… hold on'; setTimeout(() => { try { raceBench(); } catch (e) { MENU.bench = 'The speed test could not run: ' + (e && e.message || e); raceMenuDraw(); } }, 60); }; }
  if (MENU.bench) { const t = add(m, 'div', '', 'hint'); t.style.cssText = 'opacity:1;font-size:13px;text-align:left;white-space:pre-wrap;background:rgba(0,0,0,.5);padding:10px 14px;border-radius:8px;width:min(440px,100%);box-sizing:border-box'; t.textContent = MENU.bench; }
  add(m, 'div', 'W / S or the triggers: throttle and brake · A / D or the stick: steer · Space: handbrake · R or the touchpad button: back on the track · C: camera', 'hint'); }
/* choosing a course puts the truck on its start line, so you see the course behind the menu */
function raceMenuPick(i) { MENU.i = i; const C = COURSES[i]; setS('rallyCourse', C.name); if (MESH.rallyBy) MESH.rally = MESH.rallyBy[C.name]; try { rallyGoto(); TRUCK.park = true; const m = document.getElementById('msg'); if (m) m.style.display = 'none'; } catch (e) { console.warn('menu course', e); } raceMenuDraw(); }
function raceMenuShow() { MENU.open = true; MENU.el.style.display = 'flex'; MENU.back.style.display = 'none'; raceMenuPick(MENU.i);
  clearInterval(MENU.timer); MENU.timer = setInterval(raceMenuPad, 100); }
function raceMenuGo() { if (!MENU.open) return; MENU.open = false; MENU.busy = true; clearInterval(MENU.timer); MENU.el.style.display = 'none'; MENU.back.style.display = '';
  try { audioStart(); } catch (e) {}
  setS('rallyLaps', MENU.laps); setS('aiOn', MENU.ai !== '0'); if (MENU.ai !== '0') setS('aiCount', MENU.ai);
  try { startRallyRace(); } finally { MENU.busy = false; } }
/* a controller works the menu: up and down choose, the bottom face button (Cross) starts. Only polled while the menu is open */
function raceMenuPad() { if (!MENU.open) return; const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p); if (!gp) return;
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
{ const u = updateSky; updateSky = function () { u(); const K = rtMap(); sceneryCheck(); waterCheck(); try { if (SCEN.wat && TRUCK.body && TRUCK.body.x[1] < SCEN.wat[0] - 2.4 && RALLY.race && RALLY.race.st === 'run') resetTruck(); } catch (e) { } RACE.cel = K.mode > 0; RACE.outlineK = K.mode > 0 ? 1.5 : 1; RACE.skyNight = !!K.night; if (K.mode > 0) { SKY.zen = K.zen; SKY.hor = K.hor; SKY.fogC = K.fog; SKY.glow = K.night ? [0, 0, 0] : SKY.glow; } }; }
