/* ===== the third map: THE MOON =====
   Smooth grey ground with no small bumps, so long jumps land clean. Six mounds and plateaus of different sizes, each with long gradual
   slopes, separated by low valleys; one gigantic crater and two smaller ones. Gravity is one sixth of Earth's (switch moonGravity).
   The landing site sits in the middle of the west: the lander, the flag, footprints.
   One massive course, Tranquility, covers the whole map as a figure eight: the east loop runs round the gigantic crater, the west loop runs
   over three of the mounds and through both small craters, and the two cross at grade in the middle of the map.
   Picked from the game menu (WORLD); the page reloads into it. Stored in localStorage 'aogpWorld' = 'moon'. */
const MOON = (() => { try { return localStorage.getItem('aogpWorld') === 'moon'; } catch (e) { return false; } })();
const MOON_BASE = 34;
function worldNow() { return MOON ? 'moon' : (typeof HELL !== 'undefined' && HELL) ? 'hell' : (typeof BAJA !== 'undefined' && BAJA) ? 'baja' : (typeof ISLAND !== 'undefined' && ISLAND) ? 'island' : 'farm'; }
const MOON_MOUNDS = [   /* x, z, radius, height, how much of the radius is slope (1 = a round hill, less = a flat-topped plateau) */
  [-330, 330, 115, 22, .55], [-60, 400, 85, 14, .6], [390, 385, 105, 30, .95], [385, -380, 90, 16, .7], [-400, -60, 90, 18, .65], [60, -400, 100, 12, .5]];
const MOON_CRATERS = [   /* x, z, radius, depth, rim height */
  [250, 0, 150, 28, 9], [-350, -395, 60, 12, 4], [-205, 190, 55, 10, 4]];
const MOON_SITE = [-255, 35];
function moonRaw(x, z) { let h = MOON_BASE + 3 * (fbm(x * .004 + 11, z * .004 - 3, 2) - .5) + 1.2 * (fbm(x * .011 - 5, z * .011 + 8, 2) - .5);
  for (const [cx, cz, R, H, sl] of MOON_MOUNDS) { const d = Math.hypot(x - cx, z - cz); if (d < R) { const t = clamp((R - d) / (R * sl), 0, 1); h += H * smooth(t); } }
  for (const [cx, cz, R, D, rim] of MOON_CRATERS) { const r = Math.hypot(x - cx, z - cz) / R;
    if (r < 1) h += -D * (1 - r * r) + rim; else h += rim * Math.exp(-(((r - 1) / .28) ** 2));
  }
  /* the landing site: a gentle flat pad */
  const ds = Math.hypot(x - MOON_SITE[0], z - MOON_SITE[1]); if (ds < 60) { const t = smooth(clamp((60 - ds) / 30, 0, 1)); h += (MOON_BASE - h) * t; }
  /* small craters off the track, for looks only (shallow, wide, smooth) */
  return h; }
if (MOON) {
  AIRSTRIPS.length = 0; for (const P of PLACES) P.at = [5000, 5000]; LOT.x0 = LOT.x1 = LOT.z0 = LOT.z1 = 9e5;
  rawHeight = function (x, z) { let h = moonRaw(x, z); for (const [cx, cz, R] of MOON_SMALL) { const r = Math.hypot(x - cx, z - cz) / R; if (r < 1.6) h += r < 1 ? -1.6 * (1 - r * r) + .5 : .5 * Math.exp(-(((r - 1) / .3) ** 2)); } return h; };
  COURSES.length = 0;
  /* the Moon look, always, on the Moon */
  { const i = RT_MAPS.findIndex(K => K.name === 'The Moon'); if (i >= 0 && +(S.raceMap ?? 0) !== i) S.raceMap = i; }
  COURSES.push({ id: 'tranq', name: 'Tranquility', bridge: false, jumpsN: 0, mudS: [], hw: 16, start: { frac: 0 }, smooth: 30, pad: 40, moon: true,
    build: () => rallyPathCP([[-420, -110], [-405, 60], [-415, 190], [-330, 330], [-200, 435], [-30, 425], [15, 330], [-80, 255], [-205, 190], [-140, 95], [-60, 40], [0, 0], [60, -60], [130, -200], [250, -250],
      [380, -185], [430, 0], [380, 185], [250, 250], [130, 200], [60, 60], [0, 0], [-60, -60], [-130, -200], [-230, -330], [-350, -395], [-430, -260]].filter((p, i, A) => !(p[0] === 0 && p[1] === 0)), 6),
    gaps: [{ at: [-410, -10], H: 2.2, up: 26, gap: 50, dn: 70, bowl: true }, { at: [430, 60], H: 2.2, up: 26, gap: 50, dn: 70, bowl: true }] });
}
/* small craters for looks, kept away from the course */
const MOON_SMALL = [[-120, -300, 22], [140, -300, 18], [180, 330, 26], [-300, 120, 16], [-430, 420, 20], [90, 440, 14], [460, -230, 16], [-60, 150, 12], [320, -470, 18], [-470, -470, 15]];
/* the ground: plain regolith, no fields, no mud, no puddles, no woods */
if (MOON) { const bg = buildGround; buildGround = function () { bg.apply(this, arguments); const N = MAP.n;
  for (let k = 0; k < (N + 1) * (N + 1); k++) { const o = k * 4; GF[o] = 0; GF[o + 1] = 0; GF[o + 2] = 0; GF[o + 3] = 0; if (GT[k] !== 5) GT[k] = 0; } }; }
/* one sixth of Earth's gravity on the Moon */
function moonGravK() { return MOON && S.moonGravity !== false ? 1 / 6 : 1; }
/* the landing site: the lander (gold foil descent stage, legs and footpads, the grey ascent stage), the flag, footprints */
function moonSite() { const b = MB(), [x0, z0] = MOON_SITE, y0 = groundH(x0, z0), at = (dx, dy, dz) => [x0 + dx, y0 + dy, z0 + dz];
  const GOLD = [214, 168, 52], FOIL = [190, 140, 40], GREY = [182, 182, 186], DARK = [60, 60, 66], WHITE = [236, 236, 236];
  /* descent stage: an octagon-ish box wrapped in foil */
  mbBox(b, at(0, 2.6, 0), [2.1, .9, 2.1], GOLD, 39); for (const r of [0, Math.PI / 4]) mbBox(b, at(0, 2.6, 0), [2.4, .8, 1.3], FOIL, 39, null, v => Q.rot(Q.axis([0, 1, 0], r + Math.PI / 8), v));
  /* legs: angled struts down to round pads */
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), top = [c * 1.9, 2.4, s * 1.9], pad = [c * 4.2, .15, s * 4.2], mid = [(top[0] + pad[0]) / 2, (top[1] + pad[1]) / 2, (top[2] + pad[2]) / 2], dv = [pad[0] - top[0], pad[1] - top[1], pad[2] - top[2]], L = Math.hypot(...dv);
    const q = Q.mul(Q.axis([0, 1, 0], Math.atan2(dv[0], dv[2])), Q.axis([1, 0, 0], Math.atan2(Math.hypot(dv[0], dv[2]), dv[1])));
    mbBox(b, at(...mid), [.09, L / 2, .09], GREY, 11, null, v => Q.rot(q, v)); mbBox(b, at(pad[0], .1, pad[2]), [.45, .1, .45], GREY, 11); }
  /* the ladder on the front leg, the engine bell under */
  for (let k = 0; k < 6; k++) mbBox(b, at(2.4 + k * .25, .6 + k * .3, 2.4 + k * .25), [.4, .03, .05], GREY, 11, null, v => Q.rot(Q.axis([0, 1, 0], -Math.PI / 4), v));
  mbBox(b, at(0, 1.4, 0), [.6, .4, .6], DARK, 11);
  /* ascent stage: angular grey cabin, black windows, a dish, a hatch */
  mbBox(b, at(0, 4.4, 0), [1.6, .95, 1.3], GREY, 11); mbBox(b, at(.4, 4.6, 1.3), [.55, .35, .08], [20, 20, 26], 11); mbBox(b, at(-.5, 4.6, 1.3), [.45, .35, .08], [20, 20, 26], 11);
  mbBox(b, at(0, 3.9, 1.38), [.5, .45, .06], [150, 150, 156], 11); mbBox(b, at(-1.3, 5.6, -.6), [.04, .6, .04], DARK, 11); mbBox(b, at(-1.3, 6.25, -.6), [.45, .06, .45], WHITE, 11);
  mbBox(b, at(1.2, 5.5, -.7), [.3, .2, .3], [120, 120, 126], 11);
  /* the flag: a pole, a crossbar holding it out, stripes and a blue corner with white stars */
  const fx = 9, fz = 5; mbBox(b, at(fx, 2.2, fz), [.05, 2.2, .05], WHITE, 11); mbBox(b, at(fx + 1.1, 4.3, fz), [1.1, .03, .03], WHITE, 11);
  for (let r = 0; r < 13; r++) mbBox(b, at(fx + 1.1, 4.25 - r * .1 - .05, fz), [1.1, .05, .02], r % 2 ? WHITE : [190, 30, 40], 11);
  mbBox(b, at(fx + .5, 3.95, fz + .02), [.48, .35, .03], [30, 40, 120], 11);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) mbBox(b, at(fx + .14 + i * .18, 3.68 + j * .17, fz + .05), [.03, .03, .01], WHITE, 39);
  /* footprints and a few bootprint trails from the lander to the flag and out to an experiment package */
  const R = rng(9); for (let k = 0; k < 120; k++) { const t = k / 120, path = t < .5 ? [2.6 + (fx - 2.6) * t * 2, 2.6 + (fz - 2.6) * t * 2] : [fx + (t - .5) * 2 * -14, fz + (t - .5) * 2 * 10];
    mbBox(b, at(path[0] + (k % 2 ? .3 : -.3) + (R() - .5) * .3, .02, path[1] + (R() - .5) * .3), [.14, .015, .3], [70, 70, 76], 11); }
  mbBox(b, at(-5, .3, 15), [.6, .3, .4], GOLD, 39); mbBox(b, at(-5, .75, 15), [.35, .15, .35], GREY, 11); mbBox(b, at(-4.4, 1.2, 15.2), [.03, .8, .03], GREY, 11);
  return mbFinish(b); }
if (MOON) frameStep('pre', 'moon site', () => { if (!MESH.moonx && MESH.ground) try { MESH.moonx = moonSite(); } catch (e) { console.warn('moon site', e); MESH.moonx = { tris: 0 }; } });
