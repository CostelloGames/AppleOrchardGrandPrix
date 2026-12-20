/* ===== after the race: YOU WON! and the podium =====
   Win, and the screen goes gold: YOU WON! drops in letter by letter, your driver (their own Deluxe head on the character kit's body) hoists the
   spinning Golden Apple Trophy over their head and celebrates in their own way, to their own little victory tune. Then, win or lose, the podium:
   first, second and third on the blocks with names, places and times; first holds the trophy, second waves (or sulks), third makes the best of
   it. Any key, click, tap or pad button skips ahead. Then the recap plays as before. Switches: raceVictory, racePodium. */
const CER = { on: false, imgs: null, figs: new Map(), conf: [] };
/* per Deluxe driver: shirt, trousers, shoes, skin tone (rows of the kit sheets), how they celebrate, their tune, and what they shout */
const CER_WHO = [
  [0, 0, 2, 1, 'jump', 'rock', ['CHAMPAGNE! WHERE IS THE CHAMPAGNE?', 'POLE TO FLAG, BABY!']],
  [1, 2, 0, 2, 'stomp', 'fanfare', ['MISSION ACCOMPLISHED!', 'HOO-RAH! TAKE THAT HILL!']],
  [8, 5, 3, 0, 'float', 'spooky', ['THREE THOUSAND YEARS. WORTH IT.', 'UNWRAP THE CHAMPAGNE!']],
  [2, 5, 3, 1, 'wiggle', 'jolly', ['ORDER UP: ONE VICTORY!', 'COOKED THEM ALL. MEDIUM RARE.']],
  [3, 1, 0, 0, 'float', 'spooky', ['I VANT TO HOLD ZE TROPHY!', 'BLOOD, SWEAT AND GEARS.']],
  [3, 1, 0, 0, 'spin', 'spooky', ['BAD TO THE BONE!', 'DEATH TAKES A VICTORY LAP.']],
  [8, 5, 3, 0, 'float', 'spooky', ['I FEEL IT IN MY BONES!', 'NO BODY BEATS ME.']],
  [4, 0, 1, 3, 'stomp', 'spooky', ['AWOOOOOO!', 'TOP DOG. LITERALLY.']],
  [7, 6, 4, 1, 'stomp', 'rock', ['TOXIC LEVELS OF WINNING!', 'CONTAINMENT FAILED. VICTORY LEAKED.']],
  [3, 7, 0, 0, 'spin', 'spooky', ['YOUR WORST NIGHTMARE JUST WON.', 'SWEET DREAMS, LOSERS.']],
  [7, 1, 0, 2, 'float', 'jolly', ['KEEP THE CHANGE!', 'METER SAYS: WINNER.']],
  [6, 7, 3, 1, 'wiggle', 'rock', ['THANK YOU. THANK YOU VERY MUCH.', 'ELVIS HAS LEFT THE FIELD BEHIND.']],
  [5, 4, 0, 3, 'spin', 'spooky', ['HELL YEAH!', 'SOLD MY SOUL FOR THIS. GOOD DEAL.']],
  [3, 1, 0, 1, 'wiggle', 'jolly', ['YOUR VICTORY, SERVED.', 'TIP YOUR DRIVER!']],
  [9, 3, 1, 2, 'float', 'jolly', ['THE FLOCK WILL HEAR OF THIS!', 'BAAA-RILLIANT!']],
  [5, 4, 2, 3, 'jump', 'fanfare', ['SAVED THE BEST FOR LAST!', 'EVERYBODY OUT OF THE POOL!']],
  [7, 0, 4, 1, 'stomp', 'rock', ['CHASED IT. CAUGHT IT.', 'CATEGORY FIVE WINNER!']],
  [8, 5, 3, 1, 'jump', 'fanfare', ['ONE SMALL STEP FOR MAN. ONE GIANT WIN.', 'HOUSTON, WE HAVE A WINNER.']],
  [5, 0, 3, 1, 'jump', 'rock', ['BEST. DATE. EVER.', 'WAIT TILL MY PARENTS HEAR!']],
  [3, 1, 0, 1, 'float', 'jolly', ['JOLLY GOOD SHOW!', 'TALLY HO, CHAPS!']] ];
const CER_POSE = { trophy: [0, [32, 27]], waveL: [1, [36, 21]], waveR: [2, [28, 21]], stand: [3, [32, 21]] };

function cerImgs() { if (CER.imgs) return CER.imgs; const I = {}; for (const k of Object.keys(CER_PNG)) { I[k] = new Image(); I[k].src = CER_PNG[k]; } I.dlx = new Image(); I.dlx.src = DELUXE_PNG; I.tro = new Image(); I.tro.src = TROPHY_PNG; return CER.imgs = I; }
const cerReady = () => { const I = cerImgs(); return Object.values(I).every(i => i.complete && i.naturalWidth); };
/* one driver in one pose with one face, built once at 64 x 64: skin, trousers, shirt, shoes, then their Deluxe head (cut off at the neck),
   shrunk and set on the neck where the kit says */
function cerFig(skin, pose, face) { const key = skin + '|' + pose + '|' + face; if (CER.figs.has(key)) return CER.figs.get(key);
  const I = cerImgs(), W = CER_WHO[skin] || CER_WHO[0], [col, dst] = CER_POSE[pose], cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const [img, row] of [[I.full_skin, W[3]], [I.full_pants, W[1]], [I.full_shirt, W[0]], [I.full_shoes, W[2]]]) g.drawImage(img, col * 64, row * 64, 64, 64, 0, 0, 64, 64);
  const hc = document.createElement('canvas'); hc.width = hc.height = 64; const h = hc.getContext('2d'); h.imageSmoothingEnabled = false; const band = Math.floor(face / 35);
  h.drawImage(I.dlx, (face % 35) * 64, (skin + band * 21) * 64, 64, 41, 0, 0, 64, 41);   /* the head only: everything below the chin is left off */
  const sc = .43; g.drawImage(hc, 0, 0, 64, 64, Math.round(dst[0] - 32 * sc), Math.round(dst[1] - 43 * sc), Math.round(64 * sc), Math.round(64 * sc));
  CER.figs.set(key, cv); return cv; }

/* the figure for an entry: your own driver from the creator if you made one, else their Deluxe driver. Deluxe faces map to the kit's expressions */
const CER_KX = { 3: 'cheering', 2: 'laughing', 1: 'angry', 75: 'smug', 13: 'sad', 12: 'wince', 76: 'tongue', 4: 'normal', 0: 'normal' };
function cerFigOf(e, pose, face) { return e.my ? kitBody(myDrv(), pose, CER_KX[face] || 'normal') : cerFig(e.skin, pose, face); }
/* little victory tunes, made here: a bright fanfare, a spooky organ in a minor key, a rock riff with drums, a jolly bounce */
function cerTune(style) { const C = AU.ctx; if (!C) return; const t0 = C.currentTime + .05, out = C.createGain(); out.gain.value = .22 * sv('vol'); out.connect(AU.bus);
  const note = (f, a, d, type, v = 1) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + a); g.gain.linearRampToValueAtTime(.5 * v, t0 + a + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + a + d); o.connect(g).connect(out); o.start(t0 + a); o.stop(t0 + a + d + .05); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), kick = a => { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(140, t0 + a); o.frequency.exponentialRampToValueAtTime(40, t0 + a + .15); g.gain.setValueAtTime(.8, t0 + a); g.gain.exponentialRampToValueAtTime(.001, t0 + a + .2); o.connect(g).connect(out); o.start(t0 + a); o.stop(t0 + a + .25); };
  const seq = { fanfare: [[60, 0, .18], [64, .18, .18], [67, .36, .18], [72, .54, .7], [67, 1.3, .16], [72, 1.46, 1.2]], spooky: [[57, 0, .4], [60, .4, .4], [64, .8, .4], [63, 1.2, .3], [69, 1.6, 1.4]],
    rock: [[52, 0, .15], [55, .15, .15], [57, .3, .3], [52, .6, .15], [55, .75, .15], [58, .9, .15], [57, 1.05, .6], [64, 1.7, 1.1]], jolly: [[67, 0, .14], [71, .16, .14], [74, .32, .14], [79, .48, .3], [76, .8, .14], [79, .96, .9]] }[style] || [];
  const type = { fanfare: 'square', spooky: 'sine', rock: 'sawtooth', jolly: 'triangle' }[style] || 'square';
  for (const [m, a, d] of seq) { note(hz(m), a, d, type, style === 'rock' ? .5 : .7); if (style !== 'jolly') note(hz(m + 7), a, d, type, .25); if (style === 'spooky') note(hz(m - 12), a, d * 1.2, 'triangle', .5); }
  if (style === 'rock' || style === 'fanfare') for (let a = 0; a < 2.6; a += .3) kick(a);
  setTimeout(() => { try { out.disconnect(); } catch (e) { } }, 4500); }
function cerCheer(big) { try { auNoiseHit(1400, .6, big ? 2.2 : 1.4, (big ? .35 : .2) * sv('vol'), 'bandpass'); setTimeout(() => auNoiseHit(2600, 1.5, .9, .12 * sv('vol'), 'bandpass'), 300); } catch (e) { } }

/* start it: called three seconds after you cross the line, in place of going straight to the recap. done() runs the recap */
function ceremonyStart(R, done) { if (CER.on) return; const st = rallyStandings(R), meFirst = st.length && st[0].me && R.ai;
  const won = meFirst && S.raceVictory !== false, pod = R.ai && S.racePodium !== false;
  if (!won && !pod) return done();
  const who = e => e.me ? rtSkinOf(true, 0) : rtSkinOf(false, e.A.n);
  const mine = S.raceMyDriver !== false && store.get('myDriver', null) && typeof kitBody === 'function';
  CER.top = st.slice(0, 3).map((e, i) => ({ my: !!(e.me && mine), skin: who(e), name: e.me ? 'YOU' : e.A.name, who: (RT_SKINS[who(e)] || {}).who || '', place: i + 1, time: e.fin ? fmtT(e.fin) : 'still racing', me: !!e.me }));
  CER.stages = (won ? ['won'] : []).concat(pod ? ['podium'] : []); CER.si = 0; CER.t = 0; CER.done = done; CER.on = true; CER.conf = []; CER.line = '';
  if (!CER.cv) { const cv = CER.cv = document.createElement('canvas'); cv.id = 'ceremony'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:45;cursor:pointer'; document.body.append(cv);
    const skip = e => { if (!CER.on) return; if (e && e.stopPropagation) e.stopPropagation(); cerNext(); };
    cv.addEventListener('pointerdown', skip); addEventListener('keydown', e => { if (CER.on && CER.t > .4) { e.preventDefault(); skip(e); } }, true); }
  for (const id of ['rallyhud', 'rallyboard', 'msg']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
  CER.cv.style.display = ''; cerEnter(); CER.last = performance.now(); requestAnimationFrame(cerFrame); }
function cerEnter() { const s = CER.stages[CER.si]; CER.t = 0; CER.conf = [];
  if (s === 'won') { const W = CER_WHO[CER.top[0].skin] || CER_WHO[0]; CER.line = W[6][Math.floor(Math.random() * W[6].length)]; cerTune(W[5]); cerCheer(true); if (typeof RADIO !== 'undefined' && RADIO.el) { CER.vol = RADIO.el.volume; RADIO.el.volume = CER.vol * .25; } }
  if (s === 'podium') cerCheer(false); }
function cerNext() { CER.si++; if (CER.si >= CER.stages.length) return cerEnd(); cerEnter(); }
function cerEnd() { CER.on = false; if (CER.cv) CER.cv.style.display = 'none'; if (typeof RADIO !== 'undefined' && RADIO.el && CER.vol !== undefined) { RADIO.el.volume = CER.vol; CER.vol = undefined; }
  for (const id of ['rallyhud', 'rallyboard', 'msg']) { const e = document.getElementById(id); if (e) e.style.visibility = ''; } const d = CER.done; CER.done = null; if (d) d(); }

function cerFrame(now) { if (!CER.on) return; requestAnimationFrame(cerFrame); const dt = Math.min(.05, (now - CER.last) / 1000); CER.last = now; CER.t += dt;
  /* a pad button skips too */ { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p), b = !!(gp && gp.buttons.some((x, i) => (i === 0 || i === 1 || i === 9) && x.pressed)); if (b && !CER.padWas && CER.t > .4) cerNext(); CER.padWas = b; }
  const s = CER.stages[CER.si], dur = s === 'won' ? 6 : 9; if (CER.t > dur) { cerNext(); return; }
  const cv = CER.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'); g.imageSmoothingEnabled = false; if (!cerReady()) return;
  const px = Math.max(2, Math.floor(Math.min(W / 300, H / 170))), t = CER.t;
  /* confetti */ if (CER.conf.length < 160) for (let i = 0; i < 4; i++) CER.conf.push({ x: Math.random() * W, y: -10, vx: (Math.random() - .5) * 60, vy: 60 + Math.random() * 120, c: ['#ffd23a', '#ff4a4a', '#4ad2ff', '#7ef07a', '#ffffff', '#ff8ae0'][Math.floor(Math.random() * 6)], r: Math.random() * 6, s: px * (1 + Math.random()) });
  const drawConf = () => { for (const c of CER.conf) { c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 8; g.fillStyle = c.c; g.fillRect(Math.round(c.x), Math.round(c.y), c.s, Math.max(1, Math.round(c.s * Math.abs(Math.sin(c.r))))); } CER.conf = CER.conf.filter(c => c.y < H + 10); };
  const trophyAt = (cx, cy, size) => { const f = Math.floor(t / .2) % 8; g.drawImage(CER.imgs.tro, f * 64, 0, 64, 64, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size); };
  const text = (str, x, y, size, col, al = 'center', outline = true) => { g.font = `bold ${size}px ui-monospace,monospace`; g.textAlign = al; g.textBaseline = 'middle'; if (outline) { g.lineWidth = Math.max(2, size / 7); g.strokeStyle = 'rgba(30,14,4,.9)'; g.strokeText(str, x, y); } g.fillStyle = col; g.fillText(str, x, y); };
  if (s === 'won') { const T0 = CER.top[0], Wd = CER_WHO[T0.skin] || CER_WHO[0], fade = Math.min(1, t * 3, (dur - t) * 3);
    g.globalAlpha = fade; g.fillStyle = 'rgba(30,16,2,.78)'; g.fillRect(0, 0, W, H);
    /* gold rays turning behind the winner */ g.save(); g.translate(W / 2, H * .55); g.rotate(t * .25); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? 'rgba(255,200,60,.16)' : 'rgba(255,230,120,.08)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.max(W, H), -Math.max(W, H) * .2); g.lineTo(Math.max(W, H), Math.max(W, H) * .2); g.fill(); } g.restore();
    /* YOU WON! drops in letter by letter and bounces */
    const word = 'YOU WON!', size = px * 24, sp = size * .72, x0 = W / 2 - sp * (word.length - 1) / 2;
    for (let i = 0; i < word.length; i++) { const a = t - i * .09; if (a < 0) continue; const drop = a < .35 ? (1 - a / .35) * H * .3 : Math.sin(Math.min(1, (a - .35) * 4) * Math.PI) * -px * 6 * Math.exp(-(a - .35) * 3), wob = Math.sin(t * 6 + i) * px * 1.5;
      text(word[i], x0 + i * sp, H * .12 - drop + wob, size, i % 2 ? '#ffd23a' : '#ffef9a'); }
    /* the winner, with the trophy over their head, celebrating their way */
    const sc = px * 2.1, st = Wd[4], ph = t * 5; let dy = 0, rot = 0, flip = 1;
    if (st === 'jump') dy = -Math.abs(Math.sin(ph * .7)) * px * 12; else if (st === 'wiggle') rot = Math.sin(ph * 1.2) * .12; else if (st === 'spin') flip = Math.cos(ph * .6) < 0 ? -1 : 1; else if (st === 'stomp') dy = -Math.max(0, Math.sin(ph)) * px * 8; else dy = Math.sin(ph * .4) * px * 6 - px * 10;
    const face = Math.floor(t * 1.5) % 3 === 2 ? 2 : 3, fig = cerFigOf(T0, 'trophy', face), cx = W / 2, cy = H * .6 + dy;
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(flip, 1); g.drawImage(fig, -32 * sc, -32 * sc, 64 * sc, 64 * sc); g.restore();
    trophyAt(cx, cy - 30 * sc + Math.sin(t * 9) * px, 22 * sc);   /* the Golden Apple Trophy, spinning, held high */
    text(T0.who.toUpperCase(), W / 2, H * .9, px * 9, '#fff'); text('“' + CER.line + '”', W / 2, H * .96, px * 6, '#ffd23a');
    drawConf(); g.globalAlpha = 1; }
  if (s === 'podium') { const fade = Math.min(1, t * 3, (dur - t) * 3); g.globalAlpha = fade; g.fillStyle = 'rgba(8,14,30,.72)'; g.fillRect(0, 0, W, H);
    text('PODIUM', W / 2, H * .1, px * 16, '#ffd23a');
    const bw = px * 80, base = H * .86, hts = { 1: px * 44, 2: px * 30, 3: px * 20 }, xs = { 1: W / 2, 2: W / 2 - bw * 1.05, 3: W / 2 + bw * 1.05 };
    for (const p of [2, 1, 3]) { const e = CER.top.find(x => x.place === p); if (!e) continue; const x = xs[p], h = hts[p], top = base - h, rise = Math.min(1, Math.max(0, (t - (3 - p) * .35) * 2.5));
      /* the block: wood, a darker band, the number */
      g.fillStyle = '#7a4a24'; g.fillRect(x - bw / 2, top, bw, h); g.fillStyle = '#5c3618'; g.fillRect(x - bw / 2, top, bw, px * 3); g.fillStyle = '#93602f'; g.fillRect(x - bw / 2 + px * 2, top + px * 4, px * 2, h - px * 6);
      text(String(p), x, top + h * .55, px * (p === 1 ? 22 : 18), '#f3dcb0');
      /* the driver on it: first holds the trophy, second waves (or sulks, depending), third makes the best of it */
      const sc = px * 1.6, hop = p === 1 ? -Math.abs(Math.sin(t * 3)) * px * 6 : 0, face = p === 1 ? (Math.floor(t * 1.4) % 3 === 2 ? 2 : 3) : p === 2 ? [1, 75, 13][Math.floor(t / 1.6 + e.skin) % 3] : [12, 76, 4][Math.floor(t / 1.4 + e.skin) % 3];
      const pose = p === 1 ? 'trophy' : p === 2 ? (Math.floor(t * 2.2) % 2 ? 'waveL' : 'waveR') : (Math.floor(t * 1.1) % 3 === 2 ? 'waveR' : 'stand'), fig = cerFigOf(e, pose, face), fy = top - 30 * sc + hop - (1 - rise) * H * .5;
      g.globalAlpha = fade * rise; g.drawImage(fig, x - 32 * sc, fy - 32 * sc, 64 * sc, 64 * sc); if (p === 1) trophyAt(x, fy - 30 * sc, 22 * sc); g.globalAlpha = fade;
      text(e.name + (e.who ? ' · ' + e.who : ''), x, base + px * 6, px * 5.5, e.me ? '#ffe24a' : '#fff'); text(e.time, x, base + px * 12, px * 5, 'rgba(255,255,255,.8)', 'center', false); }
    drawConf(); g.globalAlpha = 1; }
  text('any key, click or button to skip', W - px * 4, H - px * 4, px * 4, 'rgba(255,255,255,.5)', 'right', false); }
