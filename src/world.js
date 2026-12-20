/* ===== world: ground, roads, regions, trees, places ===== */
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  /* plain square roots: several times quicker than Math.hypot, and these two are the most-called functions in the physics (the answers differ only in the last decimal place) */
  len: a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), norm: a => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const hash2 = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
function vn2(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = smooth(fx), v = smooth(fy);
  return lerp(lerp(hash2(ix, iy), hash2(ix + 1, iy), u), lerp(hash2(ix, iy + 1), hash2(ix + 1, iy + 1), u), v); }
const fbm = (x, y, o = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += vn2(x * f, y * f) * a; a *= .5; f *= 2.03; } return s; };

/* The map is 1 km square. Home (the farmhouse) sits on the open plain in the south (z ≈ +360).
   A long hill runs east–west across the middle (crest z ≈ 0, about 40 m up); north of it the ground drops into thick forest.
   The farther from home, the bumpier and rougher it gets. */
var ROUGH_K = 1, MUD_K = 1;
const MAP = { size: 1024, n: 512, cell: 2, home: [0, 360] };
MAP.half = MAP.size / 2;
/* roads: tracks you can follow, as polylines of [x, z] */
const ROADS = [
  { name: 'farm lane', w: 3.4, pts: [[0, 380], [10, 330], [40, 290], [60, 240], [40, 190], [-10, 160], [-60, 150], [-120, 170], [-170, 220], [-150, 290], [-80, 330], [-20, 360], [0, 380]] },
  { name: 'hill track', w: 3.0, pts: [[40, 190], [80, 150], [110, 110], [90, 70], [50, 50], [70, 20], [110, 0], [90, -40], [40, -60], [0, -90]] },
  { name: 'ridge run', w: 2.8, pts: [[-120, 170], [-160, 120], [-200, 60], [-170, 10], [-110, -10], [-40, 0], [40, 10], [110, 0], [190, -10], [260, 20], [300, 90], [250, 160], [160, 200], [60, 240]] },
  { name: 'forest loop', w: 2.6, pts: [[0, -90], [-60, -140], [-130, -170], [-210, -150], [-260, -210], [-220, -290], [-130, -320], [-40, -300], [40, -330], [130, -290], [180, -220], [150, -150], [70, -120], [0, -90]] },
  { name: 'deep woods', w: 2.4, pts: [[-130, -320], [-160, -380], [-100, -430], [0, -420], [80, -440], [150, -400], [130, -290]] },
  { name: 'creek road', w: 3.0, pts: [[160, 200], [240, 260], [330, 300], [380, 360]] },
  { name: 'lot road', w: 3.4, pts: [[10, 330], [60, 360], [100, 395], [112, 405]] },
  /* tracks that cut between the others */
  { name: 'plain shortcut', w: 2.6, pts: [[-80, 330], [-66, 282], [-36, 236], [-24, 196], [-10, 160]] },
  { name: 'orchard cut', w: 2.5, pts: [[40, 290], [90, 262], [130, 226], [160, 200]] },
  { name: 'switchback', w: 2.6, pts: [[-60, 150], [-92, 118], [-56, 92], [-104, 62], [-64, 34], [-110, -10]] },
  { name: 'east cut', w: 2.6, pts: [[110, 110], [178, 92], [246, 72], [300, 90]] },
  { name: 'west track', w: 2.5, pts: [[-170, 220], [-258, 242], [-330, 182], [-304, 104], [-200, 60]] },
  { name: 'gate track', w: 2.6, pts: [[300, 90], [360, 170], [372, 262], [380, 360]] },
  { name: 'forest cut', w: 2.3, pts: [[-130, -170], [-62, -222], [40, -232], [130, -290]] },
  { name: 'ridge drop', w: 2.3, pts: [[-210, -150], [-176, -80], [-150, -30], [-110, -10]] },
  { name: 'logging spur', w: 2.2, pts: [[40, -330], [62, -378], [112, -396]] },
  { name: 'west spur', w: 2.2, pts: [[-220, -290], [-298, -330], [-336, -282]] } ];
for (const R of ROADS) R.kind = ['farm lane', 'lot road', 'creek road'].includes(R.name) ? 'gravel' : 'track';
for (const R of ROADS) { R.seg = []; for (let i = 0; i < R.pts.length - 1; i++) R.seg.push([R.pts[i], R.pts[i + 1]]); }
/* the racing game: the old farm lanes are gone and the land is open, but the puddles that lay along them stay (they are still worked out from where the lanes ran) */
const PUDDLE_ROADS = ROADS.slice(); ROADS.length = 0;
function roadDist(x, z, list = ROADS) { let best = 1e9, w = 3, kd = 'track', sg = 1; for (const R of list) for (const [a, b] of R.seg) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1),
  d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; w = R.w; kd = R.kind; sg = Math.sign(dx * (z - a[1]) - dz * (x - a[0])) || 1; } } return [best, w, kd, sg]; }
const roughAt = (x, z) => clamp((Math.hypot(x - MAP.home[0], z - MAP.home[1]) - 60) / 700, 0, 1);   // 0 near home, 1 at the far edges
function rawHeight(x, z) {
  const hill = 40 * Math.exp(-Math.pow(z / 150, 2)) * (.75 + .25 * Math.sin(x * .007 + 1.3)) + 14 * Math.exp(-Math.pow((z + 60) / 60, 2) - Math.pow((x - 150) / 120, 2));
  const plain = 5 * fbm(x * .006 + 7, z * .006 + 3), north = z < -120 ? -(z + 120) * .03 + 8 * fbm(x * .01, z * .01 + 9) : 0;
  const r = roughAt(x, z), bumps = ((fbm(x * .06, z * .06, 3) - .5) * (.4 + 3.2 * r * r) + (fbm(x * .2 + 40, z * .2, 2) - .5) * (.08 + .6 * r)) * ROUGH_K;
  const edge = Math.max(0, Math.max(Math.abs(x), -z) - 470) * .6 - Math.max(0, z - 470) * .16;   // (the south edge slopes down into the sea instead)                                   // the map rises at its edges so you can't drive off
  return hill + plain + north + bumps + edge; }

/* ===== the suspension test lot: flat concrete east of the farm, three lanes running east ===== */
const LOT = { x0: 110, x1: 440, z0: 394, z1: 464, y: 0, lanes: [{ z: 411, name: 'Lane 1: full-width bumps' }, { z: 429, name: 'Lane 2: alternating bumps' }, { z: 447, name: 'Lane 3: random bumps' }], laneW: 10, startX: 135, bumpX0: 205, bumpX1: 425, bumps: [], posts: [] };
function buildLot() { const B = LOT.bumps; B.length = 0; LOT.posts.length = 0; const R4 = rng(4242);
  /* lane 1: curbs across the whole lane; sets get taller and closer */
  { const z = LOT.lanes[0].z, h = LOT.laneW / 2 - .3; let x = LOT.bumpX0; const sets = [[.05, 7], [.08, 6], [.11, 5], [.14, 4], [.18, 3.2], [.22, 2.6], [.08, 1.6]];
    sets.forEach(([hh, sp], si) => { LOT.posts.push({ x: x - 3, z: z - h - .8, n: si + 1 }); for (let k = 0; k < 6; k++) { B.push({ x0: x, len: .55, z0: z - h, z1: z + h, h: hh, shape: 'curb' }); x += sp; } x += 10; }); }
  /* lane 2: bumps under one wheel track at a time, left then right */
  { const z = LOT.lanes[1].z; let x = LOT.bumpX0; const sets = [[.07, 6, 3], [.1, 5, 2.5], [.14, 4.5, 2.2], [.18, 4, 2], [.12, 3, 1.5], [.2, 5, 2.5]];
    sets.forEach(([hh, sp, off], si) => { LOT.posts.push({ x: x - 3, z: z - LOT.laneW / 2 - .5, n: si + 1 });
      for (let k = 0; k < 6; k++) { const left = k % 2 === 0; B.push({ x0: x + (left ? 0 : off), len: .7, z0: left ? z - 2.2 : z + .15, z1: left ? z - .15 : z + 2.2, h: hh, shape: si === 4 ? 'hump' : 'curb' }); x += sp; } x += 10; }); }
  /* lane 3: random sizes, heights, spacing and coverage (the same every time) */
  { const z = LOT.lanes[2].z, h = LOT.laneW / 2 - .3; let x = LOT.bumpX0;
    while (x < LOT.bumpX1 - 3) { const kind = R4(), shape = kind < .45 ? 'curb' : kind < .8 ? 'hump' : 'ramp', len = shape === 'curb' ? .3 + R4() * .9 : shape === 'hump' ? .8 + R4() * 2.4 : 1 + R4() * 2;
      const hh = .03 + R4() * R4() * .26, cov = R4(); let z0 = z - h, z1 = z + h; if (cov < .25) { z0 = z - 2.4; z1 = z - .1 - R4(); } else if (cov < .5) { z0 = z + .1 + R4(); z1 = z + 2.4; } else if (cov < .65) { z0 = z - .6 - R4(); z1 = z + .6 + R4(); }
      B.push({ x0: x, len, z0, z1, h: hh, shape }); x += len + 1 + R4() * 7; } }
  LOT.grid = new Map(); for (const b of B) for (let k = Math.floor(b.x0 / 2); k <= Math.floor((b.x0 + b.len) / 2); k++) { if (!LOT.grid.has(k)) LOT.grid.set(k, []); LOT.grid.get(k).push(b); } }
/* height of a bump at u metres into it */
function bumpProfile(b, u) { if (u < 0 || u > b.len) return 0; if (b.shape === 'hump') return b.h * .5 * (1 - Math.cos(2 * Math.PI * u / b.len));
  if (b.shape === 'ramp') return u < b.len * .8 ? b.h * u / (b.len * .8) : b.h * (b.len - u) / (b.len * .2);
  const r = Math.min(.07, b.len / 4); return b.h * Math.min(1, u / r, (b.len - u) / r); }
function inLot(x, z) { return x > LOT.x0 && x < LOT.x1 && z > LOT.z0 && z < LOT.z1; }
function lotH(x, z) { let h = 0; const L = LOT.grid && LOT.grid.get(Math.floor(x / 2)); if (L) for (const b of L) if (z >= b.z0 && z <= b.z1) h = Math.max(h, bumpProfile(b, x - b.x0)); return LOT.y + h; }
/* the height grid, with the roads graded smooth and their ruts cut in */
const HG = new Float32Array((MAP.n + 1) * (MAP.n + 1)), GT = new Uint8Array((MAP.n + 1) * (MAP.n + 1)), GF = new Uint8Array((MAP.n + 1) * (MAP.n + 1) * 4), GSL = new Uint8Array((MAP.n + 1) * (MAP.n + 1)), GR = new Uint8Array((MAP.n + 1) * (MAP.n + 1) * 4);   // ground type: 0 grass 1 dirt road 2 mud 3 puddle 4 forest floor 5 rock
function buildGround() { const N = MAP.n; buildLot();
  { let s = 0, n = 0; for (let x = LOT.x0; x <= LOT.x1; x += 20) for (let z = LOT.z0; z <= LOT.z1; z += 20) { s += rawHeight(x, z); n++; } LOT.y = s / n; }
  for (const P of PLACES) { let s = 0; for (let a = 0; a < 8; a++) s += rawHeight(P.at[0] + Math.cos(a) * 10, P.at[1] + Math.sin(a) * 10); P.h = s / 8; }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell; HG[j * (N + 1) + i] = rawHeight(x, z); }
  /* grade the roads: blend toward a smoothed height along each road */
  const sm = (x, z) => { let s = 0; for (const [dx, dz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) s += rawHeight(x + dx, z + dz); return s / 5; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell, [d, w, kd, sgn] = roadDist(x, z), k = j * (N + 1) + i;
    const r = roughAt(x, z), fl = fbm(x * .03, z * .03, 2);
    let t = 0; if (d < w * 2.2) { t = 1 - smooth(clamp((d - w) / (w * 1.2), 0, 1)); HG[k] = lerp(HG[k], sm(x, z) - .15, t);
      const rut = Math.abs(d - .86); if (d < w) HG[k] -= Math.max(0, .6 - rut) * .12; }
    { const o = k * 4; GR[o] = clamp(128 + sgn * Math.min(d, 10.5) * 12, 0, 255); GR[o + 1] = w * 40; GR[o + 2] = kd === 'gravel' ? 255 : 0; GR[o + 3] = d < 5 ? 255 : 0; }
    { const ex = Math.max(LOT.x0 - x, x - LOT.x1, 0), ez = Math.max(LOT.z0 - z, z - LOT.z1, 0), de = Math.hypot(ex, ez); if (de < 30) { const tp = 1 - smooth(clamp((de - 2) / 28, 0, 1)); HG[k] = lerp(HG[k], LOT.y - (de < .1 ? .06 : 0), tp); if (de < 4) t = 0; } }
    for (const P of PLACES) { const dp = Math.hypot(x - P.at[0], z - P.at[1]); if (dp < 24) { const tp = 1 - smooth(clamp((dp - 14) / 10, 0, 1)); HG[k] = lerp(HG[k], P.h, tp); if (dp < 16) t = Math.max(t, .6); } }
    /* ground fields for the shader (road, mud, puddle, forest, rock) and a ground type for the tyres */
    const forest = smooth(clamp((-(z + 110) + (fbm(x * .02, 3) - .5) * 60) / 25, 0, 1));
    const tP = Math.max(t, (() => { const [d2, w2] = roadDist(x, z, PUDDLE_ROADS); return d2 < w2 * 2.2 ? 1 - smooth(clamp((d2 - w2) / (w2 * 1.2), 0, 1)) : 0; })());
    const mudF = clamp(MUD_K * clamp((fl - .5 + r * .1) * 5, 0, 1) * clamp((fbm(x * .08 + 9, z * .08, 2) - .42) * 5, 0, 1) + tP * clamp((fbm(x * .1 + 4, z * .1, 2) - .45) * 4, 0, 1), 0, 1) * (1 - forest * .4);
    const pud = mudF * clamp((fbm(x * .15 + 2, z * .15 + 5, 2) - .46) * 7, 0, 1);
    if (pud > .3) HG[k] -= .05 * pud;
    const o = k * 4; GF[o] = t * 255; GF[o + 1] = mudF * 255; GF[o + 2] = pud * 255; GF[o + 3] = forest * 255;
    let g = 0; if (t > .55) g = 1; if (forest > .5 && t < .55) g = 4; if (mudF > .4) g = 2; if (pud > .3) g = 3;
    GT[k] = g; }
  applyAirstrips();
  for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * (N + 1) + i, sx = HG[k + 1] - HG[k - 1], sz = HG[k + N + 1] - HG[k - N - 1], sl = Math.hypot(sx, sz) / (2 * MAP.cell);
    if (sl > .7 && GT[k] !== 1) GT[k] = 5; GSL[k] = clamp((sl - .45) * 3, 0, 1) * 255; } }
function groundH(x, z) { if (inLot(x, z)) return lotH(x, z); const N = MAP.n, fx = clamp((x + MAP.half) / MAP.cell, 0, N - 1e-4), fz = clamp((z + MAP.half) / MAP.cell, 0, N - 1e-4), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * (N + 1) + i;
  /* on steep ground (a banked wall) a smooth curved surface through the heights round about, not two flat triangles: no creases for a tyre to
     catch. Flat ground keeps the triangles that match the mesh exactly */
  if ((typeof S === 'undefined' || S.raceBermSmooth !== false) && i > 0 && j > 0 && i < N - 2 && j < N - 2) { const a = HG[k], b = HG[k + 1], c = HG[k + N + 1], d = HG[k + N + 2], span = Math.max(a, b, c, d) - Math.min(a, b, c, d);
    if (span > 1.2) { const cr = (p0, p1, p2, p3, t) => p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))), row = r => { const q = k + r * (N + 1); return cr(HG[q - 1], HG[q], HG[q + 1], HG[q + 2], u); };
      const bc = cr(row(-1), row(0), row(1), row(2), v); return span > 2 ? bc : bc + ((u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)) - bc) * (2 - span) / .8; } }
  /* two triangles per cell, matching the mesh */
  if (u + v < 1) return HG[k] + (HG[k + 1] - HG[k]) * u + (HG[k + N + 1] - HG[k]) * v;
  return HG[k + N + 2] + (HG[k + N + 1] - HG[k + N + 2]) * (1 - u) + (HG[k + 1] - HG[k + N + 2]) * (1 - v); }
function groundN(x, z) { const e = inLot(x, z) ? .04 : .5; return V.norm([groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)]); }
function groundType(x, z) { if (inLot(x, z)) return 6; const N = MAP.n, i = clamp(Math.round((x + MAP.half) / MAP.cell), 0, N), j = clamp(Math.round((z + MAP.half) / MAP.cell), 0, N); return GT[j * (N + 1) + i]; }
const GRIP = [1, .95, .62, .5, .85, .8, 1.02];   // grass, dirt, mud, puddle, forest floor, rock, concrete   // grip of each ground type, times the tyre setting

/* places: pickups and drop-offs, each with a light */
const PLACES = [
  { id: 'farm', name: 'Farmhouse', at: [8, 368], kind: 'house' }, { id: 'pack', name: 'Packing shed', at: [-150, 250], kind: 'shed' },
  { id: 'press', name: 'Cider press', at: [-40, 6], kind: 'shed' }, { id: 'barn', name: 'Broken barn', at: [270, 120], kind: 'barn' },
  { id: 'wood', name: "Woodcutter's shed", at: [-240, -250], kind: 'shed' }, { id: 'cabin', name: 'Cabin', at: [60, -425], kind: 'cabin' },
  { id: 'gate', name: "Neighbour's gate", at: [375, 352], kind: 'gate' } ];
const CARGO_TYPES = {
  crate: { name: 'Wooden crate', size: [.8, .6, .6], kg: [25, 60], mu: .55, bounce: .15, art: 'crate' }, box: { name: 'Cardboard box', size: [.6, .45, .5], kg: [5, 25], mu: .45, bounce: .1, art: 'box' },
  bin: { name: 'Apple bin', size: [1.1, .7, 1.0], kg: [120, 300], mu: .5, bounce: .08, art: 'bin' }, sack: { name: 'Feed sack', size: [.8, .3, .5], kg: [20, 50], mu: .9, bounce: .02, art: 'sack' },
  barrel: { name: 'Barrel', size: [.6, .9, .6], kg: [40, 180], mu: .4, bounce: .2, art: 'barrel' }, stove: { name: 'Old stove', size: [.75, .9, .65], kg: [90, 150], mu: .35, bounce: .1, art: 'stove', fragile: .5 },
  fridge: { name: 'Fridge', size: [.75, 1.6, .7], kg: [70, 110], mu: .35, bounce: .1, art: 'fridge', fragile: .4 }, hay: { name: 'Hay bale', size: [1.0, .45, .5], kg: [20, 35], mu: .95, bounce: .05, art: 'hay' },
  tools: { name: 'Toolbox', size: [.55, .3, .3], kg: [15, 35], mu: .4, bounce: .2, art: 'tools' }, jugs: { name: 'Cider jugs', size: [.5, .45, .4], kg: [12, 20], mu: .5, bounce: .05, art: 'jugs', fragile: 1 } };
const FRICTION_TYPES = { wood: .55, cardboard: .45, metal: .3, rubber: 1.1, sack: .9, ice: .05, glue: 5 };

/* trees: orchards in rows on the plain and the hill's sunny side; a thick forest north of the crest */
const TREES = [];

/* ---------- airstrips: a paved runway along the east side (south to north) and a grass farm strip along the south edge ---------- */
const AIRSTRIPS = [{ name: 'East airstrip', a: [440, 430], b: [440, -430], w: 22, paved: true }, { name: 'Farm strip', a: [-390, 440], b: [110, 440], w: 18, paved: false }];
for (const A of AIRSTRIPS) { const d = V.sub([A.b[0], 0, A.b[1]], [A.a[0], 0, A.a[1]]); A.len = V.len(d); A.dir = [d[0] / A.len, d[2] / A.len]; }
/* where a point sits along (s) and across (o) a strip */
const stripCoord = (A, x, z) => { const dx = x - A.a[0], dz = z - A.a[1]; return [dx * A.dir[0] + dz * A.dir[1], -dx * A.dir[1] + dz * A.dir[0]]; };
function stripAt(x, z, pad = 0) { for (const A of AIRSTRIPS) { const [s, o] = stripCoord(A, x, z); if (s > -pad && s < A.len + pad && Math.abs(o) < A.w / 2 + pad) return A; } return null; }
/* the clearing around a strip and its approaches: no trees, no rocks */
function inStripClearing(x, z) { for (const A of AIRSTRIPS) { const [s, o] = stripCoord(A, x, z); const ext = s < 0 ? -s : s > A.len ? s - A.len : 0; if (s > -160 && s < A.len + 160 && Math.abs(o) < A.w / 2 + 22 + ext * .25) return true; } return false; }
function applyAirstrips() { const N = MAP.n;
  for (const A of AIRSTRIPS) {
    /* the ground along the centre line, smoothed hard and kept under a 1.5 % slope */
    const n = Math.ceil(A.len / 4) + 1, raw = [], P = [];
    for (let i = 0; i < n; i++) { const s = Math.min(A.len, i * 4); let h = 0; for (const o of [-8, 0, 8]) h += groundH(A.a[0] + A.dir[0] * s - A.dir[1] * o, A.a[1] + A.dir[1] * s + A.dir[0] * o); raw.push(h / 3); }
    for (let i = 0; i < n; i++) { let t = 0, c = 0; for (let k = -30; k <= 30; k++) { const j = clamp(i + k, 0, n - 1); t += raw[j]; c++; } P.push(t / c); }
    for (let it = 0; it < 3; it++) { for (let i = 1; i < n; i++) P[i] = clamp(P[i], P[i - 1] - .06, P[i - 1] + .06); for (let i = n - 2; i >= 0; i--) P[i] = clamp(P[i], P[i + 1] - .06, P[i + 1] + .06); }
    A.prof = P; A.h = s => { const f = clamp(s, 0, A.len) / 4, i = Math.min(n - 2, Math.floor(f)); return lerp(P[i], P[i + 1], f - i); };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell, [s, o] = stripCoord(A, x, z);
      const es = s < 0 ? -s : s > A.len ? s - A.len : 0, eo = Math.max(0, Math.abs(o) - A.w / 2 - 4); if (es > 30 || eo > 20) continue;
      const k = j * (N + 1) + i, t = (1 - smooth(clamp(eo / 20, 0, 1))) * (1 - smooth(clamp(es / 30, 0, 1))); HG[k] = lerp(HG[k], A.h(s), t);
      if (t > .99 && Math.abs(o) < A.w / 2 + 2) { GT[k] = A.paved ? 6 : 0; const q = k * 4; GF[q] = A.paved ? 200 : 0; GF[q + 1] = 0; GF[q + 2] = 0; GF[q + 3] = 0; } } } }
function placeTrees() { const R = rng(1234);
  const ok = (x, z, gap) => { if (roadDist(x, z)[0] < gap || inStripClearing(x, z)) return false; if (x > LOT.x0 - 12 && x < LOT.x1 + 12 && z > LOT.z0 - 12 && z < LOT.z1 + 12) return false; for (const P of PLACES) if (Math.hypot(x - P.at[0], z - P.at[1]) < 22) return false; return Math.abs(x) < 470 && Math.abs(z) < 470; };
  const blocks = [[-110, 300, 6, 9], [70, 320, 5, 8], [-40, 230, 7, 6], [150, 270, 6, 7], [-230, 160, 5, 7], [20, 110, 8, 5], [-120, 80, 6, 6], [200, 80, 5, 7], [-260, 40, 5, 6]];
  for (const [bx, bz, rows, cols] of blocks) { const ang = (R() - .5) * .5, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const lx = (c - cols / 2) * 8 + (R() - .5) * 1.2, lz = (r - rows / 2) * 9 + (R() - .5) * 1.2, x = bx + lx * ca - lz * sa, z = bz + lx * sa + lz * ca;
      if (R() < .08 || !ok(x, z, 5)) continue; TREES.push({ x, z, kind: 'apple', s: .9 + R() * .35, seed: Math.floor(R() * 1e6) }); } }
  for (let n = 0; n < 2600; n++) { const x = (R() - .5) * 930, z = -470 + R() * 360 + (R() < .3 ? R() * 60 : 0); if (z > -95 + fbm(x * .02, 5) * 40 || !ok(x, z, 3.2)) continue;
    let near = false; for (let k = TREES.length - 1; k >= Math.max(0, TREES.length - 60); k--) if (Math.hypot(TREES[k].x - x, TREES[k].z - z) < 4) { near = true; break; } if (near) continue;
    TREES.push({ x, z, kind: 'forest', s: 1 + R() * .7, seed: Math.floor(R() * 1e6) }); }
  for (let n = 0; n < 40; n++) { const x = (R() - .5) * 700, z = 120 + R() * 320; if (ok(x, z, 6)) TREES.push({ x, z, kind: 'apple', s: .8 + R() * .5, seed: Math.floor(R() * 1e6) }); }   // lone old trees on the plain
  for (const T of TREES) { T.y = groundH(T.x, T.z); T.r = .18 * T.s + .05; } }
/* a grid so nearby trees are quick to find */
const TGRID = new Map(); const tkey = (x, z) => Math.floor(x / 16) + ',' + Math.floor(z / 16);
function indexTrees() { for (const T of TREES) { const k = tkey(T.x, T.z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(T); } }
function treesNear(x, z) { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = TGRID.get((Math.floor(x / 16) + i) + ',' + (Math.floor(z / 16) + j)); if (L) out.push(...L); } return out; }

/* rocks and stumps you can hit: short upright cylinders, in a grid for quick lookup */
const OBST = [], OGRID = new Map();
function addObst(o) { if (typeof ONEAR !== 'undefined') ONEAR.clear(); OBST.push(o); const k = Math.floor(o.x / 16) + ',' + Math.floor(o.z / 16); if (!OGRID.has(k)) OGRID.set(k, []); OGRID.get(k).push(o); }
/* the 3x3 cells around a point, gathered once per cell and kept (the physics asks this many times a step) */
const ONEAR = new Map();
function obstNear(x, z) { const ck = Math.floor(x / 16) + ',' + Math.floor(z / 16); let c = ONEAR.get(ck); if (!c) { c = obstNear0(x, z); ONEAR.set(ck, c); } return c; }
function obstNear0(x, z) { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = OGRID.get((Math.floor(x / 16) + i) + ',' + (Math.floor(z / 16) + j)); if (L) out.push(...L); } return out; }
