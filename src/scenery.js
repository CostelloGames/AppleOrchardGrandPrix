/* ===== crossed-plane scenery: palms, cactuses, pines, candy, crystals =====
   Each one is two or three flat upright shapes crossed through the same trunk, so it reads as a solid tree from any side and costs a few
   dozen triangles. They are set in place (they never turn to face you), have no hit box, and stand well back from every course.
   The kind comes from the map look (RT_MAPS[..].scen); the list of spots is made once per course. Switch: Settings > Graphics > Scenery. */
const SCEN = { key: '', lists: {} };
/* one flat shape standing in a vertical plane turned by yaw a; pts are [across, up] in tree units, drawn from the tree's foot (X,Y,Z) */
function scPoly(b, X, Y, Z, a, s, pts, col, off, mt) { const ca = Math.cos(a) * s, sa = Math.sin(a) * s, ox = off ? -Math.sin(a) * off * s : 0, oz = off ? Math.cos(a) * off * s : 0, id = pts.map(q => mbVert(b, [X + ox + q[0] * ca, Y + q[1] * s, Z + oz + q[0] * sa], col, mt || 10));
  for (let k = 1; k + 1 < id.length; k++) b.i.push(id[0], id[k], id[k + 1]); }
const SC_KINDS = {
  /* a spooky forest: tall black pines, gnarled bare trees, glowing jack-o'-lanterns and leaning tombstones */
  spooky(b, X, Y, Z, s, R, C) { const q = R(), a0 = R() * 3.14;
    if (q < .5) { SC_KINDS.pine(b, X, Y, Z, s * 1.5, R, C); return; }
    if (q < .78) { const h = 5 + R() * 2.5; for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, lean = (R() - .5) * 1.8; scPoly(b, X, Y, Z, a, s, [[-.45, 0], [.45, 0], [.22 + lean, h], [-.22 + lean, h + .2]], [30, 22, 34]);
        for (let t = 0; t < 5; t++) { const sd = t % 2 ? -1 : 1, y0 = 1.6 + t * .9 + R() * .4, len = 1.4 + R() * 2, ty = y0 + 1 + R() * 1.8, ox = lean * y0 / h; scPoly(b, X, Y, Z, a, s, [[sd * .15 + ox, y0], [sd * .15 + ox, y0 + .4], [sd * (.2 + len) + ox, ty], [sd * (.1 + len) + ox, ty - .35]], [30, 22, 34]); } }
      scPoly(b, X, Y, Z, a0, s, [[-.18, 1.4], [.18, 1.4], [.2, 2.3], [0, 2.7], [-.2, 2.3]], [10, 6, 12], .05); scPoly(b, X, Y, Z, a0, s, [[-.1, 1.6], [.1, 1.6], [0, 2]], [255, 150, 30], .08); return; }
    if (q < .9) { const r = .3 + R() * .22; for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, o = []; for (let t = 0; t < 12; t++) o.push([Math.cos(t / 12 * 6.2832) * r, r * .85 + Math.sin(t / 12 * 6.2832) * r * .85]); scPoly(b, X, Y, Z, a, s, o, [236, 110, 20]); scPoly(b, X, Y, Z, a, s, [[-r * .5, r * .95], [-r * .1, r * .95], [-r * .3, r * 1.35]], [255, 232, 80], .04); scPoly(b, X, Y, Z, a, s, [[r * .1, r * .95], [r * .5, r * .95], [r * .3, r * 1.35]], [255, 232, 80], .04); scPoly(b, X, Y, Z, a, s, [[-r * .5, r * .5], [r * .5, r * .5], [r * .3, r * .3], [0, r * .4], [-r * .3, r * .3]], [255, 232, 80], .04); } return; }
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.5, 0], [.5, 0], [.5, 1.1], [.3, 1.4], [-.3, 1.4], [-.5, 1.1]], [130, 130, 140]); scPoly(b, X, Y, Z, a, s, [[-.05, .5], [.05, .5], [.05, 1.1], [.2, 1.1], [.2, 1.2], [-.2, 1.2], [-.2, 1.1], [-.05, 1.1]], [70, 70, 80], .04); } },
  /* the moon: grey boulders, and now and then a gold-foil lander on four legs */
  moon(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14;
    if (R() < .86) { const w = .8 + R() * 1.6, h = .5 + R() * 1.3; for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, v = 120 + R() * 40; scPoly(b, X, Y, Z, a, s, [[-w, 0], [-w * .8, h * .8], [-w * .2, h * 1.1], [w * .5, h * .9], [w, h * .3], [w * .9, 0]], [v, v, v + 8]); scPoly(b, X, Y, Z, a, s, [[-w * .6, h * .3], [-w * .2, h * 1.02], [w * .3, h * .5]], [v * .6, v * .6, v * .66], .04); } return; }
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, P = (pts, c, o) => scPoly(b, X, Y, Z, a, s * 1.2, pts, c, o);
      P([[-1.2, 2], [1.2, 2], [1.2, 4], [-1.2, 4]], [226, 176, 64]); P([[-1, 4], [1, 4], [.6, 4.9], [-.6, 4.9]], [200, 200, 206]); P([[-.5, 2.6], [.5, 2.6], [.5, 3.4], [-.5, 3.4]], [60, 60, 70], .04);
      for (const sd of [-1, 1]) P([[sd * 1.1, 2], [sd * 1.3, 2], [sd * 2.3, 0], [sd * 2.1, 0]], [180, 182, 190]); P([[1.2, 3.8], [3.3, 4.8], [3.3, 4.6], [1.2, 3.6]], [210, 210, 216]); } },
  /* a hurricane: bent palms and flying wreckage (sheets, boards) hanging in the air */
  storm(b, X, Y, Z, s, R, C) { if (R() < .5) { SC_KINDS.palm(b, X, Y, Z, s, R, C); return; } const a = R() * 3.14, h = 1.2 + R() * 5.5, ro = R() * 6.28, ca = Math.cos(ro), sa = Math.sin(ro);
    scPoly(b, X, Y, Z, a, s, [[-1.2, -.5], [1.2, -.4], [1.1, .5], [-1.3, .4]].map(q => [q[0] * ca - q[1] * sa, h + q[0] * sa + q[1] * ca]), C.d); scPoly(b, X, Y, Z, a, s, [[-.8, -.3], [.8, -.25], [.7, .3], [-.8, .25]].map(q => [q[0] * ca - q[1] * sa, h + q[0] * sa + q[1] * ca]), [96, 70, 50], .05); },
  /* hell: jagged flames, crossed planes, orange with a yellow heart; now and then a black spike */
  hell(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = 2.6 + R() * 3.2;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; if (R() < .22) { scPoly(b, X, Y, Z, a, s, [[-.7, 0], [.7, 0], [.1, h * 1.9]], [26, 12, 14]); continue; }
      const tip = (R() - .5) * .8; scPoly(b, X, Y, Z, a, s, [[-1.1, 0], [-.7, h * .55], [-.95, h * .75], [-.25, h * .62], [-.1 + tip, h * 1.25], [.3, h * .7], [.85, h * .95], [.75, h * .5], [1.1, 0]], C.a);
      scPoly(b, X, Y, Z, a, s, [[-.6, 0], [-.35, h * .4], [0 + tip * .5, h * .78], [.4, h * .4], [.6, 0]], C.b, .05); } },
  /* a catering level: big chafing dishes (a silver dome on a rack over two flames) and waiters in black vests and red bow ties */
  catering(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14;
    if (R() < .62) { for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, dome = []; for (let q = 0; q <= 10; q++) dome.push([Math.cos(q / 10 * 3.1416) * 1.3, 1 + Math.sin(q / 10 * 3.1416) * .95]);
        scPoly(b, X, Y, Z, a, s, [[-1.4, .9], [1.4, .9], [1.4, 1.05], [-1.4, 1.05]], [120, 124, 134]); scPoly(b, X, Y, Z, a, s, dome, C.s); scPoly(b, X, Y, Z, a, s, [[-.5, 1.7], [-.1, 1.92], [-.3, 1.5]], [250, 252, 255], .04); scPoly(b, X, Y, Z, a, s, [[-.12, 1.95], [.12, 1.95], [.12, 2.12], [-.12, 2.12]], [120, 124, 134]);
        for (const sd of [-1, 1]) { scPoly(b, X, Y, Z, a, s, [[sd * 1.15 - .06, 0], [sd * 1.15 + .06, 0], [sd * 1.15 + .06, .95], [sd * 1.15 - .06, .95]], [120, 124, 134]); scPoly(b, X, Y, Z, a, s, [[sd * .5 - .2, .3], [sd * .5 + .2, .3], [sd * .5, .85]], [255, 160, 30]); } } return; }
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, P = (pts, c, o) => scPoly(b, X, Y, Z, a, s, pts, c, o), hd = []; for (let q = 0; q < 10; q++) hd.push([Math.cos(q / 10 * 6.2832) * .28, 1.75 + Math.sin(q / 10 * 6.2832) * .32]);
      P([[-.3, .08], [-.05, .08], [-.05, .95], [-.32, .95]], [24, 24, 28]); P([[.05, .08], [.3, .08], [.32, .95], [.05, .95]], [24, 24, 28]); P([[-.42, .9], [.42, .9], [.4, 1.55], [-.4, 1.55]], [248, 248, 246]); P([[-.4, .95], [-.1, .95], [-.05, 1.5], [-.38, 1.5]], [20, 20, 24], .03); P([[.1, .95], [.4, .95], [.38, 1.5], [.05, 1.5]], [20, 20, 24], .03);
      P(hd, [244, 200, 168]); P([[-.3, 1.95], [.3, 1.95], [.28, 2.1], [-.28, 2.1]], [28, 20, 16]); P([[-.2, 1.5], [0, 1.58], [-.2, 1.66]], C.r, .05); P([[.2, 1.5], [0, 1.58], [.2, 1.66]], C.r, .05); P([[-.7, 1.1], [-.44, 1.4], [-.44, 1.1]], [248, 248, 246]); P([[.7, 1.5], [.44, 1.4], [.44, 1.1]], [248, 248, 246]); P([[.44, 1.45], [.95, 1.7], [.95, 1.5]], [248, 248, 246]); P([[.7, 1.62], [1.2, 1.62], [1.2, 1.7], [.7, 1.7]], [210, 214, 222]); } },
  /* Romania: dark pines, and now and then a fairy-tale tower with a red cone roof */
  romania(b, X, Y, Z, s, R, C) { if (R() > .17) { SC_KINDS.pine(b, X, Y, Z, s, R, C); return; } const a0 = R() * 3.14;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, P = (pts, c, o) => scPoly(b, X, Y, Z, a, s * 1.9, pts, c, o);
      P([[-.9, 0], [.9, 0], [.9, 5], [-.9, 5]], [168, 158, 146]); P([[-1.1, 5], [1.1, 5], [0, 8.4]], [172, 44, 34]); P([[-.2, 3], [.2, 3], [.2, 3.9], [-.2, 3.9]], [40, 34, 36], .04); P([[-.2, 1.4], [.2, 1.4], [.2, 2.1], [-.2, 2.1]], [40, 34, 36], .04); P([[-.8, 4.7], [.8, 4.7], [.8, 5], [-.8, 5]], [120, 110, 104], .04); } },
  /* nightmare: twisted dead trees with glowing angry eyes, and now and then a tall pole with a huge bloodshot eye that watches the road */
  dead(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, circ = (cx, cy, r, n) => { const o = []; for (let q = 0; q < n; q++) o.push([cx + Math.cos(q / n * 6.2832) * r, cy + Math.sin(q / n * 6.2832) * r]); return o; };
    if (R() < .22) { for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.14, 0], [.14, 0], [.1, 5.6], [-.1, 5.6]], C.t); scPoly(b, X, Y, Z, a, s, circ(0, 6.6, 1.7, 14), C.w, .03); scPoly(b, X, Y, Z, a, s, circ(0, 6.6, .9, 12), C.r, .06); scPoly(b, X, Y, Z, a, s, circ(0, 6.6, .42, 10), [8, 4, 10], .09); for (let v = 0; v < 5; v++) { const an = v * 1.26 + R(); scPoly(b, X, Y, Z, a, s, [[Math.cos(an) * 1.6, 6.6 + Math.sin(an) * 1.6], [Math.cos(an + .05) * 1.6, 6.6 + Math.sin(an + .05) * 1.6], [Math.cos(an) * 1, 6.6 + Math.sin(an) * 1], [Math.cos(an - .05) * 1, 6.6 + Math.sin(an - .05) * 1]], C.r, .05); } } return; }
    const h = 4.6 + R() * 2;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, lean = (R() - .5) * 1.4; scPoly(b, X, Y, Z, a, s, [[-.4, 0], [.4, 0], [.2 + lean, h], [-.2 + lean, h + .2]], C.t);
      for (let q = 0; q < 4; q++) { const sd = q % 2 ? -1 : 1, y0 = 1.4 + q * 1.0 + R() * .5, len = 1.2 + R() * 1.8, ty = y0 + .9 + R() * 1.8; scPoly(b, X, Y, Z, a, s, [[sd * .12 + lean * y0 / h, y0], [sd * .12 + lean * y0 / h, y0 + .45], [sd * (.12 + len) + lean * y0 / h, ty]], C.t); } }
    for (const sd of [-1, 1]) scPoly(b, X, Y, Z, a0, s, [[sd * .32, 2.1], [sd * .08, 2.0], [sd * .1, 2.45], [sd * .34, 2.7]], C.e, .05), scPoly(b, X, Y, Z, a0, s, [[sd * .2, 2.15], [sd * .14, 2.15], [sd * .15, 2.4]], [20, 4, 8], .08);
    scPoly(b, X, Y, Z, a0, s, [[-.3, 1.3], [-.15, 1.5], [0, 1.25], [.15, 1.5], [.3, 1.3], [.15, 1.1], [0, 1.3], [-.15, 1.1]], [200, 20, 30], .05); },
  /* a toxic drum: two crossed upright planes of a barrel, black bands, a glowing green rim and skull dot, and a green puddle at its foot */
  drum(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = 1.1 * s, w = .42 * s;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), Q = (u0, u1, y0, y1, col) => { const v = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(q => mbVert(b, [X + q[0] * ca, Y + q[1], Z + q[0] * sa], col, 10)); b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
      Q(-w, w, 0, h, C.a); Q(-w, w, h * .38, h * .5, C.b); Q(-w, w, h * .72, h * .8, C.b); Q(-w * .9, w * .9, h, h * 1.04, C.g); Q(-w * .22, w * .22, h * .52, h * .7, C.g); }
    const p = [0, 1, 2, 3, 4, 5].map(k => mbVert(b, [X + Math.cos(k * 1.047) * w * 2.4, Y + .03, Z + Math.sin(k * 1.047) * w * 2.4], C.g, 10)); for (let k = 1; k < 5; k++) b.i.push(p[0], p[k], p[k + 1]); },
  /* a leaning trunk and drooping fronds, two planes at right angles */
  palm(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, lean = (R() - .5) * 1.2, h = 4.8 + R() * 1.4;
      scPoly(b, X, Y, Z, a, s, [[-.15, 0], [.15, 0], [lean + .09, h], [lean - .09, h]], C.t);
      for (const sd of [-1, 1]) for (let f = 0; f < 3; f++) { const mx = [1.2, 1.4, 1.0][f], my = [.8, .35, -.3][f], tx = [2.5, 2.7, 1.9][f], ty = [.1, -.9, -2][f];
        scPoly(b, X, Y, Z, a, s, [[lean, h], [lean + sd * mx, h + my + .32], [lean + sd * tx, h + ty], [lean + sd * mx, h + my - .24]], (f + (sd > 0 ? 1 : 0)) % 2 ? C.a : C.b); } } },
  /* the tropics: mostly palms (some with coconuts), flowering hibiscus bushes, and now and then a striped beach umbrella */
  tropic(b, X, Y, Z, s, R, C) { const q = R(), a0 = R() * 3.14;
    if (q < .58) { SC_KINDS.palm(b, X, Y, Z, s * (.9 + R() * .45), R, C); if (R() < .5) for (let k = 0; k < 3; k++) scPoly(b, X, Y, Z, a0, s, [[-.2 + k * .2, 5.0], [k * .2, 4.8], [.2 + k * .2, 5.0], [k * .2, 5.2]], [120, 84, 40], .12); return; }
    if (q < .88) { const rr = 1.1 + R() * .5, cy = 1.1 + rr * .5; for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, pts = []; for (let n = 0; n < 9; n++) pts.push([Math.cos(n / 9 * 6.283) * rr * 1.25, cy + Math.sin(n / 9 * 6.283) * rr]);
        scPoly(b, X, Y, Z, a, s, pts, k ? C.a : C.b); for (let f = 0; f < 6; f++) { const fx = (R() - .5) * rr * 1.8, fy = cy + (R() - .5) * rr * 1.4, fr = .22 + R() * .12, col = R() < .5 ? C.c : C.d;
          scPoly(b, X, Y, Z, a, s, [[fx - fr, fy], [fx, fy - fr], [fx + fr, fy], [fx, fy + fr]], col, .1); scPoly(b, X, Y, Z, a, s, [[fx - fr, fy], [fx, fy - fr], [fx + fr, fy], [fx, fy + fr]], col, -.1); } } return; }
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.05, 0], [.05, 0], [.05, 2.6], [-.05, 2.6]], [235, 232, 220]);
      for (let w = 0; w < 6; w++) { const x0 = -1.8 + w * .6; scPoly(b, X, Y, Z, a, s, [[0, 3.1], [x0, 2.3], [x0 + .6, 2.3]], w % 2 ? C.e : [250, 248, 240]); } } },
  /* a tall saguaro with two arms, two planes at right angles */
  cactus(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h0 = 2.8 + R() * 1.4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2, h = h0 * (k ? .92 : 1);
      scPoly(b, X, Y, Z, a, s, [[-.27, 0], [.27, 0], [.27, h - .3], [0, h], [-.27, h - .3]], C.a);
      for (const sd of [-1, 1]) { const y0 = h * (sd < 0 ? .36 : .5), rc = .8, up = h * (sd < 0 ? .36 : .26), xo = sd * (.27 + rc);
        scPoly(b, X, Y, Z, a, s, [[sd * .27, y0], [xo, y0], [xo, y0 + .32], [sd * .27, y0 + .32]], C.b);
        scPoly(b, X, Y, Z, a, s, [[xo - sd * .3, y0], [xo, y0], [xo, y0 + up], [xo - sd * .15, y0 + up + .28], [xo - sd * .3, y0 + up]], C.a); } } },
  /* a pine: three tiers, each a green skirt under a white snowy tip */
  pine(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = .9 + R() * .4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2;
      scPoly(b, X, Y, Z, a, s, [[-.14, 0], [.14, 0], [.14, 1.4], [-.14, 1.4]], C.t);
      for (let t = 0; t < 3; t++) { const v0 = 1 + t * 1.15, v1 = v0 + 2.1 * h, w = 1.5 - t * .32, vm = v0 + (v1 - v0) * .5;
        scPoly(b, X, Y, Z, a, s, [[-w, v0], [w, v0], [w * .5, vm], [-w * .5, vm]], C.a); scPoly(b, X, Y, Z, a, s, [[-w * .5, vm], [w * .5, vm], [0, v1]], C.b); } } },
  /* a round-topped tree: three planes, a canopy of eight sides in one of three colours */
  round(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, col = [C.a, C.b, C.c][Math.floor(R() * 3)], rr = 1.4 + R() * .5;
    for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI / 3; scPoly(b, X, Y, Z, a, s, [[-.16, 0], [.16, 0], [.12, 2.4], [-.12, 2.4]], C.t);
      const pts = []; for (let q = 0; q < 8; q++) pts.push([Math.cos(q * Math.PI / 4 + .39) * rr, 3.2 + Math.sin(q * Math.PI / 4 + .39) * rr * .9]); scPoly(b, X, Y, Z, a, s, pts, col); } },
  /* an apple tree: a short trunk under a wide round crown, with red apples stuck on both faces of each plane */
  apple(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, rr = 1.7 + R() * .4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.2, 0], [.2, 0], [.16, 1.9], [-.16, 1.9]], C.t);
      const pts = []; for (let q = 0; q < 8; q++) pts.push([Math.cos(q * Math.PI / 4 + .39) * rr * 1.1, 3 + Math.sin(q * Math.PI / 4 + .39) * rr * .85]); scPoly(b, X, Y, Z, a, s, pts, k ? C.a : C.b);
      for (let n = 0; n < 4; n++) { const ax = (R() - .5) * rr * 1.5, ay = 2.4 + R() * 1.3, ap = [[ax - .2, ay - .17], [ax + .2, ay - .17], [ax, ay + .24]]; for (const o of [-.04, .04]) scPoly(b, X, Y, Z, a, s, ap, C.c, o); } } },
  /* a tall rock spire */
  spire(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = 3.6 + R() * 3;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-1.1, 0], [1.1, 0], [.62, h * .55], [.18, h], [-.3, h * .86], [-.7, h * .5]], k ? C.b : C.a); } },
  /* a glowing crystal, a long diamond */
  crystal(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, h = 3 + R() * 2.4, col = [C.a, C.b, C.c][Math.floor(R() * 3)];
    for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI / 3, hh = h * (1 - k * .18); scPoly(b, X, Y, Z, a, s, [[-.5, 0], [.5, 0], [.62, hh * .5], [0, hh], [-.62, hh * .5]], k ? col : C.a); } },
  /* a lollipop: a cream stick under a round swirl of eight wedges */
  candy(b, X, Y, Z, s, R, C) { const a0 = R() * 3.14, r = 1 + R() * .5, cy = 3.3 + r * .4;
    for (let k = 0; k < 2; k++) { const a = a0 + k * Math.PI / 2; scPoly(b, X, Y, Z, a, s, [[-.08, 0], [.08, 0], [.08, cy], [-.08, cy]], C.t);
      for (let q = 0; q < 8; q++) { const t0 = q * Math.PI / 4, t1 = t0 + Math.PI / 4; scPoly(b, X, Y, Z, a, s, [[0, cy], [Math.cos(t0) * r, cy + Math.sin(t0) * r], [Math.cos(t1) * r, cy + Math.sin(t1) * r]], q % 2 ? C.a : C.b); } } }
};
/* where they stand: clumps along both sides of the course, set back from every course, and a few farther out to make the world feel big */
function sceneryList(dense) { const nm = RALLY.course.name + (dense ? '+' : ''); if (SCEN.lists[nm]) return SCEN.lists[nm];
  const hw = RALLY.hw, P = RALLY.path, R = rng(4242 + nm.length * 31), out = [], taken = new Set(), kx = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
  const add = (x, z) => { if (out.length >= (dense ? 380 : 240) || Math.abs(x) > 465 || Math.abs(z) > 465 || rallyDist(x, z) < hw + 9 || taken.has(kx(x, z))) return; taken.add(kx(x, z)); out.push({ x, z, y: groundH(x, z), s: .85 + R() * .6, seed: Math.floor(R() * 1e6) }); };
  for (let n = 0; n < P.length; n += 2) { const p = P[n]; for (const sd of [-1, 1]) { const dens = fbm(p.s * .012 + (sd > 0 ? 7 : 57), 3.3, 2); if (dens < (dense ? .3 : .42)) continue;
    const cnt = dense ? 3 : dens > .55 ? 2 : 1; for (let t = 0; t < cnt; t++) { if (R() > .8) continue; const o = hw + 10 + R() * 34; add(p.x + p.n[0] * sd * o + (R() - .5) * 4, p.z + p.n[1] * sd * o + (R() - .5) * 4); } } }
  for (let n = 0; n < 900 && out.length < (dense ? 300 : 170); n++) { const p = P[Math.floor(R() * P.length)], sd = R() < .5 ? -1 : 1, o = hw + 46 + R() * 150; add(p.x + p.n[0] * sd * o, p.z + p.n[1] * sd * o); }
  return SCEN.lists[nm] = out; }
/* a city block: tall flat fronts stand along both sides of the road, close in, so you drive down a canyon of buildings. Each front is one big upright
   quad that follows the road, with painted-on window rows, a shop awning and a few lit windows. Where another part of the track crosses, the fronts stop, so a
   crossing becomes a street corner. Flat, hit-free, and about a dozen quads each. */
function buildCity(b, C) { const NE = [[255, 60, 200], [60, 240, 255], [255, 230, 60], [255, 90, 60]], P = RALLY.path, M = P.length, hw = RALLY.hw, R = rng(9091), off = hw + 6, STEP = 10, cols = C.f || [[196, 92, 72], [226, 188, 96], [86, 132, 190], [150, 150, 160], [214, 120, 150], [92, 168, 120], [232, 226, 210]];
  const Q = (A, B, y0, y1, col, o, side, pa, pb, mt) => { const ax = A[0] - (o ? pa.n[0] * side * o : 0), az = A[1] - (o ? pa.n[1] * side * o : 0), bx = B[0] - (o ? pb.n[0] * side * o : 0), bz = B[1] - (o ? pb.n[1] * side * o : 0);
    const i0 = mbVert(b, [ax, y0, az], col, mt || 10), i1 = mbVert(b, [bx, y0, bz], col, mt || 10), i2 = mbVert(b, [bx, y1, bz], col, mt || 10), i3 = mbVert(b, [ax, y1, az], col, mt || 10); b.i.push(i0, i1, i2, i0, i2, i3); };
  const wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99, others = COURSES.filter(c => c !== RALLY.course);
  const blocked = (x, z, i) => { for (const c of others) if (rallyDistC(c, x, z) < hw + 7) return true; for (let j = 0; j < M; j += 2) { const d = Math.abs(j - i), dd = Math.min(d, M - d); if (dd > 40 && (P[j].x - x) ** 2 + (P[j].z - z) ** 2 < (hw + 7) ** 2) return true; } return false; };
  for (let i = 0; i < M; i += STEP) { const pa = P[i], pb = P[(i + STEP) % M]; for (const sd of [-1, 1]) {
    const A = [pa.x + pa.n[0] * sd * off, pa.z + pa.n[1] * sd * off], B = [pb.x + pb.n[0] * sd * off, pb.z + pb.n[1] * sd * off], Mx = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    if (Math.abs(A[0]) > 470 || Math.abs(A[1]) > 470 || Math.abs(B[0]) > 470 || Math.abs(B[1]) > 470 || blocked(A[0], A[1], i) || blocked(B[0], B[1], i) || blocked(Mx[0], Mx[1], i)) continue;
    const ya = groundH(A[0], A[1]), yb = groundH(B[0], B[1]), ym = groundH(Mx[0], Mx[1]), lo = Math.min(ya, yb, ym); if (lo < wl) continue;
    const r = rng(i * 131 + (sd > 0 ? 7 : 3)), H = (C.H0 || 20) + r() * (C.H1 || 34), y0 = lo - 3, base = lo, wall = cols[Math.floor(r() * cols.length)], dk = wall.map(v => v * .62), ld = wall.map(v => Math.min(255, v * 1.12));
    const wallStart=b.p.length;
    const side = sd;
    /* the wall itself, then a darker roof ledge, a shop awning, rows of window ribbons, and a few lit windows; each sits a hair nearer the road */
    Q(A, B, y0, base + H, wall, 0, side, pa, pb); Q(A, B, base + H - 1.4, base + H + .6, C.neon ? NE[(i >> 1) % 4] : dk, .12, side, pa, pb, C.neon ? 39 : 0);
    Q(A, B, base + 3.2, base + 4.2, r() < .5 ? [220, 50, 50] : [40, 90, 200], .3, side, pa, pb); Q(A, B, base + .2, base + 3, [58, 52, 60], .15, side, pa, pb);
    const rows = Math.min(C.rows || 7, Math.floor((H - 7) / 4.2)); for (let k = 0; k < rows; k++) { const v = base + 5.6 + k * 4.2; Q(A, B, v, v + 2, C.neon ? NE[(k + i) % 4] : [44, 62, 94], .2, side, pa, pb, C.neon ? 39 : 0); }
    for (let k = 0; k < 3; k++) { const v = base + 5.6 + Math.floor(r() * Math.max(1, rows)) * 4.2, u = .1 + r() * .7, w = .08; const a2 = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], b2 = [A[0] + (B[0] - A[0]) * (u + w), A[1] + (B[1] - A[1]) * (u + w)]; Q(a2, b2, v, v + 2, [255, 226, 120], .3, side, pa, pb, C.neon ? 39 : 0); }
    const len=Math.hypot(B[0]-A[0],B[1]-A[1]) || 1;
    brkScenery(b,wallStart,{x:Mx[0],y:lo,z:Mx[1]});
    const wallProp=b.props[b.props.length-1];
    wallProp.axis=[(B[0]-A[0])/len,0,(B[1]-A[1])/len];
    wallProp.half=len/2;
  } } }
/* the amusement park: big flat fairground fronts stand across the road with a hole for the road, so you drive through a giant gorilla's mouth, a shark, a snowy
   mountain tunnel or a rainbow gate. Nothing is solid: they are painted flats, you pass straight through. A few ferris wheels turn up beside the road. */
function buildPark(b) { const P = RALLY.path, M = P.length, hw = RALLY.hw, others = COURSES.filter(c => c !== RALLY.course), ow = hw + 3.2, OH = 7.5, W = ow + 17, wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99;
  const bl = (x, z, i) => { for (const c of others) if (rallyDistC(c, x, z) < hw + 7) return true; for (let j = 0; j < M; j += 2) { const d = Math.abs(j - i), dd = Math.min(d, M - d); if (dd > 40 && (P[j].x - x) ** 2 + (P[j].z - z) ** 2 < (hw + 8) ** 2) return true; } return false; };
  const Q = (a, c, d, e, col) => { const i0 = mbVert(b, a, col, 10), i1 = mbVert(b, c, col, 10), i2 = mbVert(b, d, col, 10), i3 = mbVert(b, e, col, 10); b.i.push(i0, i1, i2, i0, i2, i3); }, T = (a, c, d, col) => { b.i.push(mbVert(b, a, col, 10), mbVert(b, c, col, 10), mbVert(b, d, col, 10)); };
  const RB = [[226, 40, 40], [250, 140, 30], [252, 214, 40], [60, 180, 70], [50, 110, 230], [150, 70, 210]];
  for (let i = 24, g = 0; i < M - 12; i += 56, g++) { const p = P[i], t = p.t, n = p.n, kind = g % 4, gc = groundH(p.x, p.z), R = rng(777 + g * 53);
    let bad = gc < wl; for (const u of [-W, -W / 2, 0, W / 2, W]) if (bl(p.x + n[0] * u, p.z + n[1] * u, i)) bad = true; if (bad || Math.abs(p.x) > 440 || Math.abs(p.z) > 440) continue;
    const X = (u, y, o) => [p.x + n[0] * u - t[0] * (o || 0), y, p.z + n[1] * u - t[1] * (o || 0)], H = kind === 1 ? 32 : 24, au = u => Math.abs(u) / W;
    const top = u => kind === 0 ? H * Math.sqrt(Math.max(0, 1 - au(u) ** 2 * .85)) : kind === 1 ? H * Math.pow(Math.max(0, 1 - au(u)), 1.05) * (1 + .1 * Math.sin(u * 1.9)) : kind === 2 ? H * .8 * Math.sqrt(Math.max(0, 1 - au(u) ** 2)) + 9 * Math.max(0, 1 - Math.abs(u - 7) / 5) : 15 + 6 * Math.sqrt(Math.max(0, 1 - au(u) ** 2));
    for (let u = -W; u < W - .01; u += 2) { const um = u + 1, inO = Math.abs(um) < ow, y0 = inO ? gc + OH : groundH(p.x + n[0] * um, p.z + n[1] * um) - 2.5, yt = gc + top(um); if (yt <= y0 + .4) continue;
      const fr = [R() * 14 - 7], j = fr[0]; let bands;
      if (kind === 0) { const face = Math.abs(um) < ow + 4.5, lip = Math.abs(um) < ow + 1.7; const fur = [76 + j, 54 + j, 42 + j], sk = [150 + j, 112 + j, 84 + j]; bands = lip && !inO ? [[y0, gc + OH + 1.6, [176, 30, 44]], [gc + OH + 1.6, yt, sk]] : inO ? [[y0, y0 + 1.6, [176, 30, 44]], [y0 + 1.6, yt, sk]] : [[y0, yt, face ? sk : fur]]; }
      else if (kind === 1) { const sn = gc + H * .62, rk = [118 + j, 106 + j, 100 + j]; bands = inO ? (yt > sn ? [[y0, sn, rk], [sn, yt, [244, 246, 250]]] : [[y0, yt, rk]]) : yt > sn ? [[y0, sn, rk], [sn, yt, [244, 246, 250]]] : [[y0, yt, rk]]; if (!inO && Math.abs(um) < ow + 1.4) bands = [[y0, gc + OH + 1.4, [40, 34, 40]], [gc + OH + 1.4, yt, rk]]; }
      else if (kind === 2) { bands = inO ? [[y0, y0 + 1.6, [190, 40, 56]], [y0 + 1.6, yt, [96 + j, 128 + j, 168 + j]]] : [[y0, Math.min(yt, gc + 7), [236, 240, 244]], [Math.min(yt, gc + 7), yt, [96 + j, 128 + j, 168 + j]]]; if (yt <= gc + 7) bands = [[y0, yt, [236, 240, 244]]]; }
      else { bands = []; for (let y = y0, k = Math.floor((y0 - gc) / 2.5); y < yt - .01; k++) { const ya = Math.max(y0, gc + k * 2.5), yb = Math.min(yt, gc + (k + 1) * 2.5); if (yb > ya) bands.push([ya, yb, RB[((k % 6) + 6) % 6]]); y = gc + (k + 1) * 2.5; } }
      for (const [ya, yb, col] of bands) if (yb > ya) Q(X(u, ya), X(u + 2, ya), X(u + 2, yb), X(u, yb), col); }
    /* faces and features, set a little toward the oncoming side */
    const O = .3, ey = gc + OH;
    if (kind === 0) { for (const sd of [-1, 1]) { Q(X(sd * 7 - 2.4, ey + 8, O), X(sd * 7 + 2.4, ey + 8, O), X(sd * 7 + 2.4, ey + 11, O), X(sd * 7 - 2.4, ey + 11, O), [250, 250, 245]); Q(X(sd * 7 - 1.1, ey + 8.4, O + .1), X(sd * 7 + 1.1, ey + 8.4, O + .1), X(sd * 7 + 1.1, ey + 10.2, O + .1), X(sd * 7 - 1.1, ey + 10.2, O + .1), [20, 16, 16]); Q(X(sd * 2.6 - .9, ey + 2.4, O), X(sd * 2.6 + .9, ey + 2.4, O), X(sd * 2.6 + .9, ey + 4, O), X(sd * 2.6 - .9, ey + 4, O), [40, 30, 26]); }
      Q(X(-12, ey + 11, O), X(12, ey + 11, O), X(12, ey + 12.8, O), X(-12, ey + 12.8, O), [44, 30, 24]); for (const sd of [-1, 1]) T(X(sd * (ow - .2), ey, O), X(sd * (ow - 2), ey, O), X(sd * (ow - 1.1), ey - 3.2, O), [250, 250, 240]); }
    else if (kind === 1) { T(X(-1.2, gc + H * 1.0 - 1, O), X(1.2, gc + H * 1.0 - 1, O), X(0, gc + H * 1.0 + 5, O), [226, 40, 40]); for (const sd of [-1, 1]) T(X(sd * 9 - 2.5, gc + 4, O), X(sd * 9 + 2.5, gc + 4, O), X(sd * 9, gc + 12, O), [40, 140, 60]); }
    else if (kind === 2) { for (const sd of [-1, 1]) { Q(X(sd * 9 - 1.4, ey + 4, O), X(sd * 9 + 1.4, ey + 4, O), X(sd * 9 + 1.4, ey + 6.8, O), X(sd * 9 - 1.4, ey + 6.8, O), [250, 250, 245]); Q(X(sd * 9 - .7, ey + 4.4, O + .1), X(sd * 9 + .7, ey + 4.4, O + .1), X(sd * 9 + .7, ey + 6, O + .1), X(sd * 9 - .7, ey + 6, O + .1), [10, 10, 12]); }
      for (let k = -ow + 1.2; k < ow - 1; k += 2.6) T(X(k, ey, O), X(k + 2.2, ey, O), X(k + 1.1, ey - 3.4, O), [252, 252, 248]); }
    else { T(X(-4, gc + 17, O), X(4, gc + 17, O), X(0, gc + 25, O), [252, 214, 40]); T(X(-4, gc + 20.5, O), X(4, gc + 20.5, O), X(0, gc + 13, O), [252, 214, 40]); }
    /* every other gate gets a ferris wheel beside the road */
    if (g % 2 === 1) { const sd = (g & 2) ? 1 : -1, cx = p.x + n[0] * sd * (hw + 38) + t[0] * 18, cz = p.z + n[1] * sd * (hw + 38) + t[1] * 18; if (rallyDist(cx, cz) > hw + 24 && groundH(cx, cz) > wl) { const cy = groundH(cx, cz) + 21, r = 16, A = (a, rr, o) => [cx + t[0] * Math.cos(a) * rr - n[0] * sd * (o || 0), cy + Math.sin(a) * rr, cz + t[1] * Math.cos(a) * rr - n[1] * sd * (o || 0)], gy = groundH(cx, cz) - 2;
        for (let k = 0; k < 28; k++) { const a0 = k / 28 * 6.2832, a1 = (k + 1) / 28 * 6.2832; Q(A(a0, r), A(a1, r), A(a1, r - 1), A(a0, r - 1), [235, 235, 240]); }
        for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; Q(A(a - .02, 0, .2), A(a + .02, 0, .2), A(a + .02, r, .2), A(a - .02, r, .2), [200, 200, 210]); }
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, c0 = A(a, r + .6, .3); const px = c0[0], py = c0[1] - 3.2, pz = c0[2]; Q([px - t[0] * 1.5, py, pz - t[1] * 1.5], [px + t[0] * 1.5, py, pz + t[1] * 1.5], [px + t[0] * 1.5, py + 3, pz + t[1] * 1.5], [px - t[0] * 1.5, py + 3, pz - t[1] * 1.5], RB[k % 6]); }
        for (const q of [-1, 1]) Q([cx + t[0] * q * 11, gy, cz + t[1] * q * 11], [cx + t[0] * (q * 11 + 1.6), gy, cz + t[1] * (q * 11 + 1.6)], [cx + t[0] * .8, cy, cz + t[1] * .8], [cx - t[0] * .8, cy, cz - t[1] * .8], [150, 60, 60]); } }
  } }
/* inside the body: you drive in through a giant face's mouth, down a throat of ribs, past sideways lungs, a heart, a stomach, a liver and kidneys, along the intestines
   (a rib every few metres), and out through a big pair of cheeks just before the finish line. All flat painted flats with no hit boxes. */
function buildBody(b) { const P = RALLY.path, M = P.length, hw = RALLY.hw, others = COURSES.filter(c => c !== RALLY.course), ow = hw + 3.2, OH = 7.5, W = ow + 17, sI = RALLY.startIdx || 0, wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99;
  const bl = (x, z, i) => { for (const c of others) if (rallyDistC(c, x, z) < hw + 7) return true; for (let j = 0; j < M; j += 2) { const d = Math.abs(j - i), dd = Math.min(d, M - d); if (dd > 40 && (P[j].x - x) ** 2 + (P[j].z - z) ** 2 < (hw + 8) ** 2) return true; } return false; };
  const Q = (a, c, d, e, col) => { const i0 = mbVert(b, a, col, 10), i1 = mbVert(b, c, col, 10), i2 = mbVert(b, d, col, 10), i3 = mbVert(b, e, col, 10); b.i.push(i0, i1, i2, i0, i2, i3); };
  const STEP = 7, N = Math.floor((M - 16) / STEP);
  for (let k = 0; k <= N; k++) { const i = (sI + 8 + k * STEP) % M, p = P[i], n = p.n, t = p.t, gc = groundH(p.x, p.z), face = k === 0, butt = k === N; if (gc < wl || Math.abs(p.x) > 450 || Math.abs(p.z) > 450) continue;
    let bad = false; for (const u of [-W, 0, W]) if (bl(p.x + n[0] * u, p.z + n[1] * u, i)) bad = true; if (bad && !face && !butt) continue;
    const X = (u, y, o) => [p.x + n[0] * u - t[0] * (o || 0), y, p.z + n[1] * u - t[1] * (o || 0)], R = rng(31 + k * 17), au = u => Math.abs(u) / W;
    if (!face && !butt) { const RW = ow + 4.4, j0 = k % 2 ? [226, 112, 128] : [204, 84, 106]; for (let u = -RW; u < RW - .01; u += 2) { const um = u + 1, inO = Math.abs(um) < ow, y0 = inO ? gc + OH : groundH(p.x + n[0] * um, p.z + n[1] * um) - 2.5, yt = gc + OH + 5.5 + 2.5 * (1 - Math.abs(um) / RW); if (yt > y0 + .4) { Q(X(u, y0), X(u + 2, y0), X(u + 2, yt), X(u, yt), Math.abs(um) > ow ? j0.map(v => v * .85) : j0); } } continue; }
    const H = face ? 26 : 18, top = u => face ? H * Math.sqrt(Math.max(0, 1 - au(u) ** 2 * .8)) : H * Math.sqrt(Math.max(0, 1 - Math.pow((Math.abs(u) - W * .5) / (W * .62), 2))) + 1;
    for (let u = -W; u < W - .01; u += 2) { const um = u + 1, inO = Math.abs(um) < ow, lip = Math.abs(um) < ow + 1.8, y0 = inO ? gc + OH : groundH(p.x + n[0] * um, p.z + n[1] * um) - 2.5, yt = gc + top(um); if (yt <= y0 + .4) continue; const j = R() * 12 - 6; let bands;
      if (face) { const sk = [244 + j / 2, 196 + j, 166 + j], hr = [92, 52, 30]; bands = inO ? [[y0, y0 + 1.6, [190, 40, 60]], [y0 + 1.6, yt - 4.5, sk], [yt - 4.5, yt, hr]] : lip ? [[y0, gc + OH + 1.6, [190, 40, 60]], [gc + OH + 1.6, yt - 4.5, sk], [yt - 4.5, yt, hr]] : [[y0, yt - 4.5, sk], [yt - 4.5, yt, hr]]; }
      else { const sk = [244, 172 + j, 168 + j]; bands = lip ? [[y0, yt, [150, 52, 76]]] : [[y0, yt, sk]]; if (Math.abs(um) > ow + 1.8 && Math.abs(um) < ow + 3.4) bands = [[y0, yt, [226, 130, 136]]]; }
      for (const [ya, yb, col] of bands) if (yb > ya) Q(X(u, ya), X(u + 2, ya), X(u + 2, yb), X(u, yb), col); }
    const O = .3, ey = gc + OH;
    if (face) { for (const sd of [-1, 1]) { Q(X(sd * 7.5 - 2.8, ey + 8, O), X(sd * 7.5 + 2.8, ey + 8, O), X(sd * 7.5 + 2.8, ey + 11.4, O), X(sd * 7.5 - 2.8, ey + 11.4, O), [250, 250, 248]); Q(X(sd * 7.5 - 1.3, ey + 8.4, O + .1), X(sd * 7.5 + 1.3, ey + 8.4, O + .1), X(sd * 7.5 + 1.3, ey + 11, O + .1), X(sd * 7.5 - 1.3, ey + 11, O + .1), [60, 120, 220]); Q(X(sd * 7.5 - .6, ey + 9, O + .2), X(sd * 7.5 + .6, ey + 9, O + .2), X(sd * 7.5 + .6, ey + 10.4, O + .2), X(sd * 7.5 - .6, ey + 10.4, O + .2), [10, 10, 14]);
        Q(X(sd * 7.5 - 3.4, ey + 12.4, O), X(sd * 7.5 + 3.4, ey + 12.4, O), X(sd * 7.5 + 3.4, ey + 13.6, O), X(sd * 7.5 - 3.4, ey + 13.6, O), [92, 52, 30]); Q(X(sd * 2.2 - .9, ey + 2.6, O), X(sd * 2.2 + .9, ey + 2.6, O), X(sd * 2.2 + .9, ey + 4.4, O), X(sd * 2.2 - .9, ey + 4.4, O), [150, 80, 70]); }
      Q(X(-1.2, ey + 4, O), X(1.2, ey + 4, O), X(2.2, ey + 8.4, O), X(-2.2, ey + 8.4, O), [226, 160, 134]); for (let u = -ow + .4; u < ow - 1; u += 1.7) Q(X(u, ey - 2.4, O), X(u + 1.5, ey - 2.4, O), X(u + 1.5, ey, O), X(u, ey, O), [252, 252, 246]); }
    else { Q(X(-.2, gc, O), X(.2, gc, O), X(.2, gc + H * .7, O), X(-.2, gc + H * .7, O), [150, 52, 76]); } }
  /* the organs: sideways sprites along the road, each standing in a plane parallel to it */
  const ORG = [[.07, 'lung', 0], [.15, 'heart', 1], [.24, 'stomach', -1], [.32, 'liver', 1], [.4, 'gut', -1], [.48, 'kidney', 0], [.57, 'gut', 1], [.66, 'heart', -1], [.74, 'gut', -1], [.82, 'stomach', 1], [.9, 'lung', 0]];
  for (const [fr, kd, sd0] of ORG) for (const sd of sd0 ? [sd0] : [-1, 1]) { const i = (sI + 8 + Math.floor(fr * M)) % M, p = P[i], n = p.n, t = p.t, rx = kd === 'liver' ? 15 : kd === 'gut' ? 13 : 10, L = ow + 9 + rx, cx = p.x + n[0] * sd * L, cz = p.z + n[1] * sd * L, gb = groundH(cx, cz); if (gb < wl || rallyDist(cx, cz) < hw + 10) continue;
    const PT = (w, y, o) => [p.x + t[0] * w + n[0] * sd * (L - (o || 0)), y, p.z + t[1] * w + n[1] * sd * (L - (o || 0))], E = (w, y, a, c, col, o) => { const v = []; for (let q = 0; q < 24; q++) v.push(mbVert(b, PT(w + Math.cos(q / 24 * 6.2832) * a, y + Math.sin(q / 24 * 6.2832) * c, o), col, 10)); for (let q = 1; q < 23; q++) b.i.push(v[0], v[q], v[q + 1]); }, B = (w0, w1, y0, y1, col, o) => Q(PT(w0, y0, o), PT(w1, y0, o), PT(w1, y1, o), PT(w0, y1, o), col), cy = gb + 12;
    if (kd === 'heart') { B(-5.5, -2, cy + 6, cy + 20, [60, 90, 210], 0); B(1, 4.5, cy + 6, cy + 18, [200, 30, 50], 0); E(0, cy, 9.5, 10.5, [205, 30, 52], .1); E(-2.5, cy + 2.6, 4, 4.4, [236, 84, 96], .3); E(2.5, cy - 4, 3, 3, [150, 14, 36], .3); }
    else if (kd === 'lung') { B(-1.3, 1.3, cy + 8, cy + 26, [246, 206, 216], 0); for (const q of [-1, 1]) { E(q * 7, cy, 6.8, 13.5, [250, 170, 192], .1); B(q * 1 - .5, q * 6 + .5, cy + 6, cy + 7.2, [214, 120, 150], .3); B(q * 4 - .4, q * 4 + .4, cy - 6, cy + 6, [214, 120, 150], .3); } }
    else if (kd === 'stomach') { B(-1.2, 1.2, cy + 6, cy + 20, [246, 200, 190], 0); E(0, cy, 11, 8.5, [240, 150, 122], .1); E(-3, cy + 1, 5.5, 3.6, [220, 116, 96], .3); E(4, cy - 2, 4.5, 2.6, [220, 116, 96], .3); }
    else if (kd === 'liver') { E(0, cy - 2, 15, 7.5, [150, 62, 40], .1); E(5, cy - 4, 4, 3, [96, 160, 70], .3); E(-5, cy, 6, 2.4, [182, 90, 60], .3); }
    else if (kd === 'kidney') { for (const q of [-1, 1]) { E(q * 9, cy, 4.8, 8.5, [160, 36, 60], .1); E(q * 9 - q * 2, cy, 1.6, 3.4, [96, 16, 40], .3); } }
    else { for (let q = 0; q < 7; q++) { const y = cy - 9 + q * 3.1, col = q % 2 ? [244, 140, 132] : [252, 168, 156], a = q % 2 ? -13 : -12; B(-12, 12, y, y + 2.5, col, 0); E(-12, y + 1.25, 1.25, 1.25, col, 0); E(12, y + 1.25, 1.25, 1.25, col, 0); } }
  } }
/* the twister: a huge funnel from the ground to a black ceiling of cloud, made of three flat ribbons crossed through one axis, in streaky grey bands; it turns slowly about its axis (see game.js) */
function buildTwister() { const P = RALLY.path, p = P[RALLY.startIdx || 0], cx = clamp(p.x + p.t[0] * 520, -1000, 1000), cz = clamp(p.z + p.t[1] * 520, -1000, 1000), y0 = groundH(clamp(cx, -480, 480), clamp(cz, -480, 480)) - 4, H = 1300, N = 40, b = MB(), R = rng(555);
  const w = y => 9 + 330 * Math.pow(y / H, 2.1), sw = y => [Math.sin(y * .0042 + 1) * 38 * (y / H), Math.cos(y * .0035) * 30 * (y / H)];
  for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3, dx = Math.cos(an), dz = Math.sin(an), jit = []; for (let j = 0; j <= N; j++) jit.push(1 + (R() - .5) * .16);
    for (let j = 0; j < N; j++) { const ya = j / N * H, yb = (j + 1) / N * H, wa = w(ya) * jit[j], wb = w(yb) * jit[j + 1], sa = sw(ya), sb = sw(yb);
      for (let q = 0; q < 3; q++) { const la = [-1, -.34, .34, 1], v = 34 + R() * 24 + ((j + q) % 2) * 20 + (q === 1 ? 8 : 0), col = [v, v + 6, v + 14];
        const P4 = [[la[q] * wa, ya, sa], [la[q + 1] * wa, ya, sa], [la[q + 1] * wb, yb, sb], [la[q] * wb, yb, sb]].map(c => mbVert(b, [cx + c[2][0] + dx * c[0], y0 + c[1], cz + c[2][1] + dz * c[0]], col, 10)); b.i.push(P4[0], P4[1], P4[2], P4[0], P4[2], P4[3]); } } }
  const ring = []; for (let q = 0; q < 20; q++) ring.push(mbVert(b, [cx + Math.cos(q / 20 * 6.2832) * 1500, y0 + H + 40, cz + Math.sin(q / 20 * 6.2832) * 1500], [40, 44, 52], 10)); for (let q = 1; q < 19; q++) b.i.push(ring[0], ring[q], ring[q + 1]);
  SCEN.twC = [cx, cz]; return mbFinish(b); }
/* the Earth, hanging in the black sky: one big flat disc of blue with green and white, drawn far out so it never gets nearer */
function buildEarth(moonDisc) { const b = MB(), P = RALLY.path, p = P[RALLY.startIdx || 0], cx = p.x + p.t[0] * 900 + 200, cz = p.z + p.t[1] * 900 + 300, cy = 520, ax = [-p.t[1], p.t[0]], disc = (r, col, ox, oy, o) => { const c0 = mbVert(b, [cx + ax[0] * ox + p.t[0] * -o, cy + oy, cz + ax[1] * ox + p.t[1] * -o], col, 10), v = []; for (let q = 0; q < 28; q++) { const a = q / 28 * 6.2832; v.push(mbVert(b, [cx + ax[0] * (ox + Math.cos(a) * r) + p.t[0] * -o, cy + oy + Math.sin(a) * r, cz + ax[1] * (ox + Math.cos(a) * r) + p.t[1] * -o], col, 10)); } for (let q = 0; q < 28; q++) b.i.push(c0, v[q], v[(q + 1) % 28]); };
  if (moonDisc) { disc(110, [244, 236, 190], 0, 0, 0); disc(26, [214, 204, 150], -34, 26, 1); disc(18, [214, 204, 150], 30, -30, 1); disc(14, [214, 204, 150], 40, 40, 1); for (const [bx, by, sc] of [[-40, 20, 1], [20, 60, .8], [60, -10, 1.1], [-10, -50, .7]]) { const wx = bx - 20, w = 30 * sc, hh = 12 * sc; const qd = [[wx - w, by], [wx - w * .3, by + hh * .3], [wx, by + hh], [wx + w * .3, by + hh * .3], [wx + w, by], [wx + w * .3, by - hh * .4], [wx, by - hh * .2], [wx - w * .3, by - hh * .4]]; const vv = qd.map(c => mbVert(b, [cx + ax[0] * c[0] + p.t[0] * -3, cy + c[1] + 40, cz + ax[1] * c[0] + p.t[1] * -3], [8, 6, 14], 10)); for (let t = 1; t < 7; t++) b.i.push(vv[0], vv[t], vv[t + 1]); } SCEN.twC = null; return mbFinish(b); }
  disc(150, [40, 90, 210], 0, 0, 0); disc(46, [60, 160, 80], -50, 30, 1); disc(34, [70, 150, 70], 40, -50, 1); disc(26, [236, 240, 248], 20, 80, 2); disc(60, [236, 240, 248], -30, -10, 2.2); disc(18, [236, 240, 248], 70, 40, 2); SCEN.twC = null; return mbFinish(b); }
/* Las Vegas: a city street under lights. The same flat building fronts as the city, kept low, with glowing street lamps all the way along, and big sprites
   standing back behind them: a spherical LED building showing an eye, an Eiffel Tower, a huge fountain, a circus big top and a casino with giant sevens. */
function buildVegas(b, C) { buildCity(b, C); const P = RALLY.path, M = P.length, hw = RALLY.hw, others = COURSES.filter(c => c !== RALLY.course), wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99, NE = [[255, 60, 200], [60, 240, 255], [255, 230, 60], [255, 90, 60]];
  const Qm = (a, c, d, e, col, mt) => { const i0 = mbVert(b, a, col, mt || 10), i1 = mbVert(b, c, col, mt || 10), i2 = mbVert(b, d, col, mt || 10), i3 = mbVert(b, e, col, mt || 10); b.i.push(i0, i1, i2, i0, i2, i3); };
  for (let i = 0; i < M; i += 5) { const p = P[i]; for (const sd of [-1, 1]) { const x = p.x + p.n[0] * sd * (hw + 2.4), z = p.z + p.n[1] * sd * (hw + 2.4), y = groundH(x, z); if (y < wl || Math.abs(x) > 470 || Math.abs(z) > 470) continue; const col = NE[(i / 5 + (sd > 0 ? 2 : 0)) % 4 | 0], t = p.t, w = .18;
    const poleStart=b.p.length;
    Qm([x - t[0] * w, y - .3, z - t[1] * w], [x + t[0] * w, y - .3, z + t[1] * w], [x + t[0] * w, y + 6.4, z + t[1] * w], [x - t[0] * w, y + 6.4, z - t[1] * w], [40, 36, 50]);
    Qm([x - t[0] * 1, y + 6.4, z - t[1] * 1], [x + t[0] * 1, y + 6.4, z + t[1] * 1], [x + t[0] * 1, y + 8.2, z + t[1] * 1], [x - t[0] * 1, y + 8.2, z - t[1] * 1], col, 39);
    Qm([x - p.n[0] * 1 * sd, y + 6.4, z - p.n[1] * 1 * sd], [x + p.n[0] * 1 * sd, y + 6.4, z + p.n[1] * 1 * sd], [x + p.n[0] * 1 * sd, y + 8.2, z + p.n[1] * 1 * sd], [x - p.n[0] * 1 * sd, y + 8.2, z - p.n[1] * 1 * sd], col, 39);
    brkScenery(b,poleStart,{x,y,z}); } }
  for (let k = 0, i = 18; i < M - 10; i += 34, k++) { const p = P[i], n = p.n, t = p.t, sd = k % 2 ? 1 : -1, kd = k % 5, L = hw + 36, cx = p.x + n[0] * sd * L, cz = p.z + n[1] * sd * L, gb = groundH(clamp(cx, -480, 480), clamp(cz, -480, 480)); if (gb < wl || Math.abs(cx) > 470 || Math.abs(cz) > 470 || rallyDist(cx, cz) < hw + 16) continue; let bad = false; for (const c of others) if (rallyDistC(c, cx, cz) < hw + 40) bad = true; if (bad) continue;
    const PT = (w, y, o) => [p.x + t[0] * w + n[0] * sd * (L - (o || 0)), y, p.z + t[1] * w + n[1] * sd * (L - (o || 0))], B = (w0, w1, y0, y1, col, o, mt) => Qm(PT(w0, y0, o), PT(w1, y0, o), PT(w1, y1, o), PT(w0, y1, o), col, mt), Pg = (pts, col, o, mt) => { const v = pts.map(q => mbVert(b, PT(q[0], q[1] + gb, o), col, mt || 10)); for (let q = 1; q + 1 < v.length; q++) b.i.push(v[0], v[q], v[q + 1]); },
      Ci = (w, y, r, col, o, mt) => { const o2 = []; for (let q = 0; q < 28; q++) o2.push([w + Math.cos(q / 28 * 6.2832) * r, y + Math.sin(q / 28 * 6.2832) * r]); Pg(o2, col, o, mt); }, Br = (w0, y0, w1, y1, th, col, o, mt) => Pg([[w0 - th, y0], [w0 + th, y0], [w1 + th, y1], [w1 - th, y1]], col, o, mt);
    if (kd === 0) { /* the Sphere: a giant LED ball showing an eye */ B(-4, 4, 0, 14, [50, 50, 66], 0); Ci(0, 52, 38, [26, 28, 52], 0); Ci(0, 52, 36.4, [60, 120, 255], .3, 39); Ci(0, 52, 30, [240, 244, 250], .6, 39); Ci(0, 52, 17, [255, 140, 40], .9, 39); Ci(0, 52, 12, [20, 160, 120], 1.2, 39); Ci(0, 52, 6.5, [6, 6, 10], 1.5, 39); Ci(-4, 56, 2.2, [255, 255, 255], 1.8, 39); }
    else if (kd === 1) { /* the Eiffel Tower */ const G = [176, 130, 72], Lc = [255, 190, 70]; Br(-23, 0, -12, 52, 2.6, G, 0); Br(23, 0, 12, 52, 2.6, G, 0); Pg([[-24, 0], [-18, 0], [0, 20], [18, 0], [24, 0], [14, 34], [0, 24], [-14, 34]], [150, 108, 60], .2); B(-14, 14, 52, 56, [200, 156, 90], 0); Br(-10, 56, -3.5, 104, 1.8, G, 0); Br(10, 56, 3.5, 104, 1.8, G, 0); B(-6, 6, 104, 107, [200, 156, 90], 0); Pg([[-4, 107], [4, 107], [0, 150]], G, 0); for (let q = 0; q < 6; q++) { const y = 4 + q * 8.5, hh = 21 - q * 2.2; Br(-hh, y, hh * .35, y + 8, .45, Lc, .5, 39); Br(hh, y, -hh * .35, y + 8, .45, Lc, .5, 39); } for (let q = 0; q < 5; q++) { const y = 58 + q * 9, hh = 7.5 - q * .9; Br(-hh, y, hh, y + 9, .35, Lc, .5, 39); } Br(0, 108, 0, 150, .5, [255, 220, 120], .4, 39); }
    else if (kd === 2) { /* a huge fountain: a lit basin and arcs of white water */ B(-44, 44, 0, 4, [60, 130, 230], 0, 39); B(-44, 44, 4, 6, [210, 214, 222], 0); for (let j = 0; j < 11; j++) { const x0 = -40 + j * 8, hgt = 24 + 30 * Math.abs(Math.sin(j * 1.9)), dx = (j % 2 ? -1 : 1) * (8 + j % 3 * 3), col = j % 3 === 0 ? [255, 120, 220] : j % 3 === 1 ? [120, 230, 255] : [255, 255, 255]; let pa = [x0, 6]; for (let q = 1; q <= 10; q++) { const u = q / 10, pb = [x0 + dx * u * 2, 6 + 4 * hgt * u * (1 - u)]; Br(pa[0], pa[1], pb[0], pb[1], .6 + (1 - Math.abs(u - .5) * 2) * .5, col, .4, 39); pa = pb; } } }
    else if (kd === 3) { /* a circus big top, striped, with a flag */ for (let q = 0; q < 10; q++) { const x0 = -30 + q * 6, c = q % 2 ? [248, 248, 244] : [214, 36, 48]; B(x0, x0 + 6, 0, 18, c, 0); Pg([[x0, 18], [x0 + 6, 18], [0, 48]], c, 0); } Pg([[-6, 0], [6, 0], [6, 12], [-6, 12]], [30, 20, 30], .4); Pg([[-2, 48], [-2, 56], [10, 52]], [255, 214, 40], 0, 39); B(-1, 1, 48, 56, [200, 200, 210], 0); for (let q = 0; q < 10; q++) Ci(-27 + q * 6, 20, .9, NE[q % 4], .4, 39); }
    else { /* a casino: a purple tower, a lit frame and three giant sevens */ B(-30, 30, 0, 64, [70, 44, 110], 0); B(-31.5, -30, 0, 66, [255, 60, 200], .4, 39); B(30, 31.5, 0, 66, [255, 60, 200], .4, 39); B(-31.5, 31.5, 64, 66, [255, 230, 60], .4, 39); for (let q = 0; q < 3; q++) { const x0 = -20 + q * 20; B(x0 - 8, x0 + 8, 34, 38, [255, 40, 50], .6, 39); Pg([[x0 + 8, 34], [x0 + 3.5, 34], [x0 - 5, 6], [x0 - .5, 6]], [255, 40, 50], .6, 39); } for (let q = 0; q < 6; q++) for (let r = 0; r < 2; r++) B(-26 + q * 9, -20 + q * 9, 44 + r * 8, 48 + r * 8, NE[(q + r) % 4], .6, 39); B(-8, 8, 0, 14, [255, 230, 60], .6, 39); } } }
/* London, 1890s, in fog under a full moon: low brick terraces, gas lamps all along, and big sprites: Big Ben, a Tower Bridge gate you drive under, a cathedral dome,
   and a giant werewolf standing howling on the skyline. */
function buildLondon(b, C) { buildCity(b, C); const P = RALLY.path, M = P.length, hw = RALLY.hw, ow = hw + 3.2, others = COURSES.filter(c => c !== RALLY.course), wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99;
  const Qm = (a, c, d, e, col, mt) => { const i0 = mbVert(b, a, col, mt || 10), i1 = mbVert(b, c, col, mt || 10), i2 = mbVert(b, d, col, mt || 10), i3 = mbVert(b, e, col, mt || 10); b.i.push(i0, i1, i2, i0, i2, i3); };
  for (let i = 0; i < M; i += 7) { const p = P[i]; for (const sd of [-1, 1]) { const x = p.x + p.n[0] * sd * (hw + 2.4), z = p.z + p.n[1] * sd * (hw + 2.4), y = groundH(x, z); if (y < wl || Math.abs(x) > 470 || Math.abs(z) > 470) continue; const t = p.t, w = .14, n = p.n;
    const poleStart=b.p.length;
    Qm([x - t[0] * w, y - .3, z - t[1] * w], [x + t[0] * w, y - .3, z + t[1] * w], [x + t[0] * w, y + 5.2, z + t[1] * w], [x - t[0] * w, y + 5.2, z - t[1] * w], [24, 26, 28]);
    Qm([x - t[0] * .5, y + 5.2, z - t[1] * .5], [x + t[0] * .5, y + 5.2, z + t[1] * .5], [x + t[0] * .5, y + 6.6, z + t[1] * .5], [x - t[0] * .5, y + 6.6, z - t[1] * .5], [255, 214, 120], 39);
    Qm([x - n[0] * .5, y + 5.2, z - n[1] * .5], [x + n[0] * .5, y + 5.2, z + n[1] * .5], [x + n[0] * .5, y + 6.6, z + n[1] * .5], [x - n[0] * .5, y + 6.6, z - n[1] * .5], [255, 214, 120], 39);
    brkScenery(b,poleStart,{x,y,z}); } }
  for (let k = 0, i = 20; i < M - 10; i += 40, k++) { const p = P[i], n = p.n, t = p.t, kd = k % 4, gc = groundH(p.x, p.z);
    if (kd === 1) { /* a Tower Bridge gate across the road */ let bad = gc < wl; for (const u of [-30, -15, 0, 15, 30]) { const x = p.x + n[0] * u, z = p.z + n[1] * u; for (const c of others) if (rallyDistC(c, x, z) < hw + 7) bad = true; } if (bad || Math.abs(p.x) > 440 || Math.abs(p.z) > 440) continue;
      const X = (u, y, o) => [p.x + n[0] * u - t[0] * (o || 0), y, p.z + n[1] * u - t[1] * (o || 0)], Q = (u0, u1, y0, y1, col, o, mt) => Qm(X(u0, gc + y0, o), X(u1, gc + y0, o), X(u1, gc + y1, o), X(u0, gc + y1, o), col, mt), Tr = (u0, u1, y0, y1, uc, col, o) => { const v = [mbVert(b, X(u0, gc + y0, o), col, 10), mbVert(b, X(u1, gc + y0, o), col, 10), mbVert(b, X(uc, gc + y1, o), col, 10)]; b.i.push(v[0], v[1], v[2]); };
      for (const sd of [-1, 1]) { const a = sd * (ow + 3), c = sd * (ow + 13), u0 = Math.min(a, c), u1 = Math.max(a, c), um = (a + c) / 2; Q(u0, u1, -3, 42, [150, 140, 128], 0); Q(u0 + 1, u1 - 1, 38, 42.6, [120, 110, 104], .15); Tr(u0, u1, 42, 58, um, [70, 92, 110], 0); for (const q of [0, 1]) Tr(u0 + q * 5, u0 + q * 5 + 5, 42, 49, u0 + q * 5 + 2.5, [70, 92, 110], .15); for (let q = 0; q < 3; q++) Q(um - .6, um + .6, 8 + q * 9, 14 + q * 9, [30, 30, 36], .15); Q(u0 + 1, u1 - 1, 30, 34, [88, 130, 184], .2); }
      Q(-(ow + 3), ow + 3, 31, 35, [88, 130, 184], .1); Q(-(ow + 3), ow + 3, 16, 18, [88, 130, 184], .1); for (let q = -ow; q < ow; q += 4) Q(q, q + .6, 18, 31, [240, 244, 250], .2);
      for (const sd of [-1, 1]) { const a = sd * (ow + 3); const v = [mbVert(b, X(a, gc + 31, .1), [88, 130, 184], 10), mbVert(b, X(sd * 6, gc + 31, .1), [88, 130, 184], 10), mbVert(b, X(a, gc + 42, .1), [88, 130, 184], 10)]; b.i.push(v[0], v[1], v[2]); }
      continue; }
    const sd = k % 2 ? 1 : -1, L = hw + 34, cx = p.x + n[0] * sd * L, cz = p.z + n[1] * sd * L, gb = groundH(clamp(cx, -480, 480), clamp(cz, -480, 480)); if (gb < wl || Math.abs(cx) > 470 || Math.abs(cz) > 470 || rallyDist(cx, cz) < hw + 16) continue; let bad = false; for (const c of others) if (rallyDistC(c, cx, cz) < hw + 40) bad = true; if (bad) continue;
    const PT = (w, y, o) => [p.x + t[0] * w + n[0] * sd * (L - (o || 0)), y, p.z + t[1] * w + n[1] * sd * (L - (o || 0))], B = (w0, w1, y0, y1, col, o, mt) => Qm(PT(w0, y0 + gb, o), PT(w1, y0 + gb, o), PT(w1, y1 + gb, o), PT(w0, y1 + gb, o), col, mt), Pg = (pts, col, o, mt) => { const v = pts.map(q => mbVert(b, PT(q[0], q[1] + gb, o), col, mt || 10)); for (let q = 1; q + 1 < v.length; q++) b.i.push(v[0], v[q], v[q + 1]); }, Br = (w0, y0, w1, y1, th, col, o, mt) => Pg([[w0 - th, y0], [w0 + th, y0], [w1 + th, y1], [w1 - th, y1]], col, o, mt);
    if (kd === 0) { /* Big Ben and the Palace of Westminster */ const st = [176, 156, 114]; B(-5, 5, -3, 52, st, 0); B(-6.6, 6.6, 52, 66, st, 0); const cl = []; for (let q = 0; q < 20; q++) cl.push([Math.cos(q / 20 * 6.2832) * 4.6, 59 + Math.sin(q / 20 * 6.2832) * 4.6]); Pg(cl, [255, 240, 190], .3, 39); B(-.3, .3, 59, 63.6, [40, 36, 30], .5); B(-.3, 3, 58.7, 59.3, [40, 36, 30], .5); B(-5.4, 5.4, 66, 76, [150, 132, 96], 0); for (const q of [-3, 0, 3]) B(q - .6, q + .6, 68, 74, [30, 28, 26], .3); Pg([[-5.8, 76], [5.8, 76], [0, 100]], [60, 84, 90], 0); B(-.3, .3, 100, 106, [200, 180, 100], 0); for (let q = 0; q < 5; q++) B(-1, 1, 6 + q * 9, 12 + q * 9, [40, 34, 30], .3);
      B(7, 48, -3, 18, [168, 148, 108], 0); for (let q = 0; q < 7; q++) { B(9 + q * 5.4, 10 + q * 5.4, 4, 12, [60, 52, 44], .3); Pg([[8.4 + q * 5.4, 18], [11 + q * 5.4, 18], [9.7 + q * 5.4, 24]], [60, 84, 90], 0); } }
    else if (kd === 2) { /* a cathedral dome */ B(-26, 26, -3, 22, [204, 200, 190], 0); B(-12, 12, 22, 30, [196, 192, 182], 0); const dm = []; for (let q = 0; q <= 16; q++) dm.push([Math.cos(Math.PI * (1 - q / 16)) * 12, 30 + Math.sin(Math.PI * q / 16) * 14]); Pg(dm, [120, 140, 150], 0); B(-2, 2, 44, 50, [200, 196, 186], 0); B(-.3, .3, 50, 58, [200, 180, 100], 0); B(-2, 2, 54, 55, [200, 180, 100], 0); for (let q = -24; q < 24; q += 4) B(q, q + 1.2, 2, 20, [150, 146, 138], .3); for (const q of [-30, 30]) { B(q - 4, q + 4, -3, 30, [196, 192, 182], 0); Pg([[q - 4.5, 30], [q + 4.5, 30], [q, 40]], [96, 110, 114], 0); } }
    else { /* a giant werewolf, black against the moonlit fog, eyes aglow, howling */ const f = sd, W = (x, y) => [x * f * 1.3, y * 1.3], K = [10, 8, 12], pg = (pts, o, mt, col) => Pg(pts.map(q => W(q[0], q[1])), col || K, o, mt);
      pg([[-2.6, 6], [2.6, 6.4], [3.4, 12.4], [-1.4, 13.6]]); pg([[1, 12.6], [4.2, 13.2], [5.2, 15.8], [2, 16.4]]); pg([[4, 14.6], [7, 18.4], [5.4, 19.2], [3.4, 16]]); pg([[1.4, 16], [2, 19], [3, 16.2]]); pg([[2.8, 15.8], [4.2, 19], [4.6, 16]]);
      pg([[-1.6, 6.4], [.8, 6.4], [-.2, 0], [-2, 0]]); pg([[.8, 6.6], [3.2, 6.6], [3.6, 0], [1.6, 0]]); pg([[1.8, 12], [3.6, 11.6], [5.4, 7.6], [4.4, 7]]); pg([[-1.6, 12], [.4, 12.6], [1.6, 7.8], [.2, 7.4]]); pg([[-2.6, 7.6], [-6.4, 4.6], [-2.4, 6]]);
      pg([[3.8, 15], [4.6, 15.4], [4.4, 14.6]], .4, 39, [255, 220, 40]); } }
}
/* make (or drop) the scenery for the current course and map look; checked once a frame, rebuilt only when either changes */
function sceneryCheck() { const K = rtMap(), kind = S.raceScenery === false || !K.scen ? '' : K.scen.k, xtra = S.raceScenery !== false && S.raceExtras !== false && typeof XLOOK !== 'undefined' && !!(XLOOK[K.name] || (K.scen && XKIND[K.scen.k])), key = (RALLY.course ? RALLY.course.name : '') + '|' + RT_MAPS.indexOf(K) + '|' + kind + '|' + xtra + '|' + (S.raceWater !== false ? +(S.raceWaterY ?? 1.3) : 'dry');
  if (key === SCEN.key) return; SCEN.key = key; MESH.scen = null; MESH.twist = null; if ((!kind && !xtra) || !RALLY.course) return; if (kind === 'storm') { try { MESH.twist = buildTwister(); } catch (e) { MESH.twist = null; } } else if (kind === 'moon' || kind === 'spooky' || kind === 'london') { try { MESH.twist = buildEarth(kind !== 'moon'); } catch (e) { MESH.twist = null; } }
  try { const b = MB(); if (kind === 'city' || kind === 'park' || kind === 'body' || kind === 'vegas' || kind === 'london') { if (kind === 'city') buildCity(b, K.scen.c); else if (kind === 'london') buildLondon(b, K.scen.c); else if (kind === 'vegas') buildVegas(b, K.scen.c); else if (kind === 'park') buildPark(b); else buildBody(b); if (xtra) sceneryExtras(b, K); MESH.scen = brkFinishScenery(b); if (MESH.scen) MESH.scen.tris = b.i.length / 3; return; } const L = kind ? sceneryList(K.scen.dense) : [], f = SC_KINDS[kind], C = K.scen ? K.scen.c : {}; const wl = S.raceWater !== false ? +(S.raceWaterY ?? 1.3) + .4 : -99; if (kind) for (const T of L) if (T.y > wl) { const start=b.p.length; f(b, T.x, T.y - .1, T.z, T.s, rng(T.seed), C); brkScenery(b,start,T); } if (xtra) sceneryExtras(b, K); MESH.scen = brkFinishScenery(b); if (MESH.scen) MESH.scen.tris = b.i.length / 3; } catch (e) { MESH.scen = null; } }
/* the sea: no surface is drawn. The lighting step shades any ground lower than the water level as seen through water (see "the sea" in gl.js), so the
   shore is set by height alone, the shallows show the sand, and a road that dips below the level goes under (a ford). waterCheck works out the sea's two colours
   from the map look and builds the island out in the water. */
function waterCheck() { const K = rtMap(), on = S.raceWater !== false, W = +(S.raceWaterY ?? 1.3), key = on + '|' + W + '|' + RT_MAPS.indexOf(K);
  if (key === SCEN.wkey) return; SCEN.wkey = key; SCEN.wat = null; MESH.isle = null; if (!on || K.dry) return;
  const p5 = K.pal ? [K.pal[15], K.pal[16], K.pal[17]] : [.2, .8, .8], sh = K.wat ? K.wat[0] : p5, dp = K.wat ? K.wat[1] : p5.map(v => v * .5);
  SCEN.wat = [W, sh[0], sh[1], sh[2], dp[0], dp[1], dp[2]];
  try { MESH.isle = buildIsle(K); } catch (e) { MESH.isle = null; } }
/* an island far out to the south: flat-faced slopes in sand, then green, with a ring of palms. Its lower slopes carry on down under the water */
function buildIsle(K) { const b = MB(), cx = -150, cz = 850, R0 = 170, N = 30, f = a => (n => Math.round(n * 255)), L = V.norm([.45, .8, .35]);
  const pal = K.pal, sand = pal ? [pal[0], pal[1], pal[2]] : [.93, .86, .66], grn = pal ? [pal[6], pal[7], pal[8]] : [.22, .5, .22], top = pal ? [pal[21], pal[22], pal[23]] : [.14, .4, .2];
  const prof = [[1, -8], [.82, -3.5], [.7, .2], [.62, 1.8], [.5, 8], [.36, 18], [.2, 29], [.07, 36], [0, 38]], pt = (i, k) => { const a = i / N * 2 * Math.PI, rr = prof[k][0] * R0 * (1 + .2 * Math.sin(3 * a + 1) + .1 * Math.sin(5 * a + 2) + .06 * Math.sin(9 * a)); return [cx + Math.cos(a) * rr, prof[k][1], cz + Math.sin(a) * rr]; };
  const tint = y => y < 2.4 ? sand : y < 10 ? sand.map((v, j) => v + (grn[j] - v) * (y - 2.4) / 7.6) : grn.map((v, j) => v + (top[j] - v) * Math.min(1, (y - 10) / 22));
  const tri = (A, B, C) => { const n = V.norm(V.cross(V.sub(B, A), V.sub(C, A))), nn = n[1] < 0 ? V.mul(n, -1) : n, sh = .72 + .4 * Math.max(0, V.dot(nn, L)), cc = tint((A[1] + B[1] + C[1]) / 3).map(v => Math.min(255, Math.round(v * sh * 255)));
    b.i.push(mbVert(b, A, cc, 90), mbVert(b, B, cc, 90), mbVert(b, C, cc, 90)); };
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < N; i++) { const a = pt(i, k), c = pt((i + 1) % N, k), d = pt(i, k + 1), e = pt((i + 1) % N, k + 1); if (k === prof.length - 2) tri(a, c, d); else { tri(a, c, e); tri(a, e, d); } }
  const R = rng(99), C = { t: [128, 96, 56], a: [38, 160, 60], b: [74, 192, 72] };
  for (let i = 0; i < N; i += 2) { const q = pt(i, 3); SC_KINDS.palm(b, q[0] + (R() - .5) * 6, q[1] - .3, q[2] + (R() - .5) * 6, 2 + R() * .8, rng(i * 17 + 3), C); }
  for (let i = 1; i < N; i += 3) { const q = pt(i, 4); SC_KINDS.palm(b, q[0], q[1] - .3, q[2], 2.4 + R() * .6, rng(i * 31 + 5), C); }
  { const q = [[-4000, -4000], [4000, -4000], [4000, 4000], [-4000, 4000]].map(p => mbVert(b, [p[0], -7.2, p[1]], [20, 70, 110], 90)); b.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }   /* the deep sea floor out to the horizon, below the map's own sea bed so it shows only past the map's edge */
  return mbFinish(b); }
