/* ---------- manual mode: you perform the scene, one actor at a time ----------
   The script plays its dialogue (voices + subtitles), lightning and title cards, and nothing else: action lines don't move anyone,
   nothing asks about places, the marked spots aren't drawn. You pick who you're playing (R1 / ] or the Perform tab), put them where
   they start and face them, and press Record. Everyone else is greyed out and out of your hands. When the scene ends (or you stop)
   Save performance keeps the take. Pick the next actor and record again: every saved take plays along, greyed, while you act.
   Takes are timed to the script itself (which beat, how far into it), so a line spoken a little slower doesn't knock them out of step. */
const PERF = { active: false, rec: false, sel: null, selN: 0, frames: [], bi: -1, bt: 0, lastT: -1, play: {}, hold: [], pend: null, cue: '', t0: 0, lastSel: null, lastSit: 0, lastAct: null, lastRoom: null, hud: null };
const perfOn = () => !!S.sceneManual;
const r2 = (x) => Math.round(x * 100) / 100;
function perfText() { return SCENE.el ? SCENE.el.querySelector('.sc-t').value : (S.sceneText || ''); }
function perfKey() { const t = perfText().split('\n').map(s => s.trim()).find(Boolean) || '(empty)'; return (typeof RE !== 'undefined' && RE.room ? scApt(RE.room) : 'a1') + '|' + t.slice(0, 80); }
function perfTakes() { return (S.perfTakes || {})[perfKey()] || {}; }
function perfSaveTake(n, take) { const all = Object.assign({}, S.perfTakes || {}), k = perfKey(); all[k] = Object.assign({}, all[k] || {}); if (take) all[k][n] = take; else delete all[k][n]; if (!Object.keys(all[k]).length) delete all[k]; setS('perfTakes', all, true); }
function perfSelId() { return SCTL.q && (RE.mates || []).includes(SCTL.q) && SCTL.q.room === RE.room ? SCTL.q : 'me'; }
function perfActor(n) { if (n === scNum('me')) return 'me'; return (RE.mates || []).find(q => scNum(q) === n && scSameApt(q.room, RE.room)) || null; }
function perfName(id) { const n = scNum(id), c = typeof scriptCast === 'function' ? scriptCast() : {}, nm = Object.keys(c).find(k => c[k] === n); return n + (nm ? ' ' + nm : id === 'me' ? ' (him)' : ' ' + (G6_NAMES[n - 2] || '')); }
function perfPut(id, X, Z, dir, walk, room) { if (id === 'me') { if (room && room !== RE.room && RE_ROOMS[room]) { rePlace(room, reToPic(RE_ROOMS[room], X, Z).slice(0, 2), dir * 180 / Math.PI); SCAM.tz = 1; SCAM.follow = null; } RE.X = X; RE.Z = Z; RE.dir = dir; RE.walk = !!walk; if (FOOT.me) FOOT.me.walk = !!walk; }
  else { id.X = X; id.Z = Z; id.dir = id.sdir = dir; id.walk = !!walk; if (room) id.room = room; } }
/* everyone with a saved take goes to where that take starts */
function perfStage(skip) { if (!RE.on) return; const T = perfTakes();
  for (const n in T) { const tk = T[n]; let id = perfActor(+n); if (!id && typeof scriptBring === 'function') id = scriptBring(+n); if (!id || (skip && id === skip)) continue; const f = tk.f[0]; if (!f) continue;
    perfPut(id, f[2], f[3], f[4], false, id === 'me' ? (tk.room || null) : (tk.room || RE.room));
    if (id === 'me' && FOOT.me && FOOT.me.animS) { const A = FOOT.me.animS; A.sit = 0; A.sf = 0; A.act = null; } } }
/* ---------- recording and playing ---------- */
function perfGo(rec) { if (!RE.on) { scLine('Go into an apartment first.', 'bad'); return; } const text = perfText(); if (!text.trim()) { scLine('Write or load the scene first.', 'bad'); return; }
  if (SCENE.run) scStop('Stopped'); PERF.pend = null; setS('sceneText', text, true);
  PERF.sel = rec ? perfSelId() : null; PERF.selN = rec ? scNum(PERF.sel) : 0; perfStage(PERF.sel);
  const T = perfTakes(); PERF.play = {}; for (const n in T) if (+n !== PERF.selN) PERF.play[n] = { i: 0, room: T[n].room || null };
  PERF.hold = scCast().map(c => c.id).filter(id => id !== PERF.sel && !T[scNum(id)]).map(id => { const o = scGet(id); return [id, o.X, o.Z, o.dir]; });
  PERF.frames = []; PERF.bi = -1; PERF.bt = 0; PERF.lastT = -1; PERF.cue = ''; PERF.t0 = performance.now(); PERF.lastSit = 0; PERF.lastAct = null; PERF.lastRoom = null;
  if (rec) { const o = scGet(PERF.sel); PERF.startRoom = PERF.sel === 'me' ? RE.room : PERF.sel.room; PERF.frames.push([0, 0, r2(o.X), r2(o.Z), r2(o.dir), 0, 0, 0]); }
  PERF.rec = !!rec; PERF.active = true; PERF.starting = true; try { scRun(text); } finally { PERF.starting = false; }
  if (!SCENE.run) { PERF.active = PERF.rec = false; return; }
  if (SCENE.el && SCENE.el.style.display !== 'none') { PERF.edWas = true; scEditor(false); } else PERF.edWas = false; perfHud(); }
function perfEnd() { if (!PERF.active) return; const wasRec = PERF.rec; PERF.active = PERF.rec = false; PERF.cue = '';
  if (wasRec && PERF.frames.length > 1) { const last = PERF.frames[PERF.frames.length - 1]; PERF.pend = { n: PERF.selN, take: { f: PERF.frames, room: PERF.startRoom, len: r2((performance.now() - PERF.t0) / 1000) } }; }
  perfHud(); }
function perfSavePend() { const p = PERF.pend; if (!p) return; perfSaveTake(p.n, p.take); PERF.pend = null; scLine('Saved ' + perfName(perfActor(p.n) || 'me') + '\'s performance', 'ok'); perfStage(null); perfList(); perfHud(); perfEdBack(); }
function perfDiscard() { const p = PERF.pend; PERF.pend = null; if (p) { const id = perfActor(p.n), f = p.take.f[0]; if (id && f) perfPut(id, f[2], f[3], f[4], false, id === 'me' ? p.take.room : null); } perfStage(perfSelId()); perfHud(); perfEdBack(); }
/* the script, read for a performance: only the lines, the weather, the titles and the fades */
{ const ss = scriptSteps; scriptSteps = function (el) { if (!PERF.active) return ss(el);
    if (el.k === 'head') { SCRIPT.sceneNo = (SCRIPT.sceneNo || 0) + 1; return { steps: [[fx(() => { SCRIPT.head = SCRIPT.sceneNo + '. ' + el.t; scriptTime(el.t); SCRIPT.dark = false; return .3; }, 'Scene')]], log: 'Scene: ' + el.t }; }
    if (el.k === 'cam') return { steps: [] };
    if (el.k === 'paren') { const r = ss(el); return { steps: r.ask ? [] : (r.steps || []).map(g => g.filter(s => s.do === 'wait')).filter(g => g.length) }; }
    if (el.k === 'act') { const low = el.t.toLowerCase(); if (/\b(lightning|thunder(clap)?|thunder cracks|a bolt|flash of light)\b|\blights? (go|goes|went|cut|die|dies|shut|come|comes|flick|flicks|snap|snaps)\b|\bgoes dark\b|\bpower (cuts|goes) out/.test(low)) { const r = ss(el); if (!r.ask) return r; }
      return { steps: [[{ who: 'me', label: '', do: 'cue', text: el.t }]] }; }
    return ss(el); }; }
const PERF_MOVES = ['walk', 'leave', 'away', 'place', 'enter', 'face', 'sit', 'stand', 'jump', 'punch', 'kick', 'flinch'];
const perfReadT = (t) => Math.max(1.5, Math.min(8, String(t).split(/\s+/).length * .38));
{ const st0 = scStart; scStart = function (a) { if (PERF.active && (a.do === 'cue' || PERF_MOVES.includes(a.do))) { const t = a.do === 'cue' ? a.text : (a.raw || (a.label + ' ' + a.do)); a.do = 'cue'; a.dur = perfReadT(t); PERF.cue = t; scLine('  ' + t, 'ok'); return; }
    if (PERF.active && a.do === 'say') { PERF.cue = ''; PERF.line = (a.label ? a.label + ': ' : '') + '“' + a.text + '”'; } return st0(a); }; }
{ const ts = scToStart; scToStart = function () { if (PERF.starting) return; return ts.apply(this, arguments); }; }
{ const sp = scStop; scStop = function (why) { const r = sp(why); perfEnd(); return r; }; }
const PERF_ACTS = { 3: 'flinch', 4: 'kick', 5: 'jump', 6: 'punch' };
function perfEvent(ev, id) { if (id && id !== 'me') return; const m = FOOT.me; if (!m || !heroIsHim(m)) return; const A = heroAS(m); if (ev === 'sit') { if (!A.sit || A.sit === 3) heroSitToggle(m); } else if (ev === 'stand') { if (A.sit) A.sit = 3; } else if (HACT[ev]) { A.act = null; heroAct(m, ev); } }
{ const st = reStep; reStep = function (dt) { st(dt); if (!RE.on) return;
    const S0 = SCENE.run;
    if (!PERF.active) { if (perfOn()) { for (const q of RE.mates || []) if (q.room === RE.room && q.sdir == null) q.sdir = q.dir;   /* nobody turns to watch */
        const sel = perfSelId(); if (sel !== PERF.lastSel) { PERF.lastSel = sel; if (!PERF.pend) perfStage(null); perfHud(); } } return; }
    if (!S0) return;
    if (!S0.paused) { scTick(dt); if (!SCENE.run) return; if (S0.i !== PERF.bi) { PERF.bi = S0.i; PERF.bt = 0; } else PERF.bt += dt; }
    const T = perfTakes(), b = PERF.bi, t = PERF.bt;
    /* the saved takes */
    for (const n in PERF.play) { const tk = T[n], pb = PERF.play[n], id = perfActor(+n); if (!tk || !id) continue; const F = tk.f;
      while (pb.i + 1 < F.length && (F[pb.i + 1][0] < b || (F[pb.i + 1][0] === b && F[pb.i + 1][1] <= t))) { pb.i++; const f = F[pb.i]; if (f[6]) pb.room = f[6]; if (f[7]) perfEvent(f[7], id); }
      const f = F[pb.i], g = F[pb.i + 1]; let X = f[2], Z = f[3], dir = f[4];
      if (g && g[0] === f[0] && g[1] > f[1] && f[0] === b && !g[6]) { const k = Math.max(0, Math.min(1, (t - f[1]) / (g[1] - f[1]))); X += (g[2] - X) * k; Z += (g[3] - Z) * k; let d = g[4] - dir; d = Math.atan2(Math.sin(d), Math.cos(d)); dir += d * k; }
      perfPut(id, X, Z, dir, !!f[5], id === 'me' ? pb.room : (pb.room || null)); if (f[5] === 2) { if (id === 'me') RE.t += dt * .7; else id.t += dt * .7; } }
    /* everyone else holds still */
    for (const [id, X, Z, dir] of PERF.hold) perfPut(id, X, Z, dir, false, null);
    /* the one you're playing */
    if (PERF.rec && !S0.paused) { const id = PERF.sel, o = scGet(id), walk = id === 'me' ? RE.walk : id.walk, prev = PERF.frames[PERF.frames.length - 1]; let ev = 0, room = 0;
      if (id === 'me' && FOOT.me && heroIsHim(FOOT.me)) { const A = heroAS(FOOT.me); if (A.sit === 1 && PERF.lastSit !== 1) ev = 'sit'; else if (A.sit === 3 && PERF.lastSit !== 3) ev = 'stand'; PERF.lastSit = A.sit; if (A.act && A.act !== PERF.lastAct) ev = PERF_ACTS[A.act.k] || ev; PERF.lastAct = A.act; }
      const rm = id === 'me' ? RE.room : id.room; if (rm !== (PERF.lastRoom || PERF.startRoom)) { room = rm; PERF.lastRoom = rm; }
      const run = walk && prev && dt > 0 && Math.hypot(o.X - prev[2], o.Z - prev[3]) / Math.max(dt, (prev[0] === b ? t - prev[1] : t) || dt) > 1.9;
      if (ev || room || b !== prev[0] || t - prev[1] >= .05) PERF.frames.push([b, r2(t), r2(o.X), r2(o.Z), r2(o.dir), walk ? (run ? 2 : 1) : 0, room, ev]); } }; }
/* you can't work the others: his moves only answer when you're playing him */
{ const hp = heroPad; heroPad = function (m) { if (perfOn() && RE.on && perfSelId() !== 'me') { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (gp) HANIM.prev = gp.buttons.map(x => x.pressed); } catch (e) {} return; } return hp(m); }; }
{ const hk = heroKey; heroKey = function (c) { if (perfOn() && RE.on && perfSelId() !== 'me' && ['KeyV', 'Space', 'KeyC', 'KeyT', 'KeyY'].includes(c)) return true; return hk(c); }; }
/* the others are greyed out */
{ const ra = reActor; reActor = function (g, c, R, bg, P) { const grey = perfOn() && !(PERF.active && !PERF.rec) && (() => { const sel = PERF.active ? PERF.sel : perfSelId(); return sel === 'me' ? (RE.mates || []).includes(P) : P !== sel; })();
    if (!grey) return ra(g, c, R, bg, P); g.save(); try { g.filter = 'grayscale(1) brightness(.85)'; } catch (e) {} g.globalAlpha = .5; try { return ra(g, c, R, bg, P); } finally { g.restore(); } }; }
/* ---------- the bar at the top while you perform ---------- */
const perfBtn = (cls, txt, col) => '<button class="' + cls + '" style="padding:5px 12px;border-radius:6px;cursor:pointer;font-weight:600;border:1px solid ' + (col || '#4a4339') + ';background:' + (col ? col + '33' : '#2b2721') + ';color:#f2ead8">' + txt + '</button>';
function perfHud() { let h = PERF.hud; const show = perfOn() && typeof RE !== 'undefined' && RE.on && !RE.map;
  if (!h) { h = PERF.hud = document.createElement('div'); h.className = 're-keep'; h.id = 'perfHud'; h.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:76;max-width:min(640px,94vw);background:rgba(18,15,12,.93);border:1px solid #4a4339;border-radius:9px;padding:8px 12px;color:#f2ead8;font:13px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.55);display:none'; document.body.appendChild(h);
    h.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); const c = b.className;
      if (c === 'pf-rec') perfGo(true); else if (c === 'pf-play') perfGo(false); else if (c === 'pf-stop') scStop('Stopped'); else if (c === 'pf-save') perfSavePend(); else if (c === 'pf-drop') perfDiscard(); else if (c === 'pf-ed') scEditor(true); }); }
  if (!show) { h.style.display = 'none'; return; } h.style.display = 'block'; const sec = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let html;
  if (PERF.active && PERF.rec) { html = '<div style="display:flex;align-items:center;gap:10px"><b style="color:#ff5a4a">● REC</b><span>Playing <b style="color:#ffd400">' + perfName(PERF.sel) + '</b></span><span class="pf-time" style="opacity:.7">' + sec((performance.now() - PERF.t0) / 1000) + '</span><span style="flex:1"></span>' + perfBtn('pf-stop', '■ Stop') + '</div>'; }
  else if (PERF.active) html = '<div style="display:flex;align-items:center;gap:10px"><b style="color:#9fd27a">▶ Playing all takes</b><span style="flex:1"></span>' + perfBtn('pf-stop', '■ Stop') + '</div>';
  else if (PERF.pend) { const nm = perfName(perfActor(PERF.pend.n) || 'me'); html = '<div style="margin-bottom:6px">Take of <b style="color:#ffd400">' + nm + '</b>: ' + sec(PERF.pend.take.len) + (perfTakes()[PERF.pend.n] ? ' <span style="opacity:.7">(replaces the saved one)</span>' : '') + '</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + perfBtn('pf-save', 'Save performance', '#e8c25a') + perfBtn('pf-drop', 'Discard') + '</div>'; }
  else { const sel = perfSelId(), T = perfTakes(), done = Object.keys(T).map(n => perfName(perfActor(+n) || 'me')).join(', ');
    html = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:#ffd36a;letter-spacing:.04em">MANUAL</b><span>You: <b style="color:#ffd400">' + perfName(sel) + '</b> <span style="opacity:.6">(R1 / ] to switch)</span></span><span style="flex:1"></span>' + perfBtn('pf-rec', '● Record', '#ff5a4a') + (done ? perfBtn('pf-play', '▶ Play takes') : '') + perfBtn('pf-ed', 'Editor') + '</div>'
      + '<div style="font-size:12px;opacity:.7;margin-top:4px">' + (T[scNum(sel)] ? 'Has a saved take: Record again to replace it. ' : 'Put them where they start, facing the right way, then Record. ') + (done ? 'Saved: ' + done + '.' : '') + '</div>'; }
  if (PERF.active) { const now = PERF.cue ? '<i>' + PERF.cue.replace(/</g, '&lt;') + '</i>' : (SCENE.sub && SCENE.sub.until > performance.now() && PERF.line ? PERF.line.replace(/</g, '&lt;') : '');
    html += '<div style="font-size:12px;margin-top:4px;min-height:17px;color:#d9cfbd">' + now + '</div>'; }
  if (h._last !== html) { h.innerHTML = html; h._last = html; } }
setInterval(() => { try { perfHud(); } catch (e) {} }, 200);
/* ---------- the Perform tab ---------- */
function perfList() { const d = SCENE.el, L = d && d.querySelector('.pf-list'); if (!L || !RE.on) { if (L) L.innerHTML = '<div style="opacity:.6">Walk into an apartment first.</div>'; return; } const T = perfTakes(), sel = perfSelId();
  d.querySelector('.pf-key').textContent = perfKey().split('|').slice(1).join('|');
  L.innerHTML = scCast().map(c => { const n = scNum(c.id), tk = T[n]; return '<div style="display:flex;align-items:center;gap:8px;padding:3px 0"><button data-n="' + n + '" class="pf-pick" style="min-width:170px;text-align:left;padding:4px 8px;border-radius:5px;cursor:pointer;border:1px solid ' + (c.id === sel ? '#ffd400;background:#4a3f18' : '#4a4339;background:#2b2721') + ';color:#eee">' + (c.id === sel ? '▸ ' : '') + perfName(c.id) + '</button><span style="opacity:.8">' + (tk ? '✓ take saved (' + Math.round(tk.len) + ' s)' : 'no take yet') + '</span>' + (tk ? '<button data-n="' + n + '" class="pf-clr" style="background:none;border:0;color:#c98a7a;cursor:pointer;text-decoration:underline">clear</button>' : '') + '</div>'; }).join(''); }
{ const ed = scEditor; scEditor = function (show) { const r = ed(show); const d = SCENE.el; if (d && !d.querySelector('.sc-tab[data-t="perform"]')) {
      const b = document.createElement('button'); b.className = 'sc-tab'; b.dataset.t = 'perform'; b.textContent = 'Perform'; b.style.cssText = 'background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 10px;cursor:pointer'; d.querySelector('.sc-tab[data-t="thunder"]').after(b);
      const p = document.createElement('div'); p.className = 'sc-pane'; p.dataset.p = 'perform'; p.style.display = 'none';
      p.innerHTML = '<label style="font-weight:600"><input type="checkbox" class="pf-on"> Manual: I move everyone myself</label>'
        + '<div style="font-size:12px;opacity:.7;margin:3px 0 8px">The script only speaks its lines (and plays its lightning, titles and fades) while you act. Action lines don\'t move anyone, nothing asks about places, and the marked spots aren\'t shown.</div>'
        + '<div style="font-size:12px;opacity:.75">Takes for the scene starting <b class="pf-key"></b></div><div class="pf-list" style="margin:4px 0 8px"></div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + perfBtn('pf-rec2', '● Record', '#ff5a4a') + perfBtn('pf-play2', '▶ Play all takes') + perfBtn('pf-clall', 'Clear all takes') + '</div>'
        + '<div style="font-size:12px;opacity:.65;margin-top:8px">Pick who you\'re playing (here, or R1 / ]). The others grey out. Put them where they start and face them, press Record: the scene plays from the top and you move them as it goes. Esc or ■ stops early. Save performance keeps it. Then pick the next actor and Record: the saved takes play along.<br>Takes belong to the scene\'s first line: change that line and it\'s a new set. Add or cut lines and the saved takes may fall out of step: record them again.</div>';
      d.querySelector('.sc-log').before(p);
      b.onclick = () => { d.querySelectorAll('.sc-pane').forEach(x => x.style.display = x === p ? 'block' : 'none'); d.querySelectorAll('.sc-tab').forEach(x => x.style.background = x === b ? '#5a4a2a' : '#2b2721'); SCENE.tab = 'perform'; perfList(); };
      const on = p.querySelector('.pf-on'); on.checked = perfOn(); on.onchange = () => { setS('sceneManual', on.checked, true); scLine(on.checked ? 'Manual: you move everyone. R1 / ] picks who.' : 'Manual off: the script moves people again.', 'ok'); if (on.checked) { PERF.lastSel = null; } perfHud(); };
      p.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; t.blur(); const c = t.className;
        if (c === 'pf-pick') { const n = +t.dataset.n, id = perfActor(n); SCTL.q = id === 'me' ? null : id; if (id && id !== 'me') id.sdir = id.dir; perfList(); }
        else if (c === 'pf-clr') { perfSaveTake(+t.dataset.n, null); scLine('Cleared ' + perfName(perfActor(+t.dataset.n) || 'me') + '\'s take', 'ok'); perfList(); }
        else if (c === 'pf-clall') { if (confirm('Clear every saved take for this scene?')) { const all = Object.assign({}, S.perfTakes || {}); delete all[perfKey()]; setS('perfTakes', all, true); perfList(); } }
        else if (c === 'pf-rec2') { if (!perfOn()) { setS('sceneManual', true, true); on.checked = true; } perfGo(true); }
        else if (c === 'pf-play2') perfGo(false); });
      setInterval(() => { if (SCENE.el.style.display !== 'none' && SCENE.tab === 'perform') { const k = perfSelId() + '|' + JSON.stringify(Object.keys(perfTakes())) + scCast().length; if (p._k !== k) { p._k = k; perfList(); } } }, 400); }
    if (show !== false && SCENE.tab === 'perform') setTimeout(() => { try { document.activeElement && document.activeElement.blur(); } catch (e) {} }, 60); return r; }; }
/* after a take, bring the editor back if it was open */
function perfEdBack() { if (PERF.edWas) { PERF.edWas = false; scEditor(true); } }
{ const pe = perfEnd; perfEnd = function () { const was = PERF.active; pe(); if (was && !PERF.pend) perfEdBack(); }; }
