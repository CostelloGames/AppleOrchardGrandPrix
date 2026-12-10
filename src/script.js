/* ---------- screenplays: paste or load a script written the normal way, and the apartment acts it out ----------
   Scene headings (INT./EXT. ROOM - NIGHT), transitions (FADE IN:, CUT TO:, DISSOLVE TO:, FADE OUT.), character cues with dialogue,
   (V.O.) / (O.S.) and (parentheticals), titles (TITLE:, SUPER:, OVER BLACK:), action lines, weather / lightning / lights, and camera
   directions (CLOSE ON, WIDE, PUSH IN, PAN, TRACK, ANGLE ON...). It runs from the top and does everything it understands. When it
   meets something it can't work out on its own (who plays MIKE, where the refrigerator is, how a gesture looks, which room the
   KITCHEN is) it stops right there and asks; you answer in the room (walk the person there, press the button) and it carries on.
   Everything you answer is remembered, so the next time that place, person or room comes up it just goes. */
const SCRIPT = { on: false, els: [], i: 0, ask: null, last: [], subj: null, dark: false, skipTo: null };
const SC_CAMWORDS = /^(CLOSE ON|CLOSE[- ]UP( ON)?|EXTREME CLOSE[- ]UP( ON)?|ECU|CU|WIDE( SHOT)?( ON)?|WIDE ANGLE|ESTABLISHING( SHOT)?|ANGLE ON|ON|NEW ANGLE|REVERSE ANGLE|MEDIUM( SHOT)?( ON)?|MS|TWO[- ]SHOT|PAN( LEFT| RIGHT| UP| DOWN| ACROSS| TO| OVER)?|TRACKING( SHOT)?( ON| WITH)?|TRACK WITH|FOLLOW(ING)?|PUSH IN( ON| TO)?|PUSH ON|PULL BACK|PULL OUT|DOLLY( IN| OUT)?( ON)?|ZOOM( IN| OUT)?( ON| TO)?|POV|.*'S POV|OVER THE SHOULDER|OTS|BACK TO( SCENE)?|INSERT)\b/;
const SC_TRANS = /^(FADE IN|FADE OUT|FADE TO BLACK|FADE TO WHITE|CUT TO BLACK|CUT TO|SMASH CUT( TO)?|MATCH CUT( TO)?|JUMP CUT( TO)?|HARD CUT( TO)?|DISSOLVE( TO)?|CROSSFADE( TO)?|TIME CUT|WIPE( TO)?|IRIS (IN|OUT)|BLACK OUT|BLACKOUT|THE END|END)\b[^a-z]*$/;
/* ---------- reading the page ---------- */
function scriptRead(text) { const L = text.replace(/\r/g, '').split('\n'), out = []; let i = 0;
  const isCue = (t, next) => { const c = t.replace(/\s*\((V\.?O\.?|O\.?S\.?|O\.?C\.?|CONT'?D|CONT\.|FILTERED|ON PHONE|PRE-?LAP|INTO PHONE|ON TV|ON RADIO)\)\s*/gi, '').replace(/\^$/, '').trim();
    return c.length > 0 && c.length < 36 && /^[A-Z0-9 .'\-#&]+$/.test(c) && /[A-Z]/.test(c) && next && next.trim() && !SC_TRANS.test(t) && !SC_CAMWORDS.test(c) && !/^(INT|EXT|I\/E)\b/.test(c); };
  while (i < L.length) { const raw = L[i], t = raw.trim(); if (!t) { i++; continue; }
    if (/^(INT|EXT|INT\.?\s*\/\s*EXT|EXT\.?\s*\/\s*INT|I\/E|EST)[.\s]/i.test(t) && t === t.toUpperCase()) { out.push({ k: 'head', t }); i++; continue; }
    if (SC_TRANS.test(t.toUpperCase()) && t === t.toUpperCase()) { out.push({ k: 'trans', t }); i++; continue; }
    let m = t.match(/^(SUPER(IMPOSE)?|TITLE( CARD)?|MAIN TITLES?|OPENING TITLES?|CHYRON|CARD|LEGEND|ON SCREEN|TEXT ON SCREEN|INTERTITLE|CAPTION|SUBTITLE)\s*:\s*(.*)$/i);
    if (m) { out.push({ k: 'card', kind: /^SUPER|CHYRON|LEGEND|CAPTION|SUBTITLE/i.test(m[1]) ? 'super' : 'title', t: m[4].replace(/^["“]|["”]$/g, '').trim() || '' }); i++; continue; }
    m = t.match(/^(?:a |the )?(title card|credit)\b\s*:?\s*(.+)$/i); if (m) { out.push({ k: 'card', kind: /^title/i.test(m[1]) ? 'title' : 'credit', t: m[2].replace(/^["“]|["”]$/g, '').trim() }); i++; continue; }
    if (/^OVER BLACK\s*:?$/i.test(t)) { out.push({ k: 'trans', t: 'OVER BLACK' }); i++; continue; }
    { const pre = (t.match(/^[A-Z][A-Z'\- ]*[A-Z]\b/) || [''])[0].trim(); if (pre && SC_CAMWORDS.test(pre + ' ') && SC_CAMWORDS.test(t.toUpperCase()) && t.length < 80 && (t === t.toUpperCase() || pre.split(' ').length >= 2 || /^(POV|ECU|CU|OTS|MS|INSERT)$/.test(pre))) { out.push({ k: 'cam', t }); i++; continue; } }
    if (t === t.toUpperCase() && isCue(t, L[i + 1])) { const who = t.replace(/\s*\(.*?\)\s*/g, '').replace(/\^$/, '').trim(), ext = (t.match(/\((V\.?O\.?|O\.?S\.?|O\.?C\.?)\)/i) || [])[1] || ''; i++; let how = '';
      while (i < L.length && L[i].trim()) { const d = L[i].trim(); if (/^\(.*\)$/.test(d)) { how = d.slice(1, -1); out.push({ k: 'paren', who, t: how }); } else { let line = d; while (i + 1 < L.length && L[i + 1].trim() && !/^\(.*\)$/.test(L[i + 1].trim())) { i++; line += ' ' + L[i].trim(); }
          out.push({ k: 'line', who, ext: ext.replace(/\./g, '').toUpperCase(), t: line, how }); how = ''; } i++; } continue; }
    /* an action paragraph */ let p = t; while (i + 1 < L.length && L[i + 1].trim() && !/^(INT|EXT)[.\s]/.test(L[i + 1].trim()) && !(L[i + 1].trim() === L[i + 1].trim().toUpperCase() && /[A-Z]{2}/.test(L[i + 1]) && L[i + 1].trim().length < 36)) { i++; p += ' ' + L[i].trim(); }
    for (const sent of p.split(/(?<=[.!?])\s+(?=[A-Z"“(])/)) if (sent.trim()) out.push({ k: 'act', t: sent.trim() }); i++; }
  return out; }
function scriptLooksLikeOne(text) { return /^\s*(INT|EXT|FADE IN|INT\.\/EXT)[.:\s]/im.test(text) || /^\s{0,30}[A-Z][A-Z .'\-]{1,30}(\s*\((V\.?O|O\.?S|CONT'?D)\.?\))?\s*\n\s*\S/m.test(text) && /\n\s*\n/.test(text) && !/\b\d+ (walks|says|turns)\b/.test(text); }
/* ---------- who's who ---------- */
const scriptCast = () => S.scriptCast || {};
function scriptActor(name) { const n = scriptCast()[name.toUpperCase()]; if (n == null) return null; if (n === scNum('me')) return 'me'; return (RE.mates || []).find(q => q.room === RE.room && scNum(q) === n) || null; }
function scriptBring(n) { if (n === scNum('me')) return 'me'; let q = (RE.mates || []).find(q => scNum(q) === n); const R = RE_ROOMS[RE.room];
  if (q && q.room === RE.room) return q; const sp = scSpots(), base = sp.door || sp.middle || [RE.X, RE.Z + 1];
  let at = base; for (const [dx, dz] of [[0, 0], [.7, 0], [-.7, 0], [0, .7], [1.4, 0], [-1.4, 0], [.7, .7], [-.7, .7]]) { const X = base[0] + dx, Z = base[1] + dz, [u, v] = reToPic(R, X, Z); if (reOK(R, u, v) && !(RE.mates || []).some(o => o.room === RE.room && Math.hypot(o.X - X, o.Z - Z) < .5)) { at = [X, Z]; break; } }
  if (q) Object.assign(q, { room: RE.room, X: at[0], Z: at[1] }); else { q = { room: RE.room, X: at[0], Z: at[1], dir: Math.atan2(RE.Z - at[1], RE.X - at[0]), t: Math.random() * 3, walk: false, who: n === 1 ? { hero: true, gun: false } : { g6: n - 2 } }; (RE.mates = RE.mates || []).push(q); }
  return q; }
/* names in an action line become their numbers, and he / she / they stand for whoever was just named */
function scriptNames(txt) { const cast = scriptCast(), names = Object.keys(cast).sort((a, b) => b.length - a.length); let t = ' ' + txt + ' ', firstWho = null;
  for (const nm of names) { const re = new RegExp("\\b" + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "('S|’S)?\\b(\\s*\\([^)]*\\))?", 'gi'); t = t.replace(re, (_, pos) => { SCRIPT.last = [nm, ...SCRIPT.last.filter(x => x !== nm)].slice(0, 4); return String(cast[nm]) + (pos ? "'s" : ''); }); }
  t = t.trim(); const lead = SCRIPT.last[0], other = SCRIPT.last[1];
  if (lead && cast[lead] != null) t = t.replace(/^(he|she|they)\b/i, String(cast[lead])).replace(/([.;!?]\s+|\band\s+|,\s+)(he|she|they)\b/gi, (_, a) => a + cast[lead]);
  if (other && cast[other] != null) t = t.replace(/\b(to|at|toward|towards|from|past|with|watches|watch|eyes|faces|regards)\s+(him|her|them)\b/gi, (_, a) => a + ' ' + cast[other]);
  return t; }
function scriptNamesKnownIn(t) { return Object.keys(scriptCast()).filter(nm => new RegExp('\\b' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(t)); }
/* names in a line that aren't cast yet: from the cues, and the CAPITALISED names in the action */
function scriptNamesIn(el) { if (el.who) return [el.who.toUpperCase()]; if (el.k !== 'act' && el.k !== 'cam') return [];
  const skip = /^(INT|EXT|CU|ECU|POV|OTS|THE|A|AN|AND|OF|TO|IN|ON|AT|BY|SFX|VFX|FX|TV|DAY|NIGHT|CONTINUOUS|LATER|BLACK|FADE|CUT|ANGLE|CLOSE|WIDE|SHOT|PAN|TRACK|PUSH|PULL|INSERT|BACK|SCENE|OS|VO|I|OK|US|UK|LA|NY|BANG|BOOM|CRASH|THUD|SLAM|THUNDER|LIGHTNING|SUPER|TITLE|KNOCK|KNOCKS|CLICK|BUZZ|RING|RINGS|CRACK|SCREAM|POP|HONK|BEEP|SMASH|WHAM|THWACK|CREAK|DING|RRRING|SPLASH|SNAP|THUMP|WHOOSH|SILENCE|DARKNESS|NO|YES|STOP|HELP|GO|END|LATER|MOMENTS|CONT'D|CONTD|MORE)$/;
  const places = new Set([...Object.keys(scSpots()), ...Object.keys(Object.assign({}, ...Object.values(S.reSpots || {}))), ...Object.values(SC_DOORNAMES).flat(), 'kitchen', 'bathroom', 'bedroom', 'hall', 'hallway', 'living room', 'room', 'window', 'door', 'camera'].map(x => x.toUpperCase()));
  const placeWord = /^(BACK|CENTER|CENTRE|FORWARD|FRONT|LEFT|RIGHT|MIDDLE|UPSTAGE|DOWNSTAGE|STAGE|FAR|NEAR|CAMERA|FRAME)$/;
  const known = new Set(Object.keys(scriptCast())), found = []; for (const w of el.t.match(/\b[A-Z][A-Z'\-]{1,}(?: [A-Z][A-Z'\-]{1,})?\b/g) || []) { const nm = w.replace(/'S$/, ''); if (places.has(nm) || nm.split(' ').every(x => placeWord.test(x) || places.has(x))) continue; if (!skip.test(nm) && !known.has(nm) && !found.includes(nm) && !SC_CAMWORDS.test(nm)) found.push(nm); }
  if (el.k === 'cam') return []; return found; }
/* ---------- the room, the light and the weather ---------- */
const SC_ROOMWORDS = [[/KITCHEN/, 'kitchen'], [/BATH(ROOM)?|SHOWER|TOILET|RESTROOM/, 'bath'], [/BED ?ROOM|MASTER/, 'bed'], [/LIVING|LOUNGE|FRONT ROOM|SITTING/, 'living'], [/HALL|ENTRY|FOYER|CORRIDOR|DOORWAY|FRONT DOOR/, 'entry']];
function scriptRoomFor(loc) { const mem = (S.scriptRooms || {})[loc]; if (mem && RE_ROOMS[mem]) return mem; const grp = RE.room.startsWith('a2') ? 'a2' : RE.room.startsWith('a3') ? 'a3' : '', keys = Object.keys(RE_ROOMS).filter(k => grp ? k.startsWith(grp) : !/^a\d/.test(k));
  for (const [re, kind] of SC_ROOMWORDS) if (re.test(loc)) { const hit = keys.find(k => k.replace(/^a\d/, '').startsWith(kind === 'bed' ? (grp ? 'room' : 'bed') : kind === 'entry' ? (grp === 'a3' ? 'hall' : 'entry') : kind) || (kind === 'bed' && /room$/.test(k) && grp)); if (hit) return hit; }
  return null; }
function scriptMoveCast(room) { const ppl = Object.values(scriptCast()); const R = RE_ROOMS[room], W = R.walk, cu = W.reduce((s, q) => s + q[0], 0) / W.length, cv = W.reduce((s, q) => s + q[1], 0) / W.length;
  rePlace(room, [cu, cv], 90); let k = 0; for (const q of RE.mates || []) if (ppl.includes(scNum(q))) { const off = [[.8, 0], [-.8, 0], [.8, .8], [-.8, .8], [1.6, 0]][k++ % 5]; q.room = room; q.X = RE.X + off[0]; q.Z = RE.Z + off[1]; q.walk = false; } SCAM.tz = 1; SCAM.follow = null; }
function scriptTime(head) { const tod = (head.match(/\b(DAY|NIGHT|MORNING|AFTERNOON|EVENING|DUSK|DAWN|SUNSET|SUNRISE|MIDNIGHT|NOON)\b/) || [])[1]; const R = RE_ROOMS[RE.room]; if (!tod || !R || !R.vars) return;
  const stormy = /STORM|RAIN/.test(head) || (S.re3Light === 'Storm'); setS('re3Light', stormy ? 'Storm' : /DAY|MORNING|AFTERNOON|NOON|SUNRISE/.test(tod) ? 'Day' : 'Night', true); }
/* ---------- the camera: the room's fixed camera can move in, pan and follow (the picture is zoomed, like a punch-in) ---------- */
const SCAM = { z: 1, tz: 1, cx: .5, cy: .5, tcx: .5, tcy: .5, follow: null, speed: 3, tx: 0, ty: 0 };
function scamAim(who, z, speed) { SCAM.tz = z; SCAM.speed = speed || 3; if (who === null) { SCAM.tcx = .5; SCAM.tcy = .5; SCAM.follow = null; return; } const p = scamPoint(who); if (p) { SCAM.tcx = p[0]; SCAM.tcy = p[1]; } }
function scamPoint(who) { const R = RE_ROOMS[RE.room], cv = reCanvas(); if (Array.isArray(who)) { const [u, v, sc] = reToPic(R, who[0], who[1]); return [u / cv.width, (v - sc * .6) / cv.height]; } const o = scGet(who); if (!o) return null; const [u, v, sc] = reToPic(R, o.X, o.Z); return [u / cv.width, (v - sc * 1.25) / cv.height]; }
{ let last = performance.now(); const loop = () => { requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (typeof RE === 'undefined') return; const cv = document.getElementById('reCv'); if (!cv) return;
    if (!RE.on || (!SCRIPT.on && !SCENE.run)) { SCAM.tz = 1; SCAM.tcx = .5; SCAM.tcy = .5; SCAM.follow = null; }
    if (SCAM.follow) { const p = scamPoint(SCAM.follow); if (p) { SCAM.tcx = p[0]; SCAM.tcy = p[1]; } }
    const k = Math.min(1, dt * SCAM.speed); SCAM.z += (SCAM.tz - SCAM.z) * k; SCAM.cx += (SCAM.tcx - SCAM.cx) * k; SCAM.cy += (SCAM.tcy - SCAM.cy) * k;
    if (Math.abs(SCAM.z - 1) < .002 && SCAM.tz === 1) { if (cv.style.transform) cv.style.transform = ''; SCAM.tx = SCAM.ty = 0; SCAM.z = 1; return; }
    const VW = innerWidth, VH = innerHeight, s = Math.min(VW / cv.width, VH / cv.height), w = cv.width * s, h = cv.height * s, x0 = (VW - w) / 2, y0 = (VH - h) / 2, z = SCAM.z;
    let tx = VW / 2 - (x0 + SCAM.cx * w) * z, ty = VH / 2 - (y0 + SCAM.cy * h) * z; tx = Math.min(x0 - x0 * z, Math.max(x0 + w - (x0 + w) * z, tx)); ty = Math.min(y0 - y0 * z, Math.max(y0 + h - (y0 + h) * z, ty));
    SCAM.tx = tx; SCAM.ty = ty; cv.style.transformOrigin = '0 0'; cv.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')'; }; requestAnimationFrame(loop); }
/* ---------- fades: FADE IN, FADE OUT, CUT TO BLACK, DISSOLVE ---------- */
const SFADE = { a: 0, from: 0, to: 0, t0: 0, dur: 0 };
function scriptFade(to, dur) { SFADE.from = SFADE.a; SFADE.to = to; SFADE.t0 = performance.now(); SFADE.dur = Math.max(.001, dur); }
function scriptFadeDraw(g, W, H) { if (typeof RE === 'undefined' || !RE.on) { SFADE.a = 0; return; } const t = Math.min(1, (performance.now() - SFADE.t0) / 1000 / SFADE.dur); SFADE.a = SFADE.from + (SFADE.to - SFADE.from) * t;
  if (SCRIPT.dark && SFADE.a < .72) { g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, W, H); } if (SFADE.a > .001) { g.fillStyle = 'rgba(0,0,0,' + SFADE.a + ')'; g.fillRect(0, 0, W, H); } }
/* ---------- turning one element into steps (or a question for you) ---------- */
const fx = (fn, label) => ({ who: 'me', label: label || 'Script', do: 'fx', fn });
function scriptSteps(el) { const cast = scriptCast(), uncast = scriptNamesIn(el).filter(n => cast[n] == null);
  if (uncast.length && (el.k === 'line' || el.k === 'paren' || el.k === 'act')) { if (el.k === 'act' && !scriptNamesIn(el).some(n => n === uncast[0])) {} else return { ask: { kind: 'cast', name: uncast[0] } }; }
  if (el.k === 'head') { SCRIPT.pScene = (SCRIPT.pSceneN = (SCRIPT.pSceneN || 0) + 1) + '|' + el.t; const parts = el.t.replace(/^(INT|EXT|INT\.?\s*\/\s*EXT|EXT\.?\s*\/\s*INT|I\/E|EST)[.\s]+/i, '').split(/\s+[-–—]\s+/), loc = parts.filter(p => !/^(DAY|NIGHT|MORNING|AFTERNOON|EVENING|DUSK|DAWN|LATER|MOMENTS LATER|CONTINUOUS|SAME|SAME TIME|SUNSET|SUNRISE|MIDNIGHT|NOON)$/.test(p.trim()));
    if (/^EXT/i.test(el.t) && !(S.scriptRooms || {})[loc.join(' - ')]) return { ask: { kind: 'room', loc: loc.join(' - ') || el.t, ext: true } };
    let room = null; for (let k = loc.length; k >= 1 && !room; k--) room = scriptRoomFor(loc.slice(k - 1).join(' - ')) || scriptRoomFor(loc.slice(0, k).join(' - '));
    if (!room) return { ask: { kind: 'room', loc: loc.join(' - ') || el.t } };
    return { steps: [[fx(() => { SCRIPT.sceneNo = (SCRIPT.sceneNo || 0) + 1; SCRIPT.head = SCRIPT.sceneNo + '. ' + el.t; if (room !== RE.room) scriptMoveCast(room); scriptTime(el.t); SCRIPT.dark = false; return .2; }, 'Scene')]], log: 'Scene: ' + el.t }; }
  if (el.k === 'trans') { const t = el.t.toUpperCase();
    if (/^FADE IN/.test(t)) return { steps: [[fx(() => { SFADE.a = 1; scriptFade(0, 1.6); return 1.6; })]], log: 'Fade in' };
    if (/FADE OUT|FADE TO BLACK|IRIS OUT/.test(t)) return { steps: [[fx(() => { scriptFade(1, 1.6); return 1.8; })]], log: 'Fade to black' };
    if (/CUT TO BLACK|BLACK ?OUT|OVER BLACK|THE END|^END/.test(t)) return { steps: [[fx(() => { scriptFade(1, .01); return .4; })]], log: 'Cut to black' };
    if (/DISSOLVE|CROSSFADE|WIPE/.test(t)) return { steps: [[fx(() => { scriptFade(1, .45); setTimeout(() => scriptFade(0, .6), 480); SCAM.tz = 1; SCAM.follow = null; return .5; })]], log: 'Dissolve' };
    return { steps: [[fx(() => { scriptFade(0, .01); SCAM.z = SCAM.tz = 1; SCAM.follow = null; return .05; })]], log: 'Cut' }; }
  if (el.k === 'card') { if (!el.t) return { steps: [] }; const kind = el.kind, strike = kind !== 'super', black = SFADE.a > .5;
    return { steps: [[{ who: 'me', label: 'Titles', do: 'fx', fn: () => { if (kind === 'super') { const all = Object.assign({}, S.cardSpecs || {}); if (!all[el.t]) { all[el.t] = { bg: black ? 'Over black' : 'Over the game', flicker: 'Off', size: 55 }; setS('cardSpecs', all, true); } }
      return titleShow({ kind: kind === 'super' ? 'credit' : kind, text: el.t }, strike) + .2; } }]], log: (kind === 'super' ? 'Super: ' : 'Title card: ') + el.t }; }
  if (el.k === 'paren') { const t = el.t.toLowerCase(); if (/^(beat|pause|a beat|a moment|silence|long pause|then)$/.test(t)) return { steps: [[{ who: 'me', label: 'Beat', do: 'wait', s: /long/.test(t) ? 2.5 : 1.1 }]] };
    const m = t.match(/^(?:to|at|turning to|turns to|looking at|re:?)\s+(.+)$/); if (m) { const who = scriptActor(el.who), tgN = scriptNames(m[1]), tgA = Object.keys(cast).find(n => String(cast[n]) === tgN.trim()); const tgt = tgA ? scriptActor(tgA) : null; if (who && tgt) return { steps: [[{ who, label: el.who, do: 'face', tg: { who: tgt, label: tgA } }]] }; }
    return { steps: [] }; }
  if (el.k === 'line') { let who = scriptActor(el.who); const n = cast[el.who.toUpperCase()], away = /VO|OS|OC/.test(el.ext);
    if (!who) { if (away) who = { ghost: true, X: 0, Z: 0, who: n === 1 ? { hero: true } : { g6: n - 2 } }; else who = scriptBring(n); }
    const h = (el.how || '').toLowerCase(), how = /whisper|quiet|soft|under (his|her) breath|murmur|hush/.test(h) ? { vol: .45, rate: .9 } : /shout|yell|scream|angry|furious|loud|bark|snap/.test(h) ? { pitch: .15, rate: 1.12 } : /sad|tearful|crying|broken|weak|tired/.test(h) ? { pitch: -.1, rate: .85 } : /excited|happy|laugh/.test(h) ? { pitch: .12, rate: 1.08 } : null;
    const text = el.t.replace(/\(([^)]*)\)/g, '').trim(); return { steps: [[{ who, label: el.who + (away ? ' (' + el.ext + ')' : ''), do: 'say', text, how }]] }; }
  if (el.k === 'cam') { const t = el.t.replace(/[.:]\s*$/, ''), rest = t.replace(SC_CAMWORDS, '').replace(/^\s*(ON|TO|WITH|AT|OF)\b/, '').trim(), subj = rest ? scriptNames(rest.toLowerCase()) : '';
    const tgt = (() => { if (!rest) return undefined; const P = scParse('1 turns to ' + subj); const st = P.beats[0] && P.beats[0][0]; if (st && st.tg) return st.tg.who != null ? st.tg.who : st.tg.at; return false; })();
    if (tgt === false) return { ask: { kind: 'place', place: rest.toLowerCase().replace(/^(the|a|an|his|her)\s+/, ''), who: 'me', cam: true } };
    const T = t.toUpperCase(), go = (z, sp, follow) => [[fx(() => { if (tgt === undefined) scamAim(null, z, sp); else { scamAim(tgt, z, sp); SCAM.follow = follow && !Array.isArray(tgt) ? tgt : null; } return .3; })]];
    if (/^(WIDE|ESTABLISHING|BACK TO|PULL BACK|PULL OUT|DOLLY OUT|ZOOM OUT)/.test(T)) return { steps: [[fx(() => { scamAim(null, 1, /PULL|DOLLY|ZOOM/.test(T) ? .8 : 6); return .3; })]], log: 'Camera: wide' };
    if (/^(EXTREME CLOSE|ECU|INSERT)/.test(T)) return { steps: go(2.8, 4), log: 'Camera: extreme close-up' };
    if (/^(CLOSE|CU)/.test(T)) return { steps: go(2.1, 4), log: 'Camera: close on ' + (rest || 'the scene') };
    if (/^(PUSH|DOLLY IN|ZOOM IN|ZOOM ON|ZOOM TO)/.test(T)) return { steps: go(1.6, .6), log: 'Camera: push in' };
    if (/^(TRACK|FOLLOW)/.test(T)) return { steps: go(1.5, 3, true), log: 'Camera: tracking ' + rest };
    if (/^PAN (LEFT|RIGHT)/.test(T)) return { steps: [[fx(() => { SCAM.tz = Math.max(SCAM.tz, 1.35); SCAM.tcx = Math.max(.2, Math.min(.8, SCAM.cx + (/LEFT/.test(T) ? -.3 : .3))); SCAM.speed = .8; SCAM.follow = null; return .3; })]], log: 'Camera: pan' };
    if (/^(MEDIUM|MS|TWO|OVER|OTS|POV|.*'S POV|ANGLE|NEW ANGLE|REVERSE|ON\b|PAN)/.test(T)) return { steps: go(1.4, 3), log: 'Camera: ' + t.toLowerCase() };
    return { steps: go(1.3, 3), log: 'Camera' }; }
  if (el.k === 'act') { const sent = el.t, low = sent.toLowerCase();
    /* the weather and the lights */
    if (/\b(lightning|thunder(clap)?|thunder cracks|a bolt|flash of light)\b/.test(low)) { const pw = /\b(distant|faint|soft|low|rumble)/.test(low) ? 'soft' : /\b(huge|massive|deafening|enormous|violent|crack|explodes|booms)/.test(low) ? 'big' : null; return { steps: [[{ who: 'me', label: 'Storm', do: 'strike', pw }]], log: 'Lightning' }; }
    if (/\blights? (go|goes|went|cut|die|dies|flicker and die|shut) (out|off|dark)|\bgoes dark\b|\bpower (cuts|goes) out|\bplunged into darkness/.test(low)) return { steps: [[fx(() => { SCRIPT.dark = true; return .4; })]], log: 'Lights out' };
    if (/\blights? (come|comes|flick|flicks|snap|snaps) (back )?on\b|\bturns on the light|\bswitches on the light/.test(low)) return { steps: [[fx(() => { SCRIPT.dark = false; return .3; })]], log: 'Lights on' };
    if (/\b(rain|storm|downpour|wind howls)\b/.test(low) && !scriptNamesKnownIn(sent).length) return { steps: [[fx(() => { const R = RE_ROOMS[RE.room]; if (R && R.vars) setS('re3Light', 'Storm', true); else setS('reStormAll', true, true); return .2; })]], log: 'Storm' };
    if (/^(sfx|sound|music|we hear)\b|\b(music (plays|swells|starts|stops|fades)|song plays|phone rings|knock(s|ing)? (at|on) the door|doorbell rings|door slams|glass shatters|gunshot|siren|alarm (rings|blares|goes off))\b/.test(low)) return S.scriptSkipSounds ? { steps: [], log: '(no sound: ' + sent + ')' } : { ask: { kind: 'sound', text: sent } };
    for (const nm of scriptNamesKnownIn(sent)) scriptBring(scriptCast()[nm]);   /* everyone it names is in the room */
    const line = scriptNames(sent), P = scParse(line); if (P.bad.length) { const b = P.bad[0];
      return { ask: b.kind === 'place' ? { kind: 'place', place: b.place.replace(/[.,!;:]+$/, '').replace(/^(the|a|an|his|her|their)\s+/, ''), who: b.who ? b.who.id : 'me', verb: b.verb, raw: sent } : { kind: 'verb', text: sent, who: b.who ? b.who.id : 'me', verb: (b.rest || '').split(/\s+/)[0] } }; }
    const tagged = blkTag(P.beats, el.t, SCRIPT.pScene || '0|'); if (tagged && tagged.ask) return { ask: tagged.ask }; return { steps: P.beats }; }
  return { steps: [] }; }
/* ---------- running it ---------- */
function scriptPlay(text) { if (!RE.on) { scLine('Go into an apartment first: the script plays there.', 'bad'); return; } SCRIPT.els = scriptRead(text); SCRIPT.i = 0; SCRIPT.on = true; SCRIPT.ask = null; SCRIPT.sceneNo = 0; SCRIPT.head = 'Opening'; SCRIPT.pSceneN = 0; SCRIPT.pScene = '0|'; SCRIPT.last = []; SCRIPT.dark = false; SFADE.a = 0; SFADE.to = 0; SCRIPT.skipTo = null;
  scToStart(); SCENE.run = { beats: [], i: -1, act: [], t: 0, script: true }; SCENE.sub = null; scLine('▶ Script: ' + SCRIPT.els.length + ' pieces', 'ok'); scNext(); }
/* the scene runner asks for more when it runs out: the next element's steps, or a stop for a question */
{ const nx = scNext; scNext = function () { const S0 = SCENE.run; if (!S0 || !S0.script) return nx();
    while (S0.i + 1 >= S0.beats.length) { if (SCRIPT.i >= SCRIPT.els.length) break; const el = SCRIPT.els[SCRIPT.i];
      if (SCRIPT.skipTo && el.k !== 'head') { SCRIPT.i++; continue; } SCRIPT.skipTo = null;
      const r = scriptSteps(el); if (r.ask) { scriptAsk(r.ask); return; } SCRIPT.once = null; SCRIPT.i++; if (r.log) scLine(r.log, 'ok'); if (r.steps && r.steps.length) S0.beats.push(...r.steps); }
    if (S0.i + 1 >= S0.beats.length) { SCRIPT.on = false; scriptAskBox(null); } return nx(); }; }
{ const st0 = scStart; scStart = function (a) { if (a.do === 'fx') { try { a.dur = +a.fn() || 0; } catch (e) { a.dur = 0; } return; } return st0(a); }; }
{ const sp = scStop; scStop = function (why) { if (why !== 'The end') { SCRIPT.on = false; scriptAskBox(null); } return sp(why); }; }
/* ---------- asking you ---------- */
function scriptAsk(q) { const S0 = SCENE.run; if (!S0) return; S0.paused = true; SCRIPT.ask = q; for (const a of S0.act) a.done = true; RE.walk = false;
  try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (e) {}
  if ((q.kind === 'place' || q.kind === 'verb') && q.who) { SCTL.q = q.who === 'me' ? null : q.who; const o = scGet(q.who); q.from = [o.X, o.Z, o.dir]; }
  scriptAskBox(q); }
function scriptResume(skip) { const S0 = SCENE.run, q = SCRIPT.ask; SCRIPT.ask = null; scriptAskBox(null); if (!S0) return; if (skip) SCRIPT.i++; S0.paused = false; scNext(); }
function scriptAskBox(q) { let b = document.getElementById('scriptAsk'); if (!q) { if (b) b.style.display = 'none'; return; }
  if (!b) { b = document.createElement('div'); b.id = 'scriptAsk'; b.className = 're-keep'; b.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:75;max-width:min(560px,92vw);background:rgba(24,20,12,.96);border:1px solid #c9a23a;border-radius:10px;padding:12px 14px;color:#f2ead8;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.6)'; document.body.appendChild(b); }
  const btn = (cls, txt, main) => '<button class="' + cls + '" style="margin:8px 6px 0 0;padding:6px 12px;border-radius:6px;cursor:pointer;border:1px solid ' + (main ? '#e8c25a;background:#5a4718;color:#fff3cf;font-weight:600' : '#4a4339;background:#2b2721;color:#eee') + '">' + txt + '</button>';
  const who = q.who ? (q.who === 'me' ? scNum('me') : scNum(q.who)) : null, nm = who != null ? (Object.keys(scriptCast()).find(k => scriptCast()[k] === who) || '') : '', Who = nm ? nm.charAt(0) + nm.slice(1).toLowerCase() + ' (' + who + ')' : String(who), Place = q.place ? q.place.replace(/\b\w/g, c => c.toUpperCase()) : '';
  let h = '<div style="color:#ffd36a;font-weight:700;letter-spacing:.04em;margin-bottom:4px">THE SCRIPT NEEDS YOU</div>';
  if (q.kind === 'cast') { h += '<div>Who plays <b>' + q.name + '</b>?</div><select class="sa-pick" style="margin-top:8px;max-width:100%;background:#0d0c0b;color:#eee;border:1px solid #3a352d;border-radius:5px;padding:4px">' + SKINS.map((k, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '. ' + k[2] + '</option>').join('') + '</select><br>' + btn('sa-ok', 'Cast them as ' + q.name, true) + btn('sa-skip', 'Skip this line'); }
  else if (q.kind === 'place') h += '<div>' + (q.cam ? 'Walk <b>' + Who + '</b> to <b>' + q.place + '</b> (where the camera should look)' : (q.verb === 'face' ? 'Walk <b>' + Who + '</b> to <b>' + q.place + '</b>' : 'Walk <b>' + Who + '</b> to the <b>' + q.place + '</b>')) + ', face the way they should end up, then:</div><div style="opacity:.7;font-size:12px">You\'re moving ' + Who + ' now: stick or arrows (R1 / ] to change who).</div>' + btn('sa-ok', 'Set ' + Place + ' Location', true) + btn('sa-skip', 'Skip');
  else if (q.kind === 'verb') h += '<div>I don\'t know how this looks yet:</div><div style="margin:4px 0;font-style:italic">“' + q.text + '”</div><div style="opacity:.75;font-size:12px">Move ' + Who + ' into place if it matters, then carry on. (Their own moves: sit, jump, punch, kick, flinch.)</div>' + btn('sa-ok', 'Done, carry on', true) + btn('sa-skip', 'Skip') + (q.verb ? btn('sa-never', 'Skip “' + q.verb + '” from now on') : '');
  else if (q.kind === 'sound') h += '<div>There\'s no sound for this yet:</div><div style="margin:4px 0;font-style:italic">“' + q.text + '”</div>' + btn('sa-skip', 'Carry on without it', true) + btn('sa-never', 'Skip sounds from now on');
  else if (q.kind === 'room') h += '<div>' + (q.ext ? 'This scene is outside: <b>' + q.loc + '</b>. Scenes play in the apartments for now. Walk to the room to use for it (or stay here), then:' : 'Which room is <b>' + q.loc + '</b>? Walk him there through the doors (or stay here), then:') + '</div>' + btn('sa-ok', 'Use this room for ' + q.loc, true) + btn('sa-skipsc', 'Skip this scene');
  b.innerHTML = h; b.style.display = 'block';
  const on = (c, f) => { const e = b.querySelector('.' + c); if (e) e.onclick = f; };
  on('sa-skip', () => { scLine('Skipped: ' + (q.text || q.raw || q.place || q.name || ''), 'bad'); if (q.from) scSet(q.who, q.from[0], q.from[1], q.from[2], false); SCTL.q = null; scriptResume(true); });
  on('sa-never', () => { if (q.kind === 'sound') setS('scriptSkipSounds', true, true); scLine('Skipping ' + (q.kind === 'sound' ? 'sounds' : '“' + q.verb + '”') + ' from now on', 'ok'); if (q.kind === 'verb') { const v = Object.assign({}, S.scriptSkipVerbs || {}); v[q.verb] = 1; setS('scriptSkipVerbs', v, true); } SCTL.q = null; scriptResume(q.kind !== 'verb'); });
  on('sa-skipsc', () => { SCRIPT.skipTo = 'head'; scLine('Skipped the scene ' + q.loc, 'bad'); scriptResume(true); });
  on('sa-ok', () => {
    if (q.kind === 'cast') { const n = +b.querySelector('.sa-pick').value, all = Object.assign({}, scriptCast()); all[q.name] = n; setS('scriptCast', all, true); scriptBring(n); scLine(q.name + ' is played by ' + n, 'ok'); scriptResume(false); return; }
    if (q.kind === 'place') { const o = scGet(q.who), all = Object.assign({}, S.reSpots || {}); all[RE.room] = Object.assign({}, all[RE.room] || {}, { [q.place]: [o.X, o.Z, o.dir] }); setS('reSpots', all, true); scLine('Set the ' + q.place + ' location', 'ok');
      if (q.from && !q.cam) scSet(q.who, q.from[0], q.from[1], q.from[2], false); SCTL.q = null; scriptResume(false); return; }   /* back to where they were, then the walk plays out */
    if (q.kind === 'verb') { SCTL.q = null; SCRIPT.once = q.verb; scriptResume(false); return; }   /* the rest of that line still plays; this move just holds */
    if (q.kind === 'room') { const all = Object.assign({}, S.scriptRooms || {}); all[q.loc] = RE.room; setS('scriptRooms', all, true); scLine(q.loc + ' is this room', 'ok'); scriptResume(false); } }); }
/* unknown moves you've said to skip from now on become a short hold */
{ const ps = scParse; scParse = function (text) { const P = ps(text), skip = S.scriptSkipVerbs || {}; P.bad = P.bad.filter(b => { if (b.kind === 'verb' && (skip[(b.rest || '').split(/\s+/)[0]] || SCRIPT.once === (b.rest || '').split(/\s+/)[0])) { P.beats.push([{ who: b.who ? b.who.id : 'me', label: '', do: 'wait', s: .6 }]); return false; } return true; }); return P; }; }
/* Play: a screenplay plays as a script; plain directions play as before */
{ const rn = scRun; scRun = function (text) { if (scriptLooksLikeOne(text)) return scriptPlay(text); return rn(text); }; }
/* load a screenplay file into the box: plain text / Fountain, or Final Draft (.fdx) */
function scriptLoadFile(T) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.txt,.fountain,.fdx,.md,.text'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { let txt = String(r.result); if (/\.fdx$/i.test(f.name) || /<FinalDraft/i.test(txt)) { try { const X = new DOMParser().parseFromString(txt, 'text/xml'), out = [];
          for (const p of X.querySelectorAll('Content > Paragraph')) { const ty = p.getAttribute('Type') || '', t = [...p.querySelectorAll('Text')].map(n => n.textContent).join('').trim(); if (!t) continue;
            if (/Character/.test(ty)) out.push('', t.toUpperCase()); else if (/Dialogue/.test(ty)) out.push(t); else if (/Parenthetical/.test(ty)) out.push(/^\(/.test(t) ? t : '(' + t + ')'); else out.push('', /Heading|Transition|Shot/.test(ty) ? t.toUpperCase() : t); }
          txt = out.join('\n').replace(/^\n+/, ''); } catch (e) {} }
      T.value = txt; setS('sceneText', txt, true); T.dispatchEvent(new Event('input')); scLine('Loaded ' + f.name + ': press ▶ Play to run it', 'ok'); }; r.readAsText(f); }; inp.click(); }
{ const ed = scEditor; scEditor = function (show) { const r = ed(show); const d = SCENE.el; if (d && !d.querySelector('.sc-load')) { const run = d.querySelector('.sc-run'), b = document.createElement('button'); b.className = 'sc-load'; b.textContent = 'Load screenplay…'; b.style.cssText = 'background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 10px;cursor:pointer';
    b.onclick = () => scriptLoadFile(d.querySelector('.sc-t')); run.parentNode.appendChild(b); } return r; }; }
