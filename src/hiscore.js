/* ===== high scores: an arcade leaderboard for every track =====
   Each track (and lap count and direction) keeps its own top ten: initials, driver, truck, total time and best lap, plus the track's lap record.
   Finish a race with a time good enough for the table and you get the classic initials screen: three letters, up and down to change a letter,
   left and right to move (stick or d-pad on a controller, A or Enter to sign, B or Backspace to go back; typing letters works too).
   Beat the best time or the lap record and NEW RECORD! flashes. Saved in the browser between sessions. Switch: raceHiscore */
const HS = { on: false };
const hsKey = R => 'hiscore_' + (RALLY.course ? RALLY.course.id : 'x') + '_' + R.laps + (rallyDir() < 0 ? '_rev' : '');
const hsLoad = R => { const v = store.get(hsKey(R), null); return v && v.list ? v : { list: [], lap: null }; };
function hiscoreStart(R, done) { if (HS.on) return; if (S.raceHiscore === false || R.spectate || !R.laps_t || R.laps_t.length < R.laps) return done();
  const tot = R.laps_t.reduce((a, b) => a + b, 0) + (R.penalty || 0), lap = Math.min(...R.laps_t), tb = hsLoad(R), skin = rtSkinOf(true, 0);
  const fits = tb.list.length < 10 || tot < tb.list[tb.list.length - 1].t, newBest = !tb.list.length || tot < tb.list[0].t, newLap = !tb.lap || lap < tb.lap.t;
  if (!fits && !newLap) { HS.show = { tb, hi: -1, rec: false }; } else HS.entry = { tot, lap, who: (RT_SKINS[skin] || {}).who || '', truck: (RT_SKINS[skin] || {}).name || '', fits, newBest, newLap };
  HS.ini = (store.get('hsLastIni', 'AAA') + 'AAA').slice(0, 3).split(''); HS.pos = 0; HS.R = R; HS.done = done; HS.on = true; HS.t = 0; HS.stage = HS.entry ? 'enter' : 'table';
  if (!HS.cv) { const cv = HS.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:46'; document.body.append(cv);
    cv.addEventListener('pointerdown', e => { e.stopPropagation(); if (HS.stage === 'table' && HS.t > .5) hsEnd(); else if (HS.stage === 'enter') hsKeyIn('Enter'); });
    addEventListener('keydown', e => { if (!HS.on) return; e.preventDefault(); e.stopPropagation(); hsKeyIn(e.key); }, true); }
  for (const id of ['rallyhud', 'rallyboard', 'msg']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
  HS.cv.style.display = ''; HS.last = performance.now(); requestAnimationFrame(hsFrame); }
const HS_ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .!?-';
function hsKeyIn(k) { if (HS.stage === 'table') { if (HS.t > .5) hsEnd(); return; }
  const i = HS_ABC.indexOf(HS.ini[HS.pos]);
  if (k === 'ArrowUp') HS.ini[HS.pos] = HS_ABC[(i + 1) % HS_ABC.length]; else if (k === 'ArrowDown') HS.ini[HS.pos] = HS_ABC[(i - 1 + HS_ABC.length) % HS_ABC.length];
  else if (k === 'ArrowRight') HS.pos = Math.min(2, HS.pos + 1); else if (k === 'ArrowLeft' || k === 'Backspace') HS.pos = Math.max(0, HS.pos - 1);
  else if (k === 'Enter' || k === ' ') { if (HS.pos < 2) HS.pos++; else hsSign(); }
  else if (k.length === 1 && HS_ABC.includes(k.toUpperCase()) && k !== ' ') { HS.ini[HS.pos] = k.toUpperCase(); if (HS.pos < 2) HS.pos++; }
  try { auTone(660, 700, .05, .12 * sv('vol'), 'square'); } catch (e) { } }
function hsSign() { const E = HS.entry, R = HS.R, tb = hsLoad(R), n = HS.ini.join(''); store.set('hsLastIni', n); let hi = -1;
  if (E.fits) { const row = { n, who: E.who, truck: E.truck, t: E.tot, lap: E.lap, d: Date.now() }; tb.list.push(row); tb.list.sort((a, b) => a.t - b.t); tb.list = tb.list.slice(0, 10); hi = tb.list.indexOf(row); }
  if (E.newLap) tb.lap = { n, who: E.who, t: E.lap };
  store.set(hsKey(R), tb); HS.show = { tb, hi, rec: E.newBest || E.newLap, recBest: E.newBest, recLap: E.newLap }; HS.stage = 'table'; HS.t = 0;
  if (HS.show.rec) try { for (let i = 0; i < 4; i++) setTimeout(() => auTone(880 + i * 220, 900 + i * 220, .12, .14 * sv('vol'), 'square'), i * 110); } catch (e) { } }
function hsEnd() { HS.on = false; HS.entry = null; if (HS.cv) HS.cv.style.display = 'none'; for (const id of ['rallyhud', 'rallyboard', 'msg']) { const e = document.getElementById(id); if (e) e.style.visibility = ''; } const d = HS.done; HS.done = null; if (d) d(); }
function hsFrame(now) { if (!HS.on) return; requestAnimationFrame(hsFrame); const dt = Math.min(.05, (now - HS.last) / 1000); HS.last = now; HS.t += dt;
  /* controller: stick or d-pad to change and move (with repeat), A to sign, B to go back */
  { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (gp) { const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const st = { ArrowUp: b(12) || ay < -.6, ArrowDown: b(13) || ay > .6, ArrowLeft: b(14) || ax < -.6, ArrowRight: b(15) || ax > .6, Enter: b(0) || b(9), Backspace: b(1) }; HS.pad = HS.pad || {}; HS.rep = HS.rep || {};
      for (const k in st) { if (st[k] && !HS.pad[k]) { hsKeyIn(k); HS.rep[k] = now + 380; } else if (st[k] && k.startsWith('Arrow') && now > HS.rep[k]) { hsKeyIn(k); HS.rep[k] = now + 110; } HS.pad[k] = st[k]; } } }
  if (HS.stage === 'table' && HS.t > 12) { hsEnd(); return; }
  const cv = HS.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), px = Math.max(2, Math.floor(Math.min(W / 300, H / 170))), t = HS.t;
  const text = (s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px ui-monospace,monospace`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = Math.max(2, size / 7); g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  g.fillStyle = 'rgba(4,6,20,.86)'; g.fillRect(0, 0, W, H);
  /* scanlines, for the arcade */ g.fillStyle = 'rgba(255,255,255,.03)'; for (let y = 0; y < H; y += px * 2) g.fillRect(0, y, W, px);
  const course = RALLY.course ? RALLY.course.name.toUpperCase() : '', lapsT = HS.R.laps + (HS.R.laps === 1 ? ' LAP' : ' LAPS');
  if (HS.stage === 'enter') { const E = HS.entry;
    text(E.newBest ? 'NEW RECORD!' : E.newLap ? 'NEW LAP RECORD!' : 'HIGH SCORE!', W / 2, H * .16 + Math.sin(t * 6) * px * 2, px * 16, ['#ffd23a', '#ff4a4a', '#7ef07a', '#4ad2ff'][Math.floor(t * 6) % 4]);
    text(course + ' · ' + lapsT, W / 2, H * .28, px * 6, '#9fb0ff');
    text('TIME ' + fmtT(E.tot) + '   BEST LAP ' + fmtT(E.lap), W / 2, H * .37, px * 7, '#fff');
    text('ENTER YOUR INITIALS', W / 2, H * .5, px * 6, '#ffd23a');
    for (let i = 0; i < 3; i++) { const x = W / 2 + (i - 1) * px * 26, sel = i === HS.pos, y = H * .64; if (sel && Math.floor(t * 3) % 2 === 0) { g.fillStyle = '#ffd23a'; g.fillRect(x - px * 9, y + px * 11, px * 18, px * 2); }
      text(HS.ini[i], x, y, px * 22, sel ? '#ffd23a' : '#fff'); if (sel) { text('▲', x, y - px * 16, px * 6, 'rgba(255,255,255,.6)'); text('▼', x, y + px * 17, px * 6, 'rgba(255,255,255,.6)'); } }
    text(E.who.toUpperCase() + ' · ' + E.truck.toUpperCase(), W / 2, H * .84, px * 5, '#ccc');
    text('▲▼ letter   ◀▶ move   ENTER / A to sign', W / 2, H * .93, px * 4.5, 'rgba(255,255,255,.55)'); return; }
  /* the table */ const Sh = HS.show, L = Sh.tb.list;
  text(Sh.rec ? (Sh.recBest ? 'NEW RECORD!' : 'NEW LAP RECORD!') : 'HIGH SCORES', W / 2, H * .1 + (Sh.rec ? Math.sin(t * 7) * px * 2 : 0), px * 13, Sh.rec ? ['#ffd23a', '#ff4a4a', '#7ef07a', '#4ad2ff'][Math.floor(t * 6) % 4] : '#ffd23a');
  text(course + ' · ' + lapsT, W / 2, H * .2, px * 5.5, '#9fb0ff');
  const y0 = H * .28, rh = Math.min(px * 10, H * .055), cols = [W * .14, W * .22, W * .38, W * .62, W * .82];
  [['#', 0, 'right'], ['NAME', 1, 'left'], ['DRIVER · TRUCK', 2, 'left'], ['TIME', 3, 'right'], ['BEST LAP', 4, 'right']].forEach(([h, i, al]) => text(h, cols[i], y0, px * 4.5, '#7a86c0', al));
  for (let i = 0; i < 10; i++) { const r = L[i], y = y0 + rh * (i + 1.2), hi = i === Sh.hi, col = hi ? (Math.floor(t * 4) % 2 ? '#ffd23a' : '#fff') : i === 0 ? '#ffe9a0' : '#e8e8f0';
    text(String(i + 1), cols[0], y, px * 5, col, 'right'); if (!r) { text('---', cols[1], y, px * 5, 'rgba(255,255,255,.25)', 'left'); continue; }
    text(r.n, cols[1], y, px * 5, col, 'left'); text((r.who + ' · ' + r.truck).toUpperCase().slice(0, 26), cols[2], y, px * 3.8, col, 'left'); text(fmtT(r.t), cols[3], y, px * 5, col, 'right'); text(fmtT(r.lap), cols[4], y, px * 5, col, 'right'); }
  if (Sh.tb.lap) text('LAP RECORD  ' + fmtT(Sh.tb.lap.t) + '  ' + Sh.tb.lap.n + ' · ' + (Sh.tb.lap.who || '').toUpperCase(), W / 2, y0 + rh * 11.8, px * 5, Sh.recLap ? (Math.floor(t * 4) % 2 ? '#7ef07a' : '#fff') : '#7ef07a');
  text('any key, click or button to carry on', W - px * 4, H - px * 4, px * 4, 'rgba(255,255,255,.5)', 'right'); }
/* the leaderboard for the course picked in the menu, to look at any time (racemenu can call this) */
function hiscoreList(courseId, laps, rev) { const v = store.get('hiscore_' + courseId + '_' + laps + (rev ? '_rev' : ''), null); return v && v.list ? v : { list: [], lap: null }; }
