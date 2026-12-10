/* ---------- the Mercedes: a real 3D car, built from ChatGPT's blueprints (merc.js) ----------
   The body is the grid of cross-sections baked from the side, top, front and rear outlines; the game joins it into ~107,000 polygons, works out which way
   every point faces, and keeps that in the point's colour. The paint is done per screen pixel: each spot on the car takes its colour from the blueprint
   view that looks at it most squarely (side, top, front or rear), so the detail is the blueprints' own, from any angle. The wheels are cylinders with the
   side view's wheel on their faces. */
const MERCAR = { mesh: null, tex: null };
function mercBuild() { if (MERCAR.mesh || typeof MERC === 'undefined') return MERCAR.mesh;
  const raw = Uint8Array.from(atob(MERC.pts), ch => ch.charCodeAt(0)), q = new Int16Array(raw.buffer), NS = MERC.NS, NA = MERC.NA, nb = NS * NA;
  const P = [], N = [], M = [], I = [];
  for (let i = 0; i < nb; i++) { P.push(q[i * 3] / 4000, q[i * 3 + 1] / 4000, q[i * 3 + 2] / 4000); M.push(76); }
  const cap = k => { let x = 0, y = 0, z = 0; for (let j = 0; j < NA; j++) { x += P[(k * NA + j) * 3]; y += P[(k * NA + j) * 3 + 1]; z += P[(k * NA + j) * 3 + 2]; } P.push(x / NA, y / NA, z / NA); M.push(76); return P.length / 3 - 1; };
  for (let k = 0; k < NS - 1; k++) for (let j = 0; j < NA; j++) { const a0 = k * NA + j, a1 = k * NA + (j + 1) % NA, b0 = a0 + NA, b1 = a1 + NA; I.push(a0, b0, b1, a0, b1, a1); }
  const c0 = cap(0), c1 = cap(NS - 1); for (let j = 0; j < NA; j++) { const j2 = (j + 1) % NA; I.push(c0, j2, j, c1, (NS - 1) * NA + j, (NS - 1) * NA + j2); }
  /* which way each point faces: the sum of the faces round it, turned to point out of the car */
  const n = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx; for (const o of [a, b, c]) { n[o] += fx; n[o + 1] += fy; n[o + 2] += fz; } }
  let out = 0, cy = MERC.H * .4; for (let i = 0; i < nb; i += 37) out += n[i * 3] * P[i * 3] + n[i * 3 + 1] * (P[i * 3 + 1] - cy) + n[i * 3 + 2] * P[i * 3 + 2]; const sg = out < 0 ? -1 : 1;
  for (let i = 0; i < P.length / 3; i++) { const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; N.push(sg * n[i * 3] / l, sg * n[i * 3 + 1] / l, sg * n[i * 3 + 2] / l); }
  if (sg < 0) for (let t = 0; t < I.length; t += 3) { const s = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = s; }
  /* wheels: a face each side and the tread between */
  const NW = 48, WR = MERC.R, wt = MERC.wt;
  for (const wx of MERC.wheels) for (const sd of [1, -1]) { const zo = sd * (MERC.wz + wt / 2), zi = sd * (MERC.wz - wt / 2);
    for (const [z, nz] of [[zo, sd], [zi, -sd]]) { const b = P.length / 3; P.push(wx, WR, z); N.push(0, 0, nz); M.push(77);
      for (let j = 0; j < NW; j++) { const a = j / NW * Math.PI * 2; P.push(wx + WR * Math.cos(a), WR + WR * Math.sin(a), z); N.push(0, 0, nz); M.push(77); }
      for (let j = 0; j < NW; j++) { const j2 = (j + 1) % NW; if (nz > 0) I.push(b, b + 1 + j, b + 1 + j2); else I.push(b, b + 1 + j2, b + 1 + j); } }
    const b = P.length / 3; for (const z of [zo, zi]) for (let j = 0; j < NW; j++) { const a = j / NW * Math.PI * 2; P.push(wx + WR * Math.cos(a), WR + WR * Math.sin(a), z); N.push(Math.cos(a), Math.sin(a), 0); M.push(77); }
    for (let j = 0; j < NW; j++) { const j2 = (j + 1) % NW; I.push(b + j, b + NW + j, b + NW + j2, b + j, b + NW + j2, b + j2); } }
  const nv = P.length / 3, col = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { col[i * 4] = Math.round(N[i * 3] * 127 + 128); col[i * 4 + 1] = Math.round(N[i * 3 + 1] * 127 + 128); col[i * 4 + 2] = Math.round(N[i * 3 + 2] * 127 + 128); col[i * 4 + 3] = M[i]; }
  MERCAR.mesh = R.mesh(new Float32Array(P), col, null, new Uint32Array(I)); MERCAR.tris = I.length / 3;
  const img = new Image(), gl = R.gl; img.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null); MERCAR.tex = t; }; img.src = MERC.img;
  return MERCAR.mesh; }
/* where the Mercedes stand: the two spots the sprite-car test used, next to a parked car downtown */
/* one car pixel in metres: the same as a person's (a Generation 6 sprite pixel is 3.33 cm), times the 'Cars: pixel size' slider; 0 = smooth */
function mercTexel() { return .0333 * (S.carPix ?? 1); }
function mercList() { const L = MERCAR.wh ? [MERCAR.wh] : []; if (S.mercCar === false || typeof STR === 'undefined' || !STR.cars || !DRIVE.foot) return L; if (!SPRCAR.list.length) sprCarPlace(); return L.concat(SPRCAR.list); }
/* bring a Mercedes into the warehouse, parked across in front of you under the lights */
function mercSummon() { if (typeof inWH !== 'function' || !FOOT.me || !DRIVE.foot || !inWH(FOOT.me.x, FOOT.me.z)) whGoto(true); const m = FOOT.me; if (!m) return;
  const f = [Math.cos(m.dir), Math.sin(m.dir)]; let x = m.x + f[0] * 5, z = m.z + f[1] * 5; x = Math.max(WH.x0 + 3.5, Math.min(WH.x1 - 3.5, x)); z = Math.max(WH.z0 + 3.5, Math.min(WH.z1 - 3.5, z));
  MERCAR.wh = { x, z, y: WH.y, hd: -m.dir }; mercBuild(); say('The Mercedes', 1.5); }
const mercM = a => M4.trs([a.x, a.y, a.z], Q.axis([0, 1, 0], a.hd - Math.PI / 2));
function mercDraw(gl, U, draw) { const L = mercList(); if (!L.length) return; const m = mercBuild(); if (!m || !MERCAR.tex || !U.uBP) return;
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, MERCAR.tex); gl.uniform1i(U.uBP, 5); gl.activeTexture(gl.TEXTURE0);
  const r = MERC.rects; gl.uniform4f(U.uBPk, MERC.L, MERC.H, MERC.topW, MERC.frW); gl.uniform4f(U.uBPk2, MERC.reW, S.mercBright ?? .7, mercTexel(), S.mercContrast ?? 1.5);
  gl.uniform4fv(U.uBPs, r.side); gl.uniform4fv(U.uBPt, r.top); gl.uniform4fv(U.uBPf, r.front); gl.uniform4fv(U.uBPr, r.rear);
  for (const a of L) draw(m, U, mercM(a)); }
function mercShadow(draw) { const L = mercList(); if (!L.length || !MERCAR.mesh) return; for (const a of L) draw(MERCAR.mesh, mercM(a)); }
