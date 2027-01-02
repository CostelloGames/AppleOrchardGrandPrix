/* ===== AI opponents: the same truck, driven along the rally course's centre line =====
   Each one looks ahead, works out how fast it can take what's coming (corner radius, crests, its grip), brakes in time,
   and steers by aiming at a point ahead. They drive exactly your truck. Skill (0-1000) is only how well they drive it:
   how much of the road's width they use for their line, how close to the tyres' limit they corner, how late and hard they brake,
   how smooth their hands are and how often they make a mistake. 1000 = the best line and braking points the truck can manage. */
const AIS = [], AI_COLS = [[.55, .75, 1.05], [1.1, .55, .5], [.6, 1.05, .6], [1.15, 1.0, .45], [.85, .6, 1.1], [.55, .55, .6], [1.1, .8, .5]];
const AI_CFG = { decel: 4.5, look: .85, lookMin: 6, lookMax: 36, wheelbase: 3.3 };
const aiSkillRaw = () => (typeof RALLY !== 'undefined' && RALLY.race && RALLY.race.teach) ? 2 : clamp(+(S.aiSkill ?? 100), 0, 1000) / 100;   // 0..10 (the warm-up race: easy, so you can catch and pass them)
function makeAI(x, z, yaw, k, yHint) { const B = new Body(TRUCK_BASE.mass * sv('mass'), TRUCK_BASE.dims), com = truckCom(), sh = truckShape(); B.com = com;
  B.q = Q.axis([0, 1, 0], yaw); B.x = V.add([x, (yHint !== undefined ? groundH(x, z, yHint + 1) : groundH(x, z)) + .3, z], Q.rot(B.q, com)); B.mu = .5; B.e = .05; B.racer = true;
  B.obbs = sh.obbs.map(o => ({ c: V.sub(o.c, com), h: o.h, mu: o.mu })); B.spheres = sh.spheres.map(s => ({ c: V.sub(s.c, com), r: s.r }));
  const A = { body: B, wheels: [], rpm: 800, gear: 1, low: false, throttle: 0, brake: 0, steer: 0, steerIn: 0, hand: 0, mode: '4H', lockF: false, lockR: false, lockC: true, reverse: false, speed: 0, odo: 0, park: false, manual: false,
    idx: 0, prog: 0, lap: 1, done: false, time: 0, finish: 0, stuckT: 0, flipT: 0, n: k, wob: Math.random() * 9, lift: 0, col: AI_COLS[k % AI_COLS.length], name: 'Truck ' + (k + 2), jitter: (Math.random() - .5) * .08 };
  for (const [ix, ax] of TRUCK_BASE.wheelX.entries()) for (const s of [1, -1]) A.wheels.push({ ax: ix, front: ix === 0, side: s, x: ax, z: s * TRUCK_BASE.track, w: 0, ang: 0, comp: 0, prevComp: 0, contact: false, load: 0, slip: 0, slide: 0, mud: 0, snow: 0, gt: 0, steer: 0 });
  aiTune(A); return A; }
/* every AI truck is exactly your truck: no extra grip, power or top speed. Skill only changes how it drives. */
function aiTune(A) { A.gripMul = A.powerMul = A.topMul = 1; }
/* smarter by default: the old default (100) drove like a beginner; one time, a skill still at or below it moves to 550 */
if (!store.get('aiSmart1', false)) { try { if (typeof S !== 'undefined' && !(+S.aiSkill > 100)) setS('aiSkill', 550); } catch (e) { } store.set('aiSmart1', true); }
function aiClear() { AIS.length = 0; }
/* put it back on the course where it got to (after a roll or getting lost) */
function aiClearIdx(i, me) { const P = RALLY.path, M = P.length, d = rallyDir(); for (let n = 1; n < 40; n++) { const j = ((i - n * 4 * d) % M + M) % M, q = P[j];
    /* never on a jump, a gap, a tabletop or a bowl (that is where you get high-centred): back up till the road is plain */
    if (q.jump || (RALLY.course && RALLY.course.gaps && typeof rallyGapH === 'function' && Math.abs(rallyGapH(RALLY.course, q.s, 0)) > .05)) continue; if (![TRUCK, ...AIS].some(T => T !== me && T.body && Math.hypot(T.body.x[0] - q.x, T.body.x[2] - q.z) < 9)) return j; } return i; }   /* a spot on the road with nobody on it */
function aiReset(A) { const P = RALLY.path, d = rallyDir(), p = P[aiClearIdx(A.idx, A)], t = [p.t[0] * d, p.t[1] * d], keep = { idx: A.idx, prog: A.prog, lap: A.lap, time: A.time, launched: true, n: A.n, col: A.col, name: A.name, jitter: A.jitter, liv: A.liv, lk: A.lk, bestLap: A.bestLap, lapStart: A.lapStart, done: A.done };
  const B = makeAI(p.x + p.n[0] * 1.5, p.z + p.n[1] * 1.5, Math.atan2(-t[1], t[0]), A.n, p.y); Object.assign(A, B, keep); A.body.ghostT = 3; }

/* the racing line: an elastic band pulled tight inside the road (uses the width to straighten the corners), then a speed for every
   point on it: as fast as the grip allows in the bends and over crests, how quick the truck can pick up speed, and the braking it needs before each bend */
function aiPlan(f) { const C = RALLY.course, d = rallyDir(), g = GRAV, key = [d, S.ghostLine === false ? 0 : 1, Math.round(f * 20), JSON.stringify(store.get('aiLine_' + RALLY.course.id + '_' + d, null)).length, Math.round(g * 10), S.gripF, S.gripR, S.brake, S.slideGrip].join('_');   /* your settings change what the truck can do, so the plan follows them (gravity presses the tyres down harder: more grip) */ C.aiPlan = C.aiPlan || {}; if (C.aiPlan[key]) return C.aiPlan[key];
  const P = RALLY.path, M = P.length, emax = (RALLY.hw - 1.4) * f, e = new Float32Array(M), X = new Float32Array(M), Z = new Float32Array(M);
  const pos = i => { X[i] = P[i].x + P[i].n[0] * e[i]; Z[i] = P[i].z + P[i].n[1] * e[i]; }; for (let i = 0; i < M; i++) pos(i);
  const mine = S.ghostLine === false ? null : store.get('aiLine_' + C.id + '_' + d, null);   /* your drawn line wins wherever you've drawn it */
  if (emax > .05) for (const K of [24, 12, 6, 3, 2, 1]) for (let it = 0; it < 60; it++) for (let i = 0; i < M; i++) { if (mine && mine[i] !== null && mine[i] !== undefined) continue; const a = (i - K + M) % M, b = (i + K) % M, mx = (X[a] + X[b]) / 2 - X[i], mz = (Z[a] + Z[b]) / 2 - Z[i];
    e[i] = clamp(e[i] + (mx * P[i].n[0] + mz * P[i].n[1]) * .5, -emax, emax); pos(i); }
  /* curvature of the line, and the speed limits along it */
  if (mine) { for (let i = 0; i < M; i++) if (mine[i] !== null && mine[i] !== undefined) { e[i] = mine[i]; pos(i); }
    /* smooth the joins and your wobbles a little */ for (let it = 0; it < 4; it++) for (let i = 0; i < M; i++) { const a = (i - 1 + M) % M, b = (i + 1) % M; e[i] = (e[a] + 2 * e[i] + e[b]) / 4; pos(i); } }
  const k = new Float32Array(M), v = new Float32Array(M), grip = Math.min(sv('gripF'), sv('gripR')), mu = (.45 + .35 * f) * grip, crest = .8 + .3 * f, dec = (3 + 3 * f) * Math.min(1.6, sv('brake')) * g / 9.81;
  for (let i = 0; i < M; i++) { const a = (i - 2 + M) % M, b = (i + 2) % M, ax = X[i] - X[a], az = Z[i] - Z[a], bx = X[b] - X[i], bz = Z[b] - Z[i], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
    k[i] = Math.abs((ax * bz - az * bx) / (la * lb)) / ((la + lb) / 2 || 1); }
  for (let i = 0; i < M; i++) { const p = P[i], pa = P[(i - 4 + M) % M], pb = P[(i + 4) % M], kv = -(pa.y + pb.y - 2 * p.y) / 64; let c = Math.min(60, Math.sqrt(g * mu / Math.max(k[i], 1e-4)));
    if (kv > .0015) c = Math.min(c, Math.sqrt(g * crest / kv)); if (p.jump) c = Math.min(c, (23 + 6 * f) * Math.sqrt(g / 9.81)); if (RALLY.bridge && (rallyDs(p.s, 0) < 35 || rallyDs(p.s, RALLY.sLow) < 35)) c = Math.min(c, 20 + 3 * f); v[i] = c; }
  /* backward: where it has to brake (twice round, so the lap joins up) */
  /* only the braking pass sets targets: on the way out of a bend and up every straight it's simply flat out (the truck decides how fast that gets it going) */
  for (let pass = 0; pass < 2; pass++) {
    for (let q = M; q >= 1; q--) { const i = ((q * d) % M + M) % M, nx = (((q + 1) * d) % M + M) % M; v[i] = Math.min(v[i], Math.sqrt(v[nx] * v[nx] + 2 * dec * 2)); } }
  return (C.aiPlan[key] = { e, X, Z, v }); }

/* learning the corners: the plan's speeds are a first guess. Every AI truck is your truck, so whatever happens to one is what the truck can
   really do: a slide, a run wide off the road or a roll at some point lowers the speed into that stretch a little; a clean pass raises it
   slowly. Over a few laps (and races; it is kept per track and direction) they settle on the speeds the truck can actually carry, so a corner
   you watch them take is one your truck can take. Skill sets how far towards that limit they dare go. */
function aiLearnArr() { const C = RALLY.course, d = rallyDir(), M = RALLY.path.length, k = 'aiLearn_' + C.id + '_' + d; C.aiLearn = C.aiLearn || {};
  let L = C.aiLearn[d]; if (!L || L.length !== M) { L = C.aiLearn[d] = new Float32Array(M).fill(1); const st = store.get(k, null); if (st && st.length === M) for (let i = 0; i < M; i++) L[i] = clamp(st[i] / 1000, .7, 1.2); } return L; }
function aiLearnSave() { try { const C = RALLY.course, d = rallyDir(), L = C && C.aiLearn && C.aiLearn[d]; if (L) store.set('aiLearn_' + C.id + '_' + d, Array.from(L, v => Math.round(v * 1000))); } catch (e) { } }
function aiLearnHit(A, i, how) { if ((A.learnCool || 0) > 0) return; A.learnCool = 1.5; const L = aiLearnArr(), M = L.length, d = rallyDir(); for (let n = 0; n < 40; n++) { const j = ((i - n * d) % M + M) % M, w = n < 8 ? 1 : (40 - n) / 32; L[j] = Math.max(.7, L[j] * (1 - how * w)); } }
/* called every physics step, for each AI truck */
function aiDrive(dt, A) { const B = A.body, P = RALLY.path, M = P.length, d = rallyDir(), sk = Math.min(1, aiSkillRaw()), pro = Math.max(0, aiSkillRaw() - 1) / 9, C = AI_CFG; A.tick = (A.tick || 0) + 1;
  A.mode = S.driveMode || '4H'; A.low = A.mode === '4L'; A.lockF = !!S.lockF; A.lockR = !!S.lockR; A.lockC = S.lockC !== false; A.manual = false;   /* drives your truck exactly as you've set it up */
  const R = RALLY.race; if (!R || R.st === 'count' || A.done) { A.throttle = 0; A.brake = 1; A.hand = 1; A.steerIn = 0; if (!R || R.st === 'count') A.launched = false; return; } A.hand = 0;
  if (!A.launched) { A.launched = true; const k = .3 + .65 * clamp(aiSkillRaw() / 10, 0, 1) + (Math.random() - .5) * .3; A.launchT = 1.6; A.launchK = 1 + .9 * clamp(k, 0, 1); }   /* it drops the clutch too */
  if (A.tick % 3) return; const dt3 = dt * 3; A.time += dt3;
  const x = B.x[0], z = B.x[2], [i, dist] = rallyNearest(x, z, A.idx, 12); let ds = P[i].s - P[A.idx].s; if (ds < -RALLY.L / 2) ds += RALLY.L; if (ds > RALLY.L / 2) ds -= RALLY.L;
  A.prog += ds * d; A.idx = i;
  if (A.prog >= A.lap * RALLY.L) { const lt = R.clock - (A.lapStart || 0); A.lapStart = R.clock; const bk = 'aiBest_' + RALLY.course.id + '_' + d, b = store.get(bk, 0); if (!b || lt < b) store.set(bk, lt); A.bestLap = Math.min(A.bestLap || 1e9, lt);
    aiLearnSave(); if (A.lap >= R.laps) { A.done = true; A.finish = R.clock; return; } A.lap++; }
  /* trouble: rolled, lost, or stuck */
  const v = V.dot(B.v, B.dirW([1, 0, 0])); A.flipT = B.dirW([0, 1, 0])[1] < .35 ? A.flipT + dt3 : 0; A.stuckT = Math.abs(v) < 1 ? A.stuckT + dt3 : 0;
  /* going nowhere: crawling, high-centred, pushing a wall, wheels spinning on a ramp. Under 4 m of progress in 6 s and it is put back on the road */
  A.pcT = (A.pcT || 0) + dt3; if (A.pcP === undefined) A.pcP = A.prog; if (A.prog - A.pcP > 4) { A.pcT = 0; A.pcP = A.prog; }
  A.warn = A.launched && (A.pcT > 4 || A.stuckT > 2 || A.flipT > .5);
  if (A.flipT > 1.5 || A.stuckT > 4 || dist > RALLY.hw + 22 || (A.pcT > 6 && A.launched)) { A.warn = false; A.pcT = 0; A.pcP = undefined; if (S.aiLearn !== false && A.flipT > 1.5) { A.learnCool = 0; aiLearnHit(A, A.idx, .08); } aiReset(A); return; }
  /* follow the plan: its line and its speed */
  const f = clamp(aiSkillRaw() / 10, 0, 1), plan = aiPlan(f), at = k => (i + d * k + M * 8) % M; let vt = plan.v[at(2)];
  if (S.aiLearn !== false) { const L = aiLearnArr(), lv = L[at(2)]; vt *= 1 + (lv - 1) * (lv > 1 ? .4 + .6 * f : 1); A.learnCool = (A.learnCool || 0) - dt3;
    const yr0 = V.dot(B.w, B.dirW([0, 1, 0])), side = V.dot(B.v, B.dirW([0, 0, 1])), up = B.dirW([0, 1, 0]);
    if (A.launched && v > 6) { if (dist > RALLY.hw + .5) aiLearnHit(A, i, .04); else if (up[1] < .6 || Math.abs(B.dirW([0, 0, 1])[1]) > .42) aiLearnHit(A, i, .05); else if (Math.abs(side) > Math.max(3, v * .35)) aiLearnHit(A, i, .025);
      else if (dist < RALLY.hw * .8 && Math.abs(side) < v * .15 && A.lastLi !== i) L[i] = Math.min(1.2, L[i] + .008); } A.lastLi = i; }
  /* careful (switch aiCareful): the plan's speeds are for a truck on the line and gripping. Well off the line, or sliding sideways, it eases off
     until it's back (further off = slower), instead of carrying a speed it can't hold into the next bend */
  if (S.aiCareful === true) { const offL = Math.hypot(plan.X[i] - x, plan.Z[i] - z), sideV = Math.abs(V.dot(B.v, B.dirW([0, 0, 1])));
    vt *= 1 - clamp((offL - 2) / 10, 0, .3); if (v > 8 && sideV > Math.max(2.5, v * .22)) vt = Math.min(vt, v - 2); }
  if (A.lift > 0) { A.lift -= dt3; vt *= .85; } else if (Math.random() < (1 - f) * .0025) A.lift = .5 + Math.random();   /* a moment's hesitation, more often the less skilled it is */
  let la = clamp(v * C.look, C.lookMin, C.lookMax); { let km = 0; for (let k = 1; k * 2 < la; k++) km = Math.max(km, Math.abs(P[at(k)].k)); la = Math.max(C.lookMin, Math.min(la, .8 / Math.max(km, 1e-4))); }   /* look less far round a tight one */
  const qi = at(Math.round(la / 2)); let off = 0;
  /* off the grid: each truck holds the lane it started in and merges onto the racing line over the first 120 m (switch aiStartLane).
     Without this, a truck on the far side of the grid from the line slammed to full lock at walking pace and arced across in front of the others */
  if (S.aiStartLane === true) { if (A.lane0 === undefined) { A.lane0 = (x - plan.X[i]) * P[i].n[0] + (z - plan.Z[i]) * P[i].n[1]; A.prog0 = A.prog; } off += A.lane0 * clamp(1 - (A.prog - A.prog0) / 120, 0, 1); }
  for (const o of [TRUCK, ...AIS]) { if (o === A || !o.body) continue; const ox = o.body.x[0] - x, oz = o.body.x[2] - z, f0 = B.dirW([1, 0, 0]), ah = ox * f0[0] + oz * f0[2], lat = -ox * f0[2] + oz * f0[0]; if (ah > 0 && ah < 14 && Math.abs(lat) < 2.6) off += (lat > 0 ? -2.2 : 2.2) * d; }   /* keep off other trucks' tails */
  /* steering: hold the line. Aim along the line just ahead (its direction and how much it's turning), and steer back towards it
     in proportion to how far off it the truck is: knocked off it, it heads straight back and picks it up again */
  const fw = B.dirW([1, 0, 0]), rt = B.dirW([0, 0, 1]), j1 = at(Math.max(1, Math.round(la / 4))), j2 = (j1 + d + M) % M;
  let lx = plan.X[j2] - plan.X[j1], lz = plan.Z[j2] - plan.Z[j1]; const ll = Math.hypot(lx, lz) || 1; lx /= ll; lz /= ll;
  const psi = Math.atan2(fw[0] * lz - fw[2] * lx, fw[0] * lx + fw[2] * lz);                                            // which way the line is heading, against our nose
  const ex = plan.X[i] + P[i].n[0] * off - x, ez = plan.Z[i] + P[i].n[1] * off - z, ecr = ex * rt[0] + ez * rt[2];        // how far the line is to our right
  const ja = (i - 2 * d + M * 8) % M, jb = (i + 2 * d + M * 8) % M, ax = plan.X[i] - plan.X[ja], az = plan.Z[i] - plan.Z[ja], bx = plan.X[jb] - plan.X[i], bz = plan.Z[jb] - plan.Z[i];
  const kl = (ax * bz - az * bx) / Math.max(1e-6, Math.hypot(ax, az) * Math.hypot(bx, bz)) / 4;                          // the line's own turn (+ = right)
  const ang = psi, kap = kl, lock = .62 * sv('steerLock') / (1 + Math.max(0, Math.abs(v) - 4) * .04 * sv('steerSpeedSens'));
  const xt = Math.atan(2.2 * ecr / (Math.abs(v) + 3)), delta = Math.atan(C.wheelbase * kl) + psi + (S.aiStartLane === true && (Math.abs(v) < 8 || A.prog - (A.prog0 ?? A.prog) < 120) ? clamp(xt, -.3, .3) : xt);   /* off the line and at walking pace the pull back to the line is capped (about 17 degrees): a few metres off used to ask for full lock. At racing speed it's as before */
  A.wob += dt3 * (1.3 + Math.random()); const noise = (1 - f) * .1 * Math.sin(A.wob * 2.1);
  const yr = V.dot(B.w, B.dirW([0, 1, 0])), want = -kl * v;   /* catch a slide: steer against yaw that's faster than the line needs */
  A.steerIn = clamp(delta / lock + noise + clamp((yr - want) * (.05 + .12 * f), -.4, .4), -1, 1);
  /* don't tip it over: if it's leaning hard, ease the wheel and the gas (a good driver feels this) */
  const roll = B.dirW([0, 0, 1])[1]; A.roll = roll; if (Math.abs(roll) > .3) { A.steerIn *= .55; A.rollT = .4; }
  if (A.rollT > 0) { A.rollT -= dt3; vt = Math.min(vt, v - 1); }
  /* a flick of the handbrake to swing it into the tight ones */
  { let kt = 0; for (let k = 2; k < 9; k++) kt = Math.max(kt, Math.abs(P[at(k)].k)); A.hand = f > .5 && kt > 1 / 25 && v > 9 && v < 22 && Math.abs(ang) > .15 ? .7 : 0; }
  /* the pedals, the way a racer drives: sit on the gas everywhere (90% through the bends, flat out on the straights and in the air),
     and only get on the brakes when the plan says the next bend needs it */
  const air = !A.wheels.some(w => w.contact), straight = Math.abs(P[at(3)].k) < 1 / 300 && Math.abs(P[at(10)].k) < 1 / 300;
  if (v > vt + 1.5 && !air) { A.throttle = 0; A.brake = clamp((v - vt) / 2, .3, 1); }
  else { A.brake = 0; A.throttle = air || straight || v < vt - 2 ? 1 : .9; }
  /* only a really big wheelspin (not a tyre that's just landed) makes it ease off a little */
  if (!air && A.throttle > 0) { const ld = A.wheels.reduce((t, w) => t + (w.load || 0), 0) / 4, on = A.wheels.filter(w => w.contact && (w.load || 0) > ld * .6).map(w => w.slip || 0).sort((a, b) => a - b); const sl = on.length ? on[on.length >> 1] : 0; A.slipNow = sl; if (sl > 7) A.throttle *= .75; }
  /* stuck (under the bridge, against a wall): kick it into reverse and back out, wheel the other way, before giving up and being put back */
  A.reverse = A.pcT > 2.5 && A.pcT < 4.8; if (A.reverse) { A.throttle = .85; A.brake = 0; A.hand = 0; A.steerIn = -A.steerIn; } }

/* drawing: the same truck, each painted its own colour */
function aiLivery(A) { if (A.liv === undefined) { const mine = LIVERIES.findIndex(l => l.name === S.lkLivery), order = LIVERIES.map((l, i) => i).filter(i => LIVERIES[i].sponsor !== 'RADU' && i !== mine);
    A.liv = order[A.n % order.length]; const L = LIVERIES[A.liv], lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, c1 = LK_COLS[L.paint], c2 = LK_COLS[L.paint2], c = lum(c1) >= lum(c2) || lum(c1) > 110 ? c1 : c2; A.col = c.map(v => Math.min(1.25, Math.max(.35, v / 255 / .8))); A.lk = lkCfgLivery(A.liv); } return A.lk; }
function aiDraw(gl, U, draw) { if (!MESH.truck || !AIS.length) return; const ws = sv('wheelSize'), wwid = sv('wheelWidth');
  const cf = V.norm(V.sub(CAM.at, CAM.pos));
  for (const A of AIS) { const B = A.body, toB = V.sub(B.x, CAM.pos), dist = V.len(toB); if (V.dot(toB, cf) < -6) continue;   /* behind the camera: not drawn */
    const far = typeof RACE !== 'undefined' && MESH.truck.far && camSeenDist(dist) > RACE.truckFar;   /* a long way off: the lighter far model, no stickers */
    const lag = PHYS.aiLag || 0, ex = [B.v[0] * lag, B.v[1] * lag, B.v[2] * lag];   /* on lighter physics an AI truck is drawn where it has got to since its last step, so it moves smoothly */
    const mp = V.add(V.sub(B.x, Q.rot(B.q, B.com)), ex), M = M4.trs(mp, B.q), LK = aiLivery(A); if (U.uSeeThrough) gl.uniform1f(U.uSeeThrough, (typeof EJ !== 'undefined' && EJ.cut && AIS[EJ.cut.k - 1] === A && typeof drvOn === 'function' && drvOn() || typeof recapFaceK === 'function' && typeof drvOn === 'function' && drvOn() && recapFaceK() === AIS.indexOf(A) + 1) ? 1 : 0);   /* reaction shot: clear glass, no shimmering dot pattern */
    gl.uniform1f(U.uFade, typeof EJ !== 'undefined' && EJ.cut && AIS[EJ.cut.k - 1] === A ? 0 : Math.max(ejCutBlock(B), typeof tfFade === 'function' ? Math.max(tfFade(B, A.tfOut), A.warn && Math.floor(RTIME * 7) % 2 ? .6 : 0) : B.ghostT > 0 ? .5 : 0));   /* stuck: it blinks for a couple of seconds before it is put back */   /* the reaction-shot truck is always solid */ if (U.uLamp) gl.uniform1f(U.uLamp, aiLightsOn() ? 1 : 2);
    const NT = typeof RACE !== 'undefined' && RACE.newTruck; if (NT) rtPaint(gl, U, LK, false, AIS.indexOf(A)); else lkPaint(gl, U, LK); gl.uniform1f(U.uCabSlot,A.cabSlot??-1); draw(far ? MESH.truck.far.body : MESH.truck.body, U, M); gl.uniform1f(U.uCabSlot,-1); if (MESH.decals && !far && !NT) draw(MESH.decals, U, M); lkPaintOff(gl, U); if (!NT) lkDrawKit(gl, U, draw, LK, M, false);
    if (!far) drawRunningGear(A,mp,U,draw);
    gl.uniform1f(U.uIsWheel, 1); for (const w of A.wheels) { if (!w.hub) continue; const q = Q.mul(Q.mul(B.q, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang)); draw(lkWheel(LK, w.side), U, M4.trs(V.add(w.hub, ex), q, [ws, ws, ws * wwid * (w.side > 0 ? 1 : -1)])); }
    gl.uniform1f(U.uIsWheel, 0); gl.uniform1f(U.uFade, 0); if (U.uSeeThrough) gl.uniform1f(U.uSeeThrough, 0); if (U.uLamp) gl.uniform1f(U.uLamp, 0); } }
function aiShadow(draw) { if (!MESH.truck) return; for (const A of AIS) { const B = A.body, lag = PHYS.aiLag || 0, ex = [B.v[0] * lag, B.v[1] * lag, B.v[2] * lag]; draw(MESH.truck.body, M4.trs(V.add(V.sub(B.x, Q.rot(B.q, B.com)), ex), B.q)); if (typeof RACE !== 'undefined') for (const w of A.wheels) if (w.hub) draw(MESH.truck.wheel, M4.trs(V.add(w.hub, ex), B.q)); } }

/* --- what the AI is doing, next to what you're doing: revs, gear, speed, gas, brake, handbrake and the steering stick (bottom left) --- */
function aiTelemetry() { let cv = document.getElementById('aitele'); const on = S.aiTele;
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'aitele'; cv.width = 230; cv.height = 96; cv.style.cssText = 'position:fixed;left:10px;bottom:46px;width:345px;height:144px;image-rendering:pixelated;pointer-events:none;z-index:6;display:none'; document.body.append(cv); }
  cv.style.display = on ? 'block' : 'none'; if (!on) return;
  if (!AIS.length) { const g0 = cv.getContext('2d'); g0.fillStyle = 'rgba(8,10,10,.82)'; g0.fillRect(0, 0, 230, 96); g0.fillStyle = '#d8d2c0'; g0.font = '8px monospace'; g0.fillText('AI data: start a race with AI trucks', 8, 44); return; }
  /* the AI to watch: the nearest one ahead of you, or the leader */
  const me = TRUCK.body.x, f = TRUCK.body.dirW([1, 0, 0]); let A = null, bd = 1e9; for (const a of AIS) { const dx = a.body.x[0] - me[0], dz = a.body.x[2] - me[2], d = Math.hypot(dx, dz), ah = dx * f[0] + dz * f[2]; const sc = ah > 0 ? d : d + 500; if (sc < bd) { bd = sc; A = a; } }
  const g = cv.getContext('2d'); g.fillStyle = 'rgba(8,10,10,.82)'; g.fillRect(0, 0, 230, 96); g.font = '8px monospace'; g.textBaseline = 'top';
  const row = (x, who, T, col) => { g.fillStyle = col; g.fillText(who, x, 3); const mph = Math.abs(T.speed) * 2.237;
    g.fillStyle = '#d8d2c0'; g.fillText(`${Math.round(T.rpm)} rpm  G${T.reverse ? 'R' : T.gear}`, x, 14); g.fillText(`${mph.toFixed(0)} mph  ${T.mode}`, x, 24);
    const bar = (y, lbl, v, c, max = 1) => { g.fillStyle = '#d8d2c0'; g.fillText(lbl, x, y); g.fillStyle = '#2a2c2c'; g.fillRect(x + 22, y + 1, 76, 6); g.fillStyle = c; g.fillRect(x + 22, y + 1, Math.round(76 * clamp(v / max, 0, 1)), 6); };
    bar(36, 'REV', T.rpm, T.rpm > 5000 ? '#ec4030' : '#f0a040', 7000); bar(46, 'GAS', T.throttle, '#5ee05a'); bar(56, 'BRK', T.brake, '#ec4030'); bar(66, 'HBK', T.hand, '#f2d23c');
    /* the stick: a dot that moves with the steering */
    g.strokeStyle = '#777'; g.strokeRect(x + 22, 78, 76, 12); g.fillStyle = col; const sx = x + 60 + clamp(T.steerIn ?? T.steer / .62, -1, 1) * 36; g.fillRect(Math.round(sx) - 2, 80, 5, 8); g.fillStyle = '#555'; g.fillRect(x + 60, 78, 1, 12); g.fillStyle = '#d8d2c0'; g.fillText('STR', x, 80); };
  row(4, 'YOU', TRUCK, '#ffe24a'); row(118, A.name.toUpperCase(), A, `rgb(${A.col.map(v => Math.round(Math.min(1, v * .8) * 255)).join(',')})`); }

/* --- your line for the AI: drive the course (slowly is fine) and it records where you are across the road, not your speed.
   Wherever you've drawn, the AI's racing line follows yours; the rest stays its own. Saved per course and direction. --- */
const AILINE = { rec: false, idx: undefined, mesh: null, dirty: true, t: 0 };
const aiLineKey = () => 'aiLine_' + RALLY.course.id + '_' + rallyDir();
function aiLineGet() { return store.get(aiLineKey(), null); }
function aiLineToggle() { if (AILINE.rec) { AILINE.rec = false; say('AI line saved. The AI follows it from the next race.', 2.5); paceDirtyAI(); AILINE.dirty = true; return; }
  if (!RALLY.path || rallyDist(TRUCK.body.x[0], TRUCK.body.x[2]) > RALLY.hw + 10) { say('Drive onto a rally course first.', 2); return; }
  rallyNearStart(); for (const C of COURSES) if (C.path && rallyDistC(C, TRUCK.body.x[0], TRUCK.body.x[2]) < RALLY.hw + 10 && C !== RALLY.course) { setS('rallyCourse', C.name); rallyUse(C); }
  AILINE.rec = true; AILINE.idx = undefined; setS('aiLineShow', true); say('Drawing the AI line: drive where you want it to go (speed doesn\'t matter). Press the button again to stop.', 4); }
function aiLineClear() { store.set(aiLineKey(), null); paceDirtyAI(); AILINE.dirty = true; say('Your drawn line for this course is cleared.', 2); }
function paceDirtyAI() { for (const C of COURSES) C.aiPlan = null; }
function aiLineTick(dt) { if (!AILINE.rec || !RALLY.path) return; const P = RALLY.path, M = P.length, B = TRUCK.body, [i, d] = rallyNearest(B.x[0], B.x[2], AILINE.idx, AILINE.idx === undefined ? 0 : 12); if (d > RALLY.hw + 8) return;
  const lat = clamp((B.x[0] - P[i].x) * P[i].n[0] + (B.x[2] - P[i].z) * P[i].n[1], -(RALLY.hw - .6), RALLY.hw - .6), L = aiLineGet() || new Array(M).fill(null);
  if (AILINE.idx !== undefined && L[AILINE.idx] !== null) { let a = AILINE.idx, steps = ((i - a) % M + M) % M; if (steps > M / 2) steps -= M; const n = Math.abs(steps), sg = Math.sign(steps); if (n > 1 && n < 30) for (let k = 1; k < n; k++) L[(a + sg * k + M) % M] = +(L[a] + (lat - L[a]) * k / n).toFixed(2); }
  L[i] = +lat.toFixed(2); AILINE.idx = i; store.set(aiLineKey(), L); AILINE.t += dt; if (AILINE.t > .5) { AILINE.t = 0; AILINE.dirty = true; } }
/* the line painted on the road: your drawn bits in cyan, the AI's own in white */
function aiLineMesh() { if (!RALLY.path) return null; const P = RALLY.path, M = P.length, f = clamp(aiSkillRaw() / 10, 0, 1), plan = aiPlan(f), L = aiLineGet(), b = MB();
  for (let i = 0; i < M; i += 1) { const j = (i + 1) % M, mine = L && L[i] !== null && L[i] !== undefined, col = mine ? [80, 230, 240] : [235, 235, 225];
    const p = [plan.X[i], 0, plan.Z[i]], q = [plan.X[j], 0, plan.Z[j]], n = P[i].n, w = .12; p[1] = groundH(p[0], p[2], P[i].y + 1) + .06; q[1] = groundH(q[0], q[2], P[j].y + 1) + .06;
    const a = mbVert(b, [p[0] + n[0] * w, p[1], p[2] + n[1] * w], col, 38), c = mbVert(b, [p[0] - n[0] * w, p[1], p[2] - n[1] * w], col, 38), e = mbVert(b, [q[0] - n[0] * w, q[1], q[2] - n[1] * w], col, 38), g = mbVert(b, [q[0] + n[0] * w, q[1], q[2] + n[1] * w], col, 38);
    b.i.push(a, c, e, a, e, g, a, e, c, a, g, e); }
  return mbFinish(b); }
function aiLineDraw(draw, U) { if (!S.aiLineShow && !AILINE.rec) return; if (AILINE.dirty || AILINE.course !== RALLY.course || AILINE.dir !== rallyDir()) { if (AILINE.rec) paceDirtyAI(); AILINE.mesh = aiLineMesh(); AILINE.dirty = false; AILINE.course = RALLY.course; AILINE.dir = rallyDir(); }
  if (AILINE.mesh) draw(AILINE.mesh, U, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }

/* the other racers' headlights: like yours, always on, or always off */
function aiLightsOn() { const m = S.aiLights || 'Same as yours'; return m === 'On' ? true : m === 'Off' ? false : lightsOn(); }
