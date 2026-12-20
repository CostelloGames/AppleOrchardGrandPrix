/* ===== your own driver, in the race: in the cab, every face, thrown out, flying, lying in the dirt =====
   The Deluxe drivers stay exactly as they are (rows 0-20). Your driver is row 21, a row that lives in its own two small textures built from
   the kit: every face the game uses (in the cab crop, the same as the Deluxe faces) and the 20 flying poses (the same sequence as Section 8),
   with your head on each. The rest of the game just asks for row 21. Rebuilt whenever you change your driver. */
const DRV_MY = 21;
function drvMyOn() { return typeof S !== 'undefined' && S.raceMyDriver !== false && !!store.get('myDriver', null) && typeof kitCab === 'function'; }
function drvMyRow() { return drvMyOn() ? DRV_MY : rtSkinOf(true, 0); }
function drvRowC(r) { return r === DRV_MY ? DRV_MY : clamp(r ?? 0, 0, 19); }
/* which kit expression stands in for each Deluxe face number */
const DRV_KX = { 1: 'angry', 2: 'laughing', 3: 'cheering', 5: 'shocked', 6: 'panicked', 8: 'eyes_left', 9: 'eyes_right', 10: 'squint', 11: 'tongue', 12: 'scared_air', 13: 'sad', 14: 'asleep', 19: 'wince', 20: 'shocked',
  41: 'bracing', 42: 'mirror_right', 43: 'mirror_left', 44: 'eyes_right', 45: 'eyes_left', 46: 'shocked', 47: 'laughing', 48: 'cheering', 49: 'panicked', 50: 'shocked', 51: 'bracing', 52: 'angry', 53: 'bracing', 54: 'dazed', 55: 'gulp',
  56: 'smug', 57: 'focus', 58: 'bored', 59: 'losing', 60: 'whiplash', 61: 'wince', 62: 'praying', 63: 'shocked', 64: 'smug', 65: 'panicked', 66: 'gulp', 67: 'dazed', 68: 'smug', 69: 'praying', 70: 'normal',
  71: 'bracing', 72: 'shocked', 73: 'cheering', 74: 'wince', 75: 'smug', 76: 'tongue', 77: 'bracing', 78: 'angry', 79: 'angry', 80: 'focus', 81: 'dazed', 82: 'normal', 83: 'cheering', 84: 'panicked', 85: 'cheering',
  86: 'dazed', 87: 'angry', 88: 'scared_air', 89: 'sad', 90: 'angry', 91: 'smug', 92: 'losing', 93: 'dazed' };
function drvMyCanvases() { const P = myDrv(), key = JSON.stringify(P); if (DRV.myKey === key && DRV.myC1) return true; if (!kitReady() || !drvMyFullReady()) return false;
  /* the faces: 35 columns x 3 bands, the cab crop. Faces 23-37 in the Deluxe sheet are the little whole bodies (lying, rolling): drawn here
     from the kit's own lying and tucked poses, turned the same way */
  const c1 = document.createElement('canvas'); c1.width = 35 * 64; c1.height = 3 * 64; const g = c1.getContext('2d'); g.imageSmoothingEnabled = false;
  for (let f = 0; f < 105; f++) { const x = (f % 35) * 64, y = Math.floor(f / 35) * 64;
    if (f >= 23 && f <= 37) { const body = drvMyBody(P, f >= 30 ? 2 : 7, 'dazed'); g.save(); g.translate(x + 32, y + 40); g.rotate(f >= 30 ? (f - 30) * Math.PI / 4 : -Math.PI / 2); g.drawImage(body, -26, -26, 52, 52); g.restore(); continue; }
    g.drawImage(kitCab(P, DRV_KX[f] || 'normal', 'straight'), x, y); }
  /* the flying bodies: the same 20 poses as Section 8, your head set on each the kit's way */
  const c2 = document.createElement('canvas'); c2.width = 28 * 64; c2.height = 64; const h = c2.getContext('2d'); h.imageSmoothingEnabled = false;
  for (let i = 0; i < 20; i++) h.drawImage(drvMyBody(P, i, KIT_POSES[i][1].suggested_expression || 'scared_air'), i * 64, 0);
  DRV.myC1 = c1; DRV.myC2 = c2; DRV.myKey = key; DRV.myT1 = DRV.myT2 = null;
  /* the colours the game paints sticks and hands with when it draws a body itself: your shirt, trousers and skin, picked off the kit */
  const pick = (img, col, row, x, y) => { const t = document.createElement('canvas'); t.width = t.height = 64; const q = t.getContext('2d'); q.drawImage(img, col * 64, row * 64, 64, 64, 0, 0, 64, 64); const d = q.getImageData(x, y, 1, 1).data; return d[3] > 0 ? [d[0], d[1], d[2]] : null; };
  const I = drvMyFull(); DELUXE_BODY[DRV_MY] = [pick(I.full_shirt, 23, P.shirt, 32, 30) || [200, 40, 40], pick(I.full_pants, 23, P.pants, 29, 46) || [40, 40, 60], pick(I.full_skin, 23, P.tone, 32, 17) || [230, 190, 150]]; return true; }
function drvMyFull() { if (DRV.myFull) return DRV.myFull; const I = {}; for (const k in KIT_FULL) { I[k] = new Image(); I[k].src = KIT_FULL[k]; } return DRV.myFull = I; }
const drvMyFullReady = () => Object.values(drvMyFull()).every(i => i.complete && i.naturalWidth);
function drvMyBody(P, pose, expr) { const I = drvMyFull(), cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const [img, row] of [[I.full_skin, P.tone], [I.full_pants, P.pants], [I.full_shirt, P.shirt], [I.full_shoes, P.shoes]]) g.drawImage(img, pose * 64, row * 64, 64, 64, 0, 0, 64, 64);
  const tr = KIT_POSES[pose][1], head = kitHead(P, expr, tr.view === 'front_right' ? 'front_right' : 'front');
  g.save(); g.translate(tr.destination_pivot[0], tr.destination_pivot[1]); g.rotate(tr.rotation_degrees * Math.PI / 180); g.scale(tr.scale, tr.scale); g.translate(-tr.source_pivot[0], -tr.source_pivot[1]); g.drawImage(head, 0, 0); g.restore(); return cv; }
function drvMyTex(gl, which) { if (!drvMyCanvases()) return null; const k = which === 2 ? 'myT2' : 'myT1'; if (DRV[k]) return DRV[k];
  const t = gl.createTexture(); gl.activeTexture(which === 2 ? gl.TEXTURE10 : gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, which === 2 ? DRV.myC2 : DRV.myC1);
  for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
  gl.activeTexture(gl.TEXTURE0); return DRV[k] = t; }
/* the two setters answer for row 21 from your textures; any other row goes to the Deluxe sheets as before */
{ const d1 = drvDeluxeSet; drvDeluxeSet = function (gl, U, row, face) { if (row !== DRV_MY) return d1(gl, U, row, face); if (!U.uDrvT || S.raceDeluxe === false) return false; const t = drvMyTex(gl, 1); if (!t) return d1(gl, U, rtSkinOf(true, 0), face);
    gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U.uDrvTex, 9); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.uDrvT, 1, Math.floor(face / 35), face % 35, -1); return true; };
  const d2 = drvDeluxe2Set; drvDeluxe2Set = function (gl, U, row, col) { if (row !== DRV_MY) return d2(gl, U, row, col); if (!U.uDrvT || !U.uDrvTex2 || S.raceDeluxe === false) return false; const t = drvMyTex(gl, 2); if (!t) return d2(gl, U, rtSkinOf(true, 0), col);
    gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U.uDrvTex2, 10); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(U.uDrvT, 2, 0, col, 0); return true; }; }
if (typeof DELUXE_BODY !== 'undefined' && !DELUXE_BODY[DRV_MY]) DELUXE_BODY[DRV_MY] = DELUXE_BODY[0].map(c => c.slice());   /* until your colours are picked off the kit */
