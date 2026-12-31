/* ===== Truck damage, fuel and the race report (switches raceDamage, raceFuel, raceReport; all on)
   - Damage: every hard hit (a ram, a wall, a bad landing) and every roll takes some of your truck's health. A bar at the top shows it during the race.
     You can always finish; the truck just looks worse and worse: grime, scratches and dents, and in the career it costs real money to put right.
   - Fuel: each race burns some of the tank. Run it low and the engine loses power; empty, it splutters. Fill up after the race.
   - The race report: after the prize money, one screen with what you won, what the race did to your truck, what it costs to fix, buttons to fix it, and NEXT RACE.
     Cross / Enter = the highlighted button (NEXT RACE first). ===== */
const DMG = { roll: 3, hitMin: 2.5, hitK: .35, hitMax: 6, landMin: 8, landK: .3, repairPer: 15, fuelPer: 2,   /* a bump ≈ .5%, a big wall hit ≈ 4%, a roll 3%; a full rebuild from a wreck ≈ $1,500 */ fuelUse: 4.5, el: null, prevV: null, prevX: null };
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
    if (dh > DMG.hitMin) { R.dmg += Math.min(DMG.hitMax, (dh - DMG.hitMin) * DMG.hitK); if (dh > 4) R.hits++; }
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
/* ---------- the SERVICE BAY: what's wrong with your truck, and what it costs to put right ----------
   After every career race (under the results), and from the game menu and the garage at any time.
   A drawing of your truck with the hurt parts glowing; one card per problem, worst first, each saying what's wrong and offering a cheap or a proper fix;
   FIX EVERYTHING; NEXT RACE. Fixing animates: the bar fills, a FIXED stamp, the bank counts down. ↑↓ / stick choose, Enter / ✕ pick. */
const REP = { on: false, el: null, sel: 0, next: null, res: null, mode: 'report', anim: [], bankShow: 0 };
function svcParts() { const C = dmgCar(), W = typeof wearGet === 'function' ? wearGet() : { t: 0, b: 0 }, P = [], hp = Math.round(C.health), tw = Math.round(W.t * 100), bw = Math.round(W.b * 100), fu = Math.round(C.fuel);
  if (dmgOn() && hp < 100) { const full = dmgRepairCost(), half = Math.round(full * .45 / 10) * 10;
    P.push({ id: 'body', icon: '🔧', name: 'Body', val: hp, good: true, sev: 100 - hp, why: hp < 30 ? 'Badly smashed: dents everywhere, panels hanging off, caked in dirt.' : hp < 70 ? 'Dented and filthy from the knocks and rolls.' : 'A few scratches and some grime.',
      opts: [...(hp < 80 ? [{ t: 'Patch up', sub: 'half the damage', cost: half, fix: () => { C.health = Math.min(100, C.health + (100 - C.health) / 2); } }] : []), { t: 'Full repair', sub: 'like new', cost: full, fix: () => { C.health = 100; } }] }); }
  if (S.raceWear !== false && tw >= 20) P.push({ id: 'tyres', icon: '🛞', name: 'Tyres', val: tw, good: false, sev: tw, why: tw >= 90 ? 'Bald. You are losing grip in every corner.' : tw >= 70 ? 'Getting thin. Grip will start to go soon.' : 'Some wear, still fine for now.',
    opts: [{ t: 'New tyres', sub: 'full grip back', cost: WEAR.tyrePrice, fix: () => { W.t = 0; } }] });
  if (S.raceWear !== false && bw >= 20) P.push({ id: 'brakes', icon: '🛑', name: 'Brakes', val: bw, good: false, sev: bw, why: bw >= 90 ? 'Worn out. The truck takes much longer to stop.' : bw >= 70 ? 'Pads getting low.' : 'Some wear, still fine for now.',
    opts: [{ t: 'New brakes', sub: 'full stopping power', cost: WEAR.brakePrice, fix: () => { W.b = 0; } }] });
  if (S.raceFuel !== false && fu < 95) { const full = dmgFuelCost(), quarter = Math.min(full, Math.round(25 * DMG.fuelPer / 5) * 5);
    P.push({ id: 'fuel', icon: '⛽', name: 'Fuel', val: fu, good: true, sev: 100 - fu, why: fu <= 0 ? 'Empty! The engine will splutter.' : fu < 15 ? 'Nearly empty: the engine is losing power.' : fu < 40 ? 'Under half a tank.' : 'Plenty for now.',
      opts: [...(fu < 75 ? [{ t: 'Top up', sub: '+25%', cost: quarter, fix: () => { C.fuel = Math.min(100, C.fuel + 25); } }] : []), { t: 'Fill up', sub: 'full tank', cost: full, fix: () => { C.fuel = 100; } }] }); }
  return P.sort((a, b) => b.sev - a.sev); }
function svcOpen(mode) { REP.mode = mode || 'menu'; REP.on = true; REP.sel = 0; REP.res = null; REP.R = null; REP.bankShow = dmgCar().money; svcDraw(); }
function reportStart(R, done) { if (S.raceReport === false || !careerOn() || !R || R.spectate) return done(); dmgApply(R); REP.mode = 'report'; REP.on = true; REP.done = done; REP.R = R; REP.sel = 0;
  REP.res = (typeof PAY !== 'undefined' && PAY.res) || null; REP.next = null; REP.bankShow = dmgCar().money;
  const C = dmgCar(), wins = C.wins || 0; REP.unlock = CAT.wheelset.filter(it => it[4] && it[4] === wins && R.ai && REP.res && REP.res.place === 1).map(it => it[1]); svcDraw(); }
function reportEnd() { if (!REP.on) return; REP.on = false; if (REP.el) REP.el.style.display = 'none'; const d = REP.done; REP.done = null; if (d) d(); }
function svcPay(cost, fix, card) { const C = dmgCar(); if (C.money < cost) { svcFlash('Not enough in the bank: you have $' + C.money.toLocaleString()); return false; } C.money -= cost; fix(); carSave(); if (card) svcStamp(card); return true; }
function svcFlash(t) { const m = REP.el && REP.el.querySelector('.flash'); if (!m) return; m.textContent = t; m.style.animation = 'none'; m.offsetWidth; m.style.animation = 'svcpop .5s'; }
function svcStamp(card) { if (card) { card.classList.add('fixed'); } setTimeout(svcDraw, 650); }
function svcButtons() { return REP.el ? [...REP.el.querySelectorAll('button.nav')] : []; }
function svcHi() { svcButtons().forEach((b, i) => b.classList.toggle('on', i === REP.sel)); const b = svcButtons()[REP.sel]; if (b) b.scrollIntoView({ block: 'nearest' }); }
function svcDraw() { let el = REP.el; if (!el) { el = REP.el = document.createElement('div'); el.id = 'racereport'; document.body.append(el);
    const st = document.createElement('style'); st.textContent = `#racereport{position:fixed;inset:0;z-index:47;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 30% 20%,rgba(40,30,10,.75),rgba(4,6,14,.88));font-family:ui-monospace,Menlo,monospace;color:#eef}
#racereport .svp{width:min(860px,96vw);max-height:96vh;overflow:auto;background:linear-gradient(180deg,rgba(26,24,40,.97),rgba(12,13,26,.97));border:2px solid rgba(255,210,58,.45);border-radius:16px;padding:14px 18px;box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.6);animation:svcin .35s ease-out}
#racereport h1{margin:0;font-size:clamp(20px,4vh,34px);color:#ffd23a;letter-spacing:.08em;text-shadow:3px 3px 0 #3a2a00} #racereport .sub{opacity:.75;font-size:13px}
#racereport .top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap} #racereport .bank{font-size:clamp(16px,3vh,24px);color:#7ef07a;font-weight:bold;text-align:right} #racereport .bank small{display:block;font-size:11px;color:#9fb0ff;font-weight:normal}
#racereport .won{margin:6px 0;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 16px} #racereport .won b{color:#7ef07a}
#racereport .mid{display:grid;grid-template-columns:minmax(220px,330px) 1fr;gap:14px;margin-top:8px} @media (max-width:640px){#racereport .mid{grid-template-columns:1fr}}
#racereport canvas{width:100%;image-rendering:pixelated;border-radius:12px;background:rgba(0,0,0,.35)} #racereport .say{font-size:12px;opacity:.8;margin-top:6px;line-height:1.4}
#racereport .card{position:relative;display:grid;grid-template-columns:34px 1fr;gap:4px 10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:9px 11px;margin-bottom:8px;animation:svcin .35s ease-out backwards}
#racereport .card .ic{font-size:26px;grid-row:span 3} #racereport .card .nm{font-weight:bold;font-size:15px;display:flex;justify-content:space-between} #racereport .card .why{font-size:12px;opacity:.85}
#racereport .bar{height:9px;border-radius:5px;background:#2a2a36;overflow:hidden;margin:3px 0} #racereport .bar i{display:block;height:100%;transition:width .6s ease-out}
#racereport .opts{grid-column:2;display:flex;gap:6px;flex-wrap:wrap} #racereport .card.fixed::after{content:'FIXED ✔';position:absolute;right:14px;top:10px;color:#7ef07a;border:3px solid #7ef07a;border-radius:8px;padding:2px 8px;font-weight:bold;transform:rotate(-8deg);animation:svcstamp .35s}
#racereport button.nav{font:bold clamp(12px,2vh,15px) ui-monospace,monospace;padding:7px 12px;border:2px solid rgba(255,210,58,.35);border-radius:9px;background:rgba(20,22,40,.9);color:#ffe9a8;cursor:pointer;transition:transform .1s}
#racereport button.nav small{display:block;font-weight:normal;font-size:10px;opacity:.75} #racereport button.nav.on{background:#ffd23a;color:#16130a;border-color:#ffd23a;transform:scale(1.04)} #racereport button.nav.poor{opacity:.5}
#racereport .foot{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px} #racereport .foot button.nav{flex:1;min-width:150px;font-size:clamp(13px,2.3vh,17px);padding:10px} #racereport .ok{color:#7ef07a;font-size:14px;padding:12px;text-align:center;border:1px dashed rgba(126,240,122,.4);border-radius:12px}
#racereport .flash{color:#ff8a6a;font-weight:bold;min-height:16px;font-size:13px} #racereport .hint{opacity:.55;font-size:11px;margin-top:6px}
@keyframes svcin{from{opacity:0;transform:translateY(12px)}} @keyframes svcstamp{from{transform:rotate(-8deg) scale(2.2);opacity:0}} @keyframes svcpop{50%{transform:scale(1.08)}}`; document.head.append(st); }
  const R = REP.R, C = dmgCar(), res = REP.res, place = res ? res.place : 0, parts = svcParts(), report = REP.mode === 'report';
  const tot = parts.reduce((a, p) => a + p.opts[p.opts.length - 1].cost, 0);
  const title = report ? (R && R.ai ? (place === 1 ? 'YOU WON!' : place ? ORDS(place).toUpperCase() + ' PLACE' : 'RACE OVER') : 'TIME TRIAL DONE') : 'SERVICE BAY';
  const hurt = report && R ? (R.dmg ? `This race: −${Math.round(R.dmg)}% truck health${R.rolls ? `, rolled ${R.rolls} time${R.rolls > 1 ? 's' : ''}` : ''}${R.hits ? `, ${R.hits} big hit${R.hits > 1 ? 's' : ''}` : ''}.` : 'Not a scratch this race.') : '';
  const col = (v, good) => good ? (v > 60 ? '#7ef07a' : v > 30 ? '#ffd23a' : '#ff4a3a') : (v < 50 ? '#7ef07a' : v < 80 ? '#ffd23a' : '#ff4a3a');
  el.style.display = 'flex'; el.innerHTML = `<div class="svp"><div class="top"><div><h1>${title}</h1><div class="sub">${report && RALLY.course ? RALLY.course.name + (res ? ' · ' + fmtT(res.tot) : '') : 'What is wrong with your truck, and what it costs to put right'}</div></div>
    <div class="bank"><small>BANK</small><span class="bk">$${REP.bankShow.toLocaleString()}</span></div></div>
    ${report && res ? `<div class="won">${res.lines.map(l => `<span>${l[0]} <b>+$${l[1].toLocaleString()}</b></span>`).join('')}</div>` : ''}
    ${REP.unlock && REP.unlock.length && report ? `<div class="won"><b>New wheels unlocked: ${REP.unlock.join(', ')}</b> (Garage › Wheels)</div>` : ''}
    <div class="mid"><div><canvas width="160" height="96"></canvas><div class="say">${hurt}</div></div><div class="cards">
      ${parts.length ? parts.map((p, i) => `<div class="card" data-i="${i}" style="animation-delay:${i * .07}s"><div class="ic">${p.icon}</div><div class="nm"><span>${p.name}</span><span style="color:${col(p.val, p.good)}">${p.good ? p.val + '%' : p.val + '% worn'}</span></div>
        <div class="bar"><i style="width:${p.val}%;background:${col(p.val, p.good)}"></i></div><div class="why">${p.why}</div>
        <div class="opts">${p.opts.map((o, j) => `<button class="nav${C.money < o.cost ? ' poor' : ''}" data-p="${i}" data-o="${j}">${o.t} · $${o.cost.toLocaleString()}<small>${o.sub}</small></button>`).join('')}</div></div>`).join('')
      : `<div class="ok">✔ Your truck is in perfect shape.</div>`}</div></div>
    <div class="flash"></div><div class="foot">${parts.length > 1 ? `<button class="nav" data-k="all">FIX EVERYTHING · $${tot.toLocaleString()}<small>the proper fix for every problem</small></button>` : ''}
      ${report ? `<button class="nav" data-k="next">NEXT RACE ▶</button><button class="nav" data-k="garage">GARAGE</button><button class="nav" data-k="menu">MAIN MENU</button>` : `<button class="nav" data-k="back">◀ BACK</button>`}</div>
    <div class="hint">↑↓ choose · Enter / ✕ pick${report ? '' : ' · Esc back'}</div></div>`;
  /* NEXT RACE (or BACK) is picked first, unless something is badly hurt */
  const bts = svcButtons(); if (REP.sel === 0 || REP.sel >= bts.length) { const nx = bts.findIndex(b => b.dataset.k === (report ? 'next' : 'back')); REP.sel = Math.max(0, nx); }
  bts.forEach((b, i) => { b.onmouseenter = () => { REP.sel = i; svcHi(); }; b.onclick = () => { REP.sel = i; svcAct(b); }; }); svcHi();
  const cv = el.querySelector('canvas'); REP.parts = parts; REP.t0 = performance.now(); if (!REP.raf) { const loop = () => { REP.raf = REP.on ? requestAnimationFrame(loop) : 0; if (REP.on) svcPaint(); }; REP.raf = requestAnimationFrame(loop); } REP.cv = cv; }
function svcAct(b) { const C = dmgCar(), parts = svcParts();
  if (b.dataset.p !== undefined) { const p = REP.parts[+b.dataset.p], o = p && p.opts[+b.dataset.o]; if (!o) return; const before = C.money; if (svcPay(o.cost, o.fix, b.closest('.card'))) svcCount(before, C.money); return; }
  const k = b.dataset.k;
  if (k === 'all') { const tot = parts.reduce((a, p) => a + p.opts[p.opts.length - 1].cost, 0); if (C.money < tot) { svcFlash('Not enough for everything ($' + tot.toLocaleString() + '): fix one at a time'); return; }
    const before = C.money; C.money -= tot; for (const p of parts) p.opts[p.opts.length - 1].fix(); carSave(); REP.el.querySelectorAll('.card').forEach(c => c.classList.add('fixed')); svcCount(before, C.money); setTimeout(svcDraw, 700); return; }
  if (k === 'back') { REP.on = false; REP.el.style.display = 'none'; return; }
  REP.next = k; reportEnd(); }
/* the bank counting down */
function svcCount(a, b) { const t0 = performance.now(), el = REP.el && REP.el.querySelector('.bk'); const step = () => { const f = Math.min(1, (performance.now() - t0) / 600), v = Math.round(a + (b - a) * f); REP.bankShow = v; if (el) el.textContent = '$' + v.toLocaleString(); if (f < 1) requestAnimationFrame(step); }; step(); }
/* the truck drawing: a side view; the body tinted by its health, the tyres and brakes glowing when worn, the fuel gauge, a wrench spark when fixed */
function svcPaint() { const cv = REP.cv; if (!cv) return; const g = cv.getContext('2d'), t = (performance.now() - REP.t0) / 1000, C = dmgCar(), W = typeof wearGet === 'function' ? wearGet() : { t: 0, b: 0 };
  g.clearRect(0, 0, 160, 96); const pulse = .5 + .5 * Math.sin(t * 5), hp = C.health / 100, paint = S.raceColor ? '#' + (S.raceColor + '').replace('#', '') : '#c83a2a';
  const bad = (v, good) => good ? v < .3 : v > .8, warn = (v, good) => good ? v < .7 : v > .5;
  g.fillStyle = '#1b1d2a'; g.fillRect(0, 78, 160, 18); for (let x = (t * 30) % 16 - 16; x < 160; x += 16) { g.fillStyle = '#2a2c3c'; g.fillRect(x, 86, 8, 2); }
  /* body */ const bodyCol = hp > .7 ? '#d24a34' : hp > .3 ? '#a8563a' : '#6a4a38'; g.fillStyle = bodyCol; g.fillRect(18, 44, 124, 24); g.fillRect(52, 26, 46, 20); g.fillStyle = '#8fd0ff'; g.fillRect(58, 30, 16, 12); g.fillRect(78, 30, 15, 12);
  g.fillStyle = '#222'; g.fillRect(18, 64, 124, 4); /* grime and dents */ const dmg = 1 - hp; for (let i = 0; i < dmg * 60; i++) { const x = 18 + (i * 37) % 122, y = 44 + (i * 13) % 22; g.fillStyle = i % 3 ? 'rgba(60,45,30,.7)' : 'rgba(0,0,0,.35)'; g.fillRect(x, y, 3 + i % 4, 2 + i % 3); }
  if (bad(hp, true) || warn(hp, true)) { g.strokeStyle = `rgba(255,${bad(hp, true) ? 60 : 200},60,${.35 + .5 * pulse})`; g.lineWidth = 2; g.strokeRect(16, 24, 128, 46); }
  /* wheels, brakes inside */ for (const wx of [40, 120]) { g.fillStyle = '#111'; g.beginPath(); g.arc(wx, 70, 13, 0, 7); g.fill(); g.fillStyle = W.t > .8 ? `rgba(255,70,50,${.5 + .5 * pulse})` : W.t > .5 ? '#c9a23a' : '#555'; g.beginPath(); g.arc(wx, 70, 13, 0, 7); g.lineWidth = 3; g.strokeStyle = g.fillStyle; g.stroke();
    g.fillStyle = W.b > .8 ? `rgba(255,90,40,${.6 + .4 * pulse})` : W.b > .5 ? '#d08a3a' : '#9aa'; g.beginPath(); g.arc(wx, 70, 6, 0, 7); g.fill(); g.fillStyle = '#ddd'; g.fillRect(wx - 1, 69, 2, 2); }
  /* fuel gauge */ const fu = C.fuel / 100; g.fillStyle = '#000a'; g.fillRect(118, 6, 36, 14); g.fillStyle = fu < .15 ? `rgba(255,60,60,${.6 + .4 * pulse})` : fu < .4 ? '#ffd23a' : '#7ef07a'; g.fillRect(120, 8, 32 * fu, 10); g.fillStyle = '#fff'; g.font = '8px monospace'; g.fillText('FUEL', 121, 30);
  g.fillStyle = '#fff'; g.font = 'bold 9px monospace'; g.fillText('BODY ' + Math.round(C.health) + '%', 6, 14); }
addEventListener('keydown', e => { if (!REP.on) return; const n = svcButtons().length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { REP.sel = (REP.sel + 1) % n; svcHi(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { REP.sel = (REP.sel - 1 + n) % n; svcHi(); }
  else if (e.key === 'Enter' || e.key === ' ') { const b = svcButtons()[REP.sel]; if (b) setTimeout(() => svcAct(b), 0); } else if (e.key === 'Escape') { if (REP.mode === 'menu') { REP.on = false; REP.el.style.display = 'none'; } else { REP.next = 'menu'; setTimeout(reportEnd, 0); } }
  e.preventDefault(); e.stopImmediatePropagation(); }, true);
setInterval(() => { if (!REP.on) return; const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g); if (!gp) return; const P = REP.pad || (REP.pad = {}), b = i => gp.buttons[i] && gp.buttons[i].pressed, ay = gp.axes[1] || 0, n = svcButtons().length;
  const dn = b(13) || ay > .6, up = b(12) || ay < -.6; if (dn && !P.dn) { REP.sel = (REP.sel + 1) % n; svcHi(); } if (up && !P.up) { REP.sel = (REP.sel - 1 + n) % n; svcHi(); }
  if (!b(0) && P.x) { const bt = svcButtons()[REP.sel]; if (bt) svcAct(bt); } if (!b(1) && P.o && REP.mode === 'menu') { REP.on = false; REP.el.style.display = 'none'; } P.dn = dn; P.up = up; P.x = b(0); P.o = b(1); }, 90);   /* on letting go, so the press doesn't also land on the menu behind */
/* SERVICE BAY on the game menu (career) and at the top of the garage */
{ const oi = gmItems; gmItems = function () { const it = oi(); if (GM.page === 'main' && careerOn()) { const k = it.findIndex(x => x.t === 'GARAGE'); const bad = svcParts().length; it.splice(k >= 0 ? k : it.length, 0, { t: '🔧 SERVICE BAY' + (bad ? ' (' + bad + ')' : ''), f: () => svcOpen('menu') }); } return it; }; }
{ const o = garDraw; garDraw = function () { o.apply(this, arguments); try { const el = GAR.el; if (!el || el.querySelector('.svcgo')) return; const b = document.createElement('button'); b.className = 'svcgo'; const n = svcParts().length;
      b.textContent = '🔧 SERVICE BAY: repairs, tyres, brakes, fuel' + (n ? ' (' + n + ' to fix)' : ''); b.style.cssText = 'display:block;width:100%;margin:4px 0 8px;padding:8px;font:bold 14px ui-monospace,monospace;background:#ffd23a;color:#16130a;border:0;border-radius:8px;cursor:pointer';
      b.onclick = () => { svcOpen('menu'); const w = setInterval(() => { if (!REP.on) { clearInterval(w); garDraw(); } }, 200); }; const h = el.querySelector('.bank'); (h || el.firstChild).after(b); } catch (e) { } }; }

/* in the after-race chain: the prize money, then this report; the initials entry only when it's switched on (arcade) */
{ const o = hiscoreStart; hiscoreStart = function (R, done) { reportStart(R, () => { if (S.raceInitials === true) o.call(this, R, done); else done(); }); }; }
/* whatever was picked at the end of the replay, the report's button decides what comes next */
{ const o = recapEnd; recapEnd = function (how) { if (S.raceReport !== false && careerOn() && (how === 'again' || how === 'courses') && RALLY.race && !RALLY.race.spectate) return o.call(this, 'courses'); return o.apply(this, arguments); }; }
{ const o = stopRallyRace; stopRallyRace = function () { const r = o.apply(this, arguments), nx = REP.next; REP.next = null;
    if (nx === 'next') setTimeout(() => { if (typeof GP !== 'undefined' && GM.page === 'gpcup') { gmDraw(); return; } if (MENU.open) raceMenuGo(); }, 250);
    else if (nx === 'garage') setTimeout(() => { if (typeof garageOpen === 'function') garageOpen(); }, 250); return r; }; }

/* in the replay at the end of a race: ✕ / Enter = CONTINUE (on letting go of ✕) */
addEventListener('keydown', e => { if (typeof RECAP === 'undefined' || !RECAP.on || RECAP.chain || !RECAP.cont || REP.on) return; if (e.key !== 'Enter') return; e.preventDefault(); e.stopImmediatePropagation(); const c = RECAP.cont; setTimeout(c, 0); }, true);
setInterval(() => { if (typeof RECAP === 'undefined' || !RECAP.on || RECAP.chain || !RECAP.cont || REP.on) { DMG.padX = false; return; } const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g); if (!gp) return;
  const x = gp.buttons[0] && gp.buttons[0].pressed; if (!x && DMG.padX) RECAP.cont(); DMG.padX = x; }, 90);
/* ===== the garage showroom (switch garageTurntable, on): your truck turns slowly on a turntable, its damage on show, and your driver stands beside it ===== */
const SHOW = { q0: null, x0: null, yaw: 0, el: null, last: 0 };
{ const o = menuCam; menuCam = function () { if (!(typeof GAR !== 'undefined' && GAR.on) || S.garageTurntable === false) { showroomOff(); return o.apply(this, arguments); }
    const B = TRUCK.body; if (!B) return o.apply(this, arguments); if (!SHOW.q0) { SHOW.q0 = B.q.slice(); SHOW.x0 = B.x.slice(); const f = B.dirW([1, 0, 0]); SHOW.yaw = Math.atan2(-f[2], f[0]); SHOW.camYaw = SHOW.yaw; SHOW.last = performance.now(); }
    const now = performance.now(), dt = Math.min(.1, (now - SHOW.last) / 1000); SHOW.last = now; SHOW.yaw += dt * .45;
    B.q = Q.axis([0, 1, 0], SHOW.yaw); B.w = [0, 0, 0]; B.v = [0, Math.min(0, B.v[1]), 0]; B.x[0] = SHOW.x0[0]; B.x[2] = SHOW.x0[2];
    /* a fixed camera, a little above, the truck sitting to the right of the garage panel */
    const c = B.x, a = SHOW.camYaw + 2.4, r = S.raceHigh ? 7.2 : 8.2, pos = [c[0] + Math.cos(a) * r, c[1] + 2.4, c[2] - Math.sin(a) * r];
    const rt = V.norm(V.cross(V.norm(V.sub([c[0], c[1] + .9, c[2]], pos)), [0, 1, 0])), W = innerWidth, sh = W > 760 ? 2.3 : 0; CAM.force = { pos, at: [c[0] - rt[0] * sh, c[1] + .8, c[2] - rt[2] * sh], menu: true };
    if (MENU.map2) MENU.map2.style.display = 'none'; showroomFig(c, rt); }; }
/* your driver, standing at the truck's side on the turntable's edge, drawn from the creator's own art */
function showroomFig(c, rt) { let el = SHOW.el; if (!el) { el = SHOW.el = document.createElement('canvas'); el.width = el.height = 64; el.style.cssText = 'position:fixed;z-index:29;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(0 6px 4px rgba(0,0,0,.5))'; document.body.append(el); }
  const VP = CAM.vp; if (!VP || typeof kitBody !== 'function' || typeof myDrv !== 'function') { el.style.display = 'none'; return; }
  const foot = [c[0] + rt[0] * 3.4, c[1] - .55, c[2] + rt[2] * 3.4], head = [foot[0], foot[1] + 1.8, foot[2]];
  const pr = p => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return w > .1 ? [(x / w + 1) / 2 * innerWidth, (1 - y / w) / 2 * innerHeight] : null; };
  const a = pr(foot), b = pr(head); if (!a || !b) { el.style.display = 'none'; return; } const h = Math.max(40, (a[1] - b[1]) * 1.45);
  try { const g = el.getContext('2d'); g.clearRect(0, 0, 64, 64); g.imageSmoothingEnabled = false; g.drawImage(kitBody(myDrv(), Math.floor(performance.now() / 2600) % 4 === 3 ? 'waveR' : 'stand'), 0, 0); } catch (e) { }
  el.style.display = 'block'; el.style.width = el.style.height = h + 'px'; el.style.left = (a[0] - h / 2) + 'px'; el.style.top = (a[1] - h * .97) + 'px'; }
function showroomOff() { if (SHOW.el) SHOW.el.style.display = 'none'; if (SHOW.q0) { const B = TRUCK.body; if (B) { B.q = SHOW.q0; B.w = [0, 0, 0]; } SHOW.q0 = null; } }
{ const o = garageClose; garageClose = function () { const r = o.apply(this, arguments); showroomOff(); return r; }; }

/* one time: turn the farm road-paint fix on (asked for), without touching any other setting */
try { if (!store.get('rpfOn', 0)) { store.set('rpfOn', 1); setS('roadPaintFix', true); } } catch (e) { }

/* looks taken out of the game (Sunburst, Red rover, Toy box gone; New York and Inside the body kept in the files but hidden): a saved look choice is moved to the same look's new place, or to the first look if it was one of those */
try { if (!store.get('looksV2', 0)) { store.set('looksV2', 1); const OLD = ["Orchard (original)", "Beach", "Snow", "Desert", "Autumn", "Arizona", "Starlight run", "Apple orchard", "Lavender fields", "Sunburst", "Red rover", "Candy land", "Volcano", "Glacier", "Jungle", "City block", "Toxic waste", "Amusement park", "Inside the body", "Nightmare", "New York", "Las Vegas", "Hell", "Catering", "Romania", "Hurricane", "The Moon", "Spooky forest", "London 1890s", "Lagoon", "Coral coast", "Sunset bay", "Hidden cove", "Pineapple island", "Turquoise reef", "Jamaica", "Paradise island", "Lava island", "Highland isle", "Toy box"], n = OLD[+(S.raceMap ?? 0)], i = RT_MAPS.findIndex(K => K.name === n && !K.hidden); setS('raceMap', i >= 0 ? i : 0); } } catch (e) { }
/* one time: no lines down the middle of the roads (owner's call); the wheel-rut lines are the raceRuts switch */
try { if (!store.get('noRutsV1', 0)) { store.set('noRutsV1', 1); setS('raceRuts', false); } } catch (e) { }

/* one time: fuel, tyre and brake wear and truck damage are switched off (the owner: take all that out for now). They're still switches in Settings */
try { if (!store.get('upkeepOffV1', 0)) { store.set('upkeepOffV1', 1); setS('raceDamage', false); setS('raceFuel', false); setS('raceWear', false); } } catch (e) { }
