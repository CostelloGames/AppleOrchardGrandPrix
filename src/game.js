/* ===== the game: setup, input, jobs, camera, particles, drawing ===== */
let RTIME = 0, SELECTED = null, MESH = {}, CAM = { pos: [0, 5, 0], at: [0, 0, 0], yaw: 0, pitch: .25, dist: 9, oyaw: 0, opitch: 0, idle: 0 }, TIME = 0, FLASH = 0, NEXT_FLASH = 8, PAUSE = false;
const JOB = { cur: null, done: 0, list: [] }, GAUGE = { sp: 0, rp: 0 };
const KEYS = new Set(); let PADPREV = {};
function boot() {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const cv = document.getElementById('cv'); R.init(cv);
  buildAtlas(); buildGround(); placeTrees(); indexTrees();
  MESH.ground = buildGroundMesh(); MESH.grass = buildGrass(); MESH.trees = buildTrees(); MESH.places = buildPlaces(); MESH.lot = buildLotMesh(); MESH.strips = buildAirstrips(); MESH.hill = buildHillMesh(); MESH.rally = rallyMesh(); MESH.tailBadge = buildTailgateBadge(); MESH.clutter = buildClutter(); MESH.cab = buildCabMeshes(); MESH.fences = buildFences(); MESH.gate = buildGateMesh(); ZOMB.meshes = buildZombieMeshes(); MESH.person = buildPersonMeshes(); addPeople(); MESH.cargo = buildCargoMeshes(); for (const k in CARGO_TYPES) if (!MESH.cargo[k]) MESH.cargo[k] = MESH.cargo[CARGO_TYPES[k].art];
  return loadTruckMeshes().then(t => { MESH.truck = t;
    const P = PLACES[0]; makeTruck(P.at[0] + 6, P.at[1] + 2, -.4); makeTrailer(P.at[0] - 8, P.at[1] + 6, -.4); MESH.trailer = buildTrailerMesh(TRAILER.cfg); initPlane(); initHoe(); setupHaul();
    { const f = TRUCK.body.dirW([1, 0, 0]); CAM.yaw = Math.atan2(-f[0], -f[2]); }
    buildHud(); buildPanel(); buildHelp(); buildTelemetry(); connectShared(); newJob(true); hookInput(); UI.onChange.push(onSetting);
    requestAnimationFrame(frame); }); }
/* settings that need something rebuilt */
let REBUILD_T = 0, REBUILD = new Set();
function onSetting(k) { if (k.startsWith('lk') && typeof lkChanged === 'function') lkChanged(k); if (k === 'rallyCourse' && typeof rallyPick === 'function' && !RALLY.race && RALLY.course) { rallyPick(); paceDirty(); } if (k === 'timeOfDay' || k === '*') CLOCK.t = +(S.timeOfDay ?? CLOCK.t); if (k === '*' || ['mass', 'comX', 'comY', 'comZ', 'lift', 'wheelSize', 'rideHeight', 'stakeSides'].includes(k)) applyTruckShape();
  if (k === '*' || k.startsWith('t')) { if (k === '*' || TRAILER_KEYS.includes(k)) { REBUILD.add('trailer'); REBUILD_T = .25; } }
  if (['lift', 'wheelSize', 'rideHeight'].includes(k)) { REBUILD.add('trailer'); REBUILD_T = .25; }
  if (k === 'bumpiness' || k === 'mudAmount') { REBUILD.add('ground'); REBUILD_T = .6; }
  if (k === 'lockF' || k === 'lockR' || k === 'driveMode' || k === '*') syncDrive(); }
function syncDrive() { TRUCK.mode = S.driveMode; TRUCK.low = S.driveMode === '4L'; TRUCK.lockF = !!S.lockF; TRUCK.lockR = !!S.lockR; TRUCK.lockC = S.lockC !== false; TRUCK.manual = !S.autoGear; }
function doRebuilds() {
  if (REBUILD.has('trailer') && TRAILER.body) { const c = trailerCfg(); TRAILER.cfg = c; trailerShape(); MESH.trailer = buildTrailerMesh(c); }
  if (REBUILD.has('ground')) { const bump = sv('bumpiness'), mudA = sv('mudAmount'); ROUGH_K = bump; MUD_K = mudA; buildGround(); MESH.ground = buildGroundMesh(); MESH.grass = buildGrass(); MESH.lot = buildLotMesh(); MESH.strips = buildAirstrips(); MESH.hill = buildHillMesh(); MESH.rally = rallyMesh(); MESH.clutter = buildClutter(); TRACKS.seg.length = 0; TRACKS.head = 0; TRACKS.dirty = true; for (const T of TREES) T.y = groundH(T.x, T.z); for (const p of PEOPLE) { p.y = groundH(p.x, p.z); if (p.home) p.home = p.home; } }
  REBUILD.clear(); }

/* ---------- jobs ---------- */
const JOB_KINDS = [['crate', 6], ['bin', 2], ['box', 8], ['sack', 6], ['barrel', 3], ['stove', 1], ['fridge', 1], ['hay', 6], ['tools', 3], ['jugs', 6]];
function newJob(first) { const R3 = Math.random; let from, to;
  if (first) { from = PLACES.find(p => p.id === 'pack'); to = PLACES.find(p => p.id === 'press'); }
  else { do { from = PLACES[Math.floor(R3() * PLACES.length)]; to = PLACES[Math.floor(R3() * PLACES.length)]; } while (from === to); }
  const [type, n0] = first ? ['crate', 6] : JOB_KINDS[Math.floor(R3() * JOB_KINDS.length)], n = Math.max(1, n0 + (first ? 0 : Math.floor(R3() * 3) - 1));
  const job = { id: Date.now(), from: from.id, to: to.id, type, n, loaded: false, boxes: [] }; JOB.cur = job;
  /* the load waits near the person at the pickup, stacked on the ground */
  const T = CARGO_TYPES[type], cols = Math.ceil(Math.sqrt(n));
  for (let k = 0; k < n; k++) { const x = from.at[0] - 4 + (k % cols) * (T.size[0] + .25), z = from.at[1] + 3 + Math.floor(k / cols) * (T.size[2] + .25);
    const c = makeCargo(type, [x, groundH(x, z) + T.size[1] / 2 + .02, z], 0, { job: job.id }); job.boxes.push(c); }
  say(`<b>${from.name}</b> has ${n} × ${T.name.toLowerCase()} for <b>${to.name}</b>.<br>Drive there and press <b>${keyName('load')}</b> to load.`, 5); }
const keyName = id => (BIND.keys[id] || ['?'])[0].replace(/^Key|^Digit/, '');
const near = (pl, r) => { const t = TRUCK.body.x; return Math.hypot(t[0] - pl.at[0], t[2] - pl.at[1]) < r; };
function loadOrUnload() { if (!RALLY.race && rallyNearStart()) { startRallyRace(); return; } if (nearPlane()) { enterPlane(); return; } if (nearHoe()) { enterHoe(); return; } if (boardOrDrop()) return; const job = JOB.cur; if (!job || !(near(PLACES.find(p => p.id === job.from), 22) || near(PLACES.find(p => p.id === job.to), 22))) { if (haulPress()) return; if (!job) { dropRiders(); return; } } const from = PLACES.find(p => p.id === job.from), to = PLACES.find(p => p.id === job.to);
  if (!near(from, 22) && !near(to, 22) && dropRiders()) return;
  if (near(to, 22)) { /* deliver what has arrived */
    let ok = 0, dmg = 0, broken = 0; const here = job.boxes.filter(c => CARGO.includes(c) && Math.hypot(c.body.x[0] - to.at[0], c.body.x[2] - to.at[1]) < 26);
    if (!here.length) { say('None of the load is here.'); return; }
    for (const c of here) { if (c.damage >= 100) broken++; else { ok++; if (c.damage > 25) dmg++; } CARGO.splice(CARGO.indexOf(c), 1); if (SELECTED === c) openBox(null); }
    const missing = job.n - here.length; JOB.done++;
    say(`Delivered to <b>${to.name}</b>: ${ok} of ${job.n} in one piece${dmg ? `, ${dmg} knocked about` : ''}${broken ? `, ${broken} broken` : ''}${missing ? `, ${missing} left behind` : ''}.`, 5);
    for (const c of job.boxes) if (CARGO.includes(c)) c.job = null;
    setTimeout(() => newJob(false), 2500); JOB.cur = null; return; }
  /* load: job boxes near the truck (at the pickup, or fallen off) go into the bed, then the trailer */
  const tp = TRUCK.body.x, todo = job.boxes.filter(c => CARGO.includes(c) && c.state === 'ground' && (Math.hypot(c.body.x[0] - tp[0], c.body.x[2] - tp[2]) < 14 || (near(from, 22) && Math.hypot(c.body.x[0] - from.at[0], c.body.x[2] - from.at[1]) < 20)));
  if (!todo.length) { say(near(from, 22) ? 'All loaded. Head for <b>' + to.name + '</b>.' : 'Nothing to load here. Pick up from <b>' + from.name + '</b>.'); return; }
  let n = 0; for (const c of todo) if (placeInVehicle(c)) n++;
  job.loaded = job.boxes.every(c => !CARGO.includes(c) || c.state !== 'ground');
  say(n ? `Loaded ${n}. ${job.loaded ? 'Take it to <b>' + to.name + '</b>.' : 'No more room.'}` : 'No room in the bed' + (TRAILER.hitched ? ' or the trailer.' : '. Hitch the trailer?'));
}
/* find a spot in the bed (or trailer) above whatever is already there */
function placeInVehicle(c, where) { const tryIn = (veh) => { const B = veh === 'bed' ? TRUCK.body : TRAILER.body; if (!B) return false;
    const fl = veh === 'bed' ? { x0: -2.5, x1: -.3, z: .82, y: .8 } : { x0: -TRAILER.cfg.len / 2 + .1, x1: TRAILER.cfg.len / 2 - .1, z: TRAILER.cfg.wid / 2 - .1, y: TRAILER.cfg.deckY };
    const off = veh === 'bed' ? B.com : [0, TRAILER.cfg.deckY, 0];
    const sx = c.size[0], sz = c.size[2]; if (sz > fl.z * 2 + .3 || sx > fl.x1 - fl.x0 + .3) return false;
    const others = CARGO.filter(o => o !== c && o.state !== 'ground').map(o => ({ l: V.add(B.toL(o.body.x), off), h: o.size.map(v => v / 2 + .02) }));
    let best = null;
    for (let x = fl.x1 - sx / 2; x >= fl.x0 + sx / 2 - 1e-3; x -= Math.max(.2, sx / 2)) for (let z = -fl.z + sz / 2; z <= fl.z - sz / 2 + 1e-3; z += Math.max(.2, sz / 2)) {
      let top = fl.y; for (const o of others) if (Math.abs(o.l[0] - x) < o.h[0] + sx / 2 && Math.abs(o.l[2] - z) < o.h[2] + sz / 2) top = Math.max(top, o.l[1] + o.h[1]);
      if (top + c.size[1] > fl.y + (veh === 'bed' ? 1.3 : 1.6)) continue; if (!best || top < best.top - .05) best = { x, z, top }; }
    if (!best) return false;
    c.body.q = B.q.slice(); c.body.x = B.toW(V.sub([best.x, best.top + c.size[1] / 2 + .03, best.z], off)); c.body.v = B.v.slice(); c.body.w = [0, 0, 0]; c.state = veh; return true; };
  if (where) return tryIn(where); return tryIn('bed') || (TRAILER.hitched && tryIn('trailer')); }
function spawnInto(where) { const t = S.spawnType || 'crate', T = CARGO_TYPES[t];
  if (where === 'ground') { const B = TRUCK.body, p = B.toW(V.sub([0, 0, 3.2], B.com)); makeCargo(t, [p[0], groundH(p[0], p[2]) + T.size[1] / 2 + .3, p[2]], 0); return; }
  const c = makeCargo(t, [0, -100, 0], 0); if (!placeInVehicle(c, where)) { CARGO.splice(CARGO.indexOf(c), 1); say('No room there.'); } }
function clearLoose() { for (let i = CARGO.length - 1; i >= 0; i--) if (!CARGO[i].job && CARGO[i].type !== 'rock' && !HAUL.items.some(it => it.c === CARGO[i])) { if (SELECTED === CARGO[i]) openBox(null); CARGO.splice(i, 1); } }
/* every box knows whether it rides in the bed, the trailer or lies on the ground */
function cargoStates() { for (const c of CARGO) { let st = 'ground';
  const lb = V.add(TRUCK.body.toL(c.body.x), TRUCK.body.com); if (lb[0] > -2.75 && lb[0] < -.1 && Math.abs(lb[2]) < 1.05 && lb[1] > .3 && lb[1] < 3) st = 'bed';
  if (TRAILER.body) { const lt = TRAILER.body.toL(c.body.x), cf = TRAILER.cfg; if (Math.abs(lt[0]) < cf.len / 2 + .1 && Math.abs(lt[2]) < cf.wid / 2 + .1 && lt[1] > -.2 && lt[1] < 3) st = 'trailer'; }
  c.state = st; } }
function toggleHitch(fromPanel) { if (!TRAILER.body) return; if (TRAILER.hitched) { TRAILER.hitched = false; trailerRampsSync(); say(TRAILER.cfg.ramp ? 'Unhitched. Ramps down.' : 'Unhitched.', 1.5); return; }
  const pa = TRUCK.body.toW(V.sub(TRUCK_HITCH(), TRUCK.body.com)), pb = TRAILER.body.toW(trailerHitchL()), d = V.len(V.sub(pa, pb));
  if (d < 2.2 && TRAILER.cfg.equip) { /* a heavy trailer: tip it about its rear axle so the tongue meets the ball, instead of lifting or dropping the whole thing */
    const B = TRAILER.body, c = TRAILER.cfg, piv = B.toW([Math.min(...c.axles), -c.deckY, 0]), arm = Math.hypot(pb[0] - piv[0], pb[2] - piv[2]), ang = Math.asin(clamp((pa[1] - pb[1]) / Math.max(arm, 1), -.5, .5)), R = Q.axis(B.dirW([0, 0, 1]), ang);
    B.q = Q.norm ? Q.norm(Q.mul(R, B.q)) : Q.mul(R, B.q); B.x = V.add(piv, Q.rot(R, V.sub(B.x, piv))); B.w = [0, 0, 0]; }
  if (d < 2.2) { const pb = TRAILER.body.toW(trailerHitchL()); /* pull the tongue onto the ball */ TRAILER.body.x = V.add(TRAILER.body.x, V.sub(pa, pb)); TRAILER.body.v = TRUCK.body.v.slice(); TRAILER.hitched = true; trailerRampsSync(); say(TRAILER.cfg.ramp ? 'Hitched. Ramps slid in under the deck.' : 'Hitched.', 1.5); }
  else say(`Back the truck up to the trailer's tongue (${d.toFixed(1)} m away).`, 2.5); }
function bringTrailer() { const B = TRUCK.body, back = B.dirW([-1, 0, 0]), yaw = Math.atan2(-B.dirW([1, 0, 0])[2], B.dirW([1, 0, 0])[0]), hp = B.toW(V.sub(TRUCK_HITCH(), B.com)), c = TRAILER.cfg;
  const ctr = V.add(hp, V.mul(back, c.len / 2 + c.tongue)); TRAILER.body.q = Q.axis([0, 1, 0], yaw); TRAILER.body.x = [ctr[0], groundH(ctr[0], ctr[2]) + c.deckY + .15, ctr[2]]; TRAILER.body.v = [0, 0, 0]; TRAILER.body.w = [0, 0, 0];
  TRAILER.body.x = V.add(TRAILER.body.x, V.sub(hp, TRAILER.body.toW(trailerHitchL())).map((v, i) => i === 1 ? 0 : v)); TRAILER.hitched = false; }
function resetTruck() { if (typeof rallyResetTruck === 'function' && rallyResetTruck()) return; const B = TRUCK.body, f = B.dirW([1, 0, 0]), yaw = Math.atan2(-f[2], f[0]); const mp = truckModelPos();
  const carried = CARGO.filter(c => c.state === 'bed').map(c => ({ c, l: B.toL(c.body.x), q: Q.mul(Q.inv(B.q), c.body.q) }));
  B.q = Q.axis([0, 1, 0], yaw); B.v = [0, 0, 0]; B.w = [0, 0, 0]; B.x = V.add([mp[0], groundH(mp[0], mp[2]) + .6, mp[2]], Q.rot(B.q, B.com)); for (const w of TRUCK.wheels) w.w = 0;
  for (const { c, l, q } of carried) { c.body.x = B.toW(l); c.body.q = Q.mul(B.q, q); c.body.v = [0, 0, 0]; c.body.w = [0, 0, 0]; } }
/* the test lanes */
let LAST_LANE = 0;
function placeTruck(x, z, yaw) { const B = TRUCK.body, oldQ = B.q.slice();
  const carried = CARGO.filter(c => c.state === 'bed' || (TRAILER.hitched && c.state === 'trailer')).map(c => ({ c, veh: c.state, l: (c.state === 'bed' ? B : TRAILER.body).toL(c.body.x), q: Q.mul(Q.inv((c.state === 'bed' ? B : TRAILER.body).q), c.body.q) }));
  B.q = Q.axis([0, 1, 0], yaw); B.v = [0, 0, 0]; B.w = [0, 0, 0]; B.x = V.add([x, groundH(x, z) + .25, z], Q.rot(B.q, B.com)); for (const w of TRUCK.wheels) { w.w = 0; w.mud = w.mud || 0; } TRUCK.reverse = false;
  if (TRAILER.hitched) bringTrailerHitched();
  for (const { c, veh, l, q } of carried) { const V2 = veh === 'bed' ? B : TRAILER.body; c.body.x = V2.toW(l); c.body.q = Q.mul(V2.q, q); c.body.v = [0, 0, 0]; c.body.w = [0, 0, 0]; } }
function startLane(i) { LAST_LANE = i; const L = LOT.lanes[i]; placeTruck(LOT.startX - 3.2, L.z, 0); CAM.oyaw = 0; CAM.opitch = 0; say(L.name + '<br><span style="opacity:.7">' + keyName('laneReset') + ' restarts the lane</span>', 2.5); }
function restartLane() { startLane(LAST_LANE); }
function teleport(name) { if (name === 'Rally course' || name === 'Ridge sprint' || name === 'Speedway') { setS('rallyCourse', name === 'Rally course' ? 'Figure eight' : name); rallyGoto(); setS('teleport', '—', true); return; } if (name === 'Dig site') { toDigSite(); setS('teleport', '—', true); return; } const AS = AIRSTRIPS.find(a => a.name === name); if (AS) { placeTruck(AS.a[0] + AS.dir[0] * 20 - AS.dir[1] * (AS.w / 2 + 8), AS.a[1] + AS.dir[1] * 20 + AS.dir[0] * (AS.w / 2 + 8), Math.atan2(-AS.dir[1], AS.dir[0])); setS('teleport', '—', true); return; } if (name === 'Test lot') { startLane(LAST_LANE); setS('teleport', '—', true); return; } const P = PLACES.find(p => p.name === name); if (!P) return; const B = TRUCK.body, mp = truckModelPos(), d = [P.at[0] + 6 - mp[0], 0, P.at[1] + 4 - mp[2]];
  for (const c of CARGO) if (c.state === 'bed' || (TRAILER.hitched && c.state === 'trailer')) c.body.x = V.add(c.body.x, d);
  B.x = V.add(B.x, d); if (TRAILER.hitched) TRAILER.body.x = V.add(TRAILER.body.x, d); resetTruck(); if (TRAILER.hitched) bringTrailerHitched(); setS('teleport', '—', true); }
function bringTrailerHitched() { bringTrailer(); TRAILER.hitched = true; }

/* ---------- input ---------- */
function hookInput() { const cv = document.getElementById('cv');
  addEventListener('keydown', e => { audioStart(); if (REMAP && REMAP.kind === 'key') { e.preventDefault(); const L = BIND.keys[REMAP.id] = e.code === 'Escape' ? [] : (BIND.keys[REMAP.id].includes(e.code) ? [e.code] : [...BIND.keys[REMAP.id], e.code]); store.set('orchardBind', BIND); REMAP.done(); REMAP = null; return; }
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') { if (e.code !== 'Tab') return; }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!KEYS.has(e.code)) press(actionsFor(e.code)); KEYS.add(e.code); });
  addEventListener('keyup', e => KEYS.delete(e.code)); addEventListener('blur', () => KEYS.clear());
  /* the mouse: drag to look around, click a box to open it */
  let drag = null; cv.addEventListener('pointerdown', e => { audioStart(); drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    CAM.oyaw -= dx * .006; CAM.opitch = clamp(CAM.opitch + dy * .004, -.6, 1.2); CAM.idle = 0; });
  cv.addEventListener('pointerup', e => { if (drag && drag.moved < 6 && !codriverClick(e.clientX, e.clientY)) pick(e.clientX, e.clientY); drag = null; });
  cv.addEventListener('wheel', e => { CAM.zoom = clamp((CAM.zoom || 1) * (e.deltaY > 0 ? 1.1 : .9), .3, 4); e.preventDefault(); }, { passive: false });
  document.getElementById('start').onclick = () => { audioStart(); document.getElementById('start').remove(); }; }
const actionsFor = code => ACTIONS.filter(a => (BIND.keys[a.id] || []).includes(code)).map(a => a.id);
/* the hitch key on the keyboard also gets you out of the backhoe or plane (on the pad that button is L1, which they use for other things) */
const hitchKeyDown = () => (BIND.keys.hitch || []).some(k => KEYS.has(k));
/* Circle: hop between the truck, the backhoe and the plane, wherever they are */
function switchVehicle() { const cur = DRIVE.plane ? 'plane' : DRIVE.hoe ? 'hoe' : 'truck', order = ['truck', 'hoe', 'plane'].filter(v => v === 'truck' || (v === 'hoe' ? HOE.body : PLANE.body));
  if (cur === 'plane' && (Math.abs(PLANE.speed) > 3 || PLANE.alt > 1.5)) { say('Land and stop the plane first.', 1.5); return; }
  const next = order[(order.indexOf(cur) + 1) % order.length]; if (next === cur) return;
  DRIVE.plane = false; DRIVE.hoe = false; if (HOE.in) for (const k in HOE.in.c) HOE.in.c[k] = 0; TRUCK.throttle = 0;
  if (next === 'hoe') enterHoe(true); else if (next === 'plane') enterPlane(true); else say('In the truck.', 1.5); }
function press(ids) { if (ids.includes('switchVeh')) { switchVehicle(); ids = ids.filter(i => i !== 'switchVeh'); } if (DRIVE.plane) ids = planePress(ids); if (DRIVE.hoe) ids = hoePress(ids); for (const id of ids) {
  if (id === 'mode') { const M = ['2WD', '4H', '4L', 'AWD'], n = M[(M.indexOf(S.driveMode) + 1) % 4]; setS('driveMode', n); say(n, 1); }
  if (id === 'lockF') { setS('lockF', !S.lockF); say('Front diff ' + (S.lockF ? 'locked' : 'open'), 1); } if (id === 'lockR') { setS('lockR', !S.lockR); say('Rear diff ' + (S.lockR ? 'locked' : 'open'), 1); }
  if (id === 'gearUp' && TRUCK.manual) TRUCK.gear = Math.min(5, TRUCK.gear + 1); if (id === 'gearDown' && TRUCK.manual) TRUCK.gear = Math.max(1, TRUCK.gear - 1);
  if (id === 'load') loadOrUnload(); if (id === 'hitch') toggleHitch(); if (id === 'lights') { if (S.autoLights) setS('autoLights', false); setS('lights', !lightsOn()); }
  if (id === 'camera') { const M = ['near', 'chase', 'far', 'high', 'low', 'cab'], n = M[(M.indexOf(S.camMode) + 1) % M.length]; setS('camMode', n); CAM.oyaw = 0; CAM.opitch = 0; say('Camera: ' + n, 1); }
  // Consume the press in readPad as usual so holding Down across menu exit
  // cannot open the map until the button is released and pressed again.
  if (id === 'map' && !MENU.open && !GM.show && !BT.on && !GAR.on && !RECAP.on &&
      !CC.on && !INTRO.on && !S.pause && !UI.dev?.offsetWidth) { const m = document.getElementById('map'); if (m.style.display === 'block') m.style.display = 'none'; else { drawMap(); m.style.display = 'block'; } }
  if (id === 'wipers') { const M = ['auto', 'on', 'off'], n = M[(M.indexOf(S.wiperMode || 'auto') + 1) % 3]; setS('wiperMode', n); say('Wipers: ' + n, 1); }
  if (id === 'park') { TRUCK.park = !TRUCK.park; if (TRUCK.park) TRUCK.reverse = false; say(TRUCK.park ? 'Park' : 'Drive', 1); }
  if (id === 'reset') resetTruck(); if (id === 'laneReset') restartLane(); if (id === 'telemetry') toggleTelemetry(); if (id === 'panel') UI.dev.style.display = UI.dev.style.display === 'none' ? '' : 'none'; if (id === 'pause') setS('pause', !S.pause); } }
function readPad() { const pads = navigator.getGameControllers ? navigator.getGameControllers() : (navigator.getGamepads ? navigator.getGamepads() : []); const P = [...pads].find(p => p);
  const val = {}; if (!P) return val; const now = {};
  const read = s => { if (s[0] === 'b') { const b = P.buttons[+s.slice(1)]; return b ? b.value : 0; } const ax = +s.slice(1, -1), sg = s.slice(-1) === '+' ? 1 : -1, v = (P.axes[ax] || 0) * sg; const dz = +(S.padDead ?? 12) / 100; return v > dz ? (v - dz) / (1 - dz) : 0; };   /* stick dead zone: Settings · Controls (raise it if a worn stick steers by itself) */
  if (REMAP && REMAP.kind === 'pad') { P.buttons.forEach((b, i) => { if (b.value > .5) { const s = 'b' + i; BIND.pad[REMAP.id] = BIND.pad[REMAP.id].includes(s) ? [s] : [...BIND.pad[REMAP.id], s]; store.set('orchardBind', BIND); REMAP.done(); REMAP = null; } });
    if (REMAP) P.axes.forEach((a, i) => { if (Math.abs(a) > .7) { const s = 'a' + i + (a > 0 ? '+' : '-'); BIND.pad[REMAP.id] = [s]; store.set('orchardBind', BIND); REMAP.done(); REMAP = null; } }); return val; }
  const fresh = []; for (const a of ACTIONS) { let v = 0; for (const s of BIND.pad[a.id] || []) v = Math.max(v, read(s)); val[a.id] = v; now[a.id] = v > .5; if (now[a.id] && !PADPREV[a.id] && !['throttle', 'brake', 'left', 'right', 'hand', 'camL', 'camR', 'camU', 'camD', 'lookBack'].includes(a.id)) fresh.push(a.id); } if (fresh.length) press(fresh);
  PADPREV = now; val.pad = true; return val; }
const KB = { thr: 0, brk: 0, st: 0, revT: 0 };
function controls(dt) { const pad = readPad(), k = id => (BIND.keys[id] || []).some(c => KEYS.has(c)) ? 1 : 0;
  /* keys ramp up, so a tap is a gentle touch */
  const ramp = 2.2 * sv('throttleRamp'); KB.thr = k('throttle') ? Math.min(1, KB.thr + ramp * dt * (.25 + KB.thr)) : Math.max(0, KB.thr - 6 * dt); KB.brk = k('brake') ? Math.min(1, KB.brk + ramp * 2 * dt) : 0;
  const st = k('right') - k('left'); KB.st = st;
  const thr = Math.min(Math.max(KB.thr, pad.throttle || 0), clamp((S.throttleLimit ?? 100) / 100, .1, 1)), lookBack = (pad.lookBack || 0) > .5 || k('lookBack'); CAM.lookBack = lookBack;
  const _u = 0, brk = Math.max(KB.brk, pad.brake || 0), steer = clamp(st + (pad.right || 0) - (pad.left || 0), -1, 1), hand = Math.max(k('hand'), pad.hand || 0);
  const T = TRUCK; syncDrive();
  /* brake held while stopped: reverse */
  if (!T.reverse) { if (brk > .2 && Math.abs(T.speed) < 1 && thr < .05) KB.revT += dt; else KB.revT = 0; if (KB.revT > .2) { T.reverse = true; KB.revT = 0; } }
  else if (thr > .1 && T.speed > -.6) { T.reverse = false; }
  if (T.park) { T.throttle = thr; T.brake = 0; if ((thr > .5 || brk > .5) && !KB.parkNag) { KB.parkNag = true; say('In park: press ' + keyName('park') + ' to drive.', 1.5); } if (thr < .1 && brk < .1) KB.parkNag = false; KB.revT = 0; }
  else if (T.reverse) { T.throttle = brk; T.brake = thr; } else { T.throttle = thr; T.brake = brk; }
  T.steerIn = steer; T.hand = hand;
  /* the right stick: orbit round the truck and raise or lower the camera */
  CAM.stick = [(pad.camR || 0) - (pad.camL || 0) + k('camR') - k('camL'), (pad.camD || 0) - (pad.camU || 0) + k('camD') - k('camU')]; planeControls(dt, pad); hoeControls(dt, pad, thr, brk, steer, hand); }
/* clicking a box */
function pick(cx, cy) { const rc = R.canvas.getBoundingClientRect(), nx = (cx - rc.left) / rc.width * 2 - 1, ny = 1 - (cy - rc.top) / rc.height * 2;
  const inv = M4.inv(CAM.vp), a = M4.xform(inv, [nx, ny, -1]), b = M4.xform(inv, [nx, ny, 1]), d = V.norm(V.sub(b, a));
  let best = null, bt = 1e9;
  for (const c of CARGO) { const B = c.body, o = Q.rot(Q.inv(B.q), V.sub(a, B.x)), dl = Q.rot(Q.inv(B.q), d), h = c.size.map(v => v / 2 + .05); let t0 = -1e9, t1 = 1e9, ok = true;
    for (let i = 0; i < 3; i++) { if (Math.abs(dl[i]) < 1e-8) { if (Math.abs(o[i]) > h[i]) ok = false; continue; } let u = (-h[i] - o[i]) / dl[i], v = (h[i] - o[i]) / dl[i]; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); }
    if (ok && t0 <= t1 && t1 > 0 && t0 < bt) { bt = t0; best = c; } }
  openBox(best); }

/* ---------- the camera ---------- */
/* per-frame steps around the camera, in a fixed order: FRAME_PRE run before it (last registered first), FRAME_POST after it (first registered first).
   Each is registered by name with frameStep, instead of every file wrapping updateCamera on top of the last one */
const FRAME_PRE = [], FRAME_POST = [];
function frameStep(when, name, fn) { const f = dt => { try { fn(dt); } catch (e) { console.warn(name, e); } }; f.stepName = name; if (when === 'pre') FRAME_PRE.unshift(f); else FRAME_POST.push(f); }
function frameCam(dt) { for (const f of FRAME_PRE) f(dt); updateCamera(dt); for (const f of FRAME_POST) f(dt); }
function updateCamera(dt) { const FC = camFocus(), B = FC.B, mp = FC.mp, f = FC.f, mode = S.camMode;
  const hy = Math.atan2(-f[0], -f[2]); let target = hy;
  if (FC.speed < -1) target = hy;   // keep looking forward when reversing
  const st = CAM.stick || [0, 0], ss = 2.6 * sv('stickSpeed');
  if (Math.abs(st[0]) > .02 || Math.abs(st[1]) > .02) { CAM.oyaw = Math.atan2(Math.sin(CAM.oyaw - st[0] * ss * dt), Math.cos(CAM.oyaw - st[0] * ss * dt)); CAM.opitch = clamp(CAM.opitch - st[1] * ss * .5 * dt, -.6, 1.3); CAM.idle = 0; }
  const back = S.camReturn ?? 3;
  /* the camera stays where you left it while you sit still; once you drive it swings back behind the truck */
  const driving = Math.abs(FC.speed) > 1.2 || FC.thr > .08;
  if (driving) CAM.idle += dt; if (back >= 0 && driving && CAM.idle > back && mode !== 'free') { CAM.oyaw *= Math.pow(.2, dt); /* the height you set stays put; only the angle swings back behind */ }
  const lag = .12 * sv('camLag'); let dy = target - CAM.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); CAM.yaw += dy * Math.min(1, dt / Math.max(.01, lag));
  const zoom = CAM.zoom || 1, fovs = sv('fov');
  let dist = 9 * sv('camDist') * zoom, hgt = 2.6 * sv('camHeight'), at = FC.at || V.add(mp, [0, 1.2, 0]);
  if (mode === 'low') { hgt = 1.0 * sv('camHeight'); dist *= .8; at = V.add(mp, [0, .9, 0]); }
  if (mode === 'high') { hgt = 9 * sv('camHeight'); dist *= 1.4; }
  if (mode === 'near') { hgt = 1.9 * sv('camHeight'); dist *= .68; }
  if (mode === 'far') { hgt = 4 * sv('camHeight'); dist *= 1.6; }
  if (FC.plane && mode !== 'cab') { dist *= FC.k; hgt *= 1.3; }
  if (FC.foot && mode !== 'cab') { dist *= .62; hgt *= .75; }
  if (FC.hoe && mode !== 'cab') { dist *= FC.dig ? .75 : 1.2; hgt = FC.dig ? hgt * .9 + 4.2 : hgt * 1.2 + .5; }
  /* onboard: a camera on the dash in the middle, looking back at the driver (and the passenger), moving with the truck */
  if (mode === 'onboard' && FC.B && !FC.hoe && !FC.foot && !FC.plane) { const Bo = FC.B, W = lp => Bo.toW(V.sub(lp, Bo.com)), up = Bo.dirW([0, 1, 0]), yaw = CAM.oyaw;
    const tgt = [-.15 + Math.cos(yaw) * 0, 1.66, -.12 - Math.sin(yaw) * .9]; CAM.pos = W([.6, 1.82, .1]); CAM.at = V.add(W(tgt), V.mul(up, -CAM.opitch * .8)); CAM.up = up; CAM.fov = 82 * fovs; return; }
  if (mode === 'cab') { let eye = FC.eye, fw = FC.hoe || FC.foot ? f : B.dirW([1, 0, 0]), up = FC.foot ? [0, 1, 0] : B.dirW([0, 1, 0]), sideA = FC.hoe || FC.foot ? FC.side : B.dirW([0, 0, 1]);
    /* on the motorcycle the helmet view leans with the bike (and rides with his head when he stands up) */
    if (TRUCK.bike && B === TRUCK.body && !FC.hoe && !FC.foot && !FC.plane && !(TRUCK.bikeCrash > 0)) { const lk = +(S.bikeCamLean ?? 1), qd = Q.mul(B.q, Q.axis([1, 0, 0], (TRUCK.bikeLean || 0) * lk)), mp2 = truckModelPos();
      const hl = V.add(Q.rot(Q.inv(B.q), V.sub(eye, mp2)), [.15 * (TRUCK.bikePush || 0), .38 * (TRUCK.bikePush || 0), 0]);   /* the same eye spot as before (your camera tuning kept), leaned, and up when he stands */ eye = V.add(mp2, Q.rot(qd, hl)); up = Q.rot(qd, [0, 1, 0]); sideA = Q.rot(qd, [0, 0, 1]); fw = Q.rot(qd, [1, 0, 0]); }
    const yaw = CAM.oyaw + (CAM.lookBack ? Math.PI : 0), look = V.add(V.mul(fw, Math.cos(yaw)), V.mul(sideA, -Math.sin(yaw)));
    CAM.pos = eye; CAM.at = V.add(V.add(eye, V.mul(look, 10)), V.mul(up, -CAM.opitch * 6 - (FC.pitch || 0) * 10 + Math.tan((+(S.camTiltDeg || 0)) * Math.PI / 180) * -10)); CAM.up = up; CAM.fov = 70 * fovs; return; }
  const yaw = (mode === 'free' ? 0 : CAM.yaw) + CAM.oyaw + (mode === 'free' ? CAM.freeYaw || 0 : 0) + (CAM.lookBack ? Math.PI : 0) + (+(S.camYawOff || 0)) * Math.PI / 180, pitch = Math.atan2(hgt, dist) + CAM.opitch;
  let pos = V.add(at, [Math.sin(yaw) * Math.cos(pitch) * Math.hypot(dist, hgt), Math.sin(pitch) * Math.hypot(dist, hgt), Math.cos(yaw) * Math.cos(pitch) * Math.hypot(dist, hgt)]);
  const gh = groundH(pos[0], pos[2]) + .35; if (pos[1] < gh) pos[1] = gh;
  /* framing: pan slides the whole shot sideways (him off centre), Dutch angle rolls it */
  const fwd = V.norm(V.sub(at, pos)), right = V.norm(V.cross(fwd, [0, 1, 0])), pan = +(S.camPan || 0), roll = (+(S.camDutch || 0)) * Math.PI / 180;
  if (pan) { pos = V.add(pos, V.mul(right, pan)); at = V.add(at, V.mul(right, pan)); const g2 = groundH(pos[0], pos[2]) + .35; if (pos[1] < g2) pos[1] = g2; }
  /* tilt: turn the camera to look up or down, in degrees, from where it stands */
  const tl = (+(S.camTiltDeg || 0)) * Math.PI / 180; if (tl) { const d = V.sub(at, pos), L = V.len(d), h = Math.hypot(d[0], d[2]) || 1e-6, a = Math.atan2(d[1], h) - tl;
    at = V.add(pos, [d[0] / h * Math.cos(a) * L, Math.sin(a) * L, d[2] / h * Math.cos(a) * L]); }
  CAM.pos = pos; CAM.at = at; CAM.up = roll ? V.add(V.mul([0, 1, 0], Math.cos(roll)), V.mul(right, Math.sin(roll))) : [0, 1, 0]; CAM.fov = 52 * fovs; }

/* ---------- particles: mud flung from the tyres, splashes ---------- */
const PART = { n: 0, max: 14000, p: new Float32Array(14000 * 3), v: new Float32Array(14000 * 3), life: new Float32Array(14000), col: new Uint8Array(14000 * 4), stuck: new Uint8Array(14000) };
function emit(p, v, col, life, float) { let i = PART.n < PART.max ? PART.n++ : Math.floor(Math.random() * PART.max); PART.p.set(p, i * 3); PART.v.set(v, i * 3); PART.life[i] = life; PART.col.set(col, i * 4); PART.stuck[i] = float ? 2 : 0; }
/* the truck gets wet in the rain; when the rain stops it keeps dripping a while, then dries */
function updateWet(dt) { const raining = WX.rain > .02, T = TRUCK;
  if (raining) T.wet = Math.min(1, (T.wet ?? 1) + dt * .3 * Math.min(1, WX.rain) + dt * .05);
  else T.wet = Math.max(0, (T.wet ?? 1) - dt / Math.max(.5, S.dripTime ?? 30));
  if (T.wet <= 0) return; const B = T.body;
  /* drops falling from the bumpers, the bed rails, the mirrors and the underside of the body */
  const rate = T.wet * (raining ? 25 : 14) * Math.min(1.5, sv('beads'));
  for (let k = 0; k < rate * dt + Math.random() - .5; k++) { const r = Math.random(); let lp;
    if (r < .25) lp = [2.75 - Math.random() * .1, .58, (Math.random() - .5) * 1.9]; else if (r < .4) lp = [-2.78, .62, (Math.random() - .5) * 1.9];
    else if (r < .75) lp = [-2.5 + Math.random() * 4.6, .62, (Math.random() < .5 ? -1 : 1) * .98]; else if (r < .85) lp = [1.2, 1.34, (Math.random() < .5 ? -1 : 1) * 1.1]; else lp = [-2.4 + Math.random() * 4.8, .4, (Math.random() - .5) * 1.4];
    emit(B.toW(V.sub(lp, B.com)), V.add(B.velAt(B.toW(V.sub(lp, B.com))), [0, -.5, 0]), [70, 82, 100, 255], 1.5); } }
/* tyre spray: mud, dirt and water thrown back (never forward) and a little outward, mostly from throttle and wheelspin.
   Coasting through mud throws a little; flooring it in mud throws rooster tails. Returns how hard this wheel is spraying. */
function tyreSpray(w, B, ww, R0, thr, spd, dt) { if (S.tyreSpray === false || !w.contact || !w.hub) return 0; const K = (S.sprayK ?? 20) / 10;   /* 20 = normal, 1000 = absurd */ if (K <= 0) return 0;
  const gt = w.gt ?? 0, terr = gt === 3 ? 1.2 : gt === 2 ? 1 : gt === 4 ? .25 : S.snow ? .45 : (gt === 0 || gt === 1) ? .18 : 0; if (!terr) return 0;
  const surf = ww * R0, spin = Math.max(0, Math.abs(surf) - Math.abs(spd)), roll = Math.min(1, Math.abs(surf) / 12);
  const I = terr * (Math.abs(thr) * (.3 + roll) + spin * .3 + roll * .1) * K; if (I < .02) return I;
  const fw = B.dirW([1, 0, 0]), up = B.dirW([0, 1, 0]), out = V.mul(B.dirW([0, 0, 1]), w.side || 1), back = V.mul(fw, -Math.sign(surf || 1)), water = gt === 3;
  /* thickness: thin watery spray (single light specks) up to thick heavy mud (dark clumps) */
  const th = (S.sprayThick ?? 50) / 100, mudC = [Math.round(118 - 80 * th), Math.round(102 - 74 * th), Math.round(80 - 62 * th)];
  let n = Math.min(I * 70 * dt, 220); for (; n > 0; n--) { if (n < 1 && Math.random() > n) break; const r = Math.random();
    const p = V.add(V.add(V.add(w.hub, V.mul(back, R0 * (.6 + r * .3))), V.mul(up, -R0 * .55)), V.mul(out, (Math.random() - .3) * .2));
    const vb = (2.5 + spin * .7 + Math.abs(surf) * .2) * (.5 + Math.random() * .7), vu = (1.2 + spin * .35 + Math.random() * 2.5) * (.6 + Math.random() * .6);
    const vel = V.add(V.add(V.add(V.mul(B.v, .85), V.mul(back, vb)), V.mul(up, vu)), V.mul(out, Math.random() * (1 + spin * .1)));
    const col = S.snow ? [200, 205, 215, 0] : water ? [Math.round(130 - 50 * th), Math.round(120 - 46 * th), Math.round(100 - 42 * th), 255] : [mudC[0] + Math.random() * 18, mudC[1], mudC[2], 0], life = 2 + Math.random() * 2.5;
    const clump = 1 + Math.round(th * 5 * Math.random()); for (let c = 0; c < clump; c++) { const j = c ? .035 * th : 0, jv = c ? .25 : 0;
      emit([p[0] + (Math.random() - .5) * j, p[1] + (Math.random() - .5) * j, p[2] + (Math.random() - .5) * j], [vel[0] + (Math.random() - .5) * jv, vel[1] + (Math.random() - .5) * jv, vel[2] + (Math.random() - .5) * jv], col, life); } }
  return I; }
function updateParticles(dt) { updateWet(dt);
  if (typeof AIS !== 'undefined') { const wR = TRUCK_BASE.wheelR * sv('wheelSize'); for (const A of AIS) {
    if (S.opponentMud !== true) { A.sprayI = 0; continue; }
    let sum = 0; for (const w of A.wheels) sum += tyreSpray(w, A.body, w.w || 0, wR, A.throttle || 0, A.speed || 0, dt); A.sprayI = sum; } } const B = TRUCK.body, up = B.dirW([0, 1, 0]), fw = B.dirW([1, 0, 0]), wR = TRUCK_BASE.wheelR * sv('wheelSize');
  for (const w of [...TRUCK.wheels, ...TRAILER.wheels]) { if (!w.hub) continue; const isT = TRUCK.wheels.includes(w), ww = isT ? w.w : (w.vx || 0) / (TRAILER.cfg.wheelR); const R0 = isT ? wR : TRAILER.cfg.wheelR;
    /* mud packs in while rolling through mud, flings off with speed */
    if (S.mudTyres !== false) { if (w.contact && (w.gt === 2 || w.gt === 3)) w.mud = Math.min(1, w.mud + dt * (.25 + Math.abs(w.slip || 0) * .15)); else if (w.contact && w.gt === 4) w.mud = Math.min(1, w.mud + dt * .02); }
    else w.mud = 0;
    if (S.snow && w.contact) w.snow = Math.min(1, (w.snow || 0) + dt * .2);
    const I = tyreSpray(w, B, ww, R0, isT ? TRUCK.throttle : 0, isT ? TRUCK.speed : (w.vx || 0), dt); if (isT) { w.mud = Math.max(0, w.mud - I * dt * .02); TRUCK.mudBody = Math.min(1, TRUCK.mudBody + I * dt * .002); }
    /* tracks: pressed into soft ground; muddy tyres leave prints on concrete and hard ground for a while */
    if (w.contact && w.hub) { const gt = w.gt ?? 0, soft = gt === 2 || gt === 3 || gt === 4 || (gt === 0 && S.snow) || gt === 0 || gt === 1, muddy = w.mud > .15;
      const pt = [w.hub[0], 0, w.hub[2]]; if (!w.lastT) w.lastT = pt; const dd = Math.hypot(pt[0] - w.lastT[0], pt[2] - w.lastT[2]);
      if (dd > 3) w.lastT = pt; else if (dd > .45) { let col = null;
        if (S.snow && gt !== 6) col = [150, 156, 170]; else if (gt === 2 || gt === 3) col = [38, 28, 18]; else if (gt === 4) col = [40, 32, 24]; else if (gt === 0) col = [52, 56, 30]; else if (gt === 1) col = [70, 56, 40]; else if (muddy) col = [58, 42, 26];
        { const K = typeof rtMap === 'function' ? rtMap() : null, P = K && K.mode > 0 && K.pal; if (col && P && !S.snow) { const o = gt === 1 ? 9 : gt === 2 || gt === 3 ? 12 : gt === 4 ? 6 : 0, dk = 1 - (S.raceTrackDark ?? 30) / 100; col = [P[o] * 255 * dk, P[o + 1] * 255 * dk, P[o + 2] * 255 * dk]; } }   /* on the cartoon looks, a tyre mark is the ground's own colour, a shade darker (slider) */
        if (col && (soft || muddy) && !((gt === 3 || (gt === 2 && typeof splashMudWet === 'function' && splashMudWet() && paintedWater(pt[0], pt[2])) || (typeof SCEN !== 'undefined' && SCEN.wat && pt[1] === 0 && w.hub[1] - R0 < SCEN.wat[0] + .05)) && S.raceSplash !== false)) addTrack(w.lastT, pt, R0 * .55, col); if (gt === 6 && muddy) w.mud = Math.max(0, w.mud - .015); w.lastT = pt; } }
    /* splashes in puddles */
    if (w.contact && w.gt === 3 && S.raceSplash === false) { const sp = Math.abs(isT ? TRUCK.speed : (w.vx || 0)); if (sp > 1.5) for (let k = 0; k < Math.min(8, sp * .8); k++) emit(V.add(w.hub, [0, -R0 + .1, 0]), [(Math.random() - .5) * sp * .5 + B.v[0] * .3, 1 + Math.random() * sp * .35, (Math.random() - .5) * sp * .5 + B.v[2] * .3], [70, 80, 95, 255], .6 + Math.random() * .5); } }
  for (let i = 0; i < PART.n; i++) { if (PART.life[i] <= 0) continue; PART.life[i] -= dt; const o = i * 3;
    if (PART.stuck[i] === 2) { const wd = .3 * WX.wind; PART.v[o] += (Math.random() - .5) * dt * .6 + wd * dt * .4; PART.v[o + 2] += (Math.random() - .5) * dt * .6 + wd * dt * .2; for (let a = 0; a < 3; a++) { PART.v[o + a] *= 1 - dt * .6; PART.p[o + a] += PART.v[o + a] * dt; } PART.v[o + 1] += dt * .05; continue; }
    if (!PART.stuck[i]) { PART.v[o + 1] -= GRAV * dt; for (let a = 0; a < 3; a++) PART.p[o + a] += PART.v[o + a] * dt; const h = groundH(PART.p[o], PART.p[o + 2]); if (PART.p[o + 1] < h + .01) { PART.p[o + 1] = h + .01; PART.stuck[i] = 1; if (PART.col[i * 4 + 3] > 0) PART.life[i] = 0; } } }
  /* compact */
  let w = 0; for (let i = 0; i < PART.n; i++) if (PART.life[i] > 0) { if (w !== i) { PART.p.copyWithin(w * 3, i * 3, i * 3 + 3); PART.v.copyWithin(w * 3, i * 3, i * 3 + 3); PART.col.copyWithin(w * 4, i * 4, i * 4 + 4); PART.life[w] = PART.life[i]; PART.stuck[w] = PART.stuck[i]; } w++; } PART.n = w;
  TRUCK.mudBody = Math.max(0, TRUCK.mudBody - dt * .002 * WX.rain); }

/* ---------- people: standing, waving, smoking, riding in the back ---------- */
/* a rotation that turns direction a into direction b */
function qFromTo(a, b) { const c = V.cross(a, b), d = V.dot(a, b); if (d < -.9999) return Q.axis(Math.abs(a[0]) < .9 ? [1, 0, 0] : [0, 0, 1], Math.PI); return Q.norm([c[0], c[1], c[2], 1 + d]); }
const SEATS = [{ at: [-1.2, .8, -.66], yaw: -Math.PI / 2 }, { at: [-1.95, .8, .66], yaw: Math.PI / 2 }];
/* where a smoker's hand is in his smoking cycle: 0 down, 1 at the mouth; and whether he is breathing out */
function smokeCycle(p) { const t = (TIME + p.ph) % p.cyc; let up = 0; if (t < .7) up = smooth(t / .7); else if (t < 2.2) up = 1; else if (t < 2.9) up = 1 - smooth((t - 2.2) / .7); return { up, inhale: t > .7 && t < 2.2, exhale: t > 2.9 && t < 3.9 }; }
function personParts(p) { let pos, base, sit = !!p.ride;
  if (p.ride) { const B = TRUCK.body; pos = B.toW(V.sub(p.ride.at, B.com)); base = Q.mul(B.q, Q.axis([0, 1, 0], p.ride.yaw)); }
  else { pos = [p.x, p.y, p.z]; base = Q.axis([0, 1, 0], p.face); }
  if ((typeof camSeenDist === 'function' ? camSeenDist(V.len(V.sub(pos, CAM.pos))) : V.len(V.sub(pos, CAM.pos))) > 160) return null;
  const t = TIME + p.ph, at = (lp, q, s) => M4.trs(V.add(pos, Q.rot(base, lp)), Q.mul(base, q || [0, 0, 0, 1]), s), out = [];
  /* riders lean with the truck's sway */
  let sway = Math.sin(t * .8) * .03; if (sit) { const B = TRUCK.body, lat = V.dot(B.w, B.dirW([1, 0, 0])); sway = clamp(lat * .25 + Math.sin(t * 3) * .01, -.3, .3) * (p.ride.yaw > 0 ? 1 : -1); }
  const lean = p.pose === 'lean' ? .08 : sit ? -.12 : 0, hipY = sit ? .1 : 1.02;
  for (const s of [-1, 1]) out.push({ m: 'leg', c: 2, M: at([0, hipY, s * .1], sit ? Q.mul(Q.axis([0, 0, 1], Math.PI / 2 - .05), Q.axis([1, 0, 0], s * .06)) : Q.axis([1, 0, 0], s * .04)) });
  const tq = Q.axis([0, 0, 1], -lean + sway); out.push({ m: 'torso', c: 0, M: at([0, hipY, 0], tq) });
  const sh = V.add([0, hipY, 0], Q.rot(tq, [0, .68, 0])), head = V.add(sh, Q.rot(tq, [0, .18, 0]));
  const cyc = p.smoker ? smokeCycle(p) : null; p.cyc0 = cyc;
  for (const s of [-1, 1]) { const shoulder = V.add(sh, [0, 0, s * .2]); let q, scale = [1, 1, 1];
    if (p.smoker && s > 0) { /* the smoking arm: from by the waist up to the mouth */
      const rest = V.add(shoulder, [.2, -.48, -.06]), mouth = V.add(head, [.13, .1, 0]), hand = V.add(V.mul(rest, 1 - cyc.up), V.mul(mouth, cyc.up)), d = V.sub(hand, shoulder), L = V.len(d);
      q = qFromTo([0, -1, 0], V.mul(d, 1 / L)); scale = [1, L / .75, 1]; p.handL = hand; }
    else if (p.aiming) q = Q.mul(Q.axis([0, 0, 1], Math.PI / 2 - .08), Q.axis([1, 0, 0], -s * .22));
    else if (!sit && s > 0 && p.wave > 0) q = Q.mul(Q.axis([1, 0, 0], -s * (2.6 + Math.sin(t * 9) * .35) * p.wave), Q.axis([1, 0, 0], s * .1 * (1 - p.wave)));
    else if (sit) q = Q.mul(Q.axis([0, 0, 1], .5), Q.axis([1, 0, 0], s * .25));
    else q = Q.mul(Q.axis([1, 0, 0], s * .12), Q.axis([0, 0, 1], Math.sin(t * .8 + s) * .04));
    out.push({ m: 'arm', c: 0, M: at(shoulder, q, scale) }); }
  if (p.aiming) out.push({ m: 'gun', c: 0, col: [34, 32, 30], M: at(V.add(sh, [.42, -.04, 0]), [0, 0, 0, 1]) });
  out.push({ m: 'head', c: 1, M: at(V.add(sh, [0, .05, 0]), Q.axis([0, 1, 0], Math.sin(t * .3) * .3 * (sit ? .5 : 1))) });
  if (p.smoker) { p.hand = V.add(pos, Q.rot(base, V.add(p.handL, [.05, 0, 0]))); p.mouth = V.add(pos, Q.rot(base, V.add(head, [.14, .1, 0]))); p.fwd = Q.rot(base, [1, 0, 0]); }
  return out; }
/* embers glow, smoke curls up; the breath goes out in a puff */
function updateSmokers(dt) { for (const p of PEOPLE) { if (!p.smoker) continue; if (!p.hand) { personParts(p); if (!p.hand) continue; } const c = smokeCycle(p);
    const glow = c.inhale ? 1 : .55; emit(p.hand, [0, 0, 0], [255 * glow, 110 * glow, 30 * glow, 200], .001);
    if (Math.random() < dt * 6) emit(V.add(p.hand, [0, .03, 0]), [(Math.random() - .5) * .05, .25 + Math.random() * .15, (Math.random() - .5) * .05], [120, 118, 112, 0], 2.5 + Math.random() * 2, true);
    if (c.exhale && Math.random() < dt * 30) emit(p.mouth, V.add(V.mul(p.fwd, .5 + Math.random() * .3), [(Math.random() - .5) * .15, .08, (Math.random() - .5) * .15]), [140, 138, 132, 0], 2 + Math.random() * 1.5, true); } }
function riders() { return PEOPLE.filter(p => p.smoker && p.ride); }
function boardOrDrop() { const sm = PEOPLE.filter(p => p.smoker), tp = TRUCK.body.x, stopped = Math.abs(TRUCK.speed) < 1.5;
  const free = sm.filter(p => !p.ride && Math.hypot(p.x - tp[0], p.z - tp[2]) < 9);
  if (free.length && stopped) { const used = new Set(sm.filter(p => p.ride).map(p => p.ride)); for (const p of free) { const seat = SEATS.find(s => !used.has(s)); if (!seat) break; used.add(seat); p.ride = seat; }
    say(free.length > 1 ? 'They climb in the back.' : 'He climbs in the back.', 2); return true; }
  return false; }
function dropRiders() { const R2 = riders(); if (!R2.length || Math.abs(TRUCK.speed) > 1.5) return false; const B = TRUCK.body, lamp = LOT.lamp, home = lamp && Math.hypot(B.x[0] - lamp[0], B.x[2] - lamp[2]) < 30;
  R2.forEach((p, i) => { p.ride = null; if (home) { [p.x, p.z, p.face] = p.home; } else { const w = B.toW(V.sub([-1.4 - i * .9, 0, (i % 2 ? 1 : -1) * 2.1], B.com)); p.x = w[0]; p.z = w[2]; p.face = Math.atan2(-(B.x[2] - p.z), B.x[0] - p.x); } p.y = groundH(p.x, p.z); });
  say(home ? 'They hop out and head back under the lamp.' : 'They hop out.', 2); return true; }
/* if the truck rolls, the riders tumble out */
function checkRiders() { const up = TRUCK.body.dirW([0, 1, 0]); if (up[1] < .35) for (const p of riders()) { const w = p.hand || TRUCK.body.x; p.ride = null; p.x = w[0] + (Math.random() - .5) * 3; p.z = w[2] + (Math.random() - .5) * 3; p.y = groundH(p.x, p.z); } }

/* ---------- each frame ---------- */
let LAST = 0, FPS = 60;
function frame(now) { requestAnimationFrame(frame); SV_CACHE = Object.create(null); if (S.fps30 === true && LAST && now - LAST < 30) return;   /* 30 frames a second: every other screen refresh is skipped; the physics still runs its same 180 steps a second */
  const dt = Math.min(.05, (now - (LAST || now)) / 1000); LAST = now; FPS = FPS * .95 + (1 / Math.max(dt, 1e-3)) * .05;
  controls(dt); updateClock(dt * (S.pause ? 0 : sv('timeScale'))); updateWeather(dt); updateSky(); updateWipers(dt);
  if (REBUILD_T > 0) { REBUILD_T -= dt; if (REBUILD_T <= 0) doRebuilds(); }
  const ts = S.pause ? 0 : sv('timeScale'); PHYS.acc += dt * ts; PHYS.impacts = []; let steps = 0;
  while (PHYS.acc >= PHYS.dt && steps < 8) { physicsStep(PHYS.dt); PHYS.acc -= PHYS.dt; steps++; } if (steps >= 8) PHYS.acc = 0;
  TIME += dt * (S.pause ? 0 : 1); RTIME += dt;   /* RTIME runs on through a pause: lights and fades that ease in and out use it, so pausing freezes the action, not the lighting */
  cargoStates(); damageFromImpacts(); checkRiders(); updateParticles(dt * ts); updateSmokers(dt * ts); updateZombies(dt * ts); updateTelemetry(dt); frameCam(dt); audioUpdate(dt);
  if (!(typeof STORM !== 'undefined' && STORM.on) && (WX.lightning || (WX.storm || 0) > .6 && S.stormLightning !== false)) { NEXT_FLASH -= dt; if (NEXT_FLASH < 0) { FLASH = .3; NEXT_FLASH = 6 + Math.random() * 18; setTimeout(() => auNoiseHit(80, 1, 3.5, .5 * sv('volRain') * sv('vol'), 'lowpass'), 600 + Math.random() * 2000); } }
  FLASH = Math.max(0, FLASH - dt * (FLASH > .5 ? 6 : 2.5)) * (Math.random() < .1 ? .3 : 1);
  for (const p of PEOPLE) { if (p.smoker || p.aiming) { p.wave = 0; continue; } const d = Math.hypot(p.x - TRUCK.body.x[0], p.z - TRUCK.body.x[2]); p.wave = Math.max(0, Math.min(1, p.wave + (d < 25 && d > 6 ? dt : -dt) * 2)); }
  hoeFrame(dt); hoeJobTick(dt); rallyTick(S.pause ? 0 : dt); ghostTick(S.pause ? 0 : dt); codriverTick(dt); mudTick(dt); render(); codriverPlace(); aiTelemetry(); quickButtons(); hud(dt); planeHud(); hoeHud(); haulCheck(); }
function damageFromImpacts() { for (const im of PHYS.impacts) for (const B of [im.A, im.B]) { if (!B) continue; const c = CARGO.find(o => o.body === B); if (!c) continue;
  const thr = 2.5 / Math.max(.05, c.fragility / 100); if (im.v > thr) { c.damage = Math.min(100, c.damage + (im.v - thr) * 25 * c.fragility / 100); } } }

/* ---------- drawing ---------- */
function render() { const gl = R.gl, cv = R.canvas, dpr = Math.min(2, devicePixelRatio || 1);
  let cw = Math.floor(cv.clientWidth * dpr), ch = Math.floor(cv.clientHeight * dpr); const CS = RACE.cssScale === true;   /* the racing game: the canvas is only as big as the picture, and the browser does the stretch to the screen */
  if (!CS && (cv.width !== cw || cv.height !== ch)) { cv.width = cw; cv.height = ch; }
  const H = Math.round(S.pixH || 216), W = Math.round(H * cw / ch); R.resize(W, H);
  if (CS) { if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } cw = W; ch = H; }
  if (CAM.force) { CAM.pos = CAM.force.pos.slice(); CAM.at = CAM.force.at.slice(); CAM.up = CAM.force.up ? CAM.force.up.slice() : [0, 1, 0]; if (CAM.force.fov) CAM.fov = CAM.force.fov; }   /* a fixed camera for tests */
  const near = .15, far = RACE.far || 900, P = M4.persp(CAM.fov * Math.PI / 180, W / H, near, far), Vw = M4.look(CAM.pos, CAM.at, CAM.up);
  if (CAM.force?.bikeSetup) { if (innerWidth < 760) P[9] = -.57; else P[8] = -420 / innerWidth; }
  const VP = M4.mul(P, Vw); CAM.vp = VP; CAM.view = Vw;
  if (typeof aoBuild === 'function' && S.raceAO !== false && typeof RALLY !== 'undefined' && RALLY.course) try { aoBuild(); } catch (e) { console.warn('sky cover', e); }
  renderShadows();
  /* letterbox: only the strip between the bars is drawn at all (every pass: the scene, the lighting, the particles, the blur) */
  { const lbf = .2 * Math.min(1, +(S.letterbox || 0) / 100), bar = Math.max(0, Math.floor(H * lbf) - 1); if (bar > 0) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, bar, W, H - 2 * bar); } else gl.disable(gl.SCISSOR_TEST); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fG); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const useObj = (prog) => { gl.useProgram(prog.p); const U = prog.U; gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uCam, CAM.pos); gl.uniform1f(U.uTime, TIME);
    if (U.uAtlas) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ATLAS.tex); gl.uniform1i(U.uAtlas, 0); }
    if (U.uMatAdd) gl.uniform1f(U.uMatAdd, 0); if (U.uTint) gl.uniform3f(U.uTint, 1, 1, 1); if (U.uBeads) gl.uniform1f(U.uBeads, 0); if (U.uMud) gl.uniform1f(U.uMud, 0); if (U.uMudBox) gl.uniform4f(U.uMudBox, 0, 1, 0, 0); if (U.uIsWheel) gl.uniform1f(U.uIsWheel, 0); if (U.uSnow) gl.uniform1f(U.uSnow, S.snow ? 1 : 0); if (U.uFade) gl.uniform1f(U.uFade, 0); if (U.uLamp) gl.uniform1f(U.uLamp, 0); if (U.uPaint) gl.uniform4f(U.uPaint, 0, 0, 0, 0); return U; };
  const draw = (m, U, M) => { if (!m) return; if (M && U.uM) gl.uniformMatrix4fv(U.uM, false, M); gl.bindVertexArray(m.vao); if (m.inst) gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, m.inst); else gl.drawElements(gl.TRIANGLES, m.n, m.it, 0); };
  /* big scenery models that are cut into squares: only the squares in view and inside the haze are drawn */
  const drawC = (m) => { if (!m) return; if (!m.chunks || RACE.courseFar <= 0) { draw(m, U, ID); return; } gl.uniformMatrix4fv(U.uM, false, ID); drawChunks(gl, m, VP, CAM.pos, RACE.courseFar); };
  /* ground */
  { gl.useProgram(R.pGround.p); const U = R.pGround.U; gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uCam, CAM.pos); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, MESH.ground.gf); gl.uniform1i(U.uGF, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, MESH.ground.gs); gl.uniform1i(U.uGS, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, MESH.ground.gr); gl.uniform1i(U.uGR, 3); if (typeof groundTexBind === 'function') groundTexBind(gl, U); if (U.uRuts) gl.uniform1f(U.uRuts, S.raceRuts === true ? 1 : 0); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(U.uHalf, MAP.half); gl.uniform1f(U.uSize, MAP.size); gl.uniform1f(U.uSnow, S.snow ? 1 : 0); if (U.uSkin) { const K = rtMap(); gl.uniform1f(U.uSkin, K.mode); if (K.mode && U.uSk) gl.uniform3fv(U.uSk, typeof isleRoadPal === 'function' ? isleRoadPal(K) : K.pal); if (U.uRoadTop) gl.uniform1f(U.uRoadTop, (typeof ISLAND !== 'undefined' && ISLAND && S.isleWideRoads !== false) || (typeof MOON !== 'undefined' && MOON) ? 1 : 0); } if (U.uWetL) gl.uniform1f(U.uWetL, typeof wetLook === 'function' ? wetLook() : 0); drawGround(gl, MESH.ground, VP, CAM.pos); }
  { const now = TIME, dt = Math.min(.2, Math.max(0, now - (STRW.t ?? now))); STRW.t = now; const raining = WX.rain > .05 && S.rainOn !== false; STRW.v = Math.max(0, Math.min(1, STRW.v + (raining ? dt / 15 * Math.min(1, WX.rain + .3) : -dt / 150))); }
  let U = useObj(R.pObj); gl.uniform1f(U.uCabSlot,-1); gl.uniform1f(U.uTruckRefl, S.truckReflections === true ? 1 : 0); gl.uniform1f(U.uHighCab, S.raceHigh ? 1 : 0); if (U.uStWet) { gl.uniform1f(U.uStWet, STRW.v); gl.uniform1f(U.uStY, typeof STR !== 'undefined' ? STR.y : 0); gl.uniform3fv(U.uStCam, CAM.pos); } draw(MESH.grass, U, ID); draw(MESH.places, U, ID); draw(MESH.lot, U, ID); draw(MESH.strips, U, ID); drawC(MESH.hill); drawC(MESH.rally); if (MESH.isle) draw(MESH.isle, U, ID); if (MESH.twist && !SCEN.twC) draw(MESH.twist, U, ID); if (MESH.twist && SCEN.twC) { const an = performance.now() / 1000 * .22, co = Math.cos(an), si = Math.sin(an), cx = SCEN.twC[0], cz = SCEN.twC[1]; draw(MESH.twist, U, new Float32Array([co, 0, -si, 0, 0, 1, 0, 0, si, 0, co, 0, cx - co * cx - si * cz, 0, cz + si * cx - co * cz, 1])); gl.uniformMatrix4fv(U.uM, false, ID); } if (typeof sprayDraw === 'function') sprayDraw(gl, U, ID); if (MESH.scen) { gl.uniformMatrix4fv(U.uM, false, ID); drawChunks(gl, MESH.scen, VP, CAM.pos, RACE.sceneFar || 240); } if (MESH.brg) draw(MESH.brg, U, ID); if (MESH.loop) draw(MESH.loop, U, ID); if (typeof brkDraw === 'function') brkDraw((m, M) => draw(m, U, M)); if (MESH.moonx && MESH.moonx.tris !== 0) draw(MESH.moonx, U, ID); if (MESH.hellx && MESH.hellx.tris !== 0) draw(MESH.hellx, U, ID); if (MESH.wh) draw(MESH.wh, U, ID); if (MESH.street) draw(MESH.street, U, ID); if (MESH.north) draw(MESH.north, U, ID); if (MESH.whL) draw(MESH.whL, U, ID); aiLineDraw(draw, U); if (DIG.mesh) draw(DIG.mesh, U, ID); draw(MESH.clutter, U, ID); draw(MESH.fences, U, ID);
  /* the gates swing open as the truck comes near */
  for (const gt of ZOMB.gates || []) { const P = gt.P, tp = TRUCK.body.x, gx = P.at[0] + Math.cos(P.gate) * ZR, gz = P.at[1] + Math.sin(P.gate) * ZR, d = Math.hypot(tp[0] - gx, tp[2] - gz);
    P.gateOpen = clamp((P.gateOpen || 0) + (d < 22 ? 1 : -1) * 0.016 * 1.2, 0, 1); const o = gt.s > 0 ? gt : (ZOMB.gates.find(q => q.P === P && q.s > 0));
    const toOther = Math.atan2(-(P.at[1] + Math.sin(P.gate - gt.s * 3.6 / ZR) * ZR - gt.z), (P.at[0] + Math.cos(P.gate - gt.s * 3.6 / ZR) * ZR) - gt.x);
    const yaw = toOther + gt.s * smooth(P.gateOpen) * 1.7; draw(MESH.gate, U, M4.trs([gt.x, gt.y, gt.z], Q.axis([0, 1, 0], yaw))); }
  const ZG = drawZombies(gl, U, draw);
  if (TRACKS.dirty && (TRACKS.t = (TRACKS.t || 0) + 1) % 10 === 0) buildTrackMesh(); if (MESH.tracks) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -4); draw(MESH.tracks, U, ID); gl.disable(gl.POLYGON_OFFSET_FILL); }
  /* people */
  for (const p of PEOPLE) { const pp = personParts(p); if (!pp) continue; for (const part of pp) { const c = part.col || p.cols[part.c]; gl.uniform3f(U.uTint, c[0] / 255, c[1] / 255, c[2] / 255); draw(MESH.person[part.m], U, part.M); } }
  gl.uniform3f(U.uTint, 1, 1, 1);
  if (typeof fpsDraw === 'function') fpsDraw(gl, U, draw);   /* the Family Portrait visitor */
  /* cargo */
  for (const c of CARGO) { if (V.len(V.sub(c.body.x, CAM.pos)) > 220) continue; const m = c.mesh || MESH.cargo[c.type]; if (c === SELECTED) gl.uniform1f(U.uMatAdd, 100);
    const k = 1 - c.damage / 100 * .5; gl.uniform3f(U.uTint, k, k * .95, k * .9); draw(m, U, M4.trs(c.body.x, c.body.q, c.size)); gl.uniform1f(U.uMatAdd, 0); }
  gl.uniform3f(U.uTint, 1, 1, 1);
  /* the trailer */
  if (TRAILER.body) { const B = TRAILER.body, c = TRAILER.cfg, org = B.toW([0, -c.deckY, 0]); draw(MESH.trailer, U, M4.trs(org, B.q)); gl.uniform1f(U.uIsWheel, 1);
    const ws = c.wheelR / TRUCK_BASE.wheelR; for (const w of TRAILER.wheels) { if (!w.hub) continue; gl.uniform1f(U.uMud, w.mud); const q = Q.mul(B.q, Q.axis([0, 0, 1], -w.ang)); draw(MESH.truck.wheel, U, M4.trs(w.hub, q, [ws, ws, ws * (w.side > 0 ? 1 : -1) * .9])); }
    gl.uniform1f(U.uIsWheel, 0); gl.uniform1f(U.uMud, 0); }
  // Capture the render poses before special racers temporarily filter AIS.
  fleetLighting();
  gl.uniform4f(U.uTruckSun,...SKY.sun,clamp((SKY.sun[1]+.06)*12,0,1)*(1-(WX.storm||0))*(1-.7*(WX.cloud||0)));
  aiDraw(gl, U, draw);
  gl.uniform1f(U.uCabSlot,-1); gl.uniform4f(U.uTruckSun,0,0,0,0);
  ghostDraw(gl, U, draw); if (typeof mercDraw === 'function') mercDraw(gl, U, draw);
  /* the truck */
  if (TRUCK.bike && typeof bikeDraw === 'function') bikeDraw(gl, U, draw); else { const B = TRUCK.body, mp = truckModelPos(), lift = truckLift(); gl.uniform1f(U.uBeads, sv('beads') * TRUCK.wet); gl.uniform4f(U.uMudBox, 1.0, .6, 0, TRUCK.mudBody * sv('mudSpray'));
    gl.uniform4f(U.uTruckSun,...SKY.sun,clamp((SKY.sun[1]+.06)*12,0,1)*(1-(WX.storm||0))*(1-.7*(WX.cloud||0)));
    const inCab = S.camMode === 'cab' && !DRIVE.plane && !DRIVE.hoe && V.len(V.sub(CAM.pos, B.x)) < 1.6;   /* only when the camera really is in the seat: the garage, replays and menus look from outside even with the cab view picked */ const LK = lkCfg(), fade = inCab ? 0 : Math.max(typeof ejCutBlock === 'function' ? ejCutBlock(B) : 0, typeof tfFade === 'function' ? tfFade(B, TF.p ? TF.p.t : null) : B.ghostT > 0 ? .5 : 0); gl.uniform1f(U.uFade, fade); gl.uniform1f(U.uSeeThrough, inCab ? 1 : 0); const NT = RACE.newTruck; if (NT) rtPaint(gl, U, LK, true); else lkPaint(gl, U, LK);
    /* in the cab view the truck is always the plain body (hood, glass and the cab below with its RADU wheel), even on High quality: the High interior blocks the view from the seat */
    const TB = MESH.truck, TK = NT && inCab && TB.sq ? (S.raceBody === 'rally' && TB.rl ? TB.rl : S.raceBody === 'hatch' && TB.hc ? TB.hc : TB.sq).lo : null; gl.uniform1f(U.uCabSlot,0); draw(TK || TB.body, U, M4.trs(mp, B.q)); gl.uniform1f(U.uCabSlot,-1); lkPaintOff(gl, U); if (NT && typeof myTruckAcc === 'function') { const am = myTruckAcc(); if (am && !inCab) draw(am, U, M4.trs(mp, B.q)); } gl.uniform1f(U.uSeeThrough, 0);
    if (!NT) { lkDrawKit(gl, U, draw, LK, M4.trs(mp, B.q), inCab); if (S.stakeSides ?? true) draw(MESH.stakes || (MESH.stakes = buildStakeSides()), U, M4.trs(mp, B.q)); if (!lkSponsored(LK)) draw(MESH.tailBadge, U, M4.trs(mp, B.q)); draw(MESH.decals || (MESH.decals = buildBrandDecals()), U, M4.trs(mp, B.q)); } gl.uniform1f(U.uBeads, 0);
    /* the cab's inside */
    if (inCab || !RACE.newTruck) { const at = (lp, q, s) => M4.trs(B.toW(V.sub(lp, B.com)), q ? Q.mul(B.q, q) : B.q, s); if (typeof myTruckCab === 'function') myTruckCab(gl, U, 1); gl.uniform1f(U.uCabTrim,1); draw(MESH.cab.static, U, at([0, 0, 0])); gl.uniform1f(U.uCabTrim,0);
      if (typeof myTruckCab === 'function') myTruckCab(gl, U, 2); gl.uniform1f(U.uWheelTag,1); draw(MESH.cab.wheel, U, at(MESH.cab.wheelCenter, Q.mul(Q.axis([0, 0, 1], -.62), Q.axis([1, 0, 0], TRUCK.steer * 5)))); gl.uniform1f(U.uWheelTag,0); if (typeof myTruckOff === 'function') myTruckOff(gl, U);
      GAUGE.sp += (clamp(Math.abs(TRUCK.speed) * 2.237 / 100, 0, 1) - GAUGE.sp) * .25; GAUGE.rp += (clamp(TRUCK.rpm / 7000, 0, 1) - GAUGE.rp) * .3; const sp = GAUGE.sp, rp = GAUGE.rp;
      draw(MESH.cab.needle, U, at([.984, 1.345, -.495], Q.axis([1, 0, 0], (-.75 + sp * 1.5) * Math.PI))); draw(MESH.cab.needle, U, at([.984, 1.345, -.305], Q.axis([1, 0, 0], (-.75 + rp * 1.5) * Math.PI))); if (lightsOn()) draw(MESH.cab.glow, U, at([0, 0, 0])); if (typeof codriverDraw === 'function') codriverDraw(draw, U, at); } gl.uniform4f(U.uMudBox, 0, 1, 0, 0);
    if (!inCab) drawRunningGear(TRUCK,mp,U,draw);
    gl.uniform1f(U.uIsWheel, 1); const ws = sv('wheelSize'), wwid = sv('wheelWidth');
    for (const w of TRUCK.wheels) { if (!w.hub) continue; gl.uniform1f(U.uMud, w.mud); const q = Q.mul(Q.mul(B.q, Q.axis([0, 1, 0], -w.steer)), Q.axis([0, 0, 1], -w.ang));
      draw(lkWheelMine(LK, w.side), U, M4.trs(w.hub, q, [ws, ws, ws * wwid * (w.side > 0 ? 1 : -1)])); }
    gl.uniform1f(U.uIsWheel, 0); gl.uniform1f(U.uMud, 0); gl.uniform1f(U.uFade, 0); }
  gl.uniform4f(U.uTruckSun,0,0,0,0);
  drawPlane(gl, U, draw); drawHoe(gl, U, draw);
  /* trees: near ones in full, far ones simpler; skip those behind */
  if (RACE.trees) { gl.useProgram(R.pInst.p); const UI2 = R.pInst.U; gl.uniformMatrix4fv(UI2.uVP, false, VP); gl.uniform3fv(UI2.uCam, CAM.pos); gl.uniform1f(UI2.uTime, TIME * Math.max(.2, WX.wind)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ATLAS.tex); gl.uniform1i(UI2.uAtlas, 0);
    gl.uniform1f(UI2.uMatAdd, 0); gl.uniform3f(UI2.uTint, 1, 1, 1); gl.uniform1f(UI2.uBeads, 0); gl.uniform4f(UI2.uMudBox, 0, 1, 0, 0); gl.uniform1f(UI2.uIsWheel, 0);
    const fw = V.norm(V.sub(CAM.at, CAM.pos)), buckets = {};
    for (const T of TREES) { const dx = T.x - CAM.pos[0], dz = T.z - CAM.pos[2], d = Math.hypot(dx, dz); if (d > 700) continue; if (d > 15 && (dx * fw[0] + dz * fw[2]) / d < Math.cos(CAM.fov * Math.PI / 180 * .5 * W / H + .35)) continue;
      const key = T.kind + T.tpl + (d < 140 ? 'a' : 'b'); (buckets[key] = buckets[key] || { T, lod: d < 140 ? 0 : 1, a: [], b: [] }); buckets[key].a.push(T.x, T.y, T.z, T.s); buckets[key].b.push(T.yaw, T.lean[0], T.lean[1], 0); }
    for (const k in buckets) { const bk = buckets[k], m = MESH.trees.kinds[bk.T.kind][bk.T.tpl][bk.lod]; R.setInst(m, new Float32Array(bk.a), new Float32Array(bk.b)); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, m.inst); }
    gl.uniform1f(UI2.uTime, 0); if (ZG) drawZombieGroups(gl, ZG); }
  gl.bindVertexArray(null);
  /* ---- the 2D lighting ---- */
  const L = lightsForFrame(VP, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fPost); gl.disable(gl.DEPTH_TEST); gl.useProgram(R.pPost.p); const UP = R.pPost.U;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tA); gl.uniform1i(UP.uA, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.tD); gl.uniform1i(UP.uD, 1);
  gl.uniformMatrix4fv(UP.uIVP, false, M4.inv(VP)); gl.uniformMatrix4fv(UP.uVP, false, VP); gl.uniform3fv(UP.uCam, CAM.pos); gl.uniform1f(UP.uTime, TIME); gl.uniform2f(UP.uRes, W, H);
  gl.uniform1f(UP.uNear, near); gl.uniform1f(UP.uFar, far); setLightUniforms(UP, L);
  { const [sa, sn] = typeof fpsAts === 'function' ? fpsAts() : [new Float32Array(24), 0]; gl.uniform3fv(UP.uSprAt, sa); gl.uniform1i(UP.uNS, FPV.ready ? sn : 0); if (UP.uSprUV) { gl.uniform4fv(UP.uSprUV, fpsUVs()); gl.uniform1f(UP.uSprSz, 44 * FPV.px); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, FPV.tex); gl.uniform1i(UP.uSprTex, 7); gl.activeTexture(gl.TEXTURE0); } } gl.uniform2fv(UP.uMoonDir2, L.moon2); gl.uniform1f(UP.uRim, .55 * sv('rim') * L.rimK * SKY.rimK); gl.uniform1f(UP.uRimW, S.rimWidth || 2); gl.uniform1f(UP.uFog, .55 * WX.fog * (typeof camSeenDist === 'function' ? camSeenDist(1) : 1) * ((typeof INTRO !== 'undefined' && INTRO.cam) || (CAM.force && CAM.force.drone) ? .3 : 1));   /* (the opening's drone flies high: less haze) */   /* a long lens in a replay sees through the haze as if close */
  lightScene(gl,UP);
  gl.uniform3fv(UP.uFogC, SKY.fogC); gl.uniform1f(UP.uBeamGlow, sv('beamGlow') * (.6 + .4 * Math.min(2, WX.rain + WX.fog * .5)) * (1 - .85 * SKY.day)); gl.uniform1f(UP.uOutline, Math.min(2.6, sv('outline') * (RACE.outlineK || 1))); if (UP.uCel) gl.uniform1f(UP.uCel, RACE.cel ? 1 : 0); if (UP.uSkyNight) gl.uniform1f(UP.uSkyNight, RACE.skyNight ? 1 : 0);
  if (UP.uSatG) gl.uniform1f(UP.uSatG, +(S.colourRich ?? 112) / 100);   /* colour richness, 100 = as drawn (Settings · Graphics) */
  if (UP.uWat) { const wk = typeof SCEN !== 'undefined' ? SCEN.wat : null; gl.uniform4f(UP.uWat, wk ? wk[0] : -99, 0, 0, 0); if (wk) { gl.uniform3f(UP.uWatC, wk[1], wk[2], wk[3]); gl.uniform3f(UP.uWatD, wk[4], wk[5], wk[6]); } } gl.uniform1f(UP.uDark, 1); if (UP.uBands) gl.uniform1f(UP.uBands, +(S.lightBands ?? 6)); if (UP.uSprRim) gl.uniform1f(UP.uSprRim, (+(S.sprRim ?? 45)) / 100); if (UP.uMercRim) gl.uniform1f(UP.uMercRim, (+(S.mercRim ?? 60)) / 100); if (UP.uMercGlint) gl.uniform1f(UP.uMercGlint, (+(S.mercGlint ?? 100)) / 100); gl.uniform1f(UP.uFlash, FLASH); if (UP.uStWet) gl.uniform1f(UP.uStWet, STRW.v * sv('wetStreet')); if (UP.uFpWet) gl.uniform1f(UP.uFpWet, typeof FPV !== 'undefined' ? FPV.wet || 0 : 0); if (UP.uFpFx) gl.uniform1f(UP.uFpFx, (S.fpFx ?? 20) / 100); if (UP.uCarGl) gl.uniform1f(UP.uCarGl, sv('carGloss')); if (UP.uLBy) { const lbf = .2 * Math.min(1, +(S.letterbox || 0) / 100), bar = Math.max(0, Math.floor(H * lbf) - 1); gl.uniform1f(UP.uLBy, bar > 0 ? (bar + 1.5) / H : 0); } gl.uniform1f(UP.uPud, sv('moonBright') * (1 - SKY.day) + SKY.day * .7); gl.uniform1f(UP.uLampsOn, lightsOn() ? 1 : 0); gl.uniform1f(UP.uBrake, TRUCK.brake > .05 ? 1 : 0);
  gl.uniform1f(UP.uStars, sv('stars') * (1 - Math.min(.9, WX.cloud * .9))); gl.uniform1f(UP.uSelPulse, Math.sin(TIME * 6) * .5 + .5); gl.uniform1f(UP.uMoonSize, sv('moonSize') * sv('moonSize')); gl.uniform1f(UP.uSkyB, 1 + FLASH * 2);
  gl.uniform3fv(UP.uAmbC, SKY.amb); gl.uniform3fv(UP.uKeyC, SKY.keyC); gl.uniform3fv(UP.uRimC, SKY.rimC); gl.uniform1f(UP.uDay, SKY.day); gl.uniform1f(UP.uNightL, SKY.lampsOn); gl.uniform3fv(UP.uSun, SKY.sun); gl.uniform1f(UP.uSunSize, sv('sunSize'));
  gl.uniform3fv(UP.uSkyZen, SKY.zen); gl.uniform3fv(UP.uSkyHor, SKY.hor); gl.uniform3fv(UP.uSunGlowC, SKY.glow); if (typeof maxPost === 'function') maxPost(gl, UP, VP); if (typeof aoPost === 'function') aoPost(gl, UP); gl.uniform1f(UP.uCloud, Math.max(WX.cloud, (WX.storm || 0) * .85)); if (UP.uStorm) gl.uniform1f(UP.uStorm, WX.storm || 0); if (UP.uFlashL) gl.uniform1f(UP.uFlashL, typeof FLASH !== 'undefined' ? FLASH : 0); if (UP.uBolt) { const B = typeof STORM !== 'undefined' && STORM.glow; gl.uniform4f(UP.uBolt, B ? B.d[0] : 0, B ? B.d[1] : 1, B ? B.d[2] : 0, B ? B.i : 0); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.tS); gl.uniform1i(UP.uShadow, 2); gl.uniformMatrix4fv(UP.uLVP, false, SHADOW.lvp || ID); gl.uniform1f(UP.uShadowOn, SHADOW.on ? 1 : 0);
  { const B = TRUCK.body, cab = S.camMode === 'cab' && !DRIVE.plane && !DRIVE.hoe && !TRUCK.bike && V.len(V.sub(CAM.pos, B.x)) < 1.6, Wn = [[[1.188, 1.346, -.92], [0, 0, 1], [-.6, .8, 0], [1.82, .58, 0]], [[-.1, 1.35, -.99], [1, 0, 0], [0, 1, 0], [1.05, .52, .67]], [[.95, 1.35, .99], [-1, 0, 0], [0, 1, 0], [1.05, .52, -.67]]];
    gl.uniform1f(UP.uCab, cab ? 1 : 0); if (cab) { const o = [], u = [], v = [], s = []; for (const [O, A, Bv, Sz] of Wn) { o.push(...B.toW(V.sub(O, B.com))); u.push(...B.dirW(A)); v.push(...B.dirW(Bv)); s.push(...Sz); }
      gl.uniform3fv(UP.uWO, o); gl.uniform3fv(UP.uWU, u); gl.uniform3fv(UP.uWV, v); gl.uniform3fv(UP.uWS, s); }
    gl.uniform1f(UP.uGlassRain, (TRUCK.wet || 0) * Math.min(1.5, .35 + WX.rain * .65) * sv('glassDrops')); gl.uniform1f(UP.uSpd, TRUCK.speed); gl.uniform1f(UP.uRunT, TIME);
    gl.uniform4f(UP.uWipe, WIPE.P, 1.95, WIPE.on ? 1 : 0, WIPE.t); mudBind(gl, UP); }
  gl.uniform1f(UP.uShadowDark, (S.shadowDark ?? 70) / 100); if (UP.uSunShade) gl.uniform1f(UP.uSunShade, RACE.sunShade ? 1 : 0); if (UP.uShSoft) gl.uniform1f(UP.uShSoft, RACE.shadowSoft / R.SH); gl.uniform1f(UP.uSBias, SHADOW.bias || .001); gl.activeTexture(gl.TEXTURE0);
  gl.uniform4fv(UP.uBloom, L.bloom); gl.uniform4fv(UP.uBloomC, L.bloomC); gl.uniform1i(UP.uNB, L.nb);
  gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* people fading out: light their own layer the same way, then lay it over the picture, see-through by how far each has faded */
  if (FPV.fadeL && FPV.fadeL.length && R.pFadeC) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.fL3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tA2); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.tD2); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fPost); gl.useProgram(R.pFadeC.p); const Uc = R.pFadeC.U, n = Math.min(8, FPV.fadeL.length), bx = new Float32Array(32), ff = new Float32Array(8);
    FPV.fadeL.slice(0, n).forEach((e, i) => { bx.set(e.b, i * 4); ff[i] = e.f; });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tL3); gl.uniform1i(Uc.uL3, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.tA2); gl.uniform1i(Uc.uA2, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.tD2); gl.uniform1i(Uc.uD2, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.tD); gl.uniform1i(Uc.uD, 3); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4fv(Uc.uBox, bx); gl.uniform1fv(Uc.uF, ff); gl.uniform1i(Uc.uNF, n); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }
  /* ---- rain, dust, mud, splashes (depth-tested against the scene) ---- */
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fPart); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const rainN = Math.round(2200 * Math.min(4, WX.rain)); const pixRain = (S.rainStyle || 'Pixel') === 'Pixel' && R.pRainPx;
  if (rainN > 0 && pixRain) { gl.useProgram(R.pRainPx.p); const Ur = R.pRainPx.U; gl.uniformMatrix4fv(Ur.uVP, false, VP); gl.uniform3fv(Ur.uCam, CAM.pos); gl.uniform1f(Ur.uTime, TIME); gl.uniform3f(Ur.uWind, 2.5 * WX.wind, 0, 1.2 * WX.wind); gl.uniform1f(Ur.uBox, 34); gl.uniform2f(Ur.uRes, W, H);
    if (typeof WH !== 'undefined') { gl.uniform4f(Ur.uRoof, WH.x0 - .4, WH.z0 - .4, WH.x1 + .4, WH.z1 + .4); gl.uniform1f(Ur.uRoofY, WH.y + WH.H + 1.6); if (Ur.uRoof2) { const H2 = typeof HM !== 'undefined' && HM.roof; if (H2) { gl.uniform4f(Ur.uRoof2, H2[0], H2[1], H2[2], H2[3]); gl.uniform1f(Ur.uRoofY2, H2[4]); } else gl.uniform1f(Ur.uRoofY2, -1e9); } } else gl.uniform1f(Ur.uRoofY, -1e9);
    gl.uniform1f(Ur.uRainLit, sv('rainLit')); gl.uniform1f(Ur.uRainBase, 1); setLightUniforms(Ur, L); gl.drawArrays(gl.LINES, 0, Math.round(rainN * 1.6) * 2); }
  if (pixRain && R.pDrip && (WX.rain > .02 || (TRUCK.wet || 0) > .3)) { const E = typeof STR !== 'undefined' && STR.drips ? STR.drips.map(d => [d, Math.hypot(d[0] - CAM.pos[0], (d[2] + d[3]) / 2 - CAM.pos[2])]).sort((a, b) => a[1] - b[1]).slice(0, 16).filter(p => p[1] < 40).map(p => p[0]) : [];
    const Ud = R.pDrip.U, ef = new Float32Array(64); E.forEach((d, i) => ef.set(d, i * 4)); gl.useProgram(R.pDrip.p); gl.uniformMatrix4fv(Ud.uVP, false, VP); gl.uniform3fv(Ud.uCam, CAM.pos); gl.uniform1f(Ud.uTime, TIME);
    gl.uniform1f(Ud.uGy, groundH(CAM.pos[0], CAM.pos[2]) - (typeof STR !== 'undefined' && inStreet(CAM.pos[0], CAM.pos[2]) ? 0 : 0)); gl.uniform1i(Ud.uNE, E.length); gl.uniform4fv(Ud.uEdge, ef); const NS = typeof HM !== 'undefined' && HM.on && inHome(CAM.pos[0], CAM.pos[2]) ? 0 : Math.round(400 * Math.min(2, WX.rain)); gl.uniform1f(Ud.uNS, NS); gl.uniform1f(Ud.uRain, Math.min(1, WX.rain * 2));
    setLightUniforms(Ud, L); gl.drawArrays(gl.POINTS, 0, NS + (E.length ? 90 : 0)); }
  if (rainN > 0 && !pixRain) { gl.useProgram(R.pRain.p); const Ur = R.pRain.U; gl.uniformMatrix4fv(Ur.uVP, false, VP); gl.uniform3fv(Ur.uCam, CAM.pos); gl.uniform1f(Ur.uTime, TIME);
    gl.uniform3f(Ur.uWind, 2.5 * WX.wind, 0, 1.2 * WX.wind); gl.uniform1f(Ur.uLen, 1); gl.uniform1f(Ur.uBox, 34); if (Ur.uRoof) { if (typeof WH !== 'undefined') { gl.uniform4f(Ur.uRoof, WH.x0 - .4, WH.z0 - .4, WH.x1 + .4, WH.z1 + .4); gl.uniform1f(Ur.uRoofY, WH.y + WH.H + 1.6); if (Ur.uRoof2) { const H2 = typeof HM !== 'undefined' && HM.roof; if (H2) { gl.uniform4f(Ur.uRoof2, H2[0], H2[1], H2[2], H2[3]); gl.uniform1f(Ur.uRoofY2, H2[4]); } else gl.uniform1f(Ur.uRoofY2, -1e9); } } else gl.uniform1f(Ur.uRoofY, -1e9); } gl.uniform1f(Ur.uRainLit, .55 * sv('rainLit')); gl.uniform1f(Ur.uRainBase, .08 + SKY.day * .12 + FLASH * .5); setLightUniforms(Ur, L);
    gl.drawArrays(gl.LINES, 0, rainN * 2); }
  if (sv('dust') > 0) { gl.useProgram(R.pDust.p); const Ud = R.pDust.U; gl.uniformMatrix4fv(Ud.uVP, false, VP); gl.uniform3fv(Ud.uCam, CAM.pos); gl.uniform1f(Ud.uTime, TIME); gl.uniform1f(Ud.uBox, 26); gl.uniform1f(Ud.uDust, .9 * Math.min(1.4, sv('dust'))); setLightUniforms(Ud, L); gl.drawArrays(gl.POINTS, 0, Math.round(2500 * Math.max(1, sv('dust')))); }
  if (sv('dustFine') > 0 && R.pDustF) { gl.useProgram(R.pDustF.p); const Uf = R.pDustF.U; gl.uniformMatrix4fv(Uf.uVP, false, VP); gl.uniform3fv(Uf.uCam, CAM.pos); gl.uniform1f(Uf.uTime, TIME); gl.uniform1f(Uf.uBox, 14); gl.uniform1f(Uf.uDust, Math.min(2, sv('dustFine'))); setLightUniforms(Uf, L); gl.drawArrays(gl.POINTS, 0, Math.round(24000 * Math.min(2.5, sv('dustFine')))); }
  if (S.dustMotesOn === true && sv('dustMotes') > 0 && R.pMotes) { gl.useProgram(R.pMotes.p); const Um = R.pMotes.U; gl.uniformMatrix4fv(Um.uVP, false, VP); gl.uniform3fv(Um.uCam, CAM.pos); gl.uniform1f(Um.uTime, TIME); gl.uniform1f(Um.uBox, 18); gl.uniform1f(Um.uPx, H); gl.uniform1f(Um.uDust, Math.min(2, sv('dustMotes'))); setLightUniforms(Um, L); gl.drawArrays(gl.POINTS, 0, Math.round(500 * Math.min(4, sv('dustMotes')))); }
  if (R.pFire && typeof whFires === 'function') { const F = whFires(); if (F.length) { gl.useProgram(R.pFire.p); const Uf = R.pFire.U; gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniformMatrix4fv(Uf.uVP, false, VP); gl.uniform3fv(Uf.uCam, CAM.pos); gl.uniform1f(Uf.uTime, TIME); gl.uniform1f(Uf.uPx, H); gl.uniform3f(Uf.uWind, 2.5 * WX.wind, 0, 1.2 * WX.wind);
      const a = new Float32Array(32); F.forEach((p, i) => a.set([p[0], p[1], p[2], 1], i * 4)); gl.uniform4fv(Uf.uFire, a); gl.uniform1i(Uf.uNF, F.length); gl.drawArrays(gl.POINTS, 0, F.length * 300); } }
  if (typeof splashDraw === 'function') try { splashDraw(gl, VP); } catch (e) { console.warn('splash', e); }
  if (typeof stormDrawGL === 'function') try { stormDrawGL(gl, VP); } catch (e) { console.warn('bolt', e); }
  gl.disable(gl.BLEND);
  /* mud, splashes and the contact debug dots */
  let n = PART.n; const dbg = S.showContacts ? CONTACTS.slice(0, 400) : [];
  const pp = new Float32Array((n + dbg.length) * 3), pc = new Uint8Array((n + dbg.length) * 4); pp.set(PART.p.subarray(0, n * 3)); pc.set(PART.col.subarray(0, n * 4));
  dbg.forEach((c, i) => { pp.set(c.p, (n + i) * 3); pc.set([255, 40, 200, 0], (n + i) * 4); }); n += dbg.length;
  if (n) { gl.useProgram(R.pPart.p); const Up = R.pPart.U; gl.uniformMatrix4fv(Up.uVP, false, VP); gl.uniform3fv(Up.uCam, CAM.pos); setLightUniforms(Up, L);
    gl.bindVertexArray(R.partVao); gl.bindBuffer(gl.ARRAY_BUFFER, R.partPos); gl.bufferData(gl.ARRAY_BUFFER, pp, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, R.partCol); gl.bufferData(gl.ARRAY_BUFFER, pc, gl.DYNAMIC_DRAW);
    if (S.showContacts) gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.POINTS, 0, n); }
  gl.depthMask(true); gl.bindVertexArray(null);
  /* ---- up to the screen with hard pixel edges ---- */
  let outFB = R.fPost; const SV = REPLAY.on && STUDIO.view, lb = SV ? (SV.dof ? SV.dofAmt : 0) : sv('lensBlur'); if (lb > .01 && R.pDof) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.fDof); gl.disable(gl.DEPTH_TEST); gl.useProgram(R.pDof.p); const Ud = R.pDof.U;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tL); gl.uniform1i(Ud.uL, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.tD); gl.uniform1i(Ud.uD, 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(Ud.uRes, W, H); gl.uniform1f(Ud.uNear, near); gl.uniform1f(Ud.uFar, far); gl.uniform1f(Ud.uFocus, SV ? Math.max(1, SV.focus) : Math.max(1.5, V.len(V.sub(CAM.at, CAM.pos)))); gl.uniform1f(Ud.uAmt, lb); gl.uniform1f(Ud.uDep, SV ? clamp(.45 * Math.pow(SV.fov / 40, 2), .004, 1.2) : .45 * sv('lensFocus') * clamp(CAM.zoom || 1, .3, 4)); gl.uniform1i(Ud.uTaps, SV ? STUDIO.dofQ : 40);
    gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); outFB = R.fDof; }
  /* motion blur in the studio: the picture smeared along how far the camera moved while its shutter was open */
  if (REPLAY.on && STUDIO.view && STUDIO.prevView && STUDIO.view.blur && R.pMblur) { const pv = STUDIO.prevView, PV = M4.mul(P, M4.look(pv.pos, V.add(pv.pos, V.mul(pv.f, 10)), pv.up)), src = outFB === R.fDof ? R.tL2 : R.tL, dst = outFB === R.fDof ? R.fPost : R.fDof;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.disable(gl.DEPTH_TEST); gl.useProgram(R.pMblur.p); const Um = R.pMblur.U; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(Um.uL, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.tD); gl.uniform1i(Um.uD, 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(Um.uIVP, false, M4.inv(VP)); gl.uniformMatrix4fv(Um.uPVP, false, PV); gl.uniform1f(Um.uAmt, STUDIO.view.blurAmt); gl.uniform2f(Um.uRes, W, H);
    const sj = STUDIO.view.mount >= 0 ? STUDIO.view.mount : STUDIO.view.subject; if (sj >= 0) { const a = carPose(sj, REPLAY.t), b = carPose(sj, REPLAY.t - (STUDIO.blurEx || .01)); gl.uniformMatrix4fv(Um.uCarInv, false, M4.inv(M4.trs(a.o, a.q))); gl.uniformMatrix4fv(Um.uCarPrev, false, M4.trs(b.o, b.q)); gl.uniform3f(Um.uCarH, 3.1, 2.4, 1.25); } else gl.uniform3f(Um.uCarH, 0, 0, 0);
    gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); outFB = dst; }
  /* cars alone, chunkier: the 'Cars: pixel size' slider */
  if ((S.carPix ?? 1) > 0 && R.pVPix) { const src = outFB === R.fDof ? R.tL2 : R.tL, dst = outFB === R.fDof ? R.fPost : R.fDof; gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.disable(gl.DEPTH_TEST); gl.useProgram(R.pVPix.p); const Uv = R.pVPix.U;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(Uv.uL, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.tA); gl.uniform1i(Uv.uA, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, R.tD); gl.uniform1i(Uv.uD, 2); gl.activeTexture(gl.TEXTURE0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.tA2); gl.uniform1i(Uv.uA2, 3); gl.uniform1i(Uv.uHasF, FPV.fadeL && FPV.fadeL.length ? 1 : 0); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(Uv.uT, mercTexel()); gl.uniform1f(Uv.uPW, 2 * Math.tan(CAM.fov * Math.PI / 360) / H); gl.uniform1f(Uv.uNear, near); gl.uniform1f(Uv.uFar, far); gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); outFB = dst; }
  gl.disable(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, outFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const sc = Math.min(cw / W, ch / H), dw = Math.round(W * sc), dh = Math.round(H * sc), ox = (cw - dw) >> 1, oy = (ch - dh) >> 1;
  gl.blitFramebuffer(0, 0, W, H, ox, oy, ox + dw, oy + dh, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  /* letterbox: black bars top and bottom, like a film */
  const lbx = +(S.letterbox || 0); if (lbx > 0) { const bh = Math.round(dh * .2 * Math.min(1, lbx / 100)); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.scissor(0, 0, cw, oy + bh); gl.clear(gl.COLOR_BUFFER_BIT); gl.scissor(0, oy + dh - bh, cw, ch - (oy + dh - bh)); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); } }
/* ---------- shadows: a depth picture of the world from the sun (or moon), used only to darken what it cannot see ---------- */
const SHADOW = { on: false, lvp: null, bias: .001, half: 46 };
function renderShadows() {
  if (typeof HELL !== 'undefined' && HELL) { SHADOW.on=false; return; }
  if (typeof maxShadowRes === 'function') maxShadowRes(); const gl = R.gl, kc = SKY.keyC, strength = kc[0] + kc[1] + kc[2];
  const RS = RACE.shadows === true;   /* the racing game's shadows: only the trucks and the course's own things cast them, onto everything */
  SHADOW.on = S.shadows !== false && (S.lite !== true || RS) && strength > (S.gfxMax ? .006 : .015) && SKY.key[1] > (S.gfxMax ? .008 : .03);   /* MAX keeps the long shadows right down to sundown */ if (!SHADOW.on) return;
  const K = SKY.key, half = SHADOW.half = S.gfxMax && RS ? 85 : 46, B = TRUCK.body, camF = V.sub(CAM.at, CAM.pos), fl = Math.hypot(camF[0], camF[2]) || 1;
  let ctr = V.add(camFocus().mp, [camF[0] / fl * 14, 0, camF[2] / fl * 14]);
  /* in a replay the shadows go where the camera is looking: centred on the truck nearest the middle of the picture (a long lens far away still gets them) */
  if (typeof REPLAY !== 'undefined' && REPLAY.on) { const f = V.norm(camF); let best = null, bs = 1e9; for (const T of [TRUCK].concat(typeof AIS !== 'undefined' ? AIS : [])) { if (!T.body) continue; const d = V.sub(T.body.x, CAM.pos), along = V.dot(d, f); if (along < 2) continue; const off = V.len(V.sub(d, V.mul(f, along))) / along; if (off < bs) { bs = off; best = T.body.x; } } if (best && bs < .5) ctr = best.slice(); }
  const up = Math.abs(K[1]) > .97 ? [1, 0, 0] : [0, 1, 0]; let view = M4.look(V.add(ctr, V.mul(K, 200)), ctr, up);
  /* snap to whole texels so the shadow edges don't crawl as you drive */
  const tex = 2 * half / R.SH, c = M4.xform(view, ctr); view[12] -= c[0] - Math.round(c[0] / tex) * tex; view[13] -= c[1] - Math.round(c[1] / tex) * tex;
  const lvp = M4.mul(M4.ortho(-half, half, -half, half, 50, 400), view); SHADOW.lvp = lvp; SHADOW.bias = .0004 + .0012 * (1 - Math.min(1, K[1] * 1.4));
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fS); gl.viewport(0, 0, R.SH, R.SH); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], P = R.pDepth; gl.useProgram(P.p); gl.uniformMatrix4fv(P.U.uVP, false, lvp);
  const draw = (m, M) => { if (!m) return; gl.uniformMatrix4fv(P.U.uM, false, M); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.it, 0); };
  if (RS) { const m = MESH.rally; if (m && m.chunks) { gl.uniformMatrix4fv(P.U.uM, false, ID); gl.bindVertexArray(m.vao); for (const c of m.chunks) if (Math.abs(c.x - ctr[0]) < half + c.r && Math.abs(c.z - ctr[2]) < half + c.r) gl.drawElements(gl.TRIANGLES, c.n, m.it, c.off); } if (MESH.brg) draw(MESH.brg, ID); if (MESH.loop) draw(MESH.loop, ID); if (typeof brkDraw === 'function') brkDraw(draw); if (MESH.moonx && MESH.moonx.tris !== 0) draw(MESH.moonx, ID); if (MESH.hellx && MESH.hellx.tris !== 0) draw(MESH.hellx, ID); }
  else { draw(MESH.ground, ID); draw(MESH.places, ID); draw(MESH.lot, ID); draw(MESH.clutter, ID); draw(MESH.hill, ID); draw(MESH.rally, ID); if (MESH.brg) draw(MESH.brg, ID); } if (MESH.wh) draw(MESH.wh, ID); if (MESH.street) draw(MESH.street, ID); if (MESH.north) draw(MESH.north, ID); if (MESH.whL) draw(MESH.whL, ID); drawPlaneShadow(draw); if (DIG.mesh) draw(DIG.mesh, ID); hoeParts(draw, () => {});
  for (const p of PEOPLE) { const pp = personParts(p); if (pp) for (const part of pp) draw(MESH.person[part.m], part.M); }
  for (const c of CARGO) if (Math.abs(c.body.x[0] - ctr[0]) < half + 5 && Math.abs(c.body.x[2] - ctr[2]) < half + 5) draw(c.mesh || MESH.cargo[c.type], M4.trs(c.body.x, c.body.q, c.size));
  if (TRAILER.body) { const Bt = TRAILER.body, cf = TRAILER.cfg, ws = cf.wheelR / TRUCK_BASE.wheelR; draw(MESH.trailer, M4.trs(Bt.toW([0, -cf.deckY, 0]), Bt.q)); for (const w of TRAILER.wheels) if (w.hub) draw(MESH.truck.wheel, M4.trs(w.hub, Bt.q, [ws, ws, ws])); }
  if (typeof maxShadowExtra === 'function') maxShadowExtra(gl, P, draw, ctr, half, ID); aiShadow(draw); if (typeof mercShadow === 'function') mercShadow(draw); if (TRUCK.bike && typeof bikeMeshes === 'function') draw(bikeMeshes().body, M4.trs(truckModelPos(), B.q)); else draw(MESH.truck.body, M4.trs(truckModelPos(), B.q)); if (!TRUCK.bike && (S.stakeSides ?? true) && MESH.stakes) draw(MESH.stakes, M4.trs(truckModelPos(), B.q)); const ws = sv('wheelSize'); for (const w of TRUCK.wheels) if (w.hub) draw(MESH.truck.wheel, M4.trs(w.hub, B.q, [ws, ws, ws * sv('wheelWidth')]));
  if (CAB_INTERIOR_SHADOW) CAB_INTERIOR_SHADOW(draw);
  /* trees near the shadow area */
  if (!MESH.trees) { gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null); return; }
  const PI = R.pDepthInst; gl.useProgram(PI.p); gl.uniformMatrix4fv(PI.U.uVP, false, lvp); const bk = {};
  for (const T of TREES) { if (Math.abs(T.x - ctr[0]) > half + 12 || Math.abs(T.z - ctr[2]) > half + 12) continue; const k = T.kind + T.tpl; (bk[k] = bk[k] || { T, a: [], b: [] }); bk[k].a.push(T.x, T.y, T.z, T.s); bk[k].b.push(T.yaw, T.lean[0], T.lean[1], 0); }
  for (const k in bk) { const m = MESH.trees.kinds[bk[k].T.kind][bk[k].T.tpl][0]; R.setInst(m, new Float32Array(bk[k].a), new Float32Array(bk[k].b)); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.it, 0, m.inst); }
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null); }
let CAB_INTERIOR_SHADOW = null;

/* ---------- wipers ---------- */
const WIPE = { t: 0, P: 1.6, on: false, last: 0, wash: 0 };
/* the washer: two little jets from the hood squirting up the glass */
function washerSpray(dt) { const B = TRUCK.body; if (WIPE.wash < 1.2) return; TRUCK.wet = Math.max(TRUCK.wet || 0, .55);
  for (let k = 0; k < 90 * dt; k++) for (const z of [-.3, .3]) { const lp = [1.26, 1.36, z], wp = B.toW(V.sub(lp, B.com)), d = B.dirW(V.norm([-.55 + Math.random() * .1, 1, (Math.random() - .5) * .4]));
    emit(wp, V.add(B.velAt(wp), V.mul(d, 3.2 + Math.random())), [190, 215, 235, 255], .35); } }
function updateWipers(dt) { const mode = S.wiperMode || 'auto', need = WX.rain > .04 || (TRUCK.wet || 0) > .5 || (typeof MUD !== 'undefined' && MUD.cover > .025);
  if (WIPE.wash > 0) { WIPE.wash -= dt; washerSpray(dt); }
  WIPE.on = mode === 'on' || (mode === 'auto' && need) || WIPE.wash > 0; WIPE.P = 2.4 / sv('wiperSpeed') / (mode === 'auto' ? (.7 + Math.min(1, WX.rain) * .6) : 1.1);
  WIPE.t += dt; if (WIPE.on && S.camMode === 'cab') { const ph = (WIPE.t % WIPE.P) / WIPE.P, k = Math.floor(WIPE.t / (WIPE.P / 2)); if (k !== WIPE.last) { WIPE.last = k; auNoiseHit(1800, 4, .12, .02 * sv('vol'), 'bandpass'); } } }

/* ---------- time of day and the sky ---------- */
const CLOCK = { t: +(S.timeOfDay ?? 21.5), shown: 0, saved: 0 };
const SKY = { day: 0, sun: [0, -1, 0], moon: [0, 1, 0], key: [0, 1, 0], keyC: [0, 0, 0], amb: [.15, .17, .23], rimC: [.7, .75, .85], rimK: 1, zen: [0, 0, 0], hor: [0, 0, 0], glow: [0, 0, 0], fogC: [.055, .065, .09], lampsOn: 1, el: -30 };
const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function updateClock(dt) { if (S.timeRun !== false && !S.pause) CLOCK.t = (CLOCK.t + dt * 24 / (60 * Math.max(.2, S.dayLength ?? 20))) % 24;
  CLOCK.shown += dt; if (CLOCK.shown > .5) { CLOCK.shown = 0; S.timeOfDay = Math.round(CLOCK.t * 4) / 4; if (UI.inputs.timeOfDay) UI.inputs.timeOfDay(S.timeOfDay); }
  CLOCK.saved += dt; if (CLOCK.saved > 10) { CLOCK.saved = 0; store.set('orchardSettings', S); } }
function updateSky() { const h = CLOCK.t, az0 = (S.moonAz ?? 200) * Math.PI / 180, D = Math.PI / 180;
  const saz0 = (S.sunAz ?? S.moonAz ?? 200) * Math.PI / 180, pin = S.sunPin === true;
  /* the sun can be pinned anywhere in the sky (Time and weather · 'Place the sun'): to test how a low sun lands on the buildings */
  const sEl = pin ? (+(S.sunPinEl ?? 6)) * D : 62 * Math.sin((h - 6) / 24 * 2 * Math.PI) * D, sAz = pin ? (+(S.sunPinAz ?? 290)) * D : saz0 - Math.PI / 2 + (h - 6) / 12 * Math.PI;   /* the sun's own heading: it sets at sunAz + 90 */
  const mEl = Math.max(4, S.moonEl ?? 14) * Math.sin((h - 18) / 24 * 2 * Math.PI) * D, mAz = az0 + Math.PI / 2 + (h - 18) / 12 * Math.PI;
  const dir = (el, az) => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
  SKY.sun = dir(sEl, sAz); SKY.moon = dir(mEl, mAz); SKY.el = sEl / D;
  const e = SKY.el, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, oc = clamp(Math.max(WX.cloud, (WX.storm || 0) * .9), 0, 1);
  const day = ss(-6, 10, e), dusk = clamp(1 - Math.abs(e - 2) / 13, 0, 1) * (1 - oc * .6); SKY.day = day; SKY.lampsOn = ss(10, -3, e);
  const sunCol = mixv([1, .52, .28], [1, .97, .9], ss(2, 28, e)), sunUp = ss(-2, 6, e);
  if (e > -2) { SKY.key = SKY.sun; SKY.keyC = sunCol.map(v => v * .62 * sv('sunBright') * sunUp * (1 - .85 * oc)); SKY.rimC = sunCol.map(v => v * (.55 + .45 * dusk)); SKY.rimK = .35 + .9 * (1 - Math.min(1, e / 35)); }
  else { SKY.key = SKY.moon; const mu = ss(-2, 5, mEl / D); SKY.keyC = [.5, .56, .72].map(v => v * .16 * sv('moonBright') * mu * (1 - .6 * oc)); SKY.rimC = [.7, .75, .85]; SKY.rimK = 1; }
  const ambN = .2 / sv('darkness') * (.6 + .4 * sv('moonBright')) * (1 - .25 * oc), nightAmb = [.75, .85, 1.15].map(v => v * ambN);
  const dayAmb = mixv([.42, .46, .54], [.6, .61, .63], oc), duskAmb = [.42, .32, .36];
  SKY.amb = mixv(nightAmb, mixv(dayAmb, duskAmb, dusk * .8), day).map(v => v * (1 - .4 * clamp(WX.fog - 1, 0, 2) * day * 0));
  SKY.zen = mixv([.2, .4, .76], [.24, .22, .44], dusk * .7); SKY.hor = mixv([.62, .74, .86], [1, .56, .32], dusk);
  SKY.glow = [1, .58, .28].map(v => v * dusk * 1.1 * (1 - oc * .5)).map((v, i) => v + [1, .95, .8][i] * .25 * day * (1 - oc));
  const fl = .55 + .45 * sv('moonBright') * sv('fogDist'), fogN = [.055 * fl, .065 * fl, .09 * fl], fogD = mixv(mixv([.62, .7, .78], [.86, .6, .46], dusk), [.58, .6, .62], oc);
  SKY.fogC = mixv(fogN, fogD.map(v => v * (.85 + .15 * sv('fogDist'))), day); }
function lightsOn() { return S.autoLights !== false ? (typeof HELL !== 'undefined' && HELL) || SKY.el < 5 || WX.fog > 2.5 || WX.rain > 1.6 : !!S.lights; }

/* ---------- weather patterns ---------- */
const WX = { rain: 1, fog: 1, cloud: .6, wind: 1, lightning: false, name: '', t: 0, target: null };
/* buttons in the top-right corner: change the weather with one click, and show / hide the AI's driving data */
function quickButtons() { let w = document.getElementById('quickbtns'); if (!w) { w = document.createElement('div'); w.id = 'quickbtns'; w.style.cssText = 'position:fixed;right:10px;top:10px;z-index:7;display:flex;gap:6px';
    const mk = (id, fn) => { const b = document.createElement('button'); b.id = id; b.style.cssText = 'font:bold 12px ui-monospace,monospace;padding:5px 9px;background:rgba(14,16,16,.8);color:#f0e6cc;border:2px solid #8ad8e8;border-radius:4px;cursor:pointer'; b.onclick = e => { e.stopPropagation(); fn(); }; b.onpointerdown = b.onpointerup = e => e.stopPropagation(); w.append(b); return b; };
    mk('qbWeather', () => { const i = (PATTERNS.findIndex(p => p.name === S.quickWeather) + 1) % PATTERNS.length, P = PATTERNS[i]; setS('weatherAuto', false); setS('rainOn', P.rain > 0); if (P.rain > 0) setS('rain', Math.round(P.rain * 100)); setS('fog', Math.round(P.fog * 100)); setS('clouds', Math.round(P.cloud * 100)); setS('wind', Math.round(P.wind * 100)); setS('lightning', !!P.lightning); setS('quickWeather', P.name); say('Weather: ' + P.name.toLowerCase(), 1.2); });
    mk('qbAI', () => { setS('aiTele', !S.aiTele); say(S.aiTele ? 'AI data on (bottom left)' : 'AI data off', 1.2); });
    mk('qbPause', () => { setS('pause', !S.pause); }); mk('qbRestart', () => { setS('pause', false); RALLY.race && RALLY.race.spectate ? startAiPractice() : startRallyRace(); }); document.body.append(w); }
  document.getElementById('qbPause').textContent = S.pause ? '▶ Resume' : '❚❚ Pause'; const rs = document.getElementById('qbRestart'); rs.textContent = '↺ Restart race'; rs.style.display = RALLY.race ? '' : 'none';
  document.getElementById('qbWeather').textContent = '☁ ' + (S.weatherAuto ? 'Weather: auto' : 'Weather: ' + (S.quickWeather || (S.rainOn === false ? 'dry' : 'rain')));
  const ai = document.getElementById('qbAI'); ai.textContent = 'AI data: ' + (S.aiTele ? 'on' : 'off'); ai.style.display = ''; }
const PATTERNS = [{ name: 'Clear', rain: 0, fog: .35, cloud: .08, wind: .5 }, { name: 'Cloudy', rain: 0, fog: .7, cloud: .75, wind: 1 }, { name: 'Drizzle', rain: .4, fog: 1, cloud: .85, wind: .8 },
  { name: 'Rain', rain: 1, fog: 1.1, cloud: .92, wind: 1.2 }, { name: 'Storm', rain: 2.3, fog: 1.3, cloud: 1, wind: 2.5, lightning: true }, { name: 'Fog', rain: 0, fog: 3.4, cloud: .6, wind: .3 }];
function updateWeather(dt) { const on = S.rainOn !== false;
  if (S.weatherAuto) { WX.t -= dt; if (WX.t <= 0 || !WX.target) { const opts = PATTERNS.filter(p => p !== WX.target); WX.target = opts[Math.floor(Math.random() * opts.length)]; WX.t = Math.max(.5, S.weatherSpeed ?? 4) * 60 * (.6 + Math.random() * .8); if (WX.name) say('The weather turns: ' + WX.target.name.toLowerCase(), 2.5); WX.name = WX.target.name; }
    const T = WX.target, k = Math.min(1, dt / 25); WX.rain += ((on ? T.rain : 0) - WX.rain) * k; WX.fog += (T.fog - WX.fog) * k; WX.cloud += (T.cloud - WX.cloud) * k; WX.wind += (T.wind - WX.wind) * k; WX.lightning = !!T.lightning && WX.cloud > .9; }
  else { const k = Math.min(1, dt * 2); WX.rain += ((on ? sv('rain') : 0) - WX.rain) * k; WX.fog += (sv('fog') - WX.fog) * k; WX.cloud += (sv('clouds') - WX.cloud) * k; WX.wind += (sv('wind') - WX.wind) * k; WX.lightning = !!S.lightning; WX.name = '';
    if (WX.rain < .01 && !on) WX.rain = 0; }
  WX.storm = WX.storm || 0; { const tgt = S.weatherAuto !== false && WX.target ? (WX.target.lightning ? 1 : 0) : (+(S.stormClouds ?? 0)) / 100; WX.storm += (tgt - WX.storm) * Math.min(1, dt / (S.weatherAuto !== false ? 25 : .5)); } }

/* the lights this frame: headlights, the nearest lamps, the moon, the blooms */
const STRW = { v: 0 }, LAMPF = { n: 0 };
function lightsForFrame(VP, W, H) { const L = { hlp: [], hld: [], hlc: [], hls: [], lp: [], lc: [], bloom: new Float32Array(32), bloomC: new Float32Array(32), nb: 0 };
  const B = TRUCK.body, lift = truckLift(), aim = .07 * sv('hlAim'), fw = B.dirW([1, 0, 0]), up = B.dirW([0, 1, 0]), dir = V.norm(V.sub(fw, V.mul(up, aim)));
  const reach = 30 * sv('hlLength'), wide = .2 * sv('hlWidth'), cIn = Math.cos(wide * .55), cOut = Math.cos(wide * 1.25);
  const addBloom = (p, size, a, col, toCam) => { if (L.nb >= 8 || a <= .01) return; const c = M4.xform(VP, p); if (c[3] <= 0 || Math.abs(c[0]) > 1.2 || Math.abs(c[1]) > 1.2) return; const d = V.len(V.sub(p, CAM.pos));
    L.bloom.set([c[0] * .5 + .5, c[1] * .5 + .5, Math.max(.6, size * H / 216 * 60 / Math.max(2, d)), a], L.nb * 4); L.bloomC.set([col[0], col[1], col[2], d], L.nb * 4); L.nb++; };
  if (lightsOn()) for (const s of [-1, 1]) { const p = B.toW(V.sub([2.66, 1.0, s * .76], B.com)); L.hlp.push(p); L.hld.push(dir); L.hlc.push([1, .95, .82, 1.2 * sv('hlStrength')]); L.hls.push([reach, cIn, cOut, 0]);
    const toCam = V.norm(V.sub(CAM.pos, p)), face = Math.max(0, V.dot(toCam, dir)); addBloom(p, .5, (.25 + face * face * 1.4) * sv('hlStrength'), [1, .95, .8], toCam); }
  /* the nearest other racer's beams, when there's room */
  if (typeof AIS !== 'undefined' && AIS.length && aiLightsOn() && L.hlp.length <= 2) { const A = AIS.slice().sort((a, b) => V.len(V.sub(a.body.x, CAM.pos)) - V.len(V.sub(b.body.x, CAM.pos)))[0], AB = A.body, afw = AB.dirW([1, 0, 0]), aup = AB.dirW([0, 1, 0]), ad = V.norm(V.sub(afw, V.mul(aup, aim)));
    for (const s of [-1, 1]) { const p = AB.toW(V.sub([2.66, 1.0, s * .76], AB.com)); L.hlp.push(p); L.hld.push(ad); L.hlc.push([1, .95, .82, 1.2 * sv('hlStrength')]); L.hls.push([reach, cIn, cOut, 0]);
      const toCam = V.norm(V.sub(CAM.pos, p)), face = Math.max(0, V.dot(toCam, ad)); addBloom(p, .5, (.25 + face * face * 1.4) * sv('hlStrength'), [1, .95, .8], toCam); } }
  /* tail lights, brighter when braking */
  const tb = (TRUCK.brake > .05 ? 1 : 0) + (lightsOn() ? .35 : 0); if (tb > 0) for (const s of [-1, 1]) { const p = B.toW(V.sub([-2.7, 1.0, s * .93], B.com)); L.lp.push([...p, 1.6 * tb]); L.lc.push([1, .12, .08, .25 * tb]); const toCam = V.norm(V.sub(CAM.pos, p)); if (V.dot(toCam, fw) < 0) addBloom(p, .25, .5 * tb, [1, .15, .1]); }
  /* muzzle flashes */
  for (const f of ZOMB.flashes.slice(0, 4)) { L.lp.push([...f.p, 9]); L.lc.push([1, .8, .45, 2.6]); addBloom(f.p, .3, 1.4, [1, .85, .5]); }
  /* lamps by the buildings, nearest first */
  /* lights with a "near" radius (signs, lit windows, sconces) are only a glow from far off; inside that radius they fade up into real
     light. Every light is ranked by distance (important ones count as nearer) and the ones close to losing their slot fade out first,
     so nothing pops when one light hands its slot to another. */
  const slots = Math.max(4, Math.min(40, Math.round(+(S.lampSlots ?? 32)))) - L.lp.length, cand = [];   /* how many lamps light the world at once: more = they stay lit further away */
  /* in daylight the street's own lamps, signs and neon go dark (unless 'Street lights on in daylight' is ticked): the light is the sun's, not yellow and red pools. Lamps indoors stay as they are */
  const dayOff = S.lampsDay === true ? 0 : (t => t * t * (3 - 2 * t))(Math.max(0, Math.min(1, (SKY.day - .04) / .3))),   /* signs and neon ease out as the sun comes up, gone by early morning */ lampK = l => !l.always ? 1 : (dayOff > 0 && !(typeof inWH === 'function' && inWH(l.p[0], l.p[2])) && !(typeof CLUB !== 'undefined' && CLUB.on && l.p[0] > 395 && l.p[0] < 406 && l.p[2] > CLUB.z0 && l.p[2] < CLUB.z1) ? 1 - dayOff : (typeof CLUB !== 'undefined' && CLUB.on && l.p[0] > 395 && l.p[0] < 406 && l.p[2] > CLUB.z0 && l.p[2] < CLUB.z1 && typeof clubOpen === 'function' && !clubOpen() ? .08 : 1));   /* the club's coloured lights are off when it's closed */
  for (const l of LAMPS) { if (l.always && (l.k ?? 1) * lampK(l) < .02) continue; if (!l.always && l.near && SKY.lampsOn < .02) continue; const d = V.len(V.sub(l.p, CAM.pos)); if (l.near && d > l.near) continue;
    cand.push({ l, d, w: d / (l.pri || 1), f: l.near ? 1 - Math.max(0, Math.min(1, (d - l.near * .6) / (l.near * .4))) : 1 }); }
  cand.sort((a, b) => a.w - b.w); const cut = cand.length > slots ? cand[slots].w : 1e9, near = cand.slice(0, Math.max(0, slots));
  for (const n of near) n.f *= Math.max(0, Math.min(1, (cut - n.w) / 8));   /* the farthest ones fade out over 8 m, not 3 */
  /* and a light that has just come into the set eases up over a moment instead of switching on */
  LAMPF.n++; const ldt = Math.min(.1, Math.max(0, RTIME - (LAMPF.t ?? RTIME))); LAMPF.t = RTIME;
  for (const n of near) { const l = n.l; if (l._seen !== LAMPF.n - 1) l._f = 0; l._seen = LAMPF.n; l._f = n.f < l._f ? n.f : l._f + (n.f - l._f) * Math.min(1, ldt * 3); n.f = l._f; }
  for (const { l, f } of near) { L.lp.push([...l.p, l.r]); const on = (l.always ? (l.k ?? 1) * lampK(l) : SKY.lampsOn) * f; L.lc.push([...l.col, l.s * sv('lampBright') * on]); if (l.bloom && on > .1) addBloom(l.p, .35, .8 * sv('lampBright') * on, l.always ? l.col : [1, .85, .55]); }
  /* the job target pulses */
  if (JOB.cur) { const P = PLACES.find(p => p.id === (JOB.cur.loaded ? JOB.cur.to : JOB.cur.from)); L.target = P; }
  /* the sun or moon: its direction on screen, for the rim light */
  L.moon = SKY.moon; const kd = SKY.key;
  const mv = CAM.view, vx = mv[0] * kd[0] + mv[4] * kd[1] + mv[8] * kd[2], vy = mv[1] * kd[0] + mv[5] * kd[1] + mv[9] * kd[2], vz = mv[2] * kd[0] + mv[6] * kd[1] + mv[10] * kd[2];
  const l2 = Math.hypot(vx, vy) || 1; L.moon2 = [vx / l2, vy / l2]; L.rimK = .45 + .55 * Math.max(0, -vz) + .15 * Math.max(0, vy);
  L.amb = (SKY.amb[0] + SKY.amb[1] + SKY.amb[2]) / 3; L.moonGlow = .9 * sv('moonBright') * (SKY.moon[1] > -.05 ? 1 : 0);
  return L; }
function setLightUniforms(U, L) { const gl = R.gl, f = (a, n, w) => { const o = new Float32Array(n * w); a.slice(0, n).forEach((v, i) => o.set(v, i * w)); return o; };
  gl.uniform3fv(U.uHLp, f(L.hlp, 4, 3)); gl.uniform3fv(U.uHLd, f(L.hld, 4, 3)); gl.uniform4fv(U.uHLc, f(L.hlc, 4, 4)); gl.uniform4fv(U.uHLs, f(L.hls, 4, 4)); gl.uniform1i(U.uNHL, L.hlp.length);
  if (U.uLSat) gl.uniform1f(U.uLSat, sv('lightSat')); if (U.uWH && typeof WH !== 'undefined') { gl.uniform4f(U.uWH, WH.x0, WH.z0, WH.x1, WH.z1); gl.uniform4f(U.uWHd, WH.door[0], WH.door[1], WH.z0, WH.y + WH.H); if (U.uWH2) gl.uniform4f(U.uWH2, WH.y, WH.y + WH.H + 1.6, (CAM.pos[0] > WH.x0 && CAM.pos[0] < WH.x1 && CAM.pos[2] > WH.z0 && CAM.pos[2] < WH.z1) ? 1 : 0, WH.on ? 1 : 0); } if (U.uHY0) gl.uniform1f(U.uHY0, typeof HM !== 'undefined' && HM.on ? HM.y0 : -1e4); if (U.uWell && typeof HM !== 'undefined' && HM.on) gl.uniform4f(U.uWell, 419 + 4.8, HM.z0 + .2, 419 + 8.8, HM.z0 + 4.6); if (U.uInA) { if (typeof HM !== 'undefined' && HM.on) { gl.uniform4f(U.uInA, 419.05, HM.z0 + .05, 427.95, HM.z1 - .05); gl.uniform1f(U.uInAY, HM.y0 + 12.75); } else gl.uniform1f(U.uInAY, -1e9);
    if (typeof CLUB !== 'undefined' && CLUB.on) { gl.uniform4f(U.uInB, 396.1, CLUB.z0 + .1, 404.9, CLUB.z1 - .1); gl.uniform1f(U.uInBY, CLUB.y0 + 3.05); } else gl.uniform1f(U.uInBY, -1e9); } gl.uniform4fv(U.uLp, f(L.lp, 40, 4)); gl.uniform4fv(U.uLc, f(L.lc, 40, 4)); gl.uniform1i(U.uNL, L.lp.length); gl.uniform3fv(U.uMoon, L.moon); gl.uniform1f(U.uMoonGlow, L.moonGlow); gl.uniform1f(U.uAmb, L.amb); }

/* ---------- the HUD ---------- */
function hud(dt) { const T = TRUCK, kmh = Math.abs(T.speed) * 3.6;
  /* the camera's angle, bottom right: 0 = level, counting up as it looks down (negative looking up) */
  { let el = document.getElementById('camang'); if (!el) { el = document.createElement('div'); el.id = 'camang'; el.style.cssText = 'position:absolute;right:10px;bottom:10px;color:#e8dcc0;text-shadow:0 1px 2px #000;pointer-events:none;font-size:13px;text-align:right;z-index:5'; const hd = document.getElementById('hud'); if (hd) el.style.fontFamily = getComputedStyle(hd).fontFamily; document.body.appendChild(el); }
    if (CAM.pos && CAM.at) { const dx = CAM.at[0] - CAM.pos[0], dy = CAM.at[1] - CAM.pos[1], dz = CAM.at[2] - CAM.pos[2], ang = -Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
      el.innerHTML = `Camera ${ang >= 0 ? '↓' : '↑'} ${Math.abs(ang).toFixed(0)}°<br><span style="opacity:.6">0° = level · ${ang >= 0 ? 'looking down' : 'looking up'}</span>`; } }
  const hh = Math.floor(CLOCK.t), mm = Math.floor((CLOCK.t - hh) * 60); document.getElementById('hud').innerHTML = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${WX.name ? ' · ' + WX.name : ''} · ${kmh.toFixed(0)} km/h · ${T.park ? 'P' : T.reverse ? 'R' : T.gear}${T.manual ? ' (manual)' : ''} · ${S.driveMode}${T.lockF ? ' · front locked' : ''}${T.lockR ? ' · rear locked' : ''}${TRAILER.hitched ? ' · trailer' : ''}<br>` +
    `<span style="opacity:.6">${Math.round(T.rpm)} rpm · ${FPS.toFixed(0)} fps · ${keyName('panel')}: panel · ${keyName('map')}: map · click a box to change it</span>`;
  const j = document.getElementById('job'); const job = JOB.cur;
  if (job) { const P = PLACES.find(p => p.id === (job.loaded ? job.to : job.from)), t = TRUCK.body.x, dx = P.at[0] - t[0], dz = P.at[1] - t[2], d = Math.hypot(dx, dz);
    const camF = V.sub(CAM.at, CAM.pos), ang = Math.atan2(dx, -dz) - Math.atan2(camF[0], -camF[2]);
    j.innerHTML = `${job.loaded ? 'Deliver to' : 'Pick up at'} <b>${P.name}</b> · ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}<br><svg id="arrow" viewBox="-16 -16 32 32"><g transform="rotate(${ang * 180 / Math.PI})"><path d="M0 -15 L9 4 L3 2 L3 13 L-3 13 L-3 2 L-9 4 Z" fill="#ffcf6a" stroke="#1a1408" stroke-width="1.5" stroke-linejoin="round"/></g></svg>`; }
  else j.innerHTML = '';
  if (MSG_T > 0) { MSG_T -= dt; if (MSG_T <= 0) document.getElementById('msg').style.display = 'none'; }
  if (BOXPANEL && SELECTED) { const c = SELECTED; BOXPANEL.info.innerHTML = `Weight ${c.kg} kg · ${c.state === 'bed' ? 'in the bed' : c.state === 'trailer' ? 'in the trailer' : 'on the ground'} · damage ${Math.round(c.damage)}%${c.damage >= 100 ? ' (broken)' : ''}`; }
  /* weights over the boxes */
  const tags = document.getElementById('tags'); if (S.showWeights) { let h = ''; const rc = R.canvas.getBoundingClientRect(); for (const c of CARGO) { const p = M4.xform(CAM.vp, V.add(c.body.x, [0, c.size[1] / 2 + .15, 0])); if (p[3] <= 0 || Math.abs(p[0]) > 1 || Math.abs(p[1]) > 1) continue; if (V.len(V.sub(c.body.x, CAM.pos)) > 40) continue;
      h += `<div style="left:${(p[0] * .5 + .5) * rc.width}px;top:${(.5 - p[1] * .5) * rc.height}px">${c.kg} kg</div>`; } tags.innerHTML = h; } else if (tags.innerHTML) tags.innerHTML = ''; }

// Cache a top-down map of exposed lava. Each texel covers one ground cell.
// The shader samples the gaps on four sides of a shelf to light its edges.
const fleetPose=new Float32Array(16*9);
function fleetLighting(){
  const lag=PHYS.aiLag||0;
  AIS.forEach((A,i)=>{
    A.cabSlot=-1;
    if(i>=16 || A.special || A.bike) return;
    const B=A.body;
    if(camSeenDist(V.len(V.sub(B.x,CAM.pos)))>55) return;
    A.cabSlot=i+1;
    fleetPose.set(V.add(B.toW(V.sub([2.45,1.04,0],B.com)),V.mul(B.v,lag)),9*i);
    fleetPose.set(B.dirW([1,0,0]),9*i+3);
    fleetPose.set(B.dirW([0,0,1]),9*i+6);
  });
}
function lightScene(gl,U) {
  if(AIS.length) gl.uniform3fv(U.uFleet,fleetPose);
  const hell = typeof HELL !== 'undefined' && HELL;
  const az = rtMap().name === 'Arizona';
  gl.uniform1f(U.uGolden,az ? 1 : 0);
  gl.uniform1f(U.uFire,hell ? 1 : 0);
  gl.uniform1f(U.uGoldenRim,sv('rim')*(S.gfxMax?1.22:.8)*(hell?1:SKY.day));
  const B=TRUCK.body;
  gl.uniform3fv(U.uNose,B.toW(V.sub([2.45,1.04,0],B.com)));
  gl.uniform3fv(U.uDrive,B.dirW([1,0,0]));
  gl.uniform3fv(U.uSide,B.dirW([0,0,1]));
  if(!hell) { gl.uniform1i(U.uLavaMask,0); return; }
  gl.activeTexture(gl.TEXTURE12);
  {
    const y=hellLavaY(), N=MAP.n;
    if(!R.lavaMask || R.lavaY!==y || R.lavaGround!==MESH.ground){
      R.lavaMask ||= gl.createTexture();
      const data=new Uint8Array(N*N);
      for(let j=0;j<N;j++) for(let i=0;i<N;i++)
        data[j*N+i]=groundH((i+.5)*MAP.cell-MAP.half,(j+.5)*MAP.cell-MAP.half)<y?255:0;
      gl.bindTexture(gl.TEXTURE_2D,R.lavaMask);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,N,N,0,gl.RED,gl.UNSIGNED_BYTE,data);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      R.lavaY=y; R.lavaGround=MESH.ground;
    }
    gl.bindTexture(gl.TEXTURE_2D,R.lavaMask);
    gl.uniform2f(U.uFireMap,MAP.size,y);

  }
  gl.uniform1i(U.uLavaMask,12);
  gl.activeTexture(gl.TEXTURE0);
}
