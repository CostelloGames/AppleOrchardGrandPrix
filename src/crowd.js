/* ===== drive into the crowd and the crowd goes up in a fireball =====
   The grandstands round the Big oval and the fans on the bends are off limits. Touch them and the camera cuts at once (no flight,
   no cartoon text) to another driver, picked so the crash is behind him: out on his bonnet looking in, you see him give you a line
   ("If you wanted to be in the audience so bad, you should have bought a ticket") while a giant fireball goes up in the stands over
   his shoulder, if your spot is in view. Then you're put back on the track. Switch: S.crowdBoom (on). */
const BOOM = { t: -9, at: null, cool: 0, el: null };
const BOOM_LINES = ['IF YOU WANTED TO BE IN THE AUDIENCE SO BAD, YOU SHOULD HAVE BOUGHT A TICKET.', 'SEATS ARE FOR FANS, PAL.', 'THAT IS NOT THE PIT LANE.', 'THE TRACK IS THE GREY BIT.',
  'THEY PAID FOR THOSE SEATS. YOU DIDN\'T.', 'GREAT, NOW I HAVE TO SIGN AUTOGRAPHS FOR WITNESSES.', 'SOMEBODY GIVE THAT MAN A SEASON PASS.', 'THAT\'S ONE WAY TO MEET YOUR FANS.',
  'THE HOT DOG GUY DIDN\'T DESERVE THAT.', 'YOU MISSED THE TRACK BY THE WHOLE TRACK.', 'FRONT ROW SEATS! FOR YOUR TRUCK!', 'MY NAN DRIVES BETTER. AND SHE\'S IN THE STANDS. WAS.'];
const BOOM_COMM = [['INTO THE CROWD!', 'Everybody\'s fine, folks. Mostly.'], ['He\'s gone into the stands!', 'And the stands have gone into the sky!'], ['Oh, that\'s a big one!', 'They\'ll be finding bits of truck in the car park for weeks.'], ['THE CROWD! HE HIT THE CROWD!', 'They dove clear, Chuck. Fans here are trained for this.']];
frameStep('post', 'crowd boom', dt => { const R = RALLY.race; if (S.crowdBoom !== true || !R || R.st !== 'run' || (typeof REPLAY !== 'undefined' && REPLAY.on)) return;
  const B = TRUCK.body; if (!B || TIME < BOOM.cool) return; const L = RALLY.crowd; if (!L) return; const sp = Math.hypot(B.v[0], B.v[2]); if (sp < 4) return; const cid = RALLY.course && RALLY.course.id;
  for (const c of L) { if (c[3] !== cid) continue; const dx = B.x[0] - c[0], dz = B.x[2] - c[1]; if (dx * dx + dz * dz < (c[2] + 1.3) ** 2) { boomGo(B, sp); break; } } });
function boomGo(B, sp) { BOOM.t = TIME; BOOM.at = B.x.slice(); BOOM.cool = TIME + 7; BOOM.hold = B.x.slice();
  B.v = [0, 0, 0]; B.w = [0, 0, 0];
  try { auNoiseHit(55, .6, 2.2, .9 * sv('vol'), 'lowpass'); auNoiseHit(300, 1, 1.4, .45 * sv('vol'), 'bandpass'); setTimeout(() => auNoiseHit(900, 1.8, 2, .2 * sv('vol'), 'bandpass'), 200); } catch (e) { }
  /* the commentators come in once the cut is over, so their caption doesn't sit on top of the driver's line */
  setTimeout(() => { if (typeof commSay === 'function' && RALLY.race && RALLY.race.st === 'run') { const p = BOOM_COMM[Math.floor(Math.random() * BOOM_COMM.length)]; commSay([[0, p[0]], [1, p[1]]], true); } }, 3500);
  /* the cut, straight away: a driver with the crash behind him (his bonnet camera looks back over him), not too close, not too far */
  let best = -1, bs = -1e9;
  if (typeof AIS !== 'undefined') AIS.forEach((A, i) => { if (!A.body || A.ejected) return; const b = A.body, f = b.dirW([1, 0, 0]), dx = BOOM.at[0] - b.x[0], dz = BOOM.at[2] - b.x[2], d = Math.hypot(dx, dz) || 1;
    const behind = -(f[0] * dx + f[2] * dz) / d; A._bb = behind; const sc = behind * 2 - Math.abs(d - 40) / 30 - (b.ghostT > 0 ? 3 : 0) - (d < 12 ? 3 : 0); if (sc > bs) { bs = sc; best = i; } });
  /* if nobody has the crash behind him, it's the usual bonnet shot of the nearest driver and the fireball stays off screen (you hear it) */
  const good = best >= 0 && AIS[best]._bb > .45; if (!good) { best = -1; let bd = 1e9; AIS.forEach((A, i) => { if (!A.body || A.ejected) return; const dd = V.len(V.sub(A.body.x, BOOM.at)); if (dd < bd) { bd = dd; best = i; } }); }
  if (best >= 0 && S.raceCutaway !== false) { EJ.cut = { k: best + 1, t0: TIME, until: TIME + 3.4, boom: good ? 1 : 0 }; if (AIS[best].body) AIS[best].body.ghostT = 0; }
  if (typeof quipShow === 'function') { quipShow({}); const el = document.getElementById('quip'); if (el) el.textContent = BOOM_LINES[Math.floor(Math.random() * BOOM_LINES.length)]; }
  if (good) boomFire();
  setTimeout(() => { BOOM.hold = null; if (RALLY.race && RALLY.race.st === 'run') resetTruck(); }, 3500); }
/* the boom cut camera: instead of the usual bonnet shot, it stands out beside his cab on the far side from the crash and looks in at
   him with the stands behind, so the fireball goes up over his shoulder */
frameStep('post', 'crowd boom cam', () => { const C = typeof EJ !== 'undefined' && EJ.cut; if (!C || !C.boom || !BOOM.at || (typeof REPLAY !== 'undefined' && REPLAY.on)) return; const A = AIS[C.k - 1]; if (!A || !A.body) return;
  const B = A.body, lag = PHYS.aiLag || 0, head = V.add(B.toW(V.sub([-.12, 1.7, -.36], B.com)), V.mul(B.v, lag)), f = BOOM.at;
  /* the usual reaction shot from out on his bonnet, but moved out to the side the blast is on: looking back in through his
     windscreen at him, with the fireball going up behind, off past the side of his cab */
  const W = lp => V.add(B.toW(V.sub(lp, B.com)), V.mul(B.v, lag)), lw = B.dirW([0, 0, -1]), tf = V.sub(f, head), sd = (tf[0] * lw[0] + tf[2] * lw[2]) > 0 ? -1 : 1;
  const tp = W([3.4, 2.25, -.3 + 1.8 * sd]), fh = [f[0], f[1] + 7, f[2]];
  const u1 = V.norm(V.sub(head, tp)), u2 = V.norm(V.sub(fh, tp)), ta = V.add(tp, V.mul(V.norm(V.add(V.mul(u1, .64), V.mul(u2, .36))), 10));
  if (!C.bp) { C.bp = tp; C.ba = ta; } else { C.bp = V.add(V.mul(C.bp, .6), V.mul(tp, .4)); C.ba = V.add(V.mul(C.ba, .6), V.mul(ta, .4)); }
  CAM.pos = C.bp; CAM.at = C.ba; CAM.up = [0, 1, 0]; CAM.fov = 52; });
/* your truck stays where it hit until the cut is over */
frameStep('post', 'crowd boom hold', () => { if (!BOOM.hold) return; const B = TRUCK.body; if (!B) return; B.v = [0, Math.min(0, B.v[1]), 0]; B.w = [0, 0, 0]; });
/* the fireball, drawn where the crash was as seen from the cut camera: a white-hot core, rolling orange and red balls of flame rising
   and spreading, turning to black smoke as they climb. Sized by distance, so far away it's small; behind the camera it isn't drawn. */
function boomFire() { let cv = BOOM.el; if (!cv) { cv = BOOM.el = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:27;pointer-events:none'; document.body.append(cv); }
  cv.style.display = 'block'; const t0 = TIME, at = BOOM.at.slice(), balls = [], my = BOOM.run = (BOOM.run || 0) + 1;
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * 6; balls.push({ ox: Math.cos(a) * rr, oz: Math.sin(a) * rr, up: 2 + Math.random() * 14 * (1 - rr / 10), r: 2.2 + Math.random() * 3.3, dl: Math.random() * .35, sp: .7 + Math.random() * .6 }); }
  const step = () => { if (BOOM.run !== my) return; const t = TIME - t0; if (t > 3.6 || !CAM.vp) { cv.style.display = 'none'; return; } requestAnimationFrame(step);
    const W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), fov = (CAM.fov || 50) * Math.PI / 180, px = H / (2 * Math.tan(fov / 2));
    g.globalCompositeOperation = 'source-over';
    const sorted = balls.map(b => { const k = Math.max(0, t - b.dl), rise = b.up * (1 - Math.exp(-k * 1.4 * b.sp)) + k * 1.5, spread = 1 + k * .9;
      const p = [at[0] + b.ox * spread, at[1] + 1 + rise, at[2] + b.oz * spread], q = M4.xform(CAM.vp, p); return { b, k, q, p, r: b.r * (.3 + Math.min(1, k * 3)) * (1 + k * .35) }; }).filter(o => o.k > 0 && o.q[3] > .5);
    sorted.sort((u, v) => v.q[3] - u.q[3]);
    for (const o of sorted) { const x = (o.q[0] * .5 + .5) * W, y = (.5 - o.q[1] * .5) * H, r = o.r * px / o.q[3]; if (r < .5 || x < -r || x > W + r || y < -r || y > H + r) continue;
      const heat = Math.max(0, 1 - o.k / 1.4), smoke = Math.min(1, Math.max(0, (o.k - .9) / 1.2)), fade = Math.max(0, 1 - Math.max(0, t - 2.4) / 1.2);
      const gr = g.createRadialGradient(x - r * .2, y - r * .25, r * .05, x, y, r);
      if (smoke < 1) { const hc = heat > .6 ? '255,250,215' : '255,214,120'; gr.addColorStop(0, `rgba(${hc},${(1 - smoke) * fade})`); gr.addColorStop(.45, `rgba(255,${Math.round(120 + 60 * heat)},30,${(1 - smoke) * .95 * fade})`); gr.addColorStop(.85, `rgba(${Math.round(150 - 90 * smoke)},${Math.round(40 - 20 * smoke)},20,${.85 * fade})`); gr.addColorStop(1, 'rgba(40,20,10,0)'); }
      else { gr.addColorStop(0, `rgba(55,50,48,${.85 * fade})`); gr.addColorStop(.8, `rgba(30,28,28,${.7 * fade})`); gr.addColorStop(1, 'rgba(20,20,20,0)'); }
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill(); }
    /* the flash lighting the scene for a moment */
    const q0 = M4.xform(CAM.vp, [at[0], at[1] + 3, at[2]]); if (q0[3] > .5 && t < .6) { const x = (q0[0] * .5 + .5) * W, y = (.5 - q0[1] * .5) * H, r = 40 * px / q0[3]; g.globalCompositeOperation = 'lighter'; const gl2 = g.createRadialGradient(x, y, 0, x, y, r); gl2.addColorStop(0, `rgba(255,200,120,${.5 * (1 - t / .6)})`); gl2.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gl2; g.fillRect(0, 0, W, H); } };
  requestAnimationFrame(step); }
/* no driving tips popping up over the cut */
if (typeof teachTip === 'function') { const _tt = teachTip; teachTip = function (k) { if (BOOM.hold) return; return _tt.apply(this, arguments); }; }
/* no crowd blast in the first seconds of a race: a wide start off the grid past the start-line grandstand isn't driving into the crowd */
frameStep('pre', 'crowd boom start grace', () => { const R = RALLY.race, st = R && R.st; if (st === 'run' && BOOM.lastSt !== 'run') BOOM.cool = Math.max(BOOM.cool || 0, TIME + 6); BOOM.lastSt = st; });
/* taken out by the owner: off once for everyone, whatever was saved (it stays as a switch in Settings) */
if (typeof store !== 'undefined' && !store.get('crowdBoomOffV1', 0)) { store.set('crowdBoomOffV1', 1); try { setS('crowdBoom', false); } catch (e) { } }
