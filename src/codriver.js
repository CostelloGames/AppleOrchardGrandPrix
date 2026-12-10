/* ===== the co-driver: pace notes read off the course's centre line, shown as arrows and called out by a retro voice =====
   One set of notes per direction, made from the same centre line the AI drives and the lap timer uses.
   Everything tunable lives in CODRIVER.cfg. */
const CODRIVER = { on: false, notes: { 1: null, '-1': null }, next: 0, said: -1, queue: [], speaking: false, look: 0, lookT: 0, cv: null, el: null,
  cfg: { kMin: 1 / 450, gap: 18, lead: 2.6, leadMin: 45, mu: .38, vMax: 37, accel: 4.2, sev: [32, 26, 21, 16], voiceRate: 1.15, voicePitch: .2 } };   /* sev: the speeds (m/s) a corner has to be taken under to drop below 5, 4, 3, 2. 5 = flat out */

/* --- 1. pace notes --- */
function paceNotes(dir) { const P = RALLY.path, M = P.length, L = RALLY.L, C = CODRIVER.cfg, ds = 2;
  /* samples in driving order, with curvature as seen by the driver (+ = right, - = left: the course's normal points to the driver's right) */
  const at = j => P[((dir > 0 ? j : -j) % M + M) % M], s0 = RALLY.startIdx;
  const K = new Float32Array(M), Y = new Float32Array(M);
  for (let j = 0; j < M; j++) { const p = at(s0 + j); K[j] = p.k * dir; Y[j] = p.y; }
  const Ks = K.map((_, j) => { let a = 0; for (let q = -5; q <= 5; q++) a += K[(j + q + M) % M]; return a / 11; });
  /* corners: runs of curvature with one sign */
  const runs = []; let cur = null;
  for (let j = 0; j < M; j++) { const k = Ks[j], sg = Math.abs(k) < C.kMin ? 0 : Math.sign(k);
    if (sg && cur && cur.sg === sg && j - cur.e <= C.gap / ds) cur.e = j; else if (sg) { cur = { sg, b: j, e: j }; runs.push(cur); } }
  const notes = [], sevAt = k => { const vt = Math.min(C.vMax, Math.sqrt(9.81 * C.mu / Math.max(Math.abs(k), 1e-4))); return 5 - C.sev.filter(v => vt < v).length; };
  /* long sweepers get cut into pieces (a new piece when the corner gets tighter or looser, or every ~110 m), so they read "right four into right three" */
  const pieces = []; for (const r of runs) { let b = r.b, sv0 = sevAt(Ks[r.b]); for (let j = r.b + 1; j <= r.e + 1; j++) { const end = j > r.e, sv = end ? 0 : sevAt(Ks[j]);
      if (end || ((r.e - r.b) * ds > 120 && ((j - b) * ds >= 110 || (Math.abs(sv - sv0) >= 1 && (j - b) * ds > 30)))) { pieces.push({ sg: r.sg, b, e: j - 1, first: b === r.b, run: r }); b = j; sv0 = sv; } } }
  for (const r of pieces) { let ang = 0, kmax = 0, apex = r.b; for (let j = r.b; j <= r.e; j++) { ang += Ks[j] * ds; if (Math.abs(Ks[j]) > kmax) { kmax = Math.abs(Ks[j]); apex = j; } }
    const deg = Math.abs(ang) * 57.3, len = (r.e - r.b) * ds; if (deg < (1 / kmax > 180 ? 7 : 15)) continue;
    const R = 1 / kmax, vt = Math.min(C.vMax, Math.sqrt(9.81 * C.mu * R)), sev = 5 - C.sev.filter(v => vt < v).length;   /* 5 = flat out, 1 = tightest */
    const half = (r.b + r.e) >> 1; let k1 = 0, k2 = 0; for (let j = r.b; j <= r.e; j++) (j < half ? k1 += Math.abs(Ks[j]) : k2 += Math.abs(Ks[j]));
    const n = { j: r.b, jEnd: r.e, apex, dir: r.sg > 0 ? 'right' : 'left', deg, len, R, sev, vt, mods: [], cont: !r.first };
    n.shape = deg > 200 ? 'acute' : deg > 150 ? 'hairpin' : deg > 75 && R < 30 ? 'square' : sev >= 5 ? 'soft' : sev >= 3 ? 'medium' : 'hard';
    if (len > 80) n.mods.push('long'); if (k2 > k1 * 1.3) n.mods.push('tightens'); else if (k1 > k2 * 1.3) n.mods.push('opens');
    notes.push(n); }
  /* crests, jumps and the bridge */
  for (const J of RALLY.jumps) { const idx = Math.round(((J.s / 2 - s0) * dir % M + M) % M); notes.push({ j: (idx - 6 + M) % M, jEnd: idx + 6, kind: 'jump', shape: 'jump', mods: [], sev: 5, vt: C.vMax }); }
  if (RALLY.bridge) { const iB = Math.round(((0 - s0) * dir % M + M) % M), iL = Math.round(((RALLY.sLow / 2 - s0) * dir % M + M) % M); notes.push({ j: (iB - 20 + M) % M, jEnd: iB + 10, kind: 'caution', shape: 'caution', mods: ['bridge'], sev: 5, vt: C.vMax }); notes.push({ j: (iL - 20 + M) % M, jEnd: iL + 10, kind: 'caution', shape: 'caution', mods: ['under'], sev: 5, vt: C.vMax }); }
  /* crests that aren't jumps: the road falling away over a rise */
  for (let j = 0; j < M; j++) { const b = Y[j]; let lo1 = b, lo2 = b, top = true; for (let q = 1; q <= 12; q++) { const y1 = Y[(j - q + M) % M], y2 = Y[(j + q) % M]; if (y1 > b || y2 > b) { top = false; break; } lo1 = Math.min(lo1, y1); lo2 = Math.min(lo2, y2); }
    if (top && b - lo1 > .45 && b - lo2 > .45 && !notes.some(n => Math.abs(n.j - j) < 30 && (n.kind || Math.abs(n.j - j) < 8))) notes.push({ j: (j - 5 + M) % M, jEnd: j + 5, kind: 'crest', shape: 'crest', mods: [], sev: 5, vt: C.vMax }); }
  notes.sort((a, b) => a.j - b.j);
  /* hay bales on the inside: don't cut */
  for (const n of notes) if (n.R && n.R < 95 && !n.kind) n.mods.push("don't cut");
  /* your own edits to the notes (saved per direction, keyed by where the note starts) */
  const ed = store.get(paceKey(dir), {}); for (const n of notes) { n.id = n.j; n.auto = { sev: n.sev, dir: n.dir, mods: n.mods.slice() }; const e = ed[n.id]; if (e && !n.kind) paceApply(n, e); }
  /* speeds in and out, colour, exit arrows, links to the next note */
  const corners = notes.filter(n => !n.kind), gapF = (a, b) => { let g = b.j - (a.jEnd ?? a.j); if (g < -M / 2) g += M; else if (g > M / 2 && b.j < a.j) g -= M; return Math.max(0, g) * ds; };
  for (let i = 0; i < notes.length; i++) { const n = notes[i], nx = notes[(i + 1) % notes.length]; n.next = nx; n.gapOut = gapF(n, nx); n.into = n.gapOut < 22 ? 'into' : n.gapOut < 45 ? 'and' : null; n.s = n.j * ds; n.icon = n.kind || n.shape; }
  for (let i = 0; i < corners.length; i++) { const n = corners[i], pv = corners[(i - 1 + corners.length) % corners.length], nc = corners[(i + 1) % corners.length];
    const vin = Math.min(C.vMax, Math.sqrt(pv.vt * pv.vt + 2 * C.accel * gapF(pv, n))), brake = vin - n.vt;
    n.color = brake <= 1 ? 'green' : brake < 4 ? 'yellow' : brake < 8 ? 'orange' : 'red';
    const vout = Math.min(C.vMax, Math.sqrt(n.vt * n.vt + 2 * C.accel * gapF(n, nc)), nc.vt + 4);
    n.exit = clamp(Math.round(3 + (vout - n.vt) / 3.5), 1, 5); }
  for (const n of notes) if (n.kind) { n.color = n.kind === 'caution' ? 'yellow' : n.kind === 'jump' ? 'yellow' : 'green'; n.exit = 0; }
  return notes; }
/* a note's number sets the speed it's taken at, and its shape */
const SEV_V = [0, 13, 18.5, 23.5, 29, 34];
function paceApply(n, e) { if (e.sev) n.sev = e.sev; if (e.dir) n.dir = e.dir; if (e.mods) n.mods = e.mods.slice(); n.vt = SEV_V[n.sev]; n.edited = true;
  if (!['hairpin', 'acute', 'square', 'turnaround'].includes(n.shape)) n.shape = n.sev >= 5 ? 'soft' : n.sev >= 3 ? 'medium' : 'hard'; }
const paceKey = d => 'paceEdits_' + (RALLY.course && RALLY.course.id !== 'eight' ? RALLY.course.id + '_' : '') + d;
function paceNotesFor(d) { const k = (RALLY.course ? RALLY.course.id : '') + '_' + d; if (!CODRIVER.notes[k]) CODRIVER.notes[k] = paceNotes(d); return CODRIVER.notes[k]; }
function paceDirty() { CODRIVER.notes = {}; }

/* --- 2. what gets said --- */
const NUMW = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
function noteWords(n, mode) { const auth = mode !== 'Simplified';
  if (n.kind === 'jump') return auth ? 'jump' : 'jump, caution';
  if (n.kind === 'crest') return auth ? 'over crest' : 'crest';
  if (n.kind === 'caution') return n.mods[0] === 'bridge' ? (auth ? 'caution, over bridge' : 'caution, bridge') : (auth ? 'caution, under bridge' : 'caution, under the bridge');
  let w;
  if (auth) { w = n.shape === 'hairpin' ? `hairpin ${n.dir}` : n.shape === 'acute' ? `acute ${n.dir}` : n.shape === 'square' ? `square ${n.dir}` : n.shape === 'turnaround' ? `hairpin ${n.dir}, long` : `${n.dir} ${NUMW[n.sev]}`;
    if (n.mods.includes('long') && n.shape !== 'turnaround') w += ' long'; if (n.mods.includes('tightens')) w += ' tightens'; if (n.mods.includes('opens')) w += ' opens';
    if (n.mods.includes("don't cut")) w += ", don't cut"; if (n.sev === 5 && n.exit >= 4) w += ' flat'; }
  else { const sev = { soft: 'soft', medium: 'medium', hard: 'hard', square: 'square', hairpin: 'hairpin', acute: 'hairpin', turnaround: 'turnaround' }[n.shape];
    w = `${sev} ${n.dir}`; if (n.mods.includes('tightens')) w += ', tightens'; if (n.mods.includes('opens')) w += ', opens up';
    if (n.color === 'red' || n.color === 'orange') w = 'brake, ' + w; w += n.exit <= 2 ? ', slow exit' : n.exit >= 5 ? ', full throttle' : n.exit >= 4 ? ', accelerate' : ''; }
  return w; }
function noteCall(n, mode) { let w = noteWords(n, mode); const nx = n.next, auth = mode !== 'Simplified';
  if (n.into && nx && !nx.kind && n.dir && nx.dir) { w += (auth ? ` ${n.into} ` : nx.dir !== n.dir ? `, ${n.dir} then ${nx.dir}, ` : ', then ') + noteWords(nx, mode).replace(/^(brake, )/, ''); n.linked = true; }
  else if (n.gapOut >= 160) w += auth ? '. Long straight, flat out' : '. Straight, full throttle';
  else if (auth && n.gapOut >= 45) w += `. ${Math.round(n.gapOut / 10) * 10 >= 100 ? 'one hundred' : String(Math.round(n.gapOut / 10) * 10)}`;
  return w; }

/* --- 3. the voice: the browser's own speech, pitched low and quick, with a blip before each call (swap voiceSay for a real 8-bit voice later) --- */
function voiceSay(text) { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(text), C = CODRIVER.cfg; u.rate = C.voiceRate; u.pitch = C.voicePitch; u.volume = clamp((S.vol ?? 100) / 100, 0, 1);
  const vs = speechSynthesis.getVoices(), pick = vs.find(v => /en.?(US|GB)/i.test(v.lang) && /male|david|daniel|fred|alex|google uk english male/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)); if (pick) u.voice = pick;
  u.onend = u.onerror = () => { CODRIVER.speaking = false; }; CODRIVER.speaking = true; speechSynthesis.speak(u); }
function voiceBlip() { if (typeof auTone === 'function') { auTone(880, 880, .045, .05 * ((S.vol ?? 100) / 100), 'square'); setTimeout(() => auTone(1320, 1320, .05, .05 * ((S.vol ?? 100) / 100), 'square'), 60); } }
function voiceStop() { CODRIVER.queue.length = 0; CODRIVER.speaking = false; if (window.speechSynthesis) speechSynthesis.cancel(); }

/* --- 4. on and off --- */
function codriverToggle(force) { const C = CODRIVER; C.on = force === undefined ? !C.on : !!force; setS('coDriver', C.on, true);
  if (!C.on) { voiceStop(); paceEditClose(); if (C.el) C.el.style.display = 'none'; } else { C.said = -1; C.next = -1; voiceBlip(); say('Co-driver on.', 1.2); } }
/* the white box on the dash is the switch: clicks on it in the cab view toggle the co-driver */
function codriverBoxRect() { if (!TRUCK.body || !CAM.vp) return null; const B = TRUCK.body, pts = []; for (const dz of [-.09, .09]) for (const dy of [-.04, .04]) { const w = B.toW(V.sub([.985, 1.43 + dy, 0 + dz], B.com)), c = M4.xform(CAM.vp, w); if (!(c[2] < 1)) return null; pts.push(c); }
  const rc = R.canvas.getBoundingClientRect(), xs = pts.map(c => rc.left + (c[0] + 1) / 2 * rc.width), ys = pts.map(c => rc.top + (1 - c[1]) / 2 * rc.height);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }
function codriverClick(cx, cy) { if (S.camMode !== 'cab' || DRIVE.plane || DRIVE.hoe) return false; const r = codriverBoxRect(); if (!r || cx < r.x0 - 4 || cx > r.x1 + 4 || cy < r.y0 - 4 || cy > r.y1 + 4) return false; codriverToggle(); return true; }

/* --- 5. every frame: follow the notes, call them early enough, draw the arrow --- */
function codriverTick(dt) { const C = CODRIVER; if (C.on !== !!S.coDriver) codriverToggle(!!S.coDriver);
  C.lookT -= dt; C.look += ((C.lookT > 0 ? 1 : 0) - C.look) * Math.min(1, dt * 5);
  if (!C.on || !RALLY.path) { if (C.el) C.el.style.display = 'none'; return; }
  const d = rallyDir(), notes = paceNotesFor(d), P = RALLY.path, M = P.length, B = TRUCK.body, [i, dist] = rallyNearest(B.x[0], B.x[2], C.idx ?? undefined, C.idx === undefined ? 0 : 15);
  if (dist > 40) { C.idx = undefined; if (C.el) C.el.style.display = 'none'; return; } C.idx = i;
  const j = ((i - RALLY.startIdx) * d % M + M) % M, v = Math.max(8, Math.abs(TRUCK.speed)), warn = Math.max(C.cfg.leadMin, v * C.cfg.lead);
  /* the next note ahead of us */
  const fd = n => ((n.j - j) % M + M) % M; let k = 0, best = 1e9; notes.forEach((n, q) => { const f = fd(n); if (f > 0 && f < best) { best = f; k = q; } });
  const n = notes[k], ahead = fd(n) * 2, pk = (k - 1 + notes.length) % notes.length;
  if (ahead < warn && C.said !== k) { const skip = notes[pk].linked && C.said === pk; C.said = k;
    if (!skip) { C.lookT = 1.2; if (C.speaking) speechSynthesis.cancel(); voiceBlip(); setTimeout(() => { if (CODRIVER.on) voiceSay(noteCall(n, S.coVocab || 'Authentic')); }, 140); } }
  C.cur = n; codriverDrawIcon(C.edit ? (paceNotesFor(d).find(q => q.id === C.edit) || n) : n, Math.max(0, ahead)); }

/* --- 6. the arrow: drawn on a tiny pixel canvas from the real road ahead, so its shape is the corner's shape --- */
const ICOL = { green: '#5ee05a', yellow: '#f2d23c', orange: '#f0902c', red: '#ec4030' };
function codriverDrawIcon(n, ahead) { const C = CODRIVER;
  if (!C.el) { C.el = document.createElement('canvas'); C.el.width = 40; C.el.height = 30; C.el.style.cssText = 'position:fixed;image-rendering:pixelated;cursor:pointer;z-index:6;display:none'; C.el.title = 'Click to change this note'; C.el.onpointerup = e => { e.stopPropagation(); paceEditOpen(); }; C.el.onpointerdown = e => e.stopPropagation(); document.body.append(C.el); C.cv = C.el.getContext('2d'); }
  const g = C.cv, W = 40, H = 30; g.fillStyle = '#0b0f0c'; g.fillRect(0, 0, W, H); const col = ICOL[n.color] || ICOL.green;
  g.fillStyle = col; g.strokeStyle = col; const px = (x, y) => g.fillRect(Math.round(x), Math.round(y), 1, 1);
  if (n.kind) { /* crest, jump, caution */
    if (n.kind === 'caution') { for (let y = 0; y < 14; y++) for (let x = -y / 2; x <= y / 2; x++) if (y === 13 || Math.abs(Math.abs(x) - y / 2) < .6) px(16 + x, 6 + y); for (let y = 10; y < 16; y++) px(16, y); px(16, 17); }
    else { for (let x = 0; x < 26; x++) { const t = x / 25, y = 22 - Math.sin(t * Math.PI) * (n.kind === 'jump' ? 12 : 6); px(3 + x, y); px(3 + x, y + 1); }
      if (n.kind === 'jump') { for (let k = 0; k < 4; k++) { px(19 + k, 6 + k); px(26 - k, 6 + k); } } } }
  else { /* the corner itself, from 15 m before it to just after it, drawn in the corner's own frame */
    const P = RALLY.path, M = P.length, d = rallyDir(), s0 = RALLY.startIdx, at = jj => P[(((s0 + (d > 0 ? jj : -jj)) % M) + M) % M];
    const j0 = n.j - 8, j1 = (n.jEnd ?? n.j) + 6, a0 = at(j0), t0 = [at(j0 + 1).x - a0.x, at(j0 + 1).z - a0.z], tl = Math.hypot(t0[0], t0[1]), fx = t0[0] / tl, fz = t0[1] / tl, pts = [];
    for (let jj = j0; jj <= j1; jj++) { const p = at(jj), dx = p.x - a0.x, dz = p.z - a0.z; pts.push([dx * -fz + dz * fx, dx * fx + dz * fz]); }   // [right, forward]
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b] of pts) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    const sc = Math.min(26 / Math.max(1, x1 - x0), 22 / Math.max(1, y1 - y0)), padX = 2 + (26 - (x1 - x0) * sc) / 2, padY = (22 - (y1 - y0) * sc) / 2;
    const sp = pts.map(([a, b]) => [padX + (a - x0) * sc, 26 - padY - (b - y0) * sc]);
    for (let q = 1; q < sp.length; q++) { const [ax, ay] = sp[q - 1], [bx, by] = sp[q], st = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let t = 0; t <= st; t++) { const x = ax + (bx - ax) * t / st, y = ay + (by - ay) * t / st; px(x, y); px(x + 1, y); } }
    /* arrowhead on the end */
    const [ex, ey] = sp[sp.length - 1], [qx, qy] = sp[Math.max(0, sp.length - 3)], hx = ex - qx, hy = ey - qy, hl = Math.hypot(hx, hy) || 1, ux = hx / hl, uy = hy / hl;
    for (let t = 0; t < 4; t++) for (const sd of [-1, 1]) px(ex - ux * t + -uy * sd * t, ey - uy * t + ux * sd * t); }
  /* exit arrows: stacked heads up the right side, more = more throttle out of it */
  if (!n.kind) for (let e = 0; e < n.exit; e++) { const y = 25 - e * 5; for (let t = 0; t < 3; t++) { px(35 - t, y + t); px(35 + t, y + t); } }
  /* distance bar along the bottom */
  g.fillStyle = '#d8d2c0'; g.fillRect(1, 28, Math.round(clamp(ahead / 150, 0, 1) * 38), 1);
  /* where it goes: inside the dash box in the cab, bottom right otherwise */
  C.el.style.display = 'block'; }
/* put the arrow inside the dash box (cab view) or bottom right; done after the frame is drawn so it sits exactly on the box */
function codriverPlace() { const C = CODRIVER; if (!C.el || C.el.style.display === 'none') return;
  const el = C.el, r = S.camMode === 'cab' && !DRIVE.plane && !DRIVE.hoe ? codriverBoxRect() : null;
  if (r) { el.style.left = r.x0 + 'px'; el.style.top = r.y0 + 'px'; el.style.width = (r.x1 - r.x0) + 'px'; el.style.height = (r.y1 - r.y0) + 'px'; }
  else { el.style.left = ''; el.style.top = ''; el.style.right = '16px'; el.style.bottom = '64px'; el.style.width = '160px'; el.style.height = '120px'; }
  if (r) el.style.right = el.style.bottom = ''; }

/* --- 7. the co-driver himself: helmet, race suit, harness, clipboard; looks down at his notes and back up at the road --- */
function buildCodriverMeshes() { const one = fn => { const b = MB(); fn(b); return mbFinish(b); }, suit = [200, 52, 40], dk = [30, 30, 32], strap = [40, 60, 150];
  const body = one(b => { mbBox(b, [.2, 1.12, 0], [.13, .09, .19], suit, 10); mbBox(b, [.08, 1.36, 0], [.1, .22, .2], suit, 10);              // hips, chest (seat at x .15)
    for (const s of [-1, 1]) { mbBox(b, [.45, 1.12, s * .1], [.22, .07, .07], suit, 10); mbBox(b, [.66, .92, s * .1], [.07, .2, .065], suit, 10); mbBox(b, [.74, .78, s * .1], [.12, .04, .06], dk, 10);   // legs, boots
      mbBox(b, [.16, 1.36, s * .1], [.012, .22, .03], strap, 10); mbBox(b, [.3, 1.25, s * .17], [.18, .05, .05], suit, 10); }                    // harness straps, upper arms
    mbBox(b, [.16, 1.22, 0], [.014, .03, .19], strap, 10); mbBox(b, [.45, 1.2, 0], [.035, .2, .17], [230, 226, 214], 10, null, p => Q.rot(Q.axis([0, 0, 1], .9), p)); mbBox(b, [.44, 1.22, 0], [.03, .22, .18], [120, 84, 50], 10, null, p => Q.rot(Q.axis([0, 0, 1], .9), p)); });   // clipboard
  const head = one(b => { mbBox(b, [0, .1, 0], [.13, .13, .12], [236, 232, 224], 10); mbBox(b, [.1, .1, 0], [.04, .05, .1], [30, 34, 44], 10); mbBox(b, [-.02, .2, 0], [.1, .02, .125], suit, 10); mbBox(b, [0, -.04, 0], [.06, .04, .06], suit, 10); });
  const driver = one(b => { mbBox(b, [.08, 1.36, 0], [.1, .22, .2], [40, 70, 170], 10); mbBox(b, [.1, 1.68, 0], [.13, .13, .12], [236, 232, 224], 10); mbBox(b, [.2, 1.68, 0], [.04, .05, .1], [30, 34, 44], 10); for (const s of [-1, 1]) mbBox(b, [.16, 1.36, s * .1], [.012, .22, .03], strap, 10); });
  return { body, head, driver }; }
function codriverDraw(draw, U, at) { if (!CODRIVER.on) return; const M = CODRIVER.mesh || (CODRIVER.mesh = buildCodriverMeshes()), z = .42;
  draw(M.body, U, at([0, 0, z])); const pitch = -.55 * CODRIVER.look + .05 * Math.sin(TIME * .7); draw(M.head, U, at([.1, 1.58, z], Q.mul(Q.axis([0, 0, 1], pitch), Q.axis([0, 1, 0], .1 * Math.sin(TIME * .4)))));
  if (S.camMode !== 'cab') draw(M.driver, U, at([0, 0, -.42])); }

/* --- 8. changing a note: click the arrow, nudge the number, flip the direction, tick the extras. Saved for this spot on the course. --- */
function paceEditOpen() { const C = CODRIVER, n = C.cur; if (!n) return; if (n.kind) { say('Only corners can be changed. This one is a ' + n.kind + '.', 2); return; } C.edit = n.id; paceEditDraw(); }
function paceEditClose() { CODRIVER.edit = null; const p = document.getElementById('paceedit'); if (p) p.style.display = 'none'; }
function paceEditSave(fn) { const d = rallyDir(), all = store.get(paceKey(d), {}), n = paceNotesFor(d).find(q => q.id === CODRIVER.edit); if (!n) return;
  const e = all[n.id] || { sev: n.sev, dir: n.dir, mods: n.mods.slice() }; fn(e, n); all[n.id] = e; store.set(paceKey(d), all); paceDirty(); CODRIVER.said = -1; paceEditDraw(); }
function paceEditDraw() { const C = CODRIVER, d = rallyDir(), n = paceNotesFor(d).find(q => q.id === C.edit); let p = document.getElementById('paceedit'); if (!n) return paceEditClose();
  if (!p) { p = document.createElement('div'); p.id = 'paceedit'; p.style.cssText = 'position:fixed;right:16px;bottom:194px;z-index:8;background:rgba(12,14,12,.92);border:2px solid #d8d2c0;padding:8px;font:bold 13px ui-monospace,monospace;color:#f2eee2;width:290px;user-select:none'; document.body.append(p);
    p.onpointerdown = p.onpointerup = e => e.stopPropagation(); }
  const r = C.el && C.el.style.left ? C.el.getBoundingClientRect() : null; if (r) { p.style.left = Math.max(8, Math.min(innerWidth - 310, r.left + r.width / 2 - 150)) + 'px'; p.style.top = Math.max(8, r.top - 170) + 'px'; p.style.right = p.style.bottom = ''; } else { p.style.left = p.style.top = ''; p.style.right = '16px'; p.style.bottom = '194px'; }
  const btn = (id, label, on, wide) => `<button data-a="${id}" style="font:bold 13px ui-monospace,monospace;padding:6px ${wide ? 12 : 8}px;margin:2px;cursor:pointer;border:2px solid ${on ? '#ffe24a' : '#777'};background:${on ? '#4a3d10' : '#222'};color:#fff">${label}</button>`;
  const M = ['long', 'tightens', 'opens', "don't cut"];
  p.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between">${btn('minus', '−', 0, 1)}<div style="text-align:center;font-size:17px">${n.dir.toUpperCase()} ${n.sev}<div style="font-size:11px;opacity:.75">${['', 'tightest', 'slow', 'medium', 'fast', 'flat out'][n.sev]}</div></div>${btn('plus', '+', 0, 1)}</div>`
    + `<div style="text-align:center;margin-top:4px">${btn('flip', '⇄ ' + (n.dir === 'left' ? 'right' : 'left'))}${M.map(m => btn('m:' + m, m, n.mods.includes(m))).join('')}</div>`
    + `<div style="text-align:center;margin-top:4px;font-size:11px;opacity:.8">"${noteCall(n, S.coVocab || 'Authentic')}"</div>`
    + `<div style="text-align:center;margin-top:4px">${btn('hear', '▶ hear it')}${btn('reset', 'reset', 0)}${btn('done', 'done', 1)}</div><div style="text-align:center">${btn('off', 'co-driver off')}</div>`;
  p.style.display = 'block';
  p.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); const a = b.dataset.a;
    if (a === 'minus') paceEditSave(e2 => e2.sev = Math.max(1, e2.sev - 1)); else if (a === 'plus') paceEditSave(e2 => e2.sev = Math.min(5, e2.sev + 1));
    else if (a === 'flip') paceEditSave(e2 => e2.dir = e2.dir === 'left' ? 'right' : 'left');
    else if (a.startsWith('m:')) { const m = a.slice(2); paceEditSave(e2 => { const k = e2.mods.indexOf(m); if (k >= 0) e2.mods.splice(k, 1); else { e2.mods.push(m); if (m === 'tightens') e2.mods = e2.mods.filter(x => x !== 'opens'); if (m === 'opens') e2.mods = e2.mods.filter(x => x !== 'tightens'); } }); }
    else if (a === 'reset') { const all = store.get(paceKey(d), {}); delete all[n.id]; store.set(paceKey(d), all); paceDirty(); paceEditDraw(); }
    else if (a === 'hear') { voiceBlip(); voiceSay(noteCall(n, S.coVocab || 'Authentic')); }
    else if (a === 'done') paceEditClose(); else if (a === 'off') { paceEditClose(); codriverToggle(false); } }); }
