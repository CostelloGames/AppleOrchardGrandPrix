/* ===== your racing career: the bank, your own truck, everything you've bought, every race you've run =====
   One saved record (browser storage, saved on every change): money, owned items, your truck's set-up, race history and totals.
   Your truck starts as a beat-up old pickup in the colour you picked; prize money buys paint, parts, decals and lettering, interior trim,
   accessories, and clothes and kit for your driver. Bought things are yours for good and can be swapped any time. Switch: raceCareer */
const CAR_COLS = [['Fire red', [196, 38, 32]], ['Sky blue', [60, 120, 200]], ['Grass green', [60, 140, 60]], ['School-bus yellow', [240, 190, 30]], ['White', [236, 234, 228]], ['Black', [28, 28, 30]],
  ['Orange', [236, 120, 30]], ['Purple', [110, 50, 170]], ['Hot pink', [236, 80, 160]], ['Teal', [30, 150, 140]], ['Navy', [26, 40, 96]], ['Maroon', [110, 26, 34]], ['Silver', [180, 184, 190]],
  ['Gold', [212, 170, 60]], ['Lime', [150, 210, 40]], ['Brown', [110, 70, 40]], ['Cream', [234, 222, 190]], ['Turquoise', [40, 200, 200]], ['Candy apple', [170, 10, 20]], ['Midnight', [20, 18, 40]]];
const CAR_STARTCOLS = 6;   /* the first six are free: the starter truck's colour is picked from these */
const LIVERY = RT_SKINS.map((K, i) => [K.name, 20 + i]);
const CAT = {
  body: [['block', 'Block pickup (your starter)', 0], ['rally', 'Rally body', 2500]],
  cond: [['beat', 'Beat-up (rust and primer)', 0], ['fresh', 'Fresh paint, full respray', 600]],
  paintjob: [['plain', 'Plain', 0], ['p1', 'Two-tone (lower)', 300], ['p2', 'Racing stripes', 350], ['p3', 'Belt stripe', 300], ['p4', 'Swoosh', 450], ['p5', 'Triple pinstripe', 400], ['p6', 'Door panel', 400], ['p7', 'Top and bottom', 350]]
    .concat(LIVERY.map(([n, p], i) => ['L' + p, n + ' livery', 800 + (i % 5) * 150])),
  colour: CAR_COLS.map(([n], i) => ['c' + i, n, i < CAR_STARTCOLS ? 0 : 150 + (i % 4) * 75]),
  rim: [['steel', 'Steel', 0, null], ['chrome', 'Chrome', 300, [210, 214, 220]], ['black', 'Black', 250, [30, 30, 34]], ['gold', 'Gold', 600, [214, 172, 60]], ['red', 'Red', 250, [190, 30, 30]], ['white', 'White', 250, [236, 236, 232]], ['blue', 'Blue', 250, [50, 90, 200]]],
  tyre: [['plain', 'Plain', 0], ['letters', 'Raised white letters', 300], ['wall', 'Whitewalls', 350]],
  bump: [['stock', 'Stock chrome', 0, null], ['black', 'Black', 150, [26, 26, 28]], ['body', 'Body colour', 250, 'body'], ['gold', 'Gold', 500, [214, 172, 60]], ['red', 'Red', 200, [190, 30, 30]]],
  int: [['stock', 'Stock (dark grey)', 0, null]].concat(CAR_COLS.map(([n, c], i) => ['i' + i, n, 200, c])),
  seat: [['stock', 'Stock brown vinyl', 0, null], ['redl', 'Red leather', 300, [150, 26, 24]], ['blackl', 'Black leather', 300, [22, 22, 24]], ['whitel', 'White leather', 300, [226, 222, 214]], ['tan', 'Tan suede', 250, [176, 134, 90]], ['blue', 'Blue cloth', 200, [40, 70, 150]], ['green', 'Racing green', 250, [30, 80, 50]]],
  steer: [['stock', 'Stock black', 0, null], ['red', 'Red', 150, [180, 30, 30]], ['wood', 'Wood', 300, [120, 72, 36]], ['chrome', 'Chrome', 350, [210, 214, 220]], ['white', 'White', 150, [230, 230, 226]], ['gold', 'Gold', 500, [214, 172, 60]]],
  acc: [['lightbar', 'Roof light bar', 700], ['bullbar', 'Bull bar', 500], ['rack', 'Roof rack', 400], ['snorkel', 'Snorkel', 450], ['flaps', 'Mud flaps', 150], ['spare', 'Spare tyre in the bed', 300], ['antenna', 'CB antenna', 120]],
  wrap: [['none', 'No wrap (your paint)', 0], ['farm', 'Rusty Farm Hauler wrap', 600], ['red', 'Basic Red wrap (new paint)', 400], ['surf', 'Island Surf wrap', 900], ['hell', 'Hellfire wrap', 1200], ['apple', 'Apple Racing wrap', 1200]],
  sticker: [['apple', 'Golden apple', 100], ['flame', 'Flames', 150], ['star', 'Star', 75], ['bolt', 'Lightning bolt', 100], ['skull', 'Skull', 150], ['flag', 'Chequered flag', 100], ['heart', 'Heart', 75], ['paw', 'Paw print', 100], ['roundel', 'Number roundel', 120], ['bowtie', 'Bowtie sponsor', 200]],
  letters: [['kit', 'Lettering kit (names, numbers, slogans)', 150]],
  font: [['block', 'Block', 0], ['script', 'Script', 200], ['stencil', 'Stencil', 200], ['western', 'Western', 250]],
  hat: (typeof KIT_ROWS !== 'undefined' ? KIT_ROWS.headwear : []).map((h, i) => [h, h.replace(/_/g, ' '), [0, 1, 4].includes(i) ? 0 : [0, 0, 300, 250, 0, 300, 120, 150, 400, 250, 200][i] || 200]),
  glasses: (typeof KIT_ROWS !== 'undefined' ? KIT_ROWS.eyewear : []).map((h, i) => [h, h.replace(/_/g, ' '), [0, 1].includes(i) ? 0 : [0, 0, 150, 200, 250][i]]),
  shirt: (typeof KIT_ROWS !== 'undefined' ? KIT_ROWS.cab_torso : []).map((h, i) => [h, h.replace(/_/g, ' '), [4, 5, 9].includes(i) ? 0 : 250 + (i % 3) * 100]),
  pants: ['denim', 'black', 'olive', 'khaki', 'red', 'white', 'yellow', 'purple'].map((h, i) => [h, h, [0, 1, 3].includes(i) ? 0 : 120]),
  shoes: ['black boots', 'brown boots', 'red sneakers', 'white sneakers', 'yellow boots'].map((h, i) => [h, h, [0, 3].includes(i) ? 0 : 120]) };
/* which creator choice each driver shop list stands for */
const CAR_DRV = { hat: 'hat', glasses: 'glasses', shirt: 'shirt', pants: 'pants', shoes: 'shoes' };
const CAR = { st: null, decalKey: '', accKey: '' };
function careerOn() { return typeof S === 'undefined' || S.raceCareer !== false; }
function carNew() { const owned = {}; for (const k in CAT) owned[k] = CAT[k].filter(x => x[2] === 0).map(x => x[0]);
  return { v: 1, money: 0, owned, truck: { body: 'block', cond: 'beat', job: 'plain', a: 0, b: 4, c: 5, rim: 'steel', tyre: 'plain', bump: 'stock', int: 'stock', seat: 'stock', steer: 'stock', acc: [], decals: [] },
    results: [], races: 0, wins: 0, podiums: 0, earned: 0, rookie: true, made: Date.now() }; }
function car() { if (!CAR.st) { CAR.st = store.get('career', null) || carNew(); const d = carNew(); for (const k in d) if (CAR.st[k] === undefined) CAR.st[k] = d[k]; for (const k in d.owned) if (!CAR.st.owned[k]) CAR.st.owned[k] = d.owned[k]; for (const k in d.truck) if (CAR.st.truck[k] === undefined) CAR.st.truck[k] = d.truck[k]; } return CAR.st; }
function carSave() { store.set('career', car()); }
/* switch 'freeLooks' (on): everything in the garage counts as owned, nothing has to be bought */
const carOwns = (cat, id) => S.freeLooks !== false || (car().owned[cat] && car().owned[cat].includes(id));
const carItem = (cat, id) => (CAT[cat] || []).find(x => x[0] === id);
function carBuy(cat, id) { const C = car(), it = carItem(cat, id); if (!it || carOwns(cat, id)) return true; if (C.money < it[2]) return false; C.money -= it[2]; C.owned[cat].push(id); carSave(); try { auTone(880, 1320, .12, .15 * sv('vol'), 'square'); } catch (e) { } return true; }
const carCol = i => (CAR_COLS[i] || CAR_COLS[0])[1];

/* ---------- prize money: by finishing place, more for longer races and bigger fields; a bonus for a track record; your first race pays a rookie bonus ---------- */
function carPrize(place, laps, field, record) { const base = [0, 1000, 650, 450, 300, 220, 160, 120, 100][place] ?? 100, k = Math.sqrt(Math.max(1, laps) / 3) * (1 + Math.max(0, field - 1) * .06);
  const lines = [['Finishing ' + ORDS(place), Math.round(base * k / 10) * 10]]; if (record) lines.push(['Track record', 250]); if (car().rookie) lines.push(['Rookie bonus (first race)', 500]); return lines; }
/* after a race (called by the after-race chain): pays out, records the result, saves */
function carRecord(R) { if (!careerOn() || R.spectate || !R.laps_t || R.laps_t.length < R.laps) return null; const C = car(), st = rallyStandings(R), place = st.findIndex(e => e.me) + 1, field = st.length;
  const tot = R.laps_t.reduce((a, b) => a + b, 0) + (R.penalty || 0), tb = typeof hsLoad === 'function' ? hsLoad(R) : { list: [] }, record = R.ai && tb.list.length && tot <= tb.list[0].t;
  const lines = R.ai ? carPrize(place, R.laps, field, record) : [['Time trial (' + R.laps + ' laps)', R.laps * 60]], pay = lines.reduce((a, l) => a + l[1], 0);
  C.money += pay; C.earned += pay; C.races++; if (R.ai && place === 1) C.wins++; if (R.ai && place <= 3) C.podiums++; C.rookie = false;
  C.results.unshift({ d: Date.now(), course: RALLY.course ? RALLY.course.name : '', laps: R.laps, place: R.ai ? place : 0, field, time: tot, pay }); C.results = C.results.slice(0, 60); carSave();
  return { lines, pay, place, field, tot }; }

/* ---------- your truck, painted and dressed: rtPaint asks here first for your truck ---------- */
function myTruckSpec() { const T = car().truck, job = T.job, fresh = T.cond === 'fresh'; let pat = 38, a = carCol(T.a), b = [118, 74, 44], c = [150, 146, 136];
  if (fresh) { b = carCol(T.b); c = carCol(T.c); pat = job === 'plain' ? 0 : job[0] === 'p' ? +job.slice(1) : +job.slice(1); } return { pat, a, b, c, fresh }; }
function myTruckPaint(gl, U) { if (S.raceBody === 'hatch' || !careerOn() || RACE.truckStyle !== 'square') return false; const T = car().truck, P = myTruckSpec(), hi = S.raceHigh && P.pat >= 20 ? 100 : 0;
  { const want = T.body === 'rally' ? 'rally' : 'block'; if ((S.raceBody === 'rally' ? 'rally' : 'block') !== want && !CAR.bodySet) { CAR.bodySet = true; setTimeout(() => { if (S.raceBody !== 'hatch') setS('raceBody', want); CAR.bodySet = false; }, 0); } }
  gl.uniform4f(U.uPaint, P.a[0] / 255, P.a[1] / 255, P.a[2] / 255, T.body === 'rally' ? 2 : 1); gl.uniform4f(U.uPaintB, P.b[0] / 255, P.b[1] / 255, P.b[2] / 255, P.pat + hi); gl.uniform4f(U.uPaintC, P.c[0] / 255, P.c[1] / 255, P.c[2] / 255, P.fresh ? 2 : 1);
  if (U.uNum) gl.uniform1f(U.uNum, P.pat >= 20 ? P.pat - 19 : rtSkinOf(true, 0) + 1);
  const it = (cat, id) => carItem(cat, id) || [], bump = it('bump', T.bump)[3], rim = it('rim', T.rim)[3];
  if (U.uMyBump) gl.uniform4f(U.uMyBump, ...(bump === 'body' ? P.a.map(v => v / 255) : bump ? bump.map(v => v / 255) : [0, 0, 0]), bump ? 1 : 0);
  if (U.uMyRim) gl.uniform4f(U.uMyRim, ...(rim ? rim.map(v => v / 255) : [.69, .67, .63]), (rim ? 1 : 0) + (T.tyre === 'letters' ? 1 : T.tyre === 'wall' ? 2 : 0) + (!rim && T.tyre !== 'plain' ? 1 : 0));
  myTruckInt(gl, U, 1); myDecalBind(gl, U); return true; }
function myTruckInt(gl, U, mode) { if (!U.uMyInt) return; const T = car().truck, ic = (carItem('int', T.int) || [])[3], sc = (carItem('seat', T.seat) || [])[3], wc = (carItem('steer', T.steer) || [])[3], on = ic || sc || wc;
  gl.uniform4f(U.uMyInt, ...(ic || [40, 40, 44]).map(v => v / 255), on ? 1 : 0); gl.uniform4f(U.uMySeat, ...(sc || [58, 42, 36]).map(v => v / 255), 1); gl.uniform4f(U.uMySteer, ...(wc || [22, 22, 24]).map(v => v / 255), mode === 2 ? 2 : 1); }
/* in the cab view: the dash, the seat and the wheel you're looking at */
function myTruckCab(gl, U, part) { if (!careerOn() || !U.uMyInt) return; myTruckInt(gl, U, part === 2 ? 2 : 1); }
function myTruckOff(gl, U, keepRim) { if (U.uMyBump) gl.uniform4f(U.uMyBump, 0, 0, 0, 0); if (U.uMyInt) gl.uniform4f(U.uMyInt, 0, 0, 0, 0); if (U.uMyDecal) gl.uniform4f(U.uMyDecal, 0, 0, 0, 0); if (!keepRim && U.uMyRim) gl.uniform4f(U.uMyRim, 0, 0, 0, 0); }

/* ---------- accessories: a little mesh of their own, drawn with your truck ---------- */
function myTruckAcc() { if (S.raceBody === 'hatch' || !careerOn()) return null; const A = car().truck.acc, key = A.join(','); if (CAR.accKey === key) return CAR.acc; CAR.accKey = key; CAR.acc = null; if (!A.length) return null;
  const b = MB(), L = .12, CH = [205, 208, 212], DK = [28, 28, 30], AMB = [255, 170, 40], has = x => A.includes(x);
  if (has('lightbar')) { mbBox(b, [.2, 1.98 + L, 0], [.08, .05, .78], DK, 10); for (const z of [-.6, -.2, .2, .6]) mbBox(b, [.29, 1.98 + L, z], [.012, .04, .12], [255, 250, 230], 4); }
  if (has('bullbar')) { for (const z of [-.7, .7]) mbBox(b, [2.72, .95 + L, z], [.035, .32, .035], CH, 2); mbBox(b, [2.72, 1.24 + L, 0], [.035, .035, .74], CH, 2); mbBox(b, [2.72, .78 + L, 0], [.035, .035, .74], CH, 2); }
  if (has('rack')) { for (const z of [-.72, .72]) mbBox(b, [.2, 2.02 + L, z], [.6, .025, .025], DK, 10); for (const x of [-.25, .2, .65]) mbBox(b, [x, 2.02 + L, 0], [.025, .025, .74], DK, 10); }
  if (has('snorkel')) { mbBox(b, [.95, 1.45 + L, .95], [.05, .45, .05], DK, 10); mbBox(b, [.95, 1.92 + L, .9], [.09, .05, .09], DK, 10); }
  if (has('flaps')) for (const x of [TRUCK_BASE.wheelX[0] - .52, TRUCK_BASE.wheelX[1] - .52]) for (const z of [-.86, .86]) mbBox(b, [x, .52 + L, z], [.01, .2, .1], DK, 10);
  if (has('spare')) { mbBox(b, [-1.9, .98 + L, 0], [.16, .3, .3], [30, 29, 28], 8); mbBox(b, [-1.9, .98 + L, 0], [.17, .15, .15], [176, 170, 160], 9); }
  if (has('antenna')) mbBox(b, [-.48, 2.3 + L, -.8], [.01, .45, .01], DK, 10);
  return CAR.acc = mbFinish(b); }

/* ---------- decals and lettering: drawn onto one picture (the side, 5.2 x 1.5 m at 200 px a metre, and the hood below it) ---------- */
const CAR_FONTS = { block: 'bold {s}px Impact, "Arial Black", sans-serif', script: 'italic bold {s}px "Brush Script MT", "Segoe Script", cursive', stencil: 'bold {s}px "Stencil", "Courier New", monospace', western: 'bold {s}px "Rockwell", "Georgia", serif' };
function carSticker(g, kind, s, col, num) { g.save(); g.scale(s / 100, s / 100); g.lineJoin = 'round'; const st = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  if (kind === 'star') { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 50; p.push([Math.cos(a) * r, Math.sin(a) * r]); } path(p); g.fillStyle = col || '#ffd23a'; g.fill(); st('#222', 5); }
  else if (kind === 'bolt') { path([[10, -50], [-25, 5], [0, 5], [-12, 50], [28, -10], [2, -10]]); g.fillStyle = col || '#ffe23a'; g.fill(); st('#222', 5); }
  else if (kind === 'heart') { g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-60, 0, -40, -50, 0, -20); g.bezierCurveTo(40, -50, 60, 0, 0, 40); g.fillStyle = col || '#e8243a'; g.fill(); st('#222', 5); }
  else if (kind === 'flame') { for (const [w, c] of [[1, col || '#ff4a1a'], [.7, '#ffb020'], [.4, '#fff07a']]) { g.beginPath(); g.moveTo(-60 * w, 30 * w); for (let i = 0; i < 5; i++) { g.quadraticCurveTo((-50 + i * 25) * w, (-40 + (i % 2) * 25) * w, (-40 + i * 25) * w, (-10 - i * 8) * w); } g.quadraticCurveTo(60 * w, -10 * w, 60 * w, 20 * w); g.quadraticCurveTo(0, 50 * w, -60 * w, 30 * w); g.fillStyle = c; g.fill(); } }
  else if (kind === 'flag') { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f0'; g.fillRect(-48 + i * 16, -32 + j * 16, 16, 16); } g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(-48, -32, 96, 64); }
  else if (kind === 'skull') { g.beginPath(); g.arc(0, -8, 36, 0, Math.PI * 2); g.fillStyle = col || '#f4f2ea'; g.fill(); g.fillRect(-20, 18, 40, 22); g.fillStyle = '#111'; for (const x of [-14, 14]) { g.beginPath(); g.arc(x, -10, 10, 0, Math.PI * 2); g.fill(); } path([[0, 2], [-6, 14], [6, 14]]); g.fill(); for (const x of [-12, 0, 12]) g.fillRect(x - 2, 26, 4, 14); }
  else if (kind === 'paw') { g.fillStyle = col || '#2a2a2a'; g.beginPath(); g.ellipse(0, 14, 26, 22, 0, 0, Math.PI * 2); g.fill(); for (const [x, y] of [[-28, -14], [-10, -30], [10, -30], [28, -14]]) { g.beginPath(); g.ellipse(x, y, 10, 13, 0, 0, Math.PI * 2); g.fill(); } }
  else if (kind === 'roundel') { g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.fillStyle = '#f4f4f0'; g.fill(); st('#111', 6); g.fillStyle = col || '#111'; g.font = 'bold 56px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num ?? 7), 0, 3); }
  else if (kind === 'apple') { g.beginPath(); g.arc(-14, 6, 32, 0, Math.PI * 2); g.arc(14, 6, 32, 0, Math.PI * 2); g.fillStyle = col || '#e0b030'; g.fill(); g.fillStyle = '#5a3a1a'; g.fillRect(-3, -40, 6, 18); g.fillStyle = '#4aa040'; g.beginPath(); g.ellipse(14, -34, 14, 7, -.5, 0, Math.PI * 2); g.fill(); }
  else if (kind === 'bowtie') { const I = CAR.logo || (CAR.logo = Object.assign(new Image(), { src: lkLogoURL() })); if (I.complete && I.naturalWidth) { const w = 100, h = w * I.naturalHeight / I.naturalWidth; g.imageSmoothingEnabled = false; g.drawImage(I, -w / 2, -h / 2, w, h); } }
  g.restore(); }
/* where each place lives on the decal sheet: [left, top, width, height] (the shader reads the same areas off the truck) */
const DECAL_AREA = { side: [0, 0, 1040, 300], hood: [0, 320, 368, 326], roof: [380, 320, 368, 284], tail: [760, 320, 368, 168], bed: [0, 660, 368, 414] };
function myDecalCanvas() { const D = car().truck.decals, key = JSON.stringify(D) + (CAR.logo && CAR.logo.complete ? 1 : 0); if (CAR.decalKey === key && CAR.dcv) return CAR.dcv;
  const cv = CAR.dcv || (CAR.dcv = document.createElement('canvas')); cv.width = 1140; cv.height = 1080; const g = cv.getContext('2d'); g.clearRect(0, 0, 1140, 1080);
  for (const d of D) { g.save(); const A = DECAL_AREA[d.place] || DECAL_AREA.side; g.beginPath(); g.rect(A[0], A[1], A[2], A[3]); g.clip(); g.translate(A[0] + d.x, A[1] + d.y); g.rotate((d.r || 0) * Math.PI / 180);
    if (d.kind === 'text') { const f = CAR_FONTS[d.font] || CAR_FONTS.block; g.font = f.replace('{s}', Math.round(d.s)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, d.s / 9); g.strokeStyle = d.out || '#111'; g.strokeText(d.text, 0, 0); g.fillStyle = d.col || '#fff'; g.fillText(d.text, 0, 0); }
    else carSticker(g, d.kind, d.s, d.col, d.num); g.restore(); }
  CAR.decalKey = key; CAR.decalDirty = true; return cv; }
function myDecalBind(gl, U) { if (!U.uMyDecal) return; const D = car().truck.decals; if (!D.length) { gl.uniform4f(U.uMyDecal, 0, 0, 0, 0); return; } const cv = myDecalCanvas();
  if (!CAR.dtex) CAR.dtex = gl.createTexture(); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, CAR.dtex);
  if (CAR.decalDirty) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); CAR.decalDirty = false; }
  gl.uniform1i(U.uMyDecalTex, 11); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.uMyDecal, 1, 0, 0, 0); }

/* ---------- the prize-money screen, after the podium: what you won, line by line, counted into your bank ---------- */
const PAY = { on: false };
function payoutStart(R, done) { const res = carRecord(R); if (!res) return done(); PAY.res = res; PAY.done = done; PAY.on = true; PAY.t = 0; PAY.bank0 = car().money - res.pay;
  if (!PAY.cv) { const cv = PAY.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:46;cursor:pointer'; document.body.append(cv);
    cv.addEventListener('pointerdown', e => { e.stopPropagation(); payNext(); }); addEventListener('keydown', e => { if (!PAY.on) return; e.preventDefault(); e.stopPropagation(); payNext(); }, true); }
  PAY.cv.style.display = ''; PAY.last = performance.now(); try { cerCheer(false); } catch (e) { } requestAnimationFrame(payFrame); }
function payNext() { if (PAY.t < 2.2) { PAY.t = 2.2; return; } PAY.on = false; PAY.cv.style.display = 'none'; const d = PAY.done; PAY.done = null; if (d) d(); }
function payFrame(now) { if (!PAY.on) return; requestAnimationFrame(payFrame); const dt = Math.min(.05, (now - PAY.last) / 1000); PAY.last = now; const t0 = PAY.t; PAY.t += dt; if (PAY.t > 9) { payNext(); payNext(); return; }
  { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p), b = !!(gp && gp.buttons.some((x, i) => (i === 0 || i === 9) && x.pressed)); if (b && !PAY.pad && PAY.t > .4) payNext(); PAY.pad = b; }
  const cv = PAY.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), px = Math.max(2, Math.floor(Math.min(W / 300, H / 170))), t = PAY.t, P = PAY.res, C = car();
  const text = (s, x, y, size, col, al = 'center') => { g.font = `bold ${size}px ui-monospace,monospace`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = Math.max(2, size / 7); g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  g.fillStyle = 'rgba(6,18,10,.86)'; g.fillRect(0, 0, W, H);
  text('PRIZE MONEY', W / 2, H * .12, px * 14, '#7ef07a'); text((RALLY.course ? RALLY.course.name.toUpperCase() : '') + (P.place ? ' · ' + ORDS(P.place).toUpperCase() + ' OF ' + P.field : ' · TIME TRIAL') + ' · ' + fmtT(P.tot), W / 2, H * .22, px * 5.5, '#cfe8cf');
  P.lines.forEach(([l, v], i) => { const a = t - .4 - i * .45; if (a < 0) return; const y = H * .34 + i * px * 11; text(l.toUpperCase(), W * .25, y, px * 6, '#fff', 'left'); text('$' + v.toLocaleString(), W * .75, y, px * 7, '#ffd23a', 'right'); if (a < .05 && t0 < .4 + i * .45) try { auTone(1200, 1500, .08, .12 * sv('vol'), 'square'); } catch (e) { } });
  const k = clamp((t - 1.2) / 1.2, 0, 1), bank = Math.round(PAY.bank0 + P.pay * k);
  g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(W * .25, H * .66, W * .5, px); text('BANK', W * .25, H * .74, px * 7, '#9fe89f', 'left'); text('$' + bank.toLocaleString(), W * .75, H * .74, px * 10, '#7ef07a', 'right');
  text(C.races + (C.races === 1 ? ' RACE' : ' RACES') + ' · ' + C.wins + (C.wins === 1 ? ' WIN' : ' WINS') + ' · ' + C.podiums + ' PODIUMS · $' + C.earned.toLocaleString() + ' EARNED', W / 2, H * .86, px * 4.5, '#cfe8cf');
  text('spend it in the Garage · any key to carry on', W - px * 4, H - px * 4, px * 4, 'rgba(255,255,255,.55)', 'right'); }

/* ===== truck wraps (rally body): the owner's painted templates, wrapped onto your truck ===== */
const WRAP = { tex: {}, glow: {}, img: {} };
function myWrapId() { if (typeof careerOn === 'function' && careerOn()) { const w = car().truck.wrap; return w && w !== 'none' ? w : null; } const w = S.raceWrap; return w && w !== 'none' ? w : null; }
/* colour and height together in one texture (height in the alpha), uploaded as raw bytes so nothing gets premultiplied */
function texRGBH(gl, unit, col, ht, w, h, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(col, 0, 0, w, h); const A = g.getImageData(0, 0, w, h);
  g.clearRect(0, 0, w, h); g.drawImage(ht, 0, 0, w, h); const B = g.getImageData(0, 0, w, h); for (let i = 0; i < A.data.length; i += 4) A.data[i + 3] = B.data[i];
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(A.data.buffer));
  const wr = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; if (rep) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, rep ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); gl.activeTexture(gl.TEXTURE0); return t; }
const imgOf = src => { const im = new Image(); im.src = src; return im; }, imgOK = im => im && im.complete && im.naturalWidth > 0;
function wrapTex(gl, id) { if (WRAP.tex[id]) return WRAP.tex[id]; const L = SKIN_LIST.find(x => x[0] === id); if (!L) return null; const I = WRAP.img[id] || (WRAP.img[id] = [imgOf(L[2]), imgOf(L[3]), L[4] ? imgOf(L[4]) : null]);
  if (!imgOK(I[0]) || !imgOK(I[1]) || (I[2] && !imgOK(I[2]))) return null; WRAP.tex[id] = texRGBH(gl, 12, I[0], I[1], 1536, 1024, false);
  if (I[2]) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, I[2]); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); gl.activeTexture(gl.TEXTURE0); WRAP.glow[id] = t; }
  return WRAP.tex[id]; }
function myWrapBind(gl, U, mine) { if (!U.uMySkin) return; gl.uniform1i(U.uMySkinTex, 12); if (U.uMyGlowTex) gl.uniform1i(U.uMyGlowTex, 13); const id = mine && S.raceBody === 'rally' ? myWrapId() : null, t = id ? wrapTex(gl, id) : null;
  if (!t) { gl.uniform4f(U.uMySkin, 0, 0, 0, 0); return; } gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U.uMySkinTex, 12);
  const gw = WRAP.glow[id]; if (gw) { gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, gw); gl.uniform1i(U.uMyGlowTex, 13); } gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.uMySkin, 1, gw ? 1 : 0, 0, 0); }
/* ===== ground textures: ten layers in one texture array (grass, dirt road, sand, gravel, mud, rock, black lava rock, snow, heather, wet sand);
   each look picks its open ground and its rock ===== */
const GTEX = { t: null, img: null };
function gtLookKinds() { const K = rtMap(), k = K.scen ? K.scen.k : '', n = K.name || '';
  const open = /Snow|Glacier/.test(n) ? 7 : /Highland|Romania/.test(n) ? 8 : /Toxic/.test(n) ? 4 : /Moon/.test(n) ? 3 : /^(Volcano|Hell)$/.test(n) ? 6
    : (['palm', 'tropic', 'cactus', 'arizona'].includes(k) && n !== 'Jungle') || /Beach|Desert|Lava island/.test(n) ? 2 : 0;
  const rock = /Volcano|Hell|Lava island/.test(n) ? 6 : 5; return [open, rock, open === 2 ? 1 : 0]; }
function groundTexBind(gl, U) { if (!U.uGTon) return; gl.uniform1i(U.uGTA, 14);   /* always point it at its own unit, even when off: left at unit 0 it would read the screen being drawn */
  if (S.raceGroundTex === false) { gl.uniform4f(U.uGTon, 0, 0, 0, 0); return; }
  if (!GTEX.t) { const I = GTEX.img || (GTEX.img = GROUND_TEX.map(r => [imgOf(r[1]), imgOf(r[2])])); if (I.some(p => !imgOK(p[0]) || !imgOK(p[1]))) { gl.uniform4f(U.uGTon, 0, 0, 0, 0); return; }
    const N = 512, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }), all = new Uint8Array(N * N * 4 * I.length);
    I.forEach((p, l) => { g.clearRect(0, 0, N, N); g.drawImage(p[0], 0, 0, N, N); const A = g.getImageData(0, 0, N, N).data; g.clearRect(0, 0, N, N); g.drawImage(p[1], 0, 0, N, N); const B = g.getImageData(0, 0, N, N).data;
      for (let i = 0; i < A.length; i += 4) A[i + 3] = B[i]; all.set(A, l * N * N * 4); });
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, N, N, I.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, all); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.activeTexture(gl.TEXTURE0); GTEX.t = t;
    GTEX.m = new Float32Array(GROUND_TEX.flatMap(r => r[3])); }
  gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D_ARRAY, GTEX.t); gl.activeTexture(gl.TEXTURE0); if (U.uGTm) gl.uniform3fv(U.uGTm, GTEX.m);
  const k = gtLookKinds(); if (U.uGTk) gl.uniform4f(U.uGTk, k[0], k[1], k[2], 0); gl.uniform4f(U.uGTon, 1, 0, (S.raceGroundTexAmt ?? 80) / 100, 0); }
