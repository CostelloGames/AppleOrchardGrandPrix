/* ===== Truck damage, fuel and the race report (switches raceDamage, raceFuel, raceReport; all on)
   - Damage: every hard hit (a ram, a wall, a bad landing) and every roll takes some of your truck's health. A bar at the top shows it during the race.
     You can always finish; the truck just looks worse and worse: grime, scratches and dents, and in the career it costs real money to put right.
   - Fuel: each race burns some of the tank. Run it low and the engine loses power; empty, it splutters. Fill up after the race.
   - The race report: after the prize money, one screen with what you won, what the race did to your truck, what it costs to fix, buttons to fix it, and NEXT RACE.
     Cross / Enter = the highlighted button (NEXT RACE first). ===== */
const DMG = { roll: 9, hitMin: 2.5, hitK: 3.2, landMin: 7, landK: 2, repairPer: 60, fuelPer: 4, fuelUse: 4.5, el: null, prevV: null, prevX: null };
function dmgCar() { const C = car(); if (C.health === undefined) C.health = 100; if (C.fuel === undefined) C.fuel = 100; if (!C.unlockedWheels) C.unlockedWheels = 0; return C; }
const dmgOn = () => S.raceDamage !== false, fuelOn = () => S.raceFuel !== false && careerOn();
/* health right now: the career truck's, less what this race has done */
function dmgHealth() { const R = RALLY.race, base = careerOn() ? dmgCar().health : 100; return Math.max(0, base - (R && R.dmg || 0)); }
/* during the race: hits from sudden changes in speed (a ram, a wall, a hard landing), rolls from the truck turning over */
frameStep('post', 'damage', dt => { const R = RALLY.race, B = TRUCK.body; if (!dmgOn() || !R || R.spectate || !B || REPLAY.on) { DMG.prevV = null; dmgBar(null); return; }
  if (R.st !== 'run') { DMG.prevV = null; dmgBar(R); return; }
  if (R.dmg === undefined) { R.dmg = 0; R.rolls = 0; R.hits = 0; }
  const v = B.v, x = B.x; if (DMG.prevV && !TRUCK.frozen && Math.hypot(x[0] - DMG.prevX[0], x[2] - DMG.prevX[2]) < 5) {
    const dh = Math.hypot(v[0] - DMG.prevV[0], v[2] - DMG.prevV[2]), dv = Math.abs(v[1] - DMG.prevV[1]);
    if (dh > DMG.hitMin) { R.dmg += Math.min(25, (dh - DMG.hitMin) * DMG.hitK); if (dh > 4) R.hits++; }
    if (dv > DMG.landMin) R.dmg += (dv - DMG.landMin) * DMG.landK; }
  DMG.prevV = v.slice(); DMG.prevX = x.slice();
  const up = B.dirW([0, 1, 0])[1]; if (up < -.3 && !R.upside) { R.upside = true; R.rolls++; R.dmg += DMG.roll; } else if (up > .5) R.upside = false;
  R.dmg = Math.min(R.dmg, careerOn() ? dmgCar().health : 100); dmgBar(R); });
/* the bar at the top */
function dmgBar(R) { let el = DMG.el; if (!R || !dmgOn() || (typeof RECAP !== 'undefined' && RECAP.on)) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = DMG.el = document.createElement('div'); el.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:12;font:bold 12px ui-monospace,monospace;color:#fff;display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.45);padding:4px 10px;border-radius:8px;pointer-events:none;text-shadow:1px 1px 0 #000'; document.body.append(el); }
  const h = dmgHealth(), col = h > 60 ? '#7ef07a' : h > 30 ? '#ffd23a' : '#ff4a3a', fu = fuelOn() ? dmgCar().fuel : null;
  el.style.display = 'flex'; el.innerHTML = `TRUCK <span style="display:inline-block;width:160px;height:10px;background:#333;border-radius:5px;overflow:hidden"><span style="display:block;height:100%;width:${h}%;background:${col}"></span></span> ${Math.round(h)}%` +
    (fu !== null ? ` · FUEL <span style="color:${fu < 15 ? '#ff4a3a' : fu < 35 ? '#ffd23a' : '#fff'}">${Math.round(fu)}%</span>` : ''); }
/* fuel: low tank, less power */
{ const o = rallyTick; rallyTick = function (dt) { const r = o.apply(this, arguments), R = RALLY.race; try {
    let pm = 1; if (R && !R.spectate && fuelOn()) { const f = dmgCar().fuel - (R.fuelUsed || 0); pm = f <= 0 ? .55 : f < 12 ? .8 : 1;
      if (R.st === 'run' && RALLY.course) { const len = R.lenKm || (R.lenKm = dmgCourseKm()); R.fuelUsed = (R.clock / Math.max(1, (R.laps_t && R.laps_t.length ? R.laps_t.reduce((a, b) => a + b, 0) / R.laps_t.length : 70))) * len * DMG.fuelUse; }
      if (R.st === 'count' && !R.fuelSaid && R.t < 3.2) { R.fuelSaid = true; const f0 = dmgCar().fuel; if (f0 < 35) say(f0 <= 0 ? '⚠ OUT OF FUEL: the engine will splutter. Fill up in the garage.' : '⚠ Low fuel (' + Math.round(f0) + '%): fill up after this race', 4); } }
    TRUCK.powerMul = pm; } catch (e) { } return r; }; }
function dmgCourseKm() { const P = RALLY.path; let L = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; L += Math.hypot(b.x - a.x, b.z - a.z); } return L / 1000; }
/* the race is over (finished or quit): the damage and the fuel go onto the career truck */
function dmgApply(R) { if (!R || R.dmgApplied || R.spectate || !careerOn()) return; R.dmgApplied = true; const C = dmgCar();
  if (dmgOn() && R.dmg) C.health = Math.max(0, C.health - R.dmg); if (fuelOn()) C.fuel = Math.max(0, C.fuel - (R.fuelUsed || 0)); carSave(); }
frameStep('post', 'damage on finish', () => { const R = RALLY.race; if (R && R.st === 'done') dmgApply(R); });
{ const o = stopRallyRace; stopRallyRace = function () { try { dmgApply(RALLY.race); } catch (e) { } dmgBar(null); return o.apply(this, arguments); }; }
/* the look: grime low on the body, scratches, dents, all growing as health drops (your truck only) */
function dmgLook() { if (!dmgOn() || !careerOn()) return 0; return clamp(1 - dmgHealth() / 100, 0, 1); }
{ const o = myWrapBind; myWrapBind = function (gl, U, mine) { o.apply(this, arguments); if (U.uDmg) gl.uniform1f(U.uDmg, mine ? dmgLook() : 0); }; }
/* costs */
const dmgRepairCost = () => Math.round((100 - dmgCar().health) * DMG.repairPer / 10) * 10, dmgFuelCost = () => Math.round((100 - dmgCar().fuel) * DMG.fuelPer / 5) * 5;
/* wheel sets: the whole set (rims and tread), each opened by your race wins */
CAT.wheelset = WHEEL_STYLES.map((w, i) => [String(i), w.name, i === 0 ? 0 : 250 + i * 60, i, i === 0 ? 0 : Math.ceil(i / 2)]);
const wheelLocked = it => (it[4] || 0) > (car().wins || 0);
{ const o = lkWheelMine; lkWheelMine = function (cfg, side) { try { if (careerOn()) { const ws = +(car().truck.wheelset || 0); if (ws > 0) cfg = Object.assign({}, cfg, { wheel: ws, tread: 0 }); } } catch (e) { } return o.call(this, cfg, side); }; }
/* the garage: body repair and fuel join the tyres and brakes; wheel sets with their locks */
{ const o = wearSection; wearSection = function (el, add, sect) { o.apply(this, arguments); const C = dmgCar();
    const row = (name, val, txt, btn, cost, fix) => { const r = add(el, 'div', '', 'row'); r.style.cssText = 'align-items:center;gap:10px;margin:6px 0'; add(r, 'span', name).style.minWidth = '64px';
      const bar = add(r, 'div'); bar.style.cssText = 'flex:1;height:12px;border-radius:6px;background:#333;overflow:hidden;max-width:260px'; const f = add(bar, 'div'); f.style.cssText = `height:100%;width:${val}%;background:${val > 60 ? '#7ef07a' : val > 30 ? '#ffd23a' : '#ff4a3a'}`;
      add(r, 'span', txt).style.color = '#bbb'; const b = add(r, 'button', `${btn} $${cost.toLocaleString()}`), can = cost > 0 && C.money >= cost; b.disabled = !can; if (!can) b.style.opacity = .45;
      b.onclick = () => { if (C.money < cost) { garMsg('Not enough in the bank'); return; } C.money -= cost; fix(); carSave(); garMsg(name + ' done'); garDraw(); }; };
    if (dmgOn()) row('Body', C.health, Math.round(C.health) + '% health', 'Repair', dmgRepairCost(), () => { C.health = 100; });
    if (S.raceFuel !== false) row('Fuel', C.fuel, Math.round(C.fuel) + '% in the tank', 'Fill up', dmgFuelCost(), () => { C.fuel = 100; });
    sect('Wheel sets (rims and tyres together; more open as you win races)'); const T = C.truck;
    CAT.wheelset.forEach(it => { if (wheelLocked(it) && !((car().owned || {}).wheelset || []).includes(it[0])) { const b = add(el, 'button', '', 'it'); b.innerHTML = `<span>🔒 ${it[1]}</span><span class="pr no">win ${it[4]} race${it[4] > 1 ? 's' : ''}</span>`; b.disabled = true; b.style.opacity = .55; return; }
      garItem(el, 'wheelset', it, String(T.wheelset || '0') === it[0], () => { T.wheelset = +it[0]; }); }); }; }
/* ---------- the race report ---------- */
const REP = { on: false, el: null, sel: 0, next: null, res: null };
function reportStart(R, done) { if (S.raceReport === false || !careerOn() || !R || R.spectate) return done(); dmgApply(R); REP.on = true; REP.done = done; REP.R = R; REP.sel = 0; REP.res = (typeof PAY !== 'undefined' && PAY.res) || null; REP.next = null;
  const C = dmgCar(), wins = C.wins || 0, newly = CAT.wheelset.filter(it => it[4] && it[4] === wins && R.ai && REP.res && REP.res.place === 1); REP.unlock = newly.map(it => it[1]); reportDraw(); }
function reportItems() { const C = dmgCar(), W = typeof wearGet === 'function' ? wearGet() : { t: 0, b: 0 }, it = [];
  const fixAll = () => { let tot = 0; const rc = dmgRepairCost(), fc = S.raceFuel !== false ? dmgFuelCost() : 0, tc = W.t >= .5 ? WEAR.tyrePrice : 0, bc = W.b >= .5 ? WEAR.brakePrice : 0; tot = rc + fc + tc + bc; return { tot, rc, fc, tc, bc }; };
  it.push({ t: 'NEXT RACE ▶', k: 'next' });
  const F = fixAll(); if (F.tot > 0) it.push({ t: `FIX EVERYTHING · $${F.tot.toLocaleString()}`, k: 'all', cost: F.tot });
  if (dmgOn() && C.health < 100) it.push({ t: `REPAIR THE BODY (${Math.round(C.health)}%) · $${dmgRepairCost().toLocaleString()}`, k: 'body', cost: dmgRepairCost() });
  if (S.raceWear !== false && W.t > .05) it.push({ t: `NEW TYRES (${Math.round(W.t * 100)}% worn) · $${WEAR.tyrePrice}`, k: 'tyre', cost: WEAR.tyrePrice });
  if (S.raceWear !== false && W.b > .05) it.push({ t: `NEW BRAKES (${Math.round(W.b * 100)}% worn) · $${WEAR.brakePrice}`, k: 'brake', cost: WEAR.brakePrice });
  if (S.raceFuel !== false && C.fuel < 99) it.push({ t: `FILL UP (${Math.round(C.fuel)}% in the tank) · $${dmgFuelCost()}`, k: 'fuel', cost: dmgFuelCost() });
  it.push({ t: 'GARAGE', k: 'garage' }, { t: 'MAIN MENU', k: 'menu' }); return it; }
function reportDo(x) { const C = dmgCar(), W = typeof wearGet === 'function' ? wearGet() : null;
  if (x.cost !== undefined) { if (C.money < x.cost) { REP.msg = 'Not enough in the bank ($' + C.money.toLocaleString() + ')'; reportDraw(); return; } C.money -= x.cost;
    if (x.k === 'body' || x.k === 'all') C.health = 100; if (x.k === 'fuel' || (x.k === 'all' && S.raceFuel !== false)) C.fuel = 100;
    if (W && (x.k === 'tyre' || (x.k === 'all' && W.t >= .5))) W.t = 0; if (W && (x.k === 'brake' || (x.k === 'all' && W.b >= .5))) W.b = 0; carSave(); REP.msg = 'Done.'; REP.sel = 0; reportDraw(); return; }
  REP.next = x.k; reportEnd(); }
function reportEnd() { if (!REP.on) return; REP.on = false; if (REP.el) REP.el.style.display = 'none'; const d = REP.done; REP.done = null; if (d) d(); }
function reportDraw() { let el = REP.el; if (!el) { el = REP.el = document.createElement('div'); el.id = 'racereport'; document.body.append(el);
    const st = document.createElement('style'); st.textContent = `#racereport{position:fixed;inset:0;z-index:47;display:flex;align-items:center;justify-content:center;background:rgba(6,8,18,.72);font-family:ui-monospace,Menlo,monospace;color:#eef}
#racereport .pn{width:min(560px,94vw);max-height:94vh;overflow:auto;background:rgba(14,16,32,.96);border:2px solid rgba(255,210,58,.4);border-radius:14px;padding:16px 20px;box-sizing:border-box}
#racereport h1{margin:0 0 2px;font-size:clamp(18px,3.4vh,28px);color:#ffd23a;letter-spacing:.06em} #racereport .sub{opacity:.7;font-size:13px;margin-bottom:10px}
#racereport .money{display:flex;justify-content:space-between;font-size:15px;margin:3px 0} #racereport .money b{color:#7ef07a}
#racereport .bars{margin:10px 0;display:grid;grid-template-columns:70px 1fr 54px;gap:5px 10px;align-items:center;font-size:13px} #racereport .bar{height:10px;border-radius:5px;background:#333;overflow:hidden} #racereport .bar i{display:block;height:100%}
#racereport .note{font-size:12px;opacity:.75;margin:6px 0} #racereport .msg{color:#7ef07a;font-weight:bold;font-size:13px;min-height:16px}
#racereport button{display:block;width:100%;text-align:left;font:bold clamp(12px,2.2vh,16px) ui-monospace,monospace;padding:clamp(5px,1.1vh,9px) 14px;margin:5px 0;border:2px solid rgba(255,210,58,.35);border-radius:9px;background:rgba(20,22,40,.9);color:#ffe9a8;cursor:pointer}
#racereport button.on{background:#ffd23a;color:#16130a;border-color:#ffd23a} #racereport button.no{opacity:.45}`; document.head.append(st); }
  const R = REP.R, C = dmgCar(), W = typeof wearGet === 'function' ? wearGet() : { t: 0, b: 0 }, res = REP.res, place = res ? res.place : 0, items = reportItems(); REP.sel = clamp(REP.sel, 0, items.length - 1);
  const bar = (n, v, good) => { const p = Math.round(v), c = good ? (p > 60 ? '#7ef07a' : p > 30 ? '#ffd23a' : '#ff4a3a') : (p < 50 ? '#7ef07a' : p < 80 ? '#ffd23a' : '#ff4a3a'); return `<span>${n}</span><span class="bar"><i style="width:${p}%;background:${c}"></i></span><span>${p}%</span>`; };
  const lines = res ? res.lines.map(l => `<div class="money"><span>${l[0]}</span><b>+$${l[1].toLocaleString()}</b></div>`).join('') : '';
  const hurt = R && R.dmg ? `This race: −${Math.round(R.dmg)}% truck health${R.rolls ? ` · rolled ${R.rolls} time${R.rolls > 1 ? 's' : ''}` : ''}${R.hits ? ` · ${R.hits} big hit${R.hits > 1 ? 's' : ''}` : ''}.` : 'Not a scratch this race.';
  el.style.display = 'flex'; el.innerHTML = `<div class="pn"><h1>${R && R.ai ? (place === 1 ? 'YOU WON!' : place ? ORDS(place).toUpperCase() + ' PLACE' : 'RACE OVER') : 'TIME TRIAL'}</h1><div class="sub">${RALLY.course ? RALLY.course.name : ''}${res ? ' · ' + fmtT(res.tot) : ''}</div>
    ${lines}<div class="money"><span>Bank</span><b style="color:#ffd23a">$${C.money.toLocaleString()}</b></div>
    <div class="bars">${dmgOn() ? bar('Body', C.health, true) : ''}${S.raceWear !== false ? bar('Tyres', W.t * 100, false) + bar('Brakes', W.b * 100, false) : ''}${S.raceFuel !== false ? bar('Fuel', C.fuel, true) : ''}</div>
    <div class="note">${dmgOn() ? hurt : ''}${REP.unlock && REP.unlock.length ? `<br><b style="color:#7ef07a">Unlocked: ${REP.unlock.join(', ')}</b> (Garage › Wheels)` : ''}</div><div class="msg">${REP.msg || ''}</div><div class="bts"></div>
    <div class="note">↑↓ choose · Enter / ✕ pick</div></div>`;
  REP.msg = ''; const bx = el.querySelector('.bts'); items.forEach((x, i) => { const b = document.createElement('button'); b.textContent = x.t; if (i === REP.sel) b.classList.add('on'); if (x.cost !== undefined && C.money < x.cost) b.classList.add('no');
    b.onmouseenter = () => { if (REP.sel !== i) { REP.sel = i; reportDraw(); } }; b.onclick = () => { REP.sel = i; reportDo(x); }; bx.append(b); }); }
addEventListener('keydown', e => { if (!REP.on) return; const it = reportItems(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { REP.sel = (REP.sel + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length; reportDraw(); }
  else if (e.key === 'Enter' || e.key === ' ') { const x = it[REP.sel]; setTimeout(() => reportDo(x), 0); } else if (e.key === 'Escape') { REP.next = 'menu'; setTimeout(reportEnd, 0); } e.preventDefault(); e.stopImmediatePropagation(); }, true);
setInterval(() => { if (!REP.on) return; const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g); if (!gp) return; const P = REP.pad || (REP.pad = {}), b = i => gp.buttons[i] && gp.buttons[i].pressed, ay = gp.axes[1] || 0, it = reportItems();
  const dn = b(13) || ay > .6, up = b(12) || ay < -.6; if (dn && !P.dn) { REP.sel = (REP.sel + 1) % it.length; reportDraw(); } if (up && !P.up) { REP.sel = (REP.sel - 1 + it.length) % it.length; reportDraw(); }
  if (!b(0) && P.x) reportDo(it[REP.sel]); P.dn = dn; P.up = up; P.x = b(0); }, 90);   /* on letting go of ✕, so the press doesn't also land on the menu behind */
/* in the after-race chain: the prize money, then this report; the initials entry only when it's switched on (arcade) */
{ const o = hiscoreStart; hiscoreStart = function (R, done) { reportStart(R, () => { if (S.raceInitials === true) o.call(this, R, done); else done(); }); }; }
/* whatever was picked at the end of the replay, the report's button decides what comes next */
{ const o = recapEnd; recapEnd = function (how) { if (S.raceReport !== false && careerOn() && (how === 'again' || how === 'courses') && RALLY.race && !RALLY.race.spectate) return o.call(this, 'courses'); return o.apply(this, arguments); }; }
{ const o = stopRallyRace; stopRallyRace = function () { const r = o.apply(this, arguments), nx = REP.next; REP.next = null;
    if (nx === 'next') setTimeout(() => { if (typeof GP !== 'undefined' && GM.page === 'gpcup') { gmDraw(); return; } if (MENU.open) raceMenuGo(); }, 250);
    else if (nx === 'garage') setTimeout(() => { if (typeof garageOpen === 'function') garageOpen(); }, 250); return r; }; }
