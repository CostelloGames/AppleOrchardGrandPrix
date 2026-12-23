/* ===== career unlocks for the rider: the motorcycle, capes and helmets (they open up as you win races) =====
   Garage > Wear & tear page, under the wheel sets: RIDE (truck, or the motorcycle once you've won 3 races), CAPE and HELMET.
   In the career the ride picked here decides truck or bike; outside it, the "Play as a motorcycle" switch does. */
CAT.ride = [['truck', 'Truck', 0, 0, 0], ['bike', 'Motorcycle', 1500, 1, 3]];
CAT.cape = [['none', 'No cape', 0, 0, 0], ['red', 'Red cape', 300, 1, 1], ['black', 'Black cape', 300, 2, 2], ['purple', 'Royal purple cape', 450, 3, 4], ['gold', 'Gold cape', 800, 4, 6]];
CAT.helmet = [['none', 'Plain white', 0, 0, 0], ['mx', 'Motocross', 200, 1, 1], ['visor', 'Chrome visor', 300, 2, 2], ['devil', 'Devil horns', 400, 3, 3], ['skull', 'Skull', 500, 4, 5], ['crown', 'Crown', 900, 5, 8]];
const CAPE_COLS = { red: [170, 20, 20], black: [16, 16, 18], purple: [90, 30, 130], gold: [220, 170, 40] };
{ const o = wearSection; wearSection = function (el, add, sect) { o.apply(this, arguments); const C = car(), T = C.truck; for (const k of ['ride', 'cape', 'helmet']) { C.owned[k] = C.owned[k] || [CAT[k][0][0]]; }
    const list = (key, title) => { sect(title); CAT[key].forEach(it => { if (wheelLocked(it) && !C.owned[key].includes(it[0])) { const b = add(el, 'button', '', 'it'); b.innerHTML = `<span>🔒 ${it[1]}</span><span class="pr no">win ${it[4]} race${it[4] > 1 ? 's' : ''}</span>`; b.disabled = true; b.style.opacity = .55; return; }
      garItem(el, key, it, String(T[key] || CAT[key][0][0]) === it[0], () => { T[key] = it[0]; }); }); };
    list('ride', 'Ride (the motorcycle opens after 3 wins)'); list('cape', 'Cape (worn on the motorcycle)'); list('helmet', 'Helmet (worn on the motorcycle)'); }; }
/* in the career, picking the motorcycle as your ride puts you on it (the "Play as a motorcycle" switch works too) */
function rideIsBike() { try { return typeof careerOn === 'function' && careerOn() && car().truck.ride === 'bike'; } catch (e) { return false; } }
function riderCape() { let c = 'none'; try { if (careerOn()) c = car().truck.cape || 'none'; } catch (e) { } if (c === 'none') c = S.bikeCape || 'none'; return c !== 'none' ? CAPE_COLS[c] : null; }
function riderHelmet() { let h = 'none'; try { if (careerOn()) h = car().truck.helmet || 'none'; } catch (e) { } return h !== 'none' ? h : (S.bikeHelmet || 'none'); }
