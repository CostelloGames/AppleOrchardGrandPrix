/* ===== little scenes after a race: someone walks up to you in the car park =====
   A tiny scene player: a script says who is in it (sprite people from the cast sheet), where they start and walk to, what they say,
   and which camera to use for each line (a wide two-shot, then over the shoulder onto whoever is talking). Letterbox bars, captions,
   and any key / X skips it. The same player will run the story scenes; for now it plays a short random visit after arcade races:
   the sponsor rep, the mob, a commentator's ex-wife, a furious rival's family, a detective, Luigi's nonna, a reporter, a fan...
   Switch: S.arcScenes (on). Until the new characters' art exists, stand-ins from the existing cast play them. */
const SCENE = { on: false, t: 0, actors: {}, lines: [], li: -1, done: null, cv: null };
function sceneSay(who, text) { return { who, text }; }
/* the scripts: each returns { cast: { id: [sheet name, display name] }, visitor id, lines } */
const SCENE_LIB = [
  c => ({ cast: { v: ['Executive', 'SPONSOR REP'] }, lines: [['v', 'Wow, kid, you\'re amazing. Brimstone Brakes would LOVE to sponsor you.'], ['me', cpick(['Brimstone? Didn\'t your brakes kill my brother?', 'Where do I sign?', 'I\'m not a corporate asset, pal.'])], ['v', cpick(['Allegedly. Here\'s a hat.', 'Let\'s not dwell on the past. Let\'s dwell on your future. With our logo on it.', 'Everyone\'s a corporate asset, kid. Some of us just don\'t know it yet.'])], ['v', 'My card. Call me before somebody else does.']] }),
  c => ({ cast: { v: ['The suit', 'MAN IN A SUIT'], w: ['Bouncer', 'OTHER MAN IN A SUIT'] }, lines: [['v', 'Nice driving out there. Mr Carburetto enjoyed it.'], ['w', 'He\'d enjoy the next one more if you finished second.'], ['me', cpick(['And if I don\'t?', 'Who\'s Mr Carburetto?', 'I don\'t do second.'])], ['v', cpick(['Then Mr Carburetto gets sad. Nobody likes it when he\'s sad.', 'You don\'t want to know. Have a cannoli.', 'Everybody does second eventually, kid.'])]] }),
  c => ({ cast: { v: ['Cocktail dress', 'CHUCK\'S EX-WIFE'] }, lines: [['v', 'You\'re the one Chuck Throttle won\'t shut up about.'], ['me', 'The commentator?'], ['v', 'Ex-husband. Number two. He still owes me a boat.'], ['v', cpick(['Win the next one. It makes him cry on air. I love that.', 'Tell him Linda says hi. He\'ll know.', 'Ask him about Cabo, 1998. On air. Live.'])]] }),
  c => { const r = c.rival || 'Count Brakula'; return { cast: { v: ['Grandmother', r.toUpperCase() + '\'S MOTHER'] }, lines: [['v', `You! You're the one who keeps ramming my baby, ${r}!`], ['me', cpick(['He started it.', 'Rubbing is racing, ma\'am.', 'In my defence, he was in the way.'])], ['v', cpick(['He cried all the way home. He has a condition!', 'I\'ve put a curse on your truck. A small one. Your radio will only play polka.', 'You\'ll be hearing from my lawyer. Also my other son. He\'s bigger.'])]] }; },
  c => ({ cast: { v: ['Detective', 'DETECTIVE'] }, lines: [['v', 'Quick question. Where were you on lap three?'], ['me', 'On lap three. Of the race. Which you watched.'], ['v', cpick(['That\'s what they all say.', 'Uh-huh. And the hay bale? The hay bale has a family too.', 'Don\'t leave town. Unless it\'s for the next race. Then fine.'])]] }),
  c => ({ cast: { v: ['Grandmother', 'NONNA LIGANOWSKI'] }, lines: [['v', 'You! You make my Luigi turn RIGHT! He never turns right!'], ['me', 'Ma\'am, I didn\'t touch him.'], ['v', '*WHACK* That\'s for my Luigi.'], ['v', cpick(['Now eat something. You look thin.', 'Come for Sunday dinner. The family wants to... talk.', 'Next time, you let him win. Capisce?'])]] }),
  c => ({ cast: { v: ['Businesswoman', 'REPORTER'] }, lines: [['v', `Big result today! ${c.won ? 'A win!' : ORDS(c.place) + ' place!'} How does it feel?`], ['me', cpick(['Like driving a truck fast in a circle.', 'I\'d like to thank my truck. And no one else.', 'Hi Mum!'])], ['v', cpick(['...Riveting. Back to the studio.', 'And there you have it, folks. A true poet.', 'Any comment on the rumours about the mob?'])], ['me', 'The what now?']] }),
  c => ({ cast: { v: ['Boy', 'A FAN'] }, lines: [['v', 'Can you sign my... uh... I only have a sandwich.'], ['me', 'Sure, kid. Got a pen?'], ['v', cpick(['No. I just wanted you to see my sandwich.', 'Dad says you drive like a shopping trolley! I think you\'re great though.', 'When I grow up I want to crash just like you!'])]] }),
  c => ({ cast: { v: ['Mechanic', 'MECHANIC'] }, lines: [['v', 'Your truck\'s making a noise.'], ['me', 'What kind of noise?'], ['v', cpick(['An expensive one.', 'Sort of a "cling-clong-wheee". That\'s never good.', 'The kind that sounds like somebody loosened your wheel nuts on purpose.'])], ['me', '...On purpose?'], ['v', 'Forget I said anything.']] }),
  c => ({ cast: { v: ['Old man', 'OLD-TIMER'] }, lines: [['v', c.won ? 'Won, did ya? In my day we won with no brakes, no seatbelts and no teeth.' : 'Lost, did ya? In my day we lost with dignity. And no teeth.'], ['me', 'Okay.'], ['v', cpick(['Also, a man in a white suit was asking about you. Had a cat.', 'Watch out for the tyre people. They\'re not what they seem.', 'Got any gum?'])]] }),
  c => ({ cast: { v: ['Rockabilly', 'YOUR GIRLFRIEND'] }, lines: [['v', c.won ? 'You won! We can pay the rent!' : 'So... how are we paying the rent this month?'], ['me', cpick(['A sponsor wants me. Brimstone.', 'I\'ll win the next one.', 'I\'ve got a plan.'])], ['v', cpick(['Brimstone? The company that killed your brother? Is that hush money?', 'Babe, the baby\'s coming whether you win or not.', 'Your plans always end with us living in your truck.'])]] })];
/* the people: built from the character kit (shirt, trousers, shoes, head, hair, hat, glasses), stand-ins until the new art exists */
const SC_KIT = {
  'Executive': { head: 2, tone: 1, eyes: 1, brows: 3, mouth: 1, hair: 5, hairC: 1, fh: 0, fhC: 1, hat: 0, glasses: 0, shirt: 3, pants: 1, shoes: 0 },
  'The suit': { head: 2, tone: 2, eyes: 3, brows: 1, mouth: 0, hair: 2, hairC: 0, fh: 2, fhC: 0, hat: 0, glasses: 2, shirt: 3, pants: 1, shoes: 0 },
  'Bouncer': { head: 5, tone: 4, eyes: 3, brows: 1, mouth: 0, hair: 9, hairC: 0, fh: 3, fhC: 0, hat: 0, glasses: 2, shirt: 3, pants: 1, shoes: 0 },
  'Cocktail dress': { head: 4, tone: 0, eyes: 2, brows: 2, mouth: 3, hair: 1, hairC: 3, fh: 0, fhC: 0, hat: 0, glasses: 0, shirt: 6, pants: 4, shoes: 2 },
  'Grandmother': { head: 5, tone: 1, eyes: 0, brows: 0, mouth: 2, hair: 8, hairC: 4, fh: 0, fhC: 0, hat: 0, glasses: 1, shirt: 9, pants: 1, shoes: 0 },
  'Detective': { head: 1, tone: 2, eyes: 3, brows: 1, mouth: 0, hair: 0, hairC: 1, fh: 2, fhC: 1, hat: 7, glasses: 0, shirt: 4, pants: 3, shoes: 1 },
  'Businesswoman': { head: 0, tone: 3, eyes: 1, brows: 2, mouth: 3, hair: 7, hairC: 0, fh: 0, fhC: 0, hat: 0, glasses: 0, shirt: 3, pants: 1, shoes: 0 },
  'Boy': { head: 5, tone: 1, eyes: 2, brows: 0, mouth: 1, hair: 0, hairC: 2, fh: 0, fhC: 0, hat: 4, glasses: 0, shirt: 5, pants: 0, shoes: 2 },
  'Mechanic': { head: 3, tone: 3, eyes: 0, brows: 1, mouth: 0, hair: 13, hairC: 0, fh: 1, fhC: 0, hat: 4, glasses: 0, shirt: 4, pants: 0, shoes: 1 },
  'Old man': { head: 1, tone: 1, eyes: 3, brows: 1, mouth: 2, hair: 9, hairC: 4, fh: 1, fhC: 4, hat: 0, glasses: 1, shirt: 9, pants: 3, shoes: 1 },
  'Rockabilly': { head: 4, tone: 2, eyes: 2, brows: 2, mouth: 3, hair: 12, hairC: 0, fh: 0, fhC: 0, hat: 0, glasses: 0, shirt: 4, pants: 0, shoes: 3 } };
function scFig(k, pose, expr) { if (typeof kitReady === 'function' && !kitReady()) return null; try { if (k === 'me') { if (typeof ARC !== 'undefined' && ARC.lastRacer !== undefined && typeof cerFig === 'function') return cerFig(ARC.lastRacer, pose === 'stand' ? 'stand' : pose, 0); return kitBody(myDrv(), pose, expr); } return kitBody(SC_KIT[k] || SC_KIT['Executive'], pose, expr); } catch (e) { return null; } }
function sceneStart(ctx, done) { if (S.arcScenes === false) { if (done) done(); return; }
  const script = cpick(SCENE_LIB)(ctx || {});
  const A = { me: { kit: 'me', name: 'YOU', x: -.15, tx: .34 } }; let n = 0; for (const id in script.cast) { const [sheet, nm] = script.cast[id]; A[id] = { kit: sheet, name: nm, x: 1.15 + n * .1, tx: .62 + n * .14 }; n++; }
  if (typeof kitImgs === 'function') kitImgs(); if (typeof cerImgs === 'function') cerImgs(); SCENE.on = true; SCENE.t = 0; SCENE.actors = A; SCENE.done = done; SCENE.li = -1;
  SCENE.lines = script.lines.map((L, i) => ({ who: L[0], text: L[1], t0: 1.6 + i * 3.4 })); SCENE.end = 1.6 + SCENE.lines.length * 3.4 + 1.4;
  let cv = SCENE.cv; if (!cv) { cv = SCENE.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9000;cursor:pointer'; document.body.append(cv); cv.addEventListener('pointerdown', () => { if (SCENE.t > .5) sceneEnd(); }); }
  cv.style.display = 'block'; SCENE.last = performance.now(); sceneUI(true); requestAnimationFrame(sceneFrame); }
function sceneUI(on) { const e = document.getElementById('racemenu'); if (e) e.style.visibility = on ? 'hidden' : ''; if (typeof GM !== 'undefined' && GM.el) GM.el.style.visibility = on ? 'hidden' : ''; }
function sceneEnd() { if (!SCENE.on) return; SCENE.on = false; if (SCENE.cv) SCENE.cv.style.display = 'none'; sceneUI(false); const d = SCENE.done; SCENE.done = null; if (d) d(); }
/* night in the car park: the track view behind goes dark, a lamp, painted bays; the two of them walk in and talk */
function sceneFrame(now) { if (!SCENE.on) return; requestAnimationFrame(sceneFrame); const dt = Math.min(.05, (now - SCENE.last) / 1000); SCENE.last = now; SCENE.t += dt; const t = SCENE.t;
  const cv = SCENE.cv, W = cv.width = innerWidth, H = cv.height = innerHeight, g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.fillStyle = 'rgba(6,8,24,.9)'; g.fillRect(0, 0, W, H);
  const gy = H * .78; g.fillStyle = '#16161c'; g.fillRect(0, gy, W, H - gy); g.strokeStyle = '#c9b44a'; g.lineWidth = Math.max(2, H * .004); for (let k = -1; k < 9; k++) { const x = (k / 7) * W; g.beginPath(); g.moveTo(x, gy + 4); g.lineTo(x - W * .06, H); g.stroke(); }
  const lx = W * .5, lg = g.createRadialGradient(lx, gy, 10, lx, gy, H * .55); lg.addColorStop(0, 'rgba(255,220,140,.35)'); lg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2a2a30'; g.fillRect(lx - 4, H * .12, 8, gy - H * .12); g.fillStyle = '#ffe6a0'; g.fillRect(lx - 26, H * .11, 52, 10);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H * .09); g.fillRect(0, H * .91, W, H * .09);
  let li = -1; for (let i = 0; i < SCENE.lines.length; i++) if (t >= SCENE.lines[i].t0) li = i; const L = SCENE.lines[li];
  const A = SCENE.actors, sz = Math.round(H * .5 / 64) * 64 || 64;
  if (t > SCENE.end - 1.3) for (const k in A) if (k !== 'me') A[k].tx = 1.3;
  for (const k in A) { const a = A[k], d = a.tx - a.x, walking = Math.abs(d) > .004; if (walking) a.x += Math.sign(d) * Math.min(Math.abs(d), .32 * dt);
    const talking = L && L.who === k, expr = talking ? (/!|\?/.test(L.text) ? (k === 'me' ? 'shocked' : 'angry') : 'laughing') : 'normal';
    const img = scFig(a.kit, 'stand', expr); const bob = walking ? Math.abs(Math.sin(t * 9)) * sz * .03 : talking ? Math.abs(Math.sin(t * 6)) * sz * .012 : 0;
    if (img) g.drawImage(img, Math.round(a.x * W - sz / 2), Math.round(gy - sz + sz * .06 - bob), sz, sz);
    g.font = `bold ${Math.round(H * .022)}px ui-monospace,monospace`; g.textAlign = 'center'; g.fillStyle = talking ? (k === 'me' ? '#7ef07a' : '#ffd23a') : 'rgba(255,255,255,.5)'; g.fillText(a.name, a.x * W, gy - sz * .95); }
  if (L) { const fs = Math.round(H * .032); g.font = `bold ${fs}px ui-monospace,monospace`; g.textAlign = 'center'; const words = L.text.split(' '), rows = []; let r = ''; for (const w of words) { if (g.measureText(r + ' ' + w).width > W * .8 && r) { rows.push(r); r = w; } else r = r ? r + ' ' + w : w; } rows.push(r);
    rows.forEach((s, i) => { g.fillStyle = '#000'; g.fillText(s, W / 2 + 2, H * .955 - (rows.length - 1 - i) * fs * 1.15 + 2); g.fillStyle = '#fff'; g.fillText(s, W / 2, H * .955 - (rows.length - 1 - i) * fs * 1.15); }); }
  g.font = `${Math.round(H * .018)}px ui-monospace,monospace`; g.textAlign = 'right'; g.fillStyle = '#888'; g.fillText('any key / click / X: skip', W - 14, H * .06);
  if (t > SCENE.end) sceneEnd(); }
addEventListener('keydown', e => { if (SCENE.on && SCENE.t > .5) { e.preventDefault(); e.stopImmediatePropagation(); sceneEnd(); } }, true);
setInterval(() => { if (!SCENE.on || SCENE.t < .5) return; const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p); if (gp && gp.buttons.some(b => b && b.pressed)) sceneEnd(); }, 100);
/* after an arcade race: a visit in the car park, then the arcade menu (or straight on to the next race) */
if (typeof arcAfter === 'function') { const o = arcAfter; arcAfter = function () { const res = ARC.res, mem = typeof commMem === 'function' ? commMem() : null, top = mem ? Object.entries(mem.riv || {}).sort((a, b) => b[1] - a[1])[0] : null;
  const was = ARC.on, go = !!ARC.goNext; ARC.lastRacer = typeof arcRacer === 'function' ? arcRacer() : undefined; if (was && res && S.arcScenes !== false) ARC.goNext = false; o.apply(this, arguments);
  if (was && res && S.arcScenes !== false) sceneStart({ won: res.place === 1, place: res.place, rival: top && top[1] >= 2 ? top[0] : null }, () => { if (go && ARC.run) arcStart(); else if (GM.show) gmDraw(); }); }; }
