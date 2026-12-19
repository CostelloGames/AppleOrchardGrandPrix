/* ===== race recording and replay =====
   Every frame of a race, the state of every truck is written down: where it is and how it is turned, its speed, its four wheels (hub, roll, steer,
   ground contact and type, slip), the steering, throttle and brake, its progress round the course, its finish, and the hardest knock it took.
   That is the simulation's state, not pictures: afterwards the whole race is put back together from it, at any moment, forwards or backwards,
   without running the physics again. A finished recording is never changed. */
const RF = 50, RW = 8;   /* floats per truck per frame; per wheel */
/* RF layout: 0-2 position (centre of mass), 3-6 rotation, 7-9 velocity, 10 steering (-1..1), 11 throttle, 12 brake, 13 speed, 14 progress (m), 15 lap,
   16 finish time (0 = still racing), 17 hardest impact this frame (m/s), 18..49 four wheels × [hub x y z, roll, steer, contact+ground (0 = in the air), slip, vertical speed] */
const REC = { cur: null, last: null, n: 0 };
const REPLAY = { on: false, rec: null, t: 0, speed: 1, playing: true, loop: false, sdt: 0, saved: null, _i: 0 };

function recNew() { const R = RALLY.race, cars = [{ name: R && R.spectate ? 'You (parked)' : 'You', skin: rtSkinOf(true, 0), me: true }];
  AIS.forEach((A, k) => cars.push({ name: A.name || 'Truck ' + (k + 2), skin: rtSkinOf(false, k) }));
  for (const c of cars) c.who = (RT_SKINS[c.skin] || {}).who || '';
  return { id: 'r' + Date.now().toString(36) + (REC.n++), race: R, T0: TIME, frames: [], cars, n: cars.length,
    head: { course: RALLY.course ? RALLY.course.id : '', courseName: RALLY.course ? RALLY.course.name : '', dir: rallyDir(), map: +(S.raceMap ?? 0), body: S.raceBody || 'block', skin: +(S.raceSkin ?? 0), laps: R ? R.laps : 0, com: truckCom(), date: new Date().toISOString() } }; }
function recCars() { return [TRUCK, ...AIS]; }
function recSample(rec) { const t = TIME - rec.T0, F = rec.frames; if (F.length && t <= F[F.length - 1][0] + 1e-5) return;
  const list = recCars(); if (list.length !== rec.n) return;   /* the field changed (a truck dropped out): stop adding */
  const R = RALLY.race, a = new Float32Array(1 + rec.n * RF); a[0] = t;
  const imp = new Map(); for (const im of PHYS.impacts || []) for (const B of [im.A, im.B]) if (B) imp.set(B, Math.max(imp.get(B) || 0, im.v));
  list.forEach((T, k) => { const B = T.body, o = 1 + k * RF; if (!B) return; a.set(B.x, o); a.set(B.q, o + 3); a.set(B.v, o + 7);
    const fr = T.wheels.filter(w => w.front), st = fr.length ? fr.reduce((s, w) => s + (w.steer || 0), 0) / fr.length : 0; a[o + 10] = clamp(st / .55, -1, 1);
    a[o + 11] = T.throttle || 0; a[o + 12] = T.brake || 0; const f = B.dirW([1, 0, 0]); a[o + 13] = B.v[0] * f[0] + B.v[1] * f[1] + B.v[2] * f[2];
    if (k === 0) { a[o + 14] = R ? R.prog : 0; a[o + 15] = R ? R.lap : 0; a[o + 16] = R && R.st === 'done' && !R.spectate ? R.finishClock || 0 : 0; }
    else { a[o + 14] = T.prog || 0; a[o + 15] = T.lap || 0; a[o + 16] = T.done ? T.finish || 1 : 0; }
    a[o + 17] = imp.get(B) || 0;
    T.wheels.slice(0, 4).forEach((w, j) => { const p = o + 18 + j * RW, h = w.hub || B.x; a[p] = h[0]; a[p + 1] = h[1]; a[p + 2] = h[2]; a[p + 3] = w.ang || 0; a[p + 4] = w.steer || 0;
      a[p + 5] = w.contact ? 1 + (w.gt || 0) : 0; a[p + 6] = w.slip || 0; a[p + 7] = w.vy || 0; }); });
  F.push(a); }
function recDur(rec) { const F = rec.frames; return F.length ? F[F.length - 1][0] : 0; }
/* the frame pair around time t, and how far between them */
function recAt(rec, t) { const F = rec.frames, N = F.length; if (!N) return null; if (t <= F[0][0]) return [0, 0, 0]; if (t >= F[N - 1][0]) return [N - 1, N - 1, 0];
  let lo = 0, hi = N - 1; const g = rec._g; if (g !== undefined && g < N - 1 && F[g][0] <= t && F[g + 1][0] > t) lo = g, hi = g + 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m][0] <= t) lo = m; else hi = m; } rec._g = lo; const t0 = F[lo][0], t1 = F[hi][0]; return [lo, hi, t1 > t0 ? (t - t0) / (t1 - t0) : 0]; }
const nlerpQ = (a, b, u) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; return Q.norm([a[0] + (b[0] * s - a[0]) * u, a[1] + (b[1] * s - a[1]) * u, a[2] + (b[2] * s - a[2]) * u, a[3] + (b[3] * s - a[3]) * u]); };
const lerpA = (a, b, u) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * u; };
/* one truck at time t: position, rotation, velocity and the rest, interpolated */
function recCar(rec, k, t) { const r = recAt(rec, t); if (!r) return null; const [i, j, u] = r, A = rec.frames[i], B = rec.frames[j], o = 1 + k * RF, L = n => A[o + n] + (B[o + n] - A[o + n]) * u;
  const near = u < .5 ? A : B; return { p: [L(0), L(1), L(2)], q: nlerpQ([A[o + 3], A[o + 4], A[o + 5], A[o + 6]], [B[o + 3], B[o + 4], B[o + 5], B[o + 6]], u), v: [L(7), L(8), L(9)], steer: L(10), thr: L(11), brk: L(12), spd: L(13), prog: L(14), lap: near[o + 15], fin: near[o + 16], imp: Math.max(A[o + 17], B[o + 17]),
    wheels: [0, 1, 2, 3].map(j2 => { const p = o + 18 + j2 * RW; return { hub: [L(p - o), L(p - o + 1), L(p - o + 2)], ang: lerpA(A[p + 3], B[p + 3], u), steer: L(p - o + 4), cg: near[p + 5], slip: L(p - o + 6), vy: L(p - o + 7) }; }) }; }
/* the model's origin (on the ground under the middle of the wheelbase) from the centre of mass */
function recOrigin(rec, c) { return V.sub(c.p, Q.rot(c.q, rec.head.com || truckCom())); }
/* race order at time t: finished first by finish time, then by progress */
function recStandings(rec, t) { const r = recAt(rec, t); if (!r) return []; const F = rec.frames[r[0]], out = [];
  for (let k = 0; k < rec.n; k++) { const o = 1 + k * RF; if (rec.cars[k].me && rec.race && rec.race.spectate) continue; out.push({ k, prog: F[o + 14], fin: F[o + 16] }); }
  out.sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog); return out.map(e => e.k); }

/* ---- recording while racing: started with each race, closed when it ends ---- */
function recTick() { if (REPLAY.on) return; const R = RALLY.race;
  if (R && (!REC.cur || REC.cur.race !== R)) { recClose(); if (S.raceRecord !== false) REC.cur = recNew(); }
  if (!R && REC.cur) recClose();
  if (REC.cur && !S.pause) recSample(REC.cur); }
function recClose() { const r = REC.cur; REC.cur = null; if (r && r.frames.length > 30) { r.race = null; Object.freeze(r.frames); REC.last = r; } }
{ const o = rallyTick; rallyTick = function (dt) { if (REPLAY.on) return; o(dt); try { recTick(); } catch (e) { console.warn('recording', e); } }; }

/* ---- playback: the live trucks are set to the recorded state; the physics is held while the replay runs ---- */
function replayPuppet(k) { const B = new Body(TRUCK_BASE.mass, TRUCK_BASE.dims); B.com = truckCom(); B.ghostT = 0;
  const A = { body: B, wheels: [], name: '', n: k, liv: 0, throttle: 0, speed: 0, prog: 0, lap: 1, done: false, puppet: true };
  for (const [ix, ax] of TRUCK_BASE.wheelX.entries()) for (const s of [1, -1]) A.wheels.push({ ax: ix, front: ix === 0, side: s, x: ax, z: s * TRUCK_BASE.track, w: 0, ang: 0, contact: false, slip: 0, gt: 0, steer: 0, mud: 0, hub: [0, 0, 0] });
  return A; }
function replayApply(rec, t) { const list = [TRUCK, ...AIS];
  for (let k = 0; k < rec.n && k < list.length; k++) { const T = list[k], c = recCar(rec, k, t); if (!c) continue; const B = T.body; B.x = c.p; B.q = c.q; B.v = c.v; B.w = [0, 0, 0];
    T.speed = c.spd; T.throttle = c.thr; T.brake = c.brk; T.steer = c.steer * .55;
    c.wheels.forEach((w, j) => { const W = T.wheels[j]; if (!W) return; W.hub = w.hub; W.ang = w.ang; W.steer = w.steer; W.contact = w.cg > 0; W.gt = w.cg > 0 ? Math.round(w.cg - 1) : 0; W.slip = w.slip; W.vy = w.vy; }); } }
function replayStart(rec) { rec = rec || (REC.cur && REC.cur.frames.length > 30 ? Object.assign({}, REC.cur, { frames: Object.freeze(REC.cur.frames.slice()), ej: (REC.cur.ej || []).slice(), race: null, id: REC.cur.id + 'p' }) : REC.last);
  if (!rec || !rec.frames.length) { say('No race recorded yet: race first, then open the replay.', 3); return false; }
  if (REPLAY.on) replayStop();
  const B = TRUCK.body, keep = { ghostT: B.ghostT || 0, x: B.x.slice(), q: B.q.slice(), v: B.v.slice(), w: B.w.slice(), wheels: TRUCK.wheels.map(w => ({ hub: w.hub && w.hub.slice(), ang: w.ang, steer: w.steer, contact: w.contact, gt: w.gt, slip: w.slip, vy: w.vy })),
    ais: AIS.slice(), TIME, pause: S.pause, cam: S.camMode, skin: S.raceSkin, body: S.raceBody, map: S.raceMap, aiLag: PHYS.aiLag, speed: TRUCK.speed, steer: TRUCK.steer, course: RALLY.course && RALLY.course.id, menu: typeof MENU !== 'undefined' && MENU.open };
  REPLAY.saved = keep; REPLAY.rec = rec; REPLAY.on = true; REPLAY.t = 0; REPLAY.playing = true; REPLAY.speed = 1;
  const h = rec.head; if (h.course && RALLY.course && RALLY.course.id !== h.course) { rallyUse(h.course); }
  S.raceSkin = h.skin; S.raceBody = h.body; S.raceMap = h.map; SV_CACHE = Object.create(null);
  AIS.length = 0; for (let k = 1; k < rec.n; k++) { const A = replayPuppet(k - 1); A.name = rec.cars[k].name; AIS.push(A); }
  B.ghostT = 0;   /* no see-through 'just put back on the road' fade in the replay (its timer is frozen while the replay runs) */
  S.pause = true; if (S.camMode === 'cab') S.camMode = 'chase'; PHYS.aiLag = 0; CAM.force = null;
  if (typeof MENU !== 'undefined' && MENU.open && MENU.el) MENU.el.style.display = 'none';
  document.body.classList.add('replaying'); replayApply(rec, 0); if (typeof studioOpen === 'function') studioOpen(rec); return true; }
function replayStop() { if (!REPLAY.on) return; const k = REPLAY.saved, B = TRUCK.body; REPLAY.on = false; REPLAY.rec = null;
  B.x = k.x; B.q = k.q; B.v = k.v; B.w = k.w; B.ghostT = k.ghostT; TRUCK.wheels.forEach((w, j) => Object.assign(w, k.wheels[j])); TRUCK.speed = k.speed; TRUCK.steer = k.steer;
  AIS.length = 0; for (const A of k.ais) AIS.push(A); TIME = k.TIME; S.pause = k.pause; S.camMode = k.cam; S.raceSkin = k.skin; S.raceBody = k.body; S.raceMap = k.map; PHYS.aiLag = k.aiLag; SV_CACHE = Object.create(null);
  if (k.course && RALLY.course && RALLY.course.id !== k.course) rallyUse(k.course);
  document.body.classList.remove('replaying'); if (typeof studioClose === 'function') studioClose(); if (k.menu && typeof MENU !== 'undefined' && MENU.el) MENU.el.style.display = ''; }
/* each frame: move the playhead, then put every truck where it was */
function replayTick(dt) { const R = REPLAY, rec = R.rec, D = recDur(rec);
  if (R.playing) { R.t += dt * R.speed * (typeof studioRate === 'function' ? studioRate(dt) : 1); if (R.t > D) { if (R.loop) R.t = 0; else { R.t = D; R.playing = false; } } if (R.t < 0) { if (R.loop) R.t = D; else { R.t = 0; R.playing = false; } } }
  R.sdt = R.playing && R.speed > 0 ? Math.min(.05, dt * R.speed) : 0; replayApply(rec, R.t); TIME = rec.T0 + R.t; }
{ const o = controls; controls = function (dt) { if (REPLAY.on) return; return o(dt); }; }
{ const o = updateCamera; updateCamera = function (dt) { if (!REPLAY.on) return o(dt); replayTick(dt); if (typeof studioFrame === 'function') studioFrame(dt); else o(dt); }; }

/* ---- saving and loading recordings: a small binary file (header + every frame), gzipped where the browser can ---- */
async function recToBlob(rec) { const head = JSON.stringify({ v: 1, id: rec.id, n: rec.n, cars: rec.cars, head: rec.head, T0: rec.T0, nf: rec.frames.length, rf: RF, ej: (rec.ej || []).map(e => ({ k: e.k, t0: e.t0, p0: e.p0, v0: e.v0, skin: e.skin, pas: e.pas ? 1 : 0, end: e.end, dead: e.dead ? 1 : 0, ws: e.ws })) }), hb = new TextEncoder().encode(head), L = 1 + rec.n * RF;
  const body = new Float32Array(rec.frames.length * L); rec.frames.forEach((f, i) => body.set(f, i * L)); const pre = new Uint32Array([0x52474f41, hb.length]);
  let blob = new Blob([pre, hb, body.buffer]); if (typeof CompressionStream !== 'undefined') blob = await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob(); return blob; }
async function recFromBuffer(buf) { let u8 = new Uint8Array(buf); if (u8[0] === 0x1f && u8[1] === 0x8b) u8 = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const dv = new DataView(u8.buffer, u8.byteOffset); if (dv.getUint32(0, true) !== 0x52474f41) throw new Error('not an Apple Orchard race file');
  const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hl))), L = 1 + h.n * h.rf, off = 8 + hl, all = new Float32Array(u8.slice(off, off + h.nf * L * 4).buffer), frames = [];
  for (let i = 0; i < h.nf; i++) frames.push(all.subarray(i * L, (i + 1) * L)); Object.freeze(frames); return { id: h.id, n: h.n, cars: h.cars, head: h.head, T0: h.T0, frames, race: null, ej: h.ej || [] }; }
/* inside the Claude artifact viewer a file is handed over through its downloads service; elsewhere a plain download link */
async function downloadBlob(blob, name) { try { if (window.claude && window.claude.use) { const d = await window.claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return; } } } catch (e) { if (e && /declin|cancel/i.test(e.message || e.code || '')) return; }
  downloadLink(blob, name); }
function downloadLink(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
function pickFile(accept) { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); }); }
/* a few saved races and projects kept in the browser, where it allows */
const IDB = { db: null, open() { if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { try { const r = indexedDB.open('orchardStudio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('races'); r.result.createObjectStore('projects'); }; r.onsuccess = () => res(this.db = r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
  async put(st, k, v) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction(st, 'readwrite'); tx.objectStore(st).put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
  async get(st, k) { const db = await this.open(); return new Promise((res, rej) => { const r = db.transaction(st).objectStore(st).get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async keys(st) { const db = await this.open(); return new Promise((res, rej) => { const r = db.transaction(st).objectStore(st).getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async del(st, k) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction(st, 'readwrite'); tx.objectStore(st).delete(k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } };

/* questions asked inside the page (the Claude viewer blocks the browser's own pop-up boxes): askText gives the typed text or null, askYes true or false */
function askBox(msg, def, withText) { return new Promise(res => { const bg = document.createElement('div'); bg.id = 'askbox'; bg.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:15px ui-monospace,Menlo,monospace;color:#f2ead8';
  const bx = document.createElement('div'); bx.style.cssText = 'background:#14171d;border:2px solid #ffe24a;border-radius:10px;padding:16px;min-width:min(420px,90vw);display:flex;flex-direction:column;gap:10px'; bg.append(bx);
  const t = document.createElement('div'); t.textContent = msg; bx.append(t); let inp = null;
  if (withText) { inp = document.createElement('input'); inp.type = 'text'; inp.value = def || ''; inp.style.cssText = 'font:inherit;padding:6px 8px;background:#1f242c;color:inherit;border:1px solid #888;border-radius:6px'; bx.append(inp); }
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end'; bx.append(row);
  const done = v => { bg.remove(); res(v); }, mk = (l, v, main) => { const b = document.createElement('button'); b.textContent = l; b.style.cssText = 'font:inherit;padding:6px 14px;border-radius:6px;cursor:pointer;border:1px solid #ffe24a;' + (main ? 'background:#ffe24a;color:#16130a' : 'background:transparent;color:inherit'); b.onclick = () => done(v()); row.append(b); return b; };
  mk('Cancel', () => withText ? null : false); const ok = mk(withText ? 'Save' : 'Yes', () => withText ? inp.value.trim() || null : true, true);
  bg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') done(withText ? null : false); }, true); bg.addEventListener('keyup', e => e.stopPropagation(), true);
  document.body.append(bg); setTimeout(() => (inp || ok).focus(), 30); if (inp) inp.select(); }); }
const askText = (msg, def) => askBox(msg, def, true), askYes = msg => askBox(msg, '', false);
