/* ===== Base mode: the plain, fastest game. Every effect that costs frame rate is off; anything can be switched back on by hand as an addition.
   Turning Base mode on remembers how everything was set; turning it off puts all of that back. ===== */
const BASE_SET = {
  lite: true, raceHigh: false, raceStorm: false,                                                   /* plainest truck model, no thunderstorm; your chosen look stays */
  raceShadows: false, shadows: false, raceSoft: false,                                             /* no shadows */
  raceWater: false, raceSplash: false, raceRipples: false, raceWaterCatch: false,                  /* no water */
  raceSpray: false, tyreSpray: false, mudTyres: false, windshieldMud: false, raceTracks: false, dustMotesOn: false,   /* no dust, spray, mud or tyre marks */
  snow: false, rainOn: false, rain: 0, clouds: 0, stormClouds: 0, weatherAuto: false, stormLightning: false, lightning: false,   /* no ice, snow, rain or storms */
  raceExtras: false, raceGroundTex: false,                                                         /* the extra scenery and the new ground textures are additions */
  sound3d: false, citySound: false, cityWords: false,
};
function baseApply(on) { if (on) { const keep = {}; for (const k in BASE_SET) keep[k] = S[k]; store.set('baseKeep', keep); for (const k in BASE_SET) setS(k, BASE_SET[k]); }
  else { const keep = store.get('baseKeep', null); if (keep) for (const k in keep) if (keep[k] !== undefined) setS(k, keep[k]); } }
UI.onChange.push((k, v) => { if (k === 'baseMode') baseApply(v); });
/* everyone starts in Base mode once (their own settings are kept for when they switch it off) */
if (!store.get('baseMig1', 0)) { store.set('baseMig1', 1); S.baseMode = true; baseApply(true); store.set('orchardSettings', S); }
