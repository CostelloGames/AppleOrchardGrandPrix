/* ===== the game menu =====
   What a player sees between races: the title art, RACE (pick a track, the drone flying it behind), GARAGE, MY DRIVER, OPTIONS, and DEV.
   DEV opens the full development menu (every map look, sky, switch and course, exactly as before); a button there brings you back.
   It sits over the same live drone picture; the race itself starts the same way as before. Keyboard: arrows and Enter, Esc to go back;
   controller: d-pad / left stick, Cross to pick, Circle to go back. Switch: Settings > "Game menu" (off = straight to the dev menu). */
const GM = { show: false, dev: false, page: 'main', sel: 0, el: null, pad: {} };
{ const st = document.createElement('style'); st.textContent = `
#gamemenu{position:fixed;inset:0;z-index:30;display:none;pointer-events:none;font-family:ui-monospace,Menlo,monospace}
#gamemenu .gp{pointer-events:auto;position:absolute;left:0;top:0;bottom:0;width:min(420px,92vw);background:linear-gradient(90deg,rgba(8,10,24,.92),rgba(8,10,24,.78) 80%,rgba(8,10,24,0));padding:18px 26px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;overflow:auto}
#gamemenu img.ti{width:100%;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.6);image-rendering:auto}
#gamemenu .bk{color:#7ef07a;font-weight:bold;font-size:15px;margin:2px 0 4px}
#gamemenu button{display:block;width:100%;text-align:left;font:bold 22px ui-monospace,monospace;letter-spacing:.06em;padding:11px 16px;border:2px solid rgba(255,210,58,.35);border-radius:10px;background:rgba(20,22,40,.85);color:#ffe9a8;cursor:pointer}
#gamemenu button.on{background:#ffd23a;color:#16130a;border-color:#ffd23a;transform:translateX(6px)}
#gamemenu button.sm{font-size:15px;padding:8px 14px}
#gamemenu .h{color:#9fb0ff;font-size:13px;letter-spacing:.2em;margin-top:6px}
#gamemenu .hint{color:rgba(255,255,255,.5);font-size:11px;margin-top:auto}
body.gmon #quickbtns,body.gmon #racefps,body.gmon #hud{visibility:hidden!important}
#gmback{position:fixed;left:12px;bottom:12px;z-index:31;display:none;font:bold 14px ui-monospace,monospace;padding:9px 14px;border:0;border-radius:9px;background:#ffd23a;color:#16130a;cursor:pointer}`; document.head.append(st); }
function gmVisible() { return typeof MENU !== 'undefined' && MENU.open && S.gameMenu !== false && !(typeof INTRO !== 'undefined' && INTRO.on) && !(typeof CC !== 'undefined' && CC.on) && !(typeof GAR !== 'undefined' && GAR.on) && !(typeof RECAP !== 'undefined' && RECAP.on); }
function gmSync() { if (!MENU || !MENU.el) return; let el = GM.el; if (!el) { el = GM.el = document.createElement('div'); el.id = 'gamemenu'; document.body.append(el); const b = GM.back = document.createElement('button'); b.id = 'gmback'; b.textContent = '◀ Game menu'; b.onclick = () => { GM.dev = false; GM.page = 'main'; GM.sel = 0; gmDraw(); }; document.body.append(b); }
  const vis = gmVisible(), show = vis && !GM.dev; if (show !== GM.show) { GM.show = show; el.style.display = show ? 'block' : 'none'; document.body.classList.toggle('gmon', show); if (show) gmDraw(); }
  if (vis) MENU.el.style.display = GM.dev ? 'flex' : 'none'; GM.back.style.display = vis && GM.dev ? 'block' : 'none'; if (show) gmPad(); }
setInterval(gmSync, 120);
function gmItems() { const C = typeof careerOn === 'function' && careerOn();
  if (GM.page === 'tracks') return [...COURSES.map((c, i) => ({ t: c.name.toUpperCase(), on: MENU.i === i, f: () => { raceMenuPick(i); gmDraw(); }, go: () => { raceMenuPick(i); raceMenuGo(); } })), { t: '◀ BACK', sm: 1, f: () => gmPage('main') }];
  if (GM.page === 'options') return [
    { t: 'QUALITY: ' + (S.raceHigh ? 'HIGH' : 'BASELINE'), sm: 1, f: () => { setS('raceHigh', !S.raceHigh); MENU.qual = S.raceHigh ? 'High' : 'Baseline'; gmDraw(); } },
    { t: 'LAPS: ' + MENU.laps, sm: 1, f: () => { const L = ['1', '3', '5']; MENU.laps = L[(L.indexOf(String(MENU.laps)) + 1) % L.length]; gmDraw(); } },
    { t: 'OPPONENTS: ' + MENU.ai, sm: 1, f: () => { MENU.ai = String((+MENU.ai + 1) % 8); gmDraw(); } },
    { t: 'AI SKILL: ' + Math.round(+(S.aiSkill ?? 550)), sm: 1, f: () => { const v = [250, 400, 550, 700, 850, 1000], c = +(S.aiSkill ?? 550), i = v.findIndex(x => x >= c); setS('aiSkill', v[(i + 1) % v.length]); gmDraw(); } },
    { t: 'WORLD: ' + (typeof ISLAND !== 'undefined' && ISLAND ? 'THE ISLAND' : 'THE FARM'), sm: 1, f: () => { const isl = typeof ISLAND !== 'undefined' && ISLAND; try { localStorage.setItem('aogpWorld', isl ? 'farm' : 'island'); } catch (e) { }
      if (!isl) { const i = RT_MAPS.findIndex(K => K.name === 'Paradise island'); if (i >= 0) setS('raceMap', i); } location.reload(); } },
    { t: '◀ BACK', sm: 1, f: () => gmPage('main') }];
  return [{ t: 'RACE', f: () => gmPage('tracks') }, ...(C ? [{ t: 'GARAGE', f: () => { if (typeof garageOpen === 'function') garageOpen(); } }] : []),
    { t: 'MY DRIVER', f: () => { if (typeof creatorOpen === 'function') creatorOpen(() => { }); } }, { t: 'OPTIONS', f: () => gmPage('options') }, { t: 'DEV', sm: 1, f: () => { GM.dev = true; gmSync(); } }]; }
function gmPage(p) { GM.page = p; GM.sel = p === 'tracks' ? MENU.i : 0; gmDraw(); }
function gmDraw() { const el = GM.el; if (!el) return; const it = gmItems(); GM.sel = clamp(GM.sel, 0, it.length - 1); const C = typeof careerOn === 'function' && careerOn();
  el.innerHTML = ''; const p = document.createElement('div'); p.className = 'gp'; el.append(p);
  const im = document.createElement('img'); im.className = 'ti'; im.src = 'art/title.png'; p.append(im);
  if (C) { const b = document.createElement('div'); b.className = 'bk'; b.textContent = 'BANK $' + car().money.toLocaleString() + ' · ' + car().wins + ' WINS'; p.append(b); }
  if (GM.page !== 'main') { const h = document.createElement('div'); h.className = 'h'; h.textContent = GM.page === 'tracks' ? 'PICK A TRACK · ENTER TO RACE' : 'OPTIONS'; p.append(h); }
  it.forEach((x, i) => { const b = document.createElement('button'); b.textContent = x.t; if (x.sm) b.classList.add('sm'); if (i === GM.sel || x.on && GM.page === 'tracks' && i === GM.sel) b.classList.add('on'); b.onmouseenter = () => { if (GM.sel !== i) { GM.sel = i; if (GM.page === 'tracks' && x.f && i < COURSES.length) x.f(); else gmDraw(); } };
    b.onclick = () => { GM.sel = i; (x.go || x.f)(); }; p.append(b); });
  const h = document.createElement('div'); h.className = 'hint'; h.textContent = '↑↓ choose · Enter pick · Esc back'; p.append(h); }
function gmMove(d) { const it = gmItems(); GM.sel = (GM.sel + d + it.length) % it.length; const x = it[GM.sel]; if (GM.page === 'tracks' && GM.sel < COURSES.length) x.f(); else gmDraw(); }
function gmPick() { const x = gmItems()[GM.sel]; if (x) (x.go || x.f)(); }
function gmBack() { if (GM.page !== 'main') gmPage('main'); }
addEventListener('keydown', e => { if (!GM.show) return; const k = e.code; if (k === 'ArrowDown') gmMove(1); else if (k === 'ArrowUp') gmMove(-1); else if (k === 'Enter' || k === 'Space') gmPick(); else if (k === 'Escape' || k === 'Backspace') gmBack(); else return; e.preventDefault(); e.stopPropagation(); }, true);
function gmPad() { const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p); if (!gp) return; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ay = gp.axes[1] || 0,
    now = { up: b(12) || ay < -.6, down: b(13) || ay > .6, go: b(0), back: b(1) }, was = GM.pad; GM.pad = now;
  if (now.down && !was.down) gmMove(1); if (now.up && !was.up) gmMove(-1); if (now.go && !was.go) gmPick(); if (now.back && !was.back) gmBack(); }
