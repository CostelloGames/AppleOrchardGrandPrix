/* ===== tumbling: a truck on its side or roof digs in instead of skating =====
   The underside keeps the old body grip (so scraping over a jump is unchanged); the sides, roof and corners grip the ground hard, so a
   truck sliding sideways catches, goes over, and keeps rolling until it runs out of speed. Slider: Settings > Tyres and wheels. */
{ const o = worldContacts; worldContacts = function (B, p, r, mu, boxes) {
    if (B && (B === TRUCK.body || B.racer)) { const l = B.toL(p); if (l[1] > -.42) mu = Math.max(mu, +(S.raceHullGrip ?? 1.6)); }
    return o(B, p, r, mu, boxes); }; }
/* tripping: a truck sliding sideways faster than about 9 m/s with its wheels down has its leading side dig in, which pulls
   it over toward the slide; once over, the gripping body keeps it rolling. Slider "Tripping" (0 = off). */
function tumbleTrip(T, dt) { const B = T.body; if (!B || !(dt > 0)) return; const k = +(S.raceTrip ?? 1); if (!(k > 0)) return;
  const side = B.dirW([0, 0, 1]), vs = V.dot(B.v, side), up = B.dirW([0, 1, 0]), on = (T.wheels || []).filter(w => w.contact).length; const over = Math.abs(vs) - 9;
  if (over <= 0 || on < 2 || up[1] < .3) return; const fwd = B.dirW([1, 0, 0]); B.w = V.add(B.w, V.mul(fwd, Math.sign(vs) * Math.min(over, 14) * .55 * k * dt * 60 / 60 * 6)); }
{ const o = updateCamera; updateCamera = function (dt) { if (!REPLAY.on && !S.pause && TRUCK.body) { try { const d = Math.min(dt, .05) * (sv('timeScale') || 1); tumbleTrip(TRUCK, d); for (const A of AIS) tumbleTrip(A, d); } catch (e) { } } return o(dt); }; }
/* grabbing: a truck on its side or roof that is still moving catches the ground and is thrown into a roll the way it is going
   (like a tyre rolling), instead of skating on its hood. Slider "Rolling when over" (0 = off). */
function tumbleGrab(T, dt) { const B = T.body; if (!B || !(dt > 0)) return; const k = +(S.raceTumble ?? 1); if (!(k > 0)) return;
  const up = B.dirW([0, 1, 0]); if (up[1] > .55) return; const gy = groundH(B.x[0], B.x[2], B.x[1]); if (B.x[1] - gy > 1.9) return;   /* only when the body is near the ground */
  const vh = [B.v[0], 0, B.v[2]], sp = V.len(vh); if (sp < 2.5) return; const dir = V.mul(vh, 1 / sp), axis = V.cross([0, 1, 0], dir), along = Math.abs(V.dot(dir, B.dirW([1, 0, 0]))), R = 1.05 + 1.2 * along, want = V.mul(axis, sp / R * Math.min(1.6, .55 + .45 * k));   /* rolling sideways turns about the short width, flipping end over end about the long length */
  const a = Math.min(1, dt * 9 * k), keep = V.mul(dir, V.dot(B.w, dir)); B.w = V.add(V.mul(V.sub(B.w, keep), 1 - a), V.add(V.mul(want, a), keep)); }
{ const o = updateCamera; updateCamera = function (dt) { if (!REPLAY.on && !S.pause && TRUCK.body) { try { const d = Math.min(dt, .05) * (sv('timeScale') || 1); tumbleGrab(TRUCK, d); for (const A of AIS) tumbleGrab(A, d); } catch (e) { } } return o(dt); }; }
