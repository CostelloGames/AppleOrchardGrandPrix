/* ---------- thumb joystick for touch screens ----------
   Put a thumb down anywhere in the lower-left of the screen: the stick appears under it and he walks the way you push
   (push further to run). Works on foot in the world and in the apartments. Only on touch screens. */
const JOY = { x: 0, y: 0, on: false, id: null };
function joyBuild() { if (document.getElementById('joyZone')) return; const z = document.createElement('div'); z.id = 'joyZone';
  z.style.cssText = 'position:fixed;left:0;bottom:0;width:48vw;height:42vh;z-index:35;touch-action:none;pointer-events:auto';
  const base = document.createElement('div'), knob = document.createElement('div');
  base.style.cssText = 'position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:60px;border:2px solid rgba(255,255,255,.35);background:rgba(0,0,0,.18);display:none;pointer-events:none';
  knob.style.cssText = 'position:absolute;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:27px;background:rgba(255,255,255,.35);left:60px;top:60px;pointer-events:none';
  base.appendChild(knob); z.appendChild(base);
  /* a faint ring where the stick lives, so you know it's there */
  const hint = document.createElement('div'); hint.style.cssText = 'position:absolute;left:34px;bottom:34px;width:96px;height:96px;border-radius:48px;border:2px dashed rgba(255,255,255,.18);pointer-events:none'; z.appendChild(hint);
  let ox = 0, oy = 0; const R = 56;
  const move = (cx, cy) => { let dx = cx - ox, dy = cy - oy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.left = (60 + dx) + 'px'; knob.style.top = (60 + dy) + 'px'; JOY.x = dx / R; JOY.y = dy / R; };
  z.addEventListener('pointerdown', e => { if (JOY.on) return; JOY.on = true; JOY.id = e.pointerId; z.setPointerCapture(e.pointerId); const r = z.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
    base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.style.display = 'block'; hint.style.display = 'none'; move(ox, oy); try { if (typeof audioStart === 'function') audioStart(); } catch (er) {} });
  z.addEventListener('pointermove', e => { if (JOY.on && e.pointerId === JOY.id) move(e.clientX, e.clientY); });
  const up = e => { if (e.pointerId !== JOY.id) return; JOY.on = false; JOY.id = null; JOY.x = JOY.y = 0; base.style.display = 'none'; hint.style.display = 'block'; };
  z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); document.body.appendChild(z);
  const show = () => { z.style.display = (S.joystick === false) ? 'none' : ''; }; show(); UI.onChange.push(k => { if (k === 'joystick' || k === '*') show(); }); }
if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', joyBuild); else setTimeout(joyBuild, 0); }
/* on foot: the stick acts like a controller's left stick */
{ const fp = footPad; footPad = function (dt) { const r = fp(dt); if (!JOY.on && !JOY.x && !JOY.y) return r; const o = r || { lx: 0, ly: 0, run: false };
    const l = Math.hypot(JOY.x, JOY.y); return Object.assign({}, o, { lx: JOY.x, ly: JOY.y, run: o.run || l > .97 }); }; }
