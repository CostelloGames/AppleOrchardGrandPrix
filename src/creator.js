/* ===== the character creator: your own driver, built from the kit's parts =====
   Stored as part choices (never a flattened picture): face shape, skin tone, eyes, brows, mouth, hair and its colour, facial hair and its
   colour, hat, glasses, shirt, trousers, shoes. Everything is drawn from the kit sheets at 64 x 64 in the kit's own order, grey parts tinted
   by multiplying their colour. Mouse, touch, keyboard (up/down to pick a row, left/right to change, R random, Enter done) or a controller. */
const MYDRV_DEF = { head: 0, tone: 1, eyes: 0, brows: 1, mouth: 0, hair: 0, hairC: 2, fh: 0, fhC: 2, hat: 1, glasses: 0, shirt: 0, pants: 0, shoes: 2 };
const KIT_TINTS = [['Black', [52, 44, 42]], ['Dark brown', [96, 62, 38]], ['Brown', [140, 92, 52]], ['Auburn', [168, 74, 40]], ['Ginger', [222, 120, 50]], ['Blonde', [236, 204, 120]], ['Platinum', [240, 236, 220]], ['Grey', [170, 170, 176]], ['White', [255, 255, 255]], ['Pink', [240, 120, 180]], ['Blue', [80, 140, 240]], ['Green', [90, 190, 90]]];
const CC = { imgs: null, cache: new Map() };
function myDrv() { return Object.assign({}, MYDRV_DEF, store.get('myDriver', {})); }
function kitImgs() { if (CC.imgs) return CC.imgs; const I = {}; for (const k in KIT_PNG) { I[k] = new Image(); I[k].src = KIT_PNG[k]; } return CC.imgs = I; }
const kitReady = () => Object.values(kitImgs()).every(i => i.complete && i.naturalWidth) && (typeof cerReady !== 'function' || cerReady());
/* one 64 x 64 cell of a sheet onto g, tinted if asked (multiply the colour, keep the cell's own alpha) */
function kitCell(g, sheet, row, col, tint) { const I = kitImgs()[sheet]; if (!I || row < 0 || col < 0) return;
  if (!tint) { g.drawImage(I, col * 64, row * 64, 64, 64, 0, 0, 64, 64); return; }
  const t = CC.tmp || (CC.tmp = document.createElement('canvas')); t.width = t.height = 64; const h = t.getContext('2d'); h.imageSmoothingEnabled = false; h.clearRect(0, 0, 64, 64);
  h.drawImage(I, col * 64, row * 64, 64, 64, 0, 0, 64, 64); h.globalCompositeOperation = 'multiply'; h.fillStyle = `rgb(${tint.join(',')})`; h.fillRect(0, 0, 64, 64);
  h.globalCompositeOperation = 'destination-in'; h.drawImage(I, col * 64, row * 64, 64, 64, 0, 0, 64, 64); h.globalCompositeOperation = 'source-over'; g.drawImage(t, 0, 0); }
const kitCol = (sheet, id) => KIT_COLS[sheet].indexOf(id);
const KIT_TONES = ['porcelain', 'fair', 'golden', 'tan', 'deep', 'rich'];
/* the head (no body), in the kit's order. expr: a kit expression name ('normal', 'cheering', ...) */
function kitHead(P, expr = 'normal', view = 'front') { const key = 'h|' + JSON.stringify(P) + expr + view; if (CC.cache.has(key)) return CC.cache.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), vi = view === 'front' ? 0 : 1, hc = KIT_TINTS[P.hairC][1], fc = KIT_TINTS[P.fhC][1]; g.imageSmoothingEnabled = false;
  kitCell(g, 'hair_back', P.hair, vi, hc); kitCell(g, 'heads', P.head, kitCol('heads', view + '/' + KIT_TONES[P.tone]));
  const ec = kitCol('eyes', view + '/' + expr) >= 0 ? view + '/' + expr : view + '/normal';
  kitCell(g, 'eyes', P.eyes, kitCol('eyes', ec)); kitCell(g, 'brows', P.brows, kitCol('brows', ec), hc); kitCell(g, 'mouths', P.mouth, kitCol('mouths', ec));
  if (P.fh) kitCell(g, 'facial_hair', P.fh, vi, fc); kitCell(g, 'hair_front', P.hair, vi, hc); if (P.hat) kitCell(g, 'headwear', P.hat, vi); if (P.glasses) kitCell(g, 'eyewear', P.glasses, vi);
  CC.cache.set(key, cv); if (CC.cache.size > 600) CC.cache.clear(); return cv; }
/* in the cab: head and shoulders, the wheel, arms and hands on it (steer: left / straight / right) */
function kitCab(P, expr = 'normal', steer = 'straight', view = 'front') { const key = 'c|' + JSON.stringify(P) + expr + steer + view; if (CC.cache.has(key)) return CC.cache.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(kitHead(P, expr, view), 0, 0);
  const sc = kitCol('cab_torso', view + '/' + steer); kitCell(g, 'cab_torso', P.shirt, sc); kitCell(g, 'cab_wheel', 0, sc); kitCell(g, 'cab_sleeves', P.shirt, sc); kitCell(g, 'cab_hands', P.tone, sc);
  CC.cache.set(key, cv); return cv; }
/* the whole body in one of the four standing poses, the head set on the neck the kit's way */
function kitBody(P, pose = 'stand', expr = 'normal') { const key = 'b|' + JSON.stringify(P) + pose + expr; if (CC.cache.has(key)) return CC.cache.get(key);
  const I = cerImgs(), [col, dst] = CER_POSE[pose], cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const [img, row] of [[I.full_skin, P.tone], [I.full_pants, P.pants], [I.full_shirt, P.shirt], [I.full_shoes, P.shoes]]) g.drawImage(img, col * 64, row * 64, 64, 64, 0, 0, 64, 64);
  const sc = .43; g.drawImage(kitHead(P, expr), 0, 0, 64, 64, Math.round(dst[0] - 32 * sc), Math.round(dst[1] - 43 * sc), Math.round(64 * sc), Math.round(64 * sc));
  CC.cache.set(key, cv); return cv; }

/* ---------- the editor ---------- */
const CC_ROWS = [['Face shape', 'head', () => KIT_ROWS.heads], ['Skin tone', 'tone', () => KIT_TONES], ['Eyes', 'eyes', () => KIT_ROWS.eyes], ['Eyebrows', 'brows', () => KIT_ROWS.brows], ['Mouth', 'mouth', () => KIT_ROWS.mouths],
  ['Hair', 'hair', () => KIT_ROWS.hair_front], ['Hair colour', 'hairC', () => KIT_TINTS.map(t => t[0])], ['Facial hair', 'fh', () => KIT_ROWS.facial_hair], ['Facial hair colour', 'fhC', () => KIT_TINTS.map(t => t[0])],
  ['Hat', 'hat', () => KIT_ROWS.headwear], ['Glasses', 'glasses', () => KIT_ROWS.eyewear], ['Shirt', 'shirt', () => KIT_ROWS.cab_torso], ['Trousers', 'pants', () => ['denim', 'black', 'olive', 'khaki', 'red', 'white', 'yellow', 'purple']],
  ['Shoes', 'shoes', () => ['black boots', 'brown boots', 'red sneakers', 'white sneakers', 'yellow boots']], ['Truck colour', '__truck', () => CAR_COLS.slice(0, CAR_STARTCOLS).map(c => c[0])], ['Door number', '__num', () => ['none', ...Array.from({ length: 99 }, (_, i) => String(i + 1))]], ['DONE', null, null]];
/* in a career, hats, glasses and clothes you haven't bought are skipped (the Garage shop sells them); your starter truck's colour is picked here */
const CC_CAT = { hat: 'hat', glasses: 'glasses', shirt: 'shirt', pants: 'pants', shoes: 'shoes' };
const ccAllowed = (key, i) => !(typeof careerOn === 'function' && careerOn()) || !CC_CAT[key] || carOwns(CC_CAT[key], CAT[CC_CAT[key]][i][0]);
const ccRows = () => CC_ROWS.filter(R => (R[1] !== '__truck' && R[1] !== '__num') || (typeof careerOn === 'function' && careerOn()));
/* the number on your doors: a free number roundel on the side of the truck (more stickers and lettering in the garage) */
const ccNum = () => (car().truck.decals || []).find(d => d.tag === 'startnum');
const ccGet = key => key === '__truck' ? Math.min(car().truck.a, CAR_STARTCOLS - 1) : key === '__num' ? (ccNum() ? ccNum().num : 0) : CC.P[key];
/* open it; onDone(profile) when they finish. info() can return a line to show at the top (the intro's countdown) */
function creatorOpen(onDone, info) { const P = myDrv(); for (const k in CC_CAT) if (!ccAllowed(k, P[k])) { const n = CAT[CC_CAT[k]].length; for (let v = 0; v < n; v++) if (ccAllowed(k, v)) { P[k] = v; break; } } CC.P = P; CC.sel = 0; CC.on = true; CC.done = onDone; CC.info = info; CC.t = 0; CC.hits = [];
  if (!CC.cv) { const cv = CC.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:48;touch-action:none'; document.body.append(cv);
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
      for (const h of CC.hits) if (x >= h[0] && x <= h[0] + h[2] && y >= h[1] && y <= h[1] + h[3]) { h[4](); return; } });
    addEventListener('keydown', e => { if (!CC.on) return; e.preventDefault(); e.stopPropagation(); ccKey(e.key); }, true); }
  CC.cv.style.display = ''; CC.last = performance.now(); requestAnimationFrame(ccFrame); }
function ccChange(i, d) { const R = ccRows()[i]; if (!R[1]) return; const n = R[2]().length; if (R[1] === '__truck') { car().truck.a = (ccGet('__truck') + d + n) % n; carSave(); return; } if (R[1] === '__num') { const v = (ccGet('__num') + d + n) % n, T = car().truck; T.decals = (T.decals || []).filter(x => x.tag !== 'startnum'); if (v) T.decals.push({ kind: 'roundel', place: 'side', x: 520, y: 140, s: 90, r: 0, num: v, tag: 'startnum' }); carSave(); return; } let v = CC.P[R[1]]; for (let k = 0; k < n; k++) { v = (v + d + n) % n; if (ccAllowed(R[1], v)) break; } CC.P[R[1]] = v; store.set('myDriver', CC.P); try { auTone(520 + d * 60, 560, .05, .1 * sv('vol'), 'square'); } catch (e) { } }
function ccRandom() { for (const R of CC_ROWS) if (R[1] && R[1] !== '__truck' && R[1] !== '__num') { const n = R[2]().length; let v = Math.floor(Math.random() * n); for (let k = 0; k < n && !ccAllowed(R[1], v); k++) v = (v + 1) % n; CC.P[R[1]] = v; } if (Math.random() < .6) CC.P.fh = 0; if (Math.random() < .5) CC.P.glasses = 0; store.set('myDriver', CC.P); }
function ccKey(k) { if (k === 'ArrowUp') CC.sel = (CC.sel - 1 + ccRows().length) % ccRows().length; else if (k === 'ArrowDown') CC.sel = (CC.sel + 1) % ccRows().length;
  else if (k === 'ArrowLeft') ccChange(CC.sel, -1); else if (k === 'ArrowRight') ccChange(CC.sel, 1); else if (k === 'r' || k === 'R') ccRandom();
  else if (k === 'Enter' || k === ' ') { if (ccRows()[CC.sel][1]) ccChange(CC.sel, 1); else creatorClose(); } }
function creatorClose() { if (!CC.on) return; CC.on = false; store.set('myDriver', CC.P); CC.cv.style.display = 'none'; const d = CC.done; CC.done = null; if (d) d(CC.P); }
function ccFrame(now) { if (!CC.on) return; requestAnimationFrame(ccFrame); const dt = Math.min(.05, (now - CC.last) / 1000); CC.last = now; CC.t += dt;
  { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p); if (gp) { const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const st = { ArrowUp: b(12) || ay < -.6, ArrowDown: b(13) || ay > .6, ArrowLeft: b(14) || ax < -.6, ArrowRight: b(15) || ax > .6, Enter: b(0), r: b(3), Done: b(9) }; CC.pad = CC.pad || {}; CC.rep = CC.rep || {};
      for (const k in st) { if (st[k] && !CC.pad[k]) { if (k === 'Done') creatorClose(); else ccKey(k); CC.rep[k] = now + 380; } else if (st[k] && k.startsWith('Arrow') && now > CC.rep[k]) { ccKey(k); CC.rep[k] = now + 120; } CC.pad[k] = st[k]; } } }
  const cv = CC.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'); g.imageSmoothingEnabled = false; CC.hits = []; if (!kitReady()) return;
  const I = kitImgs(), bs = Math.max(W / 384, H / 216); g.drawImage(I.editor_bg, (W - 384 * bs) / 2, (H - 216 * bs) / 2, 384 * bs, 216 * bs); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H);
  const px = Math.max(2, Math.floor(Math.min(W / 300, H / 170))), P = CC.P, t = CC.t;
  const text = (s, x, y, size, col, al = 'left') => { g.font = `bold ${size}px ui-monospace,monospace`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = Math.max(2, size / 6); g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  const icon = (name, x, y, s, f) => { const nb = [['left', 'right', 'up', 'down', 'confirm', 'cancel', 'back', 'next'], ['randomize', 'reset', 'save', 'color', 'rotate', 'paint', 'play', 'trophy']]; let r = 0, c = nb[0].indexOf(name); if (c < 0) { r = 1; c = nb[1].indexOf(name); }
    g.drawImage(I.editor_icons, c * 64, r * 64, 64, 64, x, y, s, s); if (f) CC.hits.push([x, y, s, s, f]); };
  text('MAKE YOUR DRIVER', px * 6, px * 9, px * 9, '#ffd23a'); const inf = CC.info ? CC.info() : ''; if (inf) text(inf, W - px * 6, px * 9, px * 7, Math.floor(t * 2) % 2 ? '#ff6a4a' : '#fff', 'right');
  /* the preview: in the cab (looking about, now and then a grin) and standing, full length */
  const ex = ['normal', 'normal', 'mirror_left', 'normal', 'laughing', 'normal', 'mirror_right', 'cheering'][Math.floor(t / 1.3) % 8], steer = ['straight', 'left', 'straight', 'right'][Math.floor(t / 2.1) % 4];
  const cs = Math.min(px * 1.9, H * .5 / 64), cx = W * .2, cy = H * .45; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(cx - 34 * cs, cy - 34 * cs, 68 * cs, 68 * cs); g.drawImage(kitCab(P, ex, steer), cx - 32 * cs, cy - 32 * cs, 64 * cs, 64 * cs);
  const bsz = Math.min(px * 1.5, H * .42 / 64); g.drawImage(kitBody(P, Math.floor(t / 2.5) % 3 === 2 ? 'waveR' : 'stand', ex === 'cheering' ? 'cheering' : 'normal'), W * .41 - 32 * bsz, H * .5 - 32 * bsz, 64 * bsz, 64 * bsz);
  /* the choices */
  const x0 = W * .54, rh = Math.min(px * 9, H / (ccRows().length + 3)), y0 = px * 22, fs = Math.max(10, rh * .5), ib = rh * .9;
  ccRows().forEach((R, i) => { const y = y0 + i * rh, sel = i === CC.sel; if (sel) { g.fillStyle = 'rgba(255,210,58,.18)'; g.fillRect(x0 - px * 2, y - rh / 2, W - x0 - px * 2, rh); }
    CC.hits.push([x0 - px * 2, y - rh / 2, W * .2, rh, () => { CC.sel = i; }]);
    if (!R[1]) { text('DONE  ▶', x0, y, fs * 1.1, sel ? '#7ef07a' : '#bfe8bf'); CC.hits.push([x0, y - rh / 2, W * .3, rh, () => creatorClose()]); return; }
    text(R[0].toUpperCase(), x0, y, fs * .85, sel ? '#ffd23a' : '#cfd3ee'); const vx = x0 + W * .2; icon('left', vx, y - ib / 2, ib, () => { CC.sel = i; ccChange(i, -1); });
    text(String(R[2]()[ccGet(R[1])]).replace(/_/g, ' ').toUpperCase(), vx + ib + px * 2, y, fs * .85, '#fff'); if (R[1] === '__truck') { g.fillStyle = 'rgb(' + carCol(ccGet('__truck')).join(',') + ')'; g.fillRect(vx + ib + px * 2 + fs * 8, y - fs * .35, fs * .7, fs * .7); } icon('right', W - px * 4 - ib, y - ib / 2, ib, () => { CC.sel = i; ccChange(i, 1); }); });
  if (typeof careerOn === 'function' && careerOn()) text('more hats, glasses and clothes in the Garage shop', x0, y0 + ccRows().length * rh, fs * .6, 'rgba(255,255,255,.55)');
  icon('randomize', px * 6, H - px * 6 - px * 14, px * 14, () => ccRandom()); text('RANDOM (R)', px * 22, H - px * 13, px * 5, '#fff');
  text('▲▼ pick   ◀▶ change   R random   ENTER on DONE', W - px * 4, H - px * 4, px * 4, 'rgba(255,255,255,.6)', 'right'); }
