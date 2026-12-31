/* ===== the commentators: Chuck Throttle and Dale "Gearbox" Gearhart, two headsets in the booth over the start line =====
   They open every race (the track, the weather, the field, who's in the crowd, old grudges) and call it as it happens: overtakes, crashes,
   people thrown out, trips off the course, last laps, the finish. They remember: who keeps hitting whom (the rivalries), who won and who
   crashed last time, and they bring it back up in later races. Lines are built from pieces (each driver's nickname, family and gag, each
   kind of event, two voices answering each other) so they rarely repeat.
   Shown as captions at the bottom of the screen; spoken aloud too with the browser's own voices if "speak" is on.
   Switches: S.commOn (on), S.commVoice (off), S.commChat ('normal' | 'chatty' | 'quiet'). */
const COMM = { q: [], cur: null, until: 0, next: 0, el: null, race: null, seen: {}, hits: {}, lastPlace: 0, lastLead: null, mem: null };
const COMM_NAMES = ['CHUCK', 'DALE'];
/* every driver: nickname, who's in the crowd for them, their running gag */
const COMM_CAST = {
  Racer: ['"Pole Position" Pete', 'his dad, stopwatch in hand at the fence', 'has an excuse card ready for every loss'],
  Soldier: ['Sergeant Skid', 'his mum, saluting every lap', 'calls every corner a tactical objective'],
  Mummy: ['Ramses the Unwrapped', 'his great-great-great-great-grand-niece, the archaeologist who wants him back in the museum', 'leaves a trail of bandage on every jump'],
  Chef: ['Chef Burnout', 'his sous-chef with an egg timer', 'rates every crash out of ten like a dish'],
  Dracula: ['Count Brakula', 'Mrs Dracula under her black parasol', 'complains about the sun'],
  Skull: ['Bonehead', 'his twin, also a skull', 'says he has nothing to lose'],
  Skeleton: ['Rattles', 'his dog, still trying to steal his leg', 'falls to pieces on every landing'],
  Werewolf: ['Full Moon Marv', 'his mum, with a lint roller', 'gets faster the later it gets'],
  Hazmat: ['Glowstick', 'his landlord, asking what is in the barrels', 'nobody will stand next to him on the podium'],
  Nightmare: ['Nightmare', 'nobody. Nobody has ever seen his family', 'makes the whole booth go quiet'],
  Cabbie: ['Meter Running', 'his dispatcher on the radio, still sending him fares', 'swears he knows a shortcut'],
  Elvis: ['The King of the Ring', 'his son the Elvis impersonator, who says he is the real one', 'thanks everyone very much on every overtake'],
  Devil: ['Old Scratch', 'his mother-in-law, and even he is scared of her', 'offers everyone a deal before the start'],
  Waiter: ['Silver Service Steve', 'his manager, docking his pay', 'has never spilled a drink off that dashboard tray'],
  Shepherd: ['Baa-ram Ewe', 'his flock up on the hill', 'brakes for sheep that are not there'],
  Lifeguard: ['Rescue Rachel', 'her surf club in matching red caps', 'blows the whistle on dangerous driving, including her own'],
  Chaser: ['Twister Tess', 'her weatherman brother, wrong again', 'gets faster in the rain'],
  Astronaut: ['Major Momentum', 'Mission Control on the radio', 'treats every jump like a launch'],
  'Teen couple': ['The Lovebirds', 'her dad, glaring from the stands', 'argue about directions the whole way round'],
  Gentleman: ['Sir Reginald Slipstream', 'his butler with a pot of tea', 'apologises to everyone he passes'],
  Devil2: ['The Devil himself', 'half of Hell, in the cheap seats', 'never loses a deal'], Reaper: ['The Reaper', 'a long queue of former customers', 'is always early'] };
const cpick = a => a[Math.floor(Math.random() * a.length)];
function commWho(A) { if (!A) return null; if (A.special === 'devil') return 'Devil2'; if (A.special === 'reaper') return 'Reaper'; return (RT_SKINS[rtSkinOf(false, A.n)] || {}).who || null; }
function commNick(A) { const w = commWho(A), c = COMM_CAST[w]; return c ? c[0] : (A && A.name) || 'somebody'; }
function commMe() { if (typeof ARC !== 'undefined' && ARC.on) { const c = COMM_CAST[(RT_SKINS[S.raceSkin | 0] || {}).who]; if (c) return c[0]; } return cpick(['the kid', 'our rookie', 'the local hero', 'the youngster', 'the hometown kid']); }
function commMem() { if (!COMM.mem) COMM.mem = store.get('commMem', null) || { riv: {}, last: null, races: 0 }; return COMM.mem; }
function commSave() { store.set('commMem', COMM.mem); }
/* say: a line or a back-and-forth (an array of [speaker, text]); important lines jump the queue */
function commSay(lines, important) { if (S.commOn === false) return; if (!Array.isArray(lines[0])) lines = [lines]; if (important) COMM.q.unshift(...lines); else if (COMM.q.length < 4) COMM.q.push(...lines); }
function commShow(L) { let el = COMM.el; if (!el) { el = COMM.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:14;max-width:min(720px,90vw);font:bold 15px ui-monospace,monospace;color:#fff;background:rgba(10,10,20,.72);border:1px solid rgba(255,210,58,.5);border-radius:10px;padding:7px 12px;pointer-events:none;text-shadow:0 1px 2px #000;display:none'; document.body.append(el); }
  el.innerHTML = `<span style="color:${L[0] ? '#7ecbff' : '#ffd23a'}">🎙 ${COMM_NAMES[L[0]]}:</span> ${L[1]}`; el.style.display = 'block';
  if (S.commVoice === true && window.speechSynthesis) try { const u = new SpeechSynthesisUtterance(L[1].replace(/<[^>]+>/g, '')), vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); if (vs.length) u.voice = vs[(L[0] * 3) % vs.length]; u.pitch = L[0] ? 1.15 : .85; u.rate = 1.08; u.volume = .9; speechSynthesis.speak(u); } catch (e) { } }
frameStep('post', 'commentary', dt => { const R = RALLY.race;
  if (!R || S.commOn === false || (typeof REPLAY !== 'undefined' && REPLAY.on)) { if (COMM.el) COMM.el.style.display = 'none'; if (!R) COMM.race = null; return; }
  if (R !== COMM.race) commNewRace(R);
  if (TIME > COMM.until) { if (COMM.el) COMM.el.style.display = 'none'; const L = COMM.q.shift(); if (L) { commShow(L); COMM.until = TIME + 2 + L[1].length * .045; } }
  commWatch(R, dt); });
/* the opening: welcome, the track, the weather, a driver to watch, a family in the crowd, an old grudge */
function commNewRace(R) { COMM.race = R; COMM.q = []; COMM.seen = {}; COMM.hits = {}; COMM.lastPlace = 0; COMM.lastLead = null; COMM.next = 0; const M = commMem(); M.races++;
  const trk = (RALLY.course && RALLY.course.name) || 'this track', look = (typeof rtMap === 'function' && rtMap().name) || '', A = (AIS || []).filter(a => a.body), rnd = () => cpick(A), me = commMe();
  const wx = WX && WX.rain > .5 ? cpick(['and it is absolutely bucketing down', 'and the rain is coming sideways', 'in the wet, so hold on to your hats']) : WX && WX.rain > .1 ? cpick(['with a bit of drizzle about', 'and it is spitting rain']) : cpick(['on a beautiful day for it', 'and the track is bone dry', 'under clear skies']);
  commSay([[0, cpick([`Good evening and welcome to ${trk}! I'm Chuck Throttle.`, `Welcome, race fans, to ${trk}! Chuck Throttle here.`, `Hello and welcome! It's ${trk}, ${wx}. Chuck Throttle with you.`, `We are LIVE at ${trk}! Chuck Throttle in the booth.`])],
    [1, cpick([`And I'm Dale Gearhart. Chuck, ${wx}.`, `Dale Gearhart alongside you. ${look ? 'They\'ve dressed it up as ' + look + ' today.' : ''}`, `Dale "Gearbox" Gearhart. ${A.length + 1} trucks on the grid, Chuck.`, `Dale here. ${A.length + 1} of them, and only one trophy.`])]], true);
  if (A.length) { const x = rnd(), c = COMM_CAST[commWho(x)];
    if (c) commSay([[0, cpick([`Keep an eye on ${c[0]} today.`, `${c[0]} is looking sharp on the grid.`, `I'm told ${c[0]} hasn't slept all week.`])], [1, cpick([`And ${c[1]} is in the crowd.`, `I spotted ${c[1]} on the way in.`, `Yes, and in the stands, ${c[1]}.`])]]);
    const y = rnd(), d = COMM_CAST[commWho(y)]; if (d && y !== x) commSay([0, cpick([`${d[0]}, of course, ${d[2]}.`, `Classic ${d[0]}: ${d[2]}.`])]); }
  /* last time, and old grudges */
  if (M.last) commSay([1, cpick([`Last time out, ${M.last.win} took the win${M.last.you ? ', and ' + me + ' came home ' + M.last.you : ''}.`, `Remember last race? ${M.last.win} won it${M.last.crash ? ', and ' + M.last.crash + ' crashed out spectacularly' : ''}.`])]);
  const top = Object.entries(M.riv).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= 2 && A.some(a => commNick(a) === top[0]))
    commSay([[0, cpick([`Now, there's bad blood between ${me} and ${top[0]}.`, `${top[0]} is on the grid, Dale. You know what that means.`, `These two again: ${me} and ${top[0]}. ${top[1]} run-ins and counting.`])], [1, cpick(['Somebody get the popcorn.', 'I wouldn\'t want to be in either cab.', 'Last time they nearly came to blows on the podium.', 'Security\'s been told to stand by.'])]]);
  commSay([0, cpick(['Here comes the countdown...', 'Engines are screaming. Here we go!', 'Lights are coming on...'])]); }
/* during the race */
function commWatch(R, dt) { if (R.st !== 'run' && R.st !== 'done') return; const A = (AIS || []).filter(a => a.body), M = commMem(), me = commMe(), B = TRUCK.body;
  const st = typeof rallyStandings === 'function' ? rallyStandings(R) : null; if (!st) return; const place = st.findIndex(e => e.me) + 1, lead = st[0];
  if (R.st === 'done') { if (!COMM.seen.fin) { COMM.seen.fin = true; const w = lead.me ? me : commNick(lead.A), crash = COMM.seen.crashName || null;
      M.last = { win: w, you: lead.me ? '' : ORDS(place), crash }; commSave();
      commSay(lead.me ? [[0, cpick([`${me.toUpperCase()} WINS IT! What a drive!`, `And ${me} takes the chequered flag!`, `It's ${me}! Unbelievable!`])], [1, cpick(['They\'ll be talking about that one for years.', 'Somebody call the trophy engraver.', 'I need a lie down, Chuck.'])]]
        : [[0, cpick([`${w} takes the win!`, `Chequered flag for ${w}!`])], [1, cpick([`And ${me} comes home ${ORDS(place)}.`, `${ORDS(place)} for ${me}. Next time, kid.`, `${me} in ${ORDS(place)}. Not bad. Not good, but not bad.`])]], true);
      const top = Object.entries(M.riv).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= 3) commSay([1, cpick([`And look at ${top[0]} staring daggers at ${me}.`, `${top[0]} is NOT happy with ${me}, Chuck.`])]); }
    return; }
  if (TIME < COMM.next) { commTrack(R, A, B, me, M); return; }
  /* places */
  if (COMM.lastPlace && place < COMM.lastPlace) { const passed = st[place] && st[place].A ? commNick(st[place].A) : 'one'; COMM.next = TIME + 5;
    commSay([[0, cpick([`${me} goes past ${passed}!`, `Up the inside of ${passed}! ${me} is through!`, `Look at that! ${me} into ${ORDS(place)}!`, `${passed} never saw that coming.`])], [1, cpick(['Beautiful move.', 'Cheeky!', `${ORDS(place)} place now.`, 'That\'s racing!', 'Oh, they won\'t like that.'])]]); }
  else if (COMM.lastPlace && place > COMM.lastPlace && Math.random() < .5) { COMM.next = TIME + 6; commSay([1, cpick([`${me} loses a place there.`, `Down to ${ORDS(place)} for ${me}.`, `${me} getting swallowed up.`, 'Oh, a bit of a moment for the kid.'])]); }
  if (!lead.me && lead.A && COMM.lastLead && COMM.lastLead !== lead.A) { COMM.next = TIME + 5; commSay([0, cpick([`${commNick(lead.A)} takes the lead!`, `New leader: ${commNick(lead.A)}!`])]); }
  COMM.lastPlace = place; COMM.lastLead = lead.me ? 'me' : lead.A;
  if (R.off && !COMM.seen.off) { COMM.seen.off = true; COMM.next = TIME + 6; commSay([[0, cpick([`${me} is off in the weeds!`, `Where's ${me} going? That's not the track!`, `${me} taking the scenic route.`])], [1, cpick(['Sightseeing, Chuck.', 'The track is the grey bit, kid.', 'Bold strategy.', 'If you wanted to see the countryside, buy a bike.'])]]); }
  if (!R.off) COMM.seen.off = false;
  if (R.lap === R.laps && !COMM.seen.last && R.laps > 1) { COMM.seen.last = true; COMM.next = TIME + 5; commSay([0, cpick(['FINAL LAP!', 'Last time round!', 'One more lap! This is it!'])], true); }
  commTrack(R, A, B, me, M);
  /* a bit of colour now and then */
  if (TIME > (COMM.seen.chat || 0) && S.commChat !== 'quiet') { COMM.seen.chat = TIME + (S.commChat === 'chatty' ? 9 : 16) + Math.random() * 8; const x = cpick(A), c = x && COMM_CAST[commWho(x)];
    if (c) commSay(cpick([[[0, `${c[0]} running ${ORDS((st.findIndex(e => e.A === x) + 1) || 1)}.`], [1, cpick([`And ${c[1]} looks thrilled.`, `I bet ${c[1]} has something to say about that.`, `Typical ${c[0]}: ${c[2]}.`])]],
      [[1, cpick([`Fun fact, Chuck: ${c[0]} ${c[2]}.`, `Did you know ${c[0]} ${c[2]}?`])], [0, cpick(['I did not know that.', 'You learn something every race.', 'That explains a lot.'])]],
      [[0, cpick(['Lovely day for it.', 'The crowd is on its feet!', 'Smell that? Burning rubber.'])], [1, cpick(['Is it? I hadn\'t noticed.', 'That\'s the hot dogs, Chuck.', 'Couldn\'t agree more.'])]]])); } }
/* contact: who's hitting whom (the rivalries), and crashes */
function commTrack(R, A, B, me, M) { if (!B) return;
  for (const x of A) { const d = Math.hypot(x.body.x[0] - B.x[0], x.body.x[2] - B.x[2]); if (d > 3.6) continue; const rv = Math.hypot(x.body.v[0] - B.v[0], x.body.v[2] - B.v[2]); if (rv < 3.5) continue;
    const key = commNick(x); if (TIME < (COMM.hits[key] || 0)) continue; COMM.hits[key] = TIME + 4; M.riv[key] = (M.riv[key] || 0) + 1; commSave(); const n = M.riv[key];
    commSay(n === 1 ? [[0, cpick([`Contact! ${me} and ${key} trading paint!`, `Ooh, ${me} and ${key} touch!`, `Bang! ${key} and ${me}!`])], [1, cpick(['Rubbing is racing.', 'That\'ll leave a mark.', 'Insurance forms at the ready.'])]]
      : n < 4 ? [[0, cpick([`${me} and ${key} again!`, `That's twice now with ${key}!`, `${key} and ${me}, at it AGAIN.`])], [1, cpick([`Those two have beef, Chuck.`, `There's history there.`, `${key} must have done something to the kid's mum.`, 'Somebody separate them.'])]]
      : [[0, cpick([`${n} times now! ${me} and ${key}!`, `It's a feud, Dale! An actual feud!`, `${key} again! These two can't stay apart!`])], [1, cpick([`I'm told they don't even send each other Christmas cards any more.`, `This rivalry goes back ${M.races} races.`, `${key} will be fuming on the podium.`, 'Grudge match of the season.'])]], true); }
  for (const x of A) { const up = x.body.dirW([0, 1, 0])[1]; if (up < -.2 && !x.commRolled) { x.commRolled = TIME; COMM.seen.crashName = commNick(x); commSay([[0, cpick([`${commNick(x)} is over! Upside down!`, `Big crash for ${commNick(x)}!`, `${commNick(x)} rolls it!`])], [1, cpick(['Oh, that\'s gonna hurt.', 'Wheels on the wrong side, that.', 'That\'s a ten from the Chef.', 'Somebody check the crowd for family.'])]], true); } if (up > .5 && x.commRolled && TIME - x.commRolled > 5) x.commRolled = 0; } }
/* thrown out of the truck */
if (typeof ejStart === 'function') { const o = ejStart; ejStart = function (k, T) { const r = o.apply(this, arguments); try { const who = k === 0 ? commMe() : commNick(AIS[k - 1]);
  commSay([[0, cpick([`${who} has been THROWN OUT of the truck!`, `${who} is airborne! Without the truck!`, `There goes ${who}!`])], [1, cpick(['Seatbelts, people.', 'Ten for distance, two for landing.', 'Somebody fetch a ladder.', 'And the truck carries on without them!'])]], true); } catch (e) { } return r; }; }
