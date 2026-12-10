/* ---------- blocking: the screenplay sets the marks, the Mark Editor fine-tunes them ----------
   Every explicit move in a scene ("Walter walks to the refrigerator", "approaches the window", "moves beside Henry", "crosses to
   the front door", "stands at C3", "steps inside") is a MARK: one actor, one scene occurrence, one line of the script, and where
   they end up. The first time a mark plays it is placed where the line says; from then on it plays wherever the mark is. A move
   the script only hints at ("Walter looks toward the refrigerator") asks first: Create new mark? Yes / No, and the answer is kept.
   The Mark Editor (in the screenplay editor) shows the live camera on the left, an overhead blocking map on the right and the
   scene's marks on a timeline underneath. Pick a mark, drag the actor on the map: that mark moves, nothing else is added. */
const BLK = { ed: null, sc: null, marks: [], t: 0, sel: -1, play: false, grid: true, drag: null };
const blkAll = () => S.blocking || {};
function blkScene(sk) { return blkAll()[sk] || { marks: {}, implied: {} }; }
function blkSave(sk, fn) { const all = Object.assign({}, blkAll()), sc = JSON.parse(JSON.stringify(all[sk] || { marks: {}, implied: {} })); fn(sc); all[sk] = sc; setS('blocking', all, true); }
const blkKey = (actor, sentence, n) => actor + '|' + sentence.trim() + '|' + n;
function blkName(who) { const n = scNum(who), c = scriptCast(), nm = Object.keys(c).find(k => c[k] === n); return nm || '#' + n; }
const BLK_MOVE = ['walk', 'place', 'enter'];
/* every move in one parsed sentence gets its mark key; a hinted move asks once */
function blkTag(beats, sentence, sk) { const counts = {};
  for (let gi = 0; gi < beats.length; gi++) for (let si = 0; si < beats[gi].length; si++) { const st = beats[gi][si]; if (!st.who || st.who.ghost) continue; const nm = blkName(st.who);
    if (BLK_MOVE.includes(st.do) && !(st.tg && st.tg.room)) { const n = (counts[nm] = (counts[nm] || 0) + 1) - 1; st.mk = { sk, key: blkKey(nm, sentence, n), actor: nm }; }
    else if (st.do === 'face' && st.tg && st.tg.at && /^\s*(?:\d+|he|she|they)?\s*(looks?|glances?|stares?|gazes?|peers?|turns?)\s+(toward|towards|at|over at|to)\b/i.test(st.raw || '')) {
      const key = blkKey(nm, sentence, 'hint'), dec = blkScene(sk).implied[key];
      if (dec === undefined) return { ask: { kind: 'implied', sk, key, actor: nm, who: st.who, text: sentence } };
      if (dec === 'yes') { beats[gi].splice(si, 0, { who: st.who, label: st.label, do: 'walk', tg: { at: null, label: 'their mark' }, mk: { sk, key, actor: nm } }); si++; } } }
  return null; }
/* playing: a mark that exists decides where they go; a new one is written down where they arrive */
{ const st0 = scStart; scStart = function (a) { const m = a.mk ? blkScene(a.mk.sk).marks[a.mk.key] : null;
    if (m && a.do === 'walk') { a.tg = { at: [m.X, m.Z, m.dir], label: (a.tg && a.tg.label && a.tg.at ? a.tg.label : 'their mark') }; }
    if (a.do === 'walk' && a.tg && a.tg.at === null) { a.done = true; a.mkDone = true; return; }   /* a hinted mark not yet moved: stays put */
    st0(a);
    if (m && a.do === 'enter') { a.p = [m.X, m.Z, m.dir]; }
    if (m && a.do === 'place') { scSet(a.who, m.X, m.Z, m.dir, false); } }; }
{ const tk = scTick; scTick = function (dt) { const S0 = SCENE.run, acts = S0 ? S0.act.slice() : []; tk(dt);
    for (const a of acts) if (a.done && a.mk && !a.mkSaved) { a.mkSaved = true; const sc = blkScene(a.mk.sk); if (sc.marks[a.mk.key]) continue; const o = scGet(a.who); if (!o) continue;
      blkSave(a.mk.sk, s2 => { s2.marks[a.mk.key] = { X: o.X, Z: o.Z, dir: o.dir, room: scRoomOf(a.who), auto: true }; }); } }; }
/* the question for a hinted move */
{ const box = scriptAskBox; scriptAskBox = function (q) { if (!q || q.kind !== 'implied') return box(q); box({ kind: 'sound', text: '' });
    const b = document.getElementById('scriptAsk'), o = scGet(q.who); b.innerHTML = '<div style="color:#ffd36a;font-weight:700;letter-spacing:.04em;margin-bottom:4px">CREATE NEW MARK?</div><div style="margin:4px 0;font-style:italic">“' + q.text.replace(/</g, '&lt;') + '”</div><div style="opacity:.75;font-size:12px">This might mean ' + q.actor.charAt(0) + q.actor.slice(1).toLowerCase() + ' moves. Yes makes a mark here (where they stand now) that you can place in the Mark Editor. No leaves the blocking as it is.</div>'
      + '<button class="ba-y" style="margin:8px 6px 0 0;padding:6px 12px;border-radius:6px;cursor:pointer;border:1px solid #e8c25a;background:#5a4718;color:#fff3cf;font-weight:600">Yes, create a mark</button><button class="ba-n" style="margin:8px 6px 0 0;padding:6px 12px;border-radius:6px;cursor:pointer;border:1px solid #4a4339;background:#2b2721;color:#eee">No</button>';
    b.querySelector('.ba-y').onclick = () => { blkSave(q.sk, s2 => { s2.implied[q.key] = 'yes'; s2.marks[q.key] = { X: o.X, Z: o.Z, dir: o.dir, room: scRoomOf(q.who), hint: true }; }); scLine('New mark for ' + q.actor + ' (place it in the Mark Editor)', 'ok'); scriptResume(false); };
    b.querySelector('.ba-n').onclick = () => { blkSave(q.sk, s2 => { s2.implied[q.key] = 'no'; }); scLine('No mark: blocking unchanged', 'ok'); scriptResume(false); }; }; }
/* ---------- reading a scene's blocking without playing it ---------- */
function blkScenes(text) { const els = scriptRead(text), out = []; let cur = { sk: '0|', head: 'Opening (before any scene heading)', els: [] }, n = 0;
  for (const el of els) { if (el.k === 'head') { if (cur.els.length || cur.el) out.push(cur); cur = { sk: (++n) + '|' + el.t, head: n + '. ' + el.t, el, els: [] }; continue; } cur.els.push(el); }
  if (cur.els.length || cur.el) out.push(cur); return out.filter(s => s.els.some(e => e.k === 'act')); }
function blkRoomFor(scene) { if (!scene.el) return RE.room; const loc = scene.el.t.replace(/^(INT|EXT|INT\.?\s*\/\s*EXT|EXT\.?\s*\/\s*INT|I\/E|EST)[.\s]+/i, '').split(/\s+[-–—]\s+/).filter(p => !/^(DAY|NIGHT|MORNING|AFTERNOON|EVENING|DUSK|DAWN|LATER|MOMENTS LATER|CONTINUOUS|SAME|SUNSET|SUNRISE|MIDNIGHT|NOON)$/.test(p.trim()));
  for (let k = loc.length; k >= 1; k--) { const r = scriptRoomFor(loc.slice(k - 1).join(' - ')) || scriptRoomFor(loc.slice(0, k).join(' - ')); if (r) return r; } return (S.scriptRooms || {})[loc.join(' - ')] || RE.room; }
/* the marks of one scene, in order, each with where it comes from and where it lands */
function blkBuild(scene) { const marks = [], pos = new Map(), saved = blkScene(scene.sk).marks, lines = (SCENE.el ? SCENE.el.querySelector('.sc-t').value : '').split('\n');
  const posOf = (who) => { if (!pos.has(who)) { const o = scGet(who); pos.set(who, [o.X, o.Z, o.dir]); } return pos.get(who); };
  SCRIPT.last = [];
  for (const el of scene.els) { if (el.k !== 'act') continue; for (const nm of scriptNamesKnownIn(el.t)) scriptBring(scriptCast()[nm]);
    const P = scParse(scriptNames(el.t)), counts = {}, li = lines.findIndex(l => l.includes(el.t.slice(0, 24)));
    for (const g of P.beats) for (const st of g) { if (!st.who || st.who.ghost) continue; const nm = blkName(st.who);
      const hint = st.do === 'face' && st.tg && st.tg.at && /^\s*(?:\d+|he|she|they)?\s*(looks?|glances?|stares?|gazes?|peers?|turns?)\s+(toward|towards|at|over at|to)\b/i.test(st.raw || '');
      let key = null; if (BLK_MOVE.includes(st.do) && !(st.tg && st.tg.room)) { const n = (counts[nm] = (counts[nm] || 0) + 1) - 1; key = blkKey(nm, el.t, n); } else if (hint && blkScene(scene.sk).implied[blkKey(nm, el.t, 'hint')] === 'yes') key = blkKey(nm, el.t, 'hint');
      if (!key) continue; const from = posOf(st.who).slice(), m = saved[key]; let to = m ? [m.X, m.Z, m.dir] : null, unplaced = false;
      if (!to && st.tg && st.tg.at) to = st.tg.fc ? scSpots()[from[0] >= 0 ? 'forward right' : 'forward left'] : st.tg.at;
      if (!to && st.tg && st.tg.who) { const q = posOf(st.tg.who), dx = from[0] - q[0], dz = from[1] - q[1], L = Math.hypot(dx, dz) || 1; to = [q[0] + dx / L * .75, q[1] + dz / L * .75]; }
      if (!to && st.do === 'enter') { const sp = scSpots(), d = sp.door || sp['back center'], c = sp.center; to = d && c ? [d[0] + (c[0] - d[0]) * .35, d[1] + (c[1] - d[1]) * .35] : null; }
      if (!to) { to = from.slice(); unplaced = true; }
      const dir = to[2] != null ? to[2] : Math.atan2(to[1] - from[1], to[0] - from[0]) || from[2];
      marks.push({ key, who: st.who, actor: nm, num: scNum(st.who), text: el.t, line: li, kind: st.do === 'place' ? 'starts at' : hint ? 'hinted move' : st.do === 'enter' ? 'comes in' : 'moves to', from, X: to[0], Z: to[1], dir, saved: !!m, edited: !!(m && m.edited), unplaced: unplaced && !m });
      pos.set(st.who, [to[0], to[1], dir]); } }
  return marks; }
/* ---------- the Mark Editor ---------- */
function blkOpen() { if (!RE.on) { scLine('Open the Mark Editor in an apartment: the scenes are blocked in its rooms.', 'bad'); return; } const text = SCENE.el.querySelector('.sc-t').value, scenes = blkScenes(text);
  if (!scenes.length) { scLine('No moves to block yet: write the scene first (Walter stands at C3, Walter walks to the window…).', 'bad'); return; }
  let d = document.getElementById('markEd'); if (!d) { d = document.createElement('div'); d.id = 'markEd'; d.className = 're-keep'; document.body.appendChild(d);
    d.style.cssText = 'position:fixed;inset:0;z-index:85;background:#14100c;color:#efe6da;font:14px/1.4 system-ui,sans-serif;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:8px;padding:10px';
    d.innerHTML = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="color:#ffd36a;letter-spacing:.05em">MARK EDITOR</b><select class="me-scene" style="max-width:min(420px,60vw);background:#0d0c0b;color:#eee;border:1px solid #3a352d;border-radius:6px;padding:5px"></select><label><input type="checkbox" class="me-grid" checked> A1–E5 grid</label><span class="me-msg" style="opacity:.75;font-size:12px;flex:1"></span><button class="me-x" style="background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:6px;padding:6px 12px;cursor:pointer">Close</button></div>'
      + '<div class="me-views" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;min-height:0"><div style="position:relative;background:#000;border-radius:8px;overflow:hidden;min-height:0"><canvas class="me-cam" style="position:absolute;inset:0;width:100%;height:100%"></canvas><span style="position:absolute;left:8px;top:6px;font-size:11px;opacity:.7">CAMERA</span></div>'
      + '<div style="position:relative;background:#211a14;border-radius:8px;overflow:hidden;min-height:0"><canvas class="me-map" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab"></canvas><span style="position:absolute;left:8px;top:6px;font-size:11px;opacity:.7">BLOCKING MAP: drag an actor to move their mark</span></div></div>'
      + '<div style="background:#1d1712;border-radius:8px;padding:8px"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="me-prev">⏮ Prev mark</button><button class="me-play">▶ Play</button><button class="me-next">Next mark ⏭</button><input class="me-scrub" type="range" min="0" max="1" step="0.01" value="0" style="flex:1;min-width:140px;accent-color:#e3a72f"><button class="me-rl" title="Turn the actor at this mark">⟲</button><button class="me-rr" title="Turn the actor at this mark">⟳</button><button class="me-reset" title="Put this mark back where the script places it">Reset mark</button><button class="me-line">Show in script</button></div>'
      + '<div class="me-tl" style="display:flex;gap:6px;overflow-x:auto;padding:8px 0 2px"></div><div class="me-cur" style="font-size:13px;opacity:.9;min-height:18px"></div></div>';
    d.querySelectorAll('button').forEach(b => { if (!b.className.includes('me-x')) b.style.cssText += ';background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:6px;padding:6px 10px;cursor:pointer;min-height:36px'; });
    d.querySelector('.me-x').onclick = blkClose; d.querySelector('.me-grid').onchange = e => { BLK.grid = e.target.checked; };
    d.querySelector('.me-prev').onclick = () => blkSelect(Math.max(0, (BLK.sel < 0 ? Math.ceil(BLK.t) : BLK.sel) - 1)); d.querySelector('.me-next').onclick = () => blkSelect(Math.min(BLK.marks.length - 1, BLK.sel + 1));
    d.querySelector('.me-play').onclick = () => { BLK.play = !BLK.play; if (BLK.play && BLK.t >= BLK.marks.length) BLK.t = 0; d.querySelector('.me-play').textContent = BLK.play ? '❚❚ Pause' : '▶ Play'; };
    d.querySelector('.me-scrub').oninput = e => { BLK.play = false; d.querySelector('.me-play').textContent = '▶ Play'; BLK.t = +e.target.value; BLK.sel = BLK.t > 0 ? Math.min(BLK.marks.length - 1, Math.ceil(BLK.t) - 1) : -1; blkApply(); blkTimeline(); };
    d.querySelector('.me-rl').onclick = () => blkTurn(-Math.PI / 4); d.querySelector('.me-rr').onclick = () => blkTurn(Math.PI / 4);
    d.querySelector('.me-reset').onclick = () => { const m = BLK.marks[BLK.sel]; if (!m) return; blkSave(BLK.sc.sk, s2 => { delete s2.marks[m.key]; }); blkLoadScene(BLK.sc, BLK.sel); blkMsg('Mark put back where the script places it'); };
    d.querySelector('.me-line').onclick = () => { const m = BLK.marks[BLK.sel]; if (!m || m.line < 0) return; blkClose(); const T = SCENE.el.querySelector('.sc-t'), L = T.value.split('\n'); let a = 0; for (let i = 0; i < m.line; i++) a += L[i].length + 1; T.focus(); T.setSelectionRange(a, a + L[m.line].length); T.scrollTop = Math.max(0, m.line * 20 - 60); };
    d.querySelector('.me-scene').onchange = e => blkLoadScene(BLK.scenes[+e.target.value], -1);
    blkMapEvents(d.querySelector('.me-map')); }
  BLK.ed = d; d.style.display = 'grid'; BLK.scenes = scenes; const sel = d.querySelector('.me-scene'); sel.innerHTML = scenes.map((s, i) => '<option value="' + i + '">' + s.head.replace(/</g, '&lt;') + '</option>').join('');
  const keep = scenes.findIndex(s => BLK.sc && s.sk === BLK.sc.sk); sel.value = Math.max(0, keep); blkLoadScene(scenes[Math.max(0, keep)], -1); blkLoop(); }
function blkClose() { if (BLK.ed) BLK.ed.style.display = 'none'; BLK.play = false; for (const m of BLK.marks) { if (m.who === 'me') RE.walk = false; else m.who.walk = false; } }
function blkMsg(t) { const e = BLK.ed && BLK.ed.querySelector('.me-msg'); if (e) e.textContent = t; }
function blkLoadScene(sc, selIdx) { BLK.sc = sc; const room = blkRoomFor(sc); if (room !== RE.room) scriptMoveCast(room);
  if (SCENE.start && SCENE.start.room === RE.room) scToStart();   /* everyone from where the scene starts */
  BLK.start = new Map(); BLK.marks = blkBuild(sc); for (const m of BLK.marks) if (!BLK.start.has(m.who)) BLK.start.set(m.who, m.from.slice());
  BLK.ed.querySelector('.me-scrub').max = Math.max(1, BLK.marks.length); BLK.sel = selIdx; BLK.t = selIdx >= 0 ? selIdx + 1 : 0; BLK.ed.querySelector('.me-scrub').value = BLK.t;
  blkMsg(BLK.marks.length ? BLK.marks.length + ' marks in this scene' + (BLK.marks.some(m => m.unplaced) ? ' · some aren’t placed yet: select them and drag the actor where they go' : '') : 'No moves in this scene: write lines like “Walter stands at C3” or “Walter walks to the window”.'); blkApply(); blkTimeline(); }
function blkSelect(i) { if (!BLK.marks[i]) return; BLK.play = false; BLK.ed.querySelector('.me-play').textContent = '▶ Play'; BLK.sel = i; BLK.t = i + 1; BLK.ed.querySelector('.me-scrub').value = BLK.t; blkApply(); blkTimeline(); }
function blkTimeline() { const tl = BLK.ed.querySelector('.me-tl'); tl.innerHTML = BLK.marks.map((m, i) => '<button data-i="' + i + '" style="flex:none;text-align:left;max-width:240px;padding:6px 9px;border-radius:8px;cursor:pointer;border:1px solid ' + (i === BLK.sel ? '#ffd36a;background:#4a3a14' : '#3a2d22;background:#261d16') + ';color:#efe6da"><b style="color:#ffd400">' + m.num + '</b> ' + m.actor.replace(/</g, '&lt;') + ' <span style="opacity:.7">' + m.kind + (m.edited ? ' ✎' : '') + (m.unplaced ? ' (not placed)' : '') + '</span><div style="font-size:11px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + m.text.replace(/</g, '&lt;') + '</div></button>').join('');
  tl.querySelectorAll('button').forEach(b => b.onclick = () => blkSelect(+b.dataset.i)); const cb = tl.querySelector('[data-i="' + BLK.sel + '"]'); if (cb) cb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const m = BLK.marks[BLK.sel]; BLK.ed.querySelector('.me-cur').textContent = m ? (m.line >= 0 ? 'Line ' + (m.line + 1) + ': ' : '') + m.text + '  ·  ' + m.actor + ' ' + m.kind + (m.edited ? ' (adjusted by you)' : '') : 'Pick a mark, or press Play to watch the blocking.'; }
/* the scene at timeline position t: every mark before it reached, the current one part-way */
function blkApply() { const t = BLK.t, cur = new Map(); for (const [w, p] of BLK.start) cur.set(w, p.slice());
  BLK.marks.forEach((m, i) => { if (i + 1 <= t) cur.set(m.who, [m.X, m.Z, m.dir]); else if (i < t) { const f = t - i; cur.set(m.who, [m.from[0] + (m.X - m.from[0]) * f, m.from[1] + (m.Z - m.from[1]) * f, Math.atan2(m.Z - m.from[1], m.X - m.from[0]) || m.dir, true]); } });
  for (const [w, p] of cur) { if (w !== 'me' && w.room !== RE.room) w.room = RE.room; scSet(w, p[0], p[1], p[2], !!p[3]); if (w !== 'me') w.sdir = p[2]; } }
function blkTurn(da) { const m = BLK.marks[BLK.sel]; if (!m) return; m.dir = (m.dir || 0) + da; blkCommit(m); blkApply(); }
function blkCommit(m) { m.edited = true; m.unplaced = false; blkSave(BLK.sc.sk, s2 => { s2.marks[m.key] = { X: m.X, Z: m.Z, dir: m.dir, room: RE.room, edited: true }; });
  /* the next mark of the same actor now starts from here */ const i = BLK.marks.indexOf(m), nx = BLK.marks.slice(i + 1).find(o => o.who === m.who); if (nx) nx.from = [m.X, m.Z, m.dir]; blkTimeline(); }
/* ---------- the overhead map: the floor seen from above and a little behind the camera ---------- */
function blkView(cv) { const R = RE_ROOMS[RE.room], F = scFloorSamples(R, R.H ? R.H + reExit() - 40 : 1e9), W = cv.clientWidth, H = cv.clientHeight; if (!F.length) return null;
  const xs = F.map(q => q.X), zs = F.map(q => q.Z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), pad = 36;
  const sc = Math.min((W - pad * 2) / ((x1 - x0) || 1), (H - pad * 2) / ((z1 - z0) || 1)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, warp = (Z) => .82 + .18 * (z1 - Z) / ((z1 - z0) || 1);   /* the far side drawn a little narrower */
  const to = (X, Z) => [W / 2 + (X - cx) * sc * warp(Z), H / 2 - (Z - cz) * sc]; const from = (x, y) => { const Z = cz - (y - H / 2) / sc; return [cx + (x - W / 2) / (sc * warp(Z)), Z]; };
  const ck = RE.room + '|' + (R.H ? R.H + reExit() : 0); if (!BLK.tiles || BLK.tiles.k !== ck) { const T = [], st = .14, vCut = R.H ? R.H + reExit() - 40 : 1e9; for (let Z = z0; Z <= z1; Z += st) for (let X = x0; X <= x1; X += st) { const [u, v] = reToPic(R, X, Z); if (v < vCut && reOK(R, u, v)) T.push({ X, Z }); } BLK.tiles = { k: ck, T, st }; }
  return { R, F: BLK.tiles.T, W, H, sc, to, from, step: BLK.tiles.st * sc + 1 }; }
function blkDraw() { const d = BLK.ed; if (!d || d.style.display === 'none') return false;
  /* the camera, as it looks right now */ const cam = d.querySelector('.me-cam'), src = document.getElementById('reCv'); if (src) { const dpr = Math.min(2, devicePixelRatio || 1), w = cam.clientWidth * dpr, h = cam.clientHeight * dpr; if (cam.width !== w || cam.height !== h) { cam.width = w; cam.height = h; }
    const g = cam.getContext('2d'), s = Math.min(w / src.width, h / src.height); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(src, (w - src.width * s) / 2, (h - src.height * s) / 2, src.width * s, src.height * s); }
  const cv = d.querySelector('.me-map'), dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== cv.clientWidth * dpr || cv.height !== cv.clientHeight * dpr) { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.clientWidth, cv.clientHeight); const V = blkView(cv); if (!V) return true; BLK.view = V;
  g.fillStyle = '#5d4632'; for (const q of V.F) { const [x, y] = V.to(q.X, q.Z); g.fillRect(x - V.step / 2, y - V.step / 2, V.step * 1.05, V.step); }   /* the floor */
  const sp = scSpots(); g.fillStyle = '#c9b18c'; g.font = '11px system-ui'; g.textAlign = 'center'; for (const [k, p] of Object.entries(sp)) if (/door$|^door$|window|lamp|tub/.test(k) && !/ door$/.test(k)) { const [x, y] = V.to(p[0], p[1]); g.fillText(k, x, y + 14); g.fillRect(x - 3, y - 3, 6, 6); }
  { const [x, y] = V.to((Math.min(...V.F.map(q => q.X)) + Math.max(...V.F.map(q => q.X))) / 2, Math.min(...V.F.map(q => q.Z))); g.fillStyle = '#8a7a66'; g.fillText('▼ camera this way', x, Math.min(V.H - 6, y + 26)); }
  if (BLK.grid) { const G = scGrid(V.R); g.font = '600 10px system-ui'; for (const k in G) if (/^[a-e][1-5]$/.test(k)) { const [x, y] = V.to(G[k][0], G[k][1]); g.fillStyle = 'rgba(255,212,0,.16)'; g.beginPath(); g.arc(x, y, 9, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,230,150,.6)'; g.fillText(k.toUpperCase(), x, y + 3.5); } }
  /* paths and marks */ const arrow = (a, b, sel) => { const [x1, y1] = V.to(a[0], a[1]), [x2, y2] = V.to(b[0], b[1]), L = Math.hypot(x2 - x1, y2 - y1); if (L < 6) return; const ux = (x2 - x1) / L, uy = (y2 - y1) / L; g.strokeStyle = g.fillStyle = sel ? '#ffd400' : 'rgba(255,212,0,.5)'; g.lineWidth = sel ? 3 : 1.6; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - ux * 8, y2 - uy * 8); g.stroke(); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - ux * 10 - uy * 5, y2 - uy * 10 + ux * 5); g.lineTo(x2 - ux * 10 + uy * 5, y2 - uy * 10 - ux * 5); g.fill(); };
  BLK.marks.forEach((m, i) => { arrow(m.from, [m.X, m.Z], i === BLK.sel); const [x, y] = V.to(m.X, m.Z); g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = i === BLK.sel ? '#ffd400' : m.unplaced ? '#ff9d4d' : '#d6b23a'; g.fillRect(-4.5, -4.5, 9, 9); if (i === BLK.sel) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(-7, -7, 14, 14); } g.restore(); });
  /* the actors where they stand at this moment */ for (const c of scCast()) { if (c.id !== 'me' && c.id.room !== RE.room) continue; const o = scGet(c.id), [x, y] = V.to(o.X, o.Z), n = scNum(c.id), selA = BLK.marks[BLK.sel] && BLK.marks[BLK.sel].who === c.id;
    g.fillStyle = selA ? '#ffd400' : '#e9e0d2'; g.beginPath(); g.arc(x, y, 11, 0, 6.3); g.fill(); g.strokeStyle = '#1a1410'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(o.dir) * 15 * V.sc / Math.abs(V.sc), y - Math.sin(o.dir) * 15); g.stroke(); g.fillStyle = '#1a1410'; g.font = '700 11px system-ui'; g.fillText(String(n), x, y + 4); }
  return true; }
function blkLoop() { if (BLK.looping) return; BLK.looping = true; let last = performance.now(); const f = () => { const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (BLK.play && BLK.marks.length) { BLK.t = Math.min(BLK.marks.length, BLK.t + dt / 1.4); BLK.ed.querySelector('.me-scrub').value = BLK.t; const s2 = Math.min(BLK.marks.length - 1, Math.ceil(BLK.t) - 1); if (s2 !== BLK.sel) { BLK.sel = s2; blkTimeline(); } blkApply(); if (BLK.t >= BLK.marks.length) { BLK.play = false; BLK.ed.querySelector('.me-play').textContent = '▶ Play'; blkApply(); } }
    if (blkDraw()) requestAnimationFrame(f); else BLK.looping = false; }; requestAnimationFrame(f); }
/* dragging on the map edits the mark the actor is on: the selected one if it's theirs, otherwise the last one they reached */
function blkMapEvents(cv) { cv.addEventListener('pointerdown', e => { const V = BLK.view; if (!V) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let hit = null, bd = 22;
    for (const c of scCast()) { if (c.id !== 'me' && c.id.room !== RE.room) continue; const o = scGet(c.id), [x, y] = V.to(o.X, o.Z), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; hit = c.id; } }
    if (!hit) { const mi = BLK.marks.findIndex(m => { const [x, y] = V.to(m.X, m.Z); return Math.hypot(x - px, y - py) < 12; }); if (mi >= 0) blkSelect(mi); return; }
    let mi = BLK.sel >= 0 && BLK.marks[BLK.sel].who === hit ? BLK.sel : -1; if (mi < 0) for (let i = Math.min(BLK.marks.length, Math.floor(BLK.t)) - 1; i >= 0; i--) if (BLK.marks[i].who === hit) { mi = i; break; }
    if (mi < 0) { blkMsg(blkName(hit) + ' has no mark at this point of the scene. Their marks come from the script (e.g. “' + blkName(hit) + ' stands at C3”).'); return; }
    if (mi !== BLK.sel) blkSelect(mi); BLK.drag = { m: BLK.marks[mi] }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; blkMsg('Moving the mark: ' + BLK.drag.m.actor + ' ' + BLK.drag.m.kind); });
  cv.addEventListener('pointermove', e => { if (!BLK.drag) return; const V = BLK.view, r = cv.getBoundingClientRect(), [X, Z] = V.from(e.clientX - r.left, e.clientY - r.top), R = V.R, [u, v] = reToPic(R, X, Z); if (!reOK(R, u, v)) return; const m = BLK.drag.m; m.X = X; m.Z = Z; m.moved = true; blkApply(); });
  const up = () => { if (!BLK.drag) return; const m = BLK.drag.m; BLK.drag = null; cv.style.cursor = 'grab'; if (m.moved) { m.moved = false; blkCommit(m); blkMsg('Mark moved. It plays here from now on; no other mark changed.'); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
/* the button, in the scene editor */
{ const ed = scEditor; scEditor = function (show) { const r = ed(show), d = SCENE.el; if (d && !d.querySelector('.sc-marked')) { const run = d.querySelector('.sc-run'), b = document.createElement('button'); b.className = 'sc-marked'; b.textContent = 'Mark Editor'; b.style.cssText = 'background:#5a4718;color:#fff3cf;border:1px solid #e8c25a;border-radius:5px;padding:4px 10px;cursor:pointer;font-weight:600';
    b.onclick = blkOpen; run.parentNode.appendChild(b); } return r; }; }
