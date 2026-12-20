/* ===== the radio: music while you race =====
   Songs are kept as their own files beside the game (music/...), so the game itself stays small. The radio plays while a race is running and goes
   quiet in the menu; a button by the replay button turns it on and off, and Settings > Sound has its volume. */
const RADIO = { songs: [{ title: 'ONE LXST TIME', src: 'music/one_lxst_time.mp3', bpm: 103.34, beat0: .36 }]   /* tempo measured from the track, for cutting the recap on the beat */, i: 0, el: null, btn: null, shown: '' };
function radioAudio() { if (!RADIO.el) { const a = RADIO.el = new Audio(); a.preload = 'none'; a.onended = () => { RADIO.i = (RADIO.i + 1) % RADIO.songs.length; radioLoad(); a.play().catch(() => { }); }; } return RADIO.el; }
function radioLoad() { const a = radioAudio(), s = RADIO.songs[RADIO.i]; if (!a.src.endsWith(s.src)) a.src = s.src; }
function radioToast(t) { let d = document.getElementById('radiotoast'); if (!d) { d = document.createElement('div'); d.id = 'radiotoast'; d.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:30;font:bold 14px ui-monospace,monospace;color:#fff;background:rgba(10,10,20,.72);padding:6px 14px;border-radius:999px;pointer-events:none;transition:opacity .6s'; document.body.append(d); }
  d.textContent = '\u266B ' + t; d.style.opacity = 1; clearTimeout(RADIO.tt); RADIO.tt = setTimeout(() => d.style.opacity = 0, 3500); }
setInterval(() => { const a = radioAudio(), racing = typeof RALLY !== 'undefined' && RALLY.race && !(typeof MENU !== 'undefined' && MENU.open) && (!(typeof REPLAY !== 'undefined' && REPLAY.on) || (typeof RECAP !== 'undefined' && RECAP.on)), want = S.raceRadio !== false && racing && !(typeof INTRO !== 'undefined' && INTRO.playing);
  a.volume = clamp((S.raceRadioVol ?? 60) / 100 * sv('vol'), 0, 1);
  if (want && a.paused) { radioLoad(); a.play().then(() => { const s = RADIO.songs[RADIO.i]; if (RADIO.shown !== s.title) { RADIO.shown = s.title; radioToast(s.title); } }).catch(() => { }); }
  else if (!want && !a.paused) { a.pause(); RADIO.shown = ''; }
  let b = RADIO.btn; if (!b) { b = RADIO.btn = document.createElement('button'); b.style.cssText = 'position:fixed;left:12px;bottom:46px;z-index:21;font:13px ui-monospace,monospace;color:#fff;background:rgba(20,20,30,.75);border:0;border-radius:8px;padding:6px 10px;cursor:pointer'; b.onclick = () => { setS('raceRadio', S.raceRadio === false); if (S.raceRadio !== false) RADIO.shown = ''; }; document.body.append(b); }
  b.style.display = racing ? '' : 'none'; b.textContent = S.raceRadio === false ? '\u266B Radio off' : '\u266B ' + RADIO.songs[RADIO.i].title; }, 300);
