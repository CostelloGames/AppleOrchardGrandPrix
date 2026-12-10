/* ---------- the animation request list: the screenplay as the artwork checklist ----------
   Whenever a scene (or a whole screenplay) asks someone to do something they have no animation for ("Mike opens the
   refrigerator", "Sarah lights a cigarette"), it's written down: who, the action, the props it needs, the set piece, which
   way they face, and which scenes. The same action for the same person is one request with a count, so nothing gets drawn
   twice. Each request shows what already in the game could stand in for it; while it's missing, the scene plays that stand-in
   (or a held pose with a label over their head) and carries on. When the animation is in the game, it's used on its own.
   "Scan the whole script" builds the list from a screenplay without playing it; the list downloads as a checklist. */
const AN_BODY = /^(head|hair|face|eyes?|nose|neck|arms?|hands?|fists?|knees?|back|chest|shoulders?|lips?|forehead|temples?|chin|stomach|belly|legs?|foot|feet|fingers?|mouth|tears|throat|wrists?|brow|cheeks?|ears?)$/;
const AN_SET = /^(counter|kitchen counter|table|kitchen table|couch|sofa|bed|chair|armchair|window|windowsill|door|doorway|front door|wall|floor|ground|sink|bathtub|tub|shower|stairs|steps|desk|shelf|bookshelf|stove|oven|bar|mirror|toilet|bench|balcony|radiator|fireplace|dresser|closet|cabinet|cupboard|fridge|refrigerator|counter top|countertop|nightstand|rug|carpet)$/;
const AN_SYN = { fridge: 'refrigerator', icebox: 'refrigerator', sofa: 'couch', smoke: 'cigarette', cig: 'cigarette', ciggie: 'cigarette', telephone: 'phone', cellphone: 'phone', 'cell phone': 'phone', countertop: 'counter', 'counter top': 'counter', 'kitchen counter': 'counter', tub: 'bathtub' };
/* what already exists, per character: him (1) has his own set; everyone else walks, turns and stands */
const AN_HIM = { walk: 1, run: 1, turn: 1, stand: 1, idle: 1, sit: 1, 'sit down': 1, 'curl up': 1, jump: 1, punch: 1, kick: 1, flinch: 1, 'scratch head': 1, smoke: 0, dance: 0 };
const AN_ALL = { walk: 1, turn: 1, stand: 1, idle: 1 };
/* animations brought in later land here, by character number and action, e.g. '6:open refrigerator': { act: ... }; they're used from then on */
const AN_IMPORTED = {};
function anHas(num, key) { return !!(AN_IMPORTED[num + ':' + key] || (num === 1 ? AN_HIM[key] : AN_ALL[key])); }
/* what could stand in, and whether this person has it */
function anReuse(lemma, obj) { if (lemma === 'scratch' && /head|hair/.test(obj)) return 'scratch head'; if (/^(sit|kneel|crouch|curl|slump|collapse|squat|huddle|sink|drop|perch|lie|lay)$/.test(lemma)) return 'sit';
  if (/^(punch|hit|slap|strike|smack|swing|shove|push)$/.test(lemma)) return 'punch'; if (/^(kick|stomp)$/.test(lemma)) return 'kick'; if (/^(jump|leap|hop|vault|climb)$/.test(lemma)) return 'jump';
  if (/^(flinch|startle|recoil|cower|wince|jolt|jerk|gasp|shudder|shiver|tremble)$/.test(lemma)) return 'flinch'; if (/^(run|rush|hurry|dash|race|sprint|flee|bolt|chase)$/.test(lemma)) return 'run';
  if (/^(look|stare|gaze|glance|watch|peer|eye|study|regard|turn|face)$/.test(lemma)) return 'turn'; if (/^(wait|pause|stand|freeze|linger|hesitate|stop)$/.test(lemma)) return 'stand'; return null; }
function anLemma(w) { w = w.toLowerCase(); const irr = { does: 'do', goes: 'go', has: 'have', is: 'be', are: 'be', lies: 'lie', dies: 'die', ties: 'tie', flies: 'fly' }; if (irr[w]) return irr[w];
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y'; if (/(ss|sh|ch|x|z|o)es$/.test(w)) return w.slice(0, -2); if (/[^s]s$/.test(w)) return w.slice(0, -1); return w; }
/* one clause ("opens the refrigerator", "lights a cigarette", "scratches his head", "sits on the kitchen counter") → what it needs */
function anInfo(rest) { const words = rest.replace(/[.,!?;:"“”]/g, ' ').trim().split(/\s+/); const verb = words.shift() || '', lemma = anLemma(verb);
  let tail = words.join(' ').toLowerCase().replace(/\b\d+('s)?\b/g, ' ').replace(/\s+/g, ' ').trim(); let prt = ''; const pm = tail.match(/^(up|down|out|off|on|in|into|onto|over|at|to|toward|towards|from|with|through|across|against|behind|under|beside|by|back|away|around)\b\s*/); if (pm) { prt = pm[1]; tail = tail.slice(pm[0].length); }
  tail = tail.replace(/^(the|a|an|his|her|their|its|some|one|another|two|three)\s+/, '').replace(/\s+(slowly|quickly|carefully|gently|hard|again|nervously|angrily|quietly|softly|absently|deliberately|finally|still)$/, '').trim();
  tail = tail.split(/\s+(and|then|while|as|before|after|until|with|from|into|onto|on|in|at|to)\s+/)[0].trim(); const toks = tail.split(' ').filter(Boolean); let head = toks.slice(-2).join(' '); if (!AN_SET.test(head) && !AN_SYN[head]) head = toks.slice(-1)[0] || '';
  head = AN_SYN[head] || head; const isBody = AN_BODY.test(head), isSet = !isBody && (AN_SET.test(head) || Object.keys(Object.assign({}, ...Object.values(S.reSpots || {}))).includes(head));
  const key = (lemma + (prt && !/^(at|to|toward|towards)$/.test(prt) ? ' ' + prt : '') + (head ? ' ' + head : '')).trim();
  return { verb, lemma, key, label: (verb.charAt(0).toUpperCase() + verb.slice(1) + ' ' + words.join(' ')).replace(/\s+/g, ' ').replace(/\b\d+('s)?\b/g, m => scWhoName(+m) + (/'s$/.test(m) ? "'s" : '')).trim(), props: head && !isBody && !isSet ? [head] : [], set: isSet ? head : '', reuse: anReuse(lemma, head) }; }
function scWhoName(n) { const c = scriptCast(), nm = Object.keys(c).find(k => c[k] === n); return nm ? nm.charAt(0) + nm.slice(1).toLowerCase() : '#' + n; }
const AN_DIRS = ['front', 'front-diagonal', 'side', 'back-diagonal', 'back'];
function anDirOf(o) { if (!o || o.dir == null) return null; let rel = o.dir + Math.PI / 2; rel = Math.abs(Math.atan2(Math.sin(rel), Math.cos(rel))); return AN_DIRS[Math.min(4, Math.round(rel / (Math.PI / 4)))]; }
/* ---------- the list ---------- */
function anReqs() { return S.animReqs || {}; }
function anAdd(r) { const all = Object.assign({}, anReqs()), id = (r.char || '?') + '|' + r.key; const o = all[id] || { char: r.char, num: r.num, key: r.key, label: r.label, props: [], set: r.set || '', dirs: [], scenes: [], lines: [], count: 0, status: 'missing', reuse: r.reuse };
  o.count++; o.num = r.num ?? o.num; for (const p of r.props || []) if (!o.props.includes(p)) o.props.push(p); if (r.set && !o.set) o.set = r.set; if (r.dir && !o.dirs.includes(r.dir)) o.dirs.push(r.dir);
  if (r.scene && !o.scenes.includes(r.scene)) o.scenes.push(r.scene); if (r.line && o.lines.length < 6 && !o.lines.includes(r.line)) o.lines.push(r.line); if (o.num != null && anHas(o.num, o.key)) o.status = 'imported';
  all[id] = o; setS('animReqs', all, true); anDraw(); return o; }
function anCharOf(num) { const c = scriptCast(), nm = Object.keys(c).find(k => c[k] === num); return nm || ('#' + num + ' ' + (SKINS[num - 1] ? SKINS[num - 1][2] : '')); }
/* ---------- in a scene: a move nobody has drawn yet → written down, and a stand-in plays ---------- */
const AN_PH = [];   /* labels over heads: { who, text, until } */
{ const st0 = scStart; scStart = function (a) {
    const clause = a.raw ? a.raw.replace(/^\s*(?:the\s+)?(\d+|#\d+|he|she|him|her|they)\b\s*/i, '') : '', HM = ['sit', 'stand', 'jump', 'punch', 'kick', 'flinch'];
    if (HM.includes(a.do) && clause && a.who === 'me' && FOOT.me && heroIsHim(FOOT.me)) { const info = anInfo(clause), num = scNum(a.who);   /* he can do it, but not quite this ("punches the wall"): written down, his own move stands in */
      if ((info.props.length || info.set) && !anHas(num, info.key)) anAdd({ char: anCharOf(num), num, key: info.key, label: info.label, props: info.props, set: info.set, reuse: a.do, dir: anDirOf(scGet(a.who)), scene: (typeof SCRIPT !== 'undefined' && SCRIPT.on && SCRIPT.head) || 'Scene editor', line: a.raw }); }
    if (a.do === 'ph' || (HM.includes(a.do) && !(a.who === 'me' && FOOT.me && heroIsHim(FOOT.me)))) {
      const num = scNum(a.who), info = a.do === 'ph' ? anInfo(a.rest || '') : anInfo(clause || (a.do === 'sit' ? 'sits' : a.do + 's')), o = scGet(a.who), isHim = a.who === 'me' && FOOT.me && heroIsHim(FOOT.me);
      if (a.do !== 'ph' && !info.reuse) info.reuse = a.do === 'stand' ? 'stand' : a.do;
      if (anHas(num, info.key) && isHim && AN_IMPORTED[num + ':' + info.key]) { /* brought in later: it plays itself */ }
      const req = anHas(num, info.key) ? null : anAdd({ char: anCharOf(num), num, key: info.key, label: info.label, props: info.props, set: info.set, reuse: info.reuse, dir: anDirOf(o), scene: (typeof SCRIPT !== 'undefined' && SCRIPT.on && SCRIPT.head) || 'Scene editor', line: a.raw || info.label });
      const stand = info.reuse && anHas(num, info.reuse) ? info.reuse : (anHas(num, info.key) ? info.key : null);
      if (isHim && stand && ['sit', 'scratch head', 'jump', 'punch', 'kick', 'flinch'].includes(stand)) { const A = heroAS(FOOT.me); if (stand === 'sit') { if (!A.sit || A.sit === 3) heroSitToggle(FOOT.me); a.dur = 1.3; } else { A.act = null; heroAct(FOOT.me, stand === 'scratch head' ? 'scratch' : stand); a.dur = stand === 'scratch head' ? 1.1 : .8; } }
      else a.dur = 1.4;
      if (req) { AN_PH.push({ who: a.who, text: (stand ? '≈ ' : '[ ') + info.label + (stand ? '' : ' ]'), until: performance.now() + a.dur * 1000 + 400 }); scLine((a.label || scWhoName(num)) + ': ' + info.label + ' — no animation yet' + (stand ? ', standing in with "' + stand + '"' : ', holding') + ' (added to the Animations list)', 'bad'); }
      else scLine((a.label || '') + ' ' + info.label, 'ok');
      return; }
    return st0(a); }; }
/* the labels, drawn over their heads in the room */
{ const dr = reDraw; reDraw = function () { const r = dr.apply(this, arguments); try { const now = performance.now(); for (let i = AN_PH.length - 1; i >= 0; i--) if (AN_PH[i].until < now) AN_PH.splice(i, 1);
      if (AN_PH.length && RE.on && !RE.map) { const c = reCanvas(), g = c.getContext('2d'), R = RE_ROOMS[RE.room]; g.save(); g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineJoin = 'round';
        for (const p of AN_PH) { const o = scGet(p.who); if (!o || o.X == null) continue; const [u, v, sc] = reToPic(R, o.X, o.Z), fz = Math.max(13, Math.min(26, sc * .12)); g.font = '600 ' + fz + 'px system-ui, sans-serif'; g.lineWidth = fz * .28; g.strokeStyle = 'rgba(0,0,0,.9)'; const y = v - sc * 2.05; g.strokeText(p.text, u, y); g.fillStyle = '#ff9d4d'; g.fillText(p.text, u, y); } g.restore(); } } catch (e) {} return r; }; }
/* ---------- reading a whole screenplay for its moves (without playing it) ---------- */
const AN_KNOWN = /^(walks?|goes|go|heads?|steps?|moves?|wanders?|crosses|runs?|hurries|rushes|races?|backs?|turns?|looks?|faces?|glances?|spins?|watch(es)?|stares?|gazes?|eyes|regards?|peers?|says?|tells?|whispers?|shouts?|yells?|asks?|replies|answers?|mutters?|leaves?|exits?|enters?|comes?|waits?|pauses?|stays?|stands?|is|are|was|were|has|have|had|can|could|would|will|seems?|appears?|remains?|starts?|begins?|tries|keeps?|continues?|still|just|then|finally)$/i;
function anScan(text) { const els = scriptRead(text); let scene = 'Opening', n = 0, last = []; const names = new Set(Object.keys(scriptCast())); const found = [];
  for (const el of els) { if (el.who) names.add(el.who.toUpperCase()); for (const nm of scriptNamesIn(el)) names.add(nm); }
  const nameRe = [...names].sort((a, b) => b.length - a.length).map(nm => [nm, new RegExp('^(' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ")('s)?\\b(\\s*\\([^)]*\\))?\\s*", 'i')]);
  for (const el of els) { if (el.k === 'head') { n++; scene = n + '. ' + el.t; continue; } if (el.k === 'line') { last = [el.who.toUpperCase(), ...last.filter(x => x !== el.who.toUpperCase())]; continue; } if (el.k !== 'act') continue;
    const low = el.t.toLowerCase(); if (/\b(lightning|thunder|lights? (go|goes|went|come|comes)|rain|storm|music|we hear|sfx)\b/.test(low)) continue;
    let subj = null; for (let cl of el.t.split(/,|;|\band then\b|\bthen\b|\band\b/)) { cl = cl.trim(); if (!cl) continue; let hit = null;
      for (const [nm, re] of nameRe) { const m = cl.match(re); if (m) { if (m[2]) { hit = 'skip'; break; } hit = nm; cl = cl.slice(m[0].length); break; } }
      if (hit === 'skip') continue; if (!hit) { const pm = cl.match(/^(he|she|they)\s+/i); if (pm) { hit = last[0]; cl = cl.slice(pm[0].length); } } if (hit) { subj = hit; last = [hit, ...last.filter(x => x !== hit)]; } if (!subj) continue;
      cl = cl.replace(/^(slowly|quickly|suddenly|finally|just|then|still|now|carefully|gently|silently|quietly|nervously|angrily)\s+/i, ''); const verb = (cl.split(/\s+/)[0] || ''); if (!verb || !/^[a-z]/i.test(verb) || AN_KNOWN.test(verb)) continue;
      const num = scriptCast()[subj], info = anInfo(cl); if (num != null && anHas(num, info.key)) continue;
      found.push({ char: subj, num, key: info.key, label: info.label, props: info.props, set: info.set, reuse: info.reuse, scene, line: el.t }); } }
  for (const r of found) anAdd(r); return found.length; }
/* ---------- the checklist ---------- */
function anList() { const by = {}; for (const [id, r] of Object.entries(anReqs())) { if (r.num != null && anHas(r.num, r.key)) r.status = 'imported'; (by[r.char] = by[r.char] || []).push([id, r]); } return by; }
function anText(fmt) { const by = anList(), rows = []; if (fmt === 'csv') { rows.push(['Character', 'Number', 'Action', 'Key', 'Props', 'Set piece', 'Directions', 'Times used', 'Scenes', 'Stand-in that exists', 'Status'].join(','));
    for (const ch in by) for (const [, r] of by[ch]) rows.push([ch, r.num ?? '', r.label, r.key, r.props.join(' / '), r.set, (r.dirs.length ? r.dirs : ['all 5']).join(' / '), r.count, r.scenes.join(' / '), r.reuse || '', r.status].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')); return rows.join('\n'); }
  rows.push('# Animation production checklist', ''); let tot = 0; for (const ch in by) tot += by[ch].length; rows.push(tot + ' animations requested across ' + Object.keys(by).length + ' characters.', '');
  for (const ch of Object.keys(by).sort()) { rows.push('## ' + ch + (by[ch][0][1].num != null ? ' (character ' + by[ch][0][1].num + ')' : ' (not cast yet)'), '');
    for (const [, r] of by[ch].sort((a, b) => b[1].count - a[1].count)) rows.push('- [' + (r.status === 'imported' || r.status === 'done' ? 'x' : ' ') + '] **' + r.label + '**' + (r.count > 1 ? ' ×' + r.count : '') + ' (' + r.status + ')' + (r.props.length ? ' · props: ' + r.props.join(', ') : '') + (r.set ? ' · set: ' + r.set : '') + ' · directions: ' + (r.dirs.length ? r.dirs.join(', ') : 'all 5') + (r.reuse ? ' · stand-in now: ' + r.reuse : '') + ' · scenes: ' + r.scenes.join('; '));
    rows.push(''); } return rows.join('\n'); }
async function anDownload(fmt) { const t = anText(fmt), name = 'animation-checklist.' + (fmt === 'csv' ? 'csv' : 'md');
  try { navigator.clipboard && await navigator.clipboard.writeText(t); } catch (e) {}
  try { const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename: name, data: t }); scLine('Checklist saved as ' + name + ' (and copied)', 'ok'); return; } } catch (e) { scLine('The save was cancelled; the checklist is copied, paste it anywhere', 'bad'); return; }
  try { const b = new Blob([t], { type: fmt === 'csv' ? 'text/csv' : 'text/markdown' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); scLine('Checklist downloaded (and copied)', 'ok'); } catch (e) {} }
/* ---------- the Animations tab ---------- */
function anDraw() { const d = SCENE.el, L = d && d.querySelector('.an-list'); if (!L || d.querySelector('[data-p="anims"]').style.display === 'none') return; const by = anList(), stat = { missing: 0, 'in progress': 0, done: 0, imported: 0 }; let tot = 0;
  for (const ch in by) for (const [, r] of by[ch]) { stat[r.status] = (stat[r.status] || 0) + 1; tot++; }
  d.querySelector('.an-sum').innerHTML = tot ? '<b>' + tot + '</b> requested · <span style="color:#ff9d4d">' + stat.missing + ' missing</span> · ' + stat['in progress'] + ' in progress · ' + stat.done + ' art done · <span style="color:#8fd18f">' + stat.imported + ' in the game</span>' : 'Nothing yet. Play a scene or scan a screenplay.';
  L.innerHTML = ''; for (const ch of Object.keys(by).sort()) { const h = document.createElement('div'); h.style.cssText = 'margin:8px 0 3px;color:#ffd36a;font-weight:700'; h.textContent = ch + (by[ch][0][1].num != null ? '  (' + by[ch][0][1].num + ')' : '  (not cast yet)') + ' · ' + by[ch].length; L.appendChild(h);
    for (const [id, r] of by[ch].sort((a, b) => b[1].count - a[1].count)) { const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;align-items:flex-start;padding:4px 0;border-bottom:1px solid #2c2822;font-size:12px';
      row.innerHTML = '<select style="background:#0d0c0b;color:' + (r.status === 'imported' ? '#8fd18f' : r.status === 'missing' ? '#ff9d4d' : '#eee') + ';border:1px solid #3a352d;border-radius:4px;font-size:11px"' + (r.status === 'imported' ? ' disabled' : '') + '>' + ['missing', 'in progress', 'done', 'imported'].map(s => '<option value="' + s + '"' + (s === r.status ? ' selected' : '') + '>' + (s === 'done' ? 'art done' : s === 'imported' ? 'in the game' : s) + '</option>').join('') + '</select>'
        + '<div style="flex:1"><b>' + r.label.replace(/</g, '&lt;') + '</b>' + (r.count > 1 ? ' <span style="color:#ffd36a">×' + r.count + '</span>' : '') + '<div style="opacity:.75">' + [r.props.length ? 'props: ' + r.props.join(', ') : '', r.set ? 'set: ' + r.set : '', 'faces: ' + (r.dirs.length ? r.dirs.join(', ') : 'all 5'), r.reuse ? (r.num != null && anHas(r.num, r.reuse) ? 'stand-in: ' + r.reuse + ' ✓' : 'could reuse: ' + r.reuse + ' (not drawn for them)') : 'no stand-in', r.scenes.length + ' scene' + (r.scenes.length > 1 ? 's' : '')].filter(Boolean).join(' · ') + '</div></div><button title="Remove" style="background:none;border:0;color:#888;cursor:pointer">×</button>';
      row.querySelector('select').onchange = e => { const all = Object.assign({}, anReqs()); all[id] = Object.assign({}, all[id], { status: e.target.value }); setS('animReqs', all, true); anDraw(); };
      row.querySelector('button').onclick = () => { const all = Object.assign({}, anReqs()); delete all[id]; setS('animReqs', all, true); anDraw(); }; row.title = r.scenes.join('\n') + (r.lines.length ? '\n\n' + r.lines.join('\n') : ''); L.appendChild(row); } } }
{ const ed = scEditor; scEditor = function (show) { const r = ed(show), d = SCENE.el; if (d && !d.querySelector('[data-t="anims"]')) {
    const tb = document.createElement('button'); tb.className = 'sc-tab'; tb.dataset.t = 'anims'; tb.textContent = 'Animations'; tb.style.cssText = 'background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 10px;cursor:pointer'; d.querySelector('[data-t="thunder"]').after(tb);
    const pane = document.createElement('div'); pane.className = 'sc-pane'; pane.dataset.p = 'anims'; pane.style.display = 'none';
    pane.innerHTML = '<div style="font-size:12px;opacity:.75;margin-bottom:6px">Every move a scene asks for that nobody has an animation for, by character. While one is missing, a stand-in plays (or they hold, with an orange label), and the scene carries on. Once it\'s in the game it\'s used on its own.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="an-scan">Scan the whole script</button><button class="an-md">Download checklist</button><button class="an-csv">Download spreadsheet (.csv)</button><button class="an-clear">Clear the list</button></div><label style="display:block;margin-top:6px;font-size:12px"><input type="checkbox" class="an-ask"> stop and ask me about moves with no animation (instead of standing in)</label><div class="an-sum" style="margin:8px 0 2px"></div><div class="an-list" style="max-height:340px;overflow:auto"></div>';
    d.querySelector('[data-p="thunder"]').after(pane); pane.querySelectorAll('button').forEach(b => b.style.cssText += ';background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 10px;cursor:pointer');
    pane.querySelector('.an-scan').onclick = () => { const n = anScan(d.querySelector('.sc-t').value); scLine('Scanned the script: ' + n + ' moves with no animation (duplicates folded together)', 'ok'); anDraw(); };
    pane.querySelector('.an-md').onclick = () => anDownload('md'); pane.querySelector('.an-csv').onclick = () => anDownload('csv'); { const cb = pane.querySelector('.an-clear'); let armed = 0; cb.onclick = () => { if (Date.now() - armed < 3000) { setS('animReqs', {}, true); anDraw(); cb.textContent = 'Clear the list'; armed = 0; } else { armed = Date.now(); cb.textContent = 'Click again to clear'; setTimeout(() => { cb.textContent = 'Clear the list'; }, 3000); } }; }
    const ask = pane.querySelector('.an-ask'); ask.checked = !!S.animAsk; ask.onchange = () => setS('animAsk', ask.checked, true);
    tb.onclick = () => { d.querySelectorAll('.sc-pane').forEach(p => p.style.display = p.dataset.p === 'anims' ? 'block' : 'none'); d.querySelectorAll('.sc-tab').forEach(b => b.style.background = b === tb ? '#5a4a2a' : '#2b2721'); SCENE.tab = 'anims'; anDraw(); };
    d.querySelectorAll('.sc-tab').forEach(b => { if (b !== tb) b.addEventListener('click', () => { tb.style.background = '#2b2721'; }); }); } return r; }; }
