/* ---------- the shower set: your painted pieces as flats for the set builder ----------
   Each piece from the sheet is a flat with its picture on it, like a theatre flat: walls, tub, curtain, rod, the shower head,
   the running water (six frames, looping), sink, mirror, sconce (a real light), towel, towel bar, the shelf and what goes on it,
   the floor tile, wainscoting and the door. 'Art · Shower stall' puts the whole stall together in one go. */
const SHW = { tex: null, mesh: {}, t0: performance.now() };
const SHW_KINDS = ['Art · Shower stall', 'Art · Shower wall (back)', 'Art · Shower wall (left)', 'Art · Shower wall (right)', 'Art · Tub front', 'Art · Shower curtain',
  'Art · Curtain rod', 'Art · Shower head', 'Art · Shower water', 'Art · Sink', 'Art · Mirror', 'Art · Sconce', 'Art · Towel', 'Art · Towel bar', 'Art · Mirror shelf',
  'Art · Toothbrush cup', 'Art · Soap bottle', 'Art · Jar', 'Art · Floor tile', 'Art · Wainscoting', 'Art · Door'];
const SHW_K = new Set(SHW_KINDS);
PROP_KINDS.push(...SHW_KINDS);
Object.assign(PROP_LIGHT, { 'Art · Sconce': [0, 1.9, .25, 4.5, [1, .74, .44], 1.2] });
function shwTex() { if (SHW.tex || SHW.loading) return SHW.tex; SHW.loading = true; const im = new Image();
  im.onload = () => { const gl = R.gl, was = gl.getParameter(gl.TEXTURE_BINDING_2D), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, was); SHW.tex = t; };
  im.src = SHOWER_IMG; return null; }
/* one flat: o = bottom-left corner, du = along its width, dv = up its height; vc crops the picture top..bottom (0..1) */
function shwQuad(b, piece, o, du, dv, mat = 32, vc = [0, 1], col = [232, 230, 226]) { const u = SHOWER_UV[piece]; if (!u) return;
  const v0 = u[1] + (u[3] - u[1]) * vc[0], v1 = u[1] + (u[3] - u[1]) * vc[1], P = (a, c) => [o[0] + du[0] * a + dv[0] * c, o[1] + du[1] * a + dv[1] * c, o[2] + du[2] * a + dv[2] * c];
  const i0 = mbVert(b, P(0, 0), col, mat, [u[0], v1]), i1 = mbVert(b, P(1, 0), col, mat, [u[2], v1]), i2 = mbVert(b, P(1, 1), col, mat, [u[2], v0]), i3 = mbVert(b, P(0, 1), col, mat, [u[0], v0]);
  b.i.push(i0, i1, i2, i0, i2, i3, i0, i2, i1, i0, i3, i2); }   // both sides
/* a flat facing +z, centred on x, standing from y0, w wide (its height from the picture's own shape unless h is given) */
const shwAsp = (p) => { const u = SHOWER_UV[p]; return u ? u[5] / u[4] : 1; };
function shwFront(b, p, cx, y0, z, w, h, mat, vc) { h = h || w * shwAsp(p) * ((vc ? vc[1] - vc[0] : 1)); shwQuad(b, p, [cx - w / 2, y0, z], [w, 0, 0], [0, h, 0], mat, vc); }
function shwBuild(k, f) { const b = MB(), W = 1.9, D = .9, HT = 2.15;
  const back = () => shwFront(b, 'back', 0, 0, -D / 2, W, HT), left = () => shwQuad(b, 'left', [-W / 2, 0, D / 2], [0, 0, -D], [0, HT, 0]), right = () => shwQuad(b, 'right', [W / 2, 0, -D / 2], [0, 0, D], [0, HT, 0]);
  const tub = (z) => shwFront(b, 'tub', 0, 0, z, W);   // the whole picture, as drawn
  if (k === 'Art · Shower stall') { back(); left(); right(); tub(D / 2 - .02);
    shwQuad(b, 'floor', [-W / 2 + .02, .02, D / 2 - .05], [W - .04, 0, 0], [0, 0, -(D - .07)]);                                    // the tile in the bottom of the tub
    shwFront(b, 'rod', 0, 2.02, D / 2 - .03, W, .09); shwFront(b, 'curtain', W / 2 - .68, .3, D / 2 - .04, 1.36, 1.72);             // the curtain at its own shape, hanging from the rod
    if (f === undefined) shwFront(b, 'head', -.05, 1.82, -D / 2 + .04, .26); else shwFront(b, 'water' + f, -.12, .1, -D / 2 + .14, .62 * 1.11, 1.8); }
  else if (k === 'Art · Shower wall (back)') back(); else if (k === 'Art · Shower wall (left)') shwQuad(b, 'left', [0, 0, D / 2], [0, 0, -D], [0, HT, 0]);
  else if (k === 'Art · Shower wall (right)') shwQuad(b, 'right', [0, 0, -D / 2], [0, 0, D], [0, HT, 0]);
  else if (k === 'Art · Tub front') tub(0);
  else if (k === 'Art · Shower curtain') shwFront(b, 'curtain', 0, 0, 0, 1.36, 1.72); else if (k === 'Art · Curtain rod') shwFront(b, 'rod', 0, 2.02, 0, W, .09);
  else if (k === 'Art · Shower head') shwFront(b, 'head', 0, 1.82, 0, .26);
  else if (k === 'Art · Shower water') { if (f === undefined) shwFront(b, 'head', 0, 1.82, 0, .26); else shwFront(b, 'water' + f, -.07, 0, .08, .62 * 1.11, 1.8); }
  else if (k === 'Art · Sink') shwFront(b, 'sink', 0, .4, 0, .62); else if (k === 'Art · Mirror') shwFront(b, 'mirror', 0, 1.25, 0, .5);
  else if (k === 'Art · Sconce') shwFront(b, 'sconce', 0, 1.72, 0, .34, null, 45); else if (k === 'Art · Towel') shwFront(b, 'towel', 0, .55, .02, .32);
  else if (k === 'Art · Towel bar') shwFront(b, 'bar', 0, 1.1, 0, .56); else if (k === 'Art · Mirror shelf') shwFront(b, 'shelf', 0, 1.18, 0, .6, .05);
  else if (k === 'Art · Toothbrush cup') shwFront(b, 'cup', -.15, 1.23, .03, .09); else if (k === 'Art · Soap bottle') shwFront(b, 'soap', .02, 1.23, .03, .08);
  else if (k === 'Art · Jar') shwFront(b, 'jar', .18, 1.23, .03, .08);
  else if (k === 'Art · Floor tile') shwQuad(b, 'floor', [-.7, .012, .5], [1.4, 0, 0], [0, 0, -1]);
  else if (k === 'Art · Wainscoting') shwFront(b, 'wains', 0, 0, 0, 1.3); else if (k === 'Art · Door') shwFront(b, 'door', 0, 0, 0, 1.15, 2.08);
  return mbFinish(b); }
const shwAnim = (k) => S.shwWater !== false && (k === 'Art · Shower stall' || k === 'Art · Shower water');
function shwMesh(k, f) { const key = k + '#' + (f ?? ''); return SHW.mesh[key] || (SHW.mesh[key] = shwBuild(k, f)); }
/* the ordinary prop pass skips these (they need their own picture bound); shadows still get a mesh: the solid flats cast one */
{ const pm = propMesh; propMesh = function (k) { if (!SHW_K.has(k)) return pm(k); const key = k + '#sh'; if (SHW.mesh[key]) return SHW.mesh[key];
    const solid = ['Art · Shower stall', 'Art · Shower wall (back)', 'Art · Shower wall (left)', 'Art · Shower wall (right)', 'Art · Tub front', 'Art · Shower curtain', 'Art · Door', 'Art · Wainscoting'].includes(k);
    if (solid) return SHW.mesh[key] = shwBuild(k); const b = MB(); mbVert(b, [0, -5, 0], [0, 0, 0], 32); mbVert(b, [0, -5, 0], [0, 0, 0], 32); mbVert(b, [0, -5, 0], [0, 0, 0], 32); b.i.push(0, 1, 2); return SHW.mesh[key] = mbFinish(b); }; }
{ const sd = setpDraw; setpDraw = function (gl, U, draw) { if (typeof WH === 'undefined') return sd(gl, U, draw); const all = SETP.props, art = SHW_K.has(PROP_KINDS[SETP.pk]), hv = SET.hover;
    SETP.props = all.filter(a => !SHW_K.has(a.k)); if (art) SET.hover = false;
    try { sd(gl, U, draw); } finally { SETP.props = all; SET.hover = hv; }
    const mine = all.filter(a => SHW_K.has(a.k)), prev = art && SET.on && SET.hover && SETP.tool === 'props';
    if (!mine.length && !prev) return; const t = shwTex(); if (!t) return;
    const was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); if (U.uTint) gl.uniform3f(U.uTint, 1, 1, 1);
    const fr = Math.floor((performance.now() - SHW.t0) / 1000 * (+(S.shwFps ?? 12))) % 6, y = WH.y;
    for (const a of mine) draw(shwMesh(a.k, shwAnim(a.k) ? fr : undefined), U, M4.trs([a.x, y + (a.dy || 0), a.z], Q.axis([0, 1, 0], a.yaw), [a.sc || 1, a.sc || 1, a.sc || 1]));
    if (prev) { const p = setMark(), k = PROP_KINDS[SETP.pk]; draw(shwMesh(k, shwAnim(k) ? fr : undefined), U, M4.trs([p[0], y, p[1]], Q.axis([0, 1, 0], SETP.yaw), [1, 1, 1])); }
    gl.bindTexture(gl.TEXTURE_2D, was); }; }
/* the running shower hisses */
{ const au = audioUpdate; audioUpdate = function (dt) { au(dt); try { if (!AU.ctx || typeof WH === 'undefined') return; const C = AU.ctx;
    const on = S.shwWater !== false && SETP.props.filter(a => shwAnim(a.k)).map(a => Math.hypot(a.x - CAM.pos[0], a.z - CAM.pos[2])).reduce((m, d) => Math.min(m, d), 99);
    if (!SHW.snd) { const n = C.createBufferSource(), buf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = buf; n.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .6; const g = C.createGain(); g.gain.value = 0;
      n.connect(f); f.connect(g); g.connect(AU.out || C.destination); n.start(); SHW.snd = g; }
    const v = on === false || on > 14 ? 0 : .16 * Math.max(0, 1 - on / 14) * (+(S.volCity ?? 100)) / 100; SHW.snd.gain.setTargetAtTime(v, C.currentTime, .2); } catch (e) {} }; }
/* fine-tuning the last piece you put down: [ and ] lower and raise it (Shift: 1 cm steps, otherwise 5 cm), - and = shrink and grow it, 0 puts it back */
addEventListener('keydown', e => { if (typeof SET === 'undefined' || !SET.on || SETP.tool !== 'props' || e.target.tagName === 'INPUT') return; const c = e.code;
  if (!['BracketLeft', 'BracketRight', 'Minus', 'Equal', 'Digit0'].includes(c)) return; const a = SETP.props[SETP.props.length - 1]; if (!a) return; e.preventDefault(); e.stopImmediatePropagation();
  const st = e.shiftKey ? .01 : .05; if (c === 'BracketLeft') a.dy = (a.dy || 0) - st; else if (c === 'BracketRight') a.dy = (a.dy || 0) + st;
  else if (c === 'Minus') a.sc = Math.max(.2, (a.sc || 1) * (e.shiftKey ? .98 : .92)); else if (c === 'Equal') a.sc = Math.min(5, (a.sc || 1) * (e.shiftKey ? 1.02 : 1.08)); else { a.dy = 0; a.sc = 1; }
  setpSave(); say(a.k + ' · ' + ((a.dy || 0) >= 0 ? 'up ' : 'down ') + Math.abs(Math.round((a.dy || 0) * 100)) + ' cm · size ' + Math.round((a.sc || 1) * 100) + '%<br><span style="opacity:.7">[ ] lower / raise · - = smaller / bigger · Shift for fine steps · 0 resets</span>', 3); }, true);
