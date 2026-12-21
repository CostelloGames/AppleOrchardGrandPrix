/* ===== Sky cover (switch raceAO, on): under a bridge, a tree or anything with something over it, the light from the sky is blocked, so it goes dark.
   Once per course and look, everything that can hang over the ground (the bridges, the course's own things, the scenery) is drawn from straight above
   into a height picture; then each pixel on screen checks whether something is above it, and how close, and loses that much of the sky's light. ===== */
const AO = { key: '', tex: null, fb: null, N: 1024, vp: null, lo: -60, hi: 240 };
function aoBuild() { const gl = R.gl, key = [S.raceMap, RALLY.course && RALLY.course.id, !!MESH.brg, !!MESH.scen, MESH.scen && MESH.scen.tris, typeof ISLAND !== 'undefined' && ISLAND].join('|');
  if (key === AO.key && AO.tex) return; AO.key = key;
  if (!AO.tex) { AO.tex = R.tex(AO.N, AO.N, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); AO.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, AO.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, AO.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  const h = MAP.half, view = M4.look([0, AO.hi, 0], [0, 0, 0], [0, 0, -1]);   /* looking straight down from high up: the depth is the height of the highest thing */
  AO.vp = M4.mul(M4.ortho(-h, h, -h, h, 0, AO.hi - AO.lo), view);
  gl.bindFramebuffer(gl.FRAMEBUFFER, AO.fb); gl.viewport(0, 0, AO.N, AO.N); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
  const P = R.pDepth, ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); gl.useProgram(P.p); gl.uniformMatrix4fv(P.U.uVP, false, AO.vp); gl.uniformMatrix4fv(P.U.uM, false, ID);
  const all = m => { if (!m) return; gl.bindVertexArray(m.vao); if (m.chunks) for (const c of m.chunks) gl.drawElements(gl.TRIANGLES, c.n, m.it, c.off); else gl.drawElements(gl.TRIANGLES, m.n, m.it, 0); };
  all(MESH.brg); all(MESH.rally); all(MESH.scen); all(MESH.places);
  gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
function aoPost(gl, U) { if (!U.uAOon) return; const on = S.raceAO !== false && typeof RALLY !== 'undefined' && RALLY.course && MAP && MAP.half;
  if (!on || !AO.tex || !AO.vp) { gl.uniform1f(U.uAOon, 0); return; }
  gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, AO.tex); gl.uniform1i(U.uAOtex, 15); gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(U.uAOvp, false, AO.vp); gl.uniform1f(U.uAOon, (S.raceAOAmt ?? 80) / 100); gl.uniform2f(U.uAOrange, AO.hi, AO.hi - AO.lo); gl.uniform1f(U.uAOtx, 2 * MAP.half / AO.N); }
