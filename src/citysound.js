/* ---------- the city's sound downtown: traffic, cars going by, horns, footsteps, people talking, laughing and calling out ----------
   All made on the fly. It swells as you get to the street and fades away from it, is busiest by day, rowdier by the club at night and
   nearly silent at three in the morning. Every one-off sound sits where it comes from: left or right, near or far. */
const CITY = { on: false, t: 0, next: { car: 1, honk: 6, talk: .5, laugh: 4, shout: 8, step: 0 } };
function citySetup() { const C = AU.ctx; if (!C || CITY.on) return; CITY.on = true;
  const bus = C.createGain(); bus.gain.value = 0; bus.connect(AU.bus); CITY.bus = bus;
  /* the city's hum: brown-ish noise, low and wide, under everything */
  const src = C.createBufferSource(); src.buffer = AU.noiseBuf; src.loop = true; const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; lp.Q.value = .4;
  const lp2 = C.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 420; const g = C.createGain(); g.gain.value = .0; src.connect(lp).connect(lp2).connect(g).connect(bus); src.start(); CITY.hum = g;
  /* far-off chatter: a wash of voices, band-limited noise that breathes */
  const s2 = C.createBufferSource(); s2.buffer = AU.noiseBuf; s2.loop = true; s2.playbackRate.value = .73; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.1;
  const g2 = C.createGain(); g2.gain.value = 0; s2.connect(bp).connect(g2).connect(bus); s2.start(); CITY.crowd = g2; CITY.crowdF = bp; }
/* where a sound comes from: panned and quieter with distance */
function cityOut(x, z, vol) { const C = AU.ctx, p = C.createStereoPanner(), g = C.createGain(); const dx = x - CAM.pos[0], dz = z - CAM.pos[2], d = Math.hypot(dx, dz) || 1;
  const fw = V.norm(V.sub(CAM.at, CAM.pos)), rx = -fw[2], rz = fw[0]; p.pan.value = Math.max(-1, Math.min(1, (dx * rx + dz * rz) / d)); g.gain.value = vol / (1 + d * d / 60); g.connect(p).connect(CITY.bus); return g; }
/* a voice: a buzz at a speaking pitch through two moving vowel formants, chopped into syllables */
function cityVoice(x, z, { syl = 4, pitch = 140, vol = .5, laugh = false, shout = false } = {}) { const C = AU.ctx, t0 = C.currentTime + .02, out = cityOut(x, z, vol);
  const o = C.createOscillator(); o.type = 'sawtooth'; const f1 = C.createBiquadFilter(), f2 = C.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 6; f2.Q.value = 9;
  const env = C.createGain(); env.gain.value = 0; o.connect(f1); o.connect(f2); const m = C.createGain(); m.gain.value = 1; f1.connect(m); f2.connect(m); m.connect(env).connect(out);
  const V5 = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [440, 1020], [660, 1720]]; let t = t0;
  for (let i = 0; i < syl; i++) { const v = laugh ? [800, 1250] : V5[Math.floor(Math.random() * V5.length)], d = laugh ? .1 + Math.random() * .04 : shout ? .22 + Math.random() * .2 : .09 + Math.random() * .14;
    const p0 = pitch * (laugh ? 1.3 - i * .05 : shout ? 1.25 : .9 + Math.random() * .3), p1 = p0 * (shout && i === syl - 1 ? 1.35 : laugh ? .92 : .95 + Math.random() * .1);
    o.frequency.setValueAtTime(p0, t); o.frequency.linearRampToValueAtTime(p1, t + d); f1.frequency.setValueAtTime(v[0], t); f2.frequency.setValueAtTime(v[1], t);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(shout ? 1 : .7, t + .02); env.gain.setValueAtTime(shout ? 1 : .7, t + d * .7); env.gain.linearRampToValueAtTime(0, t + d);
    t += d + (laugh ? .05 : shout ? .06 : .03 + Math.random() * .08); }
  o.start(t0); o.stop(t + .1); }
/* a car going by: tyre roar and engine sweeping past, pitch dropping as it goes */
function cityCar(side) { const C = AU.ctx, t0 = C.currentTime, dur = 2.6 + Math.random() * 1.6, x = (typeof STR !== 'undefined' ? STR.cx : CAM.pos[0]) + side * 1.6;
  const src = C.createBufferSource(); src.buffer = AU.noiseBuf; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .9; const g = C.createGain(); g.gain.value = 0;
  const o = C.createOscillator(); o.type = 'sawtooth'; const og = C.createGain(); og.gain.value = .25; const of = C.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 300;
  const p = C.createStereoPanner(); src.connect(f).connect(g); o.connect(of).connect(og).connect(g); g.connect(p).connect(CITY.bus);
  const loud = (.16 + Math.random() * .2) / (1 + Math.abs(CAM.pos[0] - x) * .12), dir = Math.random() < .5 ? -1 : 1, rpm = 40 + Math.random() * 30;
  f.frequency.setValueAtTime(500, t0); f.frequency.linearRampToValueAtTime(1100, t0 + dur * .5); f.frequency.linearRampToValueAtTime(450, t0 + dur);
  o.frequency.setValueAtTime(rpm * 1.12, t0); o.frequency.linearRampToValueAtTime(rpm * .88, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(loud * .3, t0 + dur * .3); g.gain.linearRampToValueAtTime(loud, t0 + dur * .5); g.gain.linearRampToValueAtTime(0, t0 + dur);
  p.pan.setValueAtTime(-dir * .9, t0); p.pan.linearRampToValueAtTime(dir * .9, t0 + dur);
  src.start(t0, Math.random()); src.stop(t0 + dur + .1); o.start(t0); o.stop(t0 + dur + .1); }
function cityHonk(x, z) { const C = AU.ctx, t0 = C.currentTime, out = cityOut(x, z, .5), n = Math.random() < .35 ? 2 : 1, len = .18 + Math.random() * .5, base = 340 + Math.random() * 120;
  for (let k = 0; k < n; k++) for (const fr of [base, base * 1.26]) { const o = C.createOscillator(), g = C.createGain(), lp = C.createBiquadFilter(); o.type = 'square'; o.frequency.value = fr; lp.type = 'lowpass'; lp.frequency.value = 1800;
    const s = t0 + k * (len + .12); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.18, s + .015); g.gain.setValueAtTime(.18, s + len); g.gain.linearRampToValueAtTime(0, s + len + .03); o.connect(lp).connect(g).connect(out); o.start(s); o.stop(s + len + .05); } }
function cityStep(x, z, heel) { const C = AU.ctx, t0 = C.currentTime, s = C.createBufferSource(); s.buffer = AU.noiseBuf; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = heel ? 2600 : 900; f.Q.value = heel ? 4 : 1.5;
  const g = C.createGain(); g.gain.setValueAtTime(heel ? .5 : .35, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + (heel ? .05 : .08)); s.connect(f).connect(g).connect(cityOut(x, z, .6)); s.start(t0, Math.random()); s.stop(t0 + .1); }
/* now and then a real word, called out across the street */
const CITY_CALLS = ['Hey!', 'Yo!', 'Mike!', 'Taxi!', 'Hey, wait up!', 'Over here!', 'Come on!', 'Watch it!', 'Get outta here!', 'Yo, Danny!', 'Lisa!', 'Let\'s go!', 'What?', 'Hey, you!'];
function citySay(x, z, loud) { if (S.cityWords === false || !window.speechSynthesis || speechSynthesis.speaking) return; const d = Math.hypot(x - CAM.pos[0], z - CAM.pos[2]);
  const u = new SpeechSynthesisUtterance(CITY_CALLS[Math.floor(Math.random() * CITY_CALLS.length)]); u.volume = Math.min(1, loud * (S.vol ?? 100) / 100 * (+(S.volCity ?? 100)) / 100 / (1 + d * d / 120)); u.pitch = .7 + Math.random() * .8; u.rate = .95 + Math.random() * .3;
  const vs = speechSynthesis.getVoices().filter(v => /^en/.test(v.lang)); if (vs.length) u.voice = vs[Math.floor(Math.random() * vs.length)]; if (u.volume > .03) speechSynthesis.speak(u); }
{ const au = audioUpdate; audioUpdate = function (dt) { au(dt); try { if (!AU.ctx || typeof STR === 'undefined' || !STR.peds) return; citySetup(); const C = AU.ctx, now = C.currentTime;
  /* how much city: near the street, by the hour */
  const off = Math.max(0, Math.abs(CAM.pos[2] - STR.cz) - (STR.z1 - STR.z0) / 2) + Math.max(0, Math.abs(CAM.pos[0] - STR.cx) - 25), near = Math.max(0, 1 - off / 90);
  const h = typeof townHour === 'function' ? townHour() : 12, busy = h >= 2 && h < 6 ? .12 : h < 7 ? .35 : h < 20 ? 1 : .75, inside = (typeof inWH === 'function' && inWH(CAM.pos[0], CAM.pos[2])) ? .25 : 1;
  const club = typeof clubOpen === 'function' && clubOpen() && !(h >= 2 && h < 21) ? 1 : 0, K = near * inside * (+(S.volCity ?? 100)) / 100 * (S.citySound === false ? 0 : 1);
  CITY.bus.gain.setTargetAtTime(K * 1.4, now, .4); CITY.hum.gain.setTargetAtTime(.22 * busy, now, .6); CITY.crowd.gain.setTargetAtTime(.012 * busy * (1 + club), now, .6); CITY.crowdF.frequency.setTargetAtTime(700 + 400 * Math.sin(now * .37) * Math.sin(now * .11), now, .3);
  if (K < .02) return; const N = CITY.next; for (const k in N) N[k] -= dt;
  const out = STR.peds.filter(p => !(typeof townAway === 'function' && townAway(p))), near8 = out.filter(p => Math.hypot(p.x - CAM.pos[0], p.z - CAM.pos[2]) < 14), pick = L => L[Math.floor(Math.random() * L.length)];
  if (N.car <= 0) { cityCar(Math.random() < .5 ? -1 : 1); N.car = (2 + Math.random() * 6) / busy; }
  if (N.honk <= 0) { cityHonk(STR.cx + (Math.random() - .5) * 4, CAM.pos[2] + (Math.random() - .5) * 60); N.honk = (8 + Math.random() * 25) / busy; }
  if (N.talk <= 0 && near8.length) { const p = pick(near8); cityVoice(p.x, p.z, { syl: 3 + Math.floor(Math.random() * 8), pitch: Math.random() < .5 ? 110 + Math.random() * 40 : 190 + Math.random() * 50, vol: .45 }); N.talk = (.6 + Math.random() * 2.2) / Math.max(.3, Math.min(2, near8.length / 4)); }
  if (N.laugh <= 0 && near8.length) { const p = pick(near8); cityVoice(p.x, p.z, { syl: 4 + Math.floor(Math.random() * 4), pitch: Math.random() < .5 ? 130 : 230, vol: .5, laugh: true }); N.laugh = (5 + Math.random() * 12) / (1 + club); }
  if (N.shout <= 0 && out.length) { const p = pick(near8.length && Math.random() < .5 ? near8 : out); if (Math.random() < .45) citySay(p.x, p.z, .8); else cityVoice(p.x, p.z, { syl: 1 + Math.floor(Math.random() * 3), pitch: 150 + Math.random() * 90, vol: .9, shout: true }); N.shout = (6 + Math.random() * 16) / (busy * (1 + club)); }
  /* footsteps: the walkers near you, each on their own beat */
  for (const p of near8) { if (!p.mover || !p.walk) continue; p.stepT = (p.stepT ?? Math.random() * .5) - dt; if (p.stepT <= 0) { p.stepT = .5 / Math.max(.6, p.sp || 1); const d = Math.hypot(p.x - CAM.pos[0], p.z - CAM.pos[2]); if (d < 9) cityStep(p.x, p.z, (p.cast || 0) % 3 === 0); } }
  } catch (e) {} }; }
