/* ===== your ghost: your best lap on each course (and direction) is recorded and replayed as a see-through truck you race against.
   The same recording becomes the AI's racing line: where you put the truck across the road, it aims to put its own. ===== */
const GHOST = { rec: [], t: 0, lapT: 0, cur: null, key: '' };
const ghostKey = () => 'ghost_' + RALLY.course.id + '_' + rallyDir();
function ghostLoad() { const k = ghostKey(); if (GHOST.key !== k) { GHOST.key = k; GHOST.cur = store.get(k, null); } return GHOST.cur; }
function ghostClear() { store.set(ghostKey(), null); store.set(aiLineKey(), null); GHOST.key = ''; paceDirtyAI(); say('Ghost cleared for this course and direction.', 2); }
/* record your truck 20 times a second during a race (not while you're watching the AI on its own) */
function ghostTick(dt) { const R = RALLY.race; if (!R || R.st !== 'run' || R.spectate || !dt) { GHOST.t = 0; return; }
  GHOST.t += dt; if (GHOST.t < .05) return; GHOST.t = 0; const B = TRUCK.body, lt = R.clock - R.lapStart;
  if (!GHOST.rec.length || lt < GHOST.rec[GHOST.rec.length - 1][0]) GHOST.rec = [];
  GHOST.rec.push([+lt.toFixed(2), +B.x[0].toFixed(2), +B.x[1].toFixed(2), +B.x[2].toFixed(2), ...B.q.map(v => +v.toFixed(3))]); }
/* a lap is done: if it's your best, it becomes the ghost, and its line becomes the AI's line */
function ghostLapDone(lt, best) { const rec = GHOST.rec; GHOST.rec = []; if (!best || rec.length < 20 || rec[0][0] > 1) return;
  store.set(ghostKey(), { t: lt, f: rec }); GHOST.key = '';
  const P = RALLY.path, M = P.length, L = new Array(M).fill(null); let idx;
  for (const fr of rec) { const [i, dd] = rallyNearest(fr[1], fr[3], idx, idx === undefined ? 0 : 15); if (dd > RALLY.hw + 3) continue;
    const lat = clamp((fr[1] - P[i].x) * P[i].n[0] + (fr[3] - P[i].z) * P[i].n[1], -(RALLY.hw - .6), RALLY.hw - .6);
    if (idx !== undefined && L[idx] !== null) { let st = ((i - idx) % M + M) % M; if (st > M / 2) st -= M; const n = Math.abs(st), sg = Math.sign(st); if (n > 1 && n < 30) for (let k = 1; k < n; k++) L[(idx + sg * k + M) % M] = +(L[idx] + (lat - L[idx]) * k / n).toFixed(2); }
    L[i] = +lat.toFixed(2); idx = i; }
  store.set(aiLineKey(), L); paceDirtyAI(); AILINE.dirty = true; say('New best lap: it\'s your ghost now' + (S.ghostLine !== false ? ', and the AI\'s line.' : '.'), 2.5); }
/* draw the ghost where you were at this point in your best lap */
function ghostDraw(gl, U, draw) { const R = RALLY.race; if (!R || R.st !== 'run' || S.ghostOn === false || !MESH.truck) return; const G = ghostLoad(); if (!G) return;
  const lt = R.clock - R.lapStart, F = G.f; if (lt > F[F.length - 1][0]) return; let a = 0, b = F.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (F[m][0] <= lt) a = m; else b = m; }
  const fa = F[a], fb = F[b], u = clamp((lt - fa[0]) / Math.max(1e-3, fb[0] - fa[0]), 0, 1), x = [0, 1, 2].map(k => fa[1 + k] + (fb[1 + k] - fa[1 + k]) * u);
  let q = [0, 1, 2, 3].map(k => fa[4 + k] + (fb[4 + k] - fa[4 + k]) * u); const ql = Math.hypot(...q) || 1; q = q.map(v => v / ql);
  const ga = clamp((S.ghostAlpha ?? 50) / 100, 0, 1); if (ga <= .02) return;
  const B = TRUCK.body, com = B.com, mp = V.sub(x, Q.rot(q, com)); gl.uniform3f(U.uTint, 1.6, 1.9, 2.4); gl.uniform1f(U.uFade, 1 - ga); draw(MESH.truck.body, U, M4.trs(mp, q));
  /* its wheels sit where yours do on the body */
  const ws = sv('wheelSize'), wwid = sv('wheelWidth'); gl.uniform1f(U.uIsWheel, 1);
  for (const w of TRUCK.wheels) { if (!w.hub) continue; const l = B.toL(w.hub), hub = V.add(x, Q.rot(q, l)); draw(MESH.truck.wheel, U, M4.trs(hub, q, [ws, ws, ws * wwid * (w.side > 0 ? 1 : -1)])); }
  gl.uniform1f(U.uIsWheel, 0); gl.uniform1f(U.uFade, 0); gl.uniform3f(U.uTint, 1, 1, 1); }
