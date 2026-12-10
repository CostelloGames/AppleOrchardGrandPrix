/* ---------- scenes in the apartments: direct whoever's in the room with words ----------
   Open the editor with / (or the backquote key ` ), or "Scene editor" in DEV. Everyone in the room is cast:
   "he / him" is the one you play, "she / her" is the other person in the room (or the first of them), and anyone can also be
   called by their number (#3, the key you called them with) or their name from the switcher. Write it like stage directions:

       he walks to the sink. he turns to her and says "I'll be back". he curls into a ball on the floor and she leaves the room.

   A full stop or "then" starts the next beat; "and" with a new person in it happens at the same time. Enter runs it (Shift+Enter
   for a new line), Esc or Stop ends it. Spoken lines come up as subtitles, in a letterbox or under whoever says them.
   Places it knows by itself: doors (and the rooms they lead to), windows, lamps, the tub, the middle of the room, the camera.
   Anything else (the sink, the couch, the bed...) you mark once: stand him there, type its name in "Mark a spot", press Mark. */
const SCENE = { on: false, run: null, sub: null, log: [], el: null };
const SC_DOORNAMES = { bath: ['bathroom'], a2bath: ['bathroom'], a3bath: ['bathroom'], bed: ['bedroom'], a2room: ['bedroom', 'room'], a3room: ['bedroom', 'room'],
  living: ['living room', 'lounge'], kitchen: ['kitchen'], a2kitchen: ['kitchen'], a3kitchen: ['kitchen'], entry: ['hall', 'hallway', 'entry'], a2entry: ['hall', 'hallway', 'entry'], a3hall: ['hall', 'hallway'], out: ['front door', 'outside', 'street'] };
/* the cast: the one you play, then everyone called into this room */
/* everyone's number is their number in the character switcher, so it follows the skin: him 1, Generation 6 from 2 on */
function scNum(a) { return a === 'me' ? (FOOT.skin || 0) + 1 : (a.who && a.who.hero ? 1 : a.who.g6 + 2); }
/* rooms of one apartment, and the way through the doors from one to another */
const scApt = (k) => k.startsWith('a2') ? 'a2' : k.startsWith('a3') ? 'a3' : 'a1', scSameApt = (a, b) => !!a && !!b && scApt(a) === scApt(b);
function scRoomPath(from, to) { if (from === to) return []; const seen = { [from]: null }, Q = [from]; while (Q.length) { const r = Q.shift(); for (const g of (RE_ROOMS[r].go || [])) { if (!g.to || !RE_ROOMS[g.to] || g.to in seen) continue; seen[g.to] = [r, g]; if (g.to === to) { const path = []; let k = to; while (seen[k]) { path.unshift(seen[k][1]); k = seen[k][0]; } return path; } Q.push(g.to); } } return null; }
function scRoomNamed(s) { const out = []; for (const k in RE_ROOMS) if (scSameApt(k, RE.room)) for (const n of (SC_DOORNAMES[k] || [])) out.push([n, k]); out.sort((a, b) => b[0].length - a[0].length); for (const [n, k] of out) if (s.startsWith(n) && !/^\s*door/.test(s.slice(n.length))) return k; return null; }
function scDoorFloor(room, g) { const c = g.c ? [g.c[0], g.c[1]] : [(g.b[0] + g.b[2]) / 2, (g.b[1] + g.b[3]) / 2]; return scFloorNear(RE_ROOMS[room], c[0], c[1]); }
function scRoomOf(a) { return a === 'me' ? RE.room : a.room; }
function scCast() { const R = RE.room, mn = scNum('me'), list = [{ id: 'me', names: [String(mn), '#' + mn, 'he', 'him', 'his', 'himself'], label: mn === 1 ? '1 (him)' : mn + ' ' + (SKINS[mn - 1] ? SKINS[mn - 1][2] : '') }];
  for (const q of (RE.mates || [])) if (q.room === R || scSameApt(q.room, R)) { const nm = q.who && q.who.hero ? 'him (another)' : (G6_NAMES[q.who.g6] || 'someone'), n = scNum(q);
    list.push({ id: q, names: [String(n), '#' + n, String(nm).toLowerCase()], label: n + ' ' + nm }); }
  list.sort((a, b) => (a.id === 'me' ? -1 : b.id === 'me' ? 1 : (a.id.room === R ? 0 : 1) - (b.id.room === R ? 0 : 1)));
  const others = list.slice(1); if (others[0]) others[0].names.push('she', 'her', 'hers', 'herself', 'the other', 'them'); return list; }
function scGet(a) { return a === 'me' ? { X: RE.X, Z: RE.Z, dir: RE.dir } : a; }
function scSet(a, X, Z, dir, walk) { if (a === 'me') { RE.X = X; RE.Z = Z; if (dir != null) RE.dir = dir; RE.walk = !!walk; if (FOOT.me) FOOT.me.walk = !!walk; } else { a.X = X; a.Z = Z; if (dir != null) a.dir = a.sdir = dir; a.walk = !!walk; } }
/* places in this room, as floor points */
function scFloorNear(R, u, v) { let best = null, bd = 1e9; for (let r = 0; r <= 420; r += 12) { for (let k = 0; k < Math.max(1, r / 6); k++) { const a = k / Math.max(1, r / 6) * 6.283, uu = u + Math.cos(a) * r, vv = v + Math.sin(a) * r;
      if (reOK(R, uu, vv)) { const d = Math.hypot(uu - u, vv - v); if (d < bd) { bd = d; best = [uu, vv]; } } } if (best) break; } return best ? reToFloor(R, best[0], best[1]) : null; }
function scSpots() { const R = RE_ROOMS[RE.room], out = {}, add = (n, p) => { if (p && !out[n]) out[n] = p; };
  const mk = S.sceneManual ? {} : (S.reSpots || {})[RE.room] || {}; for (const k in mk) add(k, mk[k]);
  for (const g of R.go || []) { const c = g.c ? [g.c[0], g.c[1]] : g.b ? [(g.b[0] + g.b[2]) / 2, (g.b[1] + g.b[3]) / 2] : null; if (!c) continue; const p = scFloorNear(R, c[0], c[1]); if (!p) continue;
    if (g.v || (g.b && g.b[1] > (R.H || 1e9))) { add('camera', p); continue; } add('door', p); for (const n of (SC_DOORNAMES[g.to] || [g.to])) { add(n, p); add(n + ' door', p); } }
  for (const L of (R.lights || R.lightsV || [])) { const p = scFloorNear(R, L.u, L.fv || L.v + 200); add(L.v < 130 ? 'lamp' : 'window', p); add('light', p); }
  if (R.tub) { const t = R.tub, u = t.reduce((s, q) => s + q[0], 0) / t.length, v = t.reduce((s, q) => s + q[1], 0) / t.length; add('tub', scFloorNear(R, u, v)); add('bath', out.tub); add('bathtub', out.tub); }
  const W = R.walk, cu = W.reduce((s, q) => s + q[0], 0) / W.length, cv = W.reduce((s, q) => s + q[1], 0) / W.length; add('middle', scFloorNear(R, cu, cv)); add('center', out.middle); add('centre', out.middle);
  for (const [k, v] of Object.entries(scGrid(R))) { out[k] = v; }   /* the stage grid wins over the old "middle" */
  if (!out.camera) { const H = Math.max(...W.map(q => q[1])); add('camera', scFloorNear(R, cu, H - 10)); } add('front', out.camera); return out; }
/* where things are in the frame: BACK (far from the camera) / CENTER / FORWARD (close to it), each LEFT / CENTER / RIGHT of the picture */
const SC_GRIDC = {};
/* not on a doorway or the strip that cuts to the next room */
function scInGo(R, u, v) { for (const g of R.go || []) { if (g.c && Math.hypot(u - g.c[0], v - g.c[1]) < g.c[2] + 25) return true; if (g.b && !(R.H && g.b[1] > R.H) && u >= g.b[0] - 20 && u <= g.b[2] + 20 && v >= g.b[1] - 30 && v <= g.b[3] + 30) return true; } return false; }
/* nobody stands dead in front of the lens: these names still say where to LOOK, but walking or standing there lands forward-left or forward-right instead, on their own side */
const SC_FC = /^(forward|front|downstage|near) (center|centre)$|^(forward|downstage|camera|front|c1)$/;
function scFloorSamples(R, vCut) { const W = R.walk, us = W.map(q => q[0]), vs = W.map(q => q[1]), out = []; for (let v = Math.min(...vs); v <= Math.min(Math.max(...vs), vCut); v += 6) for (let u = Math.min(...us); u <= Math.max(...us); u += 8) if (reOK(R, u, v) && !scInGo(R, u, v)) { const [X, Z] = reToFloor(R, u, v); out.push({ X, Z, u, v }); } return out; }
function scGrid(R) { const vCut = R.H ? R.H + reExit() - 40 : 1e9, ck = (R.key || RE.room) + '|' + vCut; if (SC_GRIDC[ck]) return SC_GRIDC[ck];   /* never past the line where the camera cuts to the next room */ const W = R.walk, us = W.map(q => q[0]), vs = W.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), out = {};
  const cols = { left: u0 + (u1 - u0) / 6, center: (u0 + u1) / 2, right: u1 - (u1 - u0) / 6 };
  for (const [cn, u0c] of Object.entries(cols)) { let u = u0c, smp = []; for (const du of [0, 30, -30, 60, -60, 120, -120]) { smp = []; for (let v = v0; v <= v1; v += 3) if (reOK(R, u0c + du, v) && !scInGo(R, u0c + du, v) && v < vCut) smp.push({ v, Z: reToFloor(R, u0c + du, v)[1] }); if (smp.length > 3) { u = u0c + du; break; } }
    const pt = (v) => scFloorNear(R, u, v); let rows;
    if (!smp.length) rows = { back: pt(v0 + (v1 - v0) * .15), mid: pt((v0 + v1) / 2), fwd: pt(v1 - (v1 - v0) * .3) };
    else { const Zs = smp.map(q => q.Z), zn = Math.min(...Zs), zf = Math.max(...Zs), at = (z) => pt(smp.reduce((a, q) => Math.abs(q.Z - z) < Math.abs(a.Z - z) ? q : a).v);   /* measured in steps from the camera: BACK by the far wall, CENTER halfway, FORWARD a good way short of the lens */
      rows = { back: at(zf - (zf - zn) * .1), mid: at(zn + (zf - zn) * .5), fwd: at(zn + (zf - zn) * .25) }; }
    const C = cn === 'center' ? ['center', 'centre'] : [cn];
    for (const c of C) { for (const n of ['back ' + c, 'upstage ' + c, 'far ' + c]) out[n] = rows.back; for (const n of ['forward ' + c, 'front ' + c, 'downstage ' + c, 'near ' + c]) out[n] = rows.fwd; out[c] = rows.mid; out['middle ' + c] = rows.mid; out[c + ' stage'] = rows.mid; }
    if (cn === 'center') { out.middle = rows.mid; out.back = rows.back; out.forward = rows.fwd; out.upstage = rows.back; out.downstage = rows.fwd; out['center stage'] = rows.mid; } }
  { const F = scFloorSamples(R, vCut); if (F.length) { const Zs = F.map(q => q.Z), zn = Math.min(...Zs), zf = Math.max(...Zs);
      [.14, .32, .5, .7, .9].forEach((fr, ri) => { const z = zn + (zf - zn) * fr, band = F.filter(q => Math.abs(q.Z - z) < (zf - zn) * .07); const xs = (band.length ? band : F).map(q => q.X).sort((a, b) => a - b), x0 = xs[Math.floor(xs.length * .06)], x1 = xs[Math.floor(xs.length * .94)];
        'abcde'.split('').forEach((c, ci) => { const x = x0 + (x1 - x0) * (.1 + ci * .2); let b = null, bd = 1e9; for (const q of F) { const d = Math.hypot(q.X - x, (q.Z - z) * 1.4); if (d < bd) { bd = d; b = q; } } out[c + (ri + 1)] = [b.X, b.Z]; }); }); } }
  out['stage left'] = out.left; out['stage right'] = out.right; out['camera left'] = out.left; out['camera right'] = out.right; out['frame left'] = out.left; out['frame right'] = out.right;
  return (SC_GRIDC[ck] = out); }
/* ---------- reading the directions ---------- */
function scParse(text) { const quotes = [], cards = [];
  text = text.replace(/^\s*(?:a |the )?(title card|title|credits?|card)\b\s*:?\s*(?!s\b)([^\n]+)$/gim, (all, k, x) => /^(title card|credits?|card)$/i.test(k) || /^title$/i.test(k) && /:/.test(all) ? all.replace(/^\s*(?:a |the )?(title card|title|credits?|card)\b\s*:?\s*/i, (k.toLowerCase() === 'title card' || /^title/i.test(k) ? 'title' : 'credit') + ': ').replace(/:\s*["“](.*)["”]\s*(\(.*\))?\s*$/, ': $1 $2') : all);
  text = text.replace(/^\s*(title|credits?|card)\s*:\s*(.+)$/gim, (_, k, x) => { let hold = null; x = x.replace(/\(\s*(\d+(\.\d+)?)\s*s(ec(onds?)?)?\s*\)\s*$/i, (_, n) => { hold = +n; return ''; }).trim(); return '\n¤' + (cards.push({ kind: /^title/i.test(k) ? 'title' : 'credit', text: x, hold }) - 1) + '¤\n'; });
  let t = text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/"([^"]*)"/g, (_, q) => ' §' + (quotes.push(q) - 1) + '§ ');
  t = t.replace(/^\s*([^:\n]{1,30}):\s*([^\n]+)$/gm, (all, who, said) => /§/.test(said) ? all : who + ' says §' + (quotes.push(said.trim()) - 1) + '§');   /* he: I'll be back */
  t = t.toLowerCase();   /* CAPITALISED names and places read the same as lower case; quoted lines are already set aside */
  const cast = scCast(), beats = [], bad = [], pend = []; let subj = null;
  const findWho = (s) => { s = s.trim(); for (const c of cast) for (const n of c.names) { const re = new RegExp('^(the )?' + n.replace(/[#.*+?^${}()|[\]\\]/g, '\\$&') + '\\b'); if (re.test(s)) return [c, s.replace(re, '').trim()]; } return [null, s]; };
  const findTarget = (s) => { s = s.replace(/^(over |back |up |right |straight |slowly |quickly )+/, '').replace(/^(to|towards?|toward|at|into|in|by|near|next to|beside|up to)\s+/, '').replace(/^(the|his|her|their|a)\s+/, '').trim();
    for (const c of cast) for (const n of c.names) if (new RegExp('^' + n.replace(/[#.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(s)) return { who: c.id, label: c.label };
    const rk = scRoomNamed(s); if (rk) return { room: rk, label: 'the ' + s.split(/\s+/).slice(0, s.startsWith('living') ? 2 : 1).join(' ') };
    const sp = scSpots(), keys = Object.keys(sp).sort((a, b) => b.length - a.length); for (const k of keys) if (s.startsWith(k)) return { at: sp[k], label: 'the ' + k, fc: SC_FC.test(k) };
    return s ? { miss: s } : null; };
  for (const sentence of t.split(/[.;!?\n]+|\bthen\b/)) { let group = []; if (/^(play )?(the )?(titles|title cards|credits)$/i.test(sentence.trim())) { beats.push([{ who: 'me', label: 'Titles', do: 'titles' }]); continue; } const cm = sentence.trim().match(/^¤(\d+)¤$/); if (cm) { beats.push([Object.assign({ who: 'me', label: 'Titles', do: 'card' }, cards[+cm[1]])]); continue; } const parts = sentence.split(/,|\band\b/).map(x => x.trim()).filter(Boolean);
    for (const raw of parts) { const tc = raw.match(/^(?:a |the )?(title card|title|credit|card)s?\s*:?\s*§(\d+)§/i); if (tc) { if (group.length) { beats.push(group); group = []; } beats.push([{ who: 'me', label: 'Titles', do: 'card', kind: /^title/i.test(tc[1]) ? 'title' : 'credit', text: quotes[+tc[2]] }]); continue; }
      if (/^(a |the )?((big|huge|massive|loud|soft|small|distant|faint|little|quiet)\s+)?(lightning|thunder|thunderclap|flash of lightning|strike|bolt)\b/i.test(raw)) { if (group.length) { beats.push(group); group = []; }
        const n = raw.match(/(\d+)/), pw = n ? +n[1] : /\b(big|huge|massive|loud)\b/i.test(raw) ? 'big' : /\b(soft|small|distant|faint|little|quiet)\b/i.test(raw) ? 'soft' : null; beats.push([{ who: 'me', label: 'Storm', do: 'strike', pw }]); continue; }
      let [w, rest] = findWho(raw.replace(/^(and|so|now|finally|suddenly|slowly)\s+/, '')); const newSubj = w && subj && w.id !== subj.id; if (w) subj = w; if (!subj) subj = cast[0];
      const who = subj.id, q = (rest.match(/§(\d+)§/) || [])[1], step = { who, label: subj.label, raw };
      rest = rest.replace(/^(slowly|quickly|then|finally|just)\s+/, '');
      if (w && !rest) { pend.push(w); continue; }   /* "1 and 5 are at the door": 1 waits for the verb */
      if (/^(starts?|begins?|is|are|stands?|stays?|waits?) *(at|by|in|near|beside|next to|on|here|there)\b/.test(rest) && !/\d+(\.\d+)? *(s|sec|seconds?)\b/.test(rest)) { const r2 = rest.replace(/^(starts?|begins?|is|are|stands?|stays?|waits?)\s*/, ''), tg = /^(here|there)\b/.test(r2) ? { here: true, label: 'where they are' } : findTarget(r2);
        if (tg && tg.miss) { bad.push({ raw, kind: 'place', who: subj, place: tg.miss, verb: 'start' }); continue; } for (const pw of [...pend, subj]) beats.unshift([{ who: pw.id, label: pw.label, do: 'place', tg }]); pend.length = 0; continue; }
      if (/^(turns?|looks?|faces?|glances?|spins?|watch(es)?|stares?|gazes?|eyes|regards?|peers?)\b/.test(rest)) { const tg = /\baway\b/.test(rest) ? { away: true } : findTarget(rest.replace(/^\w+\s*(around|round|back)?\s*/, '').replace(/§\d+§.*/, '')); if (tg && tg.miss) { bad.push({ raw, kind: 'place', who: subj, place: tg.miss, verb: 'face' }); continue; } Object.assign(step, { do: 'face', tg }); }
      else if (q != null && (/^(says?|tells?|whispers?|shouts?|yells?|asks?|replies|answers?|mutters?|cries|screams?|calls?|adds?)\b/.test(rest) || /^§\d+§$/.test(rest))) Object.assign(step, { do: 'say', text: quotes[+q] });
      else if (/^(enters?|comes? in(side)?|steps? (in|inside|into the room)|walks? in(side)?$|walks? in\b(?! to)|arrives?|appears? (in|at) the door(way)?)\b/.test(rest)) step.do = 'enter';
      else if (/^(leaves?|exits?|storms? out|walks? out|goes out|gets? out|heads? out)\b/.test(rest)) { const tg = findTarget(rest.replace(/^(leaves?|exits?|storms? out|walks? out|goes out|gets? out|heads? out)\s*(of\s*)?(the room|the apartment)?\s*(through|by|via|to)?\s*/, '')); Object.assign(step, { do: 'leave', tg: tg && !tg.miss ? tg : null }); }
      else if (/^(walks?|goes|go|heads?|steps?|moves?|wanders?|crosses|runs?|hurries|rushes|races?|backs?|approach(es)?|strolls?|paces?|drifts?|edges?|shuffles?|returns?)\b/.test(rest)) { const run = /^(runs?|hurries|rushes|races?)/.test(rest), r2 = rest.replace(/^\w+\s*/, '');
        if (/^(away|off|back)\b/.test(r2)) { const f = r2.match(/from\s+(.*)/); const tg = f ? findTarget(f[1]) : null; Object.assign(step, { do: 'away', run, tg: tg && !tg.miss ? tg : null, dist: 2.2 }); }
        else { const tg = findTarget(r2); if (!tg || tg.miss) { bad.push({ raw, kind: 'place', who: subj, place: tg ? tg.miss : r2, verb: run ? 'run' : 'walk' }); continue; } Object.assign(step, { do: 'walk', run, tg }); } }
      else if (/^(sits?|curls?|crouches|crouch|collapses?|slumps?|lies|lie|kneels?|squats?|huddles?|sinks?|drops?)\b/.test(rest)) step.do = 'sit';
      else if (/^(stands?|gets? up|rises?|gets? to (his|her) feet)\b/.test(rest)) step.do = 'stand';
      else if (/^(jumps?|leaps?|hops?)\b/.test(rest)) step.do = 'jump';
      else if (/^(punch(es)?|hits?|swings?)\b/.test(rest)) { step.do = 'punch'; step.tg = findTarget(rest.replace(/^\w+\s*(at\s*)?/, '')); }
      else if (/^(kicks?)\b/.test(rest)) { step.do = 'kick'; step.tg = findTarget(rest.replace(/^\w+\s*(at\s*)?/, '')); }
      else if (/^(flinch(es)?|startles?|jumps? back|recoils?|cowers?|winces?)\b/.test(rest)) step.do = 'flinch';
      else if (/^(waits?|pauses?|beat|stays?|holds?|freezes?)\b/.test(rest) || /^(a )?(beat|pause|moment)\b/.test(raw)) { const n = (rest.match(/(\d+(\.\d+)?)/) || [])[1]; Object.assign(step, { do: 'wait', s: n ? +n : 1.5 }); }
      else if (S.animAsk || !/^[a-z]/i.test(rest)) { bad.push({ raw, kind: 'verb', who: subj, rest }); continue; }
      else Object.assign(step, { do: 'ph', rest, raw });   /* no animation for it: written down, and a stand-in plays */
      if (step.tg && step.tg.miss) step.tg = null;
      /* a new person after "and" acts at the same time; the same person carries on after what came before */
      if (group.length && !newSubj) { beats.push(group); group = []; } group.push(step); for (const pw of pend) group.push(Object.assign({}, step, { who: pw.id, label: pw.label })); pend.length = 0; }
    if (group.length) beats.push(group); }
  return { beats, bad }; }
/* ---------- starting spots: every Play puts everyone back where the scene starts (teleports), and brings back whoever left ----------
   The first Play in a room remembers where everyone is standing; "Set starting spots" takes it again from wherever they are now.
   Lines like "5 starts at the front door" or "1 and 5 are at the window" put people there at the top of every Play. */
function scSnap() { SCENE.start = { room: RE.room, me: [RE.X, RE.Z, RE.dir], mates: (RE.mates || []).filter(q => scSameApt(q.room, RE.room)).map(q => [q, q.X, q.Z, q.dir, q.room]) }; }
function scToStart() { const st = SCENE.start; if (!st || !scSameApt(st.room, RE.room)) { scSnap(); return; } if (st.room !== RE.room) rePlace(st.room, reToPic(RE_ROOMS[st.room], st.me[0], st.me[1]).slice(0, 2), st.me[2] * 180 / Math.PI); [RE.X, RE.Z, RE.dir] = st.me; RE.walk = false;
  for (const [q, X, Z, dir, room] of st.mates) { if (!RE.mates.includes(q)) RE.mates.push(q); Object.assign(q, { X, Z, dir, sdir: dir, walk: false, room: room || st.room }); }
  if (FOOT.me && FOOT.me.animS) { FOOT.me.animS.sit = 0; FOOT.me.animS.sf = 0; FOOT.me.animS.act = null; } }
/* ---------- playing it ---------- */
function scLine(s, c) { SCENE.log.push([s, c]); if (SCENE.log.length > 60) SCENE.log.shift(); scLogDraw(); }
function scRun(text) { if (!RE.on) { const cards = /^\s*(play )?(the )?(titles|title cards|credits)\s*$/im.test(text) ? titleCards() : []; if (cards.length) { titlesPlay(cards); scLine('Titles: ' + cards.length + ' cards', 'ok'); return; } scLine('Go into an apartment first: scenes play in the room you\'re in. (Titles play anywhere: Titles tab.)', 'bad'); return; }
  if (S.titlesFirst && titleCards().length && !/^\s*(play )?(the )?(titles|title cards|credits)\s*$/im.test(text)) text = 'titles\n' + text; const P = scParse(text);
  const srcL = text.split('\n'), lineOf = (frag) => { const f = String(frag).toLowerCase().replace(/§\d+§/g, '').trim().slice(0, 18); const i = srcL.findIndex(l => l.toLowerCase().includes(f)); return i >= 0 ? 'line ' + (i + 1) + ': ' : ''; };
  for (const b of P.bad) scLine('Didn\'t understand ' + lineOf(b.raw) + b.raw, 'bad'); if (!P.beats.length) { scLine('Nothing to play.', 'bad'); return; }
  for (const q of RE.mates || []) if (q.room === RE.room) q.sdir = q.dir;
  scToStart(); if (S.sceneStartStrike !== false) strikeNow(); SCENE.run = { beats: P.beats, i: -1, act: [], t: 0 }; SCENE.sub = null; scLine('▶ ' + P.beats.length + ' beat' + (P.beats.length > 1 ? 's' : ''), 'ok'); scNext(); }
function scStop(why) { if (why !== 'The end') { TITLES.q = []; TITLES.wait = []; TITLES.cur = null; } if (!SCENE.run) return; SCENE.run = null; SCENE.sub = null; RE.walk = false; for (const q of RE.mates || []) { q.walk = false; delete q.sdir; } scLine('■ ' + (why || 'Stopped'), 'ok'); }
function scNext() { const S0 = SCENE.run; S0.i++; if (S0.i >= S0.beats.length) { scStop('The end'); return; } S0.act = S0.beats[S0.i].map(st => Object.assign({ t: 0, done: false }, st)); for (const a of S0.act) scStart(a); }
function scTargetXZ(tg) { if (!tg) return null; if (tg.at) return tg.at; if (tg.who) { const o = scGet(tg.who); return [o.X, o.Z]; } return null; }
function scStart(a) { const me = a.who === 'me', hero = me && FOOT.me && heroIsHim(FOOT.me), o = scGet(a.who);
  const says = (t) => scLine(a.label + ': ' + t, 'say');
  if (a.do === 'say') { SCENE.sub = { who: a.who, text: a.text, until: performance.now() + (1.4 + a.text.length * .065) * 1000 }; a.dur = 1.4 + a.text.length * .065; says('"' + a.text + '"'); return; }
  if (a.do === 'face') { const p = a.tg && a.tg.away ? null : scTargetXZ(a.tg); let d; if (a.tg && a.tg.away) { const other = scCast().find(c => c.id !== a.who); const q = other ? scGet(other.id) : null; d = q ? Math.atan2(o.Z - q.Z, o.X - q.X) : o.dir + Math.PI; } else d = p ? Math.atan2(p[1] - o.Z, p[0] - o.X) : o.dir; a.to = d; a.dur = .45; scLine(a.label + ' turns ' + (a.tg && a.tg.away ? 'away' : 'to ' + (a.tg ? a.tg.label : '…')), 'ok'); return; }
  if ((a.do === 'walk' || a.do === 'leave') && a.tg && a.tg.room) { const from = scRoomOf(a.who), hops = scRoomPath(from, a.tg.room); if (!hops) { a.done = true; scLine(a.label + ': no way to ' + a.tg.label + ' from here', 'bad'); return; }
    if (!hops.length) { a.done = true; scLine(a.label + ' is already in ' + a.tg.label, 'ok'); return; }
    if (a.who !== 'me' && from !== RE.room) { const last = hops[hops.length - 1], [X, Z] = reToFloor(RE_ROOMS[last.to], last.at[0], last.at[1]); Object.assign(a.who, { room: last.to, X, Z, dir: (last.face ?? 90) * Math.PI / 180, walk: false }); a.done = true; scLine(a.label + ' goes to ' + a.tg.label, 'ok'); return; }
    a.hops = hops; a.p = scDoorFloor(from, hops[0]); a.stop = .25; a.stuck = 0; a.thru = true; if (me && FOOT.me && FOOT.me.animS && FOOT.me.animS.sit) FOOT.me.animS.sit = 3; scLine(a.label + (a.run ? ' runs to ' : ' walks to ') + a.tg.label, 'ok'); return; }
  if ((a.do === 'walk' || a.do === 'place') && a.tg && a.tg.fc) { const sp = scSpots(), side = /c1/.test(a.tg.label) ? (o.X >= 0 ? 'd1' : 'b1') : o.X >= 0 ? 'forward right' : 'forward left'; a.tg = { at: sp[side], label: 'the ' + side + ' (not dead centre in front of the camera)' }; }
  if (a.do === 'enter') { const sp = scSpots(), door = sp.door || sp['back center'], mid = sp.center || sp.middle; if (a.who !== 'me' && a.who.room !== RE.room) a.who.room = RE.room; if (door && !a.inside) scSet(a.who, door[0], door[1], null, false);
    const d = door && mid ? Math.hypot(mid[0] - door[0], mid[1] - door[1]) : 0, k = d ? Math.min(1, 1.3 / d) : 0; a.p = door && mid ? [door[0] + (mid[0] - door[0]) * k, door[1] + (mid[1] - door[1]) * k] : [o.X, o.Z]; a.stop = .1; a.stuck = 0; scLine(a.label + ' comes in', 'ok'); return; }
  if (a.do === 'walk' || a.do === 'leave' || a.do === 'away') { let p = scTargetXZ(a.tg);
    if (a.do === 'leave' && !p) { const sp = scSpots(); p = sp.door || sp.camera; }
    if (a.do === 'away') { let dir = o.dir; if (a.tg) { const q = scTargetXZ(a.tg); dir = Math.atan2(o.Z - q[1], o.X - q[0]); } else { const other = scCast().find(c => c.id !== a.who); if (other) { const q = scGet(other.id); dir = Math.atan2(o.Z - q.Z, o.X - q.X); } } p = [o.X + Math.cos(dir) * a.dist, o.Z + Math.sin(dir) * a.dist]; }
    if (!p) { a.done = true; scLine(a.label + ': nowhere to go', 'bad'); return; } a.p = p; a.stop = a.tg && a.tg.who ? .75 : .12; a.stuck = 0;
    if (me && FOOT.me && FOOT.me.animS && FOOT.me.animS.sit) FOOT.me.animS.sit = 3; scLine(a.label + (a.do === 'leave' ? ' leaves' : a.do === 'away' ? ' walks away' : (a.run ? ' runs to ' : ' walks to ') + a.tg.label), 'ok'); return; }
  if (['sit', 'stand', 'jump', 'punch', 'kick', 'flinch'].includes(a.do)) { if (!hero) { scLine(a.label + ' has no "' + a.do + '" animation yet, so they hold still', 'bad'); a.dur = .6; return; }
    if (a.tg) { const p = scTargetXZ(a.tg); if (p) RE.dir = Math.atan2(p[1] - RE.Z, p[0] - RE.X); }
    const A = heroAS(FOOT.me); if (a.do === 'sit') { if (!A.sit || A.sit === 3) heroSitToggle(FOOT.me); a.dur = 1.3; } else if (a.do === 'stand') { if (A.sit) A.sit = 3; a.dur = 1; } else { A.act = null; heroAct(FOOT.me, a.do); a.dur = .8; }
    scLine(a.label + ' ' + { sit: 'sits / curls up', stand: 'gets up', jump: 'jumps', punch: 'punches', kick: 'kicks', flinch: 'flinches' }[a.do], 'ok'); return; }
  if (a.do === 'card') { a.dur = titleShow({ kind: a.kind, text: a.text, hold: a.hold }, true) + .3; scLine('⚡ ' + (a.kind === 'title' ? 'Title card' : 'Credit') + ': ' + a.text, 'ok'); return; }
  if (a.do === 'strike') { const i = a.pw != null ? strikePick(a.pw) : null; strikeNow(i); a.dur = .6; scLine('⚡ Lightning' + (i != null ? ' (strike ' + (i + 1) + ', intensity ' + THUNDER_INT[i] + ')' : ''), 'ok'); return; }
  if (a.do === 'place') { const p = a.tg && !a.tg.here ? scTargetXZ(a.tg) : null; if (p) { const R = RE_ROOMS[RE.room]; let q = p.slice(); for (const k of [0, .6, -.6, 1.2, -1.2]) { q = [p[0] + k, p[1]]; const [u, v] = reToPic(R, q[0], q[1]); if (reOK(R, u, v) && !scCast().some(c => c.id !== a.who && Math.hypot(scGet(c.id).X - q[0], scGet(c.id).Z - q[1]) < .45)) break; } scSet(a.who, q[0], q[1], null, false); }   /* two people at one spot stand side by side */ a.dur = 0; scLine(a.label + ' starts at ' + (a.tg ? a.tg.label : 'their spot'), 'ok'); return; }
  if (a.do === 'titles') { const cards = titleCards(); if (!cards.length) { scLine('No title cards written yet (Titles tab)', 'bad'); a.dur = 0; return; } a.dur = titlesPlay(cards); scLine('⚡ Titles: ' + cards.length + ' card' + (cards.length > 1 ? 's' : ''), 'ok'); return; }
  if (a.do === 'wait') { a.dur = a.s; return; } a.done = true; }
function scTick(dt) { const S0 = SCENE.run; if (!S0 || S0.paused) return; const R = RE_ROOMS[RE.room], sp = (+(S.reSpeed ?? 100)) / 100;
  for (const a of S0.act) { if (a.done) continue; a.t += dt; const o = scGet(a.who);
    if (a.do === 'face') { let d = a.to - o.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); scSet(a.who, o.X, o.Z, o.dir + d * Math.min(1, dt * 10), false); if (a.t >= a.dur) { scSet(a.who, o.X, o.Z, a.to, false); a.done = true; } continue; }
    if (a.p) { const dx = a.p[0] - o.X, dz = a.p[1] - o.Z, L = Math.hypot(dx, dz);
      if (L <= a.stop && a.hops && a.hops.length) { const h = a.hops.shift(), R2 = RE_ROOMS[h.to], [X, Z] = reToFloor(R2, h.at[0], h.at[1]), d = (h.face ?? 90) * Math.PI / 180;   /* through the door */
        if (a.who === 'me') { const others = S0.act.filter(b => b !== a && !b.done && b.who !== 'me'); rePlace(h.to, h.at, h.face ?? 90); SCAM.tz = 1; SCAM.follow = null; RE.walk = true; }
        else { Object.assign(a.who, { room: h.to, X, Z, dir: d, sdir: d }); if (h.to !== RE.room) { const last = a.hops.length ? a.hops[a.hops.length - 1] : h; if (a.hops.length) { const [X2, Z2] = reToFloor(RE_ROOMS[last.to], last.at[0], last.at[1]); Object.assign(a.who, { room: last.to, X: X2, Z: Z2 }); } a.hops = []; a.done = true; a.who.walk = false; continue; } }
        if (a.hops.length) { a.p = scDoorFloor(h.to, a.hops[0]); a.stuck = 0; continue; } a.done = true; if (a.who === 'me') RE.walk = false; else a.who.walk = false; continue; }
      if (L <= a.stop) { scSet(a.who, o.X, o.Z, a.p[2] != null && a.do !== 'away' ? a.p[2] : null, false); a.done = true; if (a.do === 'leave' && a.who !== 'me') { RE.mates = RE.mates.filter(q => q !== a.who); scLine(a.label + ' is gone', 'ok'); } continue; }
      const v = (a.run ? 2.6 : 1.25) * sp * dt, dir = Math.atan2(dz, dx); let nx = o.X + dx / L * Math.min(v, L), nz = o.Z + dz / L * Math.min(v, L);
      const ok = (X, Z) => { if (Z < .3 && !a.thru) return false; const [u, w] = reToPic(R, X, Z); return reOK(R, u, w) || ((a.do === 'leave' || a.thru) && L < .9); };
      if (!ok(nx, nz)) { if (ok(nx, o.Z)) nz = o.Z; else if (ok(o.X, nz)) nx = o.X; else { a.stuck += dt; nx = o.X; nz = o.Z; } }
      if (a.stuck > .7 && a.thru && a.hops && a.hops.length && L < 1.6) { a.p = [o.X, o.Z]; continue; }   /* close enough to the door: through it */
      if (a.stuck > .7) { scSet(a.who, o.X, o.Z, null, false); a.done = true; if (a.do === 'leave' && a.who !== 'me') { RE.mates = RE.mates.filter(q => q !== a.who); scLine(a.label + ' is gone', 'ok'); } else scLine(a.label + ' couldn\'t get any closer', 'bad'); continue; }
      scSet(a.who, nx, nz, dir, true); if (a.who !== 'me') a.who.t += dt * (a.run ? 1.6 : 1); else RE.t += dt * (a.run ? 1.6 : 1); continue; }
    if (a.t >= (a.dur || 0)) a.done = true; }
  if (S0.act.every(a => a.done)) scNext(); }
/* while a scene plays, nobody answers the controls, and the people in it stop turning to watch you */
const scLive = () => !!(SCENE.run && !SCENE.run.paused && !(typeof PERF !== 'undefined' && PERF.active));
{ const st = reStep; reStep = function (dt) { if (!scLive()) return st(dt); const m = FOOT.me; if (m) { heroAnimTick(m, dt, false); m.walk = RE.walk; if (RE.walk && m.animS && !m.animS.act && !m.animS.sit) m.anim = null; }
    for (const q of RE.mates || []) { if (q.room !== RE.room) continue; if (!q.walk) q.t += dt; if (q.sdir != null && !q.walk) q.dir = q.sdir; } RE.t += RE.walk ? 0 : dt; scTick(dt); }; }
{ const lv = reLeave; reLeave = function () { if (SCENE.run) { scStop('Stopped (Esc)'); return; } return lv.apply(this, arguments); }; }
/* ---------- subtitles ---------- */
{ const dr = reDraw; reDraw = function () { const r = dr.apply(this, arguments); try { scSubs(); } catch (e) {} return r; }; }
function scSubs() { const mode = S.sceneSubs || 'Letterbox', c = reCanvas(), g = c.getContext('2d'), W = c.width, H = c.height; if (RE.map) return;
  if (SCENE.el && SCENE.el.style.display !== 'none') { const R = RE_ROOMS[RE.room]; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';   /* their numbers, on their middles */
    const mk = S.sceneManual ? {} : (S.reSpots || {})[RE.room] || {}; for (const k in mk) { const [u, v, sc] = reToPic(R, mk[k][0], mk[k][1]), r = Math.max(5, sc * .06); g.strokeStyle = '#ffd400'; g.lineWidth = Math.max(2, r * .35); g.beginPath(); g.moveTo(u - r, v - r * .5); g.lineTo(u + r, v + r * .5); g.moveTo(u + r, v - r * .5); g.lineTo(u - r, v + r * .5); g.stroke();
      const fz2 = Math.max(12, Math.min(26, sc * .11)); g.font = '600 ' + fz2 + 'px ui-monospace, monospace'; g.lineWidth = fz2 * .25; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(k, u, v + r + fz2 * .7); g.fillStyle = '#ffd400'; g.fillText(k, u, v + r + fz2 * .7); }
    for (const c0 of scCast()) { if (c0.id !== 'me' && c0.id.room !== RE.room) continue; const o = scGet(c0.id), [u, v, sc] = reToPic(R, o.X, o.Z), lift = typeof rePersp === 'function' ? 1 : 1, y = v - sc * .95 * lift, fz = Math.max(14, Math.min(40, sc * .2)); g.font = '700 ' + fz + 'px ui-monospace, monospace';
      const n = String(scNum(c0.id)); g.lineWidth = fz * .28; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(n, u, y); g.fillStyle = '#ffd400'; g.fillText(n, u, y); } g.restore(); }
  return; }
function scSubsTop(g, W, H) { const mode = S.sceneSubs || 'Letterbox'; if (typeof RE === 'undefined' || !RE.on || RE.map) return; const cv = reCanvas(), map = scScreenMap();
  if (SCENE.run && mode === 'Letterbox') { const bh = Math.round(map.h * .11 * map.z); g.fillStyle = '#000'; g.fillRect(0, 0, W, map.y0 + bh); g.fillRect(0, map.y0 + map.h - bh, W, H); }
  const sb = SCENE.sub; if (!sb || performance.now() > sb.until || mode === 'Off') return;
  const fs = Math.round(map.h * .042); g.font = '600 ' + fs + 'px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let x = W / 2, y = map.y0 + map.h - map.h * .055;
  if (mode === 'Under the speaker' && !(sb.who && sb.who.ghost)) { const o = scGet(sb.who), [u, v] = reToPic(RE_ROOMS[RE.room], o.X, o.Z), pt = map.pt(u, v); x = Math.max(W * .2, Math.min(W * .8, pt[0])); y = Math.min(H - fs, pt[1] + fs * 1.1); }
  const lines = scWrap(g, sb.text, W * .7); lines.forEach((ln, i) => { const yy = y - (lines.length - 1 - i) * fs * 1.15; g.lineWidth = fs * .22; g.strokeStyle = 'rgba(0,0,0,.92)'; g.strokeText(ln, x, yy); g.fillStyle = '#f4ecd8'; g.fillText(ln, x, yy); }); }
function scScreenMap() { const cv = reCanvas(), dpr = Math.min(2, devicePixelRatio || 1), VW = innerWidth * dpr, VH = innerHeight * dpr, s = Math.min(VW / cv.width, VH / cv.height), x0 = (VW - cv.width * s) / 2, y0 = (VH - cv.height * s) / 2, C = typeof SCAM !== 'undefined' ? SCAM : { z: 1, tx: 0, ty: 0 };
  return { z: 1, y0, h: cv.height * s, pt: (u, v) => [(x0 + u * s) * C.z + C.tx * dpr, (y0 + v * s) * C.z + C.ty * dpr] }; }
function scWrap(g, t, w) { const out = []; let cur = ''; for (const wd of t.split(/\s+/)) { const tryS = cur ? cur + ' ' + wd : wd; if (g.measureText(tryS).width > w && cur) { out.push(cur); cur = wd; } else cur = tryS; } if (cur) out.push(cur); return out; }
/* ---------- the editor ---------- */
function scLogDraw() { const L = SCENE.el && SCENE.el.querySelector('.sc-log'); if (!L) return; L.innerHTML = SCENE.log.slice(-14).map(([s, c]) => '<div style="color:' + (c === 'bad' ? '#ff8a7a' : c === 'say' ? '#f4ecd8' : '#9fb3c8') + '">' + s.replace(/</g, '&lt;') + '</div>').join(''); L.scrollTop = 1e6; }
function scInfo() { const I = SCENE.el && SCENE.el.querySelector('.sc-info'); if (!I) return; const ws = SCENE.el.querySelector('.sc-mwho'); if (ws && RE.on) { const nums = scCast().map(c => String(scNum(c.id))), have = [...ws.options].map(o => o.value);
    const ctl = String(scNum((typeof SCTL !== 'undefined' && SCTL.q && RE.mates.includes(SCTL.q)) ? SCTL.q : 'me'));
    if (nums.join() !== have.join()) { const keep = ws.value; ws.innerHTML = nums.map(n => '<option>' + n + '</option>').join(''); ws.value = nums.includes(keep) ? keep : ctl; }
    if (SCENE.lastCtl !== ctl) { SCENE.lastCtl = ctl; ws.value = ctl; } } if (!RE.on) { I.textContent = 'Walk into an apartment to direct a scene.'; return; }
  I.innerHTML = '<b>In the room</b> (the yellow numbers): ' + scCast().map(c => c.label + (c.names.includes('she') ? ' = she' : c.id === 'me' ? ' = he' : '')).join(' · ') + '<br><b>Places:</b> the stage grid (BACK / CENTER / FORWARD, each LEFT / CENTER / RIGHT; forward centre always lands left or right of it), ' + Object.keys(scSpots()).filter(k => !scGrid(RE_ROOMS[RE.room])[k] && !/^(front|camera|middle|centre)$/.test(k)).join(', ') + '<br><span style="opacity:.7">Call people in with the number keys first (2-7).</span>'; }
function scEditor(show) { if (show === undefined) show = !(SCENE.el && SCENE.el.style.display !== 'none');
  if (!SCENE.el) { const d = document.createElement('div'); d.className = 're-keep'; d.id = 'sceneEd';
    d.style.cssText = 'position:fixed;left:12px;bottom:12px;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 70px);overflow:auto;z-index:70;background:rgba(18,17,16,.95);color:#e8e2d6;font:13px/1.4 system-ui,sans-serif;border:1px solid #3a352d;border-radius:8px;padding:10px;box-shadow:0 6px 24px rgba(0,0,0,.5)';
    const inp = 'background:#0d0c0b;color:#f2ead8;border:1px solid #3a352d;border-radius:5px;padding:6px 8px;box-sizing:border-box';
    d.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><b style="color:#ffd36a;letter-spacing:.05em;margin-right:4px">SCENE EDITOR</b><button class="sc-tab" data-t="scene">Scene</button><button class="sc-tab" data-t="titles">Titles</button><button class="sc-tab" data-t="voices">Voices</button><button class="sc-tab" data-t="thunder">Thunder</button><span style="flex:1"></span><button class="sc-x">×</button></div>'
      + '<div class="sc-pane" data-p="scene"><div style="opacity:.65;font-size:12px;margin-bottom:4px">Paste a screenplay (or load one) or write one direction per line. <b>Ctrl+Enter</b> (⌘+Enter) or ▶ plays from the top: everyone jumps back to their starting spots · Esc stops · <b>/</b> opens and closes this. <b>lightning strikes</b> on a line cues a strike (while you are directing, the storm only thunders when you cue it). Several people move at once with <b>and</b>: 6 walks to the window and 5 walks to the door.<br>Title cards: a line like <b>title card Dog Shit Entertainment presents</b> cues a card, on its own lightning strike, when the scene gets there. Click the line (or use the Titles tab) to set its font, size and colour. <b>titles</b> on a line plays the Titles tab cards.</div>'
      + '<div style="display:flex;border:1px solid #3a352d;border-radius:5px;background:#0d0c0b;overflow:hidden"><div class="sc-ln" style="padding:6px 6px 6px 4px;text-align:right;color:#6d6455;font:14px/1.45 ui-monospace,monospace;user-select:none;min-width:22px;overflow:hidden;white-space:pre"></div>'
      + '<textarea class="sc-t" rows="14" spellcheck="false" wrap="off" style="flex:1;min-height:240px;background:transparent;color:#f2ead8;border:0;outline:0;padding:6px 8px;font:14px/1.45 ui-monospace,Menlo,monospace;resize:vertical;white-space:pre;overflow:auto" placeholder=\'1 walks to the window. 1 turns to 16 and says "I\\\'ll be back". 1 curls into a ball and 16 leaves the room.\'></textarea></div>'
      + '<div class="sc-card" style="display:none;margin-top:6px;padding:8px;border:1px solid #6b5a2a;border-radius:6px;background:#1d1912"></div>'
      + '<div style="display:flex;gap:6px;margin:6px 0;flex-wrap:wrap;align-items:center"><button class="sc-run">▶ Play</button><button class="sc-stop">■ Stop</button><button class="sc-start" title="Remember where everyone is standing now as the start of the scene">Set starting spots</button><label>subtitles <select class="sc-subs"><option>Letterbox</option><option>Under the speaker</option><option>Off</option></select></label></div>'
      + '<div style="display:flex;gap:6px;margin:6px 0;align-items:center"><input class="sc-mk" placeholder="name a spot: sink" style="flex:1;' + inp + '"><span>where</span><select class="sc-mwho" style="background:#0d0c0b;color:#ffd400;border:1px solid #3a352d;border-radius:4px;padding:3px 4px;font-weight:700"></select><span>stands</span><button class="sc-mark">Mark it</button></div>'
      + '<div class="sc-info" style="font-size:12px;opacity:.85;margin-bottom:4px"></div></div>'
      + '<div class="sc-pane" data-p="titles" style="display:none">'
      + '<div style="font-size:12px;opacity:.75;margin-bottom:3px">CARDS IN YOUR SCENE: click one to change its look.</div><div class="sc-sclist" style="display:flex;flex-direction:column;gap:3px;margin-bottom:6px"></div><div class="sc-card2" style="display:none;margin-bottom:8px;padding:8px;border:1px solid #6b5a2a;border-radius:6px;background:#1d1912"></div>'
      + '<div style="font-size:12px;opacity:.75;margin:8px 0 3px;border-top:1px solid #2c2822;padding-top:6px">EXTRA CREDITS (play with a <b>titles</b> line): one card per line. A <b>/</b> splits a card into two lines (small, then big).</div>'
      + '<textarea class="sc-cr" rows="4" spellcheck="false" style="width:100%;' + inp + ';font:14px/1.45 Georgia,serif;resize:vertical" placeholder="A film by / Your Name&#10;Starring / Him&#10;Music by / Someone"></textarea>'
      + '<div style="font-size:12px;opacity:.75;margin:6px 0 3px">TITLE: comes last, big.</div><input class="sc-ti" style="width:100%;' + inp + ';font:16px Georgia,serif" placeholder="ORCHARD TRUCK">'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px"><select class="sc-font"></select><label>size <input class="sc-size" type="range" min="40" max="220" style="width:80px;vertical-align:middle"></label><label>colour <input class="sc-col" type="color" style="vertical-align:middle"></label></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><select class="sc-bg"><option>Over black</option><option>Over the game</option><option>Over the game, dimmed</option></select><label>flicker <select class="sc-flk"><option>On</option><option>Off</option></select></label><select class="sc-case"><option>As written</option><option>CAPITALS</option></select>'
      + '<label>credits <input class="sc-hold" type="number" min="0.5" max="20" step="0.5" style="width:52px;' + inp + ';padding:2px 4px"> s</label><label>title <input class="sc-holdt" type="number" min="0.5" max="30" step="0.5" style="width:52px;' + inp + ';padding:2px 4px"> s</label></div>'
      + '<div class="sc-fprev" style="font-size:26px;margin:10px 0;min-height:34px;text-align:center">ORCHARD TRUCK</div>'
      + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="sc-tplay">▶ Play titles</button><button class="sc-stop2">■ Stop</button><label><input type="checkbox" class="sc-first"> play them before every scene</label></div>'
      + '<div style="font-size:12px;opacity:.65;margin-top:6px">Each card flickers on with a lightning strike, holds, and fades. They play anywhere: street or apartment.</div></div>'
      + '<div class="sc-pane" data-p="voices" style="display:none"><label><input type="checkbox" class="sc-von"> characters speak their lines out loud</label><div style="font-size:12px;opacity:.7;margin:4px 0 8px">The voices are the ones built into your browser and computer, so they differ from device to device. Each number keeps the voice you give it.</div><div class="sc-vlist"></div></div>'
      + '<div class="sc-pane" data-p="thunder" style="display:none"><div style="font-size:12px;opacity:.75;margin-bottom:6px">Your storm recording, cut into its 23 claps, rated against each other: the softest is 1, each step is a bit louder, no top to the scale. In a scene: <b>lightning strikes</b> (any), <b>lightning strikes 9</b> (about that hard), <b>big lightning</b>, <b>soft lightning</b>.</div><div class="sc-thl" style="display:flex;flex-direction:column;gap:3px"></div></div>'
      + '<div class="sc-log" style="max-height:130px;overflow:auto;font:12px/1.35 ui-monospace,monospace;border-top:1px solid #2c2822;padding-top:4px;margin-top:6px"></div>';
    document.body.appendChild(d); SCENE.el = d;
    d.querySelectorAll('button').forEach(b => b.style.cssText += ';background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 10px;cursor:pointer');
    d.querySelector('.sc-x').style.cssText = 'background:none;border:0;color:#ccc;font-size:20px;cursor:pointer';
    d.querySelectorAll('select').forEach(e => e.style.cssText += ';background:#0d0c0b;color:#eee;border:1px solid #3a352d;border-radius:4px;padding:2px 4px');
    const scList = () => { const L = d.querySelector('.sc-sclist'), C2 = d.querySelector('.sc-card2'); const P = scParse(d.querySelector('.sc-t').value); const cards = []; P.beats.forEach(g => g.forEach(st => { if (st.do === 'card') cards.push({ kind: st.kind, text: st.text }); }));
      L.innerHTML = cards.length ? '' : '<div style="opacity:.6;font-size:12px">None yet. In the Scene tab, write a line like: title card Dog Shit Entertainment presents</div>'; C2.style.display = 'none';
      cards.forEach((c, i) => { const b = document.createElement('button'); b.textContent = (i + 1) + '. ' + (c.kind === 'title' ? 'Title card: ' : 'Credit: ') + c.text; b.style.cssText = 'text-align:left;background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
        b.onclick = () => { L.querySelectorAll('button').forEach(x => x.style.borderColor = '#4a4339'); b.style.borderColor = '#ffd36a'; scCardUI(C2, c, () => b.onclick()); }; L.appendChild(b); }); };
    const tab = (t) => { if (t === 'titles') scList(); if (t === 'voices') scVoiceUI(d); if (t === 'thunder') scThunderUI(d); d.querySelectorAll('.sc-pane').forEach(p => p.style.display = p.dataset.p === t ? 'block' : 'none'); d.querySelectorAll('.sc-tab').forEach(b => { b.style.background = b.dataset.t === t ? '#5a4a2a' : '#2b2721'; }); SCENE.tab = t; };
    d.querySelectorAll('.sc-tab').forEach(b => b.onclick = () => tab(b.dataset.t)); tab('scene');
    const T = d.querySelector('.sc-t'); T.value = S.sceneText || '';
    T._keyHook = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setS('sceneText', T.value, true); scRun(T.value); } else if (e.key === 'Escape') { e.preventDefault(); scStop('Stopped'); T.blur(); } };
    const LN = d.querySelector('.sc-ln'), lines = () => { const n = T.value.split('\n').length; LN.textContent = Array.from({ length: Math.max(n, 14) }, (_, i) => i + 1).join('\n'); LN.scrollTop = T.scrollTop; }; lines();
    T.addEventListener('input', () => { setS('sceneText', T.value, true); lines(); });
    /* click a title-card line to set that card's look */
    const CP = d.querySelector('.sc-card'); let cpFor = null;
    const cardAtCaret = () => { const v = T.value, i = T.selectionStart, ln = v.slice(v.lastIndexOf('\n', i - 1) + 1, (v.indexOf('\n', i) + 1 || v.length + 1) - 1);
      let m = ln.match(/^\s*(?:a |the )?(title card|title|credits?|card)s?\s*:?\s*[“"]([^"”]+)[”"]/i) || ln.match(/^\s*(?:a |the )?(title card|title|credits?|card)\b\s*:?\s*(?!s\b)(.+?)\s*(\(\s*\d[^)]*\))?\s*$/i); if (m && /^title$/i.test(m[1]) && !/:/.test(ln)) m = null; return m ? { kind: /^title/i.test(m[1]) ? 'title' : 'credit', text: m[2].trim() } : null; };
    const cardPanel = () => { const c = cardAtCaret(); if (!c) { CP.style.display = 'none'; cpFor = null; return; } if (cpFor === c.text && CP.style.display === 'block') return; cpFor = c.text; scCardUI(CP, c, () => { cpFor = null; cardPanel(); }); };
    T.addEventListener('click', cardPanel); T.addEventListener('keyup', cardPanel); document.addEventListener('selectionchange', () => { if (document.activeElement === T) cardPanel(); }); T.addEventListener('scroll', () => { LN.scrollTop = T.scrollTop; });
    d.querySelector('.sc-run').onclick = () => { setS('sceneText', T.value, true); scRun(T.value); }; d.querySelector('.sc-start').onclick = () => { if (!RE.on) return; scSnap(); scLine('Starting spots set: every Play starts from here', 'ok'); }; d.querySelector('.sc-stop').onclick = d.querySelector('.sc-stop2').onclick = () => { scStop('Stopped'); TITLES.q = []; TITLES.cur = null; }; d.querySelector('.sc-x').onclick = () => scEditor(false);
    const sel = d.querySelector('.sc-subs'); sel.value = S.sceneSubs || 'Letterbox'; sel.onchange = () => setS('sceneSubs', sel.value, true);
    const mk = d.querySelector('.sc-mk'); mk._keyHook = e => { if (e.key === 'Enter') { e.preventDefault(); d.querySelector('.sc-mark').click(); } };
    d.querySelector('.sc-mark').onclick = () => { const n = mk.value.trim().toLowerCase().replace(/^the\s+/, ''); if (!RE.on) { scLine('Spots are marked in an apartment room.', 'bad'); return; } if (!n) { scLine('Type a name for the spot first (sink, couch, bed...)', 'bad'); return; }
      const ws = d.querySelector('.sc-mwho'), pick = scCast().find(c => String(scNum(c.id)) === ws.value), who = pick ? pick.id : 'me', o = scGet(who);
      const all = Object.assign({}, S.reSpots || {}); all[RE.room] = Object.assign({}, all[RE.room] || {}, { [n]: [o.X, o.Z] }); setS('reSpots', all, true); mk.value = ''; scLine('Marked "' + n + '" where ' + scNum(who) + ' stands in this room', 'ok'); scInfo(); };
    /* titles */
    const cr = d.querySelector('.sc-cr'), ti = d.querySelector('.sc-ti'), fp = d.querySelector('.sc-fprev'); cr.value = S.titleCredits || ''; ti.value = S.titleText || '';
    cr.addEventListener('input', () => setS('titleCredits', cr.value, true)); ti.addEventListener('input', () => { setS('titleText', ti.value, true); showF(); });
    cr._keyHook = e => { if (e.key === 'Escape') { e.preventDefault(); cr.blur(); } }; ti._keyHook = e => { if (e.key === 'Enter') { e.preventDefault(); titlesPlay(titleCards()); } };
    const fs = d.querySelector('.sc-font'); SC_FONTS.forEach(([n], i) => fs.add(new Option((i + 1) + '. ' + n, i))); fs.value = S.titleFont ?? 5;
    function showF() { fp.textContent = (S.titleCase === 'CAPITALS' ? (ti.value || 'Orchard Truck').toUpperCase() : (ti.value || 'ORCHARD TRUCK')); scFontLoad(+fs.value).then(fam => { fp.style.fontFamily = fam; }); fp.style.color = S.titleColor || '#f2ead8'; }
    fs.onchange = () => { setS('titleFont', +fs.value, true); showF(); };
    const bind = (q, key, def, num) => { const e = d.querySelector(q); e.value = S[key] ?? def; e.oninput = e.onchange = () => { setS(key, num ? +e.value : e.value, true); showF(); }; };
    bind('.sc-size', 'titleSize', 100, 1); bind('.sc-col', 'titleColor', '#f2ead8'); bind('.sc-bg', 'titleBg', 'Over black'); bind('.sc-flk', 'titleFlicker', 'On'); bind('.sc-hold', 'titleHold', 2.5, 1); bind('.sc-holdt', 'titleHoldT', 4, 1); bind('.sc-case', 'titleCase', 'As written'); showF();
    const first = d.querySelector('.sc-first'); first.checked = !!S.titlesFirst; first.onchange = () => setS('titlesFirst', first.checked, true);
    d.querySelector('.sc-tplay').onclick = () => { const c = titleCards(); if (!c.length) { scLine('Write some credits or a title first', 'bad'); return; } titlesPlay(c); scLine('Titles: ' + c.length + ' card' + (c.length > 1 ? 's' : ''), 'ok'); };
    setInterval(() => { if (SCENE.el && SCENE.el.style.display !== 'none') scInfo(); }, 1000); }
  SCENE.el.style.display = show ? 'block' : 'none'; if (show) { scInfo(); scLogDraw(); setTimeout(() => SCENE.el.querySelector(SCENE.tab === 'titles' ? '.sc-cr' : '.sc-t').focus(), 30); } }

addEventListener('keydown', e => { if ((e.code !== 'Backquote' && e.code !== 'Slash') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); scEditor(); }, true);
/* ---------- R1 (or ] on the keyboard): take over the next person in the room and walk them where you want them ----------
   Him → each person called into the room → back to him. While you have someone, the stick / arrows move them instead of him
   and they stop turning to watch him; when you switch away they stay where you left them, facing the way you left them. */
const SCTL = { q: null, prevR1: false };
function scCtlNext() { if (!RE.on) return; const list = (RE.mates || []).filter(q => q.room === RE.room); const i = SCTL.q ? list.indexOf(SCTL.q) : -1;
  SCTL.q = list[i + 1] || null; if (SCTL.q) SCTL.q.sdir = SCTL.q.dir; const nm = SCTL.q ? (SCTL.q.who.hero ? 'him (another)' : '#' + (SCTL.q.who.g6 + 2) + ' ' + G6_NAMES[SCTL.q.who.g6]) : 'Him';
  say('Moving: ' + nm + (list.length ? '  ·  R1 / ] for the next' : ''), 1.6); }
{ const st = reStep; reStep = function (dt) { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p), r1 = !!(gp && gp.buttons[5] && gp.buttons[5].pressed); if (r1 && !SCTL.prevR1 && !scLive()) scCtlNext(); SCTL.prevR1 = r1; } catch (e) {}
    const q = SCTL.q; if (!q || scLive() || q.room !== RE.room || !(RE.mates || []).includes(q)) { if (q && (q.room !== RE.room || !(RE.mates || []).includes(q))) SCTL.q = null; return st(dt); }
    const keep = { X: RE.X, Z: RE.Z, dir: RE.dir, walk: RE.walk, t: RE.t, room: RE.room, lock: RE.lock, sig: RE.sig }, m = FOOT.me, keepM = m ? { anim: m.anim, walk: m.walk } : null;
    RE.X = q.X; RE.Z = q.Z; RE.dir = q.dir; RE.walk = q.walk; RE.t = q.t; RE.lock = SCTL.lock; RE.sig = SCTL.sig; st(dt);
    if (RE.room !== keep.room) { rePlace(keep.room, reToPic(RE_ROOMS[keep.room], keep.X, keep.Z).slice(0, 2), keep.dir * 180 / Math.PI); }   /* she doesn't walk him into the next room */
    else { q.X = RE.X; q.Z = RE.Z; } q.dir = q.sdir = RE.dir; q.walk = RE.walk; q.t = RE.t; SCTL.lock = RE.lock; SCTL.sig = RE.sig;
    Object.assign(RE, { X: keep.X, Z: keep.Z, dir: keep.dir, walk: false, t: keep.t + dt, lock: keep.lock, sig: keep.sig }); if (m && keepM) { m.walk = false; } }; }
/* the people you've placed keep the way you left them facing */
{ const st = reStep; reStep = function (dt) { st(dt); for (const q of RE.mates || []) if (q.sdir != null && q.room === RE.room && !q.walk && !scLive()) q.dir = q.sdir; }; }
addEventListener('keydown', e => { if (e.code === 'BracketRight' && typeof RE !== 'undefined' && RE.on && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) scCtlNext(); }, true);
/* in an apartment R1 is this, not "next character" */
{ const fp = footPad; footPad = function (dt) { try { if (typeof RE !== 'undefined' && RE.on) { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (gp && gp.buttons[5] && gp.buttons[5].pressed) FPAD.prev[5] = true; } } catch (e) {} return fp(dt); }; }
/* ---------- title cards: the credits, then the title, each flickering on with a lightning strike ----------
   Written in the Titles tab (or as "credit: ..." / "title: ..." lines in a scene). They're drawn on their own layer over
   everything, so they play on the street too. Twenty typefaces, free fonts packed with the game (fonts/), loaded when picked. */
const SC_FONTS = [['Anton (tall poster)', 'anton.ttf'], ['Archivo Black (heavy)', 'archivoblack.ttf'], ['Cardo (old book)', 'cardo.ttf'], ['Crimson Text (classic serif)', 'crimson.ttf'],
  ['Lora (soft serif)', 'lora.ttf'], ['Baskerville', 'baskerville.otf'], ['Gelasio (Georgia-like)', 'gelasio.ttf'], ['Bitter (slab)', 'bitter.ttf'], ['Montserrat (geometric)', 'montserrat.ttf'],
  ['Poppins (round)', 'poppins.ttf'], ['Fira Sans Thin', 'firathin.ttf'], ['Gillius (Gill Sans-like)', 'gillius.otf'], ['Chorus (chancery script)', 'chorus.otf'], ['Adventor (Avant Garde-like)', 'adventor.otf'],
  ['Bonum (Bookman-like)', 'bonum.otf'], ['Pagella (Palatino-like)', 'pagella.otf'], ['Dunhill (tall roman)', 'dunhill.otf'], ['Roman Caps (small capitals)', 'romancaps.otf'], ['Anonymous (typewriter)', 'anonymous.ttf'], ['Inter Display Thin (modern)', 'interthin.otf']];
const SC_FLOADED = {}, scFam = (i) => 'OT' + i + '_' + (SC_FONTS[i] || SC_FONTS[5])[1].replace(/\W/g, '');
function scFontLoad(i) { i = SC_FONTS[i] ? i : 5; const fam = scFam(i); if (SC_FLOADED[fam]) return SC_FLOADED[fam];
  SC_FLOADED[fam] = new FontFace(fam, 'url(fonts/' + SC_FONTS[i][1] + ')').load().then(ff => { document.fonts.add(ff); return '"' + fam + '"'; }).catch(() => 'Georgia, serif'); return SC_FLOADED[fam]; }
const TITLES = { q: [], cur: null, cv: null, wait: [], fl0: 0, waitT: 0 };
function titleCards() { const out = []; for (const ln of String(S.titleCredits || '').split('\n')) { const t = ln.trim(); if (t) out.push({ kind: 'credit', text: t }); } const tt = String(S.titleText || '').trim(); if (tt) out.push({ kind: 'title', text: tt }); return out; }
function cardSpec(text) { const o = (S.cardSpecs || {})[text] || {}; return { font: o.font ?? S.titleFont ?? 5, size: o.size ?? S.titleSize ?? 100, color: o.color || S.titleColor || '#f2ead8', bg: o.bg || S.titleBg || 'Over black', case: o.case || S.titleCase || 'As written', flicker: o.flicker || S.titleFlicker || 'On', hold: o.hold }; }
function titleHold(c) { return c.hold ?? cardSpec(c.text).hold ?? (c.kind === 'title' ? +(S.titleHoldT ?? 4) : +(S.titleHold ?? 2.5)); }
function titleShow(c, force = true) { const hold = titleHold(c); TITLES.cur = { kind: c.kind, text: c.text, hold, t0: performance.now() }; scFontLoad(+cardSpec(c.text).font); if (!force) return .9 + hold + .8;
  strikeNow(); return .9 + hold + .8; }
function titlesPlay(cards) { TITLES.q = cards.slice(1); let total = 0; for (const c of cards) total += .9 + titleHold(c) + .8 + .35; titleShow(cards[0]); return total; }
function titleLayer() { if (TITLES.cv) return TITLES.cv; const c = document.createElement('canvas'); c.id = 'titleCv'; c.className = 're-keep'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:65;pointer-events:none'; document.body.appendChild(c); return TITLES.cv = c; }
/* cards written into a scene wait for the next lightning strike, whenever it comes; with no storm about, one is made for them */
function titleStrikeWatch() { const inRE = typeof RE !== 'undefined' && RE.on, fl = inRE ? (RE.flashNow || 0) : (typeof FLASH !== 'undefined' ? FLASH : 0), up = fl > .35 && TITLES.fl0 <= .15; TITLES.fl0 = fl;
  if (!TITLES.wait.length || TITLES.cur) { TITLES.waitT = 0; return; } TITLES.waitT += 1 / 60;
  if (up) { titleShow(TITLES.wait.shift(), false); return; }
  const storm = inRE ? reStormy(RE_ROOMS[RE.room]) : (typeof WX !== 'undefined' && (WX.lightning || (WX.storm || 0) > .6));
  if (!storm && TITLES.waitT > 1.2) { TITLES.waitT = 0; if (inRE) reBoltNow(); else FLASH = 1; } }
function titleQueue(c) { TITLES.wait.push(c); scFontLoad(+cardSpec(c.text).font); }
function titleFrame() { requestAnimationFrame(titleFrame); try { titleStrikeWatch(); } catch (e) {} const cd = TITLES.cur; const c = titleLayer();
  /* nothing to show: take the full-screen layer away entirely, so the browser isn't redrawing an empty sheet over the game every frame */
  const busy = cd || TITLES.q.length || SCENE.run || (SCENE.sub && SCENE.sub.until > performance.now()) || (typeof SFADE !== 'undefined' && (SFADE.a > .001 || SFADE.to > 0)) || (typeof SCRIPT !== 'undefined' && SCRIPT.on);
  if (!busy) { if (c.style.display !== 'none') { c.getContext('2d').clearRect(0, 0, c.width, c.height); c.style.display = 'none'; } return; } if (c.style.display === 'none') c.style.display = '';
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H); try { if (typeof scriptFadeDraw === 'function') scriptFadeDraw(g, W, H); scSubsTop(g, W, H); } catch (e) {} if (!cd) return;
  const t = (performance.now() - cd.t0) / 1000, end = .9 + cd.hold + .8; if (t > end + .35) { TITLES.cur = null; if (TITLES.q.length) titleShow(TITLES.q.shift()); return; } if (t > end) return;
  const fl = Math.max((typeof RE !== 'undefined' && RE.on) ? (RE.flashNow || 0) : 0, typeof FLASH !== 'undefined' ? FLASH : 0), SP = cardSpec(cd.text), bg = SP.bg, out = t > .9 + cd.hold ? Math.max(0, 1 - (t - .9 - cd.hold) / .8) : 1;
  /* in: only while the lightning is up, stuttering, then it stays; out: a slow fade */
  let a; if (SP.flicker === 'Off') a = t < .9 ? Math.min(1, t / .5) : out; else if (t < .55) a = fl > .12 ? Math.min(1, .3 + fl) : (Math.random() < .12 ? .35 : 0); else if (t < .9) a = Math.random() < (t - .55) / .35 + .25 ? 1 : .15; else a = out;
  if (bg === 'Over black') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }   /* a hard cut to black for as long as the card is up; only the words take the flash */ else if (bg.startsWith('Over the game, dimmed')) { g.fillStyle = 'rgba(0,0,0,' + (.55 * Math.min(1, t / .2) * out) + ')'; g.fillRect(0, 0, W, H); }
  if (a <= 0) return; const fi = SC_FONTS[+SP.font] ? +SP.font : 5, fam = '"' + scFam(fi) + '", Georgia, serif', sz = (+SP.size) / 100;
  let text = cd.text; if (SP.case === 'CAPITALS') text = text.toUpperCase(); const lines = text.split(/\s*\/\s*/).filter(Boolean);
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; const col = SP.color;
  const big = (cd.kind === 'title' ? H * .12 : H * .062) * sz, small = big * .55; const hs = lines.map((_, i) => lines.length > 1 && i === 0 && cd.kind !== 'title' ? small : big); let y = H / 2 - (hs.reduce((s, h) => s + h * 1.25, 0) - hs[hs.length - 1] * 1.25) / 2;
  lines.forEach((ln, i) => { const f = hs[i]; g.font = f + 'px ' + fam; let w = g.measureText(ln).width; if (w > W * .9) { const f2 = f * W * .9 / w; g.font = f2 + 'px ' + fam; } if (fl > .05) { g.shadowColor = 'rgba(190,205,255,' + Math.min(1, fl) + ')'; g.shadowBlur = f * .5 * fl; }
    g.fillStyle = col; g.fillText(ln, W / 2, y); y += f * 1.25; }); g.restore(); }
requestAnimationFrame(titleFrame);
/* one title card's own look, set from its line in the scene (or the Titles tab list) */
function scCardUI(CP, c, again) { const sp = cardSpec(c.text), sel = (opts, v) => opts.map(o => '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>').join('');
  CP.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><b style="color:#ffd36a">' + (c.kind === 'title' ? 'Title card' : 'Credit') + '</b><span style="opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">“' + c.text.replace(/</g, '&lt;') + '”</span><span style="flex:1"></span><button class="cp-prev">Preview</button><button class="cp-reset">Use the Titles tab look</button></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select class="cp-font">' + SC_FONTS.map(([n], i) => '<option value="' + i + '"' + (i === +sp.font ? ' selected' : '') + '>' + (i + 1) + '. ' + n + '</option>').join('') + '</select>'
    + '<label>size <input class="cp-size" type="range" min="40" max="260" value="' + sp.size + '" style="width:90px;vertical-align:middle"></label><label>colour <input class="cp-col" type="color" value="' + sp.color + '" style="vertical-align:middle"></label></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><select class="cp-bg">' + sel(['Over black', 'Over the game', 'Over the game, dimmed'], sp.bg) + '</select><label>flicker <select class="cp-flk">' + sel(['On', 'Off'], sp.flicker) + '</select></label><select class="cp-case">' + sel(['As written', 'CAPITALS'], sp.case) + '</select>'
    + '<label>stays up <input class="cp-hold" type="number" min="0.5" max="30" step="0.5" value="' + (sp.hold ?? (c.kind === 'title' ? (S.titleHoldT ?? 4) : (S.titleHold ?? 2.5))) + '" style="width:54px"> s</label></div>'
    + '<div class="cp-look" style="text-align:center;margin-top:8px;font-size:24px;min-height:30px"></div>';
  CP.style.display = 'block'; CP.querySelectorAll('button').forEach(b => b.style.cssText += ';background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:3px 8px;cursor:pointer');
  CP.querySelectorAll('select,input').forEach(e => { if (e.type !== 'range' && e.type !== 'color') e.style.cssText += ';background:#0d0c0b;color:#eee;border:1px solid #3a352d;border-radius:4px;padding:2px 4px'; });
  const look = CP.querySelector('.cp-look'), redo = () => { const q = cardSpec(c.text); look.textContent = q.case === 'CAPITALS' ? c.text.toUpperCase() : c.text; look.style.color = q.color; scFontLoad(+q.font).then(f => look.style.fontFamily = f); }; redo();
  const put = (k, v) => { const all = Object.assign({}, S.cardSpecs || {}); all[c.text] = Object.assign({}, all[c.text] || {}, { [k]: v }); setS('cardSpecs', all, true); redo(); };
  CP.querySelector('.cp-font').onchange = e => put('font', +e.target.value); CP.querySelector('.cp-size').oninput = e => put('size', +e.target.value); CP.querySelector('.cp-col').oninput = e => put('color', e.target.value);
  CP.querySelector('.cp-bg').onchange = e => put('bg', e.target.value); CP.querySelector('.cp-flk').onchange = e => put('flicker', e.target.value); CP.querySelector('.cp-case').onchange = e => put('case', e.target.value); CP.querySelector('.cp-hold').oninput = e => put('hold', +e.target.value);
  CP.querySelector('.cp-prev').onclick = () => titleShow(c, true); CP.querySelector('.cp-reset').onclick = () => { const all = Object.assign({}, S.cardSpecs || {}); delete all[c.text]; setS('cardSpecs', all, true); again(); }; }
/* ---------- voices: everyone in a scene says their lines out loud, each number with a voice of its own ----------
   The browser's own speech voices (speechSynthesis), so no files and no waiting; which voices there are depends on the device.
   Picked per character number in the Voices tab (voice, pitch, speed); until then each number gets a steady voice of its own. */
const VOX = { list: [] };
function voxLoad() { try { VOX.list = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (!VOX.list.length) VOX.list = speechSynthesis.getVoices(); } catch (e) {} }
try { voxLoad(); speechSynthesis.onvoiceschanged = voxLoad; } catch (e) {}
function voxFor(n) { const o = (S.charVoices || {})[n] || {}, L = VOX.list; let v = o.v ? L.find(x => x.name === o.v) : null;
  if (!v && L.length) { const deep = L.filter(x => /daniel|alex|fred|david|mark|guy|male|aaron|arthur|george|ryan|tom|james|rocko|reed|eddy|grandpa|ralph/i.test(x.name));
    v = n === 1 && deep.length ? deep[0] : L[(n * 7 + 3) % L.length]; }
  return { voice: v, pitch: o.pitch ?? (n === 1 ? .85 : .8 + ((n * 37) % 6) * .1), rate: o.rate ?? 1 }; }
function voxSay(n, text, onend, how) { if (S.sceneVoices === false || typeof speechSynthesis === 'undefined') return false; try { const V = voxFor(n), u = new SpeechSynthesisUtterance(text), H = how || {};
    if (V.voice) u.voice = V.voice; u.pitch = Math.max(0, Math.min(2, V.pitch + (H.pitch || 0))); u.rate = Math.max(.3, Math.min(3, V.rate * (H.rate || 1))); u.volume = Math.min(1, (S.vol ?? 100) / 100 * (H.vol ?? 1)); u.onend = u.onerror = () => onend && onend(); speechSynthesis.speak(u); return true; } catch (e) { return false; } }
{ const st0 = scStart; scStart = function (a) { st0(a); if (a.do !== 'say') return; const n = scNum(a.who), est = a.dur;
    const fin = () => { if (!a.speaking) return; a.speaking = false; a.dur = Math.max(a.t + .25, Math.min(est, a.t + .25)); if (SCENE.sub && SCENE.sub.text === a.text) SCENE.sub.until = performance.now() + 350; };
    a.speaking = voxSay(n, a.text, fin, a.how); if (a.speaking) { a.dur = 1e9; if (SCENE.sub) SCENE.sub.until = performance.now() + 20000; setTimeout(fin, 20000); } }; }   /* the line lasts as long as it's being said */
{ const sp = scStop; scStop = function (why) { if (why !== 'The end') try { speechSynthesis.cancel(); } catch (e) {} return sp(why); }; }
function scVoiceUI(d) { voxLoad(); const box = d.querySelector('.sc-vlist'), on = d.querySelector('.sc-von'); on.checked = S.sceneVoices !== false; on.onchange = () => setS('sceneVoices', on.checked, true);
  const cast = RE.on ? scCast() : [{ id: 'me', label: '1 (him)' }]; box.innerHTML = VOX.list.length ? '' : '<div style="opacity:.7">This browser has no speech voices.</div>';
  for (const c of cast) { const n = scNum(c.id), V = voxFor(n), row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid #2c2822';
    row.innerHTML = '<b style="color:#ffd400;min-width:26px">' + n + '</b><select style="max-width:190px;background:#0d0c0b;color:#eee;border:1px solid #3a352d;border-radius:4px">' + VOX.list.map(v => '<option' + (V.voice && v.name === V.voice.name ? ' selected' : '') + '>' + v.name + '</option>').join('') + '</select>'
      + '<label>pitch <input type="range" min="0.3" max="1.8" step="0.05" value="' + V.pitch + '" style="width:70px;vertical-align:middle"></label><label>speed <input type="range" min="0.5" max="1.6" step="0.05" value="' + V.rate + '" style="width:70px;vertical-align:middle"></label><button style="background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:3px 8px;cursor:pointer">▶ Test</button>';
    const [sel] = row.querySelectorAll('select'), [pi, ra] = row.querySelectorAll('input'), put = () => { const all = Object.assign({}, S.charVoices || {}); all[n] = { v: sel.value, pitch: +pi.value, rate: +ra.value }; setS('charVoices', all, true); };
    sel.onchange = pi.onchange = ra.onchange = put; row.querySelector('button').onclick = () => { try { speechSynthesis.cancel(); } catch (e) {} voxSay(n, n === 1 ? "I'll be back." : 'Number ' + n + ', here.'); }; box.appendChild(row); } }
function scThunderUI(d) { const L = d.querySelector('.sc-thl'); if (L.childElementCount) return; THUNDER_CLIPS.map((c, i) => i).sort((a, b) => THUNDER_INT[b] - THUNDER_INT[a]).forEach(i => { const b = document.createElement('button');
  b.innerHTML = '▶ <b style="color:#ffd36a">' + THUNDER_INT[i] + '</b> &nbsp;strike ' + (i + 1) + ' · ' + THUNDER_CLIPS[i][1].toFixed(1) + ' s'; b.style.cssText = 'text-align:left;background:#2b2721;color:#eee;border:1px solid #4a4339;border-radius:5px;padding:4px 8px;cursor:pointer';
  b.onclick = () => strikeNow(i); L.appendChild(b); }); }
