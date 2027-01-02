/* ===== MAX graphics (the Max preset; switch gfxMax): a sharper shadow picture over a wider area, shadows from all the scenery,
   sun shafts, glossy paint that soaks when it's wet. Everything here is skipped unless gfxMax is on. ===== */
function maxShadowRes() { const want = S.gfxMax && typeof RACE !== 'undefined' ? 2048 : (typeof RACE !== 'undefined' ? 1024 : 2048); if (R.SH === want) return; const gl = R.gl;
  gl.deleteTexture(R.tS); R.SH = want; R.tS = R.tex(want, want, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.tS, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
/* everything else casts a shadow too: palms, cactuses, rocks, the extras, the island's dressing, the twister */
function maxShadowExtra(gl, P, draw, ctr, half, ID) { if (!S.gfxMax || RACE.shadows !== true) return;
  const chunks = m => { if (!m) return; if (m.chunks) { gl.uniformMatrix4fv(P.U.uM, false, ID); gl.bindVertexArray(m.vao); for (const c of m.chunks) if (Math.abs(c.x - ctr[0]) < half + c.r && Math.abs(c.z - ctr[2]) < half + c.r) gl.drawElements(gl.TRIANGLES, c.n, m.it, c.off); } else draw(m, ID); };
  chunks(MESH.scen); if (MESH.isle) chunks(MESH.isle); if (MESH.twist && !SCEN.twC) draw(MESH.twist, ID); if (MESH.places) draw(MESH.places, ID);
  /* drivers flying through the air (and lying where they land) throw a body-sized shadow, tumbling as they spin */
  try { if (typeof ejOn === 'function' && ejOn()) { const L = REPLAY.on ? (REPLAY.rec.ej || []) : EJ.live, now = REPLAY.on ? REPLAY.t : TIME, box = MESH.ejBox || (MESH.ejBox = (() => { const b = MB(); mbBox(b, [0, 0, 0], [.24, .78, .17], [80, 80, 80], 2); return mbFinish(b); })());
      const f = V.sub(CAM.at, CAM.pos), fl = Math.hypot(f[0], f[2]) || 1, ax = [f[0] / fl, 0, f[2] / fl];
      for (const ev of L || []) { const a = ejAt(ev, now); if (!a || a.st === 'done' || Math.abs(a.p[0] - ctr[0]) > half || Math.abs(a.p[2] - ctr[2]) > half) continue;
        const q = a.st === 'fly' ? Q.axis(ax, -(typeof ejSpin === 'function' ? ejSpin(a) : 0)) : Q.axis([0, 0, 1], Math.PI / 2); draw(box, M4.trs(a.st === 'fly' ? a.p : [a.p[0], a.p[1] + .1, a.p[2]], q)); } } } catch (e) { } }
/* the sun on screen, for the shafts; and how glossy / wet the paint is */
function maxPost(gl, U, VP) { if (!U.uRays) return; const on = !!S.gfxMax;
  /* edge light: with the sun behind a truck or a driver (toward the camera), a bright pixel line where their outline meets what's behind them; MAX makes it stronger and wider */
  if (on && U.uRim && SKY.key) { const mv = CAM.view, kd = SKY.key, vy = mv[1] * kd[0] + mv[5] * kd[1] + mv[9] * kd[2], vz = mv[2] * kd[0] + mv[6] * kd[1] + mv[10] * kd[2], back = Math.max(0, -vz);
    /* bright enough to see at any sun height (the old setting was made for the moon), brightest with the sun behind; its colour is the sun's own */
    gl.uniform1f(U.uRim, 1.6 * Math.max(sv('rim'), 1) * (.7 + 1.6 * back + .25 * Math.max(0, vy))); gl.uniform1f(U.uRimW, 3); }
  if (U.uMaxL) gl.uniform1f(U.uMaxL, on ? 1 : 0); gl.uniform1f(U.uPaintGl, S.truckReflections === true ? .15 + Math.max(WX.rain || 0, TRUCK.wet || 0) * .85 : 0);
  if (!on || !SKY.sun || SKY.sun[1] < -.02) { gl.uniform1f(U.uRays, 0); return; }
  const far = V.add(CAM.pos, V.mul(SKY.sun, 900)), c = M4.xform4 ? M4.xform4(VP, far) : null; let x, y, w;
  if (c) { x = c[0]; y = c[1]; w = c[3]; } else { x = VP[0] * far[0] + VP[4] * far[1] + VP[8] * far[2] + VP[12]; y = VP[1] * far[0] + VP[5] * far[1] + VP[9] * far[2] + VP[13]; w = VP[3] * far[0] + VP[7] * far[1] + VP[11] * far[2] + VP[15]; }
  if (w <= 0) { gl.uniform1f(U.uRays, 0); return; } const u = (x / w + 1) / 2, v = (y / w + 1) / 2, offs = Math.max(0, Math.max(Math.abs(u - .5), Math.abs(v - .5)) - .5);
  const low = 1 - Math.min(1, Math.max(0, SKY.sun[1]) * 1.6);   /* stronger as the sun gets low */
  gl.uniform3f(U.uSunUV, u, v, Math.max(0, 1 - offs * 2.5)); gl.uniform1f(U.uRays, (S.raysAmt ?? 100) / 100 * (.6 + 1.2 * low)); }
