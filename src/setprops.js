/* ---------- the run-down apartment pack: props and floors for the set ----------
   In the set builder: P switches to props (T picks one, R turns it, click to put it down), F to floors (T picks wood or tile, click two
   corners), and W back to walls. X takes away whatever is under the mouse. Everything is in its own corner of the world's colours:
   cream porcelain gone yellow at the caulk, chipped blue-and-white tile, boards worn pale down the middle. The lamps are real lights. */
const SETP = { props: [], floors: [], tool: 'walls', pk: 0, fk: 0, yaw: 0, mesh: {}, lamps: [] };
try { const d = JSON.parse(localStorage.getItem('orchardSetProps') || '{}'); SETP.props = (d.props || []).filter(a => !String(a.k).startsWith('Art · ')); SETP.floors = d.floors || []; } catch (e) {}
const setpSave = () => { try { localStorage.setItem('orchardSetProps', JSON.stringify({ props: SETP.props, floors: SETP.floors })); } catch (e) {} setpBuild(); };
const PR = (s) => { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
/* one prop, built in its own space: x across it, z toward its front, y up from the floor */
function propMesh(k) { if (SETP.mesh[k]) return SETP.mesh[k]; const b = MB(), R = PR(k.length * 977 + 13);
  const B = (x, y, z, hx, hy, hz, col, mat = 32) => mbBox(b, [x, y, z], [hx, hy, hz], col.map(v => Math.max(0, Math.min(255, v))), mat);
  const C = (x0, y0, z0, x1, y1, z1, r0, r1, col, mat = 32, n = 12) => mbPrism(b, [x0, y0, z0], [x1, y1, z1], r0, r1, col, mat, n);
  const cream = [218, 208, 178], stain = [170, 140, 70], chrome = [150, 148, 140], rust = [120, 70, 40], wood = [92, 66, 44], dark = [40, 34, 30];
  if (k === 'Sink') { C(0, 0, 0, 0, .7, 0, .09, .07, cream); C(0, .7, 0, 0, .74, 0, .07, .12, cream); B(0, .8, 0, .27, .07, .22, cream); B(0, .855, .02, .21, .012, .16, [200, 190, 160]);   // pedestal, bowl
    B(0, .862, .03, .12, .004, .09, [150, 140, 120]); B(0, .868, .03, .03, .003, .03, dark);                                        // the basin, the drain
    B(0, .878, -.2, .27, .006, .02, stain); B(0, .83, -.215, .27, .045, .006, [150, 125, 70]);                                      // yellowed caulk against the wall
    C(0, .87, -.16, 0, 1.0, -.16, .015, .012, chrome, 2, 8); C(0, 1.0, -.16, 0, .97, -.06, .012, .01, chrome, 2, 8); B(-.08, .9, -.15, .02, .02, .02, rust); B(.08, .9, -.15, .02, .02, .02, rust);   // tap, handles
    B(.1, .874, .08, .03, .002, .05, [190, 150, 90]); }                                                                               // a rust drip
  else if (k === 'Mirror') { B(0, 1.55, -.18, .26, .36, .035, [170, 160, 140]); B(0, 1.55, -.14, .22, .32, .005, [120, 135, 140], 2); B(.12, 1.7, -.135, .06, .05, .002, [80, 86, 84]); }   // medicine cabinet, silvering gone at a corner
  else if (k === 'Toilet') { B(0, .22, -.05, .17, .22, .22, cream); B(0, .45, -.05, .2, .03, .26, [226, 216, 190]); B(0, .7, -.28, .2, .2, .08, cream); B(0, .91, -.28, .21, .015, .09, [205, 195, 168]); B(.14, .82, -.19, .03, .01, .01, chrome, 2); B(0, .44, .05, .16, .004, .16, stain); }
  else if (k === 'Tub + shower') { B(0, .28, 0, .4, .28, .85, cream); B(0, .55, 0, .32, .02, .76, [150, 120, 70]); B(0, .4, 0, .3, .2, .74, [196, 186, 160]);
    C(0, 1.95, -.85, 0, 1.95, .85, .012, .012, chrome, 2, 6); for (let i = 0; i < 9; i++) B(.36, 1.4, -.8 + i * .2, .01, .55, .1, i % 2 ? [150, 170, 165] : [140, 160, 156]);   // rod, curtain
    C(-.05, 1.9, -.84, -.05, 1.75, -.84, .02, .04, chrome, 2, 8); B(0, .05, .5, .06, .002, .2, stain); }
  else if (k === 'Bed') { for (const [x, z] of [[-.75, -1], [.75, -1], [-.75, 1], [.75, 1]]) C(x, 0, z, x, .45, z, .02, .02, [60, 60, 58], 2, 6); C(-.75, .9, -1, .75, .9, -1, .02, .02, [60, 60, 58], 2, 6); C(-.75, .45, -1, -.75, .9, -1, .02, .02, [60, 60, 58], 2, 6); C(.75, .45, -1, .75, .9, -1, .02, .02, [60, 60, 58], 2, 6);
    B(0, .38, 0, .76, .04, 1.0, [70, 70, 68], 2); B(0, .5, 0, .72, .1, .97, [184, 176, 150]); B(.2, .605, .1, .3, .003, .25, [150, 130, 80]); B(-.3, .6, -.75, .25, .06, .15, [200, 196, 180]); B(.1, .6, .3, .55, .05, .55, [70, 80, 96]); }   // mattress stain, pillow, a thrown blanket
  else if (k === 'Nightstand') { B(0, .3, 0, .22, .3, .2, wood); B(0, .4, .2, .18, .07, .005, [70, 50, 34]); B(0, .61, 0, .23, .01, .21, [110, 80, 54]); C(.05, .62, 0, .05, .78, 0, .05, .02, [150, 120, 80]); B(.05, .86, 0, .09, .07, .09, [230, 200, 150], 45); B(-.12, .63, .05, .03, .01, .03, [200, 190, 170]); }
  else if (k === 'Couch') { B(0, .22, 0, .95, .18, .42, [86, 70, 56]); B(0, .44, .04, .88, .08, .36, [96, 80, 62]); B(0, .62, -.34, .95, .26, .1, [80, 64, 50]); B(-.92, .45, 0, .08, .18, .42, [80, 64, 50]); B(.92, .45, 0, .08, .18, .42, [80, 64, 50]);
    B(.4, .53, .1, .28, .01, .2, [70, 56, 42]); B(-.5, .53, .05, .1, .012, .14, [150, 140, 120]); }                                        // the sag, a torn patch of stuffing
  else if (k === 'Armchair') { B(0, .22, 0, .42, .18, .42, [100, 60, 50]); B(0, .44, .04, .34, .07, .34, [110, 68, 56]); B(0, .66, -.34, .42, .28, .1, [92, 56, 46]); B(-.38, .48, 0, .06, .16, .4, [92, 56, 46]); B(.38, .48, 0, .06, .16, .4, [92, 56, 46]); }
  else if (k === 'Coffee table') { B(0, .4, 0, .55, .025, .3, [104, 76, 50]); for (const [x, z] of [[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]]) B(x, .19, z, .025, .19, .025, wood); C(.2, .425, 0, .2, .55, 0, .03, .025, [60, 90, 50], 32, 8); C(-.25, .425, .1, -.25, .54, .1, .03, .03, [130, 30, 30], 32, 8); B(0, .43, -.1, .12, .005, .09, [200, 196, 186]); }
  else if (k === 'Kitchen counter') { B(0, .44, 0, .9, .44, .3, [140, 150, 120]); B(0, .9, .01, .92, .025, .32, [176, 168, 140]); for (let i = 0; i < 4; i++) { B(-.68 + i * .45, .45, .305, .2, .38, .005, [126, 136, 108]); B(-.6 + i * .45, .7, .31, .03, .008, .008, chrome, 2); }
    B(.35, .91, 0, .24, .01, .2, [150, 150, 146], 2); B(.35, .9, 0, .2, .005, .16, [100, 100, 98], 2); C(.35, .92, -.22, .35, 1.08, -.18, .012, .01, chrome, 2, 8); B(-.5, .93, -.1, .1, .03, .08, [200, 190, 170]); }   // sink, tap, a stack of dishes
  else if (k === 'Fridge') { B(0, .85, 0, .36, .85, .34, [214, 206, 180]); B(0, 1.25, .345, .34, .005, .005, [150, 146, 130]); B(.28, 1.4, .35, .02, .1, .02, chrome, 2); B(.28, .9, .35, .02, .1, .02, chrome, 2); B(-.1, 1.5, .345, .05, .05, .002, [200, 60, 40]); B(0, .1, .34, .3, .06, .002, [120, 110, 90]); }
  else if (k === 'Stove') { B(0, .45, 0, .38, .45, .32, [214, 208, 190]); B(0, .91, 0, .38, .01, .32, [40, 40, 40]); for (const [x, z] of [[-.18, -.12], [.18, -.12], [-.18, .12], [.18, .12]]) C(x, .92, z, x, .93, z, .08, .08, [60, 60, 60], 2, 10); B(0, .45, .325, .3, .25, .005, [60, 60, 60]); B(0, 1.0, -.3, .38, .1, .02, [200, 196, 180]); for (let i = 0; i < 4; i++) C(-.24 + i * .16, .97, -.28, -.24 + i * .16, .97, -.25, .02, .02, dark, 32, 6); }
  else if (k === 'Table + chairs') { B(0, .74, 0, .45, .02, .45, [150, 120, 90]); C(0, 0, 0, 0, .73, 0, .04, .04, chrome, 2, 8); C(0, 0, 0, 0, .02, 0, .25, .25, chrome, 2, 12);
    for (const s of [-1, 1]) { const z = s * .62; B(0, .45, z, .2, .025, .2, [140, 40, 40]); B(0, .75, z + s * .19, .2, .18, .02, [140, 40, 40]); for (const [x, zz] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) C(x, 0, z + zz, x, .44, z + zz, .012, .012, chrome, 2, 6); } }
  else if (k === 'Dresser') { B(0, .55, 0, .5, .55, .24, wood); for (let i = 0; i < 4; i++) { B(0, .18 + i * .25, .245, .46, .1, .006, [104, 76, 50]); B(-.2, .18 + i * .25, .255, .03, .01, .01, [180, 160, 100], 2); B(.2, .18 + i * .25, .255, .03, .01, .01, [180, 160, 100], 2); } B(.3, .3 + .25, .26, .16, .1, .02, [80, 56, 38]); B(0, 1.11, 0, .51, .01, .25, [110, 80, 54]); }
  else if (k === 'Radiator') { for (let i = 0; i < 10; i++) B(-.45 + i * .1, .4, 0, .035, .3, .08, [190, 180, 160]); B(0, .1, 0, .5, .02, .06, [150, 140, 120]); B(.5, .2, 0, .03, .05, .03, rust); }
  else if (k === 'CRT TV') { B(0, .3, 0, .4, .3, .25, [70, 56, 40]); B(0, .78, 0, .3, .2, .24, [40, 40, 38]); B(0, .8, .245, .24, .16, .004, [60, 90, 110], 45); B(.22, .66, .245, .02, .02, .004, [200, 40, 30], 45); C(-.05, .98, 0, -.25, 1.3, -.05, .006, .006, chrome, 2, 4); C(.05, .98, 0, .25, 1.3, -.05, .006, .006, chrome, 2, 4); }
  else if (k === 'Floor lamp') { C(0, 0, 0, 0, .03, 0, .15, .15, [50, 46, 40], 2, 10); C(0, .03, 0, 0, 1.45, 0, .015, .015, [60, 56, 50], 2, 6); C(0, 1.35, 0, 0, 1.62, 0, .22, .12, [220, 190, 140], 45, 10); }
  else if (k === 'Bare bulb') { C(0, 2.95, 0, 0, 2.35, 0, .005, .005, dark, 32, 4); C(0, 2.35, 0, 0, 2.28, 0, .025, .025, [80, 80, 70], 2, 8); C(0, 2.28, 0, 0, 2.18, 0, .04, .02, [255, 230, 180], 45, 8); }
  else if (k === 'Rug') { B(0, .006, 0, .9, .006, .6, [110, 40, 36]); B(0, .013, 0, .75, .002, .46, [150, 110, 70]); B(.3, .015, -.1, .25, .002, .18, [70, 50, 30]); B(-.4, .015, .3, .15, .002, .1, [90, 70, 40]); }
  else if (k === 'Trash') { for (let i = 0; i < 4; i++) { const x = (R() - .5) * .8, z = (R() - .5) * .6; B(x, .18, z, .2 + R() * .06, .18, .18, [30, 30, 32]); } for (let i = 0; i < 7; i++) { const x = (R() - .5) * 1.2, z = (R() - .5) * 1; C(x, .03, z, x + (R() - .5) * .25, .03, z + (R() - .5) * .25, .03, .03, R() < .5 ? [60, 90, 50] : [120, 80, 40], 32, 6); } B(.4, .01, .4, .15, .005, .1, [200, 190, 170]); }
  return SETP.mesh[k] = mbFinish(b); }
const PROP_KINDS = ['Sink', 'Mirror', 'Toilet', 'Tub + shower', 'Bed', 'Nightstand', 'Couch', 'Armchair', 'Coffee table', 'Kitchen counter', 'Fridge', 'Stove', 'Table + chairs', 'Dresser', 'Radiator', 'CRT TV', 'Floor lamp', 'Bare bulb', 'Rug', 'Trash'];
const PROP_SIZE = { 'Sink': [.28, .9, .24], 'Toilet': [.22, .5, .4], 'Tub + shower': [.42, .6, .88], 'Bed': [.8, .6, 1.05], 'Nightstand': [.23, .6, .21], 'Couch': [1, .5, .45], 'Armchair': [.45, .5, .45], 'Coffee table': [.56, .4, .31],
  'Kitchen counter': [.93, .9, .33], 'Fridge': [.37, 1.7, .35], 'Stove': [.39, .9, .33], 'Table + chairs': [.46, .75, .85], 'Dresser': [.51, 1.1, .25], 'Radiator': [.52, .7, .09], 'CRT TV': [.41, 1, .26], 'Floor lamp': [.15, 1.6, .15] };
/* the lamps that light up: where the light comes from, and its colour */
const PROP_LIGHT = { 'Nightstand': [.05, .86, 0, 4, [1, .78, .5], 1.1], 'Floor lamp': [0, 1.5, 0, 6, [1, .8, .55], 1.4], 'Bare bulb': [0, 2.2, 0, 7, [1, .86, .62], 1.6], 'CRT TV': [0, .8, .4, 3.5, [.55, .75, 1], .8], 'Fridge': [0, 1.8, .5, 0, [1, 1, 1], 0] };
const FLOOR_KINDS = ['Old wood floor', 'Bathroom tile'];
const pt = (a, x, z) => { const c = Math.cos(a.yaw), s = Math.sin(a.yaw); return [a.x + x * c + z * s, a.z - x * s + z * c]; };
function setpBuild() { if (typeof STATIC_BOXES !== 'undefined') for (let i = STATIC_BOXES.length - 1; i >= 0; i--) if (STATIC_BOXES[i].setp) STATIC_BOXES.splice(i, 1);
  for (const l of SETP.lamps) { const i = LAMPS.indexOf(l); if (i >= 0) LAMPS.splice(i, 1); } SETP.lamps = []; if (typeof WH === 'undefined') return; const y = WH.y;
  for (const a of SETP.props) { const sz = PROP_SIZE[a.k]; if (sz) STATIC_BOXES.push({ c: [a.x, y + sz[1] / 2, a.z], h: [sz[0], sz[1] / 2, sz[2]], yaw: a.yaw, setp: 1 });
    const L = PROP_LIGHT[a.k]; if (L && L[3] > 0) { const [px, pz] = pt(a, L[0], L[2]); const l = { p: [px, y + L[1], pz], r: L[3], col: L[4], s: L[5], always: true, k: 1, indoor: true, bloom: a.k === 'Bare bulb', pri: 2, setp: a }; LAMPS.push(l); SETP.lamps.push(l); } }
  /* the floors: one batch of boards and tiles */
  const b = MB(); for (const f of SETP.floors) { const x0 = Math.min(f.x0, f.x1), x1 = Math.max(f.x0, f.x1), z0 = Math.min(f.z0, f.z1), z1 = Math.max(f.z0, f.z1), R = PR(Math.round(x0 * 7 + z0 * 13) + 5);
    if (f.k === 'Bathroom tile') { const t = .15; for (let x = x0; x < x1 - .001; x += t) for (let z = z0; z < z1 - .001; z += t) { const i = Math.round((x - x0) / t) + Math.round((z - z0) / t), g = .82 + R() * .18, grime = R() < .08 ? .62 : 1, chip = R() < .03;
        const c = chip ? [120, 110, 90] : (i % 2 ? [70, 100, 150] : [218, 220, 210]).map(v => v * g * grime); mbBox(b, [x + t / 2, y + .045, z + t / 2], [t / 2 - .004, .01, t / 2 - .004], c, 32); }
      mbBox(b, [(x0 + x1) / 2, y + .02, (z0 + z1) / 2], [(x1 - x0) / 2, .02, (z1 - z0) / 2], [120, 112, 92], 32); }                  /* dirty grout under them */
    else { const w = .14; let i = 0; for (let x = x0; x < x1 - .001; x += w, i++) { let z = z0 - R() * 1.2; while (z < z1) { const L = .8 + R() * 1.6, za = Math.max(z, z0), zb = Math.min(z + L, z1); if (zb > za + .02) {
          const g = .7 + R() * .35, worn = 1 + .25 * Math.max(0, 1 - Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2 + .01)) * 1.6), odd = R() < .07, c = (odd ? [120, 84, 54] : [88, 62, 40]).map(v => v * g * worn);
          mbBox(b, [x + w / 2, y + .045, (za + zb) / 2], [w / 2 - .004, .01, (zb - za) / 2 - .003], c, 32); if (R() < .12) mbBox(b, [x + w / 2 + (R() - .5) * .05, y + .056, za + (zb - za) * R()], [.03 + R() * .03, .001, .05 + R() * .08], [40, 30, 22], 32); }
          z += L; } }
      mbBox(b, [(x0 + x1) / 2, y + .02, (z0 + z1) / 2], [(x1 - x0) / 2, .02, (z1 - z0) / 2], [20, 16, 12], 32); } }                    /* black in the gaps */
  SETP.fmesh = SETP.floors.length ? mbFinish(b) : null; }
const SETP_ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function setpDraw(gl, U, draw) { if (typeof WH === 'undefined') return; if (SETP.fmesh === undefined) setpBuild(); if (SETP.fmesh) draw(SETP.fmesh, U, SETP_ID); const y = WH.y;
  for (const a of SETP.props) draw(propMesh(a.k), U, M4.trs([a.x, y, a.z], Q.axis([0, 1, 0], a.yaw), [1, 1, 1]));
  if (SET.on && SET.hover && SETP.tool === 'props') { const p = setMark(); draw(propMesh(PROP_KINDS[SETP.pk]), U, M4.trs([p[0], y, p[1]], Q.axis([0, 1, 0], SETP.yaw), [1, 1, 1])); } }
{ const fd = fpsDraw; fpsDraw = function (gl, U, draw) { fd(gl, U, draw); try { setpDraw(gl, U, draw); } catch (e) {} }; }
{ const ms = mercShadow; mercShadow = function (draw) { ms(draw); if (typeof WH === 'undefined') return; for (const a of SETP.props) if (a.k !== 'Rug') draw(propMesh(a.k), M4.trs([a.x, WH.y, a.z], Q.axis([0, 1, 0], a.yaw), [1, 1, 1])); }; }
/* the tools: P props, F floors, W walls; T picks, R turns, click places, X removes what's under the mouse */
function setpStatus() { if (SETP.tool === 'walls') return setStatus(); const props = SETP.tool === 'props';
  say('SET BUILDER · ' + (props ? 'PROPS · ' + PROP_KINDS[SETP.pk] + ' · turned ' + Math.round(SETP.yaw * 180 / Math.PI) + '°' : 'FLOORS · ' + FLOOR_KINDS[SETP.fk] + (SET.a ? ' · click the opposite corner' : ' · click one corner')) +
    '<br><span style="opacity:.7">T next · Shift+T back · ' + (props ? 'click-and-drag to put it down and turn it · click one already down to pick it up · R turn · ' : '') + 'X remove under the mouse · W walls · P props · F floors · V walk in first person · arrows / left stick move · B done</span>', 5); }
addEventListener('keydown', e => { if (!SET.on || e.repeat || e.target.tagName === 'INPUT') return; const c = e.code, take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (c === 'KeyP') { take(); SETP.tool = 'props'; SET.a = null; setpStatus(); } else if (c === 'KeyF') { take(); SETP.tool = 'floors'; SET.a = null; setpStatus(); } else if (c === 'KeyW') { take(); SETP.tool = 'walls'; SET.a = null; setStatus(); }
  else if (c === 'Digit1') { take(); SETP.tool = 'walls'; setStatus(); }
  else if (SETP.tool !== 'walls' && c === 'KeyT') { take(); if (SETP.tool === 'props') SETP.pk = (SETP.pk + (e.shiftKey ? PROP_KINDS.length - 1 : 1)) % PROP_KINDS.length; else SETP.fk = (SETP.fk + 1) % FLOOR_KINDS.length; setpStatus(); }
  else if (c === 'KeyR') { take(); if (SETP.tool === 'props') { SETP.yaw += e.shiftKey ? Math.PI / 12 : Math.PI / 2; setpStatus(); } }
  else if (SETP.tool !== 'walls' && c === 'KeyX') { take(); setpRemove(); }
  else if (SETP.tool !== 'walls' && (c === 'KeyZ' || c === 'Backspace')) { take(); if (SETP.tool === 'props') SETP.props.pop(); else SETP.floors.pop(); setpSave(); setpStatus(); } }, true);
function setpRemove() { const p = SET.hover || setMark(); let bi = -1, bd = 1.2; SETP.props.forEach((a, i) => { const d = Math.hypot(a.x - p[0], a.z - p[1]); if (d < bd) { bd = d; bi = i; } });
  if (bi >= 0) { SETP.props.splice(bi, 1); setpSave(); setpStatus(); return; }
  const fi = SETP.floors.findIndex(f => p[0] > Math.min(f.x0, f.x1) && p[0] < Math.max(f.x0, f.x1) && p[1] > Math.min(f.z0, f.z1) && p[1] < Math.max(f.z0, f.z1)); if (fi >= 0) { SETP.floors.splice(fi, 1); setpSave(); setpStatus(); } }
/* a click places a prop, or a floor corner; in walls mode it's the walls' own click */
{ const sp = setPoint; setPoint = function (chain) { if (SETP.tool === 'walls') return sp(chain); const p = setMark();
  if (SETP.tool === 'props') { SETP.props.push({ k: PROP_KINDS[SETP.pk], x: p[0], z: p[1], yaw: SETP.yaw }); setpSave(); setpStatus(); return; }
  if (!SET.a) { SET.a = p; setpStatus(); return; } if (Math.abs(p[0] - SET.a[0]) > .1 && Math.abs(p[1] - SET.a[1]) > .1) { SETP.floors.push({ k: FLOOR_KINDS[SETP.fk], x0: SET.a[0], z0: SET.a[1], x1: p[0], z1: p[1] }); setpSave(); } SET.a = null; setpStatus(); }; }
/* ---------- more of the old New York apartment ---------- */
{ const pm = propMesh; propMesh = function (k) { if (SETP.mesh[k]) return SETP.mesh[k]; if (!PROP_KINDS2.includes(k)) return pm(k); const b = MB(), R = PR(k.length * 131 + 7);
  const B = (x, y, z, hx, hy, hz, col, mat = 32) => mbBox(b, [x, y, z], [hx, hy, hz], col.map(v => Math.max(0, Math.min(255, v))), mat);
  const C = (x0, y0, z0, x1, y1, z1, r0, r1, col, mat = 32, n = 12) => mbPrism(b, [x0, y0, z0], [x1, y1, z1], r0, r1, col, mat, n);
  const cream = [218, 208, 178], stain = [170, 140, 70], chrome = [150, 148, 140], rust = [120, 70, 40], wood = [92, 66, 44], dark = [40, 34, 30], tile = i => (i % 2 ? [70, 100, 150] : [220, 222, 212]);
  if (k === 'Shower (sliding doors)') {   /* a tub in a tiled alcove, two frosted sliding doors on a track, the shower head out of the back wall, a frosted window above */
    B(0, .25, 0, .8, .25, .4, cream); B(0, .49, 0, .72, .015, .32, [190, 180, 150]); B(0, .495, .2, .1, .002, .06, stain);
    for (const [x, z, hx, hz] of [[0, -.43, .8, .03], [-.83, 0, .03, .43], [.83, 0, .03, .43]]) { B(x, 1.1, z, hx, 1.1, hz, [176, 170, 150]);   /* the alcove walls, tiled inside */
      const along = hx > hz, n = Math.round((along ? hx : hz) * 2 / .15); for (let i = 0; i < n; i++) for (let j = 0; j < 12; j++) { const a = -((along ? hx : hz)) + .075 + i * .15, yy = .55 + j * .15, g = .8 + R() * .2, cc = (R() < .05 ? [130, 120, 100] : tile(i + j)).map(v => v * g * (yy < .8 ? .8 : 1));
        if (along) B(a, yy, z + .035, .071, .071, .004, cc); else B(x + (x < 0 ? .035 : -.035), yy, a, .004, .071, .071, cc); } }
    B(0, 2.0, -.395, .26, .26, .005, [160, 170, 168], 2); B(0, 2.0, -.39, .22, .22, .003, [190, 200, 200], 45); B(0, 2.0, -.387, .004, .22, .002, [120, 120, 116]);   /* the little frosted window, light coming through */
    C(0, 1.75, -.4, 0, 1.8, -.25, .015, .015, chrome, 2, 8); C(0, 1.8, -.25, 0, 1.76, -.2, .035, .05, chrome, 2, 10); B(-.15, 1.2, -.395, .03, .03, .01, chrome, 2); B(.15, 1.2, -.395, .03, .03, .01, chrome, 2);
    B(0, 1.5, -.396, .05, .25, .002, [150, 125, 80]); B(0, 1.22, -.396, .06, .02, .002, [120, 80, 40]);   /* the leak: a long yellow-brown streak under the head */
    B(0, 2.08, .38, .8, .015, .02, chrome, 2); B(0, .52, .38, .8, .01, .02, chrome, 2);                   /* the track top and bottom */
    for (const [x, z] of [[-.4, .37], [.38, .395]]) { B(x, 1.3, z, .4, .77, .008, [176, 190, 190], 23); B(x, 1.3, z + (z > .38 ? .009 : -.009), .4, .77, .002, [200, 210, 208], 23); B(x + .34, 1.3, z + .012, .01, .12, .01, chrome, 2); B(x, .56, z, .4, .03, .01, [150, 130, 90]); } }   /* frosted panels, a grimy bottom */
  else if (k === 'Clawfoot tub') { C(-.65, .5, 0, .65, .5, 0, .36, .36, cream, 32, 16); B(0, .78, 0, .7, .03, .37, cream); B(0, .8, 0, .62, .01, .29, [190, 180, 150]); B(0, .45, 0, .66, .12, .37, cream);
    for (const [x, z] of [[-.5, -.25], [.5, -.25], [-.5, .25], [.5, .25]]) C(x, .15, z, x, 0, z, .05, .03, [160, 140, 90], 2, 8); C(-.6, .82, 0, -.6, 1.0, 0, .015, .015, chrome, 2, 8); B(.2, .805, .1, .15, .002, .1, stain); }
  else if (k === 'Tall radiator') { for (let i = 0; i < 12; i++) { C(-.5 + i * .09, .12, 0, -.5 + i * .09, 1.0, 0, .038, .038, [200, 188, 160], 32, 8); C(-.5 + i * .09, 1.0, 0, -.5 + i * .09, 1.04, 0, .038, .02, [200, 188, 160], 32, 8); }
    C(-.55, .15, 0, .55, .15, 0, .03, .03, [180, 170, 145], 32, 8); C(-.55, .95, 0, .55, .95, 0, .025, .025, [180, 170, 145], 32, 8); for (const x of [-.48, .48]) C(x, 0, 0, x, .12, 0, .03, .03, [160, 150, 130], 32, 8);
    C(.55, .15, 0, .7, .15, 0, .025, .025, rust, 2, 8); C(.7, .15, 0, .7, 3.0, 0, .025, .025, [170, 160, 140], 2, 8); B(.62, .15, 0, .04, .04, .04, rust); for (let i = 0; i < 6; i++) B(-.4 + i * .15, 1.0 + R() * .02, 0, .02, .005, .04, [220, 210, 190]); }
  else if (k === 'Window + blinds') { B(0, 1.55, -.06, .62, .78, .02, [60, 70, 80], 45); B(0, .74, 0, .7, .03, .12, [200, 196, 180]); for (const x of [-.68, .68]) B(x, 1.55, 0, .04, .82, .06, [190, 186, 170]); B(0, 2.37, 0, .7, .04, .06, [190, 186, 170]); B(0, 1.55, -.04, .62, .015, .02, [190, 186, 170]);
    for (let i = 0; i < 22; i++) { const y = 2.3 - i * .055, tilt = i > 15 ? .02 : 0; B(0, y, .07, .64, .006, .025, [222, 214, 190].map(v => v * (.92 + R() * .08))); } B(.3, 2.0, .1, .005, .35, .005, [200, 196, 180]); }   /* the blinds, a few at the bottom crooked */
  else if (k === 'Window AC') { B(0, 1.2, 0, .32, .2, .3, [200, 196, 180]); for (let i = 0; i < 10; i++) B(0, 1.06 + i * .03, .305, .27, .006, .004, [120, 120, 116]); B(.2, 1.36, .305, .06, .03, .004, [60, 60, 60]); B(0, .95, .32, .04, .04, .002, [120, 90, 50]); }
  else if (k === 'Steam pipe') { C(0, 0, 0, 0, 3.2, 0, .045, .045, [170, 160, 140], 2, 10); for (const y of [.5, 1.6, 2.7]) C(0, y, 0, 0, y + .06, 0, .055, .055, rust, 2, 10); B(0, .3, 0, .05, .02, .05, [140, 100, 60]); }
  else if (k === 'Wall phone') { B(0, 1.45, 0, .09, .14, .04, [210, 200, 170]); C(-.1, 1.55, .05, -.1, 1.35, .05, .025, .025, [200, 190, 160], 32, 8); for (let i = 0; i < 12; i++) B(-.1 + Math.sin(i) * .02, 1.32 - i * .03, .05, .01, .015, .01, [180, 170, 150]); }
  else if (k === 'Wall sconce') { B(0, 1.8, 0, .05, .08, .02, [150, 130, 80], 2); C(0, 1.82, .02, 0, 1.92, .1, .02, .08, [240, 210, 160], 45, 10); }
  else if (k === 'Ceiling fan') { C(0, 3.2, 0, 0, 2.8, 0, .012, .012, dark, 32, 6); C(0, 2.8, 0, 0, 2.68, 0, .1, .08, [150, 130, 90], 2, 12); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; B(Math.cos(a) * .45, 2.74, Math.sin(a) * .45, .35 * Math.abs(Math.cos(a)) + .06 * Math.abs(Math.sin(a)), .005, .35 * Math.abs(Math.sin(a)) + .06 * Math.abs(Math.cos(a)), wood); } C(0, 2.66, 0, 0, 2.58, 0, .08, .05, [240, 220, 180], 45, 10); }
  else if (k === 'Boxes') { let y = 0; for (let i = 0; i < 5; i++) { const w = .2 + R() * .12, h = .15 + R() * .12, x = (R() - .5) * .3 + (i > 2 ? .4 : 0), z = (R() - .5) * .2; const yy = i === 2 || i === 4 ? .32 : 0; B(x, yy + h, z, w, h, w * .8, [150, 120, 80].map(v => v * (.85 + R() * .2))); B(x, yy + h * 2 + .002, z, w, .002, .02, [180, 170, 120]); } }
  else if (k === 'Books') { let x = -.3; for (let i = 0; i < 14; i++) { const w = .02 + R() * .025, h = .2 + R() * .08; B(x + w, h / 2, 0, w, h / 2, .1, [[120, 40, 30], [40, 60, 90], [60, 80, 50], [150, 130, 90], [70, 50, 40]][Math.floor(R() * 5)]); x += w * 2 + .002; } for (let i = 0; i < 5; i++) B(.35, .03 + i * .045, 0, .14, .02, .11, [[160, 150, 120], [90, 40, 30], [50, 70, 90]][i % 3]); }
  else if (k === 'Mattress on floor') { B(0, .1, 0, .7, .1, 1.0, [184, 176, 150]); B(.25, .202, .2, .3, .002, .25, stain); B(-.2, .23, -.8, .28, .05, .14, [200, 196, 180]); B(.1, .22, .3, .65, .03, .6, [90, 60, 60]); }
  else if (k === 'Ashtray + bottles') { C(0, .0, 0, 0, .03, 0, .07, .07, [60, 60, 66], 2, 10); for (let i = 0; i < 5; i++) B((R() - .5) * .08, .035, (R() - .5) * .08, .025, .005, .005, [230, 220, 200]);
    for (let i = 0; i < 4; i++) { const x = .15 + R() * .3, z = (R() - .5) * .3; C(x, 0, z, x, .22, z, .035, .035, [60, 90, 50], 23, 8); C(x, .22, z, x, .3, z, .035, .012, [60, 90, 50], 23, 8); } C(-.2, .03, .1, .05, .03, .2, .035, .035, [120, 80, 40], 23, 8); }
  else if (k === 'Clothes rack') { for (const x of [-.6, .6]) C(x, 0, 0, x, 1.6, 0, .012, .012, chrome, 2, 6); C(-.6, 1.6, 0, .6, 1.6, 0, .012, .012, chrome, 2, 6); for (const x of [-.6, .6]) C(x, .02, -.25, x, .02, .25, .012, .012, chrome, 2, 6);
    for (let i = 0; i < 7; i++) { const x = -.5 + i * .16 + (R() - .5) * .04; B(x, 1.2, 0, .02, .38, .22, [[40, 40, 44], [90, 70, 50], [120, 40, 40], [200, 196, 186], [60, 70, 90]][Math.floor(R() * 5)]); } }
  else if (k === 'Coat hooks') { B(0, 1.75, 0, .4, .04, .015, wood); for (let i = 0; i < 4; i++) { C(-.3 + i * .2, 1.75, .02, -.3 + i * .2, 1.78, .08, .01, .008, [150, 130, 80], 2, 6); } B(-.1, 1.35, .08, .16, .4, .06, [50, 44, 40]); B(.25, 1.5, .06, .1, .25, .03, [120, 30, 30]); }
  else if (k === 'Record player') { B(0, .3, 0, .4, .3, .22, wood); for (let i = 0; i < 12; i++) B(-.35 + i * .06, .3, .05, .008, .14, .1, [[30, 30, 30], [140, 60, 40], [200, 180, 120], [60, 80, 120]][i % 4]); B(0, .64, 0, .24, .04, .18, [70, 50, 36]); C(-.04, .68, 0, -.04, .69, 0, .15, .15, [20, 20, 20], 32, 16); C(-.04, .69, 0, -.04, .695, 0, .04, .04, [180, 40, 30], 32, 10); C(.17, .69, -.12, .05, .7, .04, .006, .006, chrome, 2, 4); }
  return SETP.mesh[k] = mbFinish(b); }; }
const PROP_KINDS2 = ['Shower (sliding doors)', 'Clawfoot tub', 'Tall radiator', 'Window + blinds', 'Window AC', 'Steam pipe', 'Wall phone', 'Wall sconce', 'Ceiling fan', 'Boxes', 'Books', 'Mattress on floor', 'Ashtray + bottles', 'Clothes rack', 'Coat hooks', 'Record player'];
PROP_KINDS.splice(4, 0, 'Shower (sliding doors)', 'Clawfoot tub'); PROP_KINDS.push(...PROP_KINDS2.filter(k => !PROP_KINDS.includes(k)));
Object.assign(PROP_SIZE, { 'Shower (sliding doors)': [.86, 1.1, .45], 'Clawfoot tub': [.72, .45, .4], 'Tall radiator': [.58, .55, .08], 'Window AC': [.33, .2, .3], 'Steam pipe': [.05, 1.6, .05], 'Boxes': [.55, .3, .3], 'Mattress on floor': [.72, .12, 1.02], 'Clothes rack': [.62, .8, .26], 'Record player': [.41, .35, .23] });
Object.assign(PROP_LIGHT, { 'Wall sconce': [0, 1.88, .12, 4.5, [1, .74, .45], 1.1], 'Ceiling fan': [0, 2.55, 0, 7, [1, .86, .66], 1.3], 'Shower (sliding doors)': [0, 2.0, -.2, 3, [.75, .85, 1], .6], 'Window + blinds': [0, 1.7, .4, 4.5, [.7, .8, 1], .7] });

/* the mouse in the props tool: press where it goes, drag to turn it, let go to set it down. Press on one that's already down to pick it up; it then rides the mouse until you put it down again. */
SET.hook = (kind, e) => { if (SETP.tool !== 'props' || !SET.hover) return false; const p = setMark();
  if (kind === 'down') { if (!SETP.held) { let bi = -1, bd = .7; SETP.props.forEach((a, i) => { const d = Math.hypot(a.x - SET.hover[0], a.z - SET.hover[1]); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0) { const a = SETP.props.splice(bi, 1)[0]; SETP.held = a; SETP.pk = Math.max(0, PROP_KINDS.indexOf(a.k)); SETP.yaw = a.yaw; setpSave(); say('Picked up the ' + a.k + ' · click where it goes (drag to turn it)', 2.5); return true; } }
    SETP.drop = { x: p[0], z: p[1], yaw: SETP.yaw }; return true; }
  if (kind === 'move' && SETP.drop) { const dx = SET.hover[0] - SETP.drop.x, dz = SET.hover[1] - SETP.drop.z; if (Math.hypot(dx, dz) > .25) { let a = Math.atan2(-dz, dx) + Math.PI / 2; if (!e.shiftKey) a = Math.round(a / (Math.PI / 12)) * Math.PI / 12; SETP.yaw = SETP.drop.yaw = a; } return true; }
  if (kind === 'up' && SETP.drop) { SETP.props.push({ k: PROP_KINDS[SETP.pk], x: SETP.drop.x, z: SETP.drop.z, yaw: SETP.drop.yaw }); SETP.drop = null; SETP.held = null; setpSave(); setpStatus(); return true; }
  return false; };
/* while you're pressing, the prop stays where you pressed and turns to follow the mouse */
{ const sm = setMark; setMark = function () { if (typeof SETP !== 'undefined' && SETP.drop) return [SETP.drop.x, SETP.drop.z]; return sm(); }; }
