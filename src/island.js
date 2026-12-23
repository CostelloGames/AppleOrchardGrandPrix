/* ===== the second map: the island =====
   A square of open sea with one rough island in the middle. The far water is faked (the sea floor runs on to the horizon under the water
   line, like the farm's south sea). The south-west is the beach side: long sand, gentle slopes, palms, huts, umbrellas. The north-east is
   the rocky side: cliffs dropping straight into the sea, boulders, sea stacks, a lighthouse. An old volcano rises inland.
   Its own courses replace the farm's (Coast road, Volcano, Lagoon sprint, Jungle twist). Picked from the game menu (Options > World);
   the page reloads into it. Stored in localStorage 'aogpWorld' ('farm' or 'island'). */
const ISLAND = (() => { try { return localStorage.getItem('aogpWorld') === 'island'; } catch (e) { return false; } })();
/* the coastline: how far from the middle the shore is at each angle */
function isleCoastR(a) { return 400 + 30 * Math.sin(3 * a + 1) + 18 * Math.sin(5 * a + 2.3) + 14 * Math.sin(7 * a + .4) + 9 * Math.sin(11 * a + 1.7); }
/* the volcano: a real cone, 80 m high, steep near the top, with a crater (lava in it on the lava looks) */
const ISLE_V = { x: 90, z: -80, H: 80, R: 170, cr: 26 };
function isleVolcano(x, z) { const r = Math.hypot(x - ISLE_V.x, z - ISLE_V.z); if (r >= ISLE_V.R) return 0; const cone = ISLE_V.H * Math.pow(1 - r / ISLE_V.R, 1.5) + (fbm(x * .05, z * .05, 2) - .5) * 3 * (r / ISLE_V.R);
  if (r < ISLE_V.cr) { const rim = ISLE_V.H * Math.pow(1 - ISLE_V.cr / ISLE_V.R, 1.5); return rim - 12 * (1 - (r / ISLE_V.cr) ** 2); } return cone; }
/* how far in from the shore a point is (negative out at sea) */
function isleInland(x, z) { const a = Math.atan2(z, x); return isleCoastR(a) + (fbm(a * 3 + 5, 1.3, 2) - .5) * 30 - Math.hypot(x, z); }
/* channels of sea that cut the island into three: the Coast road crosses each on a bridge (the ground stays up along the road there,
   and the bridge is drawn over it). [polyline of points], half width of open water */
const ISLE_CH = [[[470, 175], [260, 185], [120, 205], [20, 290], [-30, 480]], [[480, -50], [300, -110], [232, -220], [222, -480]]], ISLE_CHW = 15;
function isleChDist(x, z) { let best = 1e9, bi = -1; ISLE_CH.forEach((L, ci) => { for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; bi = ci; } } }); return [best, bi]; }
/* where the Coast road crosses the channels: the bridge spots (centre, direction along the road) */
const ISLE_X = (() => { const out = [], N = 1100; let prev = null; for (let q = 0; q <= N; q++) { const a = q / N * Math.PI * 2, r = isleCoastR(a) - 52 - 8 * Math.sin(4 * a), p = [Math.cos(a) * r, Math.sin(a) * r], [d, ci] = isleChDist(p[0], p[1]);
    if (d < 6 && !out.some(o => Math.hypot(o.c[0] - p[0], o.c[1] - p[1]) < 60)) { const a2 = a + .01, r2 = isleCoastR(a2) - 52 - 8 * Math.sin(4 * a2), p2 = [Math.cos(a2) * r2, Math.sin(a2) * r2], l = Math.hypot(p2[0] - p[0], p2[1] - p[1]); out.push({ c: p, u: [(p2[0] - p[0]) / l, (p2[1] - p[1]) / l], ci }); } } return out; })();
function isleOnBridge(x, z, wid) { for (const X of ISLE_X) { const dx = x - X.c[0], dz = z - X.c[1], al = dx * X.u[0] + dz * X.u[1], la = -dx * X.u[1] + dz * X.u[0]; if (Math.abs(al) < 46 && Math.abs(la) < wid) return X; } return null; }
/* 0 on the beach side (south-west), 1 on the rocky side (north-east) */
function isleRocky(x, z) { return smooth(clamp(((x - z) * .7071 + 40) / 160 + .5, 0, 1)); }
if (ISLAND) {
  AIRSTRIPS.length = 0; for (const P of PLACES) P.at = [480, 480]; LOT.x0 = LOT.x1 = LOT.z0 = LOT.z1 = 9e5;   /* none of the farm's flat pads */
  rawHeight = function (x, z) { const r = Math.hypot(x, z), a = Math.atan2(z, x), R = isleCoastR(a) + (fbm(a * 3 + 5, 1.3, 2) - .5) * 30, d = R - r, k = isleRocky(x, z);
    const bumps = ((fbm(x * .06, z * .06, 3) - .5) * (1 + 2.2 * k) + (fbm(x * .2 + 40, z * .2, 2) - .5) * (.15 + .5 * k)) * ROUGH_K;
    if (d < 0) { /* the sea: a shelf off the beach, deep straight off the rocks */ return Math.max(-7, -1.2 + d * (.06 + .3 * k)) + bumps * .3; }
    /* the shore: a long gentle beach on one side, a cliff on the other */
    const beach = -1.2 + Math.min(d, 56) * .075, cliff = -1.2 + 9.5 * smooth(clamp(d / 9, 0, 1)) + Math.min(d, 60) * .05, shore = beach + (cliff - beach) * k;
    const inland = smooth(clamp((d - 25) / 110, 0, 1)), vol = isleVolcano(x, z),
      hills = 9 * Math.exp(-((x + 160) ** 2 + (z + 170) ** 2) / (150 * 150)) + 7 * (fbm(x * .008 + 3, z * .008, 3) - .3) + k * 6 * (fbm(x * .02, z * .02 + 7, 2) - .3);
    let h = shore + inland * (vol + hills) + bumps;
    /* the channels: open water between the islands, except right under the Coast road's bridges */
    const [dc] = isleChDist(x, z); if (dc < ISLE_CHW + 30 && !isleOnBridge(x, z, 9)) { const t = smooth(clamp((dc - ISLE_CHW) / 30, 0, 1)); h = Math.min(h, -4 + (h + 4) * t); }
    return h; }; }
/* the island's courses */
function islePathCoast() { const P = []; for (let q = 0; q < 1100; q++) { const a = q / 1100 * Math.PI * 2, r = isleCoastR(a) - 52 - 8 * Math.sin(4 * a); P.push([Math.cos(a) * r, Math.sin(a) * r]); } return rallyResample(P, 6); }
if (ISLAND) { COURSES.length = 0;
  /* right round the island just in from the shore: sand and palms on one side, cliffs and spray on the other */
  /* island roads: wide, so you can see where you're going (switch isleWideRoads; off = the old narrow tracks) */
  const S_ISLE_HW = w => { try { return JSON.parse(localStorage.getItem('orchardSettings') || '{}').isleWideRoads === false ? { 13: 7, 11: 6.5, 12: 8 }[w] : w; } catch (e) { return w; } };
  COURSES.push({ id: 'coast', name: 'Coast road', bridge: false, jumpsN: 0, mudS: [], hw: S_ISLE_HW(13), start: { frac: .62 }, build: () => islePathCoast(), smooth: 24 });
  /* up and round the old volcano, over the shoulder and down the far side */
  COURSES.push({ id: 'volcano', name: 'Volcano', bridge: false, jumpsN: 0, mudS: [], hw: S_ISLE_HW(11), start: { frac: 0 }, build: () => rallyPathCP([[175, -80], [160, -20], [100, 15], [40, -10], [20, -70], [0, -130], [60, -175], [120, -165], [150, -130]], 4), smooth: 16 });
  /* flat out along the lagoon on the beach side */
  COURSES.push({ id: 'lagoon', name: 'Lagoon sprint', bridge: false, jumpsN: 0, mudS: [], hw: S_ISLE_HW(12), start: { frac: 0 }, build: () => rallyPathCorners([[-240, 40, 38], [-70, 50, 32], [-60, 170, 32], [-150, 235, 34], [-245, 175, 34]]), smooth: 30, flat: true, pad: 40 });
  /* twisting through the trees on the western hills */
  COURSES.push({ id: 'jungle', name: 'Jungle twist', bridge: false, jumpsN: 0, mudS: [], hw: S_ISLE_HW(11), start: { frac: 0 }, build: () => rallyPathCP([[-110, -120], [-40, -140], [-20, -195], [-60, -240], [-115, -215], [-165, -250], [-225, -205], [-200, -150], [-160, -165]], 4), smooth: 14 }); }

/* the ground's fields on the island: woods (jungle on the tropical looks, pine woods in the highlands) in patches inland, never on the beach;
   bare rock on the volcano's upper slopes and the cliffs (the steepness already does that) */
if (ISLAND) { const bg = buildGround; buildGround = function () { bg.apply(this, arguments); const N = MAP.n;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -MAP.half + i * MAP.cell, z = -MAP.half + j * MAP.cell, k = j * (N + 1) + i, o = k * 4, d = isleInland(x, z), vr = Math.hypot(x - ISLE_V.x, z - ISLE_V.z);
    const inl = smooth(clamp((d - 58) / 25, 0, 1)) * (1 - smooth(clamp((130 - vr) / 40, 0, 1))), patch = smooth(clamp((fbm(x * .012 + 4, z * .012 - 2, 3) - .24) * 5, 0, 1)), f = inl * patch;
    GF[o + 3] = f * 255; if (vr < 155) GSL[k] = Math.max(GSL[k], 255 * smooth(clamp((155 - vr) / 30, 0, 1)));   /* the volcano is bare rock and ash */ if (d < 30) { GF[o + 1] = 0; GF[o + 2] = 0; } if (GT[k] === 4 && f < .5) GT[k] = 0; if (f > .5 && GT[k] === 0) GT[k] = 4; if (GT[k] === 2 || GT[k] === 3) { if (d < 30) GT[k] = 0; } } }; }

/* island roads: a dirt road that stands out from the sand, the lava and the heather (switch isleWideRoads) */
function isleRoadPal(K) { if (typeof MOON !== 'undefined' && MOON && K && K.pal) { if (K._mp) return K._mp; const p = K.pal.slice(), r = [.27, .26, .27]; p[9] = r[0]; p[10] = r[1]; p[11] = r[2]; p[12] = r[0] * .75; p[13] = r[1] * .75; p[14] = r[2] * .75; return (K._mp = p); }   /* the Moon: a dark, churned track through the pale dust */
  if (!(typeof ISLAND !== 'undefined' && ISLAND) || S.isleWideRoads === false || !K || !K.pal) return K.pal; if (K._ip) return K._ip;
  const p = K.pal.slice(), g = p[0] + p[1] + p[2], road = K.isle === 'lava' ? [.50, .26, .17] : K.isle === 'scot' ? [.55, .42, .28] : g > 2.2 ? [.66, .48, .30] : [.58, .44, .30];
  p[9] = road[0]; p[10] = road[1]; p[11] = road[2]; p[12] = road[0] * .8; p[13] = road[1] * .8; p[14] = road[2] * .8; return (K._ip = p); }
