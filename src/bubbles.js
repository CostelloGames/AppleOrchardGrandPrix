/* ===== speech bubbles: what the drivers shout, as comic text (no voices) =====
   A truck rammed by another truck: its driver yells at them ("HEY! WATCH IT!", "YOU @#$%&!"). A flier who fainted and comes round
   mid-air: "OH MY GOD!". The bubble hangs over the driver's head and follows him for a moment, then fades. Worked out from the race
   recording, so the replay shows the same bubbles at the same moments. Switch: Settings > Graphics > Speech bubbles. */
const BUB = { list: [], el: null, seen: new Set(), cool: new Map() };
/* the owner switched these off for now: turn them off once for everyone who had them on */
if (!store.get('bubblesOffV1', false)) { store.set('bubblesOffV1', true); try { setS('raceBubbles', false); } catch (e) { S.raceBubbles = false; } }
const BUB_RAM = ['HEY! WATCH IT!', 'YOU @#$%&!', 'LEARN TO DRIVE, @#$%!', 'WHAT THE #@$%?!', 'MY PAINT!!', 'OH, COME ON!', '@#$%&!!!', 'HEY, YOU @#$%!', 'SERIOUSLY?!'];
const BUB_WAKE = ['OH MY GOD!', 'OH MY GOD OH MY GOD!', 'OH MY GOD!!', 'WHERE AM I?!', 'NOOOOO!'];
function bubSay(key, at, text, dur) { if (BUB.seen.has(key)) return; BUB.seen.add(key); if (BUB.seen.size > 500) BUB.seen.clear(); BUB.list.push({ at, text, t: 0, dur: dur || 1.8, el: null }); }
function bubTick(dt) { if (S.raceBubbles === false || typeof drvSource !== 'function') { bubClear(); return; }
  /* only seen from your own cab (what the others yell at you), or while you are the one flying (what fliers shout); never from the outside cameras */
  const inCab = S.camMode === 'cab' && !(typeof REPLAY !== 'undefined' && REPLAY.on), flying = typeof EJ !== 'undefined' && !!EJ.cur && !(typeof REPLAY !== 'undefined' && REPLAY.on); if (!inCab && !flying) { bubClear(); return; }
  const [rec, t] = drvSource(); if (!rec || !rec.frames || !rec.frames.length) { bubClear(); return; }
  if (BUB.rec !== rec.id) { bubClear(); BUB.rec = rec.id; BUB.seen.clear(); BUB.cool.clear(); }
  /* rammed: a hard knock this moment with another truck right there */
  const r = recAt(rec, t), i = r[0], F = rec.frames;
  for (let k = 0; k < rec.n && inCab; k++) { if ((BUB.cool.get(k) || -9) > t - 10) continue; let kn = 0; for (let j = i; j >= 0 && F[j][0] > t - .12; j--) kn = Math.max(kn, F[j][1 + k * RF + 17]); if (kn < 4.5) continue;
    const me = recCar(rec, k, t).p; if (V.len(V.sub(me, CAM.pos)) > 70) continue; let near = false; for (let j = 0; j < rec.n && !near; j++) if (j !== k && V.len(V.sub(recCar(rec, j, t).p, me)) < 7.5) near = true; if (!near) continue;
    if (typeof ejNow === 'function' && ejOfRec(rec, k, t)) continue; BUB.cool.set(k, t); if (hash1(t * 1.9 + k) < .5) continue;   /* only every other ram gets a line */ let n = Math.floor(hash1(t * 3.7 + k * 1.3) * BUB_RAM.length); while (BUB.list.some(b => b.text === BUB_RAM[n])) n = (n + 1) % BUB_RAM.length;   /* two drivers never yell the same thing at once */
    bubSay('r' + k + ':' + Math.round(t * 10), () => { const [r2, t2] = drvSource(); const c = recCar(r2, k, t2); return V.add(c.p, Q.rot(c.q, [-.1, 2.3, -.3])); }, BUB_RAM[n], 1.9); }
  /* a flier who comes round after fainting */
  for (const ev of rec.ej || []) { if (!flying) break; const a = typeof ejAt === 'function' ? ejAt(ev, t) : null; if (!a || a.st !== 'fly' || ejHeart(ev, a.dt) !== 4) continue;
    const fs = ejFaints(ev), w = fs.findIndex(([s, e]) => a.dt >= e && a.dt < e + .6); if (w < 0) continue;
    bubSay('w' + ev.k + (ev.pas ? 'p' : '') + ':' + ev.t0.toFixed(2) + ':' + w, () => { const [, t2] = drvSource(), b = ejAt(ev, t2); return b ? V.add(b.p, [0, .9, 0]) : null; }, BUB_WAKE[Math.floor(hash1(ev.t0 + w * 7.7) * BUB_WAKE.length)], 1.3); }
  bubDraw(dt); }
function bubClear() { for (const b of BUB.list) if (b.el) b.el.remove(); BUB.list = []; }
function bubDraw(dt) { const cv = document.getElementById('cv'); if (!cv || !CAM.vp) return; const R = cv.getBoundingClientRect(), paused = typeof REPLAY !== 'undefined' && REPLAY.on && !REPLAY.playing;
  if (!BUB.el) { BUB.el = document.createElement('div'); BUB.el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:28;overflow:hidden'; document.body.appendChild(BUB.el);
    const st = document.createElement('style'); st.textContent = `.bub{position:absolute;transform:translate(-50%,-100%);background:#fff;color:#111;font:900 15px/1.15 ui-monospace,Menlo,Consolas,monospace;padding:6px 10px;border:3px solid #111;border-radius:14px;white-space:nowrap;letter-spacing:.5px}
      .bub:after{content:'';position:absolute;left:22%;bottom:-13px;border:7px solid transparent;border-top:9px solid #111}.bub:before{content:'';position:absolute;left:calc(22% + 3px);bottom:-7px;border:4px solid transparent;border-top:6px solid #fff;z-index:1}`; document.head.appendChild(st); }
  BUB.list = BUB.list.filter(b => { if (!paused) b.t += dt; if (b.t > b.dur) { if (b.el) b.el.remove(); return false; } return true; });
  for (const b of BUB.list) { const p = b.at(); if (!b.el) { b.el = document.createElement('div'); b.el.className = 'bub'; b.el.textContent = b.text; BUB.el.appendChild(b.el); }
    let show = !!p, x = 0, y = 0; if (p) { const q = M4.xform(CAM.vp, p), d = V.len(V.sub(p, CAM.pos)); if (q[3] <= .05 || d < 1.2) show = d < 1.2 || q[3] > .05; x = R.left + (q[0] * .5 + .5) * R.width; y = R.top + (.5 - q[1] * .5) * R.height;
      if (d < 3) { x = R.left + R.width * .3; y = R.top + R.height * .3; }   /* his own bubble seen from inside the cab: up on the screen */
      if (q[3] <= .05 && d >= 3) show = false; b.el.style.fontSize = Math.round(clamp(26 - d * .25, 12, 22)) + 'px'; }
    const k = b.t / b.dur, pop = Math.min(1, b.t / .12), fade = k > .8 ? 1 - (k - .8) / .2 : 1;
    b.el.style.display = show ? '' : 'none'; b.el.style.left = x + 'px'; b.el.style.top = y + 'px'; b.el.style.opacity = fade; b.el.style.transform = `translate(-50%,-100%) scale(${.6 + .4 * pop})`; } }
{ const o = updateCamera; updateCamera = function (dt) { o(dt); try { bubTick(dt); } catch (e) { console.warn('bubbles', e); } }; }
