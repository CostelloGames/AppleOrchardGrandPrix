/* ---------- his apartment, walked like the old Resident Evil games ----------
   Each room is your painting, shown whole and untouched, from its own fixed camera. He walks on the painted floor in 3D:
   how big he is and where his feet go come from each painting's own perspective (the point the floor lines run to, and
   how tall a door or a fridge is), so he shrinks as he walks away from the camera. Things in front of him (the coffee
   table, the couch, the bed, the toilet...) are cut from the painting itself and laid back over him when he's behind them.
   Walk through a door or off the edge of the picture and the camera cuts to the next room, like the blueprint.

   Controls: arrows / WASD / left stick walk (classic 'tank' turning, or straight to where you push: DEV setting)
             Shift runs · / the scene editor · E / Enter: open the front door, step in and out of the tub
             M: the floor plan · G: show the walkable floor and the cut-outs (to check the fit) · Esc: out the front door
   Each room's numbers below are the fit to its painting:
     vx, vy  the point the floor's depth lines run to (in picture pixels; vy is the eye line)
     k       1 / camera height: picture pixels per metre at any floor row v is k × (v − vy)
     walk    the painted floor he may stand on; block: furniture footprints inside it
     over    cut-outs laid back over him when his feet are above (behind) their 'base' row
     go      doorways: a circle {u, v, r} or a box, and the room and spot it leads to */
const RE_ROOMS = {
  entry: { yaw: 90, amb: [.42, .34, .28], box: [-2.1, 1.75, 2.95], lights: [{ u: 1015, v: 85, fv: 860, c: [255, 190, 110], k: 1.1, r: 2.6 }], vx: 1030, vy: 574, k: 1.248,
    walk: [[340, 838], [1595, 838], [1671, 890], [1671, 941], [180, 941], [250, 890]], block: [], over: [],
    go: [{ c: [290, 900, 55], to: 'bath', at: [190, 905], face: 0 },
         { b: [420, 1035, 1250, 1200], to: 'living', at: [1150, 1015], face: 90 },
         { b: [1150, 836, 1490, 852], door: true, to: 'out' }] },
  living: { yaw: 0, amb: [.40, .33, .29], box: [-1.6, 2.1, 6.0], lights: [{ u: 965, v: 85, fv: 600, c: [255, 196, 120], k: 1.0, r: 2.8 }, { u: 930, v: 235, fv: 490, c: [120, 150, 215], k: .8, r: 3.2 }, { u: 1620, v: 380, fv: 930, c: [255, 180, 100], k: .9, r: 1.8 }], vx: 825, vy: 312, k: .881,
    walk: [[470, 560], [480, 500], [1150, 500], [1165, 560], [1340, 900], [1345, 941], [300, 941], [360, 875], [440, 625]],
    block: [[[715, 725], [1020, 725], [1020, 862], [715, 862]], [[790, 500], [1115, 500], [1115, 598], [790, 598]]],
    over: [{ p: [[705, 600], [1030, 600], [1030, 862], [705, 862]], base: 862 }, { p: [[780, 375], [1125, 375], [1125, 598], [780, 598]], base: 598 },
           { p: [[1158, 395], [1672, 395], [1672, 885], [1330, 885], [1158, 560]], base: 885 }, { p: [[0, 290], [358, 290], [358, 872], [0, 872]], base: 872 },
           { p: [[0, 590], [165, 590], [165, 905], [0, 905]], base: 905 }, { p: [[1485, 555], [1672, 555], [1672, 935], [1485, 935]], base: 935 },
           { p: [[460, 410], [555, 410], [555, 590], [460, 590]], base: 590 }],
    go: [{ c: [445, 625, 40], to: 'bed', at: [1500, 905], face: 180 }, { b: [300, 1035, 1345, 1200], to: 'entry', at: [640, 1015], face: 90 }] },
  bed: { yaw: 0, amb: [.40, .33, .30], box: [-2.1, 1.95, 4.0], lights: [{ u: 848, v: 65, fv: 790, c: [255, 190, 110], k: .9, r: 2.6 }, { u: 870, v: 320, fv: 690, c: [110, 140, 210], k: .7, r: 3 }, { u: 190, v: 400, fv: 800, c: [255, 185, 105], k: .8, r: 1.6 }, { u: 1400, v: 300, fv: 820, c: [255, 185, 105], k: .8, r: 1.6 }], vx: 850, vy: 456, k: 1.0,
    walk: [[800, 700], [1170, 700], [1240, 830], [1515, 860], [1600, 941], [215, 941], [215, 810], [790, 810]], block: [],
    over: [{ p: [[250, 380], [700, 380], [745, 520], [810, 805], [250, 805]], base: 805 }, { p: [[5, 550], [275, 550], [275, 805], [5, 805]], base: 805 },
           { p: [[0, 685], [215, 685], [215, 941], [0, 941]], base: 941 }, { p: [[1235, 420], [1510, 420], [1510, 825], [1235, 825]], base: 825 },
           { p: [[1150, 230], [1250, 230], [1250, 720], [1150, 720]], base: 720 }],
    go: [{ c: [1565, 895, 55], to: 'living', at: [470, 650], face: -60 }] },
  bath: { yaw: 0, amb: [.40, .36, .30], box: [-1.9, 1.9, 2.45], lights: [{ u: 720, v: 200, fv: 840, c: [255, 200, 120], k: 1.2, r: 2.6 }, { u: 1330, v: 90, fv: 860, c: [255, 185, 110], k: .6, r: 1.6 }], tile: true, vx: 830, vy: 455, k: 1.0,
    walk: [[115, 850], [1560, 850], [1620, 941], [100, 941]],
    block: [[[250, 845], [455, 845], [455, 900], [250, 900]], [[170, 845], [275, 845], [275, 895], [170, 895]], [[1440, 845], [1640, 845], [1640, 890], [1440, 890]], [[1260, 845], [1310, 845], [1310, 865], [1260, 865]]],
    over: [{ p: [[250, 535], [455, 535], [455, 902], [250, 902]], base: 902 }, { p: [[170, 750], [275, 750], [275, 895], [170, 895]], base: 895 },
           { p: [[1440, 700], [1640, 700], [1640, 890], [1440, 890]], base: 890 }, { p: [[1195, 430], [1470, 430], [1470, 862], [1195, 862]], base: 862 },
           { p: [[480, 640], [1175, 640], [1175, 842], [480, 842]], base: 842 }],
    tub: [[540, 690], [1120, 690], [1120, 725], [540, 725]],
    go: [{ c: [120, 895, 50], to: 'entry', at: [380, 900], face: 0 }] },
  /* apartment 3: four rooms, each painted in four lights (night, storm, day, dark): the light follows the game or a setting */
  a3hall: { yaw: 0, apt: 3, vars: true, ambV: { night: [.20, .24, .36], storm: [.26, .23, .40], day: [.52, .44, .36], dark: [.10, .11, .16] }, box: [-2.4, 1.6, 7.5], vx: 590, vy: 161, k: .975,
    lightsV: [{ u: 565, v: 2, fv: 300, r: 2.6, cv: { night: [150, 180, 245], storm: [190, 170, 255], day: [255, 220, 170], dark: [0, 0, 0] }, kv: { night: 0.8, storm: 0.8, day: 0.6, dark: 0 } }, { u: 850, v: 150, fv: 300, r: 3.6, cv: { night: [110, 150, 235], storm: [175, 150, 255], day: [255, 200, 130], dark: [70, 80, 120] }, kv: { night: 1.0, storm: 1.2, day: 1.6, dark: .15 } }],
    walk: [[365, 278], [745, 278], [745, 352], [290, 352], [310, 318]], block: [[[390, 272], [462, 272], [462, 292], [390, 292]]],
    over: [{ p: [[390, 210], [462, 210], [462, 292], [390, 292]], base: 292 }, { p: [[750, 225], [852, 225], [852, 352], [750, 352]], base: 345 }],
    go: [{ c: [325, 300, 28], to: 'a3bath', at: [520, 420], face: 90 }, { b: [290, 440, 745, 600], to: 'a3room', at: [905, 300], face: 180 },
         { b: [530, 268, 660, 284], door: true, to: 'out' }] },
  a3bath: { yaw: 270, apt: 3, vars: true, tile: true, ambV: { night: [.20, .24, .36], storm: [.26, .23, .40], day: [.52, .44, .36], dark: [.10, .11, .16] }, box: [-2.0, 2.0, 5.0], vx: 540, vy: 150, k: 1.0,
    lightsV: [{ u: 545, v: 20, fv: 270, r: 2.6, cv: { night: [150, 180, 245], storm: [190, 170, 255], day: [255, 220, 170], dark: [0, 0, 0] }, kv: { night: 0.9, storm: 0.9, day: 0.7, dark: 0 } }],
    walk: [[362, 295], [680, 295], [680, 305], [745, 305], [745, 352], [275, 352], [275, 349], [362, 349]], block: [],
    over: [{ p: [[348, 205], [688, 205], [688, 292], [348, 292]], base: 292 }, { p: [[678, 175], [772, 175], [772, 302], [678, 302]], base: 302 },
           { p: [[745, 190], [1072, 190], [1072, 352], [745, 352]], base: 352 }, { p: [[278, 268], [362, 268], [362, 348], [278, 348]], base: 348 }],
    tub: [[375, 240], [665, 240], [665, 262], [375, 262]], tubX: [350, 690], tubIn: 251, tubOut: 315,
    go: [{ b: [270, 440, 750, 600], to: 'a3hall', at: [345, 300], face: 0 }] },
  a3kitchen: { yaw: 90, apt: 3, vars: true, tile: true, ambV: { night: [.20, .24, .36], storm: [.26, .23, .40], day: [.52, .44, .36], dark: [.10, .11, .16] }, box: [-1.6, 1.6, 9.0], vx: 545, vy: 148, k: .77,
    lightsV: [{ u: 545, v: 140, fv: 265, r: 5.0, cv: { night: [110, 150, 235], storm: [175, 150, 255], day: [255, 200, 130], dark: [70, 80, 120] }, kv: { night: 1.4, storm: 1.6, day: 1.8, dark: 0.3 } }, { u: 545, v: 20, fv: 290, r: 2.4, cv: { night: [150, 180, 245], storm: [190, 170, 255], day: [255, 220, 170], dark: [0, 0, 0] }, kv: { night: 0.3, storm: 0.3, day: 0.2, dark: 0 } }],
    walk: [[430, 270], [650, 270], [800, 340], [820, 352], [360, 352], [360, 300], [400, 282]], block: [[[605, 262], [675, 262], [675, 292], [605, 292]]],
    over: [{ p: [[238, 283], [362, 283], [362, 352], [238, 352]], base: 352 }, { p: [[605, 245], [675, 245], [675, 292], [605, 292]], base: 292 }],
    go: [{ b: [360, 440, 820, 600], to: 'a3room', at: [530, 420], face: 90 }] },
  a3room: { yaw: 270, apt: 3, vars: true, ambV: { night: [.20, .24, .36], storm: [.26, .23, .40], day: [.52, .44, .36], dark: [.10, .11, .16] }, box: [-3.2, 3.2, 12.0], vx: 530, vy: 124, k: .69,
    lightsV: [{ u: 530, v: 150, fv: 230, r: 7.0, cv: { night: [110, 150, 235], storm: [175, 150, 255], day: [255, 200, 130], dark: [70, 80, 120] }, kv: { night: 1.4, storm: 1.6, day: 1.8, dark: 0.3 } }],
    walk: [[290, 232], [760, 232], [925, 285], [1010, 310], [1072, 330], [1072, 352], [0, 352], [0, 300]],
    block: [[[300, 228], [402, 228], [402, 246], [300, 246]], [[682, 226], [762, 226], [762, 242], [682, 242]]],
    over: [{ p: [[300, 205], [402, 205], [402, 246], [300, 246]], base: 246 }, { p: [[682, 205], [762, 205], [762, 242], [682, 242]], base: 242 }],
    go: [{ c: [968, 302, 26], to: 'a3hall', at: [560, 335], face: 90 }, { b: [0, 440, 1000, 600], to: 'a3kitchen', at: [545, 420], face: 90 }] },
  /* apartment 2: the four night pictures, cut from your sheet */
  a2entry: { yaw: 0, amb: [.20, .23, .34], box: [-1.9, 1.65, 7.0], lights: [{ u: 450, v: 4, fv: 400, c: [140, 170, 235], k: .7, r: 2.4 }, { u: 900, v: 60, fv: 700, c: [110, 145, 225], k: .6, r: 2.6 }], apt: 2, tint: '18,28,70', vx: 495, vy: 185, k: .80,
    walk: [[245, 352], [615, 352], [600, 450], [600, 462], [140, 462], [150, 420]], block: [[[275, 345], [365, 345], [365, 385], [275, 385]]],
    over: [{ p: [[275, 285], [365, 285], [365, 385], [275, 385]], base: 385 }, { p: [[600, 275], [715, 275], [715, 462], [600, 462]], base: 458 }],
    go: [{ c: [195, 425, 38], to: 'a2bath', at: [400, 540], face: 90 }, { b: [250, 560, 600, 700], to: 'a2room', at: [690, 372], face: 180 },
         { b: [430, 346, 560, 362], door: true, to: 'out' }] },
  a2bath: { yaw: 270, amb: [.20, .23, .34], box: [-.75, 1.6, 5.6], lights: [{ u: 780, v: 40, fv: 560, c: [110, 145, 225], k: .9, r: 2.6 }], apt: 2, tint: '18,28,70', tile: true, vx: 390, vy: 145, k: .87,
    walk: [[265, 375], [505, 375], [505, 418], [548, 418], [548, 462], [150, 462], [150, 450], [268, 450]], block: [],
    over: [{ p: [[255, 258], [507, 258], [507, 372], [255, 372]], base: 372 }, { p: [[500, 225], [642, 225], [642, 420], [500, 420]], base: 420 },
           { p: [[548, 245], [825, 245], [825, 462], [548, 462]], base: 462 }, { p: [[185, 338], [268, 338], [268, 448], [185, 448]], base: 448 }],
    tub: [[275, 300], [490, 300], [490, 330], [275, 330]], tubX: [270, 495], tubIn: 315, tubOut: 395,
    go: [{ b: [150, 560, 560, 700], to: 'a2entry', at: [265, 420], face: 0 }] },
  a2kitchen: { yaw: 90, amb: [.20, .23, .34], box: [-1.3, 1.3, 6.9], lights: [{ u: 425, v: 180, fv: 330, c: [130, 165, 240], k: 1.5, r: 4.5 }], apt: 2, tint: '18,28,70', tile: true, vx: 415, vy: 189, k: .94,
    walk: [[300, 335], [530, 335], [650, 428], [690, 462], [245, 462], [245, 380], [275, 350]], block: [[[485, 330], [548, 330], [548, 364], [485, 364]]],
    over: [{ p: [[138, 355], [244, 355], [244, 462], [138, 462]], base: 462 }, { p: [[485, 305], [548, 305], [548, 364], [485, 364]], base: 364 }],
    go: [{ b: [245, 560, 690, 700], to: 'a2room', at: [400, 540], face: 90 }] },
  a2room: { yaw: 270, amb: [.20, .23, .34], box: [-2.2, 2.1, 9.9], lights: [{ u: 378, v: 180, fv: 292, c: [130, 165, 240], k: 1.5, r: 6 }], apt: 2, tint: '18,28,70', vx: 410, vy: 151, k: .66,
    walk: [[200, 295], [610, 295], [710, 345], [800, 385], [825, 420], [825, 462], [0, 462], [0, 345]],
    block: [[[150, 285], [242, 285], [242, 302], [150, 302]], [[538, 290], [610, 290], [610, 313], [538, 313]]],
    over: [{ p: [[150, 250], [242, 250], [242, 302], [150, 302]], base: 302 }, { p: [[538, 248], [610, 248], [610, 313], [538, 313]], base: 313 }],
    go: [{ c: [775, 385, 32], to: 'a2entry', at: [430, 440], face: 90 }, { b: [0, 560, 700, 700], to: 'a2kitchen', at: [450, 540], face: 90 }] } };
for (const [k, R] of Object.entries(RE_ROOMS)) { const H = (RE_ART[k] || RE_ART[k + '_night'] || { h: 941 }).h; R.H = H; R.walk = R.walk.map(([x, y]) => [x, y >= H - 8 ? H + 2000 : y]);
  for (const g of R.go) if (g.b && g.b[1] > H) g.bottom = true; }
/* how far past the bottom of the picture (toward the camera) he walks before the camera cuts: per room, in picture rows */
const reExit = () => Math.max(0, +(S.reRmExit ?? 95));
const RE = { on: false, room: 'entry', X: 0, Z: 0, dir: 0, t: 0, walk: false, img: {}, keys: new Set(), cool: 0, fade: 0, show: false, map: false, inTub: false };
const RE_F = 941;
/* apartment 3's light: night, storm or day, following the game (storm weather, daylight); 'Dark' only when picked by hand (the dark pictures are his shadow layer) */
function reVar() { const set = S.re3Light || 'Follow the game'; if (set !== 'Follow the game') return set.toLowerCase();
  try { if (typeof WX !== 'undefined' && (WX.storm || 0) > .45) return 'storm'; if (typeof SKY !== 'undefined' && SKY.day > .45) return 'day'; } catch (e) {} return 'night'; }
const reArt = (room) => RE_ROOMS[room] && RE_ROOMS[room].vars ? room + '_' + reVar() : room;   /* the paintings' focal length in picture pixels (only sets how deep the rooms feel) */
const reImg = (k) => { if (RE.img[k]) return RE.img[k]; const im = new Image(); im.src = RE_ART[k].src; return RE.img[k] = im; };
/* picture ↔ floor: s = picture pixels per metre at row v; Z metres from the camera, X metres to the right */
const reS = (R, v) => R.k * (v - R.vy);
const reToFloor = (R, u, v) => { const s = reS(R, v); return [(u - R.vx) / s, RE_F / s]; };
const reToPic = (R, X, Z) => { const s = RE_F / Z; return [R.vx + X * s, R.vy + s / R.k, s]; };
const reIn = (P, u, v) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) c = !c; } return c; };
const reOK = (R, u, v) => RE.inTub ? reIn(R.tub, u, v) : reIn(R.walk, u, v) && !R.block.some(B => reIn(B, u, v));
function rePlace(room, at, face) { const R = RE_ROOMS[room]; RE.room = room; reRoomLoad(room); if (at && R.H && at[1] > R.H) at = [at[0], Math.min(at[1], R.H + Math.max(0, reExit() - 25))]; [RE.X, RE.Z] = reToFloor(R, at[0], at[1]); RE.dir = (face ?? 90) * Math.PI / 180; RE.inTub = false; RE.cool = .6; }
/* ---------- the overlay ---------- */
function reCanvas() { let c = document.getElementById('reCv'); if (c) return c; c = document.createElement('canvas'); c.id = 'reCv'; c.width = 1672; c.height = 941;
  c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;image-rendering:pixelated;z-index:30;display:none'; document.body.appendChild(c); return c; }
/* DEV controls (and the other panels) stay on top of the apartment, so its sliders can be moved while walking */
function rePanelsUp(on) { try { if (!document.getElementById('reCss')) { const st = document.createElement('style'); st.id = 'reCss'; st.textContent = 'body.re-on #ui > *:not(.re-keep){display:none!important}'; document.head.appendChild(st); }
    if (UI.dev) UI.dev.classList.add('re-keep'); document.body.classList.toggle('re-on', !!on); } catch (e) {} try { let n = UI.dev; while (n && n.parentElement && n.parentElement !== document.body) n = n.parentElement; if (n) { n.style.zIndex = on ? '40' : ''; } } catch (e) {} }
function reEnter(room, at, face) { const c = reCanvas(); c.style.display = 'block'; rePanelsUp(true); RE.on = true; RE.keys.clear(); RE.map = false;
  rePlace(room || 'entry', at || [1320, 850], face ?? -90); RE.fade = 1; for (const k of Object.keys(RE_ROOMS)) { if (RE_ROOMS[k].vars) for (const v of ['night', 'storm', 'day', 'dark']) reImg(k + '_' + v); else reImg(k); }
  RE.last = performance.now(); requestAnimationFrame(reLoop);
  say('HOME · arrows / WASD walk · Shift run · E use · / scene editor · Space jump · C punch · T kick · V sit · M plan · G show the floor · Esc out the front door', 4); }
function reLeave() { RE.on = false; const c = reCanvas(); c.style.display = 'none'; rePanelsUp(false); RE.keys.clear(); const m = FOOT.me;
  if (m && typeof HM !== 'undefined' && HM.on) { m.x = HMX(5.1); m.z = HMZ(1.6); m.hy = HMY(3); HM.ref = m.hy; m.dir = 0; FOOT.cy = null; }
  RE.outCool = 2; if (typeof SET !== 'undefined') SET.cool = 2; say('The landing', 1.2); }
/* ---------- walking ---------- */
function reStep(dt) { const R = RE_ROOMS[RE.room], K = RE.keys, gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p);
  const ax = (gp ? (Math.abs(gp.axes[0]) > .2 ? gp.axes[0] : 0) : 0) + (typeof JOY !== 'undefined' && Math.abs(JOY.x) > .15 ? JOY.x : 0), ay = (gp ? (Math.abs(gp.axes[1]) > .2 ? gp.axes[1] : 0) : 0) + (typeof JOY !== 'undefined' && Math.abs(JOY.y) > .15 ? JOY.y : 0);
  let fwd = (K.has('ArrowUp') || K.has('KeyW') ? 1 : 0) - (K.has('ArrowDown') || K.has('KeyS') ? 1 : 0) - ay, turn = (K.has('ArrowRight') || K.has('KeyD') ? 1 : 0) - (K.has('ArrowLeft') || K.has('KeyA') ? 1 : 0) + ax;
  const run = K.has('ShiftLeft') || K.has('ShiftRight') || (gp && (S.playerMode ? (gp.buttons[7] && gp.buttons[7].value > .3) : (gp.buttons[0] && gp.buttons[0].pressed && !(gp.buttons[6] && gp.buttons[6].pressed)))) || (typeof JOY !== 'undefined' && Math.hypot(JOY.x, JOY.y) > .97), sp = (run ? 2.6 : 1.25) * (+(S.reSpeed ?? 100)) / 100;
  let mx = 0, mz = 0;
  if (S.reTankOld === true) { RE.dir -= turn * dt * 2.6; if (fwd) { mx = Math.cos(RE.dir) * fwd; mz = Math.sin(RE.dir) * fwd; } }
  else { mx = turn; mz = fwd; const sig = [K.has('ArrowUp') || K.has('KeyW'), K.has('ArrowDown') || K.has('KeyS'), K.has('ArrowLeft') || K.has('KeyA'), K.has('ArrowRight') || K.has('KeyD'), Math.round(Math.atan2(ay, ax) / (Math.PI / 4)) * (Math.hypot(ax, ay) > .3 ? 1 : 0), Math.hypot(ax, ay) > .3].join(); RE.sig = sig;
    /* after a camera cut, holding the same keys keeps him going the way he was going; let go and push again and it's this camera's directions */
    if (RE.lock && RE.lock.sig === sig && (mx || mz)) { mx = Math.cos(RE.lock.th); mz = Math.sin(RE.lock.th); } else RE.lock = null;
    const l = Math.hypot(mx, mz); if (l > .1) { mx /= Math.max(1, l); mz /= Math.max(1, l); const want = Math.atan2(mz, mx); let d = want - RE.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); RE.dir += d * Math.min(1, dt * 12); } }
  RE.walk = Math.hypot(mx, mz) > .05; RE.t += dt * (RE.walk ? (run ? 1.7 : 1) : 1); RE.cool = Math.max(0, RE.cool - dt);
  if (RE.walk) { const k = (S.reTankOld === true && fwd < 0 ? .6 : 1) * sp * dt, tryAt = (X, Z) => { const [u, v] = reToPic(R, X, Z); return v <= R.H + reExit() + 25 && reOK(R, u, v); };
    const nx = RE.X + mx * k, nz = RE.Z + mz * k; if (tryAt(nx, nz)) { RE.X = nx; RE.Z = nz; } else if (tryAt(nx, RE.Z)) RE.X = nx; else if (tryAt(RE.X, nz)) RE.Z = nz; }
  /* doorways */
  const [u, v] = reToPic(R, RE.X, RE.Z); if (RE.cool <= 0 && !RE.inTub) for (const g of R.go) { const hit = g.c ? Math.hypot(u - g.c[0], v - g.c[1]) < g.c[2] : g.bottom ? (u > g.b[0] && u < g.b[2] && v > R.H + reExit()) : (u > g.b[0] && u < g.b[2] && v > g.b[1] && v < g.b[3]);
    if (!hit || (g.door && !RE.use)) continue; if (g.to === 'out') { reLeave(); return; } RE.fade = 1; const goingTh = RE.dir, wasWalking = RE.walk && S.reTankOld !== true, yaw0 = R.yaw; rePlace(g.to, g.at, g.face);
    const R2 = RE_ROOMS[g.to]; { const off = +(S.reRmStart ?? 0); if (off) { const [u2, v2] = reToPic(R2, RE.X, RE.Z), nv = v2 + off; if (reOK(R2, u2, nv)) [RE.X, RE.Z] = reToFloor(R2, u2, nv); } } if (wasWalking && yaw0 != null && R2.yaw != null) { const compass = yaw0 + 90 - goingTh * 180 / Math.PI, th = (R2.yaw + 90 - compass) * Math.PI / 180; RE.dir = th; RE.lock = { sig: RE.sig, th }; } break; }
  if (RE.use) { RE.use = false; if (R.tub) { const tx = R.tubX || [500, 1150], lo = tx[0] + (tx[1] - tx[0]) * .1, hi = tx[1] - (tx[1] - tx[0]) * .1;
      if (RE.inTub) { RE.inTub = false; [RE.X, RE.Z] = reToFloor(R, Math.max(lo, Math.min(hi, u)), R.tubOut || 880); }
      else if (u > tx[0] && u < tx[1] && v < (R.tubOut || 880) + 40) { RE.inTub = true; [RE.X, RE.Z] = reToFloor(R, Math.max(lo, Math.min(hi, u)), R.tubIn || 705); } } } }
/* ---------- looks: saturation and pixel size, for the room and for him ---------- */
function reSat(ctx, w, h, k) { if (Math.abs(k - 1) < .01) return; const d = ctx.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const L = a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114; a[i] = L + (a[i] - L) * k; a[i + 1] = L + (a[i + 1] - L) * k; a[i + 2] = L + (a[i + 2] - L) * k; }
  ctx.putImageData(d, 0, 0); }
/* the room as shown: the painting, re-pixelated and re-saturated only if you move its sliders (made once per change) */
function reRoomImg(room, artKey) { room = artKey || reArt(room); const im = reImg(room), sat = (+(S.reRoomSat ?? 100)) / 100, px = Math.max(1, Math.round(+(S.reRoomPix ?? 1)));
  if (!im.complete || !im.naturalWidth) return null; if (sat === 1 && px === 1) return im; const key = room + '|' + sat + '|' + px;
  RE.looks = RE.looks || {}; if (RE.looks[key]) return RE.looks[key]; const W = im.naturalWidth, H = im.naturalHeight, w = Math.ceil(W / px), h = Math.ceil(H / px);
  const t = document.createElement('canvas'); t.width = w; t.height = h; const tc = t.getContext('2d', { willReadFrequently: true }); tc.imageSmoothingEnabled = px > 1; tc.drawImage(im, 0, 0, w, h); reSat(tc, w, h, sat);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const cc = c.getContext('2d'); cc.imageSmoothingEnabled = false; cc.drawImage(t, 0, 0, w, h, 0, 0, W, H);
  for (const k2 of Object.keys(RE.looks)) if (k2.split('|')[1] !== String(sat) || k2.split('|')[2] !== String(px)) delete RE.looks[k2]; RE.looks[key] = c; return c; }
/* ---------- drawing ---------- */
/* one person in the room: their sprite, light, shadow, and the painting laid back over them where they're behind things */
function reActor(g, c, R, bg, P) {
  /* him: his own sprite, picked for the way he faces this camera, sized by the painting's perspective */
  const [u, v, s] = reToPic(R, P.X, P.Z), m = P.who, img = FPV.img;
  let box = null;
  if (m && img && img.complete) { const h = (+(RE_ROOMS[RE.room].camH ?? 1 / R.k)), keep = CAM.pos;
    const A = Object.assign({}, m, { x: -P.X, z: P.Z, dir: Math.atan2(Math.sin(P.dir), -Math.cos(P.dir)), t: P.t, walk: P.walk, fade: 0 });
    CAM.pos = [0, h, 0]; let uv, hi = null; try { uv = fpsUV(A);
      /* Generation 7 has big frames for the apartments (4x the street sprite): use them when they're loaded */
      if (S.reHiRes !== false && A.g6 !== undefined && A.g6 >= G6_GEN6) { const k = A.g6 - G6_GEN6, im = RE.hi && RE.hi[k]; if (!im) { RE.hi = RE.hi || []; RE.hi[k] = new Image(); RE.hi[k].src = 'rooms/g7hi_' + k + '.webp'; }
        else if (im.complete && im.naturalWidth) { const [fr, fl] = fpsHeroFrame(A, CAM.pos[0] - A.x, CAM.pos[2] - A.z); hi = { im, fr, fl }; }
        if (A.pose != null && !A.walk) { const pi = RE.poseIm || (RE.poseIm = Object.assign(new Image(), { src: 'rooms/g7poses.webp' })); hi = pi.complete && pi.naturalWidth ? { im: pi, fr: A.pose, fl: 1, cols: 6, rows: 3 } : hi; } } } finally { CAM.pos = keep; }
    if (uv && uv[1] !== uv[3]) { const sz = (RE.lift = reLift(R, v), (+(S.reSize ?? 100)) / 100 * reRm('reRmSize') * rePersp(R, v)), H = 44 * FPV.px * s * sz * (+(S.reHimH ?? 100)) / 100 * reRm('reRmHeight'), W = 44 * FPV.px * s * sz * 60 / 88, flip = hi ? hi.fl < 0 : uv[0] > uv[2], u0 = Math.min(uv[0], uv[2]), u1 = Math.max(uv[0], uv[2]);
      const hcols = hi ? hi.cols || 9 : 9, hcw = hi ? hi.im.naturalWidth / hcols : 0, hch = hi ? hi.im.naturalHeight / (hi.rows || 5) : 0, sx = hi ? (hi.fr % hcols) * hcw : u0 * FPS_AW, sy = hi ? Math.floor(hi.fr / hcols) * hch : uv[1] * FPS_AH, sw = hi ? hcw : (u1 - u0) * FPS_AW, sh = hi ? hch : (uv[3] - uv[1]) * FPS_AH; let top = v - RE.lift + 2 * FPV.px * s * sz - H;
      const LT = reLights(R, h), lit = S.reLight !== false && LT.length;
      { const cp = (mc) => { mc.fillStyle = '#000'; mc.beginPath(); mc.ellipse(u, v - RE.lift, W * .32 * (+(S.reShContactW ?? 100)) / 100, Math.max(3, W * .07), 0, 0, 7); mc.fill(); }; cp.contact = true; reReveal(g, R, cp, .35 * (lit ? .6 : 1) * (+(S.reShContact ?? 100)) / 100); }
      const off = RE.off || (RE.off = document.createElement('canvas')); off.width = Math.max(1, Math.ceil(sw)); off.height = Math.max(1, Math.ceil(sh)); const o = off.getContext('2d', { willReadFrequently: true }); o.imageSmoothingEnabled = false;
      o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, off.width, off.height); o.drawImage(hi ? hi.im : img, sx, sy, sw, sh, 0, 0, sw, sh);
      /* stand him on the floor by his actual lowest pixel (the frames have empty rows under the feet) */
      { const dd = o.getImageData(0, 0, off.width, off.height).data; let low = off.height - 1; scan: for (; low > 0; low--) for (let x = 0; x < off.width; x++) if (dd[(low * off.width + x) * 4 + 3] > 40) break scan;
        const gap = (off.height - 1 - low) / off.height; RE.footFrac = gap; top = (v - RE.lift) - H * (1 - gap); } reSat(o, off.width, off.height, (+(S.reHimSat ?? 100)) / 100 * reRm('reRmSat'));
      if (lit) { RE.wNow = W; RE.bounceNow = S.reBounce === 0 ? null : reBounce(u, v - RE.lift, W, H); reShadow(g, R, h, LT, off, sw, sh, sz, flip); reLightHim(o, off.width, off.height, R, LT, flip); }
      const tint = lit ? 0 : (+(S.reTint ?? 35)) / 100; if (tint > 0) { o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(' + (R.tint || '70,40,16') + ',' + tint + ')'; o.fillRect(0, 0, off.width, off.height); o.globalCompositeOperation = 'source-over'; }
      const bp = +(S.reHimPix ?? 0); let src = off, srw = sw, srh = sh;
      if (bp > 0) { /* his pixel size, in picture pixels: smaller than the sprite's own pixels smooths it first, bigger makes it blockier */
        const tw = Math.max(1, Math.round(W / bp)), th = Math.max(1, Math.round(H / bp)), q = RE.off2 || (RE.off2 = document.createElement('canvas')); q.width = tw; q.height = th;
        const qc = q.getContext('2d'); qc.imageSmoothingEnabled = bp < W / sw; qc.clearRect(0, 0, tw, th); qc.drawImage(off, 0, 0, sw, sh, 0, 0, tw, th);
        const d = qc.getImageData(0, 0, tw, th), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0; qc.putImageData(d, 0, 0); src = q; srw = tw; srh = th; }
      g.save(); if (hi && src === off && H < srh) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; }   /* full-detail frames shrink smoothly, keeping her detail */
      if (flip) { g.translate(u, 0); g.scale(-1, 1); g.translate(-u, 0); } g.drawImage(src, 0, 0, srw, srh, u - W / 2, top, W, H); g.restore(); box = [u - W / 2, top, u + W / 2, v - RE.lift]; } }
  /* what stands in front of him, cut from the painting and laid back on top */
  if (box) for (const O of R.over) { if (v >= O.base) continue; const xs = O.p.map(q => q[0]), ys = O.p.map(q => q[1]);
    if (Math.max(...xs) < box[0] || Math.min(...xs) > box[2] || Math.max(...ys) < box[1] || Math.min(...ys) > box[3]) continue;
    g.save(); g.beginPath(); O.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.clip(); g.drawImage(bg, 0, 0, c.width, c.height); g.restore(); }
  return [u, v]; }
function reDraw() { const c = reCanvas(), A0 = RE_ART[RE.map ? 'plan' : reArt(RE.room)]; if (A0 && (c.width !== A0.w || c.height !== A0.h)) { c.width = A0.w; c.height = A0.h; }
  const g = c.getContext('2d'), R = RE_ROOMS[RE.room], bg = reRoomImg(RE.room) || reImg(reArt(RE.room)); g.imageSmoothingEnabled = false;
  if (RE.map) { const p = reImg('plan'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); if (p.complete) g.drawImage(p, 0, 0, c.width, c.height);
    const here = { bed: [270, 430], living: [830, 420], bath: [1370, 300], entry: [1340, 615] }[RE.room]; if (!here) { g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#ccc'; g.font = '40px monospace'; g.fillText('No floor plan for this apartment yet', 260, 470); return; } g.fillStyle = '#e23'; g.beginPath(); g.arc(here[0], here[1] + 60, 14, 0, 7); g.fill(); return; }
  if (!(bg.complete ?? true) || !(bg.naturalWidth ?? bg.width)) { g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); return; }
  g.drawImage(bg, 0, 0, c.width, c.height); reFlashRoom(g, c);
  /* him, and anyone he's called over, far ones first */
  const me = { X: RE.X, Z: RE.Z, dir: RE.dir, t: RE.t, walk: RE.walk, who: FOOT.me }, list = [me].concat((RE.mates || []).filter(q => q.room === RE.room)).sort((p1, p2) => p2.Z - p1.Z);
  const keep = [RE.X, RE.Z, RE.dir, RE.t, RE.walk]; let u = 0, v = 0;
  for (const P of list) { [RE.X, RE.Z] = [P.X, P.Z]; const r = reActor(g, c, R, bg, P); if (P === me) [u, v] = r; }
  [RE.X, RE.Z, RE.dir, RE.t, RE.walk] = keep;
  if (RE.show) { const poly = (P, col) => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.stroke(); };
    for (const L of reLights(R, 1 / R.k)) { g.strokeStyle = 'rgb(' + L.c + ')'; g.lineWidth = 4; g.beginPath(); g.arc(L.u, L.v, 18, 0, 7); g.stroke(); }
    poly(R.walk, '#3f6'); R.block.forEach(B => poly(B, '#f43')); R.over.forEach(O => poly(O.p, '#fc3')); if (R.tub) poly(R.tub, '#3cf');
    g.fillStyle = 'rgba(80,160,255,.6)'; for (const q of R.go) { if (q.c) { g.beginPath(); g.arc(q.c[0], q.c[1], q.c[2], 0, 7); g.fill(); } else g.fillRect(q.b[0], q.b[1], q.b[2] - q.b[0], q.b[3] - q.b[1]); }
    g.strokeStyle = '#f0f'; g.beginPath(); g.moveTo(0, R.vy); g.lineTo(c.width, R.vy); g.stroke(); g.beginPath(); g.arc(R.vx, R.vy, 8, 0, 7); g.stroke();
    for (const vv of [R.vy + 60, c.height * .91, c.height - 6]) { const ss = reS(R, vv); if (ss <= 0) continue; g.fillStyle = 'rgba(255,0,255,.5)'; g.fillRect(R.vx - 4, vv - 1.8 * ss, 8, 1.8 * ss); }
    g.fillStyle = '#fff'; g.font = Math.round(c.height / 40) + "px monospace"; g.fillText(RE.room + '  feet ' + Math.round(u) + ',' + Math.round(v) + '  ' + RE.X.toFixed(2) + ' m, ' + RE.Z.toFixed(2) + ' m deep', 16, 30); }
  if (RE.fade > 0) { g.fillStyle = 'rgba(0,0,0,' + Math.min(1, RE.fade) + ')'; g.fillRect(0, 0, c.width, c.height); } }
function reLoop(ts) { if (!RE.on) return; const dt = Math.min(.05, Math.max(0, (ts - RE.last) / 1000)); RE.last = ts;
  try { reStep(dt); RE.fade = Math.max(0, RE.fade - dt * 2.2); if (RE.on) reDraw(); } catch (e) { console.error(e); } if (RE.on) requestAnimationFrame(reLoop); }
const reStart = () => (S.reApt === 'Apartment 3' ? ['a3hall', [595, 282], -90] : S.reApt === 'Apartment 2' ? ['a2entry', [495, 362], -90] : ['entry', [1320, 850], -90]);
function reWalkNow(apt) { if (apt) setS('reApt', apt, true); if (!DRIVE.foot || !FOOT.me) { try { strGoto(); } catch (e) {} } if (FOOT.me) reEnter(...reStart()); }
/* ---------- hooks: in through his front door; while home, the street game waits ---------- */
{ const fc = footControls; footControls = function (dt) {
    if (RE.on) return;
    RE.outCool = Math.max(0, (RE.outCool || 0) - dt); const m = FOOT.me;
    if (m && S.reHome !== false && !RE.outCool && typeof HM !== 'undefined' && HM.on && m.hy != null && Math.abs(m.hy - HMY(3)) < .3 && m.x - 419 < 4.4 && typeof inHome === 'function' && inHome(m.x, m.z)) { reEnter(...reStart()); return; }
    fc(dt); }; }
addEventListener('keydown', e => { if (!RE.on || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const c = e.code; if (c === 'F12' || (c === 'KeyI' && e.ctrlKey) || c === 'Tab') return; if (c === 'Backquote') { e.preventDefault(); e.stopImmediatePropagation(); scEditor(); return; } if (c === 'BracketRight') { e.preventDefault(); e.stopImmediatePropagation(); scCtlNext(); return; }   /* Tab still opens and shuts DEV controls */
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; RE.keys.add(c);
  if (/^Digit[0-9]$/.test(c)) { reCall(+c.slice(5), e.shiftKey); return; }
  if (['KeyV', 'Space', 'KeyC', 'KeyT', 'KeyY', 'KeyP'].includes(c) && heroKey(c)) return;   /* his moves; E / Enter use doors */
  if (c === 'Slash') { scEditor(); return; }   /* / : the scene editor */
  if (c === 'KeyE' || c === 'Enter') RE.use = true; else if (c === 'KeyM') RE.map = !RE.map; else if (c === 'KeyG') RE.show = !RE.show; else if (c === 'Escape') reLeave(); }, true);
addEventListener('keyup', e => { if (!RE.on) return; RE.keys.delete(e.code); e.stopImmediatePropagation(); }, true);
addEventListener('blur', () => RE.keys.clear());
/* ---------- footsteps and floorboards ----------
   Made on the spot, no recordings: each step is a soft heel thud plus a little scuff, on wood (or a harder click on the
   bathroom tile); now and then a board answers with a creak, a slow wooden groan with a few hard 'ticks' in it.
   Settings: footsteps volume, creaks volume, and how often a board creaks. */
function reTone(C, dest, t0, f0, f1, dur, q, vol, type) { const o = C.createOscillator(); o.type = type || 'sawtooth'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f0 * 3; bp.Q.value = q; const g = C.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * .15);
  g.gain.setValueAtTime(vol, t0 + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(bp).connect(g).connect(dest); o.start(t0); o.stop(t0 + dur + .05); return o; }
function reNoiseHit(C, dest, t0, type, f, q, vol, dur) { const s = C.createBufferSource(); s.buffer = AU.noiseBuf; const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = C.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); s.connect(fl).connect(g).connect(dest); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + .02); }
function reStepSound(run, depth) { const C = AU.ctx; if (!C || !AU.noiseBuf) return; const t0 = C.currentTime + .005, tile = !!RE_ROOMS[RE.room].tile && !RE.inTub, wet = RE.inTub;
  const vol = (+(S.reStepVol ?? 70)) / 100 * (S.vol ?? 100) / 100 * Math.max(.45, Math.min(1.1, 3 / depth)); if (vol < .01) return;
  const out = C.createGain(); out.gain.value = vol; out.connect(AU.out || C.destination);
  if (wet) { reNoiseHit(C, out, t0, 'bandpass', 1400, 1.2, .5, .12); reNoiseHit(C, out, t0 + .04, 'highpass', 3000, .7, .25, .09); return; }
  /* the heel: a low knock on boards (higher and sharper on tile) */
  const k = C.createOscillator(); k.type = 'sine'; k.frequency.setValueAtTime(tile ? 230 : 120 + Math.random() * 25, t0); k.frequency.exponentialRampToValueAtTime(tile ? 140 : 60, t0 + .09);
  const kg = C.createGain(); kg.gain.setValueAtTime(run ? .9 : .65, t0); kg.gain.exponentialRampToValueAtTime(.001, t0 + (tile ? .07 : .13)); k.connect(kg).connect(out); k.start(t0); k.stop(t0 + .15);
  reNoiseHit(C, out, t0, 'bandpass', tile ? 3200 : 1500 + Math.random() * 500, tile ? 3 : 1.4, tile ? .55 : .35, tile ? .045 : .06);       // the click of the heel
  reNoiseHit(C, out, t0 + .06, 'bandpass', 2400, .9, run ? .16 : .1, .1);                                                               // the sole rolling off: a scuff
  /* a board answers */
  if (!tile && Math.random() < (+(S.reCreakOften ?? 22)) / 100 * (run ? 1.4 : 1)) reCreak(t0 + .03 + Math.random() * .12, depth); }
function reCreak(t0, depth) { const C = AU.ctx; if (!C) return; const vol = (+(S.reCreakVol ?? 70)) / 100 * (S.vol ?? 100) / 100 * Math.max(.5, Math.min(1.1, 3 / (depth || 3))); if (vol < .01) return;
  const out = C.createGain(); out.gain.value = vol; out.connect(AU.out || C.destination);
  const f = 70 + Math.random() * 90, dur = .25 + Math.random() * .55, up = Math.random() < .5;
  /* a groan: a buzzy tone through a narrow wooden resonance, bending slowly */
  reTone(C, out, t0, f, f * (up ? 1.35 : .7), dur, 9 + Math.random() * 8, .09, 'sawtooth');
  reTone(C, out, t0 + .01, f * 2.02, f * 2.02 * (up ? 1.3 : .75), dur * .8, 14, .035, 'square');
  /* and the stick-slip ticks of the board rubbing its nail */
  const n = 3 + Math.floor(Math.random() * 7); for (let i = 0; i < n; i++) reNoiseHit(C, out, t0 + dur * (i / n) + Math.random() * .02, 'bandpass', 900 + Math.random() * 900, 6, .07 + Math.random() * .06, .025); }
/* step timing follows his walk: two steps per walk cycle */
{ const st = reStep; reStep = function (dt) { const was = Math.floor(RE.t * 3.5); st(dt); if (!RE.on) return;
    if (!AU.ctx) { try { audioStart(); } catch (e) {} } if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume();
    const now = Math.floor(RE.t * 3.5); if (RE.walk && now !== was) { const run = RE.keys.has('ShiftLeft') || RE.keys.has('ShiftRight'); reStepSound(run, RE.Z); }
    /* the old place settles on its own now and then, even standing still */
    RE.settle = (RE.settle ?? 6 + Math.random() * 14) - dt; if (RE.settle <= 0) { RE.settle = 8 + Math.random() * 20; if (!RE_ROOMS[RE.room].tile && AU.ctx) reCreak(AU.ctx.currentTime + .01, 4 + Math.random() * 3); } }; }
/* while he's home the street isn't drawn behind the paintings (it can't be seen, and the paintings get the whole machine) */
{ const rd = render; render = function () { if (RE.on) return; return rd.apply(this, arguments); }; }

/* ---------- this room's own sliders: his size, the light, the shadow and how dark he is, kept separately for every room ---------- */
const RE_RM_KEYS = { reRmNearDark: 100, reRmLiftFar: 0, reRmLiftNear: 0, reRmFar: 100, reRmNear: 100, reRmExit: 95, reRmSize: 100, reRmHeight: 100, reRmLight: 100, reRmAmb: 100, reRmRim: 100, reRmShadow: 100, reRmSat: 100, reRmStart: 0 };
const RE_NAMES = { a3hall: 'Apartment 3 · hallway', a3bath: 'Apartment 3 · bathroom', a3kitchen: 'Apartment 3 · kitchen', a3room: 'Apartment 3 · empty room', entry: 'Apartment 1 · entry', living: 'Apartment 1 · living room', bed: 'Apartment 1 · bedroom', bath: 'Apartment 1 · bathroom', a2entry: 'Apartment 2 · hallway', a2bath: 'Apartment 2 · bathroom', a2kitchen: 'Apartment 2 · kitchen', a2room: 'Apartment 2 · empty room' };
function reRoomLoad(room) { const all = S.reRoomVals || {}, v = all[room] || {}; for (const [k, d] of Object.entries(RE_RM_KEYS)) setS(k, v[k] ?? d, true);
  try { const t = document.getElementById('reRoomTag'); if (t) t.textContent = 'THIS ROOM sliders are set for: ' + (RE_NAMES[room] || room); } catch (e) {} }
UI.onChange.push((k, v) => { if (!(k in RE_RM_KEYS) || !RE.room) return; const all = Object.assign({}, S.reRoomVals || {}); all[RE.room] = Object.assign({}, all[RE.room] || {}, { [k]: v }); setS('reRoomVals', all, true); });
const reRm = (k) => (+(S[k] ?? RE_RM_KEYS[k])) / 100;

/* ---------- light on him: lamps and windows placed where they are in each painting ----------
   Each light is a point in the room: where it is in the picture (u, v) and the floor row right under it (fv), which gives its
   depth, height and side. From where he stands each light either lights his front (it's between him and the camera), or
   rims his edges from behind (it's past him: backlit, like standing against a window), or tops his head (a lamp overhead).
   His shadow is cast away from the strongest light: along the floor, and up onto the side or back wall when it reaches them. */
function reLights(R, h) { const vr = reVar(), list = R.lightsV ? R.lightsV.map(L => Object.assign({}, L, { c: L.cv[vr], k: L.kv[vr] })) : (R.lights || []); return list.filter(L => L.k > 0).map(L => { const s = R.k * (L.fv - R.vy), Z = RE_F / s; return Object.assign({ X: (L.u - R.vx) / s, Y: (L.fv - L.v) / s, Z }, L); }); }
const rePic3 = (R, h, X, Y, Z) => { const s = RE_F / Math.max(.05, Z); return [R.vx + X * s, R.vy + (h - Y) * s, s]; };
function reLightAt(L, X, Y, Z) { const d = Math.hypot(L.X - X, L.Y - Y, L.Z - Z); return L.k / (1 + (d * d) / (L.r * L.r)) * reRm('reRmLight') * (+(S.reLightK ?? 100)) / 100; }
function reLightHim(o, w, hh, R, LT, flip) {
  const X = RE.X, Z = RE.Z, Y = 1.1, amb = (R.ambV ? R.ambV[reVar()] : R.amb || [.35, .33, .33]).map(a => a * reRm('reRmAmb') * (+(S.reAmbK ?? 100)) / 100);
  let fill = amb.slice(); const rims = [];
  for (const L of LT) { const I = reLightAt(L, X, Y, Z); if (I < .02) continue; const dx = L.X - X, dy = L.Y - Y, dz = L.Z - Z, d = Math.hypot(dx, dy, dz) || 1;
    const behind = dz / d, over = dy / d, front = Math.max(0, -behind * .85 + .2) * (1 - Math.max(0, over - .6));
    for (let i = 0; i < 3; i++) fill[i] += L.c[i] / 255 * I * front * .9 * (1 - Math.min(.7, Math.abs(dx) / d * .8));   /* light from the side lights his edge more than his face */
    const side = Math.abs(dx) / d, rimK = I * (Math.max(0, behind) * 1.3 + Math.max(0, over - .55) * 1.2 + Math.max(0, side - .45) * 1.5) * (+(S.reRimK ?? 100)) / 100 * reRm('reRmRim');   /* from behind, from above, and hard from the side */
    if (rimK > .04) { let sx = dx * (flip ? -1 : 1), sy = Math.min(-dy, -.25 * Math.hypot(dx, dy) - .05); if (over > .8) { sx = 0; sy = -1; } const l = Math.hypot(sx, sy) || 1;   /* an edge light never comes up from under his feet */ rims.push({ c: L.c, k: Math.min(1, rimK), sx: sx / l, sy: sy / l }); } }
  /* light bounced off the painting itself: the bright floor around his feet and the bright walls either side of him */
  const BB = RE.bounceNow; if (BB) { const kb = (+(S.reBounce ?? 100)) / 100 * reRm('reRmLight');
    for (let i = 0; i < 3; i++) fill[i] += BB.floor[i] * .55 * kb;
    for (const [sideC, sgn] of [[BB.left, -1], [BB.right, 1]]) { const lum = (sideC[0] * .3 + sideC[1] * .59 + sideC[2] * .11); if (lum * kb > .12) rims.push({ c: sideC.map(x => Math.round(Math.min(1, x * 1.6) * 255)), k: Math.min(.8, (lum - .08) * 1.6 * kb), sx: sgn * (flip ? -1 : 1), sy: -.15 }); } }
  /* darker the nearer he comes to the camera (out of the room's light, toward the lens) */
  { const nd = (+(S.reNearDark ?? 0)) / 100 * reRm('reRmNearDark'); if (nd > 0) { const vv = reToPic(R, RE.X, RE.Z)[1], back = Math.min(...R.walk.map(q => q[1])), H0 = R.H || 941;
      const t = Math.max(0, Math.min(1.6, (vv - back) / Math.max(1, H0 - back))), k = Math.max(0, 1 - nd * Math.min(1, t / 1.25)); for (let i = 0; i < 3; i++) fill[i] *= k; } }
  /* dim him to the room's light: multiply, keeping his own outline */
  const base = RE.base || (RE.base = document.createElement('canvas')); base.width = w; base.height = hh; const b = base.getContext('2d'); b.clearRect(0, 0, w, hh); b.drawImage(o.canvas, 0, 0);
  const cl = (x) => Math.round(Math.max(0, Math.min(1, x)) * 255);
  o.globalCompositeOperation = 'multiply'; o.fillStyle = 'rgb(' + cl(fill[0]) + ',' + cl(fill[1]) + ',' + cl(fill[2]) + ')'; o.fillRect(0, 0, w, hh);
  const over1 = Math.max(fill[0], fill[1], fill[2]) - 1; if (over1 > 0) { o.globalCompositeOperation = 'lighter'; o.globalAlpha = Math.min(1, over1); o.drawImage(base, 0, 0); o.globalAlpha = 1; }
  o.globalCompositeOperation = 'destination-in'; o.drawImage(base, 0, 0); o.globalCompositeOperation = 'source-over';
  /* rims: the edge of him on the light's side, in the light's colour */
  for (const r of rims.sort((a, b2) => b2.k - a.k).slice(0, 3)) { const m = RE.mask || (RE.mask = document.createElement('canvas')); m.width = w; m.height = hh; const mc = m.getContext('2d');
    mc.clearRect(0, 0, w, hh); mc.drawImage(base, 0, 0); mc.globalCompositeOperation = 'destination-out';
    const t = Math.max(1, Math.round(w / 70 * (+(S.reRimW ?? 100)) / 100));   /* edge thickness: thin by default, the slider widens it */ mc.drawImage(base, -Math.round(r.sx * t), -Math.round(r.sy * t)); if (t > 1) mc.drawImage(base, -Math.round(r.sx * t / 2), -Math.round(r.sy * t / 2));   /* keeps the edge on the light's side */
    mc.globalCompositeOperation = 'source-in'; mc.fillStyle = 'rgb(' + r.c.join(',') + ')'; mc.fillRect(0, 0, w, hh); mc.globalCompositeOperation = 'source-over';
    o.globalCompositeOperation = 'lighter'; o.globalAlpha = r.k; o.drawImage(m, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; } }
/* his shadow, cast from the strongest light: each slice of him is thrown along the ray from the light, to the floor or a wall */
function reShadow(g, R, h, LT, off, sw, sh, sz, flip) { if (!R.box) return; const X = RE.X, Z = RE.Z; let best = null, bI = 0;
  for (const L of LT) { const I = reLightAt(L, X, 1, Z); if (I > bI) { bI = I; best = L; } } if (!best || bI < .05) return;
  const alpha = Math.min(.75, bI * .55) * reRm('reRmShadow') * (+(S.reShadowK ?? 100)) / 100; if (alpha < .02) return;
  const [XL, XR, ZB] = R.box, Lp = [best.X, best.Y, best.Z], card = 44 * FPV.px * sz * (+(S.reHimH ?? 100)) / 100 * reRm('reRmHeight'), yb = 0, gapF = RE.footFrac || 0, card2 = card * (1 - gapF), sh2 = sh * (1 - gapF), cw = 44 * FPV.px * sz * 60 / 88, N = 10;
  /* where the shadow of a point of him lands: on the floor, running away from the light (toward the camera for a window
     behind him), never longer than LMAX; it climbs a side wall only if it reaches one, and never lands on the wall the light
     itself is on (so standing right at the window the shadow stays on the floor at his feet, reaching back toward the camera) */
  const LMAX = 3.2 * (+(S.reShLen ?? 100)) / 100, hx = X - Lp[0], hz = Z - Lp[2], hl = Math.hypot(hx, hz) || 1, ux = hx / hl, uz = hz / hl;
  const onWall = (ax, w) => ax === 0 ? Math.abs(Lp[0] - w) < .5 : Math.abs(Lp[2] - w) < .8 || Lp[2] > w;
  const hit = (y) => { const d = [X - Lp[0], y - Lp[1], Z - Lp[2]]; let q;
      if (d[1] < -1e-4) { const tf = -Lp[1] / d[1]; q = [Lp[0] + d[0] * tf, 0, Lp[2] + d[2] * tf]; }
      const far = !q || Math.hypot(q[0] - X, q[2] - Z) > LMAX * (y / 1.8); if (far) { const L2 = LMAX * Math.min(1, y / 1.8); q = [X + ux * L2, 0, Z + uz * L2]; }
      /* does the floor path from his feet to q run into a side or back wall first? then it goes up that wall */
      for (const [ax, w] of [[0, XL], [0, XR], [2, ZB]]) { if (onWall(ax, w)) continue; const a0 = ax === 0 ? X : Z, a1 = ax === 0 ? q[0] : q[2];
        if ((a0 - w) * (a1 - w) < 0) { const f = (w - a0) / (a1 - a0), wx = X + (q[0] - X) * f, wz = Z + (q[2] - Z) * f, rest = Math.hypot(q[0] - wx, q[2] - wz); q = [ax === 0 ? w : wx, Math.min(2.6, rest), ax === 2 ? w : wz]; break; } }
      return { q, mag: 1 + Math.hypot(q[0] - X, q[2] - Z) / Math.max(.6, hl) * .5 }; };
  const pts = []; for (let i = 0; i <= N; i++) { const y = Math.max(.001, yb + card2 * i / N), r = hit(y); if (!r) { if (i < 2) return; break; } const [pu, pv, ps] = rePic3(R, h, r.q[0], r.q[1], r.q[2]); pts.push([pu, pv - RE.lift, Math.min(cw * ps * Math.min(2.5, r.mag), RE.wNow * 1.6)]); }
  const sil = RE.sil || (RE.sil = document.createElement('canvas')); sil.width = off.width; sil.height = off.height; const sc = sil.getContext('2d');
  sc.clearRect(0, 0, sil.width, sil.height); sc.drawImage(off, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#000'; sc.fillRect(0, 0, sil.width, sil.height); sc.globalCompositeOperation = 'source-over';
  reReveal(g, R, (g) => { g.imageSmoothingEnabled = false;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (Math.abs(b[1] - a[1]) + Math.abs(b[0] - a[0]) > 3000) break; const srcY = sh2 * (1 - (i + 1) / N), srcH = sh2 / N, w = (a[2] + b[2]) / 2;
    /* map the slice's rectangle onto the strip between a (its foot) and b (its top) */
    const ux = w / sw, vx = (a[0] - b[0]) / srcH, vy = (a[1] - b[1]) / srcH;
    g.globalAlpha = Math.max(0, 1 - (+(S.reShFade ?? 40)) / 100 * (i / Math.max(1, pts.length - 2))); g.setTransform(flip ? -ux : ux, 0, vx, vy, b[0] - (flip ? -ux : ux) * sw / 2, b[1]); g.drawImage(sil, 0, srcY, sw, srcH + .5, 0, 0, sw, srcH + .5); }
  g.setTransform(1, 0, 0, 1, 0, 0); }, alpha); }

/* ---------- lightning in the apartments: the painting's own highlights flare up, thunder follows ----------
   A flash doesn't wash the room in a colour: it takes the bright parts already painted (windows, glints on the floor,
   light patches on the walls) and ramps them up, the brightest the most, flickering like a real strike.
   It happens in apartment 3's storm pictures, in any apartment while the game's weather is stormy, or with the button. */
function reHighlights(key) { RE.hl = RE.hl || {}; if (RE.hl[key]) return RE.hl[key]; const im = reImg(key); if (!im.complete || !im.naturalWidth) return null;
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h), a = d.data, L = new Float32Array(w * h); for (let i = 0, j = 0; i < a.length; i += 4, j++) L[j] = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255;
  const sorted = Float32Array.from(L).sort(), thr = sorted[Math.floor(sorted.length * .75)], top = Math.max(thr + .02, sorted[sorted.length - 1]);
  for (let i = 0, j = 0; i < a.length; i += 4, j++) { const k = Math.max(0, (L[j] - thr) / (top - thr)), e = Math.pow(k, 1.3) * 2.6; a[i] = Math.min(255, a[i] * e + 40 * e); a[i + 1] = Math.min(255, a[i + 1] * e + 40 * e); a[i + 2] = Math.min(255, a[i + 2] * e + 70 * e); a[i + 3] = 255; }
  x.putImageData(d, 0, 0); return RE.hl[key] = c; }
const reStormy = (R) => RE.forceBolt || (R && R.vars && reVar() === 'storm') || (S.reStormAll !== false && typeof WX !== 'undefined' && (WX.storm || 0) > .45);
function reBoltNow() { RE.forceBolt = true; RE.bolt = null; setTimeout(() => { RE.forceBolt = false; }, 400); }
{ const dr = reDraw; reDraw = function () { const R = RE_ROOMS[RE.room]; RE.flashNow = 0; const cue = typeof strikeFlash === 'function' ? strikeFlash() : -1; if (cue >= 0 && RE.on && !RE.map && R) { RE.flashNow = cue; if (cue > .8 && (RE.prevSf || 0) < .45) heroThunder(cue); RE.prevSf = cue; return dr(); }   /* a cued strike */
    if (!RE.on || RE.map || !R || !reStormy(R) || (typeof stormDirected === 'function' && stormDirected())) return dr();   /* directing: only cued strikes */ const now = performance.now() / 1000;
    const live = typeof stormSndLive === 'function' && stormSndLive(), sf = live ? stormSndFlash() : -1;
    if (sf >= 0 && !RE.forceBolt && S.reStormFollow !== false) { if (sf > .8 && (RE.prevSf || 0) < .45) heroThunder(sf); RE.prevSf = sf; RE.flashNow = sf; return dr(); }   /* the flash IS the thunder: same brightness, same length */
    const clap = live ? stormSndClap() : 0; if (clap) heroThunder(clap);
    if (clap > 0 || RE.forceBolt && (!RE.bolt || now - RE.bolt.t > 1)) { RE.bolt = { t: now, next: now + 1e9, d: 0, s: clap || 1 }; }
    else if (!live && (!RE.bolt || now > RE.bolt.next)) { RE.bolt = { t: now, next: now + 5 + Math.random() * 11, d: 1 + Math.random() * 3, s: 1 };
      try { const C = AU.ctx; if (C && AU.noiseBuf) { const t0 = C.currentTime + RE.bolt.d * .6, s0 = C.createBufferSource(); s0.buffer = AU.noiseBuf; s0.loop = true; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; const g0 = C.createGain();
        g0.gain.setValueAtTime(.0001, t0); g0.gain.exponentialRampToValueAtTime(.9 * (S.vol ?? 100) / 100, t0 + .15); g0.gain.exponentialRampToValueAtTime(.0001, t0 + 3.5); s0.connect(f).connect(g0).connect(AU.out || C.destination); s0.start(t0); s0.stop(t0 + 3.6); } } catch (e) {} }
    const a = now - RE.bolt.t, fl = (a < .07 ? 1 : a < .13 ? .15 : a < .2 ? .75 : a < .55 ? .75 * (1 - (a - .2) / .35) : 0) * (RE.bolt.s ?? 1); RE.flashNow = fl;
    dr(); }; }
/* the flare goes on the room picture before anyone is drawn, so people stand in front of it (dark against the flash) */
function reFlashRoom(g, c) { const fl = RE.flashNow || 0; if (fl <= 0) return; const hl = reHighlights(reArt(RE.room)); if (!hl) return; g.save(); g.globalCompositeOperation = 'lighter';
  g.globalAlpha = Math.min(1, fl * (+(S.re3Bolt ?? 100)) / 100); g.drawImage(hl, 0, 0, c.width, c.height); g.restore(); }
/* the flash catches him too: a cold edge and a little lift */
{ const lh = reLightHim; reLightHim = function (o, w, hh, R, LT, flip) { const f = RE.flashNow || 0; if (f > .05) LT = LT.concat(reLights(R, 1 / R.k).slice(0, 2).map(L => Object.assign({}, L, { c: [205, 210, 255], k: L.k * 1.8 * f, r: L.r * 1.5 }))); return lh(o, w, hh, R, LT, flip); }; }

/* ---------- shadows reveal the dark picture ----------
   Where a room has its dark version (apartment 3), his shadow is a mask: inside it you see that same room with the light
   gone (no glint on the wood, no moonlight on the wall), instead of a grey patch. Rooms without one get a soft dark shadow. */
function reReveal(g, R, paint, alpha) { if (alpha < .01) return; const c = g.canvas, m = RE.rv || (RE.rv = document.createElement('canvas'));
  if (m.width !== c.width || m.height !== c.height) { m.width = c.width; m.height = c.height; } const mc = m.getContext('2d'); mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, m.width, m.height);
  mc.save(); paint(mc); mc.restore(); mc.setTransform(1, 0, 0, 1, 0, 0);
  const bl = (+(S.reShBlur ?? 6)) * (paint.contact ? (+(S.reShContactBlur ?? 100)) / 100 : 1); if (bl > .4) reBlur(m, mc, bl);
  const dark = R.vars && reVar() !== 'dark' && S.reRevealDark !== false ? reRoomImg(RE.room, RE.room + '_dark') : null;
  mc.globalCompositeOperation = 'source-in';
  if (dark) mc.drawImage(dark, 0, 0, c.width, c.height); else { mc.fillStyle = '#000'; mc.fillRect(0, 0, m.width, m.height); }
  mc.globalCompositeOperation = 'source-over'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, dark ? alpha * 1.35 : alpha); g.drawImage(m, 0, 0); g.restore(); }

/* perspective sizing: his size when his feet are on the far wall's floor line, and when they reach the bottom edge of the
   picture; in between it blends by where his feet are, and keeps going past the bottom as he nears the camera */
function rePersp(R, v) { const back = Math.min(...R.walk.map(q => q[1])), H = R.H || 941, t = Math.max(0, (v - back) / Math.max(1, H - back));
  const f = reRm('reRmFar'), n = reRm('reRmNear'); return Math.max(.05, f + (n - f) * t); }

/* lifting him in the frame: how many picture rows higher (+) or lower (−) his feet sit, at the far wall and at the front
   edge, blended by where he stands, so his feet can be made to touch the painted floor all the way across the room */
function reLift(R, v) { const back = Math.min(...R.walk.map(q => q[1])), H = R.H || 941, t = Math.max(0, (v - back) / Math.max(1, H - back));
  const f = +(S.reRmLiftFar ?? 0), n = +(S.reRmLiftNear ?? 0); return f + (n - f) * t; }

/* ---------- bounce light: read the painting's own brightness around him ----------
   A small copy of the room picture is kept; each frame the floor just around his feet and the wall/space to his left and
   right are averaged. Bright floor (a glint, a pool of window light) lifts his colour from below; a bright patch beside him
   puts a soft edge of its colour on that side. So walking through a patch of light on the floor lights him up. */
function reLum(key) { RE.lum = RE.lum || {}; if (RE.lum[key]) return RE.lum[key]; const im = reImg(key); if (!im.complete || !im.naturalWidth) return null;
  const w = 128, h = Math.max(8, Math.round(128 * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, w, h); return RE.lum[key] = { w, h, d: x.getImageData(0, 0, w, h).data, sx: w / im.naturalWidth, sy: h / im.naturalHeight }; }
function reAvg(L, x0, y0, x1, y1) { const a = [0, 0, 0]; let n = 0; const X0 = Math.max(0, Math.floor(x0 * L.sx)), X1 = Math.min(L.w - 1, Math.ceil(x1 * L.sx)), Y0 = Math.max(0, Math.floor(y0 * L.sy)), Y1 = Math.min(L.h - 1, Math.ceil(y1 * L.sy));
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = (y * L.w + x) * 4; a[0] += L.d[i]; a[1] += L.d[i + 1]; a[2] += L.d[i + 2]; n++; }
  return n ? a.map(v => v / n / 255) : [0, 0, 0]; }
function reBounce(u, v, W, H) { const L = reLum(reArt(RE.room)); if (!L) return null; const ih = L.h / L.sy;
  const fv = Math.min(ih - 2, v); return { floor: reAvg(L, u - W * .7, fv - H * .03, u + W * .7, Math.min(ih - 1, fv + H * .06)),
    left: reAvg(L, u - W * 1.6, v - H * .9, u - W * .55, v - H * .2), right: reAvg(L, u + W * .55, v - H * .9, u + W * 1.6, v - H * .2) }; }

/* soften a shadow mask: the canvas blur filter where the browser has it, otherwise shrink-and-grow (works everywhere) */
function reBlur(m, mc, px) { try { if (typeof mc.filter === 'string' && S.reShBlurSafe !== true) { const t = RE.blt || (RE.blt = document.createElement('canvas')); t.width = m.width; t.height = m.height; const tc = t.getContext('2d');
      tc.clearRect(0, 0, t.width, t.height); tc.drawImage(m, 0, 0); mc.clearRect(0, 0, m.width, m.height); mc.filter = 'blur(' + px + 'px)'; mc.drawImage(t, 0, 0); mc.filter = 'none'; if (mc.filter === 'none') return; } } catch (e) {}
  const f = Math.max(1.5, px / 1.5), w = Math.max(1, Math.round(m.width / f)), h = Math.max(1, Math.round(m.height / f)), t = RE.blt2 || (RE.blt2 = document.createElement('canvas')); t.width = w; t.height = h; const tc = t.getContext('2d');
  tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = 'high'; tc.clearRect(0, 0, w, h); tc.drawImage(m, 0, 0, w, h); mc.clearRect(0, 0, m.width, m.height); mc.imageSmoothingEnabled = true; mc.imageSmoothingQuality = 'high'; mc.drawImage(t, 0, 0, m.width, m.height); }

/* ---------- calling someone over in the apartment ----------
   The number keys work as on the street: 1 him, 2-7 the first six of Generation 6.
   They appear beside you, in the room you're in, and stay there turned toward you. 0 sends the nearest one home, Shift+0 everyone. */
function reCall(n, shift) { RE.mates = RE.mates || []; const R = RE_ROOMS[RE.room];
  if (n === 0) { if (shift) RE.mates = RE.mates.filter(q => q.room !== RE.room); else { let bi = -1, bd = 1e9; RE.mates.forEach((q, i) => { if (q.room !== RE.room) return; const d = Math.hypot(q.X - RE.X, q.Z - RE.Z); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) RE.mates.splice(bi, 1); }
    say(RE.mates.filter(q => q.room === RE.room).length + ' here with you', 1); return; }
  if (n >= 8) { say('No one on ' + n + ' now', 1); return; }
  const who = n === 1 ? { hero: true, gun: false } : { g6: n - 2 };
  const name = n === 1 ? 'Him' : G6_NAMES[who.g6];
  const k = RE.mates.filter(q => q.room === RE.room).length; let at = null;
  for (const [dx, dz] of [[.8, 0], [-.8, 0], [.6, .7], [-.6, .7], [.6, -.6], [-.6, -.6], [1.4, 0], [-1.4, 0], [0, 1.2]]) { const X = RE.X + dx, Z = RE.Z + dz, [u, v] = reToPic(R, X, Z); if (reOK(R, u, v) && !RE.mates.some(q => q.room === RE.room && Math.hypot(q.X - X, q.Z - Z) < .55)) { at = [X, Z]; break; } }
  if (!at) { say('No room for anyone else here', 1.2); return; }
  RE.mates.push({ room: RE.room, X: at[0], Z: at[1], dir: Math.atan2(RE.Z - at[1], RE.X - at[0]), t: Math.random() * 3, walk: false, who });
  say(name + ' is here', 1.2); }
{ const st = reStep; reStep = function (dt) { st(dt); for (const q of RE.mates || []) { q.t += dt; if (q.room === RE.room) { const want = Math.atan2(RE.Z - q.Z, RE.X - q.X); let d = want - q.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) q.dir += d * Math.min(1, dt * 2); } } }; }
