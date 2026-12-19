/* ===== race-only build: stand-ins for the parts of the big game that are left out =====
   The plane, backhoe, hauling, zombies, warehouse, downtown and the sprite people are not in this build.
   These keep the racing code running without them. */
/* what this build draws. Flip one to true to bring it back */
const RACE = { far: 1700, trees: false, grass: false, clutter: false, strips: false, groundNear: 120, courseFar: 420, truckFar: 25, newTruck: true, truckStyle: 'square', sunShade: true, shadows: true, shadowSoft: 1.3, boardScale: 2, cssScale: true, slim: true, aiHalf: true };   /* shadowSoft: how far apart the nine shadow readings are, in shadow-picture pixels (0 = hard edges) */   /* truckStyle: 'square' (the boxy 1980s pickup) or 'classic' (the round-fendered one); newTruck: false = the first truck's light copies */
const DRIVE = { plane: false, hoe: false, foot: false };
const PLANE = { body: null, speed: 0, alt: 0, wheels: [] };
const HOE = { body: null, chain: null, in: null };
const DIG = { cx: -120, cz: 366, size: 40, x0: -140, z0: 346, H: null, mesh: null };   /* the dig site's clearing stays, so the trees and clutter land where they always did */
const HAUL = { items: [], done: 0, told: false };
const ZOMB = { list: [], meshes: null, flashes: [], gates: [] }, ZR = 21;
const FPV = { tex: null, meshes: [], ready: false, a: null, last: 0, px: 1.8 / 27, fadeL: null };
const nearPlane = () => false, nearHoe = () => false;
function initPlane() {} function initHoe() {} function setupHaul() {} function haulCheck() {} function haulPress() { return false; }
function buildFences() { return null; } function buildGateMesh() { return null; } function buildZombieMeshes() { return null; }
function drawZombies() { return null; } function drawZombieGroups() {} function updateZombies() {}
function drawPlane() {} function drawPlaneShadow() {} function drawHoe() {} function hoeParts() {}
function planeControls() {} function hoeControls() {} function planeHud() {} function hoeHud() {} function hoeFrame() {} function hoeJobTick() {}
function planePress(ids) { return ids; } function hoePress(ids) { return ids; }
function footPad() { return null; }
function fpsUVs() { return new Float32Array(32); }
function mercTexel() { return .0333; }
/* the camera follows the leading AI truck when spectating, otherwise your truck (as in the big game) */
function camFocus() {
  if (typeof RALLY !== 'undefined' && RALLY.race && RALLY.race.spectate && AIS.length) { const A = AIS.reduce((a, b) => b.prog > a.prog ? b : a), B = A.body; return { B, mp: V.sub(B.x, Q.rot(B.q, B.com)), f: B.dirW([1, 0, 0]), side: B.dirW([0, 0, 1]), speed: A.speed, thr: A.throttle, at: null, eye: B.toW(V.sub([.4, 1.6, -.4], B.com)), k: 1 }; }
  const B = TRUCK.body; return { B, mp: truckModelPos(), f: B.dirW([1, 0, 0]), side: B.dirW([0, 0, 1]), speed: TRUCK.speed, thr: TRUCK.throttle, at: null, eye: B.toW(V.sub([.4, 1.6 + (sv('cabEye') - 1) * .4, 0], B.com))   /* dead centre of the cab: the driver sits beside you, and you see him when you look round */, k: 1 }; }
/* mesh helpers that lived in the plane file */
function earcut2(pts) { const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) idx.reverse();
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0; while (idx.length > 3 && guard++ < 5000) { let cut = false;
    for (let i = 0; i < idx.length; i++) { const i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length], a = pts[i0], b = pts[i1], c = pts[i2];
      if (cross(a, b, c) <= 1e-9) continue; let ok = true; for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; if (inside(pts[j], a, b, c)) { ok = false; break; } }
      if (ok) { out.push(i0, i1, i2); idx.splice(i, 1); cut = true; break; } }
    if (!cut) break; }
  if (idx.length === 3) out.push(idx[0], idx[1], idx[2]); return out; }
function extrudeXY(b, pts, z0, z1, col, mat, colIn) { const tri = earcut2(pts), n = pts.length;
  for (const [z, c] of [[z0, colIn || col], [z1, col]]) { const base = b.p.length / 3; for (const p of pts) mbVert(b, [p[0], p[1], z], c, mat); for (const i of tri) b.i.push(base + i); }
  for (let k = 0; k < n; k++) { const a = pts[k], c = pts[(k + 1) % n], base = b.p.length / 3;
    mbVert(b, [a[0], a[1], z0], col, mat); mbVert(b, [c[0], c[1], z0], col, mat); mbVert(b, [c[0], c[1], z1], col, mat); mbVert(b, [a[0], a[1], z1], col, mat); b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
function enterPlane() {} function enterHoe() {} function toDigSite() {}

/* how far away something looks: a long lens makes it look closer, so in a replay the details (dust, spray, drivers, the full truck model) are drawn
   by how big it is on screen, not by its distance. Live racing (the normal lens) is unchanged */
function camSeenDist(d) { const R = typeof REPLAY !== 'undefined' && REPLAY.on; if (!R || typeof CAM === 'undefined' || !CAM.fov) return d; return d * Math.min(1, Math.tan(CAM.fov * Math.PI / 360) / Math.tan(30 * Math.PI / 180)); }
