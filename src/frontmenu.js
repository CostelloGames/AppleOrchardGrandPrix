/* ===== the front menu: everything on the first page =====
   START RACE, then every choice on its own line with ◀ ▶: world, course, look, truck or motorcycle, laps, opponents, AI skill, weather,
   time of day, graphics, the Devil and the Reaper, the imps. Left/right arrows (or the d-pad, or clicking the ◀ / ▶ ends of a line)
   step either way; clicking the middle of a line steps forward. Below them: Grand Prix, garage, service bay, my driver, more options, dev.
   Switch: Settings > "Everything on the front menu" (frontMenu, on). */
const FM_WORLDS = ['farm', 'island', 'moon', 'baja', 'hell'], FM_WNAME = { farm: 'THE FARM', island: 'THE ISLAND', moon: 'THE MOON', baja: 'THE BAJA', hell: 'HELL' }, FM_WLOOK = { island: 'Paradise island', moon: 'The Moon', baja: 'Desert', farm: 'Beach', hell: 'Hell' };
function fmWorld(d) { const i = FM_WORLDS.indexOf(worldNow()), nx = FM_WORLDS[(i + d + FM_WORLDS.length) % FM_WORLDS.length]; try { localStorage.setItem('aogpWorld', nx); } catch (e) { } const k = RT_MAPS.findIndex(K => K.name === FM_WLOOK[nx]); if (k >= 0) setS('raceMap', k); location.reload(); }
function fmCourse(d) { const n = COURSES.length; raceMenuPick(((MENU.i + d) % n + n) % n); gmDraw(); }
function fmCycle(list, cur, d) { const i = Math.max(0, list.findIndex(v => String(v) === String(cur))); return list[(i + d + list.length) % list.length]; }
function fmItems() { const C = typeof careerOn === 'function' && careerOn(), up = s => String(s).toUpperCase();
  const st = (label, val, step) => ({ t: label + ': ' + val, sm: 1, step, f: () => step(1) });
  return [
    { t: '▶ START RACE', f: () => { raceMenuGo(); } },
    st('WORLD', FM_WNAME[worldNow()], fmWorld),
    st('COURSE', up((COURSES[MENU.i] || {}).name || ''), fmCourse),
    st('LOOK', up((rtMap() || {}).name || ''), d => gmLook(d)),
    st('RIDE', fmRideNow() === 'bike' ? 'MOTORCYCLE' : fmRideNow() === 'hatch' ? 'RALLY CAR' : 'TRUCK', fmRide),
    ...((S.raceBike === true || (typeof rideIsBike === 'function' && rideIsBike())) ? [{ t: '🏍 BIKE SETUP ▶', sm: 1, f: () => gmPage('bike') }] : []),
    st('LAPS', MENU.laps, d => { MENU.laps = String(fmCycle([1, 2, 3, 5, 10], MENU.laps, d)); gmDraw(); }),
    st('OPPONENTS', MENU.ai, d => { MENU.ai = String(fmCycle([0, 1, 2, 3, 4, 5, 6, 7], MENU.ai, d)); setS('aiCount', +MENU.ai); gmDraw(); }),
    st('AI SKILL', Math.round(+(S.aiSkill ?? 550)), d => { const v = [250, 400, 550, 700, 850, 1000], c = +(S.aiSkill ?? 550), i = Math.max(0, v.findIndex(x => x >= c)); setS('aiSkill', v[(i + d + v.length) % v.length]); gmDraw(); }),
    st('WEATHER', gmWxName(), d => gmWx(d)),
    st('TIME OF DAY', gmSunName(), d => gmSun(d)),
    st('GRAPHICS', (GFX_NAMES[S.gfxPreset] || 'CUSTOM') + ' ' + S.pixH + 'p', d => gmGfx(d)),
    st('DEVIL & REAPER', up(S.raceSpecials || 'spooky looks'), d => { setS('raceSpecials', fmCycle(['off', 'spooky looks', 'every race'], S.raceSpecials || 'spooky looks', d)); gmDraw(); }),
    st('IMPS', up(S.raceImps || 'spooky looks'), d => { setS('raceImps', fmCycle(['off', 'spooky looks', 'every race'], S.raceImps || 'spooky looks', d)); gmDraw(); }),
    ...(C ? [{ t: 'GARAGE', sm: 1, f: () => { if (typeof garageOpen === 'function') garageOpen(); } }] : []),
    { t: 'MY DRIVER', sm: 1, f: () => { if (typeof creatorOpen === 'function') creatorOpen(() => { }); } },
    { t: 'MORE OPTIONS', sm: 1, f: () => gmPage('options') }, { t: 'DEV', sm: 1, f: () => { GM.dev = true; gmSync(); } }]; }
/* the main page becomes the front menu (the Grand Prix and Service Bay entries are still added by their own code) */
{ const o = gmItems; gmItems = function () { if (GM.page !== 'main' || S.frontMenu === false) return o(); const save = GM.page; return fmItems(); }; }
/* re-wrap so the Grand Prix / Service Bay additions land on the new main page: they were wrapped round the old gmItems, so apply them again on top */
{ const base = gmItems; gmItems = function () { const it = base(); if (GM.page === 'main' && S.frontMenu !== false) {
    if (typeof gpOn === 'function' && gpOn() && !it.some(x => x.t === 'GRAND PRIX')) it.splice(1, 0, { t: 'GRAND PRIX', f: () => { GP.msg = ''; gmPage('gp'); } });
    if (typeof careerOn === 'function' && careerOn() && typeof svcParts === 'function' && !it.some(x => /SERVICE BAY/.test(x.t))) { const k = it.findIndex(x => x.t === 'GARAGE'); const bad = svcParts().length; it.splice(k >= 0 ? k + 1 : it.length, 0, { t: '🔧 SERVICE BAY' + (bad ? ' (' + bad + ')' : ''), sm: 1, f: () => svcOpen('menu') }); } }
  return it; }; }
/* drawing: a stepper line shows ◀ VALUE ▶, and clicking either end steps that way */
{ const o = gmDraw; gmDraw = function () {
    const oldPanel = GM.el?.querySelector('.gp');
    const scroll = oldPanel?.dataset.page === GM.page ? oldPanel.scrollTop : 0;
    o.apply(this, arguments); if (!GM.el || (GM.page !== 'main' && GM.page !== 'bike' && GM.page !== 'arcade') || S.frontMenu === false) return; const it = gmItems(), btns = [...GM.el.querySelectorAll('.gp button')];
    const im = GM.el.querySelector('img.ti'); if (im) { im.style.maxHeight = '13vh'; im.width = 1672; im.height = 941; im.style.height = 'auto'; } const pn = GM.el.querySelector('.gp'); if (pn) { pn.style.overflowY = 'auto'; pn.style.pointerEvents = 'auto'; }
    btns.forEach((b, i) => { const x = it[i]; if (!x || !x.step) return; const [lab, ...rest] = x.t.split(': '); b.innerHTML = `<span style="opacity:.7">${lab}</span> <span class="fa" style="padding:0 6px">◀</span><b>${rest.join(': ')}</b><span class="fa" style="padding:0 6px">▶</span>`;
      b.style.display = 'flex'; b.style.alignItems = 'center'; b.style.gap = '2px'; b.style.padding = 'clamp(3px,.8vh,7px) 12px'; b.style.fontSize = 'clamp(11px,1.9vh,15px)';
      b.onclick = e => { GM.sel = i; const r = b.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width; const arr = e.target.closest && e.target.closest('.fa'); const left = arr ? arr.textContent === '◀' : fx < .4 && fx > .0 && false; x.step(arr ? (left ? -1 : 1) : 1); }; });
    if (GM.page==='bike') {
      const idx=it.findIndex(x=>x.counter);
      if(idx>=0) btns[idx].after(counterSlider(btns[idx].querySelector('b')));
    }
    // Restore after the stepper rows have their final heights.
    if (pn) { pn.dataset.page = GM.page; pn.scrollTop = scroll; }
  } }
/* left / right on a stepper line, from the keyboard or the d-pad */
addEventListener('keydown', e => { if ((typeof LU !== 'undefined' && LU.on) || (typeof SCENE !== 'undefined' && SCENE.on) || !GM.show || (GM.page !== 'main' && GM.page !== 'bike' && GM.page !== 'arcade') || S.frontMenu === false) return; const x = gmItems()[GM.sel]; if (!x || !x.step) return; if (e.code === 'ArrowLeft') { x.step(-1); e.stopImmediatePropagation(); } else if (e.code === 'ArrowRight') { x.step(1); e.stopImmediatePropagation(); } }, true);
{ let was = {}; setInterval(() => { if ((typeof LU !== 'undefined' && LU.on) || (typeof SCENE !== 'undefined' && SCENE.on) || !GM.show || (GM.page !== 'main' && GM.page !== 'bike' && GM.page !== 'arcade') || S.frontMenu === false) return; const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p); if (!gp) return; const ax = gp.axes[0] || 0, now = { l: !!(gp.buttons[14] && gp.buttons[14].pressed) || ax < -.6, r: !!(gp.buttons[15] && gp.buttons[15].pressed) || ax > .6 };
    const x = gmItems()[GM.sel]; if (x && x.step) { if (now.l && !was.l) x.step(-1); if (now.r && !was.r) x.step(1); } was = now; }, 60); }

/* ---- BIKE SETUP: the motorcycle's own page (shape and tuning); every line ◀ ▶ ---- */
const BK_STEPS = [['WHEEL SIZE', 'bikeWheel', 100, 30, 300, 10, ''], ['TYRE WIDTH', 'bikeTyreW', 100, 20, 600, 20, ''], ['FORK LENGTH', 'bikeFork', 100, 30, 400, 10, ''], ['FORK RAKE', 'bikeRake', 25, 0, 70, 5, '°'], ['SWINGARM (REAR LENGTH)', 'bikeArm', 100, 30, 400, 10, ''],
  ['RIDE HEIGHT', 'bikeRide', 0, -20, 100, 5, ' CM'], ['BAR REACH (− FORWARD, + BACK)', 'bikeReach', 0, -80, 80, 5, ' CM'], ['BAR WIDTH', 'bikeBarW', 100, 30, 300, 10, ''],
  ['POWER', 'bikePower', 100, 5, 10000, 'x', ''], ['TOP SPEED (GEARING)', 'bikeTop', 100, 20, 2000, 'x', ''], ['DRIVE GRIP (ACCELERATING)', 'bikeDriveGrip', 250, 10, 5000, 'x', ''], ['GRIP (CORNERING)', 'bikeGrip', 100, 10, 2000, 'x', ''],
  ['SLIDE GRIP (ONCE IT SLIDES)', 'bikeSlide', 100, 10, 500, 'x', ''], ['STABILITY (TURNS ONLY AS YOU STEER)', 'bikeStab', 100, 0, 1000, 25, ''], ['SUSPENSION (STIFFNESS)', 'bikeSusp', 100, 1, 1000, 'x', ''], ['WEIGHT', 'bikeWeight', 100, 20, 1000, 'x', ''], ['CRASH SENSITIVITY (THROWN OFF EASILY)', 'bikeCrashSens', 100, 10, 300, 10, ''], ['ANTI-WHEELIE (SWINGARM ANTI-SQUAT)', 'bikeWheelieK', 100, 0, 150, 10, ''], ['SUSPENSION DAMPING', 'bikeDamp', 100, 10, 1000, 'x', ''], ['TURN AT FULL LEAN (ARCADE)', 'bikeTurn', 100, 20, 400, 10, ''], ['REAR SLIDE (HANDBRAKE TAP, ARCADE)', 'bikeWhip', 100, 0, 500, 25, ''], ['HANDLEBAR TURN LOOK (DRAWN ONLY)', 'bikeBarAnim', 250, 0, 1000, 25, '']];
function counterSlider(value) {
  const range=document.createElement('input');
  range.type='range'; range.min=0; range.max=200; range.step=5;
  range.value=Math.round(counterGain()*100);
  range.setAttribute('aria-label','Flat Track countersteer intensity');
  range.style.cssText='display:block;flex:none;width:95%;height:24px;accent-color:#ffd23a;cursor:pointer;align-self:center';
  range.oninput=()=>{setS('bikeCounter',+range.value);value.textContent=range.value+'%';};
  range.onkeydown=e=>e.stopPropagation();
  return range;
}
function bikeItems() { const st = (label, val, step) => ({ t: label + ': ' + val, sm: 1, step, f: () => step(1) });
  const out = BK_STEPS.map(([lab, k, def, lo, hi, inc, u]) => { const v = Number.isFinite(+S[k]) && S[k] !== undefined && S[k] !== '' ? +S[k] : def; return st(lab, v + u, d => { const nv = inc === 'x' ? Math.round(d > 0 ? Math.max(v + 5, v * 1.25) : Math.min(v - 5, v / 1.25)) : v + d * inc; setS(k, clamp(nv, lo, hi)); gmDraw(); }); });
  out.push(st('TRACTION CONTROL', String(S.bikeTC || 'medium').toUpperCase(), d => { setS('bikeTC', fmCycle(['off', 'low', 'medium', 'high'], S.bikeTC || 'medium', d)); gmDraw(); }));
  out.push(st('TYRES', String(S.bikeTyre || 'knobby').toUpperCase(), d => { setS('bikeTyre', fmCycle(['knobby', 'road', 'slick'], S.bikeTyre || 'knobby', d)); gmDraw(); }));
  out.push(st('RIDER', S.bikeRiderLook === 'sprite' ? 'MY DRIVER (FACE)' : 'HELMET', d => { setS('bikeRiderLook', S.bikeRiderLook === 'sprite' ? 'helmet' : 'sprite'); gmDraw(); }));
  const physics=S.bikeArcade===false ? 'TYRE SIM' : S.bikeFlat ? 'FLAT TRACK' : 'ARCADE (MX STYLE)';
  const modes=['FLAT TRACK','ARCADE (MX STYLE)','TYRE SIM'];
  const selectMode=mode=>{
    TRUCK.flatBars=undefined; TRUCK.flatTurn=TRUCK.flatSlip=0;
    setS('bikeFlat',mode==='FLAT TRACK'); setS('bikeArcade',mode!=='TYRE SIM'); gmDraw();
  };
  const handling=modes.map(mode=>({t:(physics===mode?'✓ ':'')+mode,sm:1,f:()=>selectMode(mode)}));
  if(physics==='FLAT TRACK') handling.splice(1,0,{...st('COUNTERSTEER',Math.round(counterGain()*100)+'%',d=>{
    setS('bikeCounter',clamp(Math.round(counterGain()*100)+5*d,0,200)); gmDraw();
  }),counter:true});
  out.unshift(...handling);
  out.push(st('CAN FALL OFF THE BIKE', S.bikeFalls === true ? 'YES' : 'NO', d => { setS('bikeFalls', S.bikeFalls !== true); gmDraw(); }));
  out.push(st('FLIES THROUGH THE AIR WHEN HE FALLS', S.bikeEject === false ? 'NO' : 'YES', d => { setS('bikeEject', S.bikeEject === false); gmDraw(); }));
  out.push(st('CAPE', String(S.bikeCape || 'none').toUpperCase(), d => { setS('bikeCape', fmCycle(['none', 'red', 'black', 'purple', 'gold'], S.bikeCape || 'none', d)); gmDraw(); }));
  out.push(st('HELMET', String(S.bikeHelmet || 'none').toUpperCase(), d => { setS('bikeHelmet', fmCycle(['none', 'mx', 'visor', 'devil', 'skull', 'crown'], S.bikeHelmet || 'none', d)); gmDraw(); }));
  out.push({ t: '★ LOAD RACE-TESTED SETUP', sm: 1, f: () => { for (const [, k, def] of BK_STEPS) setS(k, def); for (const [k, v] of Object.entries(BIKE_TESTED)) setS(k, v); gmDraw(); if (typeof say === 'function') say('Race-tested setup loaded', 1.5); } });
  out.push({ t: 'BACK TO STOCK', sm: 1, f: () => { for (const [, k, def] of BK_STEPS) setS(k, def); setS('bikeTyre', 'knobby'); setS('bikeTC', 'medium'); gmDraw(); } });
  out.unshift({ t: '▶ START RACE', f: () => { raceMenuGo(); } }); out.push({ t: '◀ BACK', sm: 1, f: () => gmPage('main') }); return out; }
{ const o = gmItems; gmItems = function () { if (GM.page === 'bike') return bikeItems(); return o(); }; }
/* ---- tune the bike while you ride: the 🏍 TUNE button (top right, on the bike) or the U key opens BIKE SETUP over the race; it keeps running ---- */
const BT = { on: false, el: null, btn: null };
function bikeTuneDraw() { let el = BT.el; if (!el) { el = BT.el = document.createElement('div'); el.id = 'biketune'; el.style.cssText = 'position:fixed;left:10px;top:60px;z-index:40;max-height:80vh;overflow-y:auto;background:rgba(8,10,24,.88);border:2px solid rgba(255,210,58,.5);border-radius:12px;padding:10px 12px;font:bold 13px ui-monospace,monospace;color:#fff;min-width:300px'; document.body.append(el); }
  el.style.display = BT.on ? 'block' : 'none'; if (!BT.on) return; el.innerHTML = '<div style="color:#ffd23a;letter-spacing:.15em;margin-bottom:6px">🏍 BIKE SETUP · LIVE</div>';
  for (const x of bikeItems()) { if (/START RACE|◀ BACK/.test(x.t)) continue; const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:6px;margin:3px 0';
    const [lab, ...rest] = x.t.split(': '), mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:bold 13px ui-monospace,monospace;background:#26283c;color:#ffd23a;border:1px solid #555;border-radius:6px;padding:3px 9px;cursor:pointer'; b.onclick = e => { e.stopPropagation(); f(); bikeTuneDraw(); }; return b; };
    const l = document.createElement('span'); l.textContent = lab; l.style.cssText = 'flex:1;opacity:.8'; r.append(l);
    if (x.step) { r.append(mk('◀', () => x.step(-1))); const v = document.createElement('span'); v.textContent = rest.join(': '); v.style.cssText = 'min-width:90px;text-align:center'; r.append(v); r.append(mk('▶', () => x.step(1))); } else r.append(mk(x.t.startsWith('✓') ? 'ACTIVE' : 'SELECT', () => x.f()));
    el.append(r); if(x.counter) el.append(counterSlider(r.querySelectorAll("span")[1])); }
  const c = document.createElement('div'); c.style.cssText = 'opacity:.5;font-size:11px;margin-top:6px'; c.textContent = 'U or 🏍 TUNE to close'; el.append(c); }
function bikeTuneToggle(v) { BT.on = v === undefined ? !BT.on : v; bikeTuneDraw(); }
addEventListener('keydown', e => { if (e.code === 'KeyU' && TRUCK.bike && !(typeof GM !== 'undefined' && GM.show)) bikeTuneToggle(); });
setInterval(() => { const qb = document.getElementById('quickbtns'), show = !!TRUCK.bike && !(typeof MENU !== 'undefined' && MENU.open); if (qb && !BT.btn) { const b = BT.btn = document.createElement('button'); b.textContent = '🏍 Tune'; b.onclick = () => bikeTuneToggle(); b.className = qb.firstChild ? qb.firstChild.className : ''; b.style.cssText = (qb.firstChild && qb.firstChild.style.cssText) || ''; qb.prepend(b); }
  if (BT.btn) BT.btn.style.display = show ? '' : 'none'; if (!show && BT.on) bikeTuneToggle(false); }, 400);
/* the gm stepper handler only knows the menu; the live panel's own buttons redraw it after each step (bikeItems' steps call gmDraw, harmless here) */

/* one time: the bike setup back to the tested stock settings (owner's request), and the bike on its own settings */
try { if (!store.get('bikeStockV2', 0)) { store.set('bikeStockV2', 1); if (typeof BK_STEPS !== 'undefined') for (const k of BK_STEPS) setS(k[1], k[2]); setS('bikeTyre', 'knobby'); setS('bikeOwnSetup', true); setS('throttleLimit', 100); } } catch (e) { }

/* the race-tested bike setup: raced against four computer trucks on the Figure eight (1 lap) until the bike wins about half the time
   (power 400 / top 190 won 2 of 3; this is a notch below). Kept separate from stock so it can be compared and picked apart. */
const BIKE_TESTED = { bikePower: 350, bikeTop: 185, bikeGrip: 300, bikeDriveGrip: 400, bikeStab: 200, bikeTC: 'medium', bikeTyre: 'knobby' };

/* what you drive: the truck, the wedge hatchback rally car, or the motorcycle (the car is only a body: same wheels, same handling) */
function fmRideNow() { return (S.raceBike === true || (typeof rideIsBike === 'function' && rideIsBike())) ? 'bike' : S.raceBody === 'hatch' ? 'hatch' : 'truck'; }
function chooseRaceRide(nx) {
  if (S.raceBody !== 'hatch') store.set('truckBody', S.raceBody || 'block');
  setS('raceBike', nx === 'bike');
  if (nx !== 'bike') {
    if (rideIsBike()) { car().truck.ride = 'truck'; carSave(); }
    const previous = store.get('truckBody','block');
    setS('raceBody', nx === 'hatch' ? 'hatch' : previous === 'rally' ? 'rally' : 'block');
  }
  if (MESH.truck) raceQuality();
}
function fmRide(d) {
  const L = ['truck', 'hatch', 'bike'];
  chooseRaceRide(L[(L.indexOf(fmRideNow()) + (d < 0 ? 2 : 1)) % L.length]);
  gmDraw();
}

// Frame the actual motorcycle in the uncovered part of the setup screen.
function bikeSetupCamera(B) {
  if (!GM.show || GM.page !== 'bike' || !TRUCK.bike) return false;
  if (MENU.map2) MENU.map2.style.display = 'none';
  const g = bikeGeo(), narrow = innerWidth < 760;
  const width = innerWidth - (narrow ? 0 : 420), height = innerHeight * (narrow ? .43 : 1);
  const extent = Math.max(2.4, g.fa[0]-g.rx+2*g.R);
  const fit = Math.max(2.35, g.H[1]+.9, extent*height/width*1.25);
  const d = fit*innerHeight/height / (2*Math.tan(Math.PI/9)) + .45;
  const angle = .32 + .58*Math.sin(performance.now()*.00044);
  const center = V.add(truckModelPos(),B.dirW([(g.fa[0]+g.rx)/2, .94, 0]));
  const pos = V.add(center,B.dirW([Math.sin(angle)*d,.19*d,Math.cos(angle)*d]));
  CAM.force = {menu:true,pos,at:center,fov:40,bikeSetup:true};
  return true;
}
