/* ===== the hatchback rally car: a wedge, like a door stop with the thin end forward =====
   Low sharp nose, the waistline rising all the way back, a tall glass house and a chopped hatchback tail with a roof spoiler.
   Only the picture: the same wheel positions (TRUCK_BASE.wheelX), the same hit box and the same physics as every other truck.
   The driver sits where he sits in the block truck (head about 1.7 up), so the animated and the painted drivers both fit.
   hi = the cab inside, seen through the glass; far = fewer facets and no small parts for cars a long way off. */
function buildHatchCar(hi, far) { const b = MB(), PAINT = [214, 204, 182], BLK = [17, 17, 19], DARK = [30, 30, 32], CHROME = [200, 202, 206], GLASS = [26, 36, 48], LENS = [240, 236, 218], TAIL = [176, 28, 24];
  const fx = clamp(TRUCK_BASE.wheelX[0], 1.5, 1.75), rx = clamp(TRUCK_BASE.wheelX[1], -1.78, -1.42), X1 = 2.5, X0 = -2.55, AR = .64, AY = .36, SILL = .46, WI = .52, NA = far ? 5 : 10;
  const CF = 1.05, RY = 1.86, RF = .3, RB = -1.72, HX = -2.38, HY = 1.44;   /* screen foot, roof height, roof front and back, foot of the hatch glass */
  const sh = (c, s) => [Math.min(255, c[0] * s), Math.min(255, c[1] * s), Math.min(255, c[2] * s)];
  const Q4 = (p0, p1, p2, p3, col, mat, c1) => { const i0 = mbVert(b, p0, col, mat), i1 = mbVert(b, p1, col, mat), i2 = mbVert(b, p2, c1 || col, mat), i3 = mbVert(b, p3, c1 || col, mat); b.i.push(i0, i1, i2, i0, i2, i3); };
  const T3 = (p0, p1, p2, col, mat) => { b.i.push(mbVert(b, p0, col, mat), mbVert(b, p1, col, mat), mbVert(b, p2, col, mat)); };
  const bx = (c, h, col, mat, skip) => rtBox(b, c, h, col, mat, skip), mz = p => [p[0], p[1], -p[2]], both = fn => { fn(1, p => p); fn(-1, mz); };

  /* ---- the lower body: side view and width ---- */
  const Wd = x => .9 - (x > 1.8 ? .16 * ((x - 1.8) / .7) ** 2 : 0) - (x < -2.1 ? .06 * ((-2.1 - x) / .45) ** 2 : 0);          /* half-width: a pointed nose, a rounded tail */
  const belt = x => x > 2.2 ? .9 + .05 * (X1 - x) / .3 : .95 + .33 * (2.2 - x) / (2.2 - X0);                                  /* the waist: low at the nose, rising all the way back (the wedge) */
  const arch = x => { let y = 0; for (const wx of [fx, rx]) { const d = x - wx; if (Math.abs(d) < AR) y = Math.max(y, AY + Math.sqrt(AR * AR - d * d)); } return y; };
  const base = x => x > fx + AR ? SILL + .14 * clamp((x - fx - AR) / (X1 - fx - AR), 0, 1) : x < rx - AR ? SILL + .16 * clamp((rx - AR - x) / (rx - AR - X0), 0, 1) : SILL;
  const bot = x => Math.max(base(x), arch(x));
  const sideZ = (x, y) => { const u = clamp((y - SILL) / .4, 0, 1); let fl = 0; for (const wx of [fx, rx]) { const d = Math.hypot(x - wx, y - AY) - AR; fl = Math.max(fl, .08 * Math.exp(-((d / .18) ** 2))); } return Wd(x) - .06 * (1 - u) ** 2 - .04 * clamp((y - belt(x) + .2) / .2, 0, 1) + fl; };
  const ROWS = far ? [0, .5, 1] : [0, .2, .45, .72, 1], NR = ROWS.length;
  const prof = x => { const yb = bot(x), yt = belt(x), o = [[[x, yb, WI], BLK, 10]];
    for (let j = 0; j < NR; j++) { const y = lerp(yb, yt, ROWS[j]); o.push([[x, y, sideZ(x, y)], sh(PAINT, j === 0 ? .84 : 1), 1]); }
    const zs = sideZ(x, yt), hood = x > CF, crown = hood ? .035 * Math.sin(Math.PI * clamp((x - CF) / (X1 - CF), 0, 1)) : 0;
    o.push([[x, yt + .02, zs - .08], sh(PAINT, 1.05), 1]); o.push([[x, yt + .03 + crown, zs * .45], sh(PAINT, 1.08), 1]); o.push([[x, yt + .035 + crown, 0], sh(PAINT, 1.1), 1]); return o; };
  const loft = xs => { let A = prof(xs[0]); for (let i = 1; i < xs.length; i++) { const B = prof(xs[i]);
      for (let k = 0; k + 1 < A.length; k++) { const m = A[k + 1][2], ca = A[k + 1][1], c0 = k > 0 && m === 1 ? A[k][1] : ca; both((s, f) => Q4(f(A[k][0]), f(B[k][0]), f(B[k + 1][0]), f(A[k + 1][0]), c0, m, ca)); } A = B; } };
  const arcX = (wx, t0, t1) => { const o = []; for (let k = 0; k <= NA; k++) o.push(wx + AR * Math.cos(lerp(t0, t1, k / NA))); return o; };
  const tS = Math.asin((SILL - AY) / AR), tF = Math.asin(Math.min(.99, (base(fx + AR) - AY) / AR)), tR = Math.asin(Math.min(.99, (base(rx - AR) - AY) / AR));
  const fA = arcX(fx, tF, Math.PI - tS), rA = arcX(rx, tS, Math.PI - tR);
  loft([X1, 2.44, 2.3, ...fA, CF, .5, 0, -.5, -1.0, ...rA, -2.35, -2.48, X0]);
  /* nose and tail caps */
  for (const [x, dx] of [[X1, .04], [X0, -.03]]) { const A = prof(x), C = [x + dx, (bot(x) + belt(x)) / 2, 0], lo = [x, bot(x), 0], hi2 = A[A.length - 1][0];
    both((s, f) => { for (let k = 1; k + 1 < A.length; k++) T3(C, f(A[k][0]), f(A[k + 1][0]), sh(PAINT, .95), 1); T3(C, lo, f(A[1][0]), sh(PAINT, .9), 1); T3(C, f(A[A.length - 1][0]), hi2, sh(PAINT, .95), 1); }); }
  /* wheel wells and black arch lips */
  for (const [wx, xs] of [[fx, fA], [rx, rA]]) both((s, f) => { for (let k = 0; k + 1 < xs.length; k++) { const a = [xs[k], arch(xs[k]), WI], c = [xs[k + 1], arch(xs[k + 1]), WI]; T3(f([wx, AY, WI]), f(a), f(c), [12, 12, 13], 10);
    const lip = x => { const y = arch(x), dx = (x - wx) / AR, dy = (y - AY) / AR, x2 = x + dx * .07, y2 = y + dy * .07; return [[x, y, sideZ(x, y) + .02], [x2, y2, sideZ(x2, y2) + .02]]; }, L0 = lip(xs[k]), L1 = lip(xs[k + 1]); Q4(f(L0[0]), f(L1[0]), f(L1[1]), f(L0[1]), BLK, 10); } });
  bx([0, .47, 0], [2.3, .07, WI], [20, 20, 22], 10, 'pz nz');

  /* ---- the glass house: raked screen, flat roof, side glass with black pillars, the hatch glass sloping down at the back ---- */
  const zb = x => sideZ(x, belt(x)) - .1, ZR = .7, gx = [CF, RF, -.55, RB, HX], gy = [belt(CF) + .03, RY, RY, RY, HY], gz = [zb(CF), ZR, ZR, ZR, zb(HX) + .04];
  both((s, f) => { for (let i = 0; i + 1 < gx.length; i++) { const a = gx[i], c = gx[i + 1];
      Q4(f([a, belt(a) + .03, zb(a)]), f([c, belt(c) + .03, zb(c)]), f([c, gy[i + 1], gz[i + 1]]), f([a, gy[i], gz[i]]), GLASS, 3); }   /* side glass, one pane per bay */
    for (const i of [1, 2, 3]) { const x = gx[i], y0 = belt(x) + .03, z0 = zb(x) + .012, z1 = gz[i] + .012; Q4(f([x + .06, y0, z0]), f([x - .06, y0, z0]), f([x - .06, gy[i], z1]), f([x + .06, gy[i], z1]), BLK, 10); }   /* pillars */
    const SC = (t, u) => [lerp(CF, RF, t), lerp(belt(CF) + .03, RY, t), lerp(gz[0], ZR, t) * u];
    Q4(f(SC(0, 1.005)), f(SC(1, 1.005)), f(SC(1, .93)), f(SC(0, .93)), BLK, 10);   /* screen pillar */
    Q4(f([RB, RY, ZR]), f([HX, HY, gz[4]]), f([HX, HY, gz[4] - .06]), f([RB, RY, ZR - .06]), BLK, 10); });   /* hatch pillar */
  Q4([CF, belt(CF) + .03, -gz[0] * .93], [CF, belt(CF) + .03, gz[0] * .93], [RF, RY, ZR * .93], [RF, RY, -ZR * .93], GLASS, 3);   /* windscreen */
  Q4([RB, RY, -(ZR - .06)], [RB, RY, ZR - .06], [HX, HY, gz[4] - .06], [HX, HY, -(gz[4] - .06)], GLASS, 3);                      /* hatch glass */
  Q4([HX, HY, -gz[4]], [HX, HY, gz[4]], [X0, belt(X0) + .035, zb(X0) + .06], [X0, belt(X0) + .035, -zb(X0) - .06], sh(PAINT, .96), 1);   /* the tail panel under the hatch glass */
  const rz = [-ZR, -.38, .38, ZR], ryy = [RY, RY + .035, RY + .035, RY];
  for (let k = 0; k < 3; k++) Q4([RF, ryy[k], rz[k]], [RB, ryy[k], rz[k]], [RB, ryy[k + 1], rz[k + 1]], [RF, ryy[k + 1], rz[k + 1]], sh(PAINT, 1.1), 1);   /* the roof, crowned */
  both((s, f) => Q4(f([RF, RY, ZR]), f([RB, RY, ZR]), f([RB, RY - .02, ZR + .015]), f([RF, RY - .02, ZR + .015]), sh(PAINT, .9), 1));   /* roof edge */
  /* the roof spoiler over the hatch, on two stands */
  bx([RB - .16, RY + .1, 0], [.2, .018, .72], BLK, 10); both((s, f) => { bx(f([RB - .16, RY + .14, .73]), [.22, .06, .012], BLK, 10); bx(f([RB - .06, RY + .04, .45]), [.04, .05, .02], BLK, 10); });

  /* ---- face and tail ---- */
  { const yN = (bot(X1) + belt(X1)) / 2;
    bx([X1 + .06, .64, 0], [.08, .09, Wd(X1) + .1], BLK, 10); bx([X1 + .14, .58, 0], [.01, .03, .5], [40, 40, 44], 10, 'nx');   /* front bumper and its lip */
    bx([X1 + .025, yN + .02, 0], [.012, .035, .42], [26, 26, 28], 10, 'nx');   /* grille slot */
    both((s, f) => { const z = Wd(2.35) - .2; Q4(f([2.38, belt(2.38) + .005, z - .2]), f([2.38, belt(2.38) + .005, z + .12]), f([2.2, belt(2.2) + .02, z + .16]), f([2.2, belt(2.2) + .02, z - .18]), LENS, 4); });   /* slim wedge headlamps on the nose */
    if (!far) both((s, f) => { bx(f([X1 + .13, .68, .52]), [.01, .05, .07], LENS, 4, 'nx'); });   /* fog lamps in the bumper */
    const wT = Wd(X0); both((s, f) => { bx(f([X0 - .012, belt(X0) - .1, wT - .22]), [.012, .07, .14], TAIL, 5, 'px'); bx(f([X0 - .02, belt(X0) - .21, wT - .22]), [.004, .025, .1], [250, 150, 30], 10, 'px'); });   /* tail lamps */
    bx([X0 - .07, .66, 0], [.07, .08, wT + .06], BLK, 10); bx([X0 - .06, .5, -.5], [.15, .04, .04], CHROME, 2);   /* rear bumper, exhaust */ }
  if (!far) { both((s, f) => { bx(f([.98, belt(.98) + .12, .96]), [.05, .06, .06], BLK, 10); bx(f([.95, belt(.98) + .12, .9]), [.04, .015, .05], BLK, 10); });   /* mirrors */
    both((s, f) => { for (const x of [1.35, 1.55]) Q4(f([x, belt(x) + .06, .28]), f([x + .12, belt(x + .12) + .06, .28]), f([x + .12, belt(x + .12) + .06, .4]), f([x, belt(x) + .06, .4]), BLK, 10); });   /* bonnet vents */
    bx([RB + .6, RY + .06, 0], [.03, .03, .12], BLK, 10); }   /* roof vent */

  /* high quality: seats and dash seen through the glass, and the flat painted drivers when the animated ones are off (same places as the block truck) */
  if (hi) { const SEAT = [58, 42, 36], DASH = [40, 40, 46];
    for (const z of [-.36, .36]) { bx([-.18, 1.2, z], [.27, .07, .27], SEAT, 10); bx([-.44, 1.34, z], [.05, .15, .25], SEAT, 10); }
    bx([.74, 1.28, 0], [.18, .09, .78], DASH, 10); bx([.1, 1.02, 0], [.55, .02, .78], [34, 30, 28], 10); bx([-1.2, 1.0, 0], [.5, .06, .72], [34, 30, 28], 10);
    if (S.raceDrivers === false) { rtQuad(b, [[-.37, 1.31, -.36], [.38, 1.31, -.36], [.38, 1.79, -.36], [-.37, 1.79, -.36]], [0, 0, 1], [255, 255, 255], 91); rtQuad(b, [[-.1, 1.34, -.62], [-.1, 1.34, -.18], [-.1, 1.82, -.18], [-.1, 1.82, -.62]], [1, 0, 0], [255, 255, 255], 92);
      rtQuad(b, [[-.37, 1.31, .36], [.38, 1.31, .36], [.38, 1.79, .36], [-.37, 1.79, .36]], [0, 0, 1], [255, 255, 255], 93); rtQuad(b, [[-.1, 1.34, .18], [-.1, 1.34, .62], [-.1, 1.82, .62], [-.1, 1.82, .18]], [1, 0, 0], [255, 255, 255], 94); } }
  for (let i = 1; i < b.p.length; i += 3) b.p[i] += RT_LIFT;
  const m = mbFinish(b); m.tris = b.i.length / 3; return m; }
