/* ===== 3D sound for every truck: in the replay, the intro reel and races =====
   Each truck has its own engine (two rough saws and a sub, filtered by how hard it's working) and tyre noise, placed in 3D where the truck is,
   heard from wherever the camera is: louder close up, quieter far off, panned left and right, with a Doppler drop in pitch as it blasts past
   a roadside camera. In the replay the trucks' engines come from the recording (throttle, speed, sliding); your own engine is heard from
   your truck too (the usual in-car engine sound is off while the replay plays). Big hits thump where they happen.
   Switch: Settings > "3D truck sounds" (sound3d). */
const AU3 = { voices: [], lastImp: [] };
function au3Voice(C) { const g = v => { const n = C.createGain(); n.gain.value = v; return n; }, ws = C.createWaveShaper(), cur = new Float32Array(256); for (let i = 0; i < 256; i++) cur[i] = Math.tanh((i / 128 - 1) * 2.4); ws.curve = cur;
  const o1 = C.createOscillator(), o2 = C.createOscillator(), o3 = C.createOscillator(); o1.type = o2.type = 'sawtooth'; o3.type = 'square'; o1.connect(g(.5)).connect(ws); o2.connect(g(.4)).connect(ws); o3.connect(g(.35)).connect(ws);
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; const eg = g(0), pan = C.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = 5; pan.maxDistance = 600; pan.rolloffFactor = 1.15;
  ws.connect(lp).connect(eg).connect(pan); pan.connect(AU.bus);
  const ns = C.createBufferSource(); ns.buffer = AU.noiseBuf; ns.loop = true; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 5; const sg = g(0); ns.connect(bp).connect(sg).connect(pan);
  const cs = C.createBufferSource(); cs.buffer = AU.noiseBuf; cs.loop = true; const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1600; const cg = g(0); cs.connect(hp).connect(cg).connect(pan);
  o1.start(); o2.start(); o3.start(); ns.start(); cs.start(); return { o1, o2, o3, lp, eg, sg, cg, pan }; }
/* a truck's revs worked out from its speed through the gears (the recording keeps speed and throttle, not revs) */
function au3Rpm(spd, thr) { const s = Math.abs(spd); if (s < 1.2) return 850 + thr * 3200; const G = [0, 7, 13, 20, 28, 38, 1e9]; let g = 0; while (s > G[g + 1]) g++; const f = (s - G[g]) / Math.min(14, G[g + 1] - G[g]); return 1500 + Math.min(1, f) * 3600 + thr * 500; }
function au3Cars() { const out = [];
  if (typeof REPLAY !== 'undefined' && REPLAY.on && REPLAY.rec) { const rec = REPLAY.rec, F = rec.frames; for (let k = 0; k < rec.n; k++) { const c = recCar(rec, k, REPLAY.t); if (!c) continue; const rt = Q.rot(c.q, [0, 0, 1]), side = c.v[0] * rt[0] + c.v[1] * rt[1] + c.v[2] * rt[2];
      out.push({ k, p: c.p, v: c.v, thr: c.thr, spd: c.spd, slide: Math.abs(side), imp: c.imp || 0 }); } return out; }
  if (typeof AIS !== 'undefined') AIS.forEach((A, i) => { const B = A.body; if (!B) return; const rt = B.dirW([0, 0, 1]), side = V.dot(B.v, rt); out.push({ k: i + 1, p: B.x, v: B.v, thr: A.throttle || 0, spd: A.speed || V.len(B.v), slide: Math.abs(side), imp: 0, rpm: A.rpm }); });
  return out; }
{ const au = audioUpdate; audioUpdate = function (dt) { au(dt); try { if (!AU.ctx || S.sound3d === false) { for (const v of AU3.voices) v.eg.gain.value = v.sg.gain.value = v.cg.gain.value = 0; return; } const C = AU.ctx, t = C.currentTime, rep = typeof REPLAY !== 'undefined' && REPLAY.on;
    /* in the replay your engine comes from your truck in the recording, not the live one in the cab */
    if (rep) { AU.eng.eg.gain.setTargetAtTime(0, t, .05); AU.skid.gain.setTargetAtTime(0, t, .05); AU.crunch.gain.setTargetAtTime(0, t, .05); AU.mud.gain.setTargetAtTime(0, t, .05); AU.whine.g.gain.setTargetAtTime(0, t, .05); }
    const L = C.listener, fw = V.norm(V.sub(CAM.at, CAM.pos)), up = CAM.up || [0, 1, 0];
    if (L.positionX) { L.positionX.value = CAM.pos[0]; L.positionY.value = CAM.pos[1]; L.positionZ.value = CAM.pos[2]; L.forwardX.value = fw[0]; L.forwardY.value = fw[1]; L.forwardZ.value = fw[2]; L.upX.value = up[0]; L.upY.value = up[1]; L.upZ.value = up[2]; }
    else { L.setPosition(...CAM.pos); L.setOrientation(fw[0], fw[1], fw[2], up[0], up[1], up[2]); }
    const cars = au3Cars(); while (AU3.voices.length < cars.length && AU3.voices.length < 8) AU3.voices.push(au3Voice(C)); const ve = (S.volEngine ?? 100) / 100, vt = (S.volTyres ?? 100) / 100;
    AU3.voices.forEach((vo, i) => { const c = cars[i]; if (!c) { vo.eg.gain.setTargetAtTime(0, t, .08); vo.sg.gain.setTargetAtTime(0, t, .08); vo.cg.gain.setTargetAtTime(0, t, .08); return; }
      const toL = V.sub(CAM.pos, c.p), d = V.len(toL) || 1, vr = V.dot(c.v, V.mul(toL, 1 / d)), dop = clamp(343 / (343 - vr), .8, 1.25), rpm = c.rpm || au3Rpm(c.spd, c.thr), f = rpm / 60 * 2 * dop;
      const P = vo.pan; if (P.positionX) { P.positionX.setTargetAtTime(c.p[0], t, .03); P.positionY.setTargetAtTime(c.p[1] + .8, t, .03); P.positionZ.setTargetAtTime(c.p[2], t, .03); } else P.setPosition(c.p[0], c.p[1] + .8, c.p[2]);
      vo.o1.frequency.setTargetAtTime(f, t, .04); vo.o2.frequency.setTargetAtTime(f * 1.007, t, .04); vo.o3.frequency.setTargetAtTime(f / 2, t, .04);
      vo.lp.frequency.setTargetAtTime(240 + c.thr * 1500 + rpm * .12, t, .05); vo.eg.gain.setTargetAtTime((.11 + c.thr * .2) * ve * (rep ? 1.3 : 1), t, .06);
      vo.sg.gain.setTargetAtTime(Math.min(.16, Math.max(0, c.slide - 2.5) * .03) * vt, t, .06); vo.cg.gain.setTargetAtTime(Math.min(.06, Math.abs(c.spd) * .003) * vt, t, .08);
      /* a big hit: a thump, as loud as it is close */
      const was = AU3.lastImp[c.k] || 0; if (c.imp > 6 && was <= 6) { const near = clamp(14 / d, 0, 1); auNoiseHit(110, 1.5, .35, Math.min(.5, c.imp * .03) * near, 'lowpass'); auNoiseHit(900, 1, .12, Math.min(.2, c.imp * .01) * near); } AU3.lastImp[c.k] = c.imp; });
  } catch (e) { } }; }
