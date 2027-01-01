/* ===== trucks talking, one at a time: comic speech bubbles =====
   Now and then (never two at once) a driver near you says something, in a bubble whose shape fits the moment:
   - rammed: a SPIKY starburst in red-hot yellow, shouted in heavy capitals, shaking
   - overtaken by you: a lumpy grey CLOUD, muttered ("...unbelievable")
   - overtaking you: a clean round bubble with a smug line, tail pointing back at them
   - flying through the air: a JAGGED scream that stretches as they go
   - just chatting: a little round bubble, lower case
   Half of them stay pinned in the air where they were said (you drive past the words), the other half ride along with the truck.
   They pop in with a bounce and pop out with a shrink. Seen from any camera except the replay. Switch: S.truckTalk (on). */
const TALK = { cur: null, next: 4, cool: {}, cv: null, lastPlace: {} };
const TALK_LINES = {
  ram: ['HEY! WATCH IT!', 'MY PAINT!!', 'YOU MANIAC!', 'OH, COME ON!', 'SERIOUSLY?!', 'THAT\'S IT. YOU\'RE DEAD.', 'I\'M TELLING MY MUM!', 'LEARN TO DRIVE!', 'WHAT IS WRONG WITH YOU?!', 'NOT THE BUMPER!'],
  passed: ['...unbelievable', '...lucky', 'enjoy it while it lasts', 'I let you have that', '...my tyres are cold', 'ugh.', 'I\'ll see you on the next bend', 'show-off'],
  pass: ['See ya!', 'Too slow!', 'Smell my exhaust!', 'Bye-bye!', 'Move over, rookie!', 'Coming through!', 'Is that your top speed?', 'Mirrors, kid. Check them.'],
  air: ['AAAAAAAH!', 'WHEEEEEE!', 'OH NO OH NO OH NO', 'MUMMY!', 'I CAN SEE MY HOUSE!', 'NOT AGAIN!'],
  chat: ['nice day for it', 'is it hot in here or is it me', 'I think I left the oven on', 'my nan could take this corner faster', 'who parked a hay bale there', 'smells like burnt clutch']};
const TALK_CODEC = ['HEY! WATCH WHERE YOU\'RE GOING, BUDDY!', 'DO THAT AGAIN. I DARE YOU.', 'YOU JUST SCRATCHED MY TRUCK!', 'I KNOW WHERE YOU PARK.', 'ARE YOU BLIND OR JUST STUPID?!', 'MY MOTHER IS WATCHING THIS!', 'THAT\'S GONNA COST YOU, PAL.', 'YOU WANT A WAR? YOU GOT ONE.', 'OH, IT IS ON NOW.', 'I\'M GONNA REMEMBER THAT.'];
const TALK_STYLE = { ram: 'spiky', passed: 'cloud', pass: 'round', air: 'jagged', chat: 'small' };
function talkSay(A, kind) { if (TALK.cur || S.truckTalk === false) return false; const L = TALK_LINES[kind], text = L[Math.floor(Math.random() * L.length)], B = A.body;
  const pin = Math.random() < .5, p0 = [B.x[0], B.x[1] + 2.6, B.x[2]];
  TALK.cur = { A, kind, text, t: 0, dur: 2.2 + text.length * .04, pin, p0, style: TALK_STYLE[kind] };
  /* rammed: his face pops up in a little screen in the corner, yelling at you (and you see who your rival is) */
  if (kind === 'ram' && S.talkCodec !== false) { const nick = typeof commNick === 'function' ? commNick(A) : A.name, mem = typeof commMem === 'function' ? commMem() : null; TALK.codec = { skin: A.special ? -1 : rtSkinOf(false, A.n), name: nick, text: cpick(TALK_CODEC), t: 0, riv: mem && mem.riv ? (mem.riv[nick] || 0) : 0, ...talkNum(A) }; } TALK.next = TIME + 5 + Math.random() * 6; TALK.cool[A.n] = TIME + 14; return true; }
frameStep('post', 'truck talk', dt => { if (TALK.codec) { TALK.codec.t += dt; if (TALK.codec.t > 3.2) TALK.codec = null; } const R = RALLY.race, live = R && R.st === 'run' && !(typeof REPLAY !== 'undefined' && REPLAY.on) && S.truckTalk !== false;
  if (TALK.cur) { TALK.cur.t += dt; if (TALK.cur.t > TALK.cur.dur || !live) TALK.cur = null; }
  talkDraw(); if (!live || TALK.cur || TIME < TALK.next) return;
  const me = TRUCK.body; if (!me || typeof AIS === 'undefined') return; const st = typeof rallyStandings === 'function' ? rallyStandings(R) : null;
  const place = {}; if (st) st.forEach((e, i) => { if (e.A) place[e.A.n] = i; else if (e.me) place.me = i; });
  const cand = AIS.filter(A => A.body && !A.ejected && (TALK.cool[A.n] || 0) < TIME && Math.hypot(A.body.x[0] - me.x[0], A.body.x[2] - me.x[2]) < 40);
  for (const A of cand) { const d = Math.hypot(A.body.x[0] - me.x[0], A.body.x[2] - me.x[2]), rv = Math.hypot(A.body.v[0] - me.v[0], A.body.v[2] - me.v[2]);
    if (d < 4 && rv > 3) { talkSay(A, 'ram'); break; }
    const up = A.body.dirW([0, 1, 0])[1], air = !A.wheels.some(w => w.contact); if (air && A.body.v[1] > 2 && up > .3 && Math.random() < .3) { talkSay(A, 'air'); break; }
    const was = TALK.lastPlace[A.n], now = place[A.n]; if (was !== undefined && now !== undefined && place.me !== undefined) {
      if (now > was && place.me < now && place.me >= was - 1 && d < 25) { talkSay(A, 'passed'); break; } if (now < was && place.me > now && d < 25) { talkSay(A, 'pass'); break; } } }
  for (const A of AIS) if (place[A.n] !== undefined) TALK.lastPlace[A.n] = place[A.n];
  if (!TALK.cur && cand.length && Math.random() < .004) talkSay(cand[Math.floor(Math.random() * cand.length)], 'chat'); });
/* drawing: the bubble at the projected spot, in its shape, popping in and out */
function talkDraw() { let cv = TALK.cv; if (!TALK.codec) { if (cv) cv.style.display = 'none'; return; }
  if (!cv) { cv = TALK.cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:13;pointer-events:none'; document.body.append(cv); }
  const W = innerWidth, H = innerHeight; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  cv.style.display = 'block'; talkCodec(g, W, H); }

/* the little screen: a framed, scan-lined picture of him in his cab, mouth going, his nickname and the grudge count under it */
/* his race number and his truck's paint, for the corner of the rivalry window, so you know which truck it was */
function talkNum(A) { try { const L = aiLivery(A), c = LK_COLS[L.paint] || [200, 200, 200], c2 = LK_COLS[L.paint2] || c; return { num: L.number != null && L.number !== '' ? String(L.number) : String(A.n + 2), pc: c, pc2: c2 }; } catch (e) { return { num: String(A.n + 2), pc: [200, 200, 200], pc2: [90, 90, 90] }; } }
function talkCodec(g, W, H) { const C = TALK.codec; if (!C) return; const t = C.t, slide = t < .25 ? t / .25 : t > 2.9 ? Math.max(0, (3.2 - t) / .3) : 1, I = typeof cerImgs === 'function' ? cerImgs() : null;
  const pw = Math.round(Math.min(W * .3, 300)), ph = Math.round(pw * .62), x = Math.round(W * .02 - (1 - slide) * (pw + 40)), y = Math.round(H * .2);
  g.save(); g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x - 6, y - 6, pw + 12, ph + 54); g.strokeStyle = '#7ef07a'; g.lineWidth = 3; g.strokeRect(x - 6, y - 6, pw + 12, ph + 54);
  const bg = g.createLinearGradient(x, y, x, y + ph); bg.addColorStop(0, '#173a26'); bg.addColorStop(1, '#0a1a10'); g.fillStyle = bg; g.fillRect(x, y, pw, ph);
  if (I && I.dlx && I.dlx.complete && C.skin >= 0) { const face = Math.floor(t * 7) % 2 ? 1 : 5, band = Math.floor(face / 35), s = ph / 41 * .95; g.imageSmoothingEnabled = false;
    const sh = Math.sin(t * 40) * (t < 1.2 ? 2 : .5); g.drawImage(I.dlx, (face % 35) * 64, (C.skin + band * 21) * 64, 64, 41, Math.round(x + pw / 2 - 32 * s + sh), Math.round(y + ph - 41 * s), Math.round(64 * s), Math.round(41 * s)); }
  /* the big race number in the top corner of his picture, on a plate in his truck's colours */
  if (C.num) { const nh = Math.round(ph * .42), rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`; g.font = `900 ${nh}px Impact, sans-serif`; const tw = g.measureText(C.num).width, bw = Math.round(tw + nh * .45), bh = Math.round(nh * 1.08), bx = x + pw - bw - 6, by = y + 6;
    g.fillStyle = rgb(C.pc); g.fillRect(bx, by, bw, bh); g.fillStyle = rgb(C.pc2); g.fillRect(bx, by + bh - Math.round(bh * .14), bw, Math.round(bh * .14)); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(bx, by, bw, bh);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, nh * .09); g.strokeStyle = '#111'; g.strokeText(C.num, bx + bw / 2, by + bh * .47); g.fillStyle = '#fff'; g.fillText(C.num, bx + bw / 2, by + bh * .47); g.textAlign = 'left'; g.textBaseline = 'top'; }
  g.fillStyle = 'rgba(126,240,122,.08)'; for (let yy = y; yy < y + ph; yy += 3) g.fillRect(x, yy, pw, 1);
  g.font = `900 ${Math.round(pw * .055)}px Impact, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#7ef07a'; g.fillText(String(C.name).toUpperCase() + (C.riv >= 2 ? '   ·   RIVAL x' + C.riv : ''), x + 4, y + ph + 6);
  g.font = `800 ${Math.round(pw * .058)}px 'Trebuchet MS', sans-serif`; g.fillStyle = '#fff'; const words = C.text.split(' '); let line = '', ly = y + ph + 26; for (const w of words) { if (g.measureText(line + ' ' + w).width > pw - 8 && line) { g.fillText(line, x + 4, ly); line = w; ly += pw * .065; } else line = line ? line + ' ' + w : w; } g.fillText(line, x + 4, ly);
  g.restore(); }
