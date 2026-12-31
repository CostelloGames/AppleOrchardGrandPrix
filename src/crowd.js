/* ===== drive into the crowd and you go up in a giant cartoon explosion =====
   The grandstands round the Big oval and the fans on the bends are off limits: touch them and KABOOM, a big cartoon blast (no gore,
   the fans dive clear), the truck is thrown into the air, the camera cuts to the nearest driver laughing at you, someone in the field
   gives you a line ("If you wanted to be in the audience so bad, you should have bought a ticket"), and you're put back on the track.
   Switch: S.crowdBoom (on). */
const BOOM = { t: -9, at: null, cool: 0, el: null };
const BOOM_LINES = ['IF YOU WANTED TO BE IN THE AUDIENCE SO BAD, YOU SHOULD HAVE BOUGHT A TICKET.', 'SEATS ARE FOR FANS, PAL.', 'THAT IS NOT THE PIT LANE.', 'THE TRACK IS THE GREY BIT.',
  'THEY PAID FOR THOSE SEATS. YOU DIDN\'T.', 'GREAT, NOW I HAVE TO SIGN AUTOGRAPHS FOR WITNESSES.', 'SOMEBODY GIVE THAT MAN A SEASON PASS.', 'THAT\'S ONE WAY TO MEET YOUR FANS.',
  'THE HOT DOG GUY DIDN\'T DESERVE THAT.', 'YOU MISSED THE TRACK BY THE WHOLE TRACK.', 'FRONT ROW SEATS! FOR YOUR TRUCK!', 'MY NAN DRIVES BETTER. AND SHE\'S IN THE STANDS. WAS.'];
const BOOM_COMM = [['IN TO THE CROWD! KABOOM!', 'Everybody\'s fine, folks. Mostly.'], ['He\'s gone into the stands!', 'And the stands have gone into the sky!'], ['Oh, that\'s a big one!', 'They\'ll be finding bits of truck in the car park for weeks.'], ['THE CROWD! HE HIT THE CROWD!', 'They dove clear, Chuck. Fans here are trained for this.']];
frameStep('post', 'crowd boom', dt => { const R = RALLY.race; if (S.crowdBoom === false || !R || R.st !== 'run' || (typeof REPLAY !== 'undefined' && REPLAY.on)) return;
  const B = TRUCK.body; if (!B || TIME < BOOM.cool) return; const L = RALLY.crowd; if (!L) return; const sp = Math.hypot(B.v[0], B.v[2]); if (sp < 4) return; const cid = RALLY.course && RALLY.course.id;
  for (const c of L) { if (c[3] !== cid) continue; const dx = B.x[0] - c[0], dz = B.x[2] - c[1]; if (dx * dx + dz * dz < (c[2] + 1.3) ** 2) { boomGo(B, sp); break; } } });
function boomGo(B, sp) { BOOM.t = TIME; BOOM.at = B.x.slice(); BOOM.cool = TIME + 7;
  /* up it goes, spinning */
  B.v = [B.v[0] * .3, 13 + sp * .15, B.v[2] * .3]; B.w = [(Math.random() - .5) * 6, (Math.random() - .5) * 4, (Math.random() - .5) * 6];
  try { auNoiseHit(70, .5, 1.6, .9 * sv('vol'), 'lowpass'); auNoiseHit(400, .8, .9, .5 * sv('vol'), 'bandpass'); setTimeout(() => auNoiseHit(1800, 1.5, 1.4, .25 * sv('vol'), 'bandpass'), 250); } catch (e) { }
  boomShow();
  if (typeof commSay === 'function') { const p = BOOM_COMM[Math.floor(Math.random() * BOOM_COMM.length)]; commSay([[0, p[0]], [1, p[1]]], true); }
  /* the cut to someone laughing, with their line; then back on the track */
  setTimeout(() => { if (typeof ejCutStart === 'function') ejCutStart(TRUCK.body.x); if (typeof quipShow === 'function') { quipShow({}); const el = document.getElementById('quip'); if (el) el.textContent = BOOM_LINES[Math.floor(Math.random() * BOOM_LINES.length)]; } }, 1300);
  setTimeout(() => { if (RALLY.race && RALLY.race.st === 'run') resetTruck(); }, 3900); }
/* the blast: a cartoon burst over the screen, big round puffs in yellow, orange and red with thick black outlines, stars flying out, KABOOM! */
function boomShow() { let cv = BOOM.el; if (!cv) { cv = BOOM.el = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:39;pointer-events:none'; document.body.append(cv); }
  cv.style.display = 'block'; const t0 = performance.now(), puffs = [], stars = [];
  for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, d = Math.random(); puffs.push({ a, d, r: .5 + Math.random() * .6, c: ['#ffe14a', '#ffa32a', '#ff5a1f', '#ffd23a'][i % 4], dl: Math.random() * .15 }); }
  for (let i = 0; i < 12; i++) stars.push({ a: Math.random() * 6.28, s: .6 + Math.random() * .8 });
  const step = now => { const t = (now - t0) / 1000; if (t > 1.5) { cv.style.display = 'none'; return; } requestAnimationFrame(step);
    const W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), cx = W / 2, cy = H * .58, R0 = Math.min(W, H) * .32;
    if (t < .08) { g.fillStyle = 'rgba(255,255,230,.85)'; g.fillRect(0, 0, W, H); }
    const grow = Math.min(1, t / .25), fade = t > 1 ? 1 - (t - 1) / .5 : 1; g.globalAlpha = Math.max(0, fade); g.lineWidth = Math.max(4, R0 * .03); g.strokeStyle = '#111';
    for (const p of puffs) { const k = Math.max(0, Math.min(1, (t - p.dl) / .25)); if (!k) continue; const r = R0 * p.r * (.4 + .6 * k) * (1 + t * .25), x = cx + Math.cos(p.a) * p.d * R0 * k, y = cy + Math.sin(p.a) * p.d * R0 * .7 * k - t * R0 * .2; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fillStyle = t > .7 ? '#555' : p.c; g.fill(); g.stroke(); }
    for (const s of stars) { const d = R0 * (.6 + t * 2.2 * s.s), x = cx + Math.cos(s.a) * d, y = cy + Math.sin(s.a) * d * .8; g.save(); g.translate(x, y); g.rotate(t * 6 * s.s); g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? R0 * .03 : R0 * .075; g.lineTo(Math.cos(i * Math.PI / 5) * rr, Math.sin(i * Math.PI / 5) * rr); } g.closePath(); g.fillStyle = '#fff36a'; g.fill(); g.stroke(); g.restore(); }
    g.save(); g.translate(cx, cy - R0 * .1); g.rotate(-.12); const sc = .6 + .5 * grow + (t < .3 ? Math.sin(t * 40) * .05 : 0); g.scale(sc, sc); g.font = `900 ${Math.round(R0 * .42)}px Impact, ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = R0 * .05; g.strokeStyle = '#111'; g.strokeText('KABOOM!', 0, 0); g.fillStyle = '#ff2d2d'; g.fillText('KABOOM!', 0, 0); g.restore(); g.globalAlpha = 1; };
  requestAnimationFrame(step); }
