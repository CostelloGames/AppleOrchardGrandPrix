/* ===== looks: wheels and tyres, body kits, paint, liveries and sponsors. All of it is cosmetic: nothing here touches grip, weight, power,
   the suspension or any collider. Every piece is its own option, so they mix freely; the body styles and liveries are just starting points. ===== */

/* --- paint --- */
const LK_COLS = { 'Factory cream': [214, 204, 182], 'Signal red': [196, 40, 34], 'Rally blue': [34, 76, 162], 'Racing green': [28, 96, 56], 'Sun yellow': [238, 198, 40], 'Tangerine': [232, 116, 32],
  'Snow white': [238, 238, 234], 'Gloss black': [28, 28, 32], 'Silver': [168, 172, 178], 'Teal': [28, 140, 140], 'Maroon': [112, 28, 36], 'Sand': [198, 172, 120], 'Sky blue': [110, 170, 222],
  'Chocolate': [96, 60, 36], 'Venom green': [120, 200, 40], 'Navy': [26, 36, 74], 'Copper': [186, 104, 54], 'Gold': [214, 172, 70], 'Deep blue': [22, 44, 112], 'Forest green': [26, 74, 42] };
const LK_STRIPES = ['None', 'Lower two-tone', 'Twin hood stripes', 'Side band', '80s slash', 'Triple 70s stripes', 'Rally panels', 'Contrast roof and hood'];

/* --- sponsors: all made up (Costello Tires, Cobra Racing and Bowtie Catering are yours; RADU is the maker) --- */
const SPONSORS = {
  'Costello Tires': { t: ['COSTELLO', 'TIRES'], bg: [24, 42, 112], fg: [250, 212, 40], icon: 'tire' },
  'Cobra Racing': { t: ['COBRA', 'RACING'], bg: [20, 20, 22], fg: [124, 214, 52], icon: 'cobra' },
  'Bowtie Catering': { t: ['BOWTIE', 'CATERING CO.'], bg: [248, 246, 240], fg: [24, 22, 22], icon: 'bowtie' },
  'RADU': { t: ['RADU', 'EST. 1974'], bg: [38, 34, 32], fg: [238, 196, 70], icon: null },
  'Pinebrook Fuel': { t: ['PINEBROOK', 'FUEL'], bg: [24, 92, 52], fg: [242, 238, 222], icon: 'pine' },
  'Marrowfield Oil': { t: ['MARROWFIELD', 'MOTOR OIL'], bg: [122, 30, 24], fg: [246, 202, 92], icon: 'drop' },
  'Ironhollow Axles': { t: ['IRONHOLLOW', 'AXLES'], bg: [58, 60, 66], fg: [238, 192, 40], icon: 'anvil' },
  'Badgerline Brakes': { t: ['BADGERLINE', 'BRAKES'], bg: [238, 238, 232], fg: [22, 22, 22], icon: 'badger' },
  'Voltaro Batteries': { t: ['VOLTARO', 'BATTERIES'], bg: [250, 212, 30], fg: [22, 22, 26], icon: 'bolt' },
  'Grindel Gearboxes': { t: ['GRINDEL', 'GEARBOXES'], bg: [202, 62, 30], fg: [255, 255, 255], icon: 'gear' },
  'Copperjack Exhausts': { t: ['COPPERJACK', 'EXHAUSTS'], bg: [40, 30, 26], fg: [216, 132, 72], icon: 'flame' },
  'Orchard Cider Co.': { t: ['ORCHARD', 'CIDER CO.'], bg: [242, 228, 182], fg: [122, 30, 30], icon: 'apple' } };
const ICONS = {
  tire: ['..kkk..', '.kkkkk.', 'kkf.fkk', 'kk.f.kk', 'kkf.fkk', '.kkkkk.', '..kkk..'],
  cobra: ['.fff...', 'fkfkf..', 'fffff..', '.fff...', '..ff...', '...ff.f', '.ffffff'],
  bowtie: ['r.......r', 'rrr...rrr', 'rrrrkrrrr', 'rrr...rrr', 'r.......r'],
  pine: ['...f...', '..fff..', '.fffff.', '..fff..', '.fffff.', 'fffffff', '...n...'],
  drop: ['...f...', '..fff..', '.fffff.', 'fffffff', 'fffffff', '.fffff.', '..fff..'],
  anvil: ['.......', 'fffffff', '.fffff.', '..fff..', '..fff..', '.fffff.', 'fffffff'],
  badger: ['.k.w.k.', 'kkwwwkk', 'kkwwwkk', '.kwwwk.', '..kwk..', '...k...', '.......'],
  bolt: ['....ff.', '...ff..', '..ff...', '.fffff.', '...ff..', '..ff...', '.ff....'],
  gear: ['.f.f.f.', '.fffff.', 'fff.fff', 'ff...ff', 'fff.fff', '.fffff.', '.f.f.f.'],
  flame: ['...o...', '..oo...', '..oyo..', '.oyyo..', '.oyyyo.', 'oyyyyo.', '.ooooo.'],
  apple: ['...n...', '...ng..', '.rrrrr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..r.r..'] };
const ICON_PAL = { k: [22, 22, 24], w: [240, 240, 236], r: [212, 30, 30], g: [60, 150, 50], n: [100, 64, 36], o: [236, 120, 30], y: [250, 214, 60] };

/* --- the Bowtie Catering logo in pixels: the lowercase wordmark, the red bowtie with the shirt buttons under it --- */
const BOWTIE_LOGO = (() => { const G = {
    b: ['k....', 'k....', 'k.kk.', 'kk..k', 'k...k', 'k...k', 'k...k', 'kk..k', 'k.kk.'], o: ['.....', '.....', '.kkk.', 'k...k', 'k...k', 'k...k', 'k...k', 'k...k', '.kkk.'],
    w: ['.......', '.......', 'k.....k', 'k.....k', 'k..k..k', 'k..k..k', 'k.k.k.k', 'kk...kk', 'k.....k'], t: ['.k..', '.k..', 'kkk.', '.k..', '.k..', '.k..', '.k..', '.k..', '.kk.'],
    i: ['k', '.', 'k', 'k', 'k', 'k', 'k', 'k', 'k'], e: ['.....', '.....', '.kkk.', 'k...k', 'k...k', 'kkkkk', 'k....', 'k...k', '.kkk.'] };
  const W = 35, H = 25, g = Array.from({ length: H }, () => Array(W).fill('.')); let x = 0;
  for (const ch of 'bowtie') { const gl = G[ch]; for (let r = 0; r < 9; r++) for (let c = 0; c < gl[r].length; c++) if (gl[r][c] !== '.') g[r][x + c] = gl[r][c]; x += gl[0].length + 1; }
  /* the bowtie: two red wedges meeting at a knot, under the "ow" */
  const cx = 12; for (let j = -7; j <= 7; j++) { const d = Math.abs(j), h = Math.round(d * 3 / 7); for (let r = -h; r <= h; r++) g[13 + r][cx + j] = 'r'; } g[13][cx] = 'r';
  /* the shirt: two thin lines and three buttons */
  for (let r = 16; r < H; r++) { g[r][cx - 2] = 'k'; g[r][cx + 2] = 'k'; } for (const r of [17, 20, 23]) g[r][cx] = 'k';
  return g.map(r => r.join('')); })();

/* --- wheels and tyres: 20 styles; each is a rim and a tread. The tread can also be swapped on its own. --- */
const LK_TREADS = { street: 'Work-truck tread', at: 'All-terrain', knobby: 'Knobby off-road', mud: 'Aggressive mud', tractor: 'Tractor tread', sand: 'Sand paddles', gravel: 'Gravel rally',
  tarmac: 'Tarmac rally', worn: 'Worn work-truck', letters: 'White-letter', vintage: 'Vintage off-road' };
const WHEEL_STYLES = [
  { name: 'Standard work-truck tires', stock: true },
  { name: 'Classic steel wheels', rim: 'holes', rc: [178, 172, 162], tread: 'street', cap: true },
  { name: 'Black steel wheels', rim: 'holes', rc: [36, 36, 38], tread: 'street' },
  { name: 'White steel wheels', rim: 'holes', rc: [234, 232, 224], tread: 'street', cap: true },
  { name: 'Chrome wheels', rim: 'chrome', rc: [222, 224, 228], tread: 'street' },
  { name: 'Retro alloy wheels', rim: 'slots', rc: [196, 194, 188], tread: 'street' },
  { name: 'Rally multi-spoke wheels', rim: 'multi', rc: [232, 232, 236], tread: 'gravel' },
  { name: 'Rally five-spoke wheels', rim: 'five', rc: [214, 176, 72], tread: 'gravel' },
  { name: 'Heavy-duty industrial wheels', rim: 'industrial', rc: [214, 172, 40], tread: 'tractor' },
  { name: 'Beadlock wheels', rim: 'beadlock', rc: [40, 40, 44], ring: [196, 198, 202], tread: 'knobby' },
  { name: 'All-terrain tires', rim: 'holes', rc: [36, 36, 38], tread: 'at' },
  { name: 'Knobby off-road tires', rim: 'holes', rc: [234, 232, 224], tread: 'knobby' },
  { name: 'Aggressive mud tires', rim: 'beadlock', rc: [34, 34, 36], ring: [34, 34, 36], tread: 'mud' },
  { name: 'Tractor-style tread tires', rim: 'industrial', rc: [214, 172, 40], tread: 'tractor' },
  { name: 'Sand tires', rim: 'slots', rc: [196, 194, 188], tread: 'sand' },
  { name: 'Gravel rally tires', rim: 'multi', rc: [236, 236, 238], tread: 'gravel' },
  { name: 'Tarmac rally tires', rim: 'five', rc: [214, 176, 72], tread: 'tarmac' },
  { name: 'Worn work-truck tires', rim: 'holes', rc: [140, 128, 112], tread: 'worn', rust: true },
  { name: 'White-letter tires', rim: 'holes', rc: [36, 36, 38], tread: 'letters', cap: true },
  { name: 'Vintage off-road tires', rim: 'holes', rc: [234, 232, 224], tread: 'vintage', cap: true } ];
const LK_TREAD_NAMES = ['Matches the wheel style', ...Object.values(LK_TREADS)];

/* --- body kits --- */
const LK_PARTS = {
  lkFlares: ['None', 'Bolt-on black', 'Box flares (painted)', 'Wide race flares and skirts'],
  lkGrille: ['Stock', 'Black mesh', 'Chrome bars', 'Rally grille with lamps'],
  lkBumper: ['Stock', 'Steel tube bull bar', 'Heavy plate', 'Rally skid plate'],
  lkVents: ['None', 'Twin vents', 'Hood scoop', 'Louvres'],
  lkAux: ['None', 'Two round lamps', 'Four round lamps', 'Six-lamp rally pod'],
  lkRoof: ['None', 'Light bar', 'Four roof pods', 'Two pods and a beacon'],
  lkFlaps: ['None', 'Black', 'Red', 'Sponsor flaps'],
  lkCage: ['None', 'Bed hoop', 'Full race cage'] };
const LK_DECALS = ['None', 'Main sponsor only', 'Full sponsor set'];
const LIVERIES = [
  { name: 'RADU factory', sponsor: 'RADU', co: [], paint: 'Factory cream', paint2: 'Factory cream', paint3: 'Factory cream', stripes: 'None', decals: 'None', number: 0, rust: 'Keep the rust', style: 0, wheel: 0 },
  { name: 'RADU mint — white', sponsor: 'RADU', co: [], paint: 'Snow white', paint2: 'Snow white', paint3: 'Snow white', stripes: 'None', decals: 'None', number: 0, rust: 'Mint condition', style: 0, wheel: 4, mint: true },
  { name: 'RADU mint — black', sponsor: 'RADU', co: [], paint: 'Gloss black', paint2: 'Gloss black', paint3: 'Gloss black', stripes: 'None', decals: 'None', number: 0, rust: 'Mint condition', style: 0, wheel: 4, mint: true },
  { name: 'RADU mint — deep blue', sponsor: 'RADU', co: [], paint: 'Deep blue', paint2: 'Deep blue', paint3: 'Deep blue', stripes: 'None', decals: 'None', number: 0, rust: 'Mint condition', style: 0, wheel: 4, mint: true },
  { name: 'RADU mint — red', sponsor: 'RADU', co: [], paint: 'Signal red', paint2: 'Signal red', paint3: 'Signal red', stripes: 'None', decals: 'None', number: 0, rust: 'Mint condition', style: 0, wheel: 4, mint: true },
  { name: 'RADU mint — forest green', sponsor: 'RADU', co: [], paint: 'Forest green', paint2: 'Forest green', paint3: 'Forest green', stripes: 'None', decals: 'None', number: 0, rust: 'Mint condition', style: 0, wheel: 4, mint: true },
  { name: 'RADU mint — cream', sponsor: 'RADU', co: [], paint: 'Factory cream', paint2: 'Factory cream', paint3: 'Factory cream', stripes: 'None', decals: 'None', number: 0, rust: 'Mint condition', style: 0, wheel: 4, mint: true },
  { name: 'Costello Tires works', sponsor: 'Costello Tires', co: ['Badgerline Brakes', 'Voltaro Batteries', 'Grindel Gearboxes', 'Bowtie Catering'], paint: 'Rally blue', paint2: 'Sun yellow', paint3: 'Snow white', stripes: 'Rally panels', decals: 'Full sponsor set', number: 7, rust: 'Fresh paint', style: 7, wheel: 6 },
  { name: 'Cobra Racing', sponsor: 'Cobra Racing', co: ['Copperjack Exhausts', 'Costello Tires', 'Ironhollow Axles', 'Bowtie Catering'], paint: 'Gloss black', paint2: 'Venom green', paint3: 'Silver', stripes: '80s slash', decals: 'Full sponsor set', number: 13, rust: 'Fresh paint', style: 4, wheel: 12 },
  { name: 'Bowtie Catering', sponsor: 'Bowtie Catering', co: ['Costello Tires', 'Orchard Cider Co.', 'Cobra Racing', 'Pinebrook Fuel'], paint: 'Snow white', paint2: 'Gloss black', paint3: 'Signal red', stripes: 'Side band', decals: 'Full sponsor set', number: 1, rust: 'Fresh paint', style: 6, wheel: 15 },
  { name: 'Pinebrook Fuel \'84', sponsor: 'Pinebrook Fuel', co: ['Voltaro Batteries', 'Costello Tires', 'Badgerline Brakes', 'Bowtie Catering'], paint: 'Snow white', paint2: 'Racing green', paint3: 'Sun yellow', stripes: '80s slash', decals: 'Full sponsor set', number: 84, rust: 'Fresh paint', style: 3, wheel: 7 },
  { name: 'Marrowfield Oil \'74', sponsor: 'Marrowfield Oil', co: ['RADU', 'Costello Tires', 'Copperjack Exhausts', 'Orchard Cider Co.'], paint: 'Factory cream', paint2: 'Tangerine', paint3: 'Chocolate', stripes: 'Triple 70s stripes', decals: 'Full sponsor set', number: 74, rust: 'Fresh paint', style: 2, wheel: 5 },
  { name: 'Ironhollow Axles', sponsor: 'Ironhollow Axles', co: ['Grindel Gearboxes', 'Costello Tires', 'Voltaro Batteries', 'Bowtie Catering'], paint: 'Sun yellow', paint2: 'Gloss black', paint3: 'Gloss black', stripes: 'Lower two-tone', decals: 'Full sponsor set', number: 22, rust: 'Fresh paint', style: 1, wheel: 13 },
  { name: 'Badgerline Brakes', sponsor: 'Badgerline Brakes', co: ['Costello Tires', 'Cobra Racing', 'Grindel Gearboxes', 'Bowtie Catering'], paint: 'Silver', paint2: 'Gloss black', paint3: 'Signal red', stripes: 'Side band', decals: 'Full sponsor set', number: 31, rust: 'Fresh paint', style: 7, wheel: 15 },
  { name: 'Voltaro Batteries', sponsor: 'Voltaro Batteries', co: ['Pinebrook Fuel', 'Costello Tires', 'Badgerline Brakes', 'Bowtie Catering'], paint: 'Sun yellow', paint2: 'Navy', paint3: 'Snow white', stripes: 'Contrast roof and hood', decals: 'Full sponsor set', number: 9, rust: 'Fresh paint', style: 6, wheel: 16 },
  { name: 'Grindel Gearboxes', sponsor: 'Grindel Gearboxes', co: ['Ironhollow Axles', 'Costello Tires', 'Cobra Racing', 'Bowtie Catering'], paint: 'Tangerine', paint2: 'Snow white', paint3: 'Gloss black', stripes: 'Rally panels', decals: 'Full sponsor set', number: 46, rust: 'Fresh paint', style: 5, wheel: 12 },
  { name: 'Copperjack Exhausts', sponsor: 'Copperjack Exhausts', co: ['Marrowfield Oil', 'Costello Tires', 'Cobra Racing', 'Bowtie Catering'], paint: 'Maroon', paint2: 'Copper', paint3: 'Gold', stripes: 'Triple 70s stripes', decals: 'Full sponsor set', number: 18, rust: 'Fresh paint', style: 2, wheel: 19 },
  { name: 'Orchard Cider Co.', sponsor: 'Orchard Cider Co.', co: ['Bowtie Catering', 'RADU', 'Costello Tires', 'Pinebrook Fuel'], paint: 'Racing green', paint2: 'Factory cream', paint3: 'Signal red', stripes: 'Twin hood stripes', decals: 'Full sponsor set', number: 3, rust: 'Fresh paint', style: 0, wheel: 3 } ];
const BODY_STYLES = [
  { name: 'Original factory work truck', parts: [0, 0, 0, 0, 0, 0, 0, 0], livery: 0 },
  { name: 'Heavy-duty industrial truck', parts: [1, 1, 2, 0, 1, 3, 1, 1], livery: 12 },
  { name: 'Vintage 1970s rally truck', parts: [2, 2, 1, 0, 2, 0, 2, 1], livery: 11 },
  { name: '1980s sponsored rally truck', parts: [2, 3, 3, 1, 2, 1, 3, 2], livery: 10 },
  { name: 'Aggressive off-road truck', parts: [3, 1, 1, 2, 1, 2, 1, 1], livery: 8 },
  { name: 'Mud racing truck', parts: [3, 1, 2, 3, 0, 1, 2, 2], livery: 15 },
  { name: 'Stripped-down racing truck', parts: [0, 1, 3, 3, 0, 0, 0, 2], livery: 9 },
  { name: 'Modern rally competition truck', parts: [3, 3, 3, 1, 3, 0, 3, 2], livery: 7 } ];
const LK_PART_KEYS = Object.keys(LK_PARTS);
const LK_LIVERY_KEYS = ['lkPaint', 'lkPaint2', 'lkPaint3', 'lkStripes', 'lkSponsor', 'lkDecals', 'lkNumber', 'lkRust'];

/* the player's look, from the settings */
function lkCfg() { const L = LIVERIES.find(l => l.name === S.lkLivery);
  return { parts: LK_PART_KEYS.map(k => Math.max(0, LK_PARTS[k].indexOf(S[k]))), paint: S.lkPaint, paint2: S.lkPaint2, paint3: S.lkPaint3, stripes: S.lkStripes, sponsor: S.lkSponsor,
    co: (L && L.sponsor === S.lkSponsor ? L.co : Object.keys(SPONSORS).filter(n => n !== S.lkSponsor && n !== 'RADU').slice(0, 4)), decals: S.lkDecals, number: Math.round(+S.lkNumber || 0), rust: S.lkRust,
    wheel: Math.max(0, WHEEL_STYLES.findIndex(w => w.name === S.lkWheel)), tread: Math.max(0, LK_TREAD_NAMES.indexOf(S.lkTread)) }; }
/* an AI truck's look: a livery and the body style that goes with it */
function lkCfgLivery(li) { const L = LIVERIES[li], B = BODY_STYLES[L.style];
  return { parts: B.parts, paint: L.paint, paint2: L.paint2, paint3: L.paint3, stripes: L.stripes, sponsor: L.sponsor, co: L.co, decals: L.decals, number: L.number, rust: L.rust, wheel: L.wheel, tread: 0 }; }

/* choosing a body style or a livery fills in its pieces; changing a piece afterwards makes it "Custom" */
function lkChanged(k) {
  if (k === 'lkStyle') { const B = BODY_STYLES.find(b => b.name === S.lkStyle); if (!B) return; LK_PART_KEYS.forEach((pk, i) => setS(pk, LK_PARTS[pk][B.parts[i]], true)); setS('lkLivery', LIVERIES[B.livery].name, true); lkApplyLivery(LIVERIES[B.livery]); }
  else if (k === 'lkLivery') { const L = LIVERIES.find(l => l.name === S.lkLivery); if (L) lkApplyLivery(L); }
  else if (LK_PART_KEYS.includes(k)) setS('lkStyle', 'Custom', true);
  else if (LK_LIVERY_KEYS.includes(k)) setS('lkLivery', 'Custom', true); }
function lkApplyLivery(L) { setS('lkPaint', L.paint, true); setS('lkPaint2', L.paint2, true); setS('lkPaint3', L.paint3, true); setS('lkStripes', L.stripes, true); setS('lkSponsor', L.sponsor, true);
  setS('lkDecals', L.decals, true); setS('lkNumber', L.number, true); setS('lkRust', L.rust, true); setS('lkWheel', WHEEL_STYLES[L.wheel].name, true); setS('lkTread', LK_TREAD_NAMES[0], true); }

/* paint goes on in the shader: the body's paint (and, with fresh paint, its rust) takes the livery's colours and stripes */
function lkPaint(gl, U, cfg) { if (!U.uPaint) return; const c = LK_COLS[cfg.paint] || LK_COLS['Factory cream'], c2 = LK_COLS[cfg.paint2] || c, c3 = LK_COLS[cfg.paint3] || c2;
  const on = !(cfg.paint === 'Factory cream' && cfg.rust === 'Keep the rust' && (cfg.stripes || 'None') === 'None');
  gl.uniform4f(U.uPaint, c[0] / 255, c[1] / 255, c[2] / 255, on ? 1 : 0); gl.uniform4f(U.uPaintB, c2[0] / 255, c2[1] / 255, c2[2] / 255, Math.max(0, LK_STRIPES.indexOf(cfg.stripes)));
  gl.uniform4f(U.uPaintC, c3[0] / 255, c3[1] / 255, c3[2] / 255, cfg.rust === 'Mint condition' ? 2 : cfg.rust === 'Fresh paint' ? 1 : 0); }
function lkPaintOff(gl, U) { if (U.uPaint) gl.uniform4f(U.uPaint, 0, 0, 0, 0); if (typeof myTruckOff === 'function') myTruckOff(gl, U, true); }

/* ---------- little builders ---------- */
const lkRz = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
/* a box with its own axes: c centre, u v n unit axes, hu hv hn half sizes */
function lkOBox(b, c, u, v, n, hu, hv, hn, col, mat) { const P = (a, bb, cc) => V.add(V.add(V.add(c, V.mul(u, a * hu)), V.mul(v, bb * hv)), V.mul(n, cc * hn));
  const quad = (a, bb, cc, d) => { const i = [a, bb, cc, d].map(p => mbVert(b, p, col, mat)); b.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)); if (typeof MB_FLAT !== 'undefined' && MB_FLAT) return;   /* flat paint: the front face only */
  quad(P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1)); quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1));
  quad(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)); quad(P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1)); quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)); }
/* a flat disc facing n */
function lkDisc(b, c, n, r, col, mat, seg = 10) { const ref = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], u = V.norm(V.cross(n, ref)), v = V.cross(n, u), i0 = mbVert(b, c, col, mat);
  for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; mbVert(b, V.add(c, V.add(V.mul(u, Math.cos(a) * r), V.mul(v, Math.sin(a) * r))), col, mat); if (k) b.i.push(i0, i0 + k, i0 + k + 1); } }
/* pixel rows (a picture), o = its middle */
function lkPix(b, rows, pal, o, u, v, n, px, depth, mat) { const H = rows.length, W = rows[0].length;
  for (let r = 0; r < H; r++) { let c = 0; while (c < W) { const ch = rows[r][c]; if (ch === '.' || !pal[ch]) { c++; continue; } let e = c; while (e + 1 < W && rows[r][e + 1] === ch) e++;
      const cu = ((c + e + 1) / 2 - W / 2) * px, cv = (H / 2 - r - .5) * px; lkOBox(b, V.add(V.add(V.add(o, V.mul(u, cu)), V.mul(v, cv)), V.mul(n, depth / 2)), u, v, n, (e - c + 1) * px / 2, px / 2, depth / 2, pal[ch], mat); c = e + 1; } } }
/* a sponsor's sticker: a coloured plate with its icon and name; w = width of the plate. Two lines if asked and there's room. */
function lkPlate(b, name, o, u, v, n, w, two, mat = 10, cols) { let sp = SPONSORS[name]; if (!sp) return 0; if (cols) sp = Object.assign({}, sp, { bg: cols[0], fg: cols[1] }); const ic = sp.icon ? ICONS[sp.icon] : null, iw = ic ? ic[0].length + 2 : 0;
  const lines = two ? sp.t : [sp.t[0]], tw = Math.max(...lines.map(s => s.length * 6 - 1)), pw = iw + tw + 4, ph = lines.length * 8 + 3, px = w / pw, h = ph * px;
  lkOBox(b, V.add(o, V.mul(n, .002)), u, v, n, w / 2, h / 2, .002, sp.bg, mat);
  const tx = V.add(o, V.mul(u, iw * px / 2)); lines.forEach((s, k) => { const ly = (lines.length - 1) * 4 * px - k * 8 * px;
    blockText(b, s, V.add(V.add(tx, V.mul(v, ly)), V.mul(n, .004)), u, v, n, px, .003, sp.fg, mat, 1); });
  if (ic) { const pal = Object.assign({}, ICON_PAL, { f: sp.fg }); const ipx = Math.min(px, h * .8 / ic.length); lkPix(b, ic, pal, V.add(V.add(o, V.mul(u, -w / 2 + (iw / 2 + 1) * px)), V.mul(n, .004)), u, v, n, ipx, .003, mat); }
  return h; }
/* the Bowtie Catering logo: a white board with the wordmark, the bowtie and CATERING CO.; h = height of the board */
function lkBowtieLogo(b, o, u, v, n, h, board = true, mat = 10) { const L = BOWTIE_LOGO, px = h / (L.length + 4), W = (L[0].length + 6) * px;
  if (board) lkOBox(b, V.add(o, V.mul(n, .01)), u, v, n, W / 2, h / 2, .01, [248, 246, 240], mat);
  lkPix(b, L, { k: [22, 22, 24], r: [220, 20, 20] }, V.add(o, V.mul(n, .02)), u, v, n, px, .01, mat);
  blockText(b, 'CATERING CO.', V.add(V.add(V.add(o, V.mul(u, 9 * px)), V.mul(v, -6.5 * px)), V.mul(n, .025)), u, v, n, px * .32, .008, [22, 22, 24], mat, 1); return W; }

/* ---------- a wheel and tyre ---------- */
function lkWheelMesh(si, ti, left) { const W = WHEEL_STYLES[si] || WHEEL_STYLES[0]; const tread = ti > 0 ? Object.keys(LK_TREADS)[ti - 1] : W.tread;
  if (W.stock && !(ti > 0)) return MESH.truck.wheel; MESH.wheelStyles = MESH.wheelStyles || {}; const key = si + '_' + ti + (left ? 'L' : 'R'); if (MESH.wheelStyles[key]) return MESH.wheelStyles[key];
  const b = MB(), RO = .476, HW = .158, RR = .3, TC = tread === 'worn' ? [58, 55, 50] : [30, 29, 28], DK = [18, 17, 16], rc = W.rc || [176, 170, 160], rim = W.rim || 'holes', rmat = rim === 'chrome' ? 2 : 9;
  const P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  const ring = (r0, r1, z0, z1, n, col, mat) => { for (let k = 0; k < n; k++) { const a0 = k / n * 2 * Math.PI, a1 = (k + 1) / n * 2 * Math.PI;
    const q = [P(r0, a0, z0), P(r0, a1, z0), P(r1, a1, z1), P(r1, a0, z1)].map(p => mbVert(b, p, col, mat)); b.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); } };
  const blk = (r, a, z, hr, ht, hz, col, mat) => mbBox(b, P(r, a, z), [hr, ht, hz], col, mat, null, p => lkRz(p, a));
  /* the tyre: tread base, sidewalls and the blocks of its tread */
  const base = { street: .452, at: .444, knobby: .424, mud: .418, tractor: .428, sand: .452, gravel: .446, tarmac: .474, worn: .462, letters: .452, vintage: .44 }[tread] || .45;
  ring(base, base, -HW, HW, 32, TC, 8); ring(RR + .01, base, HW, HW, 32, TC, 8); ring(RR + .01, base, -HW, -HW, 32, TC, 8); ring(RR + .01, RR + .01, -HW, HW, 32, DK, 8);
  const top = (r0) => (RO - r0) / 2, rm = (r0) => (RO + r0) / 2;
  if (tread === 'street' || tread === 'letters' || tread === 'worn') { const N = 26, h = tread === 'worn' ? .004 : top(base); for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI; for (const [z, off] of [[-.105, 0], [0, .5], [.105, 0]]) blk(tread === 'worn' ? base + h : rm(base), a + off * 2 * Math.PI / N, z, h, .045, .042, TC, 8); } }
  else if (tread === 'at') { const N = 20; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI, s = k % 2 ? 1 : -1; for (const z of [-.11, -.037, .037, .11]) blk(rm(base), a + (Math.abs(z) < .05 ? s * .04 : 0), z, top(base), .05, .03, TC, 8);
    blk(base - .01, a + .08, s * .155, .04, .04, .012, TC, 8); } }
  else if (tread === 'knobby') { const N = 16; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI; blk(rm(base), a, k % 2 ? -.07 : .07, top(base), .045, .045, TC, 8); blk(rm(base), a + Math.PI / N, 0, top(base), .04, .04, TC, 8);
    blk(base - .012, a, (k % 2 ? 1 : -1) * .15, .05, .04, .02, TC, 8); } }
  else if (tread === 'mud') { const N = 12; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI, s = k % 2 ? 1 : -1; blk(rm(base), a, s * -.05, top(base), .055, .1, TC, 8); blk(base - .03, a, s * -.162, .07, .05, .014, TC, 8); } }
  else if (tread === 'tractor') { const N = 11; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI; for (let st = 0; st < 4; st++) { blk(rm(base), a + st * .055, -.135 + st * .04, top(base), .035, .025, TC, 8); blk(rm(base), a + Math.PI / N + st * .055, .135 - st * .04, top(base), .035, .025, TC, 8); } } }
  else if (tread === 'sand') { const N = 10; for (let k = 0; k < N; k++) blk(rm(base), k / N * 2 * Math.PI, 0, top(base), .016, .15, TC, 8); ring(base + .006, base + .006, -.03, .03, 32, TC, 8); }
  else if (tread === 'gravel') { const N = 30; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI; for (const [z, o2] of [[-.115, 0], [-.04, .5], [.04, 0], [.115, .5]]) blk(rm(base), a + o2 * 2 * Math.PI / N, z, top(base), .03, .028, TC, 8); } }
  else if (tread === 'tarmac') { for (const z of [-.06, .06]) ring(RO + .0005, RO + .0005, z - .012, z + .012, 32, DK, 8); ring(base, RO, -HW, -HW, 32, TC, 8); ring(base, RO, HW, HW, 32, TC, 8); ring(RO, RO, -HW + .01, HW - .01, 32, TC, 8); }
  else if (tread === 'vintage') { const N = 18; for (let k = 0; k < N; k++) { const a = k / N * 2 * Math.PI; blk(rm(base), a, k % 2 ? -.04 : .04, top(base), .05, .05, TC, 8); blk(rm(base), a + Math.PI / N, k % 2 ? .11 : -.11, top(base), .05, .045, TC, 8); }
    ring(.392, .402, HW + .001, HW + .001, 32, [228, 224, 212], 8); }
  /* raised white letters on the outside sidewall */
  if (tread === 'letters') { const s = 'COSTELLO TIRES', n = s.length, da = .13, px = .0085, dir = left ? -1 : 1;
    for (let rep = 0; rep < 2; rep++) for (let k = 0; k < n; k++) { const a = Math.PI / 2 + rep * Math.PI + ((n - 1) / 2 - k) * da * dir, u = [Math.sin(a) * dir, -Math.cos(a) * dir, 0], v = [Math.cos(a), Math.sin(a), 0];
      blockText(b, s[k], [Math.cos(a) * .392, Math.sin(a) * .392, HW + .001], u, v, [0, 0, 1], px, .004, [236, 232, 220], 8, 1); } }
  /* the rim */
  ring(RR, RR, -.13, .12, 28, rc, rmat); ring(RR - .025, RR + .012, .122, .122, 28, rc, rmat); ring(0, RR, -.06, -.06, 20, [28, 26, 24], 9);
  const disc = (z, r0, col = rc, mat = rmat) => ring(r0, RR - .02, z, z, 24, col, mat);
  const lugs = (n, r, z, col = [70, 70, 72]) => { for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; mbBox(b, P(r, a, z), [.012, .012, .012], col, 2); } };
  const hub = (r, z0, z1, col, mat = rmat) => { ring(r, r, z0, z1, 12, col, mat); ring(0, r, z1, z1, 12, col, mat); };
  if (rim === 'holes') { disc(.09, .07); hub(.07, .07, .11, rc); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * Math.PI + .3; mbBox(b, P(.2, a, .093), [.028, .022, .004], DK, 9, null, p => lkRz(p, a)); }
    lugs(5, .1, .1); if (W.cap) hub(.09, .09, .135, [220, 222, 226], 2); if (W.rust) for (let k = 0; k < 9; k++) { const a = k * 1.7; mbBox(b, P(.12 + (k % 3) * .05, a, .094), [.02, .015, .003], [120, 70, 36], 9, null, p => lkRz(p, a)); } }
  else if (rim === 'chrome') { disc(.1, .08); hub(.12, .09, .15, rc, 2); ring(.12, .17, .15, .11, 16, rc, 2); lugs(5, .1, .155, [240, 240, 244]); }
  else if (rim === 'slots') { disc(.07, .07); for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI; mbBox(b, P(.19, a, .073), [.06, .02, .004], DK, 9, null, p => lkRz(p, a)); } hub(.08, .06, .1, rc); lugs(5, .1, .1); }
  else if (rim === 'multi' || rim === 'five') { const n = rim === 'multi' ? 10 : 5, w = rim === 'multi' ? .012 : .034; ring(.08, RR - .02, .02, .02, 20, [40, 38, 36], 9); hub(.085, .02, .11, rc);
    for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; mbBox(b, P((.08 + RR - .02) / 2, a, .09), [(RR - .1) / 2, w, .018], rc, rmat, null, p => lkRz(p, a)); } lugs(5, .055, .115); }
  else if (rim === 'industrial') { disc(.0, .12); hub(.13, -.01, .08, rc); ring(.13, .13, .08, .1, 12, [60, 60, 62], 2); lugs(10, .17, .01, [50, 50, 52]); for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * Math.PI + .2; mbBox(b, P(.24, a, .003), [.02, .03, .004], DK, 9, null, p => lkRz(p, a)); } }
  else if (rim === 'beadlock') { disc(.08, .07); hub(.08, .06, .11, rc); lugs(6, .11, .11); ring(RR - .045, RR + .03, .135, .135, 28, W.ring || [196, 198, 202], 2); lugs(16, RR - .008, .142, [150, 150, 154]); }
  return (MESH.wheelStyles[key] = mbFinish(b)); }

/* ---------- a body kit: the pieces, the stickers and the number ---------- */
function lkKitMesh(cfg) { const key = JSON.stringify([cfg.parts, cfg.sponsor, cfg.co, cfg.decals, cfg.number, cfg.paint, cfg.paint2]); MESH.kits = MESH.kits || {}; if (MESH.kits[key]) return MESH.kits[key];
  const b = MB(), [fl, gr, bu, ve, ax, rf, mf, cg] = cfg.parts, PNT = [210, 200, 179], BLK = [26, 26, 28], STL = [40, 40, 44], CHR = [214, 216, 220], LENS = [236, 232, 214];
  const box = (c, h, col, mat) => mbBox(b, c, h, col, mat);
  const tube = (a, c, r, col = STL) => mbPrism(b, a, c, r, r, col, 2, 6);
  const lamp = (c, r, n = [1, 0, 0]) => { tube(V.sub(c, V.mul(n, .06)), c, r, BLK); lkDisc(b, V.add(c, V.mul(n, .002)), n, r * .82, LENS, 4, 8); };
  /* fender flares round the wheel arches */
  if (fl) { const ri = fl === 1 ? .6 : .58, ro = fl === 1 ? .69 : fl === 2 ? .72 : .76, z0 = .98, z1 = fl === 1 ? 1.08 : fl === 2 ? 1.12 : 1.19, col = fl === 1 ? BLK : PNT, mat = fl === 1 ? 10 : 1;
    for (const cx of [1.68, -1.62]) for (const sd of [-1, 1]) for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * Math.PI, r = (ri + ro) / 2;
      mbBox(b, [cx + Math.cos(a) * r, .47 + Math.sin(a) * r, sd * (z0 + z1) / 2], [(ro - ri) / 2, r * Math.PI / 18 * 1.08, (z1 - z0) / 2], col, mat, null, p => lkRz(p, a)); }
    if (fl === 3) for (const sd of [-1, 1]) box([.03, .6, sd * 1.06], [1.02, .05, .07], PNT, 1); }
  /* the grille */
  if (gr) { const gx = 2.628; box([gx, .925, 0], [.008, .27, .45], [20, 20, 22], 10);
    if (gr === 1) { for (let y = .7; y < 1.18; y += .06) box([gx + .01, y, 0], [.004, .006, .44], [70, 70, 74], 2); for (let z = -.4; z <= .41; z += .08) box([gx + .012, .925, z], [.004, .26, .006], [70, 70, 74], 2); }
    if (gr === 2) { for (const y of [.74, .86, .98, 1.1]) box([gx + .012, y, 0], [.01, .028, .44], CHR, 2); for (const sd of [-1, 1]) box([gx + .012, .925, sd * .45], [.01, .27, .012], CHR, 2); }
    if (gr === 3) { for (const sd of [-1, 1]) lamp([gx + .07, .93, sd * .24], .095); box([gx + .012, 1.17, 0], [.006, .012, .44], [200, 40, 30], 10); } }
  /* bumpers */
  let fx = 2.818, rx = -2.818;
  if (bu === 1) { const X = 2.93; tube([X, .64, -.95], [X, .64, .95], .035, BLK); for (const sd of [-1, 1]) { tube([X, .5, sd * .42], [X, 1.22, sd * .42], .035, BLK); tube([X, 1.22, sd * .42], [2.68, 1.3, sd * .42], .03, BLK); tube([X, .64, sd * .9], [2.81, .64, sd * .9], .03, BLK); }
    tube([X, 1.22, -.42], [X, 1.22, .42], .035, BLK); tube([X, .95, -.42], [X, .95, .42], .03, BLK); tube([-2.93, .68, -.9], [-2.93, .68, .9], .035, BLK); for (const sd of [-1, 1]) tube([-2.93, .68, sd * .7], [-2.8, .68, sd * .7], .03, BLK); }
  if (bu === 2) { box([2.87, .62, 0], [.075, .21, 1.05], [72, 74, 76], 2); box([-2.87, .66, 0], [.075, .17, 1.0], [72, 74, 76], 2); fx = 2.947; rx = -2.947;
    for (const sd of [-1, 1]) { box([2.96, .52, sd * .62], [.03, .05, .04], [200, 40, 30], 2); for (let k = 0; k < 5; k++) box([2.947, .79, sd * (.25 + k * .18)], [.006, .012, .012], [40, 40, 42], 2); } }
  if (bu === 3) { const q = Q.axis([0, 0, 1], .3); mbBox(b, [2.5, .36, 0], [.3, .012, .7], [196, 198, 202], 2, null, p => Q.rot(q, p)); for (const sd of [-1, 1]) box([2.86, .7, sd * .98], [.04, .02, .06], [220, 120, 30], 10); }
  /* hood vents */
  if (ve === 1) for (const sd of [-1, 1]) { box([1.6, 1.324, sd * .38], [.21, .006, .1], [20, 20, 22], 10); for (let k = -1; k <= 2; k++) box([1.6, 1.333, sd * .38 + k * .045 - .02], [.2, .004, .008], [64, 64, 66], 2); }
  if (ve === 2) { box([1.68, 1.36, 0], [.24, .042, .22], PNT, 1); box([1.922, 1.36, 0], [.004, .03, .19], [14, 14, 16], 10); }
  if (ve === 3) for (let k = 0; k < 6; k++) { const x = 1.42 + k * .09; box([x, 1.326, 0], [.026, .006, .42], [22, 22, 24], 10); box([x + .022, 1.336, 0], [.006, .006, .42], PNT, 1); }
  /* auxiliary lamps at the front */
  if (ax === 1) { for (const sd of [-1, 1]) { lamp([fx + .06, .88, sd * .52], .085); tube([fx, .78, sd * .52], [fx + .02, .82, sd * .52], .015, BLK); } }
  if (ax === 2) { tube([fx + .03, .84, -.82], [fx + .03, .84, .82], .02, BLK); for (const z of [-.62, -.21, .21, .62]) lamp([fx + .08, .9, z], .075); }
  if (ax === 3) { box([2.86, 1.02, 0], [.025, .1, .9], BLK, 2); for (let k = 0; k < 6; k++) lamp([2.94, 1.02, -.75 + k * .3], .072); }
  /* roof lights */
  if (rf === 1) { box([.9, 2.02, 0], [.06, .05, .74], BLK, 2); box([.962, 2.02, 0], [.004, .03, .7], LENS, 4); for (const sd of [-1, 1]) box([.86, 1.98, sd * .6], [.03, .03, .02], BLK, 2); }
  if (rf === 2) { tube([.88, 2.0, -.84], [.88, 2.0, .84], .02, BLK); for (const z of [-.6, -.2, .2, .6]) lamp([.95, 2.06, z], .07); }
  if (rf === 3) { for (const sd of [-1, 1]) lamp([.95, 2.04, sd * .6], .07); tube([.88, 2.0, -.7], [.88, 2.0, .7], .018, BLK); mbPrism(b, [.45, 1.96, 0], [.45, 2.08, 0], .07, .06, [240, 150, 30], 5, 8); box([.45, 2.085, 0], [.05, .008, .05], [240, 150, 30], 5); }
  /* mud flaps behind the wheels */
  if (mf) { const col = mf === 1 ? BLK : mf === 2 ? [190, 36, 30] : (SPONSORS[cfg.sponsor] || SPONSORS.RADU).bg;
    for (const x of [1.02, -2.27]) for (const sd of [-1, 1]) { box([x, .37, sd * .86], [.008, .2, .17], col, 10);
      if (mf === 3) { const sp = SPONSORS[cfg.sponsor]; if (sp && sp.icon) lkPix(b, ICONS[sp.icon], Object.assign({}, ICON_PAL, { f: sp.fg }), [x - .009, .4, sd * .86], [0, 0, -1], [0, 1, 0], [-1, 0, 0], .026, .003, 10); } } }
  /* roll cage */
  if (cg) { const C = [44, 44, 48]; for (const sd of [-1, 1]) tube([-.38, 1.17, sd * .84], [-.38, 1.9, sd * .8], .03, C); tube([-.38, 1.9, -.8], [-.38, 1.9, .8], .03, C);
    for (const sd of [-1, 1]) tube([-.38, 1.9, sd * .78], [-1.5, 1.18, sd * .86], .025, C);
    if (cg === 2) { for (const sd of [-1, 1]) { tube([-2.42, 1.17, sd * .84], [-2.42, 1.72, sd * .8], .028, C); tube([-.38, 1.9, sd * .8], [-2.42, 1.72, sd * .8], .025, C); tube([-.38, 1.9, sd * .8], [.92, 1.985, sd * .86], .025, C); tube([.92, 1.985, sd * .86], [1.18, 1.36, sd * .95], .025, C); }
      tube([-2.42, 1.72, -.8], [-2.42, 1.72, .8], .028, C); tube([-2.42, 1.72, -.8], [-2.42, 1.2, .8], .022, C); } }
  /* stickers */
  const full = cfg.decals === 'Full sponsor set', main = cfg.decals !== 'None' && cfg.sponsor, co = cfg.co || [];
  for (const sd of [-1, 1]) { const u = [sd, 0, 0], n = [0, 0, sd], v = [0, 1, 0];
    const BT = main && cfg.sponsor === 'Bowtie Catering';
    if (BT) lkBowtieLogo(b, [.43, .93, sd * .998], u, v, n, .5); else if (main) lkPlate(b, cfg.sponsor, [.43, 1.1, sd * 1.0], u, v, n, .98, false);
    if (full) { if (co[0] && !BT) lkPlate(b, co[0], [-.72, .86, sd * 1.034], u, v, n, .76, true); if (co[1]) lkPlate(b, co[1], [2.44, .84, sd * 1.004], u, v, n, .27, false);
      if (co[2]) lkPlate(b, co[2], [-2.42, .87, sd * 1.034], u, v, n, .36, false); }
    if (cfg.number > 0) { const s = String(cfg.number), nx = BT ? -.62 : .45, nz = BT ? 1.04 : 1.006; lkDisc(b, [nx, .86, sd * nz], n, .17, [244, 244, 240], 10, 12); blockText(b, s, [nx, .86, sd * (nz + .004)], u, v, n, s.length > 1 ? .021 : .028, .004, [20, 20, 22], 10, 1); } }
  if (main) { const hw = Math.min(1.6, .03 * ((SPONSORS[cfg.sponsor].t[0].length * 6 + 12))); if (cfg.sponsor === 'Bowtie Catering') lkBowtieLogo(b, [2.1, 1.31, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], .42); else lkPlate(b, cfg.sponsor, [2.11, 1.322, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], hw, false);
    /* the tailgate: the sponsor's artwork in the livery's colours, big */
    lkTailgate(b, cfg); }
  if (full) { if (co[3]) lkPlate(b, co[3], [fx + .004, .64, .55], [0, 0, -1], [0, 1, 0], [1, 0, 0], .3, false); if (co[1]) lkPlate(b, co[1], [fx + .004, .64, -.55], [0, 0, -1], [0, 1, 0], [1, 0, 0], .3, false);
    if (co[0]) lkPlate(b, co[0], [rx - .004, .67, .55], [0, 0, 1], [0, 1, 0], [-1, 0, 0], .3, false); }
  if (cfg.number > 0) { const s = String(cfg.number); lkDisc(b, [.5, 1.964, 0], [0, 1, 0], .24, [244, 244, 240], 10, 12); blockText(b, s, [.5, 1.968, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], .036, .004, [20, 20, 22], 10, 1); }
  return (MESH.kits[key] = mbFinish(b)); }

/* the livery's two colours for a sign: its stripe colour behind, and whichever of the others stands out on it */
function lkSignCols(cfg) { const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, bg = LK_COLS[cfg.paint2] || [30, 30, 30], c1 = LK_COLS[cfg.paint] || [240, 240, 240], c3 = LK_COLS[cfg.paint3] || c1;
  let fg = Math.abs(lum(c1) - lum(bg)) > 70 ? c1 : Math.abs(lum(c3) - lum(bg)) > 70 ? c3 : (lum(bg) > 128 ? [20, 20, 22] : [244, 244, 240]); return [bg, fg]; }
/* the tailgate artwork: the sponsor's name and logo across it (Bowtie Catering gets her logo) */
function lkTailgate(b, cfg) { const o = [-2.686, .9, 0], u = [0, 0, 1], v = [0, 1, 0], n = [-1, 0, 0];
  if (cfg.sponsor === 'Bowtie Catering') { lkBowtieLogo(b, o, u, v, n, .46); return; }
  lkPlate(b, cfg.sponsor, o, u, v, n, 1.5, false, 10, lkSignCols(cfg)); }
/* the windscreen banner: a strip right along the top edge of the glass, in the livery's colours, the sponsor's name big across it.
   It's its own mesh so it isn't drawn from inside the cab: it never blocks your view. */
function lkBannerMesh(cfg) { if (cfg.decals === 'None' || !SPONSORS[cfg.sponsor]) return null; const key = 'bn' + cfg.sponsor + cfg.paint + cfg.paint2 + cfg.paint3; MESH.kits = MESH.kits || {}; if (MESH.kits[key]) return MESH.kits[key];
  const b = MB(), t = [-.566, .825, 0], nn = [.825, .566, 0], c = [.932, 1.712, 0], u = [0, 0, -1], [bg, fg] = lkSignCols(cfg), sp = SPONSORS[cfg.sponsor];
  lkOBox(b, c, u, t, nn, .84, .045, .003, bg, 10); const o = V.add(c, V.mul(nn, .004));
  if (cfg.sponsor === 'Bowtie Catering') { const px = .0105; lkPix(b, ICONS.bowtie, ICON_PAL, V.add(o, V.mul(u, -.5)), u, t, nn, px * 1.3, .003, 10); blockText(b, 'BOWTIE', V.add(o, V.mul(u, .1)), u, t, nn, px * 1.15, .003, fg, 10, 1); }
  else { const s = sp.t[0], px = Math.min(.0115, 1.55 / (s.length * 6)); blockText(b, s, o, u, t, nn, px, .003, fg, 10, 1); }
  return (MESH.kits[key] = mbFinish(b)); }
/* ---------- drawing a truck in its look: paint, body, kit, wheels ---------- */
function lkDrawKit(gl, U, draw, cfg, M, inCab) { lkPaint(gl, U, cfg); draw(lkKitMesh(cfg), U, M); const bn = !inCab && lkBannerMesh(cfg); if (bn) draw(bn, U, M); lkPaintOff(gl, U); }
/* the maker's RADU on the tailgate stays on factory and unsponsored trucks */
const lkSponsored = cfg => cfg.decals !== 'None' && cfg.sponsor && cfg.sponsor !== 'RADU';
/* your own truck in the racing game: the wheel and tyre you picked in Settings (Wheels and tyres, Tyre tread) are built for it too; the stock pick keeps the racing wheel */
function lkWheelMine(cfg, side) { if (typeof RACE !== 'undefined' && RACE.newTruck && !((cfg.wheel || 0) > 0 || (cfg.tread || 0) > 0)) return MESH.truck.wheel; try { return lkWheelMesh(cfg.wheel || 0, cfg.tread || 0, side < 0); } catch (e) { return MESH.truck.wheel; } }
function lkWheel(cfg, side) { if (typeof RACE !== 'undefined' && RACE.newTruck) return MESH.truck.wheel; return lkWheelMesh(cfg.wheel, cfg.tread, side < 0); }

/* the logo as a picture, for the screens */
function lkLogoURL(scale = 3) { if (lkLogoURL.u) return lkLogoURL.u; const L = BOWTIE_LOGO, cv = document.createElement('canvas'); cv.width = (L[0].length + 4) * scale; cv.height = (L.length + 2) * scale;
  const g = cv.getContext('2d'); g.fillStyle = '#f8f6f0'; g.fillRect(0, 0, cv.width, cv.height);
  L.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '.') return; g.fillStyle = ch === 'r' ? '#dc1414' : '#161618'; g.fillRect((c + 2) * scale, (r + 1) * scale, scale, scale); }));
  g.fillStyle = '#161618'; g.font = `bold ${Math.round(scale * 2.6)}px ui-monospace,monospace`; g.fillText('CATERING CO.', 16 * scale, (L.length - 1.2) * scale);
  return (lkLogoURL.u = cv.toDataURL()); }
