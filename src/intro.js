/* ===== the opening: Gage's song, once, and you on the start line when it kicks in =====
   Press any key (a browser won't play sound before you touch something). The song starts and the clock is the song:
     0:00  the title card
     0:10  welcome to the Grand Prix: the trophy, then a quick tour of the tracks
     0:29  make your driver (a countdown shows how long you have)
     1:28  at the latest: into your truck on the Figure eight grid (sooner if you finish your driver early)
     1:39  the song kicks in and the lights go green: the race countdown is held so GO lands on the beat
   The song plays once and never again; the radio stays quiet while it plays. Skip button for testing. Switch: introOn */
{ const st = document.createElement('style'); st.textContent = 'body.introtour > *:not(canvas){visibility:hidden!important}'; document.head.append(st); }
const INTRO = { on: false, a: null, GO: 99, cv: null, stage: 'press', t: 0 };
function introSongT() { return INTRO.fake !== undefined ? INTRO.fake : INTRO.a ? INTRO.a.currentTime : 0; }   /* (fake: a test can set the song clock) */
function introStart() { if (S.introOn === false || INTRO.done || store.get('introDone', 0)) return;   /* once: a career that has started doesn't see the opening (or hear the song) again */ INTRO.on = true; INTRO.stage = 'press';
  const cv = INTRO.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:47;cursor:pointer;background:transparent'; document.body.append(cv);
  INTRO.title = new Image(); INTRO.title.src = 'art/title.png';
  const go = e => { if (INTRO.stage !== 'press') return; if (e) { e.preventDefault(); e.stopPropagation(); } INTRO.stage = 'song'; try { audioStart(); } catch (er) { }
    const a = INTRO.a = new Audio('music/gages_new_song.mp3'); a.volume = clamp(sv('vol'), 0, 1); a.play().catch(() => { }); a.onended = () => { INTRO.playing = false; }; INTRO.playing = true; };
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (INTRO.skipBox && e.clientX > INTRO.skipBox[0] && e.clientY < INTRO.skipBox[1]) { introEnd(true); return; } go(e); });
  INTRO.key = e => { if (!INTRO.on || CC.on) return; if (INTRO.stage === 'press') go(e); else if (INTRO.stage === 'tour' && e.key === 'Escape') introEnd(true); };
  addEventListener('keydown', INTRO.key, true); INTRO.last = performance.now(); requestAnimationFrame(introFrame); }
/* map look, sky, hour per track in the tour: [look, sky, hour] */
const INTRO_LOOKS = [[0, 0, 15.5], [2, 1, 11], [3, 3, 17.2], [7, 5, 16.6], [8, 2, 12.5], [4, 6, 9.5], [6, 0, 16]];
function introLook(i) { if (!INTRO.keepLook) INTRO.keepLook = { m: S.raceMap, s: S.raceSky, t: CLOCK.t }; const L = INTRO_LOOKS[i % INTRO_LOOKS.length]; S.raceMap = Math.min(L[0], RT_MAPS.length - 1); S.raceSky = L[1]; CLOCK.t = L[2]; }
function introLookBack() { const k = INTRO.keepLook; if (!k) return; INTRO.keepLook = null; S.raceMap = k.m; S.raceSky = k.s; CLOCK.t = k.t; }
function introEnd(skipped) { if (INTRO.rl) introReelStop(); introLookBack(); INTRO.cam = null; document.body.classList.remove('introtour'); if (CAM.force && CAM.force.menu) CAM.force = null; if (MENU.el && MENU.open) MENU.el.style.display = 'flex'; INTRO.on = false; INTRO.done = true; if (INTRO.cv) INTRO.cv.remove(); removeEventListener('keydown', INTRO.key, true); if (skipped && INTRO.a) { INTRO.a.pause(); INTRO.playing = false; } INTRO.sync = false; if (CC.on) creatorClose(); }
/* into the truck: the first race, Figure eight, against five, held on the grid till the song's drop */
function introRace() { if (INTRO.raced) return; INTRO.raced = true; store.set('introDone', 1); if (INTRO.cv) INTRO.cv.style.display = 'none';
  try { const i = COURSES.findIndex(c => c.id === 'eight'); raceMenuPick(i < 0 ? 0 : i); MENU.ai = '5'; MENU.laps = 3; INTRO.sync = true; RALLY.teachNext = S.raceTeach !== false; raceMenuGo(); setTimeout(() => { if (typeof cineStart === 'function' && S.introCine !== false) cineStart(); }, 600); } catch (e) { console.warn('intro race', e); }
  setTimeout(() => { INTRO.on = false; if (INTRO.cv) INTRO.cv.remove(); removeEventListener('keydown', INTRO.key, true); }, 400); }
/* hold the start countdown so GO is on the song's drop */
{ const _rt = rallyTick; rallyTick = function (dt) { const R = RALLY.race; if (INTRO.sync && R && R.st === 'count' && INTRO.a) { R.t = Math.max(.21, INTRO.GO - introSongT() + .2); if (introSongT() >= INTRO.GO - .02) R.t = .2; } if (INTRO.sync && R && R.st === 'run') INTRO.sync = false; return _rt.apply(this, arguments); }; }
function introFrame(now) { if (!INTRO.on) return; requestAnimationFrame(introFrame); const dt = Math.min(.05, (now - INTRO.last) / 1000); INTRO.last = now; INTRO.t += dt;
  const cv = INTRO.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'), px = Math.max(2, Math.floor(Math.min(W / 300, H / 170))), s = introSongT();
  const text = (str, x, y, size, col, al = 'center') => { g.font = `bold ${size}px ui-monospace,monospace`; g.textAlign = al; g.textBaseline = 'middle'; g.lineWidth = Math.max(2, size / 6); g.strokeStyle = 'rgba(0,0,0,.9)'; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); };
  const title = (z, al = 1) => { const T = INTRO.title; if (!T.complete || !T.naturalWidth) return; const sc = Math.max(W / T.naturalWidth, H / T.naturalHeight) * z; g.globalAlpha = al; g.imageSmoothingEnabled = true; g.drawImage(T, (W - T.naturalWidth * sc) / 2, (H - T.naturalHeight * sc) / 2, T.naturalWidth * sc, T.naturalHeight * sc); g.globalAlpha = 1; g.imageSmoothingEnabled = false; };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); INTRO.skipBox = null;
  const skip = () => { text('skip intro ✕', W - px * 4, px * 6, px * 4.5, 'rgba(255,255,255,.55)', 'right'); INTRO.skipBox = [W - px * 50, px * 14]; };
  if (INTRO.stage === 'press') { title(1); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, W, H); if (Math.floor(INTRO.t * 1.6) % 2 === 0) text('PRESS ANY KEY OR TAP TO START', W / 2, H * .9, px * 9, '#ffd23a'); skip(); return; }
  /* the creator runs over all this from 0:29; on screen behind it only if it's been closed early */
  /* 0:00-0:02: the title art; then real racing under the name: a pack of trucks on Figure eight, cut fast, slamming, rolling, near misses */
  if (s < 2.6 || S.introReel === false) { if (s < 10) { title(1 + s * .012, Math.min(1, s * 1.5) * (S.introReel === false ? 1 : clamp((2.6 - s) / .5, 0, 1))); skip(); return; } }
  if (s < 16 && S.introReel !== false && !INTRO.creator) { if (!INTRO.rl) introReelStart(); g.clearRect(0, 0, W, H); introReelFrame(s); const bar = H * .11; g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    if (s < 10) { const fl = (s > 3 && s < 5.5) || (s > 7.6 && s < 10), a2 = fl ? 1 : 0; if (a2) { text('APPLE ORCHARD', W / 2, H * .42, px * 14, '#ffd23a'); text('GRAND PRIX', W / 2, H * .56, px * 16, '#ff4a3a'); } skip(); return; }
    const k = s - 10; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, bar, W, H - 2 * bar);
    if (k < 3) { text('WELCOME TO THE', W / 2, H * .36, px * 9, '#cfd3ee'); text('APPLE ORCHARD GRAND PRIX', W / 2, H * .5, px * 13, '#ffd23a'); text('the rally where anything goes', W / 2, H * .64, px * 6, '#fff'); }
    else { const f = Math.floor(INTRO.t / .2) % 8, ts = px * 60; if (typeof TROPHY_PNG !== 'undefined') { INTRO.tro = INTRO.tro || Object.assign(new Image(), { src: TROPHY_PNG }); g.drawImage(INTRO.tro, f * 64, 0, 64, 64, W / 2 - ts / 2, H * .44 - ts / 2, ts, ts); } text('SEVEN TRACKS. ONE GOLDEN APPLE.', W / 2, H * .84, px * 10, '#ffd23a'); }
    text('RACE IN ' + Math.max(0, Math.ceil(INTRO.GO - s)) + 's', W - px * 4, H - px * 5, px * 5, 'rgba(255,255,255,.6)', 'right'); skip(); return; }
  if (INTRO.rl) introReelStop();
  if (s < 29 && !INTRO.creator) { INTRO.stage = 'tour'; const k = s - 10;
    g.fillStyle = '#10142a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.03)'; for (let y = 0; y < H; y += px * 2) g.fillRect(0, y, W, px);
    if (k < 3) { text('WELCOME TO THE', W / 2, H * .36, px * 9, '#cfd3ee'); text('APPLE ORCHARD GRAND PRIX', W / 2, H * .5, px * 13, '#ffd23a'); text('the rally where anything goes', W / 2, H * .64, px * 6, '#fff'); }
    else if (k < 6) { const f = Math.floor(INTRO.t / .2) % 8, ts = px * 60; if (typeof TROPHY_PNG !== 'undefined') { INTRO.tro = INTRO.tro || Object.assign(new Image(), { src: TROPHY_PNG }); g.drawImage(INTRO.tro, f * 64, 0, 64, 64, W / 2 - ts / 2, H * .44 - ts / 2, ts, ts); }
      text('SEVEN TRACKS. ONE GOLDEN APPLE.', W / 2, H * .84, px * 10, '#ffd23a'); }
    else { const C = COURSES, per = 13 / C.length, i = Math.min(C.length - 1, Math.floor((k - 6) / per)), Cc = C[i], u = ((k - 6) - i * per) / per;
      /* under the diagram: the real track, live, from a drone sweeping round it high up (the course is loaded behind, the menu kept out of sight) */
      if (S.introDrone !== false) { if (MENU.i !== i) { try { raceMenuPick(i); } catch (e) { } } if (MENU.el) MENU.el.style.display = 'none'; const cap = document.querySelector('#racemenu .cap'); if (cap) cap.style.display = 'none'; document.body.classList.add('introtour');
        const P0 = Cc.path || RALLY.path; if (P0 && P0.length) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P0) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ext = Math.max(x1 - x0, z1 - z0, 150), a = i * 2.1 + (k - 6 - i * per) * .26, r = ext * .42, gy = groundH(cx, cz);
          INTRO.cam = { pos: [cx + Math.cos(a) * r, gy + ext * .17 + 30, cz + Math.sin(a) * r], at: [cx + Math.cos(a) * r * -.15, gy, cz + Math.sin(a) * r * -.15], menu: true };
          /* each track gets its own look, sky and hour, and the clip is a close pass over what makes it special (the menu goes back to your own look after) */
          introLook(i); if (S.introClose !== false) { try { INTRO.cam = featureShot(Cc, u, i % 2 ? 1 : -1); INTRO.cam.drone = false; } catch (e) { } }
          CAM.force = INTRO.cam; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(10,14,30,.28)'; g.fillRect(0, 0, W, H);
          const vg = g.createLinearGradient(0, 0, 0, H * .3); vg.addColorStop(0, 'rgba(0,0,0,.65)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = vg; g.fillRect(0, 0, W, H * .3); } }
      text('TRACK ' + (i + 1) + ' OF ' + C.length, W / 2, H * .1, px * 5, '#9fb0ff'); text(Cc.name.toUpperCase(), W / 2, H * .2, px * 14, '#ffd23a');
      /* the course from above: its own line, drawn on as you watch; the kit's postcard where there is one */
      const P = Cc.path; if (P && P.length) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
        const box = Math.min(W * .5, H * .55), sc = box / Math.max(x1 - x0, z1 - z0), ox = W / 2 - (x0 + x1) / 2 * sc, oz = H * .58 - (z0 + z1) / 2 * sc, n = Math.floor(P.length * Math.min(1, u * 1.6));
        g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3a2a14'; g.lineWidth = px * 5; g.beginPath(); P.forEach((p, j) => j ? g.lineTo(ox + p.x * sc, oz + p.z * sc) : g.moveTo(ox + p.x * sc, oz + p.z * sc)); g.closePath(); g.stroke();
        g.strokeStyle = '#c8a066'; g.lineWidth = px * 3; g.beginPath(); for (let j = 0; j <= n && j < P.length; j++) { const p = P[j]; j ? g.lineTo(ox + p.x * sc, oz + p.z * sc) : g.moveTo(ox + p.x * sc, oz + p.z * sc); } g.stroke();
        if (n > 0 && n < P.length) { const p = P[n]; g.fillStyle = '#ff4a4a'; g.fillRect(ox + p.x * sc - px * 3, oz + p.z * sc - px * 3, px * 6, px * 6); } }
      if (Cc.id === 'super7' && typeof KIT_PNG !== 'undefined') { const I = kitImgs().track_tour; if (I.complete) { const ps = px * 34; g.drawImage(I, 64, 0, 64, 64, W * .82 - ps / 2, H * .6 - ps / 2, ps, ps); } } }
    text('RACE IN ' + Math.max(0, Math.ceil(INTRO.GO - s)) + 's', W - px * 4, H - px * 5, px * 5, 'rgba(255,255,255,.6)', 'right'); skip(); return; }
  /* 0:29: make your driver, with the clock running */
  if (!INTRO.creator) { introLookBack(); INTRO.creator = true; INTRO.stage = 'creator'; INTRO.cam = null; document.body.classList.remove('introtour'); if (CAM.force && CAM.force.menu) CAM.force = null; if (MENU.el && MENU.open) MENU.el.style.display = 'flex'; const cap = document.querySelector('#racemenu .cap'); if (cap) cap.style.display = '';
    creatorOpen(() => { INTRO.stage = 'truck'; introRace(); }, () => { const r = Math.max(0, INTRO.GO - 11 - introSongT()); return 'TO YOUR TRUCK IN ' + Math.floor(r / 60) + ':' + String(Math.floor(r % 60)).padStart(2, '0'); }); }
  if (CC.on && s > INTRO.GO - 11) creatorClose();   /* time's up: into the truck */
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
/* the opening runs when the game opens (after the menu is built) */
setTimeout(() => { try { introStart(); } catch (e) { console.warn('intro', e); } }, 800);

/* ===== the opening reel: a real race of AI trucks on Figure eight, filmed like a trailer =====
   Eight trucks already flat out (a few seconds raced before the first frame), cut every second and a half between a lens beside the road
   as the pack blasts past, a low fast orbit, a chase, a long lens, the helicopter; now and then the truck in shot gets tipped over (and
   rolls, and its driver may fly out) so there is always a crash, a roll or a near miss on screen. Switch: introReel. */
function introReelStart() { const keep = { ai: S.aiCount, on: S.aiOn, ann: S.announcer }; INTRO.rl = { keep, cut: -1, n: 0 }; S.announcer = false;
  try { const i = COURSES.findIndex(c => c.id === 'eight'); raceMenuPick(i < 0 ? 0 : i); if (MENU.el) MENU.el.style.display = 'none'; S.aiCount = '7'; S.aiOn = true; startAiPractice(); const R = RALLY.race; R.t = .21; R.reel = true;
    for (let q = 0; q < 6 * 180; q++) { physicsStep(PHYS.dt); TIME += PHYS.dt; if (q % 6 === 0) rallyTick(PHYS.dt * 6); } } catch (e) { console.warn('reel', e); }
  document.body.classList.add('introtour'); }
function introReelStop() { const L = INTRO.rl; if (!L) return; INTRO.rl = null; S.aiCount = L.keep.ai; S.aiOn = L.keep.on; S.announcer = L.keep.ann; try { if (typeof stopRallyRace === 'function') stopRallyRace(); } catch (e) { } if (CAM.force && CAM.force.reel) CAM.force = null; }
function introReelFrame(s) { const L = INTRO.rl; if (!L || !AIS.length) return; const P = RALLY.path, M = P.length, cl = Math.floor((s - 2.6) / 1.5);
  if (cl !== L.cut) { L.cut = cl; L.n++; L.t0 = s;
    /* the hero: a truck with others close to it (so something can happen), never the same one twice running */
    let best = null, bs = -1; AIS.forEach(A => { if (A === L.hero && AIS.length > 1) return; const nb = AIS.filter(B => B !== A && V.len(V.sub(B.body.x, A.body.x)) < 14).length + Math.random() * .5; if (nb > bs) { bs = nb; best = A; } }); L.hero = best;
    const kinds = ['trackside', 'orbit', 'chase', 'side', 'heli', 'low', 'orbit', 'chase']; L.kind = kinds[(L.n * 5 + 3) % kinds.length];
    const A = L.hero, [i] = rallyNearest(A.body.x[0], A.body.x[2], A.idx, 12), d = rallyDir(), ahead = P[(i + d * (L.kind === 'tele' ? 40 : 14) + M * 4) % M], sd = Math.random() < .5 ? 1 : -1, off = RALLY.hw + (L.kind === 'tele' ? 9 : 2.5);
    L.fix = [ahead.x + ahead.n[0] * sd * off, 0, ahead.z + ahead.n[1] * sd * off]; L.fix[1] = groundH(L.fix[0], L.fix[2]) + (L.kind === 'tele' ? 2.5 : .7);
    L.crash = Math.random() < .55 ? s + .45 + Math.random() * .4 : 1e9; L.dir = sd; }
  const A = L.hero; if (!A) return; const B = A.body, F = B.dirW([1, 0, 0]), f = V.norm([F[0], 0, F[2]]), sdv = [-f[2], 0, f[0]], u = (s - L.t0) / 1.5;
  /* tip it: a hard shove about its long axis as it goes (it rolls the way a clipped truck does) */
  if (s >= L.crash) { L.crash = 1e9; const up = B.dirW([0, 1, 0]); if (up[1] > .8) { B.w = V.add(B.w, V.mul(F, (5 + Math.random() * 3) * L.dir)); B.v = V.add(B.v, [0, 2.5 + Math.random() * 2, 0]); } }
  const at = V.add(B.x, [0, .8, 0]); let pos, fov = 55, up;
  if (L.kind === 'trackside' || L.kind === 'tele') { pos = L.fix; fov = L.kind === 'tele' ? 13 : 62; }
  else if (L.kind === 'orbit') { const a = L.n + u * 2.6, r = 6.5; pos = V.add(B.x, [Math.cos(a) * r, .6, Math.sin(a) * r]); fov = 60; up = V.norm(V.add([0, 1, 0], V.mul(sdv, Math.sin(u * 6.28) * .14))); }
  else if (L.kind === 'chase') { pos = V.add(B.x, V.add(V.mul(f, -7.5), [0, 2.1, 0])); fov = 58; }
  else if (L.kind === 'side') { pos = V.add(B.x, V.add(V.mul(sdv, 5.5 * L.dir), V.add(V.mul(f, 1.5 - u * 3), [0, 1.1, 0]))); fov = 52; }
  else if (L.kind === 'low') { pos = V.add(B.x, V.add(V.mul(f, 9 - u * 4), V.add(V.mul(sdv, 1.6 * L.dir), [0, .35, 0]))); fov = 70; }
  else { const a = L.n * 1.3 + u * .5; pos = V.add(B.x, [Math.cos(a) * 26, 22, Math.sin(a) * 26]); fov = 40; }
  pos = pos.slice(); pos[1] = Math.max(pos[1], groundH(pos[0], pos[2]) + .3); CAM.force = { pos, at, fov, up, reel: true }; }
