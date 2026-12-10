/* ---------- the film set in the warehouse: draw walls on the floor and they go up ----------
   On foot in the warehouse, B starts building. A tape mark sits on the floor in front of you. Space (or Enter) pins one end of a wall,
   walk, Space again and the wall goes up from there to where you stand (square to the room or at 45° unless you hold Shift; length in
   quarter-metres). T picks the piece: wall, doorway, window, half wall, or the ENTRANCE (his front door: once the set has one, his
   apartment door brings him onto the set through it, and walking out through it takes him back to the hallway). Z or Backspace takes the
   last piece down, X the piece nearest the mark, [ and ] set the wall height, Esc lets go of a line you've started. It's all saved. */
const SET = { on: false, a: null, walls: [], mesh: null, kind: 0, h: 3, cool: 0 };
const SET_KINDS = ['Wall', 'Doorway', 'Window', 'Half wall', 'Entrance', 'Tiled wall', 'Wallpaper wall'];
try { SET.walls = JSON.parse(localStorage.getItem('orchardSet') || '[]'); } catch (e) { SET.walls = []; }
const setSave = () => { try { localStorage.setItem('orchardSet', JSON.stringify(SET.walls)); } catch (e) {} setBuild(); };
const setInWH = m => m && typeof WH !== 'undefined' && m.x > WH.x0 && m.x < WH.x1 && m.z > WH.z0 && m.z < WH.z1 && (m.hy == null);
function setMark() { const m = FOOT.me, g = .25, x = SET.hover ? SET.hover[0] : m.x + Math.cos(m.dir) * 1.1, z = SET.hover ? SET.hover[1] : m.z + Math.sin(m.dir) * 1.1; let p = [Math.round(x / g) * g, Math.round(z / g) * g];
  if (SET.a && !SET.free && !(typeof SETP !== 'undefined' && SETP.tool === 'floors')) { const dx = p[0] - SET.a[0], dz = p[1] - SET.a[1], L = Math.round(Math.hypot(dx, dz) / g) * g, an = Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) * Math.PI / 4; p = [SET.a[0] + Math.cos(an) * L, SET.a[1] + Math.sin(an) * L]; }
  p[0] = Math.max(WH.x0 + .2, Math.min(WH.x1 - .2, p[0])); p[1] = Math.max(WH.z0 + .2, Math.min(WH.z1 - .2, p[1])); return p; }
/* each wall as boxes along it: [from, to] along the wall, [bottom, top] */
function setPieces(w) { const L = Math.hypot(w.x1 - w.x0, w.z1 - w.z0), h = w.h || 3, mid = L / 2, P = [];
  const gap = (gw, y0, y1) => { const a = Math.max(0, mid - gw / 2), b = Math.min(L, mid + gw / 2); if (a > .01) P.push([0, a, 0, h]); if (b < L - .01) P.push([b, L, 0, h]); if (y0 > .01) P.push([a, b, 0, y0]); if (y1 < h - .01) P.push([a, b, y1, h]); };
  if (w.k === 'Doorway' || w.k === 'Entrance') gap(Math.min(1, L - .1), 0, 2.15); else if (w.k === 'Window') gap(Math.min(1.4, L - .3), .9, 2.2); else P.push([0, L, 0, w.k === 'Half wall' ? 1.1 : h]);
  return { L, P }; }
function setBuild() { if (typeof STATIC_BOXES !== 'undefined') for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].set) STATIC_BOXES.splice(i, 1);
  if (typeof WH === 'undefined') return; const b = MB(), y = WH.y, t = .06;
  for (const w of SET.walls) { const { L, P } = setPieces(w); if (L < .05) continue; const ux = (w.x1 - w.x0) / L, uz = (w.z1 - w.z0) / L, yaw = Math.atan2(-uz, ux), c = Math.cos(yaw), s = Math.sin(yaw), rot = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    const ent = w.k === 'Entrance', face = ent ? [96, 70, 50] : w.k === 'Wallpaper wall' ? [150, 140, 104] : w.k === 'Tiled wall' ? [176, 170, 150] : [196, 190, 176];
    if (w.k === 'Tiled wall' || w.k === 'Wallpaper wall') { const R = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(Math.round(w.x0 * 31 + w.z0 * 17) + 3);
      for (const sd of [-1, 1]) { const off = sd * (t + .004);
        if (w.k === 'Tiled wall') { const ts = .15; for (let a = 0; a < L - .01; a += ts) for (let yy = 0; yy < 1.35; yy += ts) { const i = Math.round(a / ts) + Math.round(yy / ts), g = .8 + R() * .2, chip = R() < .04, dirt = yy < .3 ? .75 : 1;
            const cc = chip ? [130, 120, 100] : (i % 2 ? [70, 100, 150] : [220, 222, 212]).map(v => v * g * dirt); const ca = Math.min(a + ts, L); mbBox(b, [w.x0 + ux * (a + ca) / 2 - uz * off * 0, y + yy + ts / 2, w.z0 + uz * (a + ca) / 2], [(ca - a) / 2 - .004, ts / 2 - .004, .004], cc, 32, null, p => { const q = rot(p); return [q[0] + Math.sin(yaw) * off, q[1], q[2] + Math.cos(yaw) * off]; }); }
          mbBox(b, [w.x0 + ux * L / 2, y + 1.37, w.z0 + uz * L / 2], [L / 2, .02, .012], [190, 186, 170], 32, null, p => { const q = rot(p); return [q[0] + Math.sin(yaw) * off, q[1], q[2] + Math.cos(yaw) * off]; }); }
        else for (let a = 0; a < L - .01; a += .18) { const ca = Math.min(a + .09, L); mbBox(b, [w.x0 + ux * (a + ca) / 2, y + 1.5, w.z0 + uz * (a + ca) / 2], [(ca - a) / 2, 1.45, .003], [120, 112, 80].map(v => v * (.9 + R() * .12)), 32, null, p => { const q = rot(p); return [q[0] + Math.sin(yaw) * off, q[1], q[2] + Math.cos(yaw) * off]; }); } } }
    for (const [a, bb, y0, y1] of P) { const cx = w.x0 + ux * (a + bb) / 2, cz = w.z0 + uz * (a + bb) / 2, hl = (bb - a) / 2, hh = (y1 - y0) / 2;
      mbBox(b, [cx, y + (y0 + y1) / 2, cz], [hl, hh, t], face, 32, null, rot);                                                 /* the flat: painted plaster */
      if (y1 >= (w.h || 3) - .01 && !(w.k === 'Half wall')) mbBox(b, [cx, y + y1 + .015, cz], [hl, .015, t + .01], [150, 118, 78], 32, null, rot);   /* raw timber along the top: it's a set */
      STATIC_BOXES.push({ c: [cx, y + (y0 + y1) / 2, cz], h: [hl, hh, t], yaw, set: 1 }); }
    if (w.k === 'Half wall') mbBox(b, [w.x0 + ux * L / 2, y + 1.115, w.z0 + uz * L / 2], [L / 2, .015, t + .03], [150, 118, 78], 32, null, rot);
    if (ent) { const cx = w.x0 + ux * L / 2, cz = w.z0 + uz * L / 2; mbBox(b, [cx, y + .004, cz], [.5, .004, .35], [140, 30, 26], 45, null, rot); } }   /* a red mat at his front door */
  SET.mesh = SET.walls.length ? mbFinish(b) : null;
  if (!SET.tape) { const u = MB(); mbBox(u, [0, 0, 0], [.5, .5, .5], [255, 210, 40], 45); SET.tape = mbFinish(u); } }
/* drawing: the set, the tape line you're drawing and the mark */
function setDraw(gl, U, draw) { if (SET.mesh === null && SET.walls.length) setBuild(); if (SET.mesh) draw(SET.mesh, U, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  if (!SET.on || !FOOT.me || !SET.tape) return; const p = setMark(), y = WH.y + .012;
  draw(SET.tape, U, M4.trs([p[0], y, p[1]], Q.axis([0, 1, 0], 0), [.36, .02, .05])); draw(SET.tape, U, M4.trs([p[0], y, p[1]], Q.axis([0, 1, 0], 0), [.05, .02, .36]));
  if (SET.a) { const dx = p[0] - SET.a[0], dz = p[1] - SET.a[1], L = Math.hypot(dx, dz); if (L > .05) draw(SET.tape, U, M4.trs([(p[0] + SET.a[0]) / 2, y, (p[1] + SET.a[1]) / 2], Q.axis([0, 1, 0], Math.atan2(-dz, dx)), [L, .02, .06])); } }
{ const fd = fpsDraw; fpsDraw = function (gl, U, draw) { fd(gl, U, draw); try { setDraw(gl, U, draw); } catch (e) {} }; }
{ const ms = typeof mercShadow === 'function' ? mercShadow : null; mercShadow = function (draw) { if (ms) ms(draw); if (SET.mesh) draw(SET.mesh, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }; }
function setStatus() { const n = SET.walls.length; say('SET BUILDER · ' + SET_KINDS[SET.kind] + ' · height ' + SET.h.toFixed(2) + ' m · ' + n + ' piece' + (n === 1 ? '' : 's') + (SET.a ? ' · click to finish (keeps going from there), right-click or Esc to stop' : ' · click the floor to start a wall') + '<br><span style="opacity:.7">T piece · [ ] height · Z undo · X remove the one under the mouse · Shift any angle · WASD move · right-drag turn · wheel zoom · P props · F floors · 1 walls · B done</span>', 5); }
addEventListener('keydown', e => { if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || !DRIVE.foot || !FOOT.me) return; const c = e.code;
  if (c === 'KeyB') { if (!SET.on && !setInWH(FOOT.me)) { say('The set builder works in the warehouse', 1.5); return; } e.stopImmediatePropagation(); setMode(!SET.on); return; }
  if (!SET.on) return; SET.free = e.shiftKey;
  const take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (c === 'KeyV') { take(); setFpToggle(); return; }
  if ((c === 'Space' || c === 'Enter') && SET.fp) { const d = setDotAt(); if (d) SET.hover = d; }
  if (c === 'Space' || c === 'Enter') { take(); setPoint(false); }
  else if (c === 'Escape') { take(); SET.a = null; setStatus(); }
  else if (c === 'KeyT' && (typeof SETP === 'undefined' || SETP.tool === 'walls')) { take(); SET.kind = (SET.kind + (e.shiftKey ? SET_KINDS.length - 1 : 1)) % SET_KINDS.length; setStatus(); }
  else if ((c === 'BracketRight' || c === 'BracketLeft') && (typeof SETP === 'undefined' || SETP.tool === 'walls')) { take(); SET.h = Math.max(1, Math.min(8, SET.h + (c === 'BracketRight' ? .25 : -.25))); setStatus(); }
  else if ((c === 'KeyZ' || c === 'Backspace') && (typeof SETP === 'undefined' || SETP.tool === 'walls')) { take(); SET.walls.pop(); setSave(); setStatus(); }
  else if (c === 'KeyX' && (typeof SETP === 'undefined' || SETP.tool === 'walls')) { take(); const p = setMark(); let bi = -1, bd = 1.5; SET.walls.forEach((w, i) => { const dx = w.x1 - w.x0, dz = w.z1 - w.z0, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - w.x0) * dx + (p[1] - w.z0) * dz) / L2)), d = Math.hypot(w.x0 + dx * t - p[0], w.z0 + dz * t - p[1]); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) { SET.walls.splice(bi, 1); setSave(); } setStatus(); }
  else if (['KeyG', 'KeyN', 'KeyU', 'KeyL', 'KeyO', 'KeyQ', 'KeyE', 'KeyH', 'KeyJ', 'KeyC'].includes(c)) take(); }, true);
/* ---------- his apartment door leads onto the set, the set's entrance back out to the hallway ---------- */
function setEntrance() { const w = SET.walls.find(q => q.k === 'Entrance'); if (!w) return null; const L = Math.hypot(w.x1 - w.x0, w.z1 - w.z0) || 1, ux = (w.x1 - w.x0) / L, uz = (w.z1 - w.z0) / L, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
  let mx = 0, mz = 0, n = 0; for (const q of SET.walls) { mx += (q.x0 + q.x1) / 2; mz += (q.z0 + q.z1) / 2; n++; } const nx = -uz, nz = ux, inside = ((mx / n - cx) * nx + (mz / n - cz) * nz) >= 0 ? 1 : -1;
  return { cx, cz, nx: nx * inside, nz: nz * inside }; }
function setGoto() { const E = setEntrance(); if (!E) { if (typeof whGoto === 'function') whGoto(true); say(SET.walls.length ? 'No entrance yet: build one with T → Entrance' : 'The set is empty: B in the warehouse to start building', 2.5); return; }
  if (typeof whGoto === 'function' && !setInWH(FOOT.me)) whGoto(true); const m = FOOT.me; if (!m) return; m.x = E.cx + E.nx * 1.2; m.z = E.cz + E.nz * 1.2; m.hy = null; if (typeof HM !== 'undefined') HM.ref = null; m.dir = Math.atan2(E.nz, E.nx); FOOT.cy = null; SET.cool = 1.5; say('His apartment', 1.5); }
{ const fc = footControls; footControls = function (dt) { fc(dt); try { const m = FOOT.me; if (!m) return; SET.cool = Math.max(0, SET.cool - dt); if (SET.cool > 0 || SET.on) return; const E = setEntrance(); if (!E) return;
    /* in through his flat's front door (top floor, stepping into the living room) */
    if (typeof HM !== 'undefined' && HM.on && m.hy != null && Math.abs(m.hy - HMY(3)) < .3 && m.x - 419 < 4.4 && typeof inHome === 'function' && inHome(m.x, m.z) && S.setDoor !== false) { setGoto(); return; }
    /* and out through the set's entrance, back to the landing outside his door */
    if (setInWH(m) && Math.hypot(m.x - E.cx, m.z - E.cz) < .4) { if (typeof HM !== 'undefined' && HM.on) { m.x = HMX(5.1); m.z = HMZ(1.6); m.hy = HMY(3); HM.ref = m.hy; m.dir = 0; FOOT.cy = null; SET.cool = 1.5; say('The landing', 1.2); } } } catch (e) {} }; }
/* an empty stage: with 'Warehouse cleared for the set' on, nobody is in the warehouse but you and the people you call in yourself (number keys) */
{ const fm = footMate; footMate = function () { const n = FOOT.mates.length, r = fm.apply(this, arguments); for (let i = n; i < FOOT.mates.length; i++) FOOT.mates[i].called = true; return r; }; }
{ const fa = fpsAll; fpsAll = function () { const L = fa.apply(this, arguments); if (S.whEmpty === false || typeof inWH !== 'function') return L; const me = typeof FOOT !== 'undefined' ? FOOT.me : null;
  return L.filter(a => a === me || a.called || !inWH(a.x, a.z)); }; }

/* a point on the floor: the first starts a wall, the next finishes it (and, with the mouse, starts the next one from there) */
function setPoint(chain) { const p = setMark(); if (!SET.a) { SET.a = p; } else { if (Math.hypot(p[0] - SET.a[0], p[1] - SET.a[1]) > .2) {
      if (SET_KINDS[SET.kind] === 'Entrance') SET.walls = SET.walls.filter(w => w.k !== 'Entrance');   /* one front door */
      SET.walls.push({ x0: SET.a[0], z0: SET.a[1], x1: p[0], z1: p[1], k: SET_KINDS[SET.kind], h: SET.h }); setSave(); SET.a = chain ? p : null; } } setStatus(); }
/* ---------- the floating camera: the builder looks down on the warehouse; you click the floor ---------- */
function setMode(on) { SET.on = on; SET.a = null; SET.hover = null;
  if (on) { const m = FOOT.me; SET.cam = SET.cam || { x: m.x, z: m.z, d: 10, yaw: 0, pit: 1.0 }; if (!setInWHxz(SET.cam.x, SET.cam.z)) Object.assign(SET.cam, { x: m.x, z: m.z }); setCamApply(); setStatus(); }
  else { SET.fp = null; const dd = document.getElementById('setDot'); if (dd) dd.style.display = 'none'; delete CAM.force; say('Set builder off · your set is saved', 1.5); } }
const setInWHxz = (x, z) => typeof WH !== 'undefined' && x > WH.x0 - 2 && x < WH.x1 + 2 && z > WH.z0 - 2 && z < WH.z1 + 2;
function setCamApply() { const C = SET.cam, y = WH.y; C.d = Math.max(3, Math.min(45, C.d)); C.pit = Math.max(.25, Math.min(1.5, C.pit));
  const at = [C.x, y, C.z], pos = [C.x + Math.sin(C.yaw) * Math.cos(C.pit) * C.d, y + Math.sin(C.pit) * C.d, C.z + Math.cos(C.yaw) * Math.cos(C.pit) * C.d];
  pos[1] = Math.min(pos[1], y + WH.H - .7);                                     /* under the warehouse roof, always */
  pos[0] = Math.max(WH.x0 + .4, Math.min(WH.x1 - .4, pos[0])); pos[2] = Math.max(WH.z0 + .4, Math.min(WH.z1 - .4, pos[2]));   /* and inside its walls */
  CAM.force = { pos, at }; }
/* where the mouse points on the warehouse floor */
function setFloorAt(cx, cy) { const cv = document.getElementById('cv'), r = cv.getBoundingClientRect(), nx = (cx - r.left) / r.width * 2 - 1, ny = 1 - (cy - r.top) / r.height * 2;
  if (!CAM.vp) return null; const I = M4.inv(CAM.vp), un = (z) => { const q = M4.xform(I, [nx, ny, z]); return q; };
  const a = M4.xform(I, [nx, ny, -1]), b = M4.xform(I, [nx, ny, 1]); const A = a, Bp = b;   /* xform already divides by w */
  const dy = Bp[1] - A[1]; if (Math.abs(dy) < 1e-6) return null; const t = (WH.y - A[1]) / dy; if (t < 0) return null; return [A[0] + (Bp[0] - A[0]) * t, A[2] + (Bp[2] - A[2]) * t]; }
{ const onCv = e => SET.on && e.target && e.target.id === 'cv';
  let rd = null;
  addEventListener('pointerdown', e => { if (!onCv(e)) return; e.stopImmediatePropagation(); e.preventDefault(); audioStart && audioStart();
    if (e.button === 2) { rd = { x: e.clientX, y: e.clientY, moved: 0 }; return; } if (e.button === 1) { rd = { x: e.clientX, y: e.clientY, moved: 0, pan: true }; return; }
    SET.free = e.shiftKey; SET.hover = setFloorAt(e.clientX, e.clientY); if (SET.hook && SET.hook('down', e)) return; if (SET.hover) setPoint(true); }, true);
  addEventListener('pointermove', e => { if (!onCv(e)) return; e.stopImmediatePropagation(); SET.free = e.shiftKey; SET.hover = setFloorAt(e.clientX, e.clientY); if (SET.hook) SET.hook('move', e);
    if (rd) { const dx = e.clientX - rd.x, dy = e.clientY - rd.y; rd.moved += Math.abs(dx) + Math.abs(dy); rd.x = e.clientX; rd.y = e.clientY; const C = SET.cam;
      if (rd.pan) { const k = C.d * .002; C.x -= (Math.cos(C.yaw) * dx - Math.sin(C.yaw) * dy) * k; C.z -= (-Math.sin(C.yaw) * dx - Math.cos(C.yaw) * dy) * k; } else if (SET.fp) { SET.fp.yaw -= dx * .006; SET.fp.pit = Math.max(-1.3, Math.min(1.3, SET.fp.pit - dy * .004)); setFpApply(); return; } else { C.yaw -= dx * .006; C.pit += dy * .004; } if (!SET.fp) setCamApply(); } }, true);
  addEventListener('pointerup', e => { if (!onCv(e)) return; e.stopImmediatePropagation(); if (SET.hook) SET.hook('up', e); if (rd && !rd.pan && e.button === 2 && rd.moved < 6) { SET.a = null; setStatus(); } rd = null; }, true);
  addEventListener('contextmenu', e => { if (onCv(e)) e.preventDefault(); }, true);
  addEventListener('wheel', e => { if (!onCv(e)) return; e.stopImmediatePropagation(); e.preventDefault(); if (SET.fp) return; SET.cam.d *= e.deltaY > 0 ? 1.12 : .89; setCamApply(); }, { capture: true, passive: false }); }
/* while building, the arrows (or the controller's left stick) slide the camera over the floor; Q / E or the right stick turn it.
   W A S D are left free for the tools. V switches to first person: walk the set at eye height and put things where you look (Space puts
   it at the dot in the middle of the screen; the mouse still works too). */
const setPadAx = () => { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (!gp) return [0, 0, 0, 0]; const dz = v => Math.abs(v) < .15 ? 0 : (v - Math.sign(v) * .15) / .85; return [0, 1, 2, 3].map(i => dz(gp.axes[i] || 0)); };
{ const fc = footControls; footControls = function (dt) { if (!SET.on) return fc(dt); const [lx, ly, rx, ry] = setPadAx();
  const f = (KEYS.has('ArrowUp') ? 1 : 0) - (KEYS.has('ArrowDown') ? 1 : 0) - ly, r = (KEYS.has('ArrowRight') ? 1 : 0) - (KEYS.has('ArrowLeft') ? 1 : 0) + lx, turn = (KEYS.has('KeyE') ? 1 : 0) - (KEYS.has('KeyQ') ? 1 : 0);
  if (SET.fp) { const P = SET.fp, k = (KEYS.has('ShiftLeft') ? 3.2 : 1.5) * WALKK() / 5 * dt * 2.2;   /* walking pace (follows 'My walk speed') */
    P.yaw -= (turn + rx) * dt * 1.8; P.pit = Math.max(-1.3, Math.min(1.3, P.pit - ry * dt * 1.4));
    const nx = P.x + (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * k, nz = P.z + (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * k;
    if (!setBlocked(nx, P.z)) P.x = nx; if (!setBlocked(P.x, nz)) P.z = nz; setFpApply(); return; }
  const C = SET.cam, k = (KEYS.has('ShiftLeft') ? 18 : 8) * dt * Math.max(.5, C.d / 14);
  C.x += (-Math.sin(C.yaw) * f + Math.cos(C.yaw) * r) * k; C.z += (-Math.cos(C.yaw) * f - Math.sin(C.yaw) * r) * k;
  C.yaw += (turn + rx) * dt * 1.6; C.pit = Math.max(.25, Math.min(1.5, C.pit + ry * dt));
  C.x = Math.max(WH.x0 - 2, Math.min(WH.x1 + 2, C.x)); C.z = Math.max(WH.z0 - 2, Math.min(WH.z1 + 2, C.z)); setCamApply(); }; }
/* first person: walls of the set and the warehouse stop you; the props don't (so you can stand in the shower) */
function setBlocked(x, z) { if (x < WH.x0 + .4 || x > WH.x1 - .4 || z < WH.z0 + .4 || z > WH.z1 - .4) return true;
  for (const B of STATIC_BOXES) { if (!B.set) continue; const c = Math.cos(B.yaw || 0), s = Math.sin(B.yaw || 0), dx = x - B.c[0], dz = z - B.c[2];
    const u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < B.h[0] + .22 && Math.abs(v) < B.h[2] + .22) return true; } return false; }
function setFpApply() { const P = SET.fp, pos = [P.x, WH.y + 1.62, P.z], cp = Math.cos(P.pit); CAM.force = { pos, at: [P.x - Math.sin(P.yaw) * cp, pos[1] + Math.sin(P.pit), P.z - Math.cos(P.yaw) * cp] }; }
function setFpToggle() { const dot = document.getElementById('setDot') || (() => { const d = document.createElement('div'); d.id = 'setDot';
    d.style.cssText = 'position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:3px;background:#fff;box-shadow:0 0 0 1px #000;pointer-events:none;z-index:50;display:none'; document.body.appendChild(d); return d; })();
  if (SET.fp) { const P = SET.fp; SET.fp = null; Object.assign(SET.cam, { x: P.x, z: P.z, yaw: P.yaw }); setCamApply(); dot.style.display = 'none'; say('Set builder · overhead camera (V for first person)', 1.6); return; }
  const C = SET.cam, e = CAM.force ? CAM.force.pos : [C.x, 0, C.z]; let x = C.x, z = C.z; if (setBlocked(x, z)) { x = Math.max(WH.x0 + 1, Math.min(WH.x1 - 1, e[0])); z = Math.max(WH.z0 + 1, Math.min(WH.z1 - 1, e[2])); }
  SET.fp = { x, z, yaw: C.yaw, pit: -.25 }; setFpApply(); dot.style.display = 'block'; say('FIRST PERSON · arrows or left stick walk · Q/E or right stick turn · right-drag to look · Space puts it at the dot · V back overhead', 4); }
/* where the dot in the middle of the screen falls on the floor */
const setDotAt = () => { const r = document.getElementById('cv').getBoundingClientRect(); return setFloorAt(r.left + r.width / 2, r.top + r.height / 2); };
