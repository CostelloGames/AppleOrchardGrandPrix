/* ===== "oof": the wind knocked out of an ejected driver when he hits the ground =====
   Made here from sound waves: a short grunt (a buzzing voice through an "uh" vowel, its pitch falling) with a puff of breath, louder for a
   harder hit and for a closer camera, higher for the girl. One per hit, in the race and in the replay (not while scrubbing).
   Switch: Settings > Sound > Oof. */
function voxOof(p, vi, fem) { const C = AU.ctx; if (S.raceVoices === false || !C || C.state !== 'running' || (typeof SPR !== 'undefined' && SPR.pre)) return;
  if (typeof REPLAY !== 'undefined' && REPLAY.on && !(REPLAY.playing && REPLAY.speed > 0)) return;
  const d = V.len(V.sub(p, CAM.pos)), vol = sv('vol') * (S.raceVoiceVol ?? 1) * Math.min(1.4, .35 + vi / 12) * .7 / (1 + d / 12); if (vol < .01) return;
  const rate = typeof REPLAY !== 'undefined' && REPLAY.on ? clamp(Math.abs(REPLAY.speed) * (STUDIO.rate || 1), .3, 2) : 1, t = C.currentTime, len = .26 / Math.sqrt(rate);
  const f0 = (fem ? 330 : 175) * (.92 + Math.random() * .16) * rate, o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .62, t + len);
  const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len);
  for (const [f, k] of fem ? [[750, 1], [1300, .5]] : [[600, 1], [1050, .5]]) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f * rate; b.Q.value = 5; const bg = C.createGain(); bg.gain.value = k * 2.5; o.connect(b); b.connect(bg); bg.connect(g); }
  const n = C.createBufferSource(); n.buffer = AU.noiseBuf; const nb = C.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = 900 * rate; nb.Q.value = 1; const ng = C.createGain();
  ng.gain.setValueAtTime(vol * .9, t); ng.gain.exponentialRampToValueAtTime(.001, t + len * .6); n.connect(nb); nb.connect(ng); ng.connect(g);
  g.connect(AU.bus || AU.out); o.start(t); n.start(t, Math.random()); o.stop(t + len + .05); n.stop(t + len + .05); }
