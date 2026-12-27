/* ===== GRAND PRIX mode (switch grandPrix, on): four cups, twelve races. Before every race there is a time trial on that track: beat the target time to be let into the race.
   Score enough points over a cup's three races to unlock the next cup. Opponents drop out as a cup goes on (the last-placed truck goes home after each race),
   but the ones left get faster. Each cup has its own twist. Nothing here changes your own settings: everything a cup sets is put back after each event. ===== */
const GP_POINTS = [0, 10, 8, 6, 5, 4, 3, 2, 1];
const GP_CUPS = [
  { id: 'gp1', name: 'THE FIRST GRAND PRIX', world: 'farm', twist: 'Rookie cup. Two laps a race, and the last-placed truck goes home after every race.',
    races: [['Speedway', 'Beach', 13], ['Figure eight', 'Autumn', 15.5], ['Ridge sprint', 'Desert', 17.4]], ai: 5, skill: [300, 380, 460], laps: 2, need: 18, speed: 16, wx: ['dry', 'dry', 'dry'] },
  { id: 'gp2', name: 'THE SECOND GRAND PRIX', world: 'farm', twist: 'Storm cup. The rain gets heavier every race, and the final runs at sundown.',
    races: [['Big oval', 'Snow', 12.5], ['Whoopsie Daisy', 'Arizona', 15.5], ['Big Air', 'Candy land', 17.8]], ai: 6, skill: [500, 580, 660], laps: 3, need: 20, speed: 17.5, wx: ['light', 'rain', 'downpour'] },
  { id: 'gp3', name: 'THE APPLE ORCHARD GRAND PRIX', world: 'island', twist: 'Island hopping. A new island every race, ending with the Grand tour: one huge lap of the whole island.',
    races: [['Lagoon sprint', 'Paradise island', 11], ['Jungle twist', 'Jamaica', 15], ['Coast road', 'Lava island', 17.4, 2], ['Grand tour', 'Paradise island', 17, 1]], ai: 6, skill: [700, 780, 860, 940], laps: 3, need: 30, speed: 19, wx: ['dry', 'dry', 'dry', 'dry'] },
  { id: 'gp4', name: 'THE HELL GRAND PRIX', world: 'farm', twist: 'Sudden death. Finish in the top three in every race, or you are out of the cup.',
    races: [['Super 7', 'Hell', 16], ['Big Air', 'Nightmare', 17.6], ['Figure eight', 'Hell', 17.8]], ai: 7, skill: [900, 950, 1000], laps: 3, need: 24, speed: 20.5, wx: ['dry', 'dry', 'dry'], sudden: 3 }];
const GP_WX = { dry: { weatherAuto: false, rainOn: false }, light: { weatherAuto: false, rainOn: true, rain: 35 }, rain: { weatherAuto: false, rainOn: true, rain: 70 }, downpour: { weatherAuto: false, rainOn: true, rain: 100 } };
const GP_KEEP = ['raceMap', 'rallyLaps', 'aiOn', 'aiCount', 'aiSkill', 'raceTime', 'weatherAuto', 'rainOn', 'rain', 'rallyCourse'];
const GP = { ev: null, cup: 0, msg: '', res: null };
const gpOn = () => S.grandPrix !== false;
function gpState() { const s = store.get('gpState', null) || { open: 1, cups: {} }; for (const C of GP_CUPS) if (!s.cups[C.id]) s.cups[C.id] = { step: 0, pts: [], tt: {}, won: false, tries: 1 }; return s; }
function gpSave(s) { store.set('gpState', s); }
/* an event: step 0..5 = time trial 1, race 1, time trial 2, race 2, time trial 3, race 3 */
function gpEvent(ci, step) { const C = GP_CUPS[ci], k = step >> 1, R = C.races[k], race = step % 2 === 1, laps = race ? (R[3] || C.laps) : 1;
  return { ci, step, k, race, course: R[0], look: R[1], time: R[2], laps, ai: race ? Math.max(1, C.ai - k) : 0, skill: C.skill[k], wx: C.wx[k] }; }
function gpCourseLen(name) { if (typeof finSwitch === 'function') finSwitch.quiet = true; try { return gpCourseLen0(name); } finally { if (typeof finSwitch === 'function') finSwitch.quiet = false; } }
function gpCourseLen0(name) { const i = COURSES.findIndex(c => c.name === name); if (i < 0) return 0; const keep = MENU.i; raceMenuPick(i); const P = RALLY.path; let L = 0;
  for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; L += Math.hypot(b.x - a.x, b.z - a.z); } if (keep !== i) raceMenuPick(keep); return L; }
/* the time to beat: the lap at the cup's target average speed, plus a little for the standing start */
function gpTarget(ci, k) { const s = gpState(), key = GP_CUPS[ci].id + '_' + k; if (s.cups[GP_CUPS[ci].id].tt['t' + k]) return s.cups[GP_CUPS[ci].id].tt['t' + k];
  const L = gpCourseLen(GP_CUPS[ci].races[k][0]); if (!L) return 0; const t = Math.round((L / GP_CUPS[ci].speed + 4) * 10) / 10; s.cups[GP_CUPS[ci].id].tt['t' + k] = t; gpSave(s); return t; }
function gpWorldOK(C) { return (C.world || 'farm') === worldNow(); }
function gpGo() { const s = gpState(), C = GP_CUPS[GP.cup], c = s.cups[C.id]; if (c.step >= C.races.length * 2) return; gpStart(GP.cup, c.step); }
function gpStart(ci, step) { const C = GP_CUPS[ci];
  if (!gpWorldOK(C)) { store.set('gpResume', { ci }); try { localStorage.setItem('aogpWorld', C.world); } catch (e) { } location.reload(); return; }
  const E0 = gpEvent(ci, step); if (typeof FIN !== 'undefined' && C.world === 'island' && FIN.on !== (E0.course === 'Grand tour')) { store.set('gpResume', { ci }); try { localStorage.setItem('aogpFinale', FIN.on ? '0' : '1'); } catch (e) { } location.reload(); return; }
  const E = gpEvent(ci, step), i = COURSES.findIndex(c => c.name === E.course); if (i < 0) { GP.msg = 'That track is missing in this world.'; gmDraw(); return; }
  if (!store.get('gpKeep', null)) { const K = {}; for (const k of GP_KEEP) K[k] = S[k]; K._menuLaps = MENU.laps; K._menuAi = MENU.ai; K._menuI = MENU.i; store.set('gpKeep', K); }
  const look = RT_MAPS.findIndex(m => m.name === E.look); if (look >= 0) setS('raceMap', look);
  setS('aiSkill', E.skill); setS('raceTime', E.time); const W = GP_WX[E.wx] || GP_WX.dry; for (const k in W) setS(k, W[k]); if (E.ai) setS('aiCount', E.ai);
  E.target = E.race ? 0 : gpTarget(ci, E.k); GP.ev = E; GP.msg = ''; raceMenuPick(i); MENU.laps = E.laps; MENU.ai = String(E.ai); if (!MENU.open) raceMenuShow(); raceMenuGo(); }
/* the finish, seen as it happens */
frameStep('post', 'grand prix', () => { const R = RALLY.race, E = GP.ev; if (!E || !R || R.st !== 'done' || R.gpSeen || R.spectate) return; R.gpSeen = true;
  if (!E.race) { const t = R.laps_t.reduce((a, b) => a + b, 0); GP.res = { tt: true, t, pass: t <= E.target }; }
  else { const st = rallyStandings(R), place = st.findIndex(e => e.me) + 1, last = st[st.length - 1]; GP.res = { tt: false, place, n: st.length, out: last && !last.me && last.A ? last.A.name : '' }; } });
/* after the race (and its replay and podium): score it, put your settings back, show the cup */
function gpAfter() { const E = GP.ev; if (!E) return; GP.ev = null; const res = GP.res; GP.res = null;
  const K = store.get('gpKeep', null); if (K) { for (const k of GP_KEEP) if (K[k] !== undefined) setS(k, K[k]); MENU.laps = K._menuLaps ?? MENU.laps; MENU.ai = K._menuAi ?? MENU.ai; store.set('gpKeep', null); }
  const s = gpState(), C = GP_CUPS[E.ci], c = s.cups[C.id];
  if (!res) GP.msg = 'Not finished. Try it again.';
  else if (res.tt) { if (res.pass) { c.step = E.step + 1; GP.msg = `TIME TRIAL PASSED · ${fmtT(res.t)} (to beat: ${fmtT(E.target)}). On to the race.`; } else GP.msg = `TOO SLOW · ${fmtT(res.t)}. You need ${fmtT(E.target)}. Try again.`; }
  else { const p = GP_POINTS[res.place] || 0; c.pts[E.k] = p; let m = `${ORDS(res.place).toUpperCase()} PLACE · +${p} POINTS.`; if (res.out && E.k < C.races.length - 1) m += ` ${res.out} came last and goes home.`;
    if (C.sudden && res.place > C.sudden) { m += ` SUDDEN DEATH: you are out of the cup. Back to the start of the cup.`; c.step = 0; c.pts = []; c.tries++; }
    else if (E.k < C.races.length - 1) { c.step = E.step + 1; m += ` Next: the time trial at ${C.races[E.k + 1][0]}.`; }
    else { const tot = c.pts.reduce((a, b) => a + (b || 0), 0);
      if (tot >= C.need) { c.won = true; c.step = C.races.length * 2; s.open = Math.max(s.open, E.ci + 2); m += ` CUP WON with ${tot} points!` + (E.ci + 1 < GP_CUPS.length ? ` ${GP_CUPS[E.ci + 1].name} is open.` : ' You have won every Grand Prix!'); }
      else { m += ` ${tot} points: you needed ${C.need}. Back to the start of the cup.`; c.step = 0; c.pts = []; c.tries++; } } GP.msg = m; }
  gpSave(s); GP.cup = E.ci; GM.page = 'gpcup'; GM.sel = 0; GM.dev = false; if (GM.show) gmDraw(); if (GP.goNext) { GP.goNext = false; setTimeout(gpGo, 300); } }
{ const o = stopRallyRace; stopRallyRace = function () { const was = !!GP.ev; o.apply(this, arguments); if (was) gpAfter(); }; }
/* in a cup, "Race again" at the end of the replay means: go on to the next event (or try this one again) */
{ const o = recapEnd; recapEnd = function (how) { if (GP.ev && how === 'again') { GP.goNext = true; o('courses'); return; } return o.apply(this, arguments); }; }
/* the menu pages */
function gpItems() { const s = gpState();
  return [...GP_CUPS.map((C, i) => { const c = s.cups[C.id], lock = i + 1 > s.open; return { t: (lock ? '🔒 ' : c.won ? '🏆 ' : '') + C.name, sm: 1, f: () => { if (lock) { GP.msg = 'Win ' + GP_CUPS[i - 1].name + ' to open this cup.'; gmDraw(); return; } GP.cup = i; GP.msg = ''; gmPage('gpcup'); } }; }),
    { t: '◀ BACK', sm: 1, f: () => { GP.msg = ''; gmPage('main'); } }]; }
function gpCupItems() { const s = gpState(), C = GP_CUPS[GP.cup], c = s.cups[C.id], out = [];
  if (c.step < GP_CUPS[GP.cup].races.length * 2) { const E = gpEvent(GP.cup, c.step); out.push({ t: (E.race ? `RACE ${E.k + 1}: ` : `TIME TRIAL ${E.k + 1}: `) + E.course.toUpperCase() + ' ▶ GO', f: gpGo }); }
  else out.push({ t: 'RACE THE CUP AGAIN', f: () => { c.step = 0; c.pts = []; gpSave(s); GP.msg = ''; gmDraw(); } });
  out.push({ t: 'START THE CUP OVER', sm: 1, f: () => { c.step = 0; c.pts = []; gpSave(s); GP.msg = 'Cup restarted.'; gmDraw(); } }, { t: '◀ ALL CUPS', sm: 1, f: () => { GP.msg = ''; gmPage('gp'); } });
  return out; }
function gpInfoHtml() { const s = gpState();
  if (GM.page === 'gp') return `<div class="gpi">${GP.msg ? `<div class="gpm">${GP.msg}</div>` : ''}Four cups, three races each. Before every race: a time trial on that track, and you must beat the time to race. Score enough points to open the next cup.</div>`;
  const C = GP_CUPS[GP.cup], c = s.cups[C.id], tot = c.pts.reduce((a, b) => a + (b || 0), 0);
  const rows = C.races.map((R, k) => { const tt = c.step > k * 2 ? '✔' : c.step === k * 2 ? '▶' : '·', rc = c.pts[k] !== undefined ? `+${c.pts[k]}` : c.step === k * 2 + 1 ? '▶' : '·';
    return `<tr><td>${k + 1}</td><td>${R[0]}<span>${R[1]}</span></td><td>${tt} ${fmtT(gpTargetQuiet(GP.cup, k))}</td><td>${rc}</td></tr>`; }).join('');
  return `<div class="gpi">${GP.msg ? `<div class="gpm">${GP.msg}</div>` : ''}<b>${C.name}</b><br>${C.twist}<br>${C.world === 'island' ? 'On the island. ' : ''}Opponents: ${C.ai}, one goes home after each race · win the cup with ${C.need}+ points
    <table><tr><th></th><th>TRACK</th><th>TIME TRIAL</th><th>RACE</th></tr>${rows}</table>POINTS ${tot} / ${C.need}${c.won ? ' · 🏆 WON' : ''}</div>`; }
function gpTargetQuiet(ci, k) { const c = gpState().cups[GP_CUPS[ci].id]; return c.tt['t' + k] || 0; }
{ const st = document.createElement('style'); st.textContent = `#gamemenu .gpi{color:#e8ecff;font-size:clamp(11px,1.8vh,14px);line-height:1.45;background:rgba(0,0,0,.35);border-radius:10px;padding:10px 12px}
#gamemenu .gpi b{color:#ffd23a;letter-spacing:.06em} #gamemenu .gpm{color:#7ef07a;font-weight:bold;margin-bottom:6px}
#gamemenu .gpi table{width:100%;border-collapse:collapse;margin:8px 0;font-size:clamp(11px,1.7vh,13px)} #gamemenu .gpi td,#gamemenu .gpi th{padding:3px 4px;text-align:left;border-bottom:1px solid rgba(255,255,255,.12)}
#gamemenu .gpi th{color:#9fb0ff;font-weight:normal;font-size:11px} #gamemenu .gpi td span{display:block;opacity:.6;font-size:11px}`; document.head.append(st); }
{ const oi = gmItems; gmItems = function () { if (!gpOn()) return oi(); if (GM.page === 'gp') return gpItems(); if (GM.page === 'gpcup') return gpCupItems(); const it = oi(); if (GM.page === 'main') it.unshift({ t: 'GRAND PRIX', f: () => { GP.msg = ''; gmPage('gp'); } }); return it; }; }
{ const od = gmDraw; gmDraw = function () { od(); if (!gpOn() || (GM.page !== 'gp' && GM.page !== 'gpcup') || !GM.el) return; const p = GM.el.querySelector('.gp'); if (!p) return;
    const h = p.querySelector('.h'); if (h) h.textContent = GM.page === 'gp' ? 'GRAND PRIX' : 'GRAND PRIX · ' + (GP.cup + 1) + ' OF 4';
    if (GM.page === 'gpcup') { const C = GP_CUPS[GP.cup]; for (let k = 0; k < 3; k++) if (!gpTargetQuiet(GP.cup, k) && gpWorldOK(C)) gpTarget(GP.cup, k); }
    const d = document.createElement('div'); d.innerHTML = gpInfoHtml(); (h || p.firstChild).after(d.firstChild); }; }
/* back from a world switch (the island cup and back): open the cup page */
{ const r = store.get('gpResume', null); if (r) { store.set('gpResume', null); GP.cup = r.ci; GM.page = 'gpcup'; GP.msg = 'Ready. Press GO.'; } }

/* a cup's races always run in their own look, whatever look you've picked (and whatever restart got you there) */
{ const o = raceMenuGo; raceMenuGo = function () { if (GP.ev) { const i = RT_MAPS.findIndex(m => m.name === GP.ev.look); if (i >= 0 && +(S.raceMap ?? 0) !== i) setS('raceMap', i); } return o.apply(this, arguments); }; }
/* one time: the original Orchard look stops coming back on the farm: the Beach instead */
try { if (!store.get('looksV3', 0)) { store.set('looksV3', 1); const o = RT_MAPS.findIndex(m => m.name === 'Orchard (original)'), bch = RT_MAPS.findIndex(m => m.name === 'Beach'); if (bch >= 0 && +(S.raceMap ?? 0) === o && worldNow() === 'farm') setS('raceMap', bch); } } catch (e) { }
