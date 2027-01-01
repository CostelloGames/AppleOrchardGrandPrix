/* ===== Base mode: the plain, fastest game. Every effect that costs frame rate is off; anything can be switched back on by hand as an addition.
   Turning Base mode on remembers how everything was set; turning it off puts all of that back. ===== */
const BASE_SET = {
  lite: true, raceStorm: false, dustStyle: 'puffs',                                                   /* plainest truck model, no thunderstorm; your chosen look stays */
  raceShadows: false, shadows: false, raceSoft: false,                                             /* no shadows */
  raceWater: false, raceSplash: false, raceRipples: false, raceWaterCatch: false,                  /* no water */
  raceSpray: false, tyreSpray: false, mudTyres: false, windshieldMud: false, raceTracks: false, dustMotesOn: false,   /* no dust, spray, mud or tyre marks */
  snow: false, rainOn: false, rain: 0, clouds: 0, stormClouds: 0, weatherAuto: false, stormLightning: false, lightning: false,   /* no ice, snow, rain or storms */
  raceExtras: false, raceGroundTex: false,                                                         /* the extra scenery and the new ground textures are additions */
  sound3d: false, citySound: false, cityWords: false,
};
function baseApply(on) { if (on) { const keep = {}; for (const k in BASE_SET) keep[k] = S[k]; if (!(typeof gfxPreset === 'function' && ['basic', 'max', 'allon', 'alloff'].includes(gfxPreset.last))) store.set('baseKeep', keep);   /* only your own settings are kept, never a preset's */ for (const k in BASE_SET) setS(k, BASE_SET[k]); }
  else { const keep = store.get('baseKeep', null); if (keep) for (const k in keep) if (keep[k] !== undefined) setS(k, keep[k]); } }
UI.onChange.push((k, v) => { if (k === 'baseMode') baseApply(v); });
/* everyone starts in Base mode once (their own settings are kept for when they switch it off) */
if (!store.get('baseMig1', 0)) { store.set('baseMig1', 1); S.baseMode = true; baseApply(true); store.set('orchardSettings', S); }
/* ===== graphics presets, on the game menu and in Settings: BASIC (Base mode), MAX, ALL ON, ALL OFF ===== */
const GFX_OFF_MORE = { raceScenery: false, raceShade: false, raceBridgeStyle: false, raceDrivers: false, raceDeluxe: false, raceHabits: false, raceTorso: false, raceFlyBodies: false, raceRagdoll: false, raceMap: 0, raceSky: 0, beamGlow: 0, rim: 0 };
const GFX_ON = { pixH: 480, raceHigh: true, rim: 100, lite: false, raceShadows: true, shadows: true, raceSoft: true, raceShade: true, raceWater: true, raceSplash: true, raceRipples: true, raceWaterCatch: true,
  raceSpray: true, tyreSpray: true, mudTyres: true, windshieldMud: true, raceTracks: true, dustMotesOn: true, rainOn: true, rain: 100, clouds: 35, weatherAuto: true, stormLightning: true, lightning: true,
  raceScenery: true, raceExtras: true, raceBridgeStyle: true, raceGroundTex: true, raceDrivers: true, raceDeluxe: true, raceHabits: true, raceTorso: true, raceFlyBodies: true, raceRagdoll: true,
  sound3d: true, citySound: true, cityWords: true, beamGlow: 100, raceGroundTexAmt: 80 };
const GFX_MAX = { ...GFX_ON, dustStyle: 'haze', raceGroundTexAmt: 100, lampSlots: 40, mudSpray: 100, beads: 100, gfxMax: true };
const GFX_NAMES = { mine: 'MINE', basic: 'BASIC', max: 'MAX', allon: 'ALL ON', alloff: 'ALL OFF' };
const GFX_DECENT = { rim: 100, raceScenery: true, raceShade: true, raceBridgeStyle: true, raceDrivers: true, raceDeluxe: true, raceTorso: true, beamGlow: 100 };   /* what Basic keeps so it still looks good */
/* MINE: your own settings, as they were before Base mode or any preset changed them. Every time you step from your own settings to a preset, they are saved first */
function gfxMineSave() { const M = {}; for (const k of new Set([...Object.keys(BASE_SET), ...Object.keys(GFX_MAX), ...Object.keys(GFX_OFF_MORE), ...Object.keys(GFX_DECENT), 'rimWidth', 'raceRuts', 'baseMode'])) M[k] = S[k]; store.set('gfxMine', M); }
function gfxMineGet() { const M = store.get('gfxMine', null); if (M) return M; const K = store.get('baseKeep0', null) || store.get('baseKeep', null), D = typeof defaults === 'function' ? defaults() : {};
  /* before this existed: what Base mode saved when it first switched on, and the game's own defaults for everything the presets touch that Base mode never did (drivers, deluxe art, scenery...) */
  const R = {}; for (const k of [...Object.keys(GFX_MAX), ...Object.keys(GFX_OFF_MORE), ...Object.keys(GFX_DECENT)]) if (k in D) R[k] = D[k]; R.raceDrivers = true; R.raceDeluxe = true; R.raceHabits = true; R.raceTorso = true; R.raceFlyBodies = true; R.raceRagdoll = true; R.raceScenery = true; R.rim = 100;
  if (K) Object.assign(R, K); R.baseMode = false; return R; }
function gfxPreset(p) {
  // Restore the user's resolution and truck when leaving either high preset.
  const high = k => k === 'max' || k === 'allon';
  if (high(p) && !high(gfxPreset.last)) store.set('preHighDetail', [S.pixH || 216, !!S.raceHigh]);
  if (!high(p) && high(gfxPreset.last)) {
    const [rows, truck] = store.get('preHighDetail', [216, false]);
    setS('pixH', rows); setS('raceHigh', truck);
  }
  if (p === 'mine') { const M = gfxMineGet(); S.baseMode = false; if (M) for (const k in M) if (M[k] !== undefined && k !== 'baseMode') setS(k, M[k]); S.gfxMax = !!(M && M.gfxMax); S.gfxPreset = gfxPreset.last = 'mine'; store.set('orchardSettings', S); return; }
  if (gfxPreset.last === 'mine' || gfxPreset.last === 'custom') gfxMineSave();
  if (p === 'alloff') store.set('lookKeep', [S.raceMap, S.raceSky]); else if (gfxPreset.last === 'alloff') { const L = store.get('lookKeep', null); if (L) { setS('raceMap', L[0] ?? 0); setS('raceSky', L[1] ?? 0); } }
  if (p === 'basic') { S.gfxMax = false; if (S.baseMode) baseApply(true); else setS('baseMode', true); for (const k in GFX_DECENT) setS(k, GFX_DECENT[k]); }
  else { if (S.baseMode) { S.baseMode = false; }   /* leaving Base mode for a preset: the preset's own values win, nothing is put back */
    const set = p === 'alloff' ? { ...BASE_SET, ...GFX_OFF_MORE, gfxMax: false } : p === 'max' ? GFX_MAX : { ...GFX_ON, gfxMax: false }; for (const k in set) setS(k, set[k]); }
  S.gfxPreset = gfxPreset.last = p; store.set('orchardSettings', S); }
UI.onChange.push((k, v) => { if (k === 'gfxPreset' && v !== 'custom' && !gfxPreset.busy) { gfxPreset.busy = 1; try { gfxPreset(v); } finally { gfxPreset.busy = 0; } } });
if (!S.gfxPreset) S.gfxPreset = S.baseMode ? 'basic' : 'custom'; gfxPreset.last = S.gfxPreset;
if (!store.get('baseKeep0', null) && store.get('baseKeep', null)) store.set('baseKeep0', store.get('baseKeep', null));   /* the oldest copy of your own settings, kept for good */
/* once: put the drivers, the deluxe driver art and the flying/ragdoll bodies back on if a preset (ALL OFF) switched them off; nobody chose that on purpose */
if (!store.get('drvFix1', 0)) { store.set('drvFix1', 1); if (S.gfxPreset !== 'alloff') { for (const k of ['raceDrivers', 'raceDeluxe', 'raceHabits', 'raceTorso', 'raceFlyBodies', 'raceRagdoll', 'raceScenery']) if (S[k] === false) S[k] = true;
  const M = store.get('gfxMine', null); if (M) { for (const k of ['raceDrivers', 'raceDeluxe', 'raceHabits', 'raceTorso', 'raceFlyBodies', 'raceRagdoll', 'raceScenery']) if (M[k] === false) M[k] = true; store.set('gfxMine', M); } store.set('orchardSettings', S); } }
/* once: presets used to switch the truck quality (High hides the painted drivers behind the window net); put back what you had before any preset touched it */
if (!store.get('hiFix1', 0)) { store.set('hiFix1', 1); const K = store.get('baseKeep0', null); if (K && K.raceHigh !== undefined) { S.raceHigh = K.raceHigh; store.set('orchardSettings', S); } }
