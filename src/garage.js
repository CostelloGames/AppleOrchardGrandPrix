/* ===== the garage and shop: spend your winnings on your truck and your driver =====
   Opens from the menu. Your truck turns on the start line behind it, so every change shows on the real truck at once.
   Tabs: Paint, Body, Wheels, Interior, Extras, Decals (place stickers and your own lettering: drag to move, wheel or buttons to size,
   rotate, side or hood), Driver (clothes, hats, glasses; face and hair in the creator), Career (your record). Anything you don't own shows
   its price: click to buy (if the bank has it), then it's yours for good; click an owned thing to use it. */
const GAR = { on: false, tab: 'Paint', sel: -1 };
function garageOpen() { if (GAR.on) return; GAR.on = true; if (MENU.el) MENU.el.style.display = 'none';
  let el = GAR.el; if (!el) { el = GAR.el = document.createElement('div'); el.id = 'garage'; document.body.append(el);
    const st = document.createElement('style'); st.textContent = `#garage{position:fixed;left:0;top:0;bottom:0;width:min(470px,100vw);overflow:auto;z-index:30;background:rgba(14,16,26,.9);color:#fff;font:14px ui-monospace,monospace;padding:12px 14px;box-sizing:border-box}
      #garage h1{font-size:22px;margin:2px 0 6px;color:#ffd23a} #garage .bank{font-size:18px;color:#7ef07a;margin-bottom:8px} #garage .tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}
      #garage button{font:13px ui-monospace,monospace;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:7px;padding:6px 9px;cursor:pointer}
      #garage button.on{background:#ffd23a;color:#16130a;border-color:#ffd23a} #garage .it{display:flex;justify-content:space-between;align-items:center;width:100%;margin:3px 0;text-align:left}
      #garage .it.eq{border-color:#7ef07a;background:rgba(126,240,122,.15)} #garage .pr{color:#ffd23a} #garage .pr.no{color:#ff7a6a} #garage .own{color:#9fe89f} #garage h2{font-size:13px;color:#9fb0ff;margin:10px 0 4px;text-transform:uppercase}
      #garage .sw{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:6px;vertical-align:middle;border:1px solid #0006} #garage .note{opacity:.7;font-size:12px;margin:4px 0}
      #garage canvas{width:100%;background:#2a3040;border-radius:6px;touch-action:none;cursor:move} #garage .row{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0} #garage input{font:14px ui-monospace,monospace;padding:5px;width:150px}`;
    document.head.append(st); }
  el.style.display = ''; garDraw(); }
function garageClose() { garRevert(); GAR.on = false; if (GAR.el) GAR.el.style.display = 'none'; if (MENU.el && MENU.open) { MENU.el.style.display = 'flex'; raceMenuDraw(); } }
function garMsg(t) { GAR.msg = t; clearTimeout(GAR.mt); GAR.mt = setTimeout(() => { GAR.msg = ''; if (GAR.on) garDraw(); }, 2500); }
/* one shop line: shows owned / equipped / price; click buys (if affordable) and uses it */
function garItem(p, cat, it, equipped, use, swatch) { const C = car(), own = carOwns(cat, it[0]), b = document.createElement('button'); b.className = 'it' + (equipped ? ' eq' : '');
  b.innerHTML = '<span>' + (swatch ? `<i class="sw" style="background:rgb(${swatch.join(',')})"></i>` : '') + it[1] + '</span>' + (equipped ? '<span class="own">IN USE</span>' : own ? '<span class="own">OWNED</span>' : `<span class="pr${C.money < it[2] ? ' no' : ''}">$${it[2].toLocaleString()}</span>`);
  b.onclick = () => { if (!own) { garTry(cat, it, use); return; } use(); if (!GAR.prev) carSave(); garDraw(); }; p.append(b); return b; }
/* try before you buy: anything you don't own goes on the truck (or your driver) to look at, with Buy or Put back. Leaving puts it back */
function garTry(cat, it, use) { if (!GAR.prev) GAR.prev = { items: [], truck: JSON.stringify(car().truck), drv: JSON.stringify(myDrv()) }; const P = GAR.prev; P.items = P.items.filter(x => !(x[0] === cat && (cat !== 'acc' && cat !== 'sticker' && cat !== 'colour'))); if (!P.items.some(x => x[0] === cat && x[1][0] === it[0])) P.items.push([cat, it]); use();   /* several things can be tried on together (a respray and a livery, say); trying another of the same kind swaps it */ if (typeof CC !== 'undefined') CC.cache.clear(); garDraw(); }
function garRevert() { const P = GAR.prev; if (!P) return; GAR.prev = null; car().truck = JSON.parse(P.truck); store.set('myDriver', JSON.parse(P.drv)); if (typeof CC !== 'undefined') CC.cache.clear(); setS('raceBody', car().truck.body === 'rally' ? 'rally' : 'block'); carSave(); }
function garBuyPrev() { const P = GAR.prev; if (!P) return; const tot = P.items.reduce((a, x) => a + (carOwns(x[0], x[1][0]) ? 0 : x[1][2]), 0); if (car().money < tot) { garMsg('Not enough in the bank: $' + tot.toLocaleString() + ' needed (you have $' + car().money.toLocaleString() + ')'); garDraw(); return; }
  for (const x of P.items) carBuy(x[0], x[1][0]); GAR.prev = null; carSave(); garMsg('Bought: ' + P.items.map(x => x[1][1]).join(', ')); garDraw(); }
function garDraw() { const el = GAR.el, C = car(), T = C.truck; el.innerHTML = ''; const add = (p, tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; p.append(e); return e; };
  add(el, 'h1', 'Garage & shop'); add(el, 'div', 'Bank: $' + C.money.toLocaleString(), 'bank'); if (GAR.msg) add(el, 'div', GAR.msg, 'note');
  add(el, 'div', 'Tap anything to see it on your truck (or your driver) first; buy it if you like it.', 'note');
  if (GAR.prev) { const P = GAR.prev, bar = add(el, 'div', '', 'row'); bar.style.cssText = 'position:sticky;top:0;z-index:2;background:#2a2410;border:1px solid #ffd23a;border-radius:8px;padding:8px;align-items:center;justify-content:space-between';
    const tot = P.items.reduce((a, x) => a + (carOwns(x[0], x[1][0]) ? 0 : x[1][2]), 0); add(bar, 'span', 'Trying on: ' + P.items.map(x => x[1][1]).join(' + ')).style.color = '#ffd23a'; const by = add(bar, 'button', 'Buy all $' + tot.toLocaleString()); by.style.cssText = 'background:' + (C.money >= tot ? '#7ef07a;color:#0a1a0a' : '#555;color:#ccc') + ';font-weight:bold'; by.onclick = garBuyPrev;
    const pb = add(bar, 'button', 'Put back'); pb.onclick = () => { garRevert(); garDraw(); }; }
  const tabs = add(el, 'div', '', 'tabs'); for (const t of ['Paint', 'Body', 'Wheels', 'Interior', 'Extras', 'Decals', 'Driver', 'Career']) { const b = add(tabs, 'button', t, GAR.tab === t ? 'on' : ''); b.onclick = () => { garRevert(); GAR.tab = t; garDraw(); }; }
  const sect = t => add(el, 'h2', t), list = (cat, cur, set, sw) => CAT[cat].forEach(it => garItem(el, cat, it, cur === it[0], () => set(it[0]), sw ? sw(it) : null));
  const colourPick = (label, key) => { sect(label); CAR_COLS.forEach(([n, c], i) => garItem(el, 'colour', CAT.colour[i], T[key] === i, () => { T[key] = i; }, c)); };
  if (GAR.tab === 'Paint') { sect('Wraps (painted all over; they show on the rally body, Body tab)'); list('wrap', T.wrap || 'none', v => { T.wrap = v; }); sect('Condition'); list('cond', T.cond, v => T.cond = v);
    if (T.cond === 'beat') add(el, 'div', 'Beat-up: your colour with rust and primer patches. A fresh respray unlocks paint jobs and second and third colours.', 'note');
    colourPick('Main colour', 'a');
    if (T.cond === 'fresh') { sect('Paint job'); list('paintjob', T.job, v => T.job = v); colourPick('Second colour', 'b'); colourPick('Third colour', 'c'); } }
  if (GAR.tab === 'Body') { sect('Body shape'); list('body', T.body, v => { T.body = v; setS('raceBody', v === 'rally' ? 'rally' : 'block'); }); sect('Bumpers and grille surround'); list('bump', T.bump, v => T.bump = v, it => it[3] === 'body' ? carCol(T.a) : it[3] || [205, 208, 212]); }
  if (GAR.tab === 'Wheels') { if (typeof wearSection === 'function') wearSection(el, add, sect); sect('Rims'); list('rim', T.rim, v => T.rim = v, it => it[3] || [176, 170, 160]); sect('Tyres'); list('tyre', T.tyre, v => T.tyre = v); }
  if (GAR.tab === 'Interior') { add(el, 'div', 'Seen from the driver\u2019s seat, and through the glass on High quality.', 'note'); sect('Dash and trim'); list('int', T.int, v => T.int = v, it => it[3] || [40, 40, 44]); sect('Seats'); list('seat', T.seat, v => T.seat = v, it => it[3] || [58, 42, 36]); sect('Steering wheel'); list('steer', T.steer, v => T.steer = v, it => it[3] || [22, 22, 24]); }
  if (GAR.tab === 'Extras') { sect('Accessories (click an owned one to fit or remove it)'); CAT.acc.forEach(it => garItem(el, 'acc', it, T.acc.includes(it[0]), () => { T.acc = T.acc.includes(it[0]) ? T.acc.filter(x => x !== it[0]) : T.acc.concat(it[0]); })); }
  if (GAR.tab === 'Decals') garDecals(el, add);
  if (GAR.tab === 'Driver') { const P = myDrv(), setP = (k, v) => { P[k] = v; store.set('myDriver', P); if (typeof CC !== 'undefined') CC.cache.clear(); };
    const b = add(el, 'button', 'Face, hair and skin: open the creator'); b.style.width = '100%'; b.onclick = () => { el.style.display = 'none'; creatorOpen(() => { el.style.display = ''; garDraw(); }); };
    for (const [cat, key, label] of [['hat', 'hat', 'Hats and helmets'], ['glasses', 'glasses', 'Glasses'], ['shirt', 'shirt', 'Shirts and jackets'], ['pants', 'pants', 'Trousers'], ['shoes', 'shoes', 'Shoes']]) { sect(label); CAT[cat].forEach((it, i) => garItem(el, cat, it, P[key] === i, () => setP(key, i))); } }
  if (GAR.tab === 'Career') { sect('Record'); add(el, 'div', `${C.races} races · ${C.wins} wins · ${C.podiums} podiums · $${C.earned.toLocaleString()} earned in all`);
    sect('Recent races'); if (!C.results.length) add(el, 'div', 'No races yet: get out there.', 'note');
    for (const r of C.results.slice(0, 20)) add(el, 'div', `${new Date(r.d).toLocaleDateString()} · ${r.course} · ${r.laps} laps · ${r.place ? ORDS(r.place) + ' of ' + r.field : 'time trial'} · ${fmtT(r.time)} · +$${r.pay}`, 'note');
    sect('Start over'); const x = add(el, 'button', 'Reset my career (money, truck, purchases)'); x.onclick = async () => { if (typeof askYes === 'function' && !(await askYes('Reset your whole career? Money, truck and everything bought go.'))) return; CAR.st = carNew(); carSave(); store.set('introDone', 0); if (typeof teachReset === 'function') teachReset(); garMsg('Career reset: the opening plays again next time the game opens'); garDraw(); }; }
  const close = add(el, 'button', '◀ Back to the races'); close.style.cssText = 'width:100%;margin-top:12px;background:#ffd23a;color:#16130a;font-weight:bold;padding:10px'; close.onclick = garageClose; }
/* ---------- the decal editor: a flat picture of the truck's side (and hood); drag a decal to move it ---------- */
function garDecals(el, add) { const C = car(), T = C.truck, D = T.decals, hasKit = carOwns('letters', 'kit');
  add(el, 'div', 'Drag to move · mouse wheel to size (Shift + wheel to rotate) · the same design goes on both sides, reading the right way on each', 'note');
  const place = GAR.place || 'side', pr = add(el, 'div', '', 'row'); for (const p of ['side', 'hood', 'roof', 'bed', 'tail']) { const b = add(pr, 'button', { side: 'Sides', hood: 'Hood', roof: 'Roof', bed: 'Truck bed', tail: 'Tailgate' }[p], place === p ? 'on' : ''); b.onclick = () => { GAR.place = p; GAR.sel = -1; garDraw(); }; }
  const cv = add(el, 'canvas'); const AR = DECAL_AREA[place]; cv.width = AR[2]; cv.height = AR[3]; const g = cv.getContext('2d');
  /* the panel outline (doors, wheel arches, the cab, windows) so you can see where things will land */
  const draw = () => { g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgb(' + carCol(T.a).join(',') + ')';
    if (place === 'side') { const X = x => (x + 2.65) * 200, Y = y => (1.95 - y) * 200; g.fillRect(X(-2.65), Y(1.36), 5.2 * 200, (1.36 - .52) * 200); g.fillRect(X(-.5), Y(1.95), (0.92 + .5) * 200, (1.95 - 1.36) * 200);
      g.fillStyle = 'rgba(30,40,60,.85)'; g.fillRect(X(-.4), Y(1.86), 1.15 * 200, .42 * 200); g.fillStyle = '#2a3040'; for (const wx of TRUCK_BASE.wheelX) { g.beginPath(); g.arc(X(wx), Y(.46), .58 * 200, Math.PI, 0); g.fill(); } }
    else { g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(30,40,60,.85)'; if (place === 'hood') g.fillRect(0, 0, 368, 10); if (place === 'roof') g.fillRect(0, cv.height - 10, 368, 10); if (place === 'bed') { g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 20; x < 368; x += 46) g.fillRect(x, 0, 6, cv.height); } if (place === 'tail') { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(20, 14, 328, 6); } }
    const dc = myDecalCanvas(); g.drawImage(dc, AR[0], AR[1], cv.width, cv.height, 0, 0, cv.width, cv.height);
    if (GAR.sel >= 0 && D[GAR.sel] && D[GAR.sel].place === place) { const d = D[GAR.sel], r = d.kind === 'text' ? d.s * Math.max(1, d.text.length) * .32 : d.s * .55; g.strokeStyle = '#ffd23a'; g.setLineDash([8, 6]); g.lineWidth = 3; g.strokeRect(d.x - r, d.y - d.s * .55, r * 2, d.s * 1.1); g.setLineDash([]); } };
  draw();
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { const [x, y] = at(e); let best = -1, bd = 1e9; D.forEach((d, i) => { if (d.place !== place) return; const dd = Math.hypot(d.x - x, d.y - y); if (dd < Math.max(40, d.s * .8) && dd < bd) { bd = dd; best = i; } }); GAR.sel = best; GAR.drag = best >= 0 ? [x - D[best].x, y - D[best].y] : null; cv.setPointerCapture(e.pointerId); draw(); };
  cv.onpointermove = e => { if (!GAR.drag || GAR.sel < 0) return; const [x, y] = at(e), d = D[GAR.sel]; d.x = clamp(x - GAR.drag[0], 0, cv.width); d.y = clamp(y - GAR.drag[1], 0, cv.height); draw(); };
  cv.onpointerup = () => { if (GAR.drag) { GAR.drag = null; carSave(); garDraw(); } };
  cv.onwheel = e => { if (GAR.sel < 0) return; e.preventDefault(); const d = D[GAR.sel]; if (e.shiftKey) d.r = ((d.r || 0) + (e.deltaY > 0 ? 5 : -5)) % 360; else d.s = clamp(d.s * (e.deltaY > 0 ? .92 : 1.08), 14, 260); carSave(); draw(); };
  /* the selected one: size, turn, colour, remove */
  if (GAR.sel >= 0 && D[GAR.sel]) { const d = D[GAR.sel], r = add(el, 'div', '', 'row'), btn = (t, f) => { const b = add(r, 'button', t); b.onclick = () => { f(); carSave(); garDraw(); }; };
    btn('Bigger', () => d.s = clamp(d.s * 1.15, 14, 260)); btn('Smaller', () => d.s = clamp(d.s / 1.15, 14, 260)); btn('⟲ 15°', () => d.r = ((d.r || 0) - 15) % 360); btn('⟳ 15°', () => d.r = ((d.r || 0) + 15) % 360); btn('Straighten', () => d.r = 0);
    btn('Remove', () => { D.splice(GAR.sel, 1); GAR.sel = -1; });
    if (d.kind === 'text') { const r2 = add(el, 'div', '', 'row'), inp = add(r2, 'input'); inp.value = d.text; inp.maxLength = 18; inp.onchange = () => { d.text = inp.value.slice(0, 18) || ' '; carSave(); garDraw(); };
      for (const f of CAT.font) if (carOwns('font', f[0])) { const b = add(r2, 'button', f[1], d.font === f[0] ? 'on' : ''); b.onclick = () => { d.font = f[0]; carSave(); garDraw(); }; } }
    if (d.kind === 'roundel') { const r3 = add(el, 'div', '', 'row'); add(r3, 'span', 'Number '); const inp = add(r3, 'input'); inp.type = 'number'; inp.value = d.num ?? 7; inp.onchange = () => { d.num = clamp(Math.round(+inp.value || 0), 0, 999); carSave(); garDraw(); }; }
    add(el, 'h2', 'Colour (your colours)'); const r4 = add(el, 'div', '', 'row'); CAR_COLS.forEach(([n, c], i) => { if (!carOwns('colour', 'c' + i)) return; const b = add(r4, 'button', ''); b.title = n; b.style.cssText += `;width:26px;height:22px;background:rgb(${c.join(',')})`; b.onclick = () => { d.col = `rgb(${c.join(',')})`; carSave(); garDraw(); }; }); }
  /* add: lettering (with the kit) and stickers (each one bought once, used as often as you like) */
  add(el, 'h2', 'Add lettering'); if (hasKit) { const r = add(el, 'div', '', 'row'), inp = add(r, 'input'); inp.placeholder = 'name, number, slogan'; inp.maxLength = 18; const b = add(r, 'button', 'Add'); b.onclick = () => { const t = (inp.value || 'APPLE 7').slice(0, 18); D.push({ kind: 'text', text: t, font: 'block', col: '#ffffff', place, x: DECAL_AREA[place][2] / 2, y: DECAL_AREA[place][3] / 2, s: 70, r: 0 }); GAR.sel = D.length - 1; carSave(); garDraw(); }; }
  else garItem(el, 'letters', CAT.letters[0], false, () => { });
  add(el, 'h2', 'Fonts'); CAT.font.forEach(f => garItem(el, 'font', f, false, () => { }));
  add(el, 'h2', 'Stickers'); CAT.sticker.forEach(it => { const own = carOwns('sticker', it[0]), b = garItem(el, 'sticker', it, false, () => { D.push({ kind: it[0], place, x: DECAL_AREA[place][2] / 2, y: DECAL_AREA[place][3] / 2, s: 80, r: 0, num: 7 }); GAR.sel = D.length - 1; });
    if (own) b.lastChild.textContent = 'ADD'; }); }
