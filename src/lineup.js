/* ===== PICK YOUR RACER: the lineup =====
   All twenty drivers stand in a row against a police-lineup wall under spotlights, waiting to be picked. They don't stand still: they glance
   at the one next to them, pull faces, yawn, stick their tongues out. Move along the row (arrows, A/D, the D-pad or the stick, or click one)
   and the whole line slides over; the one you land on steps into the spotlight and gets excited, the one you just passed looks crushed.
   Enter / Space / A picks; Esc / B goes back. The picked racer is S.arcRacer. */
const LU = { on: false, sel: 0, x: 0, t: 0, faces: [], passed: -1, passedT: 0, done: null, cv: null, conf: [] };
/* the Deluxe sheet's faces: 0 neutral, 1 angry, 2 laughing, 3 cheering, 5 shocked, 8 eyes left, 9 eyes right, 10 squint, 11 tongue, 13 sad, 14 asleep, 19 wince */
const LU_IDLE = [0, 0, 0, 8, 9, 8, 9, 10, 11, 2, 14, 19, 5, 1];
function lineupOpen(done) { if (typeof cerImgs === 'function') cerImgs(); LU.on = true; LU.sel = arcRacer(); LU.x = LU.sel; LU.t = 0; LU.done = done; LU.faces = RT_SKINS.map(() => ({ f: 0, until: Math.random() * 2 }));
  let cv = LU.cv; if (!cv) { cv = LU.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9100;cursor:pointer;touch-action:none'; document.body.append(cv);
    cv.addEventListener('pointerdown', e => { if (!LU.on) return; const i = luHit(e.clientX, e.clientY); if (i === -2) luMove(-1); else if (i === -3) luMove(1); else if (i === LU.sel) luPick(); else if (i >= 0) luGo(i); }); }
  cv.style.display = 'block'; if (typeof GM !== 'undefined' && GM.el) GM.el.style.visibility = 'hidden'; LU.last = performance.now(); requestAnimationFrame(luFrame); }
function luClose() { LU.on = false; if (LU.cv) LU.cv.style.display = 'none'; if (typeof GM !== 'undefined' && GM.el) GM.el.style.visibility = ''; }
function luGo(i) { const n = RT_SKINS.length; i = ((i % n) + n) % n; if (i === LU.sel) return; LU.passed = LU.sel; LU.passedT = LU.t; LU.sel = i; LU.hop = LU.t;
  try { auNoiseHit(900 + Math.random() * 300, 3, .06, .12 * sv('vol'), 'bandpass'); } catch (e) { } }
function luMove(d) { luGo(LU.sel + d); }
function luPick() { setS('arcRacer', LU.sel); LU.picked = LU.t; try { auNoiseHit(1500, 1.2, .5, .25 * sv('vol'), 'bandpass'); } catch (e) { }
  for (let i = 0; i < 70; i++) LU.conf.push({ x: .5 + (Math.random() - .5) * .2, y: .45, vx: (Math.random() - .5) * .9, vy: -.4 - Math.random() * .7, c: ['#ffd23a', '#ff4a6a', '#4ac8ff', '#7ef07a', '#fff'][i % 5], r: Math.random() * 6.28 });
  setTimeout(() => { luClose(); const d = LU.done; LU.done = null; if (d) d(LU.sel); }, 900); }
function luBack() { luClose(); const d = LU.done; LU.done = null; if (d) d(null); }
addEventListener('keydown', e => { if (!LU.on) return; const k = e.code; let used = true;
  if (k === 'ArrowLeft' || k === 'KeyA') luMove(-1); else if (k === 'ArrowRight' || k === 'KeyD') luMove(1); else if (k === 'Enter' || k === 'Space' || k === 'NumpadEnter') { if (!LU.picked || LU.t - LU.picked > 1) luPick(); } else if (k === 'Escape' || k === 'Backspace') luBack(); else used = false;
  if (used) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
{ let was = {}, rep = 0; setInterval(() => { if (!LU.on) { was = {}; return; } const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p); if (!gp) return; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0;
  const now = { l: b(14) || ax < -.5, r: b(15) || ax > .5, a: b(0), b: b(1) }; const t = performance.now();
  if (now.l && (!was.l || t > rep)) { luMove(-1); rep = t + (was.l ? 140 : 380); } if (now.r && (!was.r || t > rep)) { luMove(1); rep = t + (was.r ? 140 : 380); }
  if (now.a && !was.a) luPick(); if (now.b && !was.b) luBack(); was = now; }, 50); }
/* where each one stands on screen (the line slides so the picked one is in the middle) */
function luPos(i, W, H) { const n = RT_SKINS.length; let d = i - LU.x; if (d > n / 2) d -= n; if (d < -n / 2) d += n; const gap = Math.min(W / 7.2, H * .2); return { x: W / 2 + d * gap, d, s: Math.max(.5, 1 - Math.abs(d) * .11) }; }
function luHit(mx, my) { const W = innerWidth, H = innerHeight; if (my > H * .84) { if (mx < W * .12) return -2; if (mx > W * .88) return -3; }
  let best = -1, bd = 1e9; for (let i = 0; i < RT_SKINS.length; i++) { const p = luPos(i, W, H); const d = Math.abs(p.x - mx); if (Math.abs(p.d) < 4.2 && d < bd && my > H * .2 && my < H * .8) { bd = d; best = i; } } return best; }
function luFrame(now) { if (!LU.on) return; requestAnimationFrame(luFrame); const dt = Math.min(.05, (now - LU.last) / 1000); LU.last = now; LU.t += dt; const t = LU.t, n = RT_SKINS.length;
  /* the line slides toward the picked one (the short way round) */
  let dd = LU.sel - LU.x; if (dd > n / 2) dd -= n; if (dd < -n / 2) dd += n; LU.x += dd * Math.min(1, dt * 9); LU.x = ((LU.x % n) + n) % n;
  const cv = LU.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  /* the room: a deep blue-black wall with lineup height lines, a stage edge, two sweeping spotlights */
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b0d24'); bg.addColorStop(.7, '#1b1540'); bg.addColorStop(1, '#07060f'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const floorY = H * .74; g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.font = `bold ${Math.round(H * .018)}px ui-monospace,monospace`; g.fillStyle = 'rgba(255,255,255,.18)'; g.textAlign = 'left';
  for (let k = 0; k <= 8; k++) { const y = floorY - k * H * .065; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); if (k % 2 === 0) g.fillText(`${4 + k / 2}'`, 10, y - 4); }
  for (const s of [-1, 1]) { const a = Math.sin(t * .6 + s) * .25, x0 = W / 2 + s * W * .55, gr = g.createLinearGradient(x0, 0, W / 2, floorY); gr.addColorStop(0, 'rgba(255,240,190,.0)'); gr.addColorStop(1, 'rgba(255,240,190,.09)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x0, -10); g.lineTo(W / 2 + a * W - W * .12, floorY + 20); g.lineTo(W / 2 + a * W + W * .12, floorY + 20); g.closePath(); g.fill(); }
  const sp = g.createRadialGradient(W / 2, floorY, 10, W / 2, floorY, W * .18); sp.addColorStop(0, 'rgba(255,230,150,.55)'); sp.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = sp; g.fillRect(0, floorY - H * .5, W, H * .6);
  g.fillStyle = '#05040a'; g.fillRect(0, floorY + H * .01, W, H - floorY);
  /* the title */
  g.save(); g.translate(W / 2, H * .1); const ts = 1 + Math.sin(t * 2.2) * .02; g.scale(ts, ts); g.font = `900 ${Math.round(H * .085)}px Impact, ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = H * .012; g.strokeStyle = '#000'; g.strokeText('PICK YOUR RACER', 0, 0); const tg = g.createLinearGradient(0, -H * .04, 0, H * .04); tg.addColorStop(0, '#fff3a0'); tg.addColorStop(.5, '#ffc21a'); tg.addColorStop(1, '#ff7a1a'); g.fillStyle = tg; g.fillText('PICK YOUR RACER', 0, 0); g.restore();
  /* the drivers, back to front so the middle one is on top */
  const order = [...Array(n).keys()].sort((a, b) => Math.abs(luPos(b, W, H).d) - Math.abs(luPos(a, W, H).d)), base = Math.round(H * .44 / 64) * 64 || 64;
  for (const i of order) { const p = luPos(i, W, H); if (Math.abs(p.d) > 4.6) continue; const F = LU.faces[i], selected = i === LU.sel;
    /* what face: the picked one beams (and cheers when chosen), the one you just passed sulks, the rest fidget and glance toward the picked one */
    let face = F.f, pose = 'stand';
    if (selected) { face = LU.picked ? 3 : (t - (LU.hop || 0) < .5 ? 5 : ((t * 1.3) % 4 < 2.6 ? 2 : 3)); pose = LU.picked ? 'trophy' : ((t * 1.1) % 2 < 1 ? 'waveL' : 'waveR'); }
    else if (i === LU.passed && t - LU.passedT < 1.6) face = 13;
    else { if (t > F.until) { F.f = LU_IDLE[Math.floor(Math.random() * LU_IDLE.length)]; if (F.f === 8 || F.f === 9) F.f = p.d > 0 ? 9 : 8; F.until = t + .8 + Math.random() * 2.4; } face = F.f; }
    const img = typeof cerFig === 'function' && (typeof cerReady !== 'function' || cerReady()) ? cerFig(i, pose, face) : null; const sz = Math.round(base * p.s * (selected ? 1.22 : 1));
    const bob = selected ? Math.abs(Math.sin(t * (LU.picked ? 14 : 5))) * sz * (LU.picked ? .08 : .025) : Math.sin(t * 1.7 + i) * sz * .006, dim = selected ? 1 : Math.max(.35, .85 - Math.abs(p.d) * .12);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(p.x, floorY + sz * .02, sz * .3, sz * .05, 0, 0, 6.28); g.fill();
    if (img) { g.globalAlpha = dim; g.drawImage(img, Math.round(p.x - sz / 2), Math.round(floorY - sz + sz * .03 - bob), sz, sz); g.globalAlpha = 1; }
    /* the number card each one holds up in a lineup */
    if (Math.abs(p.d) < 3.5) { const cw = sz * .34, ch = sz * .12, cx = p.x - cw / 2, cy = floorY + H * .025; g.fillStyle = selected ? '#ffd23a' : 'rgba(255,255,255,.75)'; g.fillRect(cx, cy, cw, ch); g.fillStyle = '#111'; g.font = `900 ${Math.round(ch * .78)}px ui-monospace,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('#' + (i + 1), p.x, cy + ch / 2 + 1); } }
  /* the picked one's card: who they are, their nickname and gag, their truck colours */
  const K = RT_SKINS[LU.sel], C = (typeof COMM_CAST !== 'undefined' && COMM_CAST[K.who]) || null, py = H * .86;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `900 ${Math.round(H * .055)}px Impact, ui-monospace, monospace`; g.lineWidth = H * .008; g.strokeStyle = '#000'; g.strokeText(K.who.toUpperCase(), W / 2, py); g.fillStyle = '#fff'; g.fillText(K.who.toUpperCase(), W / 2, py);
  g.font = `bold ${Math.round(H * .026)}px ui-monospace,monospace`; g.fillStyle = '#ffd23a'; g.fillText((C ? C[0] + '  ·  ' : '') + K.name.toUpperCase(), W / 2, py + H * .04);
  if (C) { g.font = `${Math.round(H * .021)}px ui-monospace,monospace`; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('In the crowd: ' + C[1] + '.', W / 2, py + H * .075); }
  const sw = H * .03; [K.a, K.b, K.c].forEach((c, k) => { g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(W / 2 - sw * 1.7 + k * sw * 1.2, H * .17, sw, sw); g.strokeStyle = '#000'; g.lineWidth = 2; g.strokeRect(W / 2 - sw * 1.7 + k * sw * 1.2, H * .17, sw, sw); });
  /* arrows and help */
  g.font = `900 ${Math.round(H * .08)}px ui-monospace,monospace`; g.fillStyle = `rgba(255,210,58,${.6 + .4 * Math.sin(t * 4)})`; g.textAlign = 'left'; g.fillText('◀', W * .03, H * .93); g.textAlign = 'right'; g.fillText('▶', W * .97, H * .93);
  g.font = `${Math.round(H * .018)}px ui-monospace,monospace`; g.fillStyle = '#888'; g.textAlign = 'center'; g.fillText('◀ ▶ / D-pad to choose  ·  Enter / A to pick  ·  Esc / B to go back  ·  or click', W / 2, H * .985);
  /* confetti when picked */
  for (const c of LU.conf) { c.vy += dt * 1.2; c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 8; g.save(); g.translate(c.x * W, c.y * H); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-4, -2, 8, 4); g.restore(); } LU.conf = LU.conf.filter(c => c.y < 1.1); }
/* the arcade: entering it opens the lineup first; the RACER line opens it again */
{ const oi = gmItems; gmItems = function () { const it = oi(); if (GM.page === 'main') { const a = it.find(x => /ARCADE/.test(x.t)); if (a && !a._lu) { a._lu = true; const f0 = a.f; a.f = () => lineupOpen(i => { f0(); }); } }
  if (GM.page === 'arcade') { const r = it.find(x => /^RACER:/.test(x.t)); if (r) { r.f = () => lineupOpen(() => gmDraw()); r.t = r.t + '  ▶ LINEUP'; } } return it; }; }
