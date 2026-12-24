/* ===== EXPERIMENT: a loop-the-loop on the Figure eight =====
   A steel loop stands on a straight of the Figure eight, away from the bridge, the jumps and the start. Hit it at speed (over 12 m/s) and the
   truck rides right round it, upside down at the top, and comes out the far side a few metres over, at the speed you went in.
   Too slow, and you simply drive under the loop's arch. The other trucks drive through underneath.
   The ride is guided (the engine's ground is a height map, so it can't hold a truck upside down on its own); everything else is normal driving.
   Switch: Settings > "Loop-the-loop on the Figure eight (experiment)", off by default. */
const LOOP = { key: '', at: null, ride: null, R: 8, side: 4.6 };
function loopFind() { const P = RALLY.path, M = P.length, L = RALLY.L, st = P[RALLY.startIdx || 0].s; let best = null, bk = 1e9;
  for (let i = 0; i < M; i += 2) { const p = P[i]; if (rallyDs(p.s, 0) < 130 || (!isNaN(RALLY.sLow) && rallyDs(p.s, RALLY.sLow) < 130) || rallyDs(p.s, st) < 90) continue;
    if ((RALLY.jumps || []).some(J => rallyDs(J.s, p.s) < 70)) continue; const av = RALLY.course && RALLY.course.loopAvoid; if (av && Math.hypot(p.x - av[0], p.z - av[1]) < 80) continue; let k = 0; for (let j = -10; j <= 10; j++) k += Math.abs(P[(i + j + M) % M].k || 0); if (k < bk) { bk = k; best = i; } }
  return best; }
function loopBuild() { const P = RALLY.path, M = P.length, i = loopFind(); if (i === null) return null; const d = rallyDir(), p = P[i], q = P[(i + 3 * d + M) % M];
  let u = [q.x - p.x, q.z - p.z]; const l = Math.hypot(u[0], u[1]) || 1; u = [u[0] / l, u[1] / l]; const n = [-u[1], u[0]], yaw = Math.atan2(u[0], u[1]), y = Math.min(p.y, groundH(p.x, p.z));
  const A = { tyaw: -Math.atan2(u[1], u[0]), i, E: [p.x - n[0] * LOOP.side / 2, y, p.z - n[1] * LOOP.side / 2], u, n, yaw };
  const b = MB(), R = LOOP.R, N = 56, qy = Q.axis([0, 1, 0], yaw), at = (th, lat, r) => { const s = Math.sin(th), c = Math.cos(th), f = lat; return [A.E[0] + u[0] * r * s + n[0] * f, A.E[1] + R - r * c, A.E[2] + u[1] * r * s + n[1] * f]; };
  for (let k = 0; k < N; k++) { const th = (k + .5) / N * Math.PI * 2, lat = LOOP.side * th / (Math.PI * 2), qq = Q.mul(qy, Q.axis([1, 0, 0], -th)), rot = v => Q.rot(qq, v);
    if (th < .35 || th > Math.PI * 2 - .35) continue;   /* the bottom is the road itself */
    mbBox(b, at(th, lat, R + .2), [3.3, .18, R * Math.PI / N + .05], k % 2 ? [190, 196, 206] : [170, 176, 186], 11, null, rot);
    for (const sd of [-1, 1]) mbBox(b, at(th, lat + sd * 3.4, R - .1), [.12, .3, R * Math.PI / N + .05], [230, 40, 40], 39, null, rot); }
  /* the legs and the base */
  for (const sd of [-1, 1]) for (const fw of [-1, 1]) { const top = at(Math.PI, LOOP.side / 2 + sd * 4.2, R), base = [A.E[0] + u[0] * fw * R * .8 + n[0] * (LOOP.side / 2 + sd * 4.6), A.E[1], A.E[2] + u[1] * fw * R * .8 + n[1] * (LOOP.side / 2 + sd * 4.6)];
    const mid = [(top[0] + base[0]) / 2, (top[1] + base[1]) / 2, (top[2] + base[2]) / 2], dv = [top[0] - base[0], top[1] - base[1], top[2] - base[2]], len = Math.hypot(...dv);
    const ax = [dv[2] * 0 - 0, 0, 0], pitch = Math.atan2(Math.hypot(dv[0], dv[2]), dv[1]), qa = Q.mul(Q.axis([0, 1, 0], Math.atan2(dv[0], dv[2])), Q.axis([1, 0, 0], pitch));
    mbBox(b, mid, [.25, len / 2, .25], [60, 64, 72], 11, null, v => Q.rot(qa, v)); }
  A.mesh = mbFinish(b); return A; }
frameStep('pre', 'loop the loop', (dt) => { const on = RALLY.course && RALLY.path && ((S.loopExperiment === true && RALLY.course.id === 'eight') || (RALLY.course.loop && S.hellLoop !== false));
  const key = on ? RALLY.course.id + '|' + rallyDir() + '|' + RALLY.L : ''; if (key !== LOOP.key) { LOOP.key = key; LOOP.ride = null; MESH.loop = null; LOOP.at = null; if (on) try { LOOP.at = loopBuild(); MESH.loop = LOOP.at && LOOP.at.mesh; } catch (e) { console.warn('loop', e); } }
  const A = LOOP.at, B = TRUCK.body; if (!on || !A || !B || REPLAY.on) return; const R = LOOP.R;
  if (!LOOP.ride) { const dx = B.x[0] - A.E[0], dz = B.x[2] - A.E[2], al = dx * A.u[0] + dz * A.u[1], la = dx * A.n[0] + dz * A.n[1], v = B.v[0] * A.u[0] + B.v[2] * A.u[1];
    if (al > -1.5 && al < 1.5 && Math.abs(la) < 3.2 && v > (+S.loopMinSpeed || 12)) LOOP.ride = { th: 0, v: Math.min(v, 30), la }; else return; }
  const r = LOOP.ride; r.th += r.v * (dt || 1 / 60) / R; if (r.th >= Math.PI * 2) { B.v = [A.u[0] * r.v, 0, A.u[1] * r.v]; B.q = Q.axis([0, 1, 0], A.tyaw); LOOP.ride = null; LOOP.done = (LOOP.done || 0) + 1; return; }
  const th = r.th, s = Math.sin(th), c = Math.cos(th), lat = r.la + LOOP.side * th / (Math.PI * 2), rr = R - 1.15;
  B.x = [A.E[0] + A.u[0] * rr * s + A.n[0] * lat, A.E[1] + R - rr * c, A.E[2] + A.u[1] * rr * s + A.n[1] * lat];
  B.v = [A.u[0] * r.v * c, r.v * s, A.u[1] * r.v * c]; B.w = [0, 0, 0]; B.q = Q.mul(Q.axis([0, 1, 0], A.tyaw), Q.axis([0, 0, 1], th)); });   /* the truck's own forward is its local +x, pitched about its local z */
