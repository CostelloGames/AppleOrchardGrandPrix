/* ===== sound: all made on the fly (engine, shocks, tyres, rain, night, cargo) ===== */
const AU = { ctx: null };
function audioStart() { if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = C; const out = C.createGain(); out.connect(C.destination); AU.out = out;
  const comp = C.createDynamicsCompressor(); comp.connect(out); AU.bus = comp;
  /* white noise */
  const nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.noiseBuf = nb;
  const noise = () => { const s = C.createBufferSource(); s.buffer = nb; s.loop = true; s.start(); return s; };
  const chain = (src, ...nodes) => { let a = src; for (const n of nodes) { a.connect(n); a = n; } return a; };
  const filt = (type, f, q = 1) => { const x = C.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
  /* engine: two detuned saws and a sub square, rough and filtered, plus a burble of noise */
  const eg = gain(0), ef = filt('lowpass', 400, 2), ws = C.createWaveShaper(), cur = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cur[i] = Math.tanh(x * 2.5); } ws.curve = cur;
  const o1 = C.createOscillator(), o2 = C.createOscillator(), o3 = C.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'square';
  const g1 = gain(.5), g2 = gain(.4), g3 = gain(.35); o1.connect(g1).connect(ws); o2.connect(g2).connect(ws); o3.connect(g3).connect(ws);
  const nB = chain(noise(), filt('bandpass', 180, 1.5), gain(.6)); nB.connect(ws); AU.burble = nB;
  ws.connect(ef).connect(eg).connect(AU.bus); o1.start(); o2.start(); o3.start(); AU.eng = { o1, o2, o3, ef, eg };
  /* low-range whine */
  const wo = C.createOscillator(); wo.type = 'triangle'; const wg = gain(0); wo.connect(wg).connect(AU.bus); wo.start(); AU.whine = { o: wo, g: wg };
  /* tyres: skid (squeal), gravel crunch, mud squelch */
  AU.skid = chain(noise(), filt('bandpass', 1100, 6), gain(0)); AU.skid.connect(AU.bus);
  AU.crunch = chain(noise(), filt('highpass', 1800, .7), filt('lowpass', 5000, .7), gain(0)); AU.crunch.connect(AU.bus);
  AU.mud = chain(noise(), filt('lowpass', 380, 3), gain(0)); AU.mud.connect(AU.bus);
  /* rain and wind */
  AU.rain = chain(noise(), filt('highpass', 500, .5), filt('lowpass', 6000, .5), gain(0)); AU.rain.connect(AU.bus);
  AU.wind = chain(noise(), filt('lowpass', 350, 1), gain(0)); AU.wind.connect(AU.bus);
  /* crickets: a high tone chopped into chirps */
  const co = C.createOscillator(); co.frequency.value = 4400; const cg = gain(0), am = gain(0); co.connect(am).connect(cg).connect(AU.bus); co.start(); AU.cricket = { g: cg, am };
  const lfo = C.createOscillator(); lfo.frequency.value = 28; const lg = gain(.5); lfo.connect(lg).connect(am.gain); lfo.start();
  AU.t = 0; }
/* one-shots */
function auNoiseHit(freq, q, dur, vol, type = 'bandpass') { const C = AU.ctx; if (!C || vol < .002) return; const s = C.createBufferSource(); s.buffer = AU.noiseBuf; const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = C.createGain(), t = C.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(f).connect(g).connect(AU.bus); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); }
function auTone(f0, f1, dur, vol, type = 'sine', vib = 0) { const C = AU.ctx; if (!C || vol < .002) return; const o = C.createOscillator(), g = C.createGain(), t = C.currentTime; o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); if (vib) { const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = vib; lg.gain.value = f0 * .04; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(AU.bus); o.start(t); o.stop(t + dur + .05); }
const sq = { t: [0, 0, 0, 0, 0, 0, 0, 0] };
function audioUpdate(dt) { if (!AU.ctx) return; const C = AU.ctx, t = C.currentTime, V0 = (S.vol ?? 100) / 100, T = DRIVE.plane ? planeAudio() : DRIVE.hoe ? HOE : TRUCK, set = (p, v, tc = .05) => { if (Number.isFinite(v)) p.setTargetAtTime(v, t, tc); };
  if (Number.isFinite(V0)) AU.out.gain.value = V0 * .8;
  /* engine */
  const tNear = DRIVE.foot && !DRIVE.plane && !DRIVE.hoe ? Math.max(0, Math.min(1, 1 - (V.len(V.sub(CAM.pos, TRUCK.body.x)) - 4) / 26)) : 1;   /* on foot, the truck's own noises fade with distance: none at 30 m */
  const f = T.rpm / 60 * 2, ve = (S.volEngine ?? 100) / 100 * tNear; set(AU.eng.o1.frequency, f); set(AU.eng.o2.frequency, f * 1.006); set(AU.eng.o3.frequency, f / 2);
  set(AU.eng.ef.frequency, 260 + T.throttle * 1500 + T.rpm * .12); set(AU.eng.eg.gain, (.05 + T.throttle * .1) * ve);
  set(AU.whine.o.frequency, T.rpm / 60 * 9); set(AU.whine.g.gain, T.low ? .015 * ve * Math.min(1, Math.abs(T.speed) / 3) : 0);
  /* tyres */
  let slide = 0, mud = 0, onDirt = 0; const vt = (S.volTyres ?? 100) / 100 * tNear, spd = Math.abs(T.speed);
  for (const w of T.wheels) { if (!w.contact) continue; const s = Math.abs(w.slip || 0) + Math.abs(w.vy || 0); if (w.gt === 2 || w.gt === 3) mud += Math.min(1, s * .15 + Math.abs(w.w) * .01); else if (w.gt <= 1 || w.gt === 5) { slide += Math.min(1, Math.max(0, w.slide) * .7 + Math.max(0, s - 1.5) * .1); onDirt += 1; } else onDirt += .5; }
  set(AU.skid.gain, Math.min(.12, slide * .03) * vt); set(AU.crunch.gain, Math.min(.05, spd * .004 * onDirt / 4) * vt); set(AU.mud.gain, Math.min(.2, mud * .05) * vt);
  /* rain, wind, crickets */
  const vr = (S.volRain ?? 100) / 100; set(AU.rain.gain, .06 * WX.rain * vr, .3); set(AU.wind.gain, (.03 * WX.wind + spd * .002) * vr, .3);
  AU.t += dt; const chirp = (Math.sin(AU.t * 1.3) > .3 && Math.sin(AU.t * 7) > 0) ? 1 : 0; set(AU.cricket.g.gain, chirp * .006 * (S.volNight ?? 100) / 100 * (1 - Math.min(1, WX.rain * .3)) * (1 - SKY.day), .02);
  /* shocks: squeaks when a corner moves fast, a clunk when it bottoms out */
  const vs = (S.volShocks ?? 100) / 100 * tNear;
  T.wheels.forEach((w, i) => { sq.t[i] -= dt; const cv = w.cv || 0; if (Math.abs(cv) > .35 && sq.t[i] <= 0) { sq.t[i] = .18 + Math.random() * .2; const f0 = 700 + Math.random() * 700; auTone(f0, f0 * (cv > 0 ? 1.25 : .8), .16 + Math.random() * .1, Math.min(.05, Math.abs(cv) * .02) * vs, 'triangle', 18);
      if (Math.random() < .4) auTone(220 + Math.random() * 120, 180, .25, Math.min(.03, Math.abs(cv) * .015) * vs, 'sawtooth', 9); }
    if (w.bump && !w.wasBump) auNoiseHit(140, 2, .25, .25 * vs, 'lowpass'); w.wasBump = w.bump; if (false) auNoiseHit(140, 2, .25, .25 * vs, 'lowpass'); });
  /* cargo bumps and knocks */
  const vc = (S.volCargo ?? 100) / 100 * tNear;
  for (const im of PHYS.impacts) { if (im.v < 1.3 || !((im.B && im.B.cargo) || (im.A && im.A.cargo))) continue; const wood = true; auNoiseHit(500 + Math.random() * 300, 2, .12, Math.min(.3, im.v * .03) * vc); if (wood) auTone(150 + Math.random() * 60, 110, .12, Math.min(.12, im.v * .015) * vc); }
  /* the tailgate rattle on rough ground */
  if (Math.abs(T.body.v[1]) > 1.2 && Math.random() < .15) auNoiseHit(2600, 8, .05, .03 * vc); }
/* pause: everything goes quiet (the engine, the effects and the radio), and comes back where it was on unpause; no frozen drone looping */
{ let mine = false, radioWas = false;
  setInterval(() => { const p = !!S.pause && S.pauseQuiet !== false, ctx = AU.ctx, el = typeof RADIO !== 'undefined' && RADIO.el;
    if (p && !mine) { mine = true; if (ctx && ctx.state === 'running') ctx.suspend(); radioWas = !!(el && !el.paused); if (radioWas) el.pause(); }
    else if (!p && mine) { mine = false; if (ctx && ctx.state === 'suspended') ctx.resume(); if (radioWas && el) el.play().catch(() => { }); radioWas = false; } }, 120); }
