/* ===== heavy hauling: big crates, the load button picks up and sets down, and a job up the switchback ===== */
Object.assign(CARGO_TYPES, {
  bedcrate: { name: 'Bed crate (fills the bed)', size: [2.2, .95, 1.64], kg: [800, 800], mu: .55, bounce: .08, art: 'crate', fType: 'wood' },
  engine: { name: 'Engine block', size: [.9, .75, .7], kg: [280, 420], mu: .3, bounce: .05, art: 'stove', fType: 'metal' },
  stones: { name: 'Pallet of stone', size: [1.15, .85, 1.0], kg: [700, 1100], mu: .7, bounce: .02, art: 'bin', fType: 'sack' } });
/* the load button, away from a job: lift the nearest loose crate into the bed (or the trailer), or set the last one down behind the tailgate */
function haulPress() { const T = TRUCK, B = T.body; if (Math.abs(T.speed) > 1) { say('Stop first.', 1.2); return true; }
  const tail = B.toW(V.sub([-3.2, .5, 0], B.com)), loose = CARGO.filter(c => c.state === 'ground' && !c.job && V.len(V.sub(c.body.x, tail)) < 4 + Math.max(...c.size) / 2);
  if (loose.length) { loose.sort((a, b) => V.len(V.sub(a.body.x, tail)) - V.len(V.sub(b.body.x, tail))); const c = loose[0];
    if (placeInVehicle(c)) { say(`Lifted the <b>${CARGO_TYPES[c.type].name.replace(/ \(.*\)/, '')}</b> (${c.kg} kg) into the ${c.state === 'bed' ? 'bed' : 'trailer'}.`, 2.5); return true; }
    say('No room for that one.', 2); return true; }
  const aboard = CARGO.filter(c => c.state === 'bed' && !c.job); if (!aboard.length) return false;
  /* the one nearest the tailgate comes off first */
  aboard.sort((a, b) => V.add(B.toL(a.body.x), B.com)[0] - V.add(B.toL(b.body.x), B.com)[0]); const c = aboard[0];
  const p = B.toW(V.sub([-2.9 - c.size[0] / 2 - .35, 0, 0], B.com)); c.body.x = [p[0], groundH(p[0], p[2]) + c.size[1] / 2 + .05, p[2]]; c.body.q = B.q.slice(); c.body.v = [0, 0, 0]; c.body.w = [0, 0, 0]; c.state = 'ground'; c.sleepy = 0;
  say(`Set the <b>${CARGO_TYPES[c.type].name.replace(/ \(.*\)/, '')}</b> down behind the truck.`, 2); haulCheck(true); return true; }
/* the summit job: two heavy loads up the switchback, one load of stone down to the east airstrip */
const HAUL = { items: [], done: 0, told: false };
function setupHaul() { for (const it of HAUL.items) { const i = CARGO.indexOf(it.c); if (i >= 0) CARGO.splice(i, 1); } HAUL.items = []; HAUL.done = 0;
  const base = HILL.pads[0], top = HILL.pads[HILL.pads.length - 1], A = AIRSTRIPS[0], put = (type, x, z, yaw, kg) => makeCargo(type, [x, groundH(x, z) + CARGO_TYPES[type].size[1] / 2 + .05, z], yaw, kg ? { kg } : null);
  const apron = [A.a[0] - A.dir[1] * -(A.w / 2 + 14) + A.dir[0] * 70, A.a[1] + A.dir[1] * 70];
  HAUL.items.push({ c: put('bedcrate', base.x - 4, base.z + 1, .2, 800), to: top, toName: 'the top of the switchback' });
  HAUL.items.push({ c: put('engine', base.x - 1, base.z + 5, -.4), to: top, toName: 'the top of the switchback' });
  HAUL.items.push({ c: put('stones', top.x + .5, top.z + 1.5, .1, 900), to: { x: apron[0], z: apron[1], r: 12 }, toName: 'the east airstrip apron' });
  for (const it of HAUL.items) it.done = false; }
function haulCheck(now) { if (!HAUL.items.length) return; const tp = TRUCK.body.x;
  if (!HAUL.told && Math.hypot(tp[0] - HILL.pads[0].x, tp[2] - HILL.pads[0].z) < 18) { HAUL.told = true;
    say(`<b>Heavy haul.</b> Take the bed crate and the engine block up the switchback to the top pad, then bring the pallet of stone down to the east airstrip. Back up to a load and press <b>${keyName('load')}</b> (Square) to lift it in; ${keyName('load')} again to set it down. Low range (4L) helps.`, 9); }
  for (const it of HAUL.items) { if (it.done || !CARGO.includes(it.c) || it.c.state !== 'ground') continue; const p = it.c.body.x;
    if (Math.hypot(p[0] - it.to.x, p[2] - it.to.z) < it.to.r + 1 && V.len(it.c.body.v) < .3) { it.done = true; HAUL.done++;
      const left = HAUL.items.filter(i => !i.done).length; say(`Delivered the <b>${CARGO_TYPES[it.c.type].name.replace(/ \(.*\)/, '')}</b> to ${it.toName}. ${left ? left + ' to go.' : '<b>All heavy hauls done!</b>'}`, 4); } } }
