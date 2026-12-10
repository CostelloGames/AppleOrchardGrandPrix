/* ---------- his own animations: idle, sitting down, run, flinch, kick, jump, punch ----------
   Standing still he shifts his weight now and then, and only rarely (every half minute to a minute and a half) scratches his head.
   Keyboard, on foot and in the apartments:  V sit down / get up · Space jump · C punch · T kick · Y flinch · Shift run.
   Controller: hold L2 and press  A jump · X punch · T kick · Y sit down / get up  (L2 tapped on its own still toggles dancing;
   L3 stays the cigarette). R2 runs on the street, A runs in the apartments, as before. A big thunder clap makes him flinch.
   While he's sitting, or in the middle of a jump, kick, punch or flinch, he stays put; pushing to walk gets him up off the floor. */
const HANIM = { prev: [], l2combo: false, l2was: false };
const HACT = { flinch: [3, 10], kick: [4, 13], jump: [5, 12], punch: [6, 15], scratch: [0, 3.5, 4, 3] };   /* kind of frames, frames a second (, first frame, how many) */
function heroIsHim(m) { return !!(m && m.hero && m.g6 === undefined); }
function heroAct(m, name) { m = m || FOOT.me; if (!heroIsHim(m)) { say('Only he does that one', 1); return; } const A = heroAS(m);
  if (A.sit) return; if (A.act && name !== 'flinch') return; A.act = { k: HACT[name][0], fps: HACT[name][1], t: 0, f0: HACT[name][2] || 0, n: HACT[name][3] || 8 }; }
function heroAS(m) { return m.animS || (m.animS = { sit: 0, sf: 0, idle: 0, next: 30 + Math.random() * 60, scr: -1, act: null, rt: 0 }); }
function heroPad(m) { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (!gp) return; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), tap = i => b(i) && !HANIM.prev[i];
    if (tap(13)) playerMode(!S.playerMode);
    if (S.playerMode) { if (tap(0)) heroAct(m, 'jump'); else if (tap(2)) heroAct(m, 'punch'); else if (tap(1)) heroAct(m, 'kick'); else if (tap(3)) heroAct(m, 'flinch'); else if (tap(10)) heroSitToggle(m); HANIM.l2was = false; HANIM.prev = gp.buttons.map(x => x.pressed); return; }
    if (b(6)) { if (tap(10)) { HANIM.l2combo = true; if (DRIVE.foot && FOOT.me && !(typeof RE !== 'undefined' && RE.on)) { FOOT.me.smoke = !FOOT.me.smoke; FOOT.me.dance = false; say(FOOT.me.smoke ? 'Having a smoke' : 'Put it out', 1.2); } }
      const hit = tap(0) ? 'jump' : tap(2) ? 'punch' : tap(1) ? 'kick' : tap(3) ? 'sit' : null; if (hit) { HANIM.l2combo = true; hit === 'sit' ? heroSitToggle(m) : heroAct(m, hit); } }
    else if (tap(10)) heroSitToggle(m);   /* L3: sit down / get up, always */
    else if (HANIM.l2was) { if (!HANIM.l2combo && !(typeof RE !== 'undefined' && RE.on) && DRIVE.foot && FOOT.me) { FOOT.me.dance = !FOOT.me.dance; FOOT.me.smoke = false; say(FOOT.me.dance ? 'Dancing' : 'Stopped dancing', 1.2); } HANIM.l2combo = false; }
    HANIM.l2was = b(6); HANIM.prev = gp.buttons.map(x => x.pressed); } catch (e) {} }
function heroAnimTick(m, dt, moving) { if (!heroIsHim(m)) { if (m) m.anim = null; return false; } const A = heroAS(m); heroPad(m);
  if (A.act) { A.act.t += dt; const f = Math.floor(A.act.t * A.act.fps); if (f >= (A.act.n || 8)) A.act = null; else { m.anim = { k: A.act.k, f: (A.act.f0 || 0) + f }; return true; } }
  if (A.sit === 1) { A.sf = Math.min(7, A.sf + dt * 7); if (A.sf >= 7) A.sit = 2; else if (moving && A.sf > 1) A.sit = 3; }
  else if (A.sit === 2) { if (moving) A.sit = 3; }
  else if (A.sit === 3) { A.sf -= dt * 9; if (A.sf <= 0) { A.sit = 0; A.sf = 0; } }
  if (A.sit) { m.anim = { k: 1, f: Math.max(0, Math.min(7, Math.floor(A.sf))) }; return true; }   /* true: he isn't free to walk */
  if (moving || m.walk) { A.idle = 0; A.scr = -1; m.anim = null; return false; }
  A.idle += dt;
  if (A.scr < 0 && A.idle > A.next && Math.random() < dt * .5) { A.scr = 0; }
  if (A.scr >= 0) { A.scr += dt; const k = Math.floor(A.scr / .32); if (k >= 3) { A.scr = -1; A.idle = 0; A.next = 30 + Math.random() * 60; } else { m.anim = { k: 0, f: 4 + k }; return false; } }
  const seq = [0, 1, 2, 3, 2, 1, 0, 7]; m.anim = { k: 0, f: seq[Math.floor(A.idle * 1.2) % seq.length] }; return false; }
/* after he's moved: the run frames when he's running */
function heroRunFrames(m, dt, running) { if (!heroIsHim(m)) return; const A = heroAS(m); if (A.act || A.sit) return;
  if (m.walk && running) { A.rt += dt; m.anim = { k: 2, f: Math.floor(A.rt * 12) % 8 }; } else if (m.walk) m.anim = null; }
function heroSitToggle(m) { m = m || FOOT.me; if (!heroIsHim(m)) { say('Only he sits like that', 1); return; } const A = heroAS(m); if (A.act) return;
  if (A.sit === 0 || A.sit === 3) { A.sit = 1; say('He sits down', .8); } else { A.sit = 3; } }
/* the keys; true if it was one of his */
function heroKey(c) { const m = FOOT.me; if (c === 'KeyV') heroSitToggle(m); else if (c === 'Space') heroAct(m, 'jump'); else if (c === 'KeyC') heroAct(m, 'punch'); else if (c === 'KeyT') heroAct(m, 'kick'); else if (c === 'KeyY') heroAct(m, 'flinch'); else if (c === 'KeyP') playerMode(!S.playerMode); else return false; return true; }
/* the controller's L2 combos must not also fire the face buttons' own jobs (drop a light, get in, ...) or dancing on the press */
{ const fp = footPad; footPad = function (dt) { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (gp && S.playerMode) gp.buttons.forEach((x, i) => { if (i !== 7) FPAD.prev[i] = true; }); else if (gp) { if (gp.buttons[10] && gp.buttons[10].pressed) FPAD.prev[10] = true; if (gp.buttons[6] && gp.buttons[6].pressed) for (const i of [0, 1, 2, 3, 6]) if (gp.buttons[i] && gp.buttons[i].pressed) FPAD.prev[i] = true; } } catch (e) {} return fp(dt); }; }
/* on foot */
{ const fc = footControls; footControls = function (dt) { const m = FOOT.me; if (typeof RE !== 'undefined' && RE.on) return fc(dt);
    const mv = typeof KEYS !== 'undefined' && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => KEYS.has(k)) || (FOOT.pad && Math.hypot(FOOT.pad.lx || 0, FOOT.pad.ly || 0) > .3) || (typeof JOY !== 'undefined' && JOY.on);
    const held = m && DRIVE.foot ? heroAnimTick(m, dt, mv) : false; if (held) { m.walk = false; return; } const r = fc(dt);
    if (m && DRIVE.foot) heroRunFrames(m, dt, (typeof KEYS !== 'undefined' && (KEYS.has('ShiftLeft') || KEYS.has('ShiftRight'))) || !!(FOOT.pad && FOOT.pad.run) || Math.abs(m.speed || 0) > 3); return r; }; }
addEventListener('keydown', e => { if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (typeof SET !== 'undefined' && SET.on) return;
  if (!DRIVE.foot || (typeof PLANE !== 'undefined' && PLANE.on) || (typeof RE !== 'undefined' && RE.on)) return; if (!['KeyV', 'Space', 'KeyC', 'KeyT', 'KeyY', 'KeyP'].includes(e.code)) return; if (heroKey(e.code)) e.preventDefault(); });
/* in the apartments */
if (typeof reStep === 'function') { const st = reStep; reStep = function (dt) { const m = FOOT.me, K = RE.keys, mv = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => K.has(k)) || (typeof JOY !== 'undefined' && JOY.on);
    const held = heroAnimTick(m, dt, mv || RE.walk); if (held) { RE.walk = false; RE.t += dt; return; } st(dt);
    if (m) { m.walk = RE.walk; let gp = null; try { gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); } catch (e) {}
      heroRunFrames(m, dt, K.has('ShiftLeft') || K.has('ShiftRight') || !!(gp && gp.buttons[0] && gp.buttons[0].pressed && !(gp.buttons[6] && gp.buttons[6].pressed)) || (typeof JOY !== 'undefined' && Math.hypot(JOY.x, JOY.y) > .97)); } }; }
/* a big clap of thunder overhead makes him flinch */
function heroThunder(s) { if (S.reFlinch === false || s < .8) return; const m = FOOT.me; if (!heroIsHim(m)) return; const A = heroAS(m); if (A.sit || A.act || m.walk) return; if (Math.random() < .75) heroAct(m, 'flinch'); }
/* ---------- player mode: the controller (and keyboard) only does his moves ----------
   D-pad down (or P) turns it on and off. On:  left stick walk · R2 run · A jump · X punch · B kick · Y flinch · L3 sit / get up.
   Everything else the buttons normally do on foot (lights, getting in the truck, switching characters, the cigarette, dancing)
   waits until player mode is off again. */
function playerMode(on) { setS('playerMode', !!on, true); playerBadge(); say(on ? 'PLAYER MODE · A jump · X punch · B kick · Y flinch · L3 sit · R2 run · D-pad down to leave' : 'Player mode off · buttons back to normal', on ? 4 : 1.6); }
function playerBadge() { let el = document.getElementById('playerBadge'); if (!el) { el = document.createElement('div'); el.id = 'playerBadge'; el.className = 're-keep';
    el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:60;padding:5px 10px;border-radius:6px;background:rgba(20,18,16,.72);color:#ffd36a;font:600 12px/1.3 system-ui,sans-serif;pointer-events:none;letter-spacing:.04em'; document.body.appendChild(el); }
  el.textContent = 'PLAYER MODE · A jump · X punch · B kick · Y flinch · L3 sit · R2 run'; el.style.display = S.playerMode && DRIVE.foot ? 'block' : 'none'; }
setInterval(() => { try { playerBadge(); } catch (e) {} }, 500);
/* while he's in an apartment the street's physics waits (the truck's parked; nothing out there needs to move) */
{ const ps = physicsStep; physicsStep = function (dt) { if (typeof RE !== 'undefined' && RE.on && DRIVE.foot) return; return ps(dt); }; }
