/* ===== trucks fade instead of popping =====
   When a truck is put back on the road (yours or an AI's: upside down, stuck, off the course, or after its driver was thrown out) it fades
   away where it is, still rolling, for about half a second, and only then appears back on the road, fading in over the first half second.
   The old steady see-through look while a truck is "just put back" (it looked like flickering) is gone: it is solid once it has faded in,
   though it still passes through other trucks for those few seconds. Switch: Settings > Graphics > Fade trucks out and in. */
const TF = { p: null, now: false, LEN: .45 };
function tfOn() { return S.raceFade !== false && !(typeof REPLAY !== 'undefined' && REPLAY.on); }
/* how see-through to draw a truck: fading out before it is moved, fading in just after */
function tfFade(B, outT) { if (outT !== undefined && outT !== null) return clamp((TIME - outT) / TF.LEN, 0, 1); if (!(B.ghostT > 0) || !tfOn()) return 0; const g = B.ghostT; return g > 3 - TF.LEN ? (g - (3 - TF.LEN)) / TF.LEN : 0; }
{ const o = resetTruck; resetTruck = function () { if (TF.now || !tfOn()) return o.apply(this, arguments); if (TF.p) return; TF.p = { t: TIME, args: arguments }; }; }
{ const o = aiReset; aiReset = function (A) { if (TF.now || !tfOn() || !A) return o.apply(this, arguments); if (A.ejected) return o.apply(this, arguments); if (A.tfOut !== undefined) return; A.tfOut = TIME; }; }
function tfTick() { if (TF.p && TIME - TF.p.t >= TF.LEN) { const a = TF.p.args; TF.p = null; TF.now = true; try { resetTruck.apply(null, a); } finally { TF.now = false; } }
  if (typeof AIS !== 'undefined') for (const A of AIS) if (A.tfOut !== undefined && TIME - A.tfOut >= TF.LEN) { A.tfOut = undefined; TF.now = true; try { aiReset(A); } finally { TF.now = false; } } }
{ const o = updateCamera; updateCamera = function (dt) { o(dt); try { tfTick(); } catch (e) { console.warn('truck fade', e); TF.p = null; } }; }
