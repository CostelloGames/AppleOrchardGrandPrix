/* ===== the second map: the island =====
   A square of open sea with one rough island in the middle. The far water is faked (the sea floor runs on to the horizon under the water
   line, like the farm's south sea). The south-west is the beach side: long sand, gentle slopes, palms, huts, umbrellas. The north-east is
   the rocky side: cliffs dropping straight into the sea, boulders, sea stacks, a lighthouse. An old volcano rises inland.
   Its own courses replace the farm's (Coast road, Volcano, Lagoon sprint, Jungle twist). Picked from the game menu (Options > World);
   the page reloads into it. Stored in localStorage 'aogpWorld' ('farm' or 'island'). */
const ISLAND = (() => { try { return localStorage.getItem('aogpWorld') === 'island'; } catch (e) { return false; } })();
/* the coastline: how far from the middle the shore is at each angle */
function isleCoastR(a) { return 400 + 30 * Math.sin(3 * a + 1) + 18 * Math.sin(5 * a + 2.3) + 14 * Math.sin(7 * a + .4) + 9 * Math.sin(11 * a + 1.7); }
/* 0 on the beach side (south-west), 1 on the rocky side (north-east) */
function isleRocky(x, z) { return smooth(clamp(((x - z) * .7071 + 40) / 160 + .5, 0, 1)); }
if (ISLAND) {
  AIRSTRIPS.length = 0; for (const P of PLACES) P.at = [480, 480]; LOT.x0 = LOT.x1 = LOT.z0 = LOT.z1 = 9e5;   /* none of the farm's flat pads */
  rawHeight = function (x, z) { const r = Math.hypot(x, z), a = Math.atan2(z, x), R = isleCoastR(a) + (fbm(a * 3 + 5, 1.3, 2) - .5) * 30, d = R - r, k = isleRocky(x, z);
    const bumps = ((fbm(x * .06, z * .06, 3) - .5) * (1 + 2.2 * k) + (fbm(x * .2 + 40, z * .2, 2) - .5) * (.15 + .5 * k)) * ROUGH_K;
    if (d < 0) { /* the sea: a shelf off the beach, deep straight off the rocks */ return Math.max(-7, -1.2 + d * (.06 + .3 * k)) + bumps * .3; }
    /* the shore: a long gentle beach on one side, a cliff on the other */
    const beach = -1.2 + Math.min(d, 34) * .11, cliff = -1.2 + 9.5 * smooth(clamp(d / 9, 0, 1)) + Math.min(d, 60) * .05, shore = beach + (cliff - beach) * k;
    const inland = smooth(clamp((d - 25) / 110, 0, 1)), vol = 30 * Math.exp(-((x - 90) ** 2 + (z + 80) ** 2) / (115 * 115)) - 7 * Math.exp(-((x - 90) ** 2 + (z + 80) ** 2) / (22 * 22)),
      hills = 9 * Math.exp(-((x + 160) ** 2 + (z + 170) ** 2) / (150 * 150)) + 7 * (fbm(x * .008 + 3, z * .008, 3) - .3) + k * 6 * (fbm(x * .02, z * .02 + 7, 2) - .3);
    return shore + inland * (vol + hills) + bumps; }; }
/* the island's courses */
function islePathCoast() { const P = []; for (let q = 0; q < 1100; q++) { const a = q / 1100 * Math.PI * 2, r = isleCoastR(a) - 52 - 8 * Math.sin(4 * a); P.push([Math.cos(a) * r, Math.sin(a) * r]); } return rallyResample(P, 6); }
if (ISLAND) { COURSES.length = 0;
  /* right round the island just in from the shore: sand and palms on one side, cliffs and spray on the other */
  COURSES.push({ id: 'coast', name: 'Coast road', bridge: false, jumpsN: 0, mudS: [], hw: 7, start: { frac: .62 }, build: () => islePathCoast(), smooth: 24 });
  /* up and round the old volcano, over the shoulder and down the far side */
  COURSES.push({ id: 'volcano', name: 'Volcano', bridge: false, jumpsN: 0, mudS: [], hw: 7, start: { frac: 0 }, build: () => rallyPathCP([[175, -80], [160, -20], [100, 15], [40, -10], [20, -70], [0, -130], [60, -175], [120, -165], [150, -130]], 4), smooth: 16 });
  /* flat out along the lagoon on the beach side */
  COURSES.push({ id: 'lagoon', name: 'Lagoon sprint', bridge: false, jumpsN: 0, mudS: [], hw: 8, start: { frac: 0 }, build: () => rallyPathCorners([[-240, 40, 38], [-70, 50, 32], [-60, 170, 32], [-150, 235, 34], [-245, 175, 34]]), smooth: 30, flat: true, pad: 40 });
  /* twisting through the trees on the western hills */
  COURSES.push({ id: 'jungle', name: 'Jungle twist', bridge: false, jumpsN: 0, mudS: [], hw: 6, start: { frac: 0 }, build: () => rallyPathCP([[-110, -120], [-40, -140], [-20, -195], [-60, -240], [-115, -215], [-165, -250], [-225, -205], [-200, -150], [-160, -165]], 4), smooth: 14 }); }
