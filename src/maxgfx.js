/* ===== MAX graphics (the Max preset; switch gfxMax): a sharper shadow picture over a wider area, shadows from all the scenery,
   sun shafts, glossy paint that soaks when it's wet. Everything here is skipped unless gfxMax is on. ===== */
function maxShadowRes() { const want = S.gfxMax && typeof RACE !== 'undefined' ? 2048 : (typeof RACE !== 'undefined' ? 1024 : 2048); if (R.SH === want) return; const gl = R.gl;
  gl.deleteTexture(R.tS); R.SH = want; R.tS = R.tex(want, want, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.tS, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
/* everything else casts a shadow too: palms, cactuses, rocks, the extras, the island's dressing, the twister */
function maxShadowExtra(gl, P, draw, ctr, half, ID) { if (!S.gfxMax || RACE.shadows !== true) return;
  const chunks = m => { if (!m) return; if (m.chunks) { gl.uniformMatrix4fv(P.U.uM, false, ID); gl.bindVertexArray(m.vao); for (const c of m.chunks) if (Math.abs(c.x - ctr[0]) < half + c.r && Math.abs(c.z - ctr[2]) < half + c.r) gl.drawElements(gl.TRIANGLES, c.n, m.it, c.off); } else draw(m, ID); };
  chunks(MESH.scen); if (MESH.isle) chunks(MESH.isle); if (MESH.twist && !SCEN.twC) draw(MESH.twist, ID); if (MESH.places) draw(MESH.places, ID); }
/* the sun on screen, for the shafts; and how glossy / wet the paint is */
function maxPost(gl, U, VP) { if (!U.uRays) return; const on = !!S.gfxMax;
  /* edge light: with the sun behind a truck or a driver (toward the camera), a bright pixel line where their outline meets what's behind them; MAX makes it stronger and wider */
  if (on && U.uRim && SKY.key) { const mv = CAM.view, kd = SKY.key, vy = mv[1] * kd[0] + mv[5] * kd[1] + mv[9] * kd[2], vz = mv[2] * kd[0] + mv[6] * kd[1] + mv[10] * kd[2], back = Math.max(0, -vz);
    gl.uniform1f(U.uRim, .55 * Math.max(sv('rim'), 1) * (.45 + .55 * back + .15 * Math.max(0, vy)) * (SKY.rimK || 1) * (1.4 + 2.4 * back)); gl.uniform1f(U.uRimW, 3); } gl.uniform1f(U.uPaintGl, on ? .15 + Math.max(WX.rain || 0, TRUCK.wet || 0) * .85 : 0);
  if (!on || !SKY.sun || SKY.sun[1] < -.02) { gl.uniform1f(U.uRays, 0); return; }
  const far = V.add(CAM.pos, V.mul(SKY.sun, 900)), c = M4.xform4 ? M4.xform4(VP, far) : null; let x, y, w;
  if (c) { x = c[0]; y = c[1]; w = c[3]; } else { x = VP[0] * far[0] + VP[4] * far[1] + VP[8] * far[2] + VP[12]; y = VP[1] * far[0] + VP[5] * far[1] + VP[9] * far[2] + VP[13]; w = VP[3] * far[0] + VP[7] * far[1] + VP[11] * far[2] + VP[15]; }
  if (w <= 0) { gl.uniform1f(U.uRays, 0); return; } const u = (x / w + 1) / 2, v = (y / w + 1) / 2, offs = Math.max(0, Math.max(Math.abs(u - .5), Math.abs(v - .5)) - .5);
  const low = 1 - Math.min(1, Math.max(0, SKY.sun[1]) * 1.6);   /* stronger as the sun gets low */
  gl.uniform3f(U.uSunUV, u, v, Math.max(0, 1 - offs * 2.5)); gl.uniform1f(U.uRays, (S.raysAmt ?? 100) / 100 * (.6 + 1.2 * low)); }
