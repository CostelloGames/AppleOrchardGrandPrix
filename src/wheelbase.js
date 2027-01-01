/* ===== wheel spacing sliders: how far apart the wheels sit, left to right (track) and front to back (wheelbase) =====
   Moves every truck's wheels (the physics and the picture) and rebuilds the bodies so the arches follow; the hit box and the body width stay
   as they are, so wide settings put the wheels out past the body like a monster truck. */
const TB0 = { wheelX: TRUCK_BASE.wheelX.slice(), track: TRUCK_BASE.track };
function wheelGeomApply() { const tw = clamp(+(S.raceTrackW ?? 1), .8, 1.6), bl = clamp(+(S.raceBaseL ?? 1), .85, 1.3);
  const wx = [TB0.wheelX[0] * bl, TB0.wheelX[1] * bl], tr = TB0.track * tw; if (wx[0] === TRUCK_BASE.wheelX[0] && wx[1] === TRUCK_BASE.wheelX[1] && tr === TRUCK_BASE.track) return false;
  TRUCK_BASE.wheelX = wx; TRUCK_BASE.track = tr;
  for (const T of [TRUCK, ...AIS]) for (const w of T.wheels || []) { if (w.ax === undefined) continue; w.x = wx[w.ax]; w.z = w.side * tr; }
  const T = MESH.truck; if (T && T.sq) { try { T.sq = { lo: buildSquareTruck(), hi: buildSquareTruck(true), wheel: T.sq.wheel }; if (T.rl) T.rl = { lo: buildRallyTruck(), hi: buildRallyTruck(true), far: buildRallyTruck(false, true), wheel: T.rl.wheel }; if (T.hc) T.hc = { lo: buildHatchCar(), hi: buildHatchCar(true), far: buildHatchCar(false, true), wheel: T.hc.wheel }; T.body = null; raceQuality(); } catch (e) { console.warn('wheel spacing', e); } }
  return true; }
{ let pend = 0; UI.onChange.push(k => { if (k !== 'raceTrackW' && k !== 'raceBaseL' && k !== '*') return; clearTimeout(pend); pend = setTimeout(wheelGeomApply, 120); }); }
/* new trucks (AI trucks for the next race) are made with the stock spacing: bring them in line each frame it changes */
frameStep('pre', 'wheel geometry', () => { const n = AIS.length; if (n !== wheelGeomApply.n) { wheelGeomApply.n = n; TRUCK_BASE.wheelX = TB0.wheelX.slice(); TRUCK_BASE.track = TB0.track; wheelGeomApply(); } });
setTimeout(wheelGeomApply, 0);
