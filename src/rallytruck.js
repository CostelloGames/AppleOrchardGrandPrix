/* ===== the rally truck: a rally-raid pickup in about 3,000 flat triangles =====
   Same wheel positions as every other truck (TRUCK_BASE.wheelX, the same track) and the same hit box: this is only the picture.
   Round flared wheel arches, a crowned hood with a power bulge, a raked screen, a lamp pod, bull bumper and skid plate, a snorkel,
   a roof light bar, a roll hoop and two spare wheels in the bed. Slightly cartoon proportions: fat arches, short tall cab.
   The cab's glass and the driver sit exactly where the block truck's do, so the painted and the cut-out drivers both still fit.
   far = the light version for trucks a long way off: the same shell with fewer facets and no small parts. */
function buildRallyTruck(hi, far) { const b = MB(), PAINT = [214, 204, 182], DARK = [30, 30, 32], BLK = [17, 17, 19], CHROME = [200, 202, 206], GLASS = [26, 36, 48], LENS = [240, 236, 218], TAIL = [176, 28, 24], ALU = [150, 154, 162], RED = [200, 38, 32];
  const fx = TRUCK_BASE.wheelX[0], rx = TRUCK_BASE.wheelX[1], X1 = 2.56, X0 = -2.62, AR = .66, AY = .36, SILL = .5, CB = -.5, CF = .98, BELT = 1.24, WI = .52, NA = far ? 5 : 11;
  const sh = (c, s) => [Math.min(255, c[0] * s), Math.min(255, c[1] * s), Math.min(255, c[2] * s)];
  /* one flat quad or triangle; which way it faces doesn't matter (nothing is culled, and the light is worked out per pixel) */
  const Q4 = (p0, p1, p2, p3, col, mat, c1) => { const i0 = mbVert(b, p0, col, mat), i1 = mbVert(b, p1, col, mat), i2 = mbVert(b, p2, c1 || col, mat), i3 = mbVert(b, p3, c1 || col, mat); b.i.push(i0, i1, i2, i0, i2, i3); };
  const T3 = (p0, p1, p2, col, mat) => { b.i.push(mbVert(b, p0, col, mat), mbVert(b, p1, col, mat), mbVert(b, p2, col, mat)); };
  const bx = (c, h, col, mat, skip) => rtBox(b, c, h, col, mat, skip), mz = p => [p[0], p[1], -p[2]];
  /* a four-sided tube between two points */
  const tube = (p0, p1, r, col, mat) => { const d = V.norm(V.sub(p1, p0)), up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = V.mul(V.norm(V.cross(d, up)), r), v = V.mul(V.norm(V.cross(d, u)), r), c = [V.add(u, v), V.sub(u, v), V.mul(V.add(u, v), -1), V.sub(v, u)];
    for (let k = 0; k < 4; k++) Q4(V.add(p0, c[k]), V.add(p0, c[(k + 1) % 4]), V.add(p1, c[(k + 1) % 4]), V.add(p1, c[k]), k % 2 ? col : sh(col, .8), mat); };
  /* a short drum lying along x (a lamp): dark can, bright ring, lens */
  const lamp = (cx, cy, cz, r, len, n) => { const P = (rr, k, x) => [x, cy + Math.cos(k / n * 6.2832) * rr, cz + Math.sin(k / n * 6.2832) * rr];
    for (let k = 0; k < n; k++) { Q4(P(r, k, cx - len), P(r, k + 1, cx - len), P(r, k + 1, cx), P(r, k, cx), BLK, 10); Q4(P(r, k, cx), P(r, k + 1, cx), P(r * .8, k + 1, cx + .004), P(r * .8, k, cx + .004), CHROME, 2); T3(P(r * .8, k, cx + .004), P(r * .8, k + 1, cx + .004), [cx + .012, cy, cz], k % 3 ? LENS : sh(LENS, .86), 4); } };

  /* ---- the shell, drawn from a side view and a width ---- */
  const Wd = x => .92 - (x > 1.9 ? .1 * ((x - 1.9) / .66) ** 2 : 0) - (x > 2.42 ? .06 * ((x - 2.42) / .14) ** 2 : 0) - (x < -2 ? .05 * ((-2 - x) / .62) ** 2 : 0);   /* half-width: pinched at the nose, a touch at the tail */
  const base = x => x > fx ? .56 + .08 * clamp((x - fx - .63) / (X1 - fx - .63), 0, 1) : x < rx ? .56 + .14 * clamp((rx - .63 - x) / (rx - .63 - X0), 0, 1) : SILL;   /* the bottom edge: sills, rising at both ends */
  const arch = x => { let y = 0; for (const wx of [fx, rx]) { const d = x - wx; if (Math.abs(d) < AR) y = Math.max(y, AY + Math.sqrt(AR * AR - d * d)); } return y; };
  const bot = x => Math.max(base(x), arch(x));
  const top = x => x > CF ? BELT - .08 * smooth(clamp((x - CF) / 1.35, 0, 1)) - (x > 2.3 ? .07 * ((x - 2.3) / .26) ** 2 : 0) + .03 * Math.exp(-(((x - fx) / .5) ** 2)) : x < CB ? BELT - .04 * clamp((CB - x) / 2.1, 0, 1) : BELT;   /* the shoulder line */
  const sideZ = (x, y) => { const u = clamp((y - SILL) / .45, 0, 1); let fl = 0; for (const wx of [fx, rx]) { const d = Math.hypot(x - wx, y - AY) - AR; fl = Math.max(fl, .11 * Math.exp(-((d / .2) ** 2))); }
    return Wd(x) - .07 * (1 - u) ** 2 - (y > .95 ? .03 * ((y - .95) / .3) ** 2 : 0) + fl; };                                                            /* tucked under at the sill, leaning in above the waist, swelling round each arch */
  const ROWS = far ? [0, .45, 1] : [0, .16, .36, .58, .8, 1], NR = ROWS.length;
  /* one half cross-section at x: [point, colour, material] going up the side from inside the wheel well, then across the top */
  const prof = (x, zone) => { const yb = bot(x), yt = top(x), inA = arch(x) > base(x), o = [];
    o.push([[x, yb, WI], BLK, 10]);
    for (let j = 0; j < NR; j++) { const y = lerp(yb, yt, ROWS[j]); o.push([[x, y, sideZ(x, y)], sh(PAINT, j === 0 ? (inA ? .8 : .86) : 1), 1]); }
    const zs = sideZ(x, yt);
    if (zone === 'hood') { const dome = .045 * Math.sin(Math.PI * clamp((x - 1.0) / 1.5, 0, 1)); o.push([[x, yt + .035, zs - .06], sh(PAINT, 1.04), 1]); if (!far) o.push([[x, yt + .05, zs - .17], sh(PAINT, 1.05), 1]); o.push([[x, yt + .035, .5], sh(PAINT, 1.0), 1]); o.push([[x, yt + .058 + dome, .3], sh(PAINT, 1.05), 1]); o.push([[x, yt + .062 + dome, 0], sh(PAINT, 1.06), 1]); }
    else if (zone === 'bed') { const zi = Wd(x) - .13; o.push([[x, yt, zi], sh(PAINT, 1.04), 1]); o.push([[x, .82, zi], [58, 58, 62], 10]); o.push([[x, .82, 0], [46, 46, 50], 10]); }
    return o; };
  const loft = (xs, zone) => { let A = prof(xs[0], zone); for (let i = 1; i < xs.length; i++) { const B = prof(xs[i], zone);
      for (let k = 0; k + 1 < A.length; k++) { const m = k === 0 ? A[0][2] : A[k + 1][2], ca = k === 0 ? A[0][1] : A[k + 1][1], c0 = k > 0 && m === 1 ? A[k][1] : ca;   /* a strip takes the material of its upper edge; paint fades between its edges */
        for (const s of [1, -1]) { const f = s > 0 ? (p => p) : mz; Q4(f(A[k][0]), f(B[k][0]), f(B[k + 1][0]), f(A[k + 1][0]), c0, m, ca); } } A = B; } };
  const arcX = (wx, t0, t1) => { const o = []; for (let k = 0; k <= NA; k++) o.push(wx + AR * Math.cos(lerp(t0, t1, k / NA))); return o; };
  const tS = Math.asin((SILL - AY) / AR), tO = Math.asin((.56 - AY) / AR), fA = arcX(fx, tO, Math.PI - tS), rA = arcX(rx, tS, Math.PI - tO);
  loft([X1, 2.51, 2.42, ...fA, CF], 'hood'); loft([CF, .45, -.05, CB], 'cab'); loft([CB, -.74, ...rA, -2.45, X0], 'bed');
  /* the nose and the tailgate close the ends */
  { const A = prof(X1, 'hood'), C = [X1 + .035, (bot(X1) + top(X1)) / 2 + .03, 0], lo = [X1, bot(X1), 0]; for (const s of [1, -1]) { const f = s > 0 ? (p => p) : mz; for (let k = 1; k + 1 < A.length; k++) T3(C, f(A[k][0]), f(A[k + 1][0]), sh(PAINT, .97), 1); T3(C, lo, f(A[1][0]), sh(PAINT, .9), 1); }
    const Bk = prof(X0, 'bed'), yt = top(X0), Cb = [X0 - .02, (bot(X0) + yt) / 2, 0], lb = [X0, bot(X0), 0], tb = [X0, yt, 0]; for (const s of [1, -1]) { const f = s > 0 ? (p => p) : mz; for (let k = 1; k <= NR; k++) T3(Cb, f(Bk[k][0]), f(Bk[k + 1][0]), sh(PAINT, .97), 1); T3(Cb, f(Bk[NR + 1][0]), tb, sh(PAINT, .97), 1); T3(Cb, lb, f(Bk[1][0]), sh(PAINT, .9), 1);
      Q4(f([X0 + .07, .82, 0]), f([X0 + .07, .82, Wd(X0) - .13]), f([X0 + .07, yt, Wd(X0) - .13]), f([X0 + .07, yt, 0]), [58, 58, 62], 10); Q4(f([X0, yt, 0]), f([X0, yt, Wd(X0) - .13]), f([X0 + .07, yt, Wd(X0) - .13]), f([X0 + .07, yt, 0]), sh(PAINT, 1.04), 1); } }
  /* inside each wheel well: a dark back wall; round each arch: a black lip, proud of the paint */
  for (const [wx, xs] of [[fx, fA], [rx, rA]]) for (const s of [1, -1]) { const f = s > 0 ? (p => p) : mz;
    for (let k = 0; k + 1 < xs.length; k++) { const a = [xs[k], arch(xs[k]), WI], c = [xs[k + 1], arch(xs[k + 1]), WI]; T3(f([wx, AY, WI]), f(a), f(c), [12, 12, 13], 10);
      const lip = x => { const y = arch(x), dx = (x - wx) / AR, dy = (y - AY) / AR, x2 = x + dx * .06, y2 = y + dy * .06; return [[x, y, sideZ(x, y) + .02], [x2, y2, sideZ(x2, y2) + .02]]; }, L0 = lip(xs[k]), L1 = lip(xs[k + 1]); Q4(f(L0[0]), f(L1[0]), f(L1[1]), f(L0[1]), BLK, 10); } }
  bx([0, .5, 0], [2.42, .08, WI], [20, 20, 22], 10, 'pz nz');                                                                       /* the floor pan, between the wells */

  /* ---- the cab: the same glass, in the same places, as the block truck ---- */
  { const ZB = sideZ(.2, BELT), ZR = .75, RY = 1.86, SB = 1.30;
    for (const s of [1, -1]) { const hint = [0, 0, s];
      rtPanel(b, [[CB, BELT, s * ZB], [.42, BELT, s * ZB], [.42, RY, s * ZR], [CB, RY, s * ZR]], [[.14, .96, .12, .88]], hint, PAINT, 1, GLASS);                    /* door window */
      Q4([.42, BELT, s * ZB], [CF, BELT, s * ZB], [CF, SB, s * (ZB - .015)], [.42, RY, s * ZR], GLASS, 3);                                                               /* quarter glass */
      Q4([.42, BELT, s * (ZB + .006)], [CF, BELT, s * (ZB + .006)], [CF, BELT + .075, s * (ZB + .004)], [.42, BELT + .075, s * (ZB - .012)], PAINT, 1);                 /* its sill */
      Q4([CF, SB, s * (ZB - .009)], [CF - .075, SB - .01, s * (ZB - .009)], [.42 - .05, RY - .04, s * (ZR + .008)], [.42, RY, s * (ZR + .008)], PAINT, 1);               /* the screen pillar */
      Q4([CB, BELT, s * ZB], [CB, .82, s * (Wd(CB) - .13)], [CB, .82, 0], [CB, BELT, 0], sh(PAINT, .9), 1); }                                                            /* the cab's back, down to the bed */
    rtPanel(b, [[.42, RY, ZR], [CF, SB, ZB - .015], [CF, SB, -(ZB - .015)], [.42, RY, -ZR]], [[.08, .92, .06, .94]], [.78, .62, 0], PAINT, 1, GLASS);                 /* windscreen */
    rtPanel(b, [[CB, BELT, -ZB], [CB, BELT, ZB], [CB, RY, ZR], [CB, RY, -ZR]], [[.15, .85, .2, .85]], [-1, 0, 0], PAINT, 1, GLASS);                                  /* back window */
    const rz = [-ZR, -.42, .42, ZR], ry = [RY, RY + .04, RY + .04, RY], rxs = [CB, -.04, .42], rdy = [-.012, .012, -.012];                                           /* the roof, crowned both ways */
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) Q4([rxs[i], ry[k] + (k === 0 ? 0 : rdy[i]), rz[k]], [rxs[i + 1], ry[k] + (k === 0 ? 0 : rdy[i + 1]), rz[k]], [rxs[i + 1], ry[k + 1] + (k === 2 ? 0 : rdy[i + 1]), rz[k + 1]], [rxs[i], ry[k + 1] + (k === 2 ? 0 : rdy[i]), rz[k + 1]], sh(PAINT, 1.05), 1);
    bx([CF - .03, 1.265, 0], [.05, .05, ZB - .03], BLK, 10, 'ny'); }                                                                 /* the tray under the wipers */

  /* ---- the face and the tail ---- */
  { const wN = Wd(X1), gx = X1 + .05;
    bx([gx, .9, 0], [.012, .14, .46], [26, 26, 28], 10, 'nx'); bx([gx + .014, .9, 0], [.004, .02, .46], CHROME, 2, 'nx');                                             /* the grille and its bar */
    for (const s of [1, -1]) { bx([gx, .92, s * .6], [.014, .115, .135], BLK, 10, 'nx'); bx([gx + .016, .935, s * .585], [.004, .075, .095], LENS, 4, 'nx'); bx([gx + .016, .935, s * .705], [.004, .075, .022], [240, 150, 30], 10, 'nx'); }   /* headlamps and amber corners */
    bx([X1 + .1, .66, 0], [.1, .095, wN + .1], BLK, 10); bx([X1 + .205, .66, 0], [.006, .045, .3], [40, 40, 44], 10, 'nx');                                           /* the bull bumper */
    Q4([X1 + .2, .57, -.5], [X1 + .2, .57, .5], [X1 - .34, .37, .42], [X1 - .34, .37, -.42], ALU, 2); for (const s of [1, -1]) Q4([X1 + .2, .57, s * .5], [X1 - .34, .37, s * .42], [X1 - .34, .5, s * .42], [X1 + .1, .6, s * .5], sh(ALU, .8), 2);   /* the skid plate */
    for (const s of [1, -1]) bx([X1 + .215, .6, s * .4], [.022, .04, .03], RED, 10);                                                                                  /* tow eyes */
    if (!far) { bx([X1 + .12, .79, 0], [.03, .03, .62], BLK, 10); for (const z of [-.47, -.16, .16, .47]) { lamp(X1 + .22, .93, z, .135, .13, 10); bx([X1 + .12, .83, z], [.02, .04, .02], BLK, 10); } }   /* the lamp pod: four round rally lamps on a bar */
    const wT = Wd(X0), yt = top(X0);
    for (const s of [1, -1]) { bx([X0 - .012, .98, s * (wT - .13)], [.012, .17, .065], TAIL, 5, 'px'); bx([X0 - .026, .87, s * (wT - .13)], [.004, .04, .05], [238, 236, 226], 10, 'px'); bx([X0 - .026, 1.08, s * (wT - .13)], [.004, .035, .05], [250, 150, 30], 10, 'px'); }   /* tail lamps: red, an amber and a white */
    bx([X0 - .035, yt - .2, 0], [.012, .025, .16], CHROME, 2, 'px');                                                                                                  /* tailgate handle */
    bx([X0 - .09, .68, 0], [.07, .065, wT + .04], BLK, 10); bx([X0 - .17, .62, 0], [.02, .035, .03], RED, 10);                                                        /* rear bumper, tow eye */
    for (const wx of [fx, rx]) for (const s of [1, -1]) Q4([wx - .7, .56, s * .7], [wx - .7, .56, s * .99], [wx - .73, .3, s * .99], [wx - .73, .3, s * .7], sh(RED, .9), 10);   /* mud flaps */ }

  /* ---- the kit ---- */
  bx([.33, 1.955, 0], [.07, .05, .56], BLK, 10); for (let k = 0; k < 6; k++) bx([.404, 1.955, -.45 + k * .18], [.004, .036, .07], LENS, 4, 'nx');   /* the roof light bar */
  for (const s of [1, -1]) { tube([-.72, .82, s * .7], [-.72, 1.8, s * .62], .04, [60, 62, 68], 10); tube([-.72, 1.8, s * .62], [-1.95, 1.22, s * .7], .035, [60, 62, 68], 10); } tube([-.72, 1.8, -.62], [-.72, 1.8, .62], .04, [60, 62, 68], 10);   /* the roll hoop and its stays */
  if (!far) {
    tube([-.72, .9, -.68], [-.72, 1.76, .6], .028, [60, 62, 68], 10); tube([-.72, .9, .68], [-.72, 1.76, -.6], .028, [60, 62, 68], 10);
    for (const s of [1, -1]) { bx([.8, 1.37, s * 1.0], [.045, .085, .075], BLK, 10); bx([.84, 1.3, s * .93], [.02, .02, .05], BLK, 10); bx([.753, 1.37, s * 1.0], [.002, .07, .06], [150, 170, 190], 2, 'px');     /* mirrors */
      tube([rx + .78, .47, s * .95], [fx - .78, .47, s * .95], .045, ALU, 2); for (const x of [rx + 1.0, .03, fx - 1.0]) bx([x, .49, s * .9], [.03, .02, .06], BLK, 10);                                   /* rock sliders */
      for (const x of [1.42, 1.62, 1.82]) { const y = top(x) + .05 + .045 * Math.sin(Math.PI * clamp((x - 1.0) / 1.5, 0, 1)); Q4([x, y + .016, s * .36], [x + .14, y + .016, s * .36], [x + .14, y + .01, s * .46], [x, y + .01, s * .46], BLK, 10); }   /* hood vents */
      bx([1.02, 1.32, s * .5], [.012, .012, .012], CHROME, 2); tube([.95, 1.33, s * .12], [.98, 1.36, s * .62], .012, BLK, 10); }                                                                        /* hood pins; wipers */
    const zs = sideZ(1.2, 1.2) + .03; tube([1.32, 1.16, zs], [1.02, 1.32, zs - .01], .05, BLK, 10); tube([1.02, 1.32, zs - .01], [.5, 1.9, .83], .045, BLK, 10); bx([.53, 1.96, .83], [.08, .075, .065], BLK, 10); bx([.612, 1.96, .83], [.003, .05, .045], [60, 60, 66], 10, 'nx');   /* the snorkel, up the screen pillar */
    tube([-.44, 1.88, -.5], [-.6, 2.55, -.5], .012, BLK, 10);                                                                                                      /* aerial */
    tube([X0 - .16, .52, -.52], [X0 + .5, .52, -.52], .045, CHROME, 2);                                                                                           /* exhaust */
    rallyWheelInto(b, p => [-1.24 + p[0], .98 + p[2], p[1]], 10, true); rallyWheelInto(b, p => [-2.02 + p[0], 1.05 + p[2] + p[0] * .13, p[1]], 10, true);       /* two spares, flat in the bed */
  }

  /* high quality: the cab you see through the glass, and the cut-out driver (the same as the block truck's) */
  if (hi) { const SEAT = [58, 42, 36], DASH = [40, 40, 46];
    for (const z of [-.36, .36]) { bx([-.18, 1.2, z], [.27, .07, .27], SEAT, 10); bx([-.42, 1.5, z], [.06, .3, .27], SEAT, 10); }
    bx([.74, 1.36, 0], [.18, .1, .84], DASH, 10); bx([.62, 1.4, -.36], [.06, .03, .03], [22, 22, 24], 10); bx([.1, 1.1, 0], [.55, .02, .84], [34, 30, 28], 10);
    if (S.raceDrivers === false) rtQuad(b, [[-.37, 1.31, -.36], [.38, 1.31, -.36], [.38, 1.79, -.36], [-.37, 1.79, -.36]], [0, 0, 1], [255, 255, 255], 91);
    if (S.raceDrivers === false) rtQuad(b, [[-.1, 1.34, -.62], [-.1, 1.34, -.18], [-.1, 1.82, -.18], [-.1, 1.82, -.62]], [1, 0, 0], [255, 255, 255], 92);
    if (S.raceDrivers === false) rtQuad(b, [[-.37, 1.31, .36], [.38, 1.31, .36], [.38, 1.79, .36], [-.37, 1.79, .36]], [0, 0, 1], [255, 255, 255], 93);
    if (S.raceDrivers === false) rtQuad(b, [[-.1, 1.34, .18], [-.1, 1.34, .62], [-.1, 1.82, .62], [-.1, 1.82, .18]], [1, 0, 0], [255, 255, 255], 94); }
  for (let i = 1; i < b.p.length; i += 3) b.p[i] += RT_LIFT;
  const m = mbFinish(b); m.tris = b.i.length / 3; return m; }

/* a rally wheel, written into mesh b through the placing function T: a knobbly tyre with bevelled shoulders and a white eight-spoke rim.
   The wheel's axle runs along z, the outside face at +z. spare = lighter, for the ones in the bed (no inner face). */
function rallyWheelInto(b, T, n, spare) { const RO = .476, HW = .158, RR = .29, TY = [30, 29, 28], TY2 = [44, 42, 40], RIM = [236, 236, 230], RIMD = [150, 150, 150], P = (r, k, z) => T([Math.cos(k / n * 6.2832) * r, Math.sin(k / n * 6.2832) * r, z]);
  const Q = (a, c, d, e, col, mat) => { const i0 = mbVert(b, a, col, mat), i1 = mbVert(b, c, col, mat), i2 = mbVert(b, d, col, mat), i3 = mbVert(b, e, col, mat); b.i.push(i0, i1, i2, i0, i2, i3); };
  for (let k = 0; k < n; k++) { const tc = k % 2 ? TY : TY2;
    Q(P(RO, k, -HW * .7), P(RO, k + 1, -HW * .7), P(RO, k + 1, HW * .7), P(RO, k, HW * .7), tc, 8);                                             /* tread, in alternating blocks */
    for (const s of spare ? [1] : [1, -1]) { Q(P(RO, k, s * HW * .7), P(RO, k + 1, s * HW * .7), P(RO - .06, k + 1, s * HW), P(RO - .06, k, s * HW), k % 2 ? TY2 : TY, 8);   /* shoulder */
      Q(P(RO - .06, k, s * HW), P(RO - .06, k + 1, s * HW), P(RR, k + 1, s * HW), P(RR, k, s * HW), TY, 8); }                                    /* sidewall */
    Q(P(RR, k, HW), P(RR, k + 1, HW), P(RR - .035, k + 1, HW - .05), P(RR - .035, k, HW - .05), RIM, 9);                                         /* rim lip */
    b.i.push(mbVert(b, P(RR - .035, k, HW - .05), k % 2 ? RIM : RIMD, 9), mbVert(b, P(RR - .035, k + 1, HW - .05), k % 2 ? RIM : RIMD, 9), mbVert(b, T([0, 0, HW - .02]), k % 2 ? RIM : RIMD, 9));   /* spokes, to a raised hub */
    if (!spare) b.i.push(mbVert(b, P(RR, k, -HW), [22, 22, 24], 9), mbVert(b, P(RR, k + 1, -HW), [22, 22, 24], 9), mbVert(b, T([0, 0, -HW + .05]), [22, 22, 24], 9)); } }
function buildRallyWheel() { const b = MB(); rallyWheelInto(b, p => p, 12, false); const m = mbFinish(b); m.tris = b.i.length / 3; return m; }
