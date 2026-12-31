/* ===== ARCADE: pick a racer and go =====
   Three ways to play, none of them touching the career (no money, no garage, no damage, no fuel):
     SINGLE RACE   - one race on the track you pick, then back to the menu
     QUICK CAREER  - a run of races round this world's tracks: win each one to go on; lose once and the run is over
     ELIMINATION   - eight racers, seven races: whoever comes last in each race goes home. Come last and you're out; win the final to take the cup
   The racer is one of the twenty characters, each with their own truck paint and driver (the couple, Dracula, the Mummy...).
   Your own settings are left alone: the racer, laps and opponents are only used while an arcade race runs. */
const ARC = { on: false, run: null, msg: '', res: null, keep: null };
const ARC_MODES = ['SINGLE RACE', 'QUICK CAREER', 'ELIMINATION'];
const arcRacer = () => clamp(Math.round(+(S.arcRacer ?? 0)), 0, RT_SKINS.length - 1);
const arcModeI = () => clamp(Math.round(+(S.arcMode ?? 0)), 0, ARC_MODES.length - 1);
function arcRacerName(i) { const K = RT_SKINS[i] || {}; return (K.who || '?').toUpperCase() + ' · ' + (K.name || '').toUpperCase(); }
/* while an arcade race runs: no career truck, no custom driver; the picked racer's paint and driver */
{ const co = careerOn; careerOn = function () { return ARC.on ? false : co.apply(this, arguments); }; }
if (typeof drvMyOn === 'function') { const dm = drvMyOn; drvMyOn = function () { return ARC.on ? false : dm.apply(this, arguments); }; }
/* in an elimination the field is the racers still in, in order; everyone else takes the rest of the paint jobs as usual */
{ const rs = rtSkinOf; rtSkinOf = function (mine, k) { if (ARC.on && !mine && ARC.run && ARC.run.field) return ARC.run.field[(k || 0) % ARC.run.field.length]; return rs.apply(this, arguments); }; }
function arcItems() { const st = (label, val, step) => ({ t: label + ': ' + val, sm: 1, step, f: () => step(1) }), m = arcModeI(), R = ARC.run;
  const it = [];
  if (ARC.msg) it.push({ t: ARC.msg, sm: 1, f: () => { } });
  if (R && !R.over) it.push({ t: '▶ NEXT RACE (' + (R.k + 1) + ' OF ' + R.list.length + ')', f: () => arcStart() }, { t: 'QUIT THIS RUN', sm: 1, f: () => { ARC.run = null; ARC.msg = ''; store.set('arcRun', null); gmDraw(); } });
  else {
    it.push({ t: '▶ PLAY', f: () => arcPlay() });
    it.push(st('MODE', ARC_MODES[m], d => { setS('arcMode', (m + d + ARC_MODES.length) % ARC_MODES.length); gmDraw(); }));
    it.push(st('RACER', arcRacerName(arcRacer()), d => { setS('arcRacer', (arcRacer() + d + RT_SKINS.length) % RT_SKINS.length); gmDraw(); }));
    it.push(st('WORLD', FM_WNAME[worldNow()], fmWorld));
    if (m === 0) { it.push(st('COURSE', String((COURSES[MENU.i] || {}).name || '').toUpperCase(), fmCourse));
      it.push(st('LAPS', S.arcLaps ?? 3, d => { setS('arcLaps', fmCycle([1, 2, 3, 5, 10], S.arcLaps ?? 3, d)); gmDraw(); }));
      it.push(st('OPPONENTS', S.arcAi ?? 5, d => { setS('arcAi', fmCycle([0, 1, 2, 3, 4, 5, 6, 7], S.arcAi ?? 5, d)); gmDraw(); })); }
    it.push(st('AI SKILL', Math.round(+(S.aiSkill ?? 550)), d => { const v = [250, 400, 550, 700, 850, 1000], c = +(S.aiSkill ?? 550), i = Math.max(0, v.findIndex(x => x >= c)); setS('aiSkill', v[(i + d + v.length) % v.length]); gmDraw(); }));
    it.push({ t: m === 1 ? 'Win every race to go on. Lose once and the run is over.' : m === 2 ? 'Eight racers, seven races. Last place goes home each race. Win the final.' : 'One race, then back here.', sm: 1, f: () => { } }); }
  it.push({ t: '◀ BACK', sm: 1, f: () => gmPage('main') }); return it; }
function arcPlay() { const m = arcModeI(), me = arcRacer();
  if (m === 0) { ARC.run = { mode: 0, list: [MENU.i], k: 0, laps: +(S.arcLaps ?? 3), ai: +(S.arcAi ?? 5) }; }
  else { const n = COURSES.length, order = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (m === 1) ARC.run = { mode: 1, list: order.slice(0, Math.min(6, n)), k: 0, laps: 2, ai: 5 };
    else { const others = [...Array(RT_SKINS.length).keys()].filter(i => i !== me).sort(() => Math.random() - .5).slice(0, 7), list = []; for (let k = 0; k < 7; k++) list.push(order[k % n]);
      ARC.run = { mode: 2, list, k: 0, laps: 2, ai: 7, field: others, out: [] }; } }
  ARC.msg = ''; arcStart(); }
function arcStart() { const R = ARC.run; if (!R) return; const ci = R.list[R.k]; if (ci === undefined || !COURSES[ci]) { ARC.msg = 'That track is missing.'; gmDraw(); return; }
  if (!ARC.keep) ARC.keep = { raceSkin: S.raceSkin, aiCount: S.aiCount, laps: MENU.laps, ai: MENU.ai };
  ARC.on = true; S.raceSkin = arcRacer();   /* only for this race: put back afterwards */
  const ai = R.mode === 2 ? R.field.length : R.ai; S.aiCount = ai; raceMenuPick(ci); MENU.laps = String(R.laps); MENU.ai = String(ai); ARC.res = null;
  if (!MENU.open) raceMenuShow(); raceMenuGo(); }
/* the finish, as it happens */
frameStep('post', 'arcade', () => { const R = RALLY.race; if (ARC.on && typeof AIS !== 'undefined') for (const A of AIS) if (!A.special && !A.arcNamed) { A.arcNamed = true; A.name = (RT_SKINS[rtSkinOf(false, A.n)] || {}).who || A.name; }   /* the racers go by their character names */
  if (!ARC.on || !R || R.st !== 'done' || R.arcSeen || R.spectate) return; R.arcSeen = true;
  const st = rallyStandings(R), place = st.findIndex(e => e.me) + 1, last = st[st.length - 1]; ARC.res = { place, n: st.length, lastK: last && !last.me && last.A ? last.A.n : -1, lastMe: !!(last && last.me) }; });
function arcAfter() { if (!ARC.on) return; ARC.on = false; const K = ARC.keep; if (K) { S.raceSkin = K.raceSkin; S.aiCount = K.aiCount; MENU.laps = K.laps; MENU.ai = K.ai; ARC.keep = null; }
  const R = ARC.run, res = ARC.res; ARC.res = null; if (!R) return;
  const who = i => ((RT_SKINS[i] || {}).who || 'Someone');
  if (!res) { ARC.msg = 'NOT FINISHED. Try that one again.'; }
  else if (R.mode === 0) { ARC.msg = ORDS(res.place).toUpperCase() + ' PLACE.'; R.over = true; ARC.run = null; }
  else if (R.mode === 1) { if (res.place === 1) { R.k++; if (R.k >= R.list.length) { ARC.msg = 'YOU WON EVERY RACE! RUN COMPLETE.'; ARC.run = null; } else ARC.msg = 'WON! ' + (R.list.length - R.k) + ' to go.'; }
    else { ARC.msg = ORDS(res.place).toUpperCase() + ' PLACE. THE RUN IS OVER after ' + R.k + (R.k === 1 ? ' win.' : ' wins.'); ARC.run = null; } }
  else { if (res.lastMe) { ARC.msg = 'LAST PLACE: YOU ARE ELIMINATED in race ' + (R.k + 1) + ' of 7.'; ARC.run = null; }
    else if (R.field.length <= 1 || R.k >= R.list.length - 1) { ARC.msg = res.place === 1 ? 'YOU WON THE ELIMINATION CUP!' : 'You lost the final to ' + who(R.field[0]) + '. So close.'; ARC.run = null; }
    else { const gone = res.lastK >= 0 ? R.field[res.lastK] : R.field[R.field.length - 1]; R.field = R.field.filter(i => i !== gone); R.out.push(gone); R.k++;
      ARC.msg = ORDS(res.place).toUpperCase() + ' PLACE. ' + who(gone).toUpperCase() + ' CAME LAST AND GOES HOME. ' + (R.field.length + 1) + ' left.'; } }
  GM.page = 'arcade'; GM.sel = 0; if (GM.show) gmDraw(); if (ARC.goNext && ARC.run) { ARC.goNext = false; setTimeout(arcStart, 300); } ARC.goNext = false; }
{ const o = stopRallyRace; stopRallyRace = function () { const was = ARC.on; o.apply(this, arguments); if (was) arcAfter(); }; }
/* "Race again" at the end of the replay, in a run: on to the next race */
{ const o = recapEnd; recapEnd = function (how) { if (ARC.on && how === 'again' && ARC.run && ARC.run.mode !== 0) { ARC.goNext = true; o('courses'); return; } return o.apply(this, arguments); }; }
/* the menu: ARCADE goes at the top of the front menu */
{ const oi = gmItems; gmItems = function () { if (GM.page === 'arcade') return arcItems(); const it = oi(); if (GM.page === 'main' && S.frontMenu !== false && !it.some(x => /ARCADE/.test(x.t))) it.splice(1, 0, { t: '🕹 ARCADE ▶', f: () => { ARC.msg = ''; gmPage('arcade'); } }); return it; }; }
