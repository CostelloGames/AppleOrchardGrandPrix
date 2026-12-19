/* ===== skies you can pick, and a thunderstorm for any level =====
   The sky: the look's own, or one of a few picked skies. The storm: rain, heavy dark clouds, the light dimmed and the colours greyed,
   and lightning: thin jagged bolts out in the distance, with branches, a glow, a flicker, the whole sky lighting up, and thunder a moment later. */
const RACE_SKIES = [
  ['Look\u2019s own', null],
  ['Bright blue', { zen: [.02, .42, 1], hor: [.62, .9, 1], fog: [.78, .94, 1] }],
  ['Turquoise', { zen: [0, .62, .86], hor: [.5, 1, .94], fog: [.66, 1, .94] }],
  ['Sunset', { zen: [.22, .2, .62], hor: [1, .52, .22], fog: [1, .66, .44] }],
  ['Pink and purple', { zen: [.42, .16, .66], hor: [1, .56, .78], fog: [1, .7, .84] }],
  ['Golden hour', { zen: [.3, .5, .86], hor: [1, .82, .44], fog: [1, .88, .62] }],
  ['Overcast', { zen: [.46, .5, .56], hor: [.76, .78, .8], fog: [.74, .76, .78] }] ];
const STORM = { cv: null, bolts: [], next: 2, was: 0, on: false };
const stormMix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
{ const u = updateSky; updateSky = function () { u(); if (typeof RALLY === 'undefined') return;
    const sk = RACE_SKIES[clamp(+(S.raceSky ?? 0), 0, RACE_SKIES.length - 1)][1]; if (sk && RACE.cel) { SKY.zen = sk.zen; SKY.hor = sk.hor; SKY.fogC = sk.fog; }
    const on = !!S.raceStorm; STORM.on = on;
    /* the storm turns the weather on; turning it off puts the racing weather back */
    if (on) { S.rainOn = true; S.rain = Math.max(+(S.rain) || 0, 70); S.stormClouds = 100; S.stormLightning = true; S.clouds = 100; }
    else if (STORM.was) { for (const k of ['rainOn', 'stormClouds', 'stormLightning', 'clouds']) S[k] = RACE_FIXED[k]; }
    STORM.was = on;
    if (on && RACE.cel) { const g = [.3, .33, .38], k = .62 * Math.min(1, WX.storm || 0); SKY.zen = stormMix(SKY.zen, g.map(v => v * .55), k); SKY.hor = stormMix(SKY.hor, g, k); SKY.fogC = stormMix(SKY.fogC, [.36, .39, .44], k); } }; }

/* a bolt: from the cloud base down to the ground, somewhere 500 m to 1.2 km off, in front of the camera so you see it */
function stormBolt(big) { if (!CAM.vp) return; const f = V.sub(CAM.at, CAM.pos), yaw = Math.atan2(f[2], f[0]) + (Math.random() - .5) * 1.6, d = 500 + Math.random() * 700;
  const x = CAM.pos[0] + Math.cos(yaw) * d, z = CAM.pos[2] + Math.sin(yaw) * d, y0 = Math.max(0, groundH(clamp(x, -500, 500), clamp(z, -500, 500))), top = [x + (Math.random() - .5) * 120, y0 + 200 + Math.random() * 80, z + (Math.random() - .5) * 120];
  const P = p => { const m = CAM.vp, cx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], cy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], cw = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return cw > .1 ? [(cx / cw * .5 + .5) * innerWidth, (.5 - cy / cw * .5) * innerHeight] : null; };
  const a = P(top), b = P([x, y0, z]); if (!a || !b) return;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), jag = (p0, p1, n, amp) => { const pts = [p0]; for (let i = 1; i < n; i++) { const t = i / n; pts.push([p0[0] + (p1[0] - p0[0]) * t + (Math.random() - .5) * amp, p0[1] + (p1[1] - p0[1]) * t + (Math.random() - .5) * amp * .3]); } pts.push(p1); return pts; };
  const main = jag(a, b, 14, len * .14), branches = [];
  for (let k = 0; k < (big ? 3 : 1) + Math.floor(Math.random() * 2); k++) { const s = main[2 + Math.floor(Math.random() * 8)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .6), L = len * (.15 + Math.random() * .25);
    branches.push(jag(s, [s[0] + Math.cos(ang) * L, s[1] + Math.sin(ang) * L], 6, L * .25)); }
  STORM.bolts.push({ main, branches, t: 0, life: big ? .55 : .38, w: big ? 1 : .7, seed: Math.random() });
  if (typeof FLASH !== 'undefined') FLASH = Math.max(FLASH, big ? 1 : .55);
  setTimeout(() => { try { auNoiseHit(70 + Math.random() * 40, 1, 2.5 + Math.random() * 2, (big ? .45 : .25) * sv('volRain') * sv('vol'), 'lowpass'); } catch (e) { } }, 500 + d * 2.2); }

function stormTick() { requestAnimationFrame(stormTick); const now = performance.now() / 1000, dt = Math.min(.1, now - (STORM.t || now)); STORM.t = now;
  let cv = STORM.cv; const show = STORM.on && !(typeof MENU !== 'undefined' && MENU.open) && (WX.storm || 0) > .4;
  if (!cv) { cv = STORM.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2'; document.body.append(cv); }
  if (!show) { if (STORM.bolts.length || cv.width > 1) { STORM.bolts = []; cv.width = 1; cv.height = 1; } return; }
  if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
  if (!S.pause || (typeof REPLAY !== 'undefined' && REPLAY.on)) { STORM.next -= dt; if (STORM.next < 0) { const big = Math.random() < .35; stormBolt(big); if (Math.random() < .3) setTimeout(() => stormBolt(false), 120 + Math.random() * 300); STORM.next = 1.5 + Math.random() * 5; } }
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const B of STORM.bolts) { B.t += dt; const u = B.t / B.life; if (u >= 1) continue;
    /* it flickers: on, a gap, on again, fading */
    const fl = u < .18 ? 1 : u < .3 ? .15 : u < .5 ? .9 : (1 - u) * 1.6; if (fl <= 0) continue;
    const line = (pts, w, a) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); };
    g.shadowColor = 'rgba(150,180,255,1)'; g.shadowBlur = 22; g.strokeStyle = 'rgba(160,190,255,1)';
    line(B.main, 7 * B.w, .35 * fl); for (const br of B.branches) line(br, 4 * B.w, .25 * fl);
    g.shadowBlur = 8; g.strokeStyle = '#fff'; line(B.main, 2 * B.w, fl); for (const br of B.branches) line(br, 1.1 * B.w, .8 * fl); }
  g.globalAlpha = 1; g.shadowBlur = 0; STORM.bolts = STORM.bolts.filter(B => B.t < B.life); }
requestAnimationFrame(stormTick);
