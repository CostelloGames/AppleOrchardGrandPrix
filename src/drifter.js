/* ---------- number 6, the Drifter: his own moves ----------
   Idle (a slow breathing loop whenever he stands still), push-ups, smoking, lighting a cigarette, sleeping on his side and
   sitting cross-legged, cut from his sheets as drawn (atlas: DRIFT_ANIM0 + kind*40 + direction*8 + frame).
   Kinds: 0 idle, 1 push-ups, 2 smoke, 3 light up, 4 sleep, 5 sit.
   When you're moving him (R1 / ]): V sit · C light up and smoke · T push-ups · Y sleep (press again, or walk, to stop).
   Controller: L3 sit; in player mode X smoke, B push-ups, Y sleep; otherwise L2 + X / B / Y.
   In a scene: "6 does push-ups", "6 lights a cigarette", "6 smokes", "6 lies down / falls asleep", "6 sits", "6 gets up". */
const DRIFT = { prev: [], lastCtl: null };
const DR_K = { idle: 0, push: 1, smoke: 2, light: 3, sleep: 4, sit: 5 };
const drIs = (who) => !!(who && who.g6 === 4 && !who.hero);
function drOf(id) { return id === 'me' ? FOOT.me : id && id.who; }
function drS(w) { return w.da || (w.da = { st: 'idle', ph: 'hold', t: Math.random() * 3 }); }
/* start (or stop) one of his moves */
function drDo(w, st) { if (!drIs(w)) return false; const D = drS(w);
  if (st === 'stand' || st === 'idle') { if (D.st === 'sit' || D.st === 'push') { if (D.ph !== 'out') { D.ph = 'out'; D.t = 0; } } else { D.st = 'idle'; D.ph = 'hold'; D.t = 0; } return true; }
  if (st === 'smoke' && D.st !== 'smoke' && D.st !== 'light') st = 'light';   /* he lights up first */
  if (D.st === st && D.ph !== 'out') return drDo(w, 'stand');   /* the same button again stops it */
  D.st = st; D.ph = st === 'sit' || st === 'push' ? 'in' : 'hold'; D.t = 0; return true; }
const drBusy = (w) => { const D = w && w.da; return !!(D && D.st !== 'idle' && D.st !== 'smoke' && D.st !== 'light'); };
/* which frame, from where he is in it */
function drFrame(w, dt, walking) { const D = drS(w); D.t += dt;
  if (walking && !drBusy(w)) { if (D.st !== 'idle') { D.st = 'idle'; D.ph = 'hold'; } w.anim = null; return; }
  const k = DR_K[D.st]; let f = 0;
  if (D.st === 'idle') f = Math.floor(D.t * 4) % 8;
  else if (D.st === 'push') { if (D.ph === 'in') { f = Math.min(1, Math.floor(D.t * 4)); if (D.t >= .5) { D.ph = 'hold'; D.t = 0; } } else if (D.ph === 'out') { f = D.t < .25 ? 1 : 0; if (D.t >= .5) { D.st = 'idle'; D.ph = 'hold'; D.t = 0; } } else f = 2 + Math.floor(D.t * 5) % 6; }
  else if (D.st === 'sit') { if (D.ph === 'in') { f = Math.min(2, Math.floor(D.t * 5)); if (D.t >= .6) { D.ph = 'hold'; D.t = 0; } } else if (D.ph === 'out') { f = Math.max(0, 2 - Math.floor(D.t * 5)); if (D.t >= .6) { D.st = 'idle'; D.ph = 'hold'; D.t = 0; } } else f = 3 + Math.floor(D.t * 2) % 5; }
  else if (D.st === 'sleep') f = Math.floor(D.t * 1.5) % 8;
  else if (D.st === 'light') { f = Math.floor(D.t * 4); if (f >= 8) { D.st = 'smoke'; D.t = 0; f = 0; } }
  else if (D.st === 'smoke') f = Math.floor(D.t * 2.5) % 8;
  w.anim = { k, f }; }
/* who you're moving right now */
function drCtl() { return typeof SCTL !== 'undefined' && SCTL.q && (RE.mates || []).includes(SCTL.q) && SCTL.q.room === RE.room ? SCTL.q : 'me'; }
function drActors() { const out = []; if (drIs(FOOT.me)) out.push(['me', FOOT.me]); for (const q of RE.mates || []) if (drIs(q.who) && scSameApt(q.room, RE.room)) out.push([q, q.who]); return out; }
const drPos = (id) => id === 'me' ? [RE.X, RE.Z, RE.dir] : [id.X, id.Z, id.dir];
function drKey(c) { const id = drCtl(), w = drOf(id); if (!drIs(w)) return false;
  const st = { KeyV: 'sit', KeyC: 'smoke', KeyT: 'push', KeyY: 'sleep' }[c]; if (!st) return ['Space'].includes(c); drDo(w, st); return true; }
{ const hk = heroKey; heroKey = function (c) { if (typeof RE !== 'undefined' && RE.on && drKey(c)) return true; return hk(c); }; }
/* the controller: his buttons answer only when he's the one you're moving */
{ const hp = heroPad; heroPad = function (m) { if (typeof RE !== 'undefined' && RE.on && drIs(drOf(drCtl())) && drCtl() !== 'me') { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (gp) HANIM.prev = gp.buttons.map(x => x.pressed); } catch (e) {} return; } return hp(m); }; }
function drPad() { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (!gp) return; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), tap = i => b(i) && !DRIFT.prev[i];
    const w = drOf(drCtl()); if (drIs(w)) { const l2 = b(6) || S.playerMode;
      if (tap(10)) drDo(w, 'sit'); else if (l2 && tap(2)) drDo(w, 'smoke'); else if (l2 && tap(1)) drDo(w, 'push'); else if (l2 && tap(3)) drDo(w, 'sleep'); }
    DRIFT.prev = gp.buttons.map(x => x.pressed); } catch (e) {} }
{ const st = reStep; reStep = function (dt) { if (!RE.on) return st(dt); const acts = drActors(), before = acts.map(([id]) => drPos(id)); st(dt); if (!RE.on) return; drPad();
    acts.forEach(([id, w], i) => { const p = drPos(id), b = before[i], moved = Math.hypot(p[0] - b[0], p[1] - b[1]) > 1e-4;
      if (moved && drBusy(w)) { /* sitting, lying, down for push-ups: he gets up first, and only then walks */
        if (id === 'me') { RE.X = b[0]; RE.Z = b[1]; RE.dir = b[2]; RE.walk = false; } else { id.X = b[0]; id.Z = b[1]; id.dir = b[2]; id.walk = false; }
        drDo(w, 'stand'); if (w.da.st === 'sleep') { w.da.st = 'idle'; } }
      const walking = id === 'me' ? RE.walk : id.walk; drFrame(w, dt, walking && !drBusy(w)); });
    const c = drCtl(); if (c !== DRIFT.lastCtl) { DRIFT.lastCtl = c; if (drIs(drOf(c))) say('The Drifter: V sit · C smoke · T push-ups · Y sleep', 2.4); } }; }
/* in a scene: his moves are written like anyone's */
{ const ps = scParse; scParse = function (text) { const t = String(text).replace(/\b(do(?:es)?|starts?(?: doing)?|drops? (?:down )?(?:and|to) do(?:es)?|knocks? out|bangs? out|cranks? out)\s+(?:some |a few |a set of |\d+ )?push[- ]?ups?\b/gi, 'pushups')
      .replace(/\b(lights?|lighting) (?:up )?(?:a |his |another )?(cigarette|smoke|cig|one)\b|\blights? up\b/gi, 'lightsup')
      .replace(/\b(takes? a drag|has a (?:smoke|cigarette)|puffs? (?:on|at) (?:his|the|a) (?:cigarette|smoke|cig))\b/gi, 'smokes')
      .replace(/\b(falls? asleep|goes to sleep|lies down(?: to sleep)?|lays? down|dozes? off|passes out|curls? up (?:on the floor )?(?:and|to) sleeps?)\b/gi, 'sleeps')
      .replace(/\b(sits? (?:down )?cross[- ]legged|sits? crisscross)\b/gi, 'sits');
    const P = ps(t);
    /* the parser doesn't know these words: turn its "don't know" placeholders into his moves */
    const fix = (st) => { const r = String(st.rest || '').toLowerCase(); if (/^pushups\b/.test(r)) st.do = 'pushups'; else if (/^lightsup\b/.test(r)) st.do = 'lightsup'; else if (/^(smokes?|smoking)\b/.test(r)) st.do = 'smoke'; else if (/^(sleeps?|sleeping|naps?)\b/.test(r)) st.do = 'sleep'; };
    for (const g of P.beats) for (const st of g) if (st.do === 'ph') fix(st);
    P.bad = P.bad.filter(b => { if (b.kind !== 'verb') return true; const r = String(b.rest || '').toLowerCase(), d = /^pushups\b/.test(r) ? 'pushups' : /^lightsup\b/.test(r) ? 'lightsup' : /^(smokes?|smoking)\b/.test(r) ? 'smoke' : /^(sleeps?|sleeping|naps?)\b/.test(r) ? 'sleep' : null; if (!d) return true; P.beats.push([{ who: b.who ? b.who.id : 'me', label: b.who ? b.who.label : '', do: d, raw: b.raw }]); return false; });
    return P; }; }
const DR_SCENE = { sit: ['sit', 1.3, 'sits down cross-legged'], stand: ['stand', .8, 'gets up'], pushups: ['push', 4, 'does push-ups'], lightsup: ['smoke', 2.6, 'lights a cigarette'], smoke: ['smoke', 3, 'smokes'], sleep: ['sleep', 2, 'lies down and sleeps'] };
{ const st0 = scStart; scStart = function (a) { const w = a.who === 'me' ? FOOT.me : a.who && a.who.who, m = DR_SCENE[a.do];
    if (m && !(typeof PERF !== 'undefined' && PERF.active)) { if (drIs(w)) { const D = drS(w); if (a.do === 'smoke' && (D.st === 'smoke' || D.st === 'light')) {} else if (a.do === 'sit' && D.st === 'sit') {} else drDo(w, m[0]); a.dur = m[1]; scLine(a.label + ' ' + m[2], 'ok'); return; }
      if (['pushups', 'lightsup', 'smoke', 'sleep'].includes(a.do)) { scLine(a.label + ' has no "' + m[2] + '" animation yet, so they hold still', 'bad'); a.dur = .6; return; } }
    if (w && drIs(w) && ['walk', 'leave', 'away', 'enter'].includes(a.do) && drBusy(w)) { w.da.st = 'idle'; w.da.ph = 'hold'; }
    return st0(a); }; }
/* manual mode: his moves are acted, recorded and played back like anyone's */
if (typeof PERF_MOVES !== 'undefined') PERF_MOVES.push('pushups', 'lightsup', 'smoke', 'sleep');
{ const st = reStep; reStep = function (dt) { st(dt); if (typeof PERF === 'undefined' || !PERF.active || !PERF.rec || !RE.on) return; const w = drOf(PERF.sel); if (!drIs(w)) return; const D = drS(w), key = D.st + '/' + (D.ph === 'out' ? 'out' : '');
    if (PERF.drLast === undefined) PERF.drLast = key; if (key !== PERF.drLast) { PERF.drLast = key; const f = PERF.frames[PERF.frames.length - 1], ev = D.ph === 'out' || D.st === 'idle' ? 'd:stand' : 'd:' + (D.st === 'light' ? 'smoke' : D.st); if (f && f[0] === PERF.bi && Math.abs(f[1] - PERF.bt) < .03 && !f[7]) f[7] = ev; else PERF.frames.push([PERF.bi, Math.round(PERF.bt * 100) / 100, f ? f[2] : 0, f ? f[3] : 0, f ? f[4] : 0, 0, 0, ev]); } }; }
{ const pe = perfEvent; perfEvent = function (ev, id) { if (typeof ev === 'string' && ev.startsWith('d:')) { const w = drOf(id || 'me'); if (drIs(w)) { const st = ev.slice(2), D = drS(w); if (st === 'smoke' && (D.st === 'smoke' || D.st === 'light')) return; if (st === D.st && D.ph !== 'out') return; drDo(w, st); } return; } return pe(ev, id); }; }
{ const pg = perfGo; perfGo = function (rec) { PERF.drLast = undefined; for (const [, w] of drActors()) { const D = drS(w); D.st = 'idle'; D.ph = 'hold'; } return pg(rec); }; }
