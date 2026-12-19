/* ===== voices: ejected drivers scream, and the girlfriend in the old pickup tells you to slow down =====
   Screams are made here from sound waves (a buzzing voice through three "aaah" vowel filters, with a wobble, a crack and a little breath),
   one voice per flier, louder the closer the camera is. Some fliers shout "Oh my God, oh my God, oh my God!" instead, spoken by the
   browser's own speech voice. Every voice stops dead the moment the flier dies: when the heart gives out in the air, or on hitting the ground.
   In the replay the screams follow the replay (pitch down in slow motion, silent when paused). Switch: Settings > Sound > Voices. */
const VOX = { live: new Map(), say: null, gfT: 0, fast: 0, air: 0 };
function voxOn() { return S.raceVoices !== false && AU.ctx && AU.ctx.state === 'running'; }
function voxKind(ev) { return hash1(ev.t0 * 6.11 + ev.k * 2.9 + (ev.pas ? 1.3 : 0)) < .35 ? 'omg' : 'scream'; }
function voxFemale(ev) { return !!ev.pas; }
function voxMake(ev) { const C = AU.ctx, fem = voxFemale(ev), h = hash1(ev.t0 * 1.7 + ev.k), f0 = fem ? 620 + h * 180 : 330 + h * 110;
  const src = C.createOscillator(); src.type = 'sawtooth'; src.frequency.value = f0; const lfo = C.createOscillator(); lfo.frequency.value = 5.5 + h * 2; const lg = C.createGain(); lg.gain.value = f0 * .05; lfo.connect(lg); lg.connect(src.frequency);
  const out = C.createGain(); out.gain.value = 0; const F = fem ? [[1000, .9], [1550, .55], [3000, .3]] : [[820, .9], [1250, .55], [2650, .28]];
  for (const [f, g] of F) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 7; const gg = C.createGain(); gg.gain.value = g * 2.2; src.connect(b); b.connect(gg); gg.connect(out); }
  const n = C.createBufferSource(); n.buffer = AU.noiseBuf; n.loop = true; const nb = C.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = 2800; nb.Q.value = 1.2; const ng = C.createGain(); ng.gain.value = .18; n.connect(nb); nb.connect(ng); ng.connect(out);
  out.connect(AU.bus || AU.out); src.start(); lfo.start(); n.start(); return { src, lfo, n, out, f0, t: 0 }; }
function voxKill(v) { if (!v || !v.out) return; const C = AU.ctx, t = C.currentTime; v.out.gain.cancelScheduledValues(t); v.out.gain.setTargetAtTime(0, t, .025); const s = [v.src, v.lfo, v.n]; setTimeout(() => s.forEach(x => { try { x.stop(); } catch (e) { } }), 250); v.out = null; }
/* the browser's speech voice (no recordings): one line at a time */
function voxSpeak(text, fem, rate, pitch, vol) { if (typeof speechSynthesis === 'undefined' || S.raceVoices === false) return null; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text);
  const vs = speechSynthesis.getVoices(), want = fem ? /female|samantha|zira|victoria|karen|moira|tessa|fiona|susan|google us english/i : /male|daniel|alex|fred|david|mark|google uk english male/i, v = vs.find(x => /^en/i.test(x.lang) && want.test(x.name)) || vs.find(x => /^en/i.test(x.lang)); if (v) u.voice = v;
  u.rate = rate; u.pitch = pitch; u.volume = clamp(vol, 0, 1); speechSynthesis.speak(u); return u; } catch (e) { return null; } }
function voxTick(dt) { if (!voxOn()) { for (const v of VOX.live.values()) voxKill(v); VOX.live.clear(); return; }
  const rep = typeof REPLAY !== 'undefined' && REPLAY.on, L = rep ? ((REPLAY.rec && REPLAY.rec.ej) || []) : (EJ.live || []), now = rep ? REPLAY.t : TIME, playing = !rep || (REPLAY.playing && REPLAY.speed > 0), rate = rep ? Math.abs(REPLAY.speed) * (STUDIO.rate || 1) : 1;
  const seen = new Set();
  for (const ev of L) { const a = ejAt(ev, now); if (!a || a.st !== 'fly') continue; const hf = ejHeart(ev, a.dt); if (hf === 2) continue;   /* dead: silent */
    seen.add(ev); const d = V.len(V.sub(a.p, CAM.pos)), vol = sv('vol') * (S.raceVoiceVol ?? 1) * .5 / (1 + d / 10);
    if (!ev._vk) ev._vk = voxKind(ev) === 'omg' && !(VOX.say && VOX.say !== ev) && !rep ? 'omg' : 'scream';   /* one "oh my God" at a time: anyone else screams */
    if (ev._vk === 'omg') { if (!ev._said && playing && !rep && a.dt < .4) { ev._said = 1; VOX.say = ev; voxSpeak('Oh my God, oh my God, oh my God, oh my God!', voxFemale(ev), 1.45, voxFemale(ev) ? 1.9 : 1.4, vol * 3); } continue; }
    let v = VOX.live.get(ev); if (!v && playing) { v = voxMake(ev); VOX.live.set(ev, v); } if (!v || !v.out) continue;
    const C = AU.ctx, t = C.currentTime; v.t += dt; const breath = (a.dt % 1.6) > 1.42 ? .15 : 1, crack = hf === 1 ? .6 : 1, up = Math.min(1, a.dt / .12);   /* takes a breath now and then; in pain the voice chokes down */
    v.src.frequency.setTargetAtTime(v.f0 * crack * (1 + .08 * Math.sin(a.dt * 2.3)) * (.97 + Math.random() * .06) * clamp(rate, .3, 2), t, .03);
    v.out.gain.setTargetAtTime(playing ? vol * breath * up : 0, t, .03); }
  for (const [ev, v] of VOX.live) if (!seen.has(ev)) { voxKill(v); VOX.live.delete(ev); }
  /* the "oh my God" stops the moment that flier dies */
  if (VOX.say && !seen.has(VOX.say)) { try { speechSynthesis.cancel(); } catch (e) { } VOX.say = null; }
  /* the girlfriend: riding in the old pickup while you drive flat out or get air, now and then she tells you to slow down */
  if (rep || !TRUCK.body || rtSkinOf(true, 0) !== 18 || (typeof ejNow === 'function' && (ejNow(0) || ejNow(0, 1))) || !(RALLY.race && RALLY.race.st !== 'count')) return;
  const kmh = Math.abs(TRUCK.speed || 0) * 3.6, airb = (TRUCK.wheels || []).every(w => !w.contact); VOX.fast = kmh > 85 ? VOX.fast + dt : 0; VOX.air = airb ? VOX.air + dt : 0; VOX.gfT -= dt;
  if (VOX.gfT <= 0 && (VOX.fast > 2.5 || VOX.air > .45) && !(typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking)) {
    const lines = VOX.air > .45 ? ['Oh my God!', 'Babe! Babe!', 'What are you doing?!', 'We are gonna die!'] : ['Slow down!', 'Babe, slow down!', "You're going way too fast!", 'Can you please slow down?', 'Oh my God, slow down!', "I'm gonna be sick!"];
    voxSpeak(lines[Math.floor(Math.random() * lines.length)], true, 1.15, 1.7, sv('vol') * (S.raceVoiceVol ?? 1)); VOX.gfT = 9 + Math.random() * 10; VOX.fast = 0; VOX.air = 0; } }
{ const o = updateCamera; updateCamera = function (dt) { o(dt); try { voxTick(dt); } catch (e) { console.warn('voices', e); } }; }
