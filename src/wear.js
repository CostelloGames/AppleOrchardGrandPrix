/* ===== wear and tear (career): tyres and brakes =====
   Each race wears them a little (a set of tyres lasts about six 3-lap races, brake pads about seven and a half). Nothing changes at all
   while they're under 90% worn; past 90% you feel it, more and more up to 100%: tyres lose up to a fifth of their grip (the truck slides
   around), brakes lose up to 40% of their bite. A warning shows from 80%. New ones from the garage (Wheels tab); a new set of a different
   tyre also comes fresh. Only your truck wears; the AI trucks are always on good tyres and pads. */
const WEAR = { tyre: .17, brake: .13, tyrePrice: 350, brakePrice: 220, warn: .8, bite: .9 };
function wearGet() { const C = car(); if (!C.wear) C.wear = { t: 0, b: 0 }; return C.wear; }
const wearK = w => clamp((w - WEAR.bite) / (1 - WEAR.bite), 0, 1);
function wearFx() { if (!careerOn() || S.raceWear === false) return { grip: 1, brake: 1 }; const W = wearGet(); return { grip: 1 - .2 * wearK(W.t), brake: 1 - .4 * wearK(W.b) }; }
function wearRacesLeft(w, per) { return Math.max(0, Math.floor((WEAR.bite - w) / per + 1e-6)); }
/* after each finished race in the career */
{ const o = carRecord; carRecord = function (R) { const r = o.apply(this, arguments); if (r && S.raceWear !== false) { const W = wearGet(), k = (R.laps_t ? R.laps_t.length : R.laps) / 3; W.t = Math.min(1, W.t + WEAR.tyre * k); W.b = Math.min(1, W.b + WEAR.brake * k); carSave(); } return r; }; }
/* a different set of tyres bought in the shop comes new */
{ const o = carBuy; carBuy = function (cat, id) { const had = carOwns(cat, id), r = o.apply(this, arguments); if (r && !had && cat === 'tyre') { wearGet().t = 0; carSave(); } return r; }; }
/* in a race: your truck drives on what it has; a word on the grid when something's nearly done */
{ const o = rallyTick; rallyTick = function (dt) { const r = o.apply(this, arguments), R = RALLY.race; try {
    const fx = R && !R.spectate ? wearFx() : { grip: 1, brake: 1 }; TRUCK.gripMul = fx.grip; TRUCK.brakeMul = fx.brake;
    if (R && R.st === 'count' && !R.wearSaid && careerOn() && S.raceWear !== false && R.t < 3.5) { R.wearSaid = true; const W = wearGet(), bad = [];
      if (W.t >= WEAR.warn) bad.push(W.t >= WEAR.bite ? 'BALD TYRES' : 'tyres ' + Math.round(W.t * 100) + '% worn'); if (W.b >= WEAR.warn) bad.push(W.b >= WEAR.bite ? 'BRAKES WORN OUT' : 'brakes ' + Math.round(W.b * 100) + '% worn');
      if (bad.length) say((W.t >= WEAR.bite || W.b >= WEAR.bite ? '⚠ ' : '') + bad.join(' · ') + ': new ones in the garage (Wheels)', 4); } } catch (e) { } return r; }; }
/* the garage's Wheels tab: two bars and a button each */
function wearSection(el, add, sect) { if (S.raceWear === false) return; const W = wearGet(), C = car(); sect('Condition');
  const row = (name, key, per, price) => { const w = W[key], r = add(el, 'div', '', 'row'); r.style.cssText = 'align-items:center;gap:10px;margin:6px 0';
    add(r, 'span', name).style.minWidth = '64px'; const bar = add(r, 'div'); bar.style.cssText = 'flex:1;height:12px;border-radius:6px;background:#333;overflow:hidden;max-width:260px';
    const fill = add(bar, 'div'); fill.style.cssText = `height:100%;width:${Math.round(w * 100)}%;background:${w >= WEAR.bite ? '#ff4a3a' : w >= WEAR.warn ? '#ffd23a' : '#7ef07a'}`;
    const left = wearRacesLeft(w, per); add(r, 'span', `${Math.round(w * 100)}% worn · ` + (w >= WEAR.bite ? (key === 't' ? 'bald: sliding around' : 'worn out: longer to stop') : left <= 1 ? 'about 1 race left' : `about ${left} races left`)).style.color = w >= WEAR.warn ? '#ffd23a' : '#bbb';
    const b = add(r, 'button', `New ${name.toLowerCase()} $${price}`); const can = w > .02 && C.money >= price; b.disabled = !can; if (!can) b.style.opacity = .45;
    b.onclick = () => { if (C.money < price) { garMsg('Not enough in the bank'); garDraw(); return; } C.money -= price; W[key] = 0; carSave(); garMsg(name + ' replaced'); garDraw(); }; };
  row('Tyres', 't', WEAR.tyre, WEAR.tyrePrice); row('Brakes', 'b', WEAR.brake, WEAR.brakePrice);
  add(el, 'div', 'They drive like new until 90% worn; past that, bald tyres slide and worn brakes take longer to stop.', 'note'); }
