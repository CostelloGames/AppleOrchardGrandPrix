/* ===== the teaching first race =====
   Before GO: the controls, one card at a time, with the controller button and the keyboard key (read from your own bindings).
   During the race: a tip the first time each thing happens (off course, wrong way, airborne, rolling over, mud, stuck, laps).
   Tips are shown once ever; the switch "raceTips" turns them off, "Career → reset" brings them back. */
const TEACH = { el: null, tip: null, tipT: 0, seen: null, airT: 0, lapSeen: 0 };
const PAD_NAMES = { b0: '✕', b1: '○', b2: '□', b3: '△', b4: 'L1', b5: 'R1', b6: 'L2', b7: 'R2', b8: 'Share', b9: 'Options', b10: 'L3', b11: 'R3', b12: 'D-pad ↑', b13: 'D-pad ↓', b14: 'D-pad ←', b15: 'D-pad →', b16: 'PS', b17: 'Touchpad' };
function teachPad(id) { const s = ((typeof BIND !== 'undefined' && BIND.pad[id]) || [])[0]; if (!s) return null; if (BIND.pad[id].includes('b17')) return 'Touchpad'; if (s[0] === 'b') return PAD_NAMES[s] || 'button ' + s.slice(1); return +s.slice(1, -1) < 2 ? 'Left stick' : 'Right stick'; }
function teachKey(id) { const k = ((typeof BIND !== 'undefined' && BIND.keys[id]) || [])[0]; if (!k) return null; return k.replace(/^Key|^Digit/, '').replace(/^Arrow(.*)/, (m, d) => ({ Up: '↑', Down: '↓', Left: '←', Right: '→' })[d] || d); }
/* [text, pad label, key label]; ids are looked up so a remapped control shows its new button */
const TEACH_CARDS = () => [
  ['You start in PARK. Hold the gas to rev the engine', teachPad('throttle'), teachKey('throttle')],
  ['On GO, shift into DRIVE. Revved up on GO = a fast launch', teachPad('park'), teachKey('park')],
  ['Steer', 'Left stick', [teachKey('left'), teachKey('right')].filter(Boolean).join(' ')],
  ['Brake. Keep holding it to reverse', teachPad('brake'), teachKey('brake')],
  ['Handbrake: swing the back round tight corners', teachPad('hand'), teachKey('hand')],
  ['Off the road or on your roof? Back on the track', teachPad('reset'), teachKey('reset')],
  ['Change the camera', teachPad('camera'), teachKey('camera')],
  ['Stuck on your belly? Rock the left stick to shift your weight', 'Left stick', null],
  ['Catch the trucks ahead. Good luck!', null, null]];
const TEACH_TIPS = {
  off: ['Off the course! Get back on the road', 'reset'],
  wrong: ['Wrong way! Turn round, or put it back on the track', 'reset'],
  air: ['Airborne! Let off the steering and land it on all four', null],
  roll: ['Rolling over! Roll too many times and you fly out of the cab', 'reset'],
  mud: ['Mud and water slow you down. Stay on the gas, keep it straight', null],
  stuck: ['Stuck? Hold brake to back up, or rock the left stick', 'brake'],
  lap: ['That\u2019s a lap! Laps count as you cross the start line', null],
  final: ['Final lap! Give it everything', null],
  drift: ['Tip: tap the handbrake as you steer into a tight corner', 'hand'] };
function teachSeen() { if (!TEACH.seen) TEACH.seen = store.get('teachSeen', {}); return TEACH.seen; }
function teachReset() { TEACH.seen = {}; store.set('teachSeen', {}); }
function teachEl() { if (TEACH.el) return TEACH.el; const e = TEACH.el = document.createElement('div'); e.id = 'teachcard';
  e.style.cssText = 'position:fixed;left:50%;bottom:17vh;transform:translateX(-50%);z-index:60;pointer-events:none;display:none;font:bold 20px ui-monospace,monospace;color:#fff;text-align:center;background:rgba(10,14,30,.78);border:2px solid #ffd23a;border-radius:10px;padding:12px 20px;max-width:86vw;box-shadow:0 4px 18px rgba(0,0,0,.5)';
  document.body.append(e); return e; }
const teachChip = t => `<span style="display:inline-block;min-width:34px;padding:4px 10px;margin:0 4px;border-radius:7px;background:#ffd23a;color:#10142a;font-size:20px">${t}</span>`;
function teachShow(txt, pad, key, small) { const e = teachEl(), keys = [pad && teachChip(pad), key && teachChip(key)].filter(Boolean).join('<span style="opacity:.6;font-size:15px"> or </span>');
  e.innerHTML = (small ? `<div style="font-size:12px;color:#9fb0ff;margin-bottom:6px">${small}</div>` : '') + `<div style="margin-bottom:${keys ? 10 : 0}px">${txt}</div>` + (keys ? `<div>${keys}</div>` : ''); e.style.display = ''; }
function teachHide() { if (TEACH.el) TEACH.el.style.display = 'none'; }
function teachTip(k) { if (S.raceTips === false) return; const seen = teachSeen(); if (seen[k] || TEACH.tip) return; const T = TEACH_TIPS[k]; if (!T) return; seen[k] = 1; store.set('teachSeen', seen);
  TEACH.tip = k; TEACH.tipT = 4.5; teachShow(T[0], T[1] && teachPad(T[1]), T[1] && teachKey(T[1]), 'TIP'); }
function teachTick(dt) { const R = RALLY.race; if (!R) { if (TEACH.tip || (TEACH.el && TEACH.el.style.display !== 'none')) { TEACH.tip = null; teachHide(); } return; }
  /* before GO, in the teaching race: one control per card, the last few seconds left clear for the countdown */
  if (R.st === 'count') { if (!R.teach) return; const C = TEACH_CARDS(), per = 3, lead = C.length * per + 3.2, left = R.t - .2;
    if (left > lead || left < 3.2) { teachHide(); return; } const i = Math.min(C.length - 1, Math.floor((lead - left) / per)), c = C[i]; teachShow(c[0], c[1], c[2], 'HOW TO DRIVE · ' + (i + 1) + ' / ' + C.length); return; }
  if (R.st !== 'run' || REPLAY.on) { teachHide(); TEACH.tip = null; return; }
  if (TEACH.tip) { TEACH.tipT -= dt; if (TEACH.tipT <= 0) { TEACH.tip = null; teachHide(); } return; }
  if (S.raceTips === false) return; const T = TRUCK, B = T.body; if (!B) return; const up = B.dirW([0, 1, 0]);
  if (R.off) teachTip('off'); else if (R.wrongT > 1.5) teachTip('wrong');
  else if (up[1] < .25) teachTip('roll');
  else if ((T.stuckT || 0) > 1.6) teachTip('stuck');
  else { const air = T.wheels.every(w => !w.contact); TEACH.airT = air ? TEACH.airT + dt : 0; if (TEACH.airT > .5) teachTip('air');
    else if (typeof mudAt === 'function' && mudAt(B.x[0], B.x[2]) > .5 && Math.abs(T.speed) > 3) teachTip('mud');
    else if (R.lap === 2 && R.laps > 2) teachTip('lap'); else if (R.lap === R.laps && R.laps > 1) teachTip('final');
    else if (R.clock > 25 && R.teach) teachTip('drift'); } }
{ const _rt = rallyTick; rallyTick = function (dt) { const r = _rt.apply(this, arguments); try { teachTick(dt); } catch (e) { } return r; }; }
