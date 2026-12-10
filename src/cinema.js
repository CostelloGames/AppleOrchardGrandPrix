/* ---------- the cinema art pack: your pictures, as you drew them, as flats for the set builder ----------
   Nothing is cropped, squeezed or redrawn: each picture keeps its own shape. The only change is that the curtain's pale checker
   backdrop is made see-through. The two shower silhouettes play their 12 frames at the GIFs' own speed.
   Each kind has its own see-through slider (DEV controls → Places and sets → Warehouse), drawn smoothly, no dot pattern.
   After putting one down: [ ] lower / raise it, - = make it smaller / bigger (Shift for fine steps), 0 resets it. */
const CINE = { tex: {}, mesh: {}, t0: performance.now() };
/* name → [picture, width in metres, bottom above the floor (metres), see-through setting] */
const CINE_SIL = (k) => { const A = CINE_ART[k], s = 1.8 / (A.bot - A.top); return [A.cw * s, -(A.ch - 1 - A.bot) * s]; };
const CINE_KINDS = {
  'Cinema · Bathroom backdrop': ['backdrop', 3.7, 0, 'cineSeeBack'],
  'Cinema · Shower curtain': ['curtain', 1.83, .8, 'cineSeeCurtain'],
  'Cinema · Shower silhouette (front)': ['silFront', CINE_SIL('silFront')[0], CINE_SIL('silFront')[1], 'cineSeeSil'],
  'Cinema · Shower silhouette (back)': ['silBack', CINE_SIL('silBack')[0], CINE_SIL('silBack')[1], 'cineSeeSil'] };
const CINE_K = new Set(Object.keys(CINE_KINDS));
PROP_KINDS.push(...Object.keys(CINE_KINDS));
function cineTex(key) { if (CINE.tex[key] !== undefined) return CINE.tex[key]; CINE.tex[key] = null; const im = new Image();
  im.onload = () => { const gl = R.gl, was = gl.getParameter(gl.TEXTURE_BINDING_2D), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, was); CINE.tex[key] = t; };
  im.src = CINE_ART[key].src; return null; }
/* one flat facing +z, centred, its bottom at y0; f picks the frame of an animated one */
function cineMesh(k, f, mat) { const id = k + '#' + f + '#' + mat; if (CINE.mesh[id]) return CINE.mesh[id]; const [key, w, y0] = CINE_KINDS[k], A = CINE_ART[key], b = MB(), col = [255, 255, 255];
  let u0 = 0, v0 = 0, u1 = 1, v1 = 1, h = w * A.h / A.w;
  if (A.n) { const c = f % A.cols, r = Math.floor(f / A.cols); u0 = c * A.cw / A.w; u1 = (c + 1) * A.cw / A.w; v0 = r * A.ch / A.h; v1 = (r + 1) * A.ch / A.h; h = w * A.ch / A.cw; }
  const i0 = mbVert(b, [-w / 2, y0, 0], col, mat, [u0, v1]), i1 = mbVert(b, [w / 2, y0, 0], col, mat, [u1, v1]), i2 = mbVert(b, [w / 2, y0 + h, 0], col, mat, [u1, v0]), i3 = mbVert(b, [-w / 2, y0 + h, 0], col, mat, [u0, v0]);
  b.i.push(i0, i1, i2, i0, i2, i3, i0, i2, i1, i0, i3, i2); return CINE.mesh[id] = mbFinish(b); }
/* the ordinary prop pass skips these (they need their own picture bound); they cast no shadow */
{ const pm = propMesh; propMesh = function (k) { if (!CINE_K.has(k)) return pm(k); const id = k + '#none'; if (CINE.mesh[id]) return CINE.mesh[id];
    const b = MB(); for (let i = 0; i < 3; i++) mbVert(b, [0, -5, 0], [0, 0, 0], 32); b.i.push(0, 1, 2); return CINE.mesh[id] = mbFinish(b); }; }
{ const sd = setpDraw; setpDraw = function (gl, U, draw) { if (typeof WH === 'undefined') return sd(gl, U, draw); const all = SETP.props, pick = CINE_K.has(PROP_KINDS[SETP.pk]), hv = SET.hover;
    SETP.props = all.filter(a => !CINE_K.has(a.k)); if (pick) SET.hover = false;
    try { sd(gl, U, draw); } finally { SETP.props = all; SET.hover = hv; }
    const L = all.filter(a => CINE_K.has(a.k)); if (pick && SET.on && SET.hover && SETP.tool === 'props') { const p = setMark(); L.push({ k: PROP_KINDS[SETP.pk], x: p[0], z: p[1], yaw: SETP.yaw, ghost: 1 }); }
    if (!L.length) return; const mat = S.cineLit ? 32 : 78, y = WH.y, now = performance.now() - CINE.t0, was = gl.getParameter(gl.TEXTURE_BINDING_2D), fade = [];
    gl.activeTexture(gl.TEXTURE0); if (U.uTint) gl.uniform3f(U.uTint, 1, 1, 1);
    const one = (a) => { const [key, , , sk] = CINE_KINDS[a.k], t = cineTex(key); if (!t) return null; const A = CINE_ART[key], fr = A.n ? Math.floor(now / (A.ms || 100)) % A.n : 0, sc = a.sc || 1;
      return { t, m: cineMesh(a.k, fr, mat), M: M4.trs([a.x, y + (a.dy || 0), a.z], Q.axis([0, 1, 0], a.yaw), [sc, sc, sc]), f: Math.max(0, Math.min(1, (+(S[sk] ?? 0)) / 100)), a }; };
    for (const a of L) { const c = one(a); if (!c) continue; if (c.f >= .995) continue; if (c.f > .01 && R.fG2) { fade.push(c); continue; } gl.bindTexture(gl.TEXTURE_2D, c.t); draw(c.m, U, c.M); }
    /* see-through ones go on the smooth fade layer, the same one the people fade on, each with a box around it on screen */
    if (fade.length) { const VP = CAM.vp; if (!FPV.fadeL) FPV.fadeL = []; const fresh = !FPV.fadeL.length;
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.fG2); if (fresh) { gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
      for (const c of fade) { if (FPV.fadeL.length >= 8) break; gl.bindTexture(gl.TEXTURE_2D, c.t); draw(c.m, U, c.M);
        const [key, w, y0] = CINE_KINDS[c.a.k], A = CINE_ART[key], h = w * (A.n ? A.ch / A.cw : A.h / A.w); let x0 = 1, y0s = 1, x1 = 0, y1 = 0, off = false;
        for (const [px, py] of [[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]]) { const wp = M4.xform(c.M, [px, py, 0]), q = M4.xform(VP, wp); if (q[3] <= .01) { off = true; break; }
          const u = q[0] * .5 + .5, v = q[1] * .5 + .5; x0 = Math.min(x0, u); y0s = Math.min(y0s, v); x1 = Math.max(x1, u); y1 = Math.max(y1, v); }
        FPV.fadeL.push({ f: c.f, b: off ? [0, 0, 1, 1] : [x0 - .01, y0s - .01, x1 + .01, y1 + .01] }); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.fG); }
    gl.bindTexture(gl.TEXTURE_2D, was); }; }
/* fine-tuning the last cinema piece you put down */
addEventListener('keydown', e => { if (typeof SET === 'undefined' || !SET.on || SETP.tool !== 'props' || e.target.tagName === 'INPUT') return; const c = e.code;
  if (!['BracketLeft', 'BracketRight', 'Minus', 'Equal', 'Digit0'].includes(c)) return; const a = [...SETP.props].reverse().find(q => CINE_K.has(q.k)); if (!a) return; e.preventDefault(); e.stopImmediatePropagation();
  const st = e.shiftKey ? .01 : .05; if (c === 'BracketLeft') a.dy = (a.dy || 0) - st; else if (c === 'BracketRight') a.dy = (a.dy || 0) + st;
  else if (c === 'Minus') a.sc = Math.max(.2, (a.sc || 1) * (e.shiftKey ? .98 : .92)); else if (c === 'Equal') a.sc = Math.min(5, (a.sc || 1) * (e.shiftKey ? 1.02 : 1.08)); else { a.dy = 0; a.sc = 1; }
  setpSave(); say(a.k + ' · ' + ((a.dy || 0) >= 0 ? 'up ' : 'down ') + Math.abs(Math.round((a.dy || 0) * 100)) + ' cm · size ' + Math.round((a.sc || 1) * 100) + '%<br><span style="opacity:.7">[ ] lower / raise · - = smaller / bigger · Shift for fine steps · 0 resets</span>', 3); }, true);
