/* ===== the fourth map: THE BAJA =====
   One race, one enormous lap (about 6 km) that fills the whole map, built to the Figure eight's measured feel:
     - corners: sweepers of 85 to 110 m radius (the Figure eight's loops are 100 m), turning about 300 to 450 degrees a kilometre
     - straights: 150 to 300 m between bends (the Figure eight's crossing straights are about 250 m)
     - hills: the same rolling farm land, grades mostly under 12%, the steepest around 20%
     - bumps: held at the Figure eight's level everywhere (the farm normally gets rougher out towards its edges)
     - a jump every 300 m or so, a mud stretch every 500 m, and the sea along the south beach
   Six long legs sweep east and west across the map, linked by hairpin sweepers, and the lap closes along the west edge.
   Picked from the game menu (WORLD); the page reloads into it. Stored in localStorage 'aogpWorld' = 'baja'. */
const BAJA = (() => { try { return localStorage.getItem('aogpWorld') === 'baja'; } catch (e) { return false; } })();
const BAJA_R = 85, BAJA_X0 = -250, BAJA_X1 = 350, BAJA_LANES = [-425, -255, -85, 85, 255, 425];
function bajaCP() { const P = [], wig = (k, x) => { const t = (x - BAJA_X0) / (BAJA_X1 - BAJA_X0), u = (t - .25) / .5; return u <= 0 || u >= 1 ? 0 : (k % 2 ? -1 : 1) * 45 * .5 * (1 - Math.cos(u * Math.PI * 2)); };   /* each leg: a straight, a long jog out and back (about 100 m radius), a straight */
  BAJA_LANES.forEach((z, k) => { const east = k % 2 === 0, xs = []; for (let x = BAJA_X0; x <= BAJA_X1 + 1; x += 50) xs.push(x); if (!east) xs.reverse();
    for (const x of xs) P.push([x, z + (k === 0 || k === BAJA_LANES.length - 1 ? wig(k, x) * .5 : wig(k, x))]);
    if (k < BAJA_LANES.length - 1) { const zc = (z + BAJA_LANES[k + 1]) / 2, xe = east ? BAJA_X1 + BAJA_R : BAJA_X0 - BAJA_R; P.push([east ? BAJA_X1 + BAJA_R * .72 : BAJA_X0 - BAJA_R * .72, zc - BAJA_R * .7]); P.push([xe, zc]); P.push([east ? BAJA_X1 + BAJA_R * .72 : BAJA_X0 - BAJA_R * .72, zc + BAJA_R * .7]); } });
  /* the way home: a long sweeper off the beach, north up the west edge (two bends in it), and a sweeper back onto the first leg */
  P.push([-345, 400], [-415, 310], [-430, 180], [-400, 60], [-425, -70], [-435, -200], [-410, -320], [-345, -400]);
  return P; }
if (BAJA) {
  AIRSTRIPS.length = 0; for (const P of PLACES) P.at = [5000, 5000]; LOT.x0 = LOT.x1 = LOT.z0 = LOT.z1 = 9e5;
  /* the farm's own land, but as bumpy everywhere as it is round the Figure eight */
  const rEight = roughAt(RALLY.O[0], RALLY.O[1]);
  rawHeight = function (x, z) {
    const hill = 40 * Math.exp(-Math.pow(z / 150, 2)) * (.75 + .25 * Math.sin(x * .007 + 1.3)) + 14 * Math.exp(-Math.pow((z + 60) / 60, 2) - Math.pow((x - 150) / 120, 2));
    const plain = 5 * fbm(x * .006 + 7, z * .006 + 3), north = z < -120 ? -(z + 120) * .03 + 8 * fbm(x * .01, z * .01 + 9) : 0;
    const r = S.bajaEvenBumps === false ? roughAt(x, z) : rEight, bumps = ((fbm(x * .06, z * .06, 3) - .5) * (.4 + 3.2 * r * r) + (fbm(x * .2 + 40, z * .2, 2) - .5) * (.08 + .6 * r)) * ROUGH_K;
    const edge = Math.max(0, Math.max(Math.abs(x), -z) - 470) * .6 - Math.max(0, z - 470) * .16;
    return hill + plain + north + bumps + edge; };
  COURSES.length = 0;
  const mud = []; for (let s = 350; s < 5800; s += 520) mud.push([s, s + 42]);
  COURSES.push({ id: 'baja', name: 'Baja', bridge: false, bumpK: 1, jumpsN: 20, mudS: mud, start: { frac: 0 }, build: () => rallyPathCP(bajaCP(), 6) });
}
