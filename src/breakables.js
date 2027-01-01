/* ===== knock-down signs and hay bales =====
   The chevron boards on the bends and the hay bales on the insides are kept out of the big course model and drawn as their own small
   model (rebuilt only when one breaks or comes back). Any truck, yours or the computer's, that runs into one at speed smashes it:
   a board breaks into its legs, panel and arrow bits that fly, bounce and settle; a bale bursts into chunks, straw and a cloud of hay dust.
   They don't stop a truck (a bale takes a little speed off). After about ten seconds, once nobody is right next to it, it grows back.
   Switch: raceBreakables ("Signs and hay bales break when hit, and come back"). Off = the old solid bales and fixed boards. */
const BRK = { by: {}, list: null, key: '', grid: null, dirty: true, mesh: null, bits: [], cubes: null, back: 10 };
function brkOn() { return S.raceBreakables !== false; }
/* called while the course model is built: take the piece (and keep it out of the course model) when breakables are on */
function brkTake(c) { if (!brkOn() || !RALLY.course) return false; (BRK.by[RALLY.course.name] = BRK.by[RALLY.course.name] || []).push(c); c.broken = 0; c.grow = 1; return true; }
{ const o = rallyMesh; rallyMesh = function () { BRK.by = {}; BRK.key = ''; BRK.bits.length = 0; return o.apply(this, arguments); }; }
/* Chunk sorting only changes indices. Keep the original position range so a
   whole bay, including its occupants, can sink without rebuilding the track. */
function brkRange(b,start,c) {
  if (!brkTake(c)) return;
  c.start = start;
  c.original = new Float32Array(b.p.slice(start));
}
// The scenery mesh is replaced independently whenever the player changes looks.
function brkScenery(b,start,T) {
  if (b.p.length===start) return;
  const original=new Float32Array(b.p.slice(start));
  let height=0, radius=.35, green=0;
  for(let i=0;i<original.length;i+=3) {
    const h=original[i+1]-T.y, j=(start+i)/3*4;
    height=Math.max(height,h);
    if(h<2) radius=Math.max(radius,Math.hypot(original[i]-T.x,original[i+2]-T.z));
    if(b.c[j+1]>b.c[j]*1.1) green++;
  }
  (b.props ||= []).push({kind:'prop',scenery:true,start,original,x:T.x,y:T.y,z:T.z,height,
    leafy:green>original.length/18,radius:Math.min(4,radius),broken:0,grow:1});
}
function brkFinishScenery(b) {
  if(!b.i.length) return null;
  const mesh=mbFinishChunked(b,48);
  mesh.props=b.props || [];
  return mesh;
}
function brkSink(c,drop) {
  if (drop === c.drop) return;
  const gl = R.gl, m = c.scenery ? MESH.scen : MESH.rallyBy[BRK.key];
  const data = c.work || (c.work = c.original.slice());
  for (let i=1;i<data.length;i+=3) data[i] = c.original[i]-drop;
  gl.bindBuffer(gl.ARRAY_BUFFER,m.positionBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER,c.start*4,data);
  c.drop = drop;
  if (!drop) c.work = null;
}
function brkContact(c,B,fx,fz) {
  if(c.scenery && !c.axis) {
    const dx=c.x-B.x[0], dz=c.z-B.x[2], dy=B.x[1]-c.y;
    return dy>=-1 && dy<=c.height+1 && Math.hypot(Math.max(0,Math.abs(dx*fx+dz*fz)-2.6),Math.max(0,Math.abs(dz*fx-dx*fz)-1.1))<=c.radius;
  }
  const a=c.axis || [1,0,0], half=c.half || 0, depth=c.rows ? .56 : .15;
  const dot=Math.abs(a[0]*fx+a[2]*fz), cross=Math.abs(a[0]*fz-a[2]*fx);
  for (const row of c.rows || [c]) {
    const dx=row.x-B.x[0], dz=row.z-B.x[2], dy=B.x[1]-row.y;
    if (dy < -1 || dy > row.height+1) continue;
    if (Math.abs(dx*fx+dz*fz)<=2.6+half*dot+depth*cross &&
        Math.abs(dz*fx-dx*fz)<=1.1+half*cross+depth*dot &&
        Math.abs(dx*a[0]+dz*a[2])<=half+2.6*dot+1.1*cross &&
        Math.abs(dz*a[0]-dx*a[2])<=depth+2.6*cross+1.1*dot) return true;
  }
  return false;
}
function brkCollapse(c,bit) {
  const rand=Math.random, stand=c.kind==='stand', fan=c.kind==='fan';
  const offset=()=>{
    const row=stand ? c.rows[Math.floor(rand()*5)] : c, d=(rand()*2-1)*(c.half||0);
    return [row.x-c.x+(c.axis?.[0]||0)*d,row.y-c.y+Math.min(4,row.height)*(.45+.55*rand()),row.z-c.z+(c.axis?.[2]||0)*d];
  };
  const count=stand ? Math.round(68*(S.standDust??100)/100) : fan ? 7 : 12;
  for(let i=0;i<count;i++) puff(V.add([c.x,c.y,c.z],offset()),[0,0,0],
    i%2 ? [187,168,143] : [157,144,128],stand?2.4:1,1.5,
    stand?1.45*(S.standLife??100)/100:.75,stand?1.25*(S.standSize??100)/100:.55,2);
  const pieces=stand ? Math.round(24*(S.standRubble??100)/100) : fan ? 0 : c.kind==='tape' ? 3 : 10;
  for(let i=0;i<pieces && BRK.bits.length<240;i++) {
    bit(c.scenery ? (c.leafy ? i%3 ? 'leaf':'wood' : 'stone') : stand ? 'stone' : i%3 ? 'white':'grey',offset(),(stand || c.scenery)?[.3+rand()*.55,.18+rand()*.24,.42]:[.8,.12,.38],.85);
    const d=BRK.bits[BRK.bits.length-1];
    d.v[0]*=.18; d.v[2]*=.18; d.life=3+rand()*3;
  }
}
/* the model of all the standing ones */
function brkBuild() { const b = MB(); let n = 0; for (const c of BRK.list || []) { if (c.original || c.broken || c.grow < 1) continue; (c.kind === 'bale' ? rallyBale : rallyChevron)(b, c); n++; }
  BRK.mesh = n ? mbFinish(b) : null; BRK.dirty = false; }
/* one piece on its own, built round its foot (for growing back) */
function brkOne(c) { if (c.m) return c.m; const b = MB(), l = Object.assign({}, c, { x: 0, y: 0, z: 0 }); (c.kind === 'bale' ? rallyBale : rallyChevron)(b, l); return (c.m = mbFinish(b)); }
function brkCubes() { if (BRK.cubes) return BRK.cubes; const out = {}; for (const [k, col, mat] of [['wood',[126,78,43],10],['leaf',[89,133,61],10],['stone',[159,154,145],10],['black', [26, 26, 28], 10], ['white', [244, 240, 226], 10], ['grey', [70, 70, 70], 10], ['hay', [214, 180, 92], 10], ['hay2', [176, 140, 64], 10]]) { const b = MB(); mbBox(b, [0, 0, 0], [.5, .5, .5], col, mat); out[k] = mbFinish(b); } return (BRK.cubes = out); }
function brkSmash(c, B) { c.broken = TIME || .000001; c.grow = 0; if (!c.original) BRK.dirty = true; const R = Math.random, v = B ? B.v : [0, 0, 0], base = [c.x, c.y, c.z];
  const bit = (k, off, size, kick) => BRK.bits.push({ k, p: V.add(base, off), q: Q.axis(V.norm([R() - .5, R() - .5, R() - .5]), R() * 6), w: V.norm([R() - .5, R() - .5, R() - .5]), ws: 4 + R() * 10,
    v: [v[0] * (.45 + R() * .6) + (R() - .5) * 4 * kick, 2 + R() * 4 * kick, v[2] * (.45 + R() * .6) + (R() - .5) * 4 * kick], s: size, age: 0, life: 5 + R() * 3 });
  if (c.original) return brkCollapse(c,bit);
  if (c.kind === 'chev') { for (const e of [-.42, .42]) bit('grey', [0, .6, 0], [.08, 1.2, .08], 1); for (let k = 0; k < 4; k++) bit('black', [0, 1.3 + (k % 2) * .3, (k - 1.5) * .25], [.06, .38, .5], 1); for (let k = 0; k < 5; k++) bit('white', [0, 1.45, 0], [.06, .1, .26], 1.2); }
  else { for (let k = 0; k < 7; k++) bit(k % 2 ? 'hay' : 'hay2', [(R() - .5) * .8, .45 + (R() - .5) * .6, (R() - .5) * .8], [.25 + R() * .3, .2 + R() * .25, .25 + R() * .3], 1.3);
    for (let k = 0; k < 18; k++) bit(k % 3 ? 'hay' : 'hay2', [(R() - .5) * .8, .5, (R() - .5) * .8], [.03, .03, .35 + R() * .3], 1.8);
    if (typeof puff === 'function') for (let k = 0; k < 34; k++) puff([c.x + (R() - .5), c.y + .3 + R() * .7, c.z + (R() - .5)], v, k % 2 ? [196, 168, 104] : [222, 198, 140], 2.6, 2.8, 1.6, .55); } }
function brkGrid(list) { const g = new Map(); for (const c of list) { const k = Math.floor(c.x / 16) + ',' + Math.floor(c.z / 16); if (!g.has(k)) g.set(k, []); g.get(k).push(c); } return g; }
frameStep('post', 'breakables', (dt) => { dt = Math.min(dt || 1 / 60, .05); const name = RALLY.course && RALLY.course.name, base = brkOn() && name ? BRK.by[name] : null;
  const props = brkOn() && MESH.scen && MESH.scen.props;
  if (base!==BRK.base || props!==BRK.props) {
    if(!brkOn()) for(const c of BRK.props || []) if(c.drop && MESH.scen) brkSink(c,0);
    BRK.base=base; BRK.props=props;
    BRK.combined=props ? (base || []).concat(props) : base;
  }
  const list=BRK.combined;
  if (list !== BRK.list) { BRK.key = name; BRK.list = list; BRK.grid = list ? brkGrid(list) : null; BRK.dirty = true; BRK.bits.length = 0; for (const c of list || []) { c.broken = 0; c.grow = 1; if (c.drop) brkSink(c,0); } }
  if (!list) { BRK.mesh = null; return; }
  /* hits: only the pieces in the cells round each truck */
  if (!(typeof REPLAY !== 'undefined' && REPLAY.on)) for (const T of [TRUCK, ...(typeof AIS !== 'undefined' ? AIS : [])]) { const B = T && T.body; if (!B) continue; const sp = Math.hypot(B.v[0], B.v[2]); if (sp < 2.5) continue;
    const f = B.dirW([1, 0, 0]), fl = Math.hypot(f[0], f[2]) || 1, fx = f[0] / fl, fz = f[2] / fl, cx = Math.floor(B.x[0] / 16), cz = Math.floor(B.x[2] / 16);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const cell = BRK.grid.get((cx + i) + ',' + (cz + j)); if (!cell) continue;
      for (const c of cell) { if (c.broken || c.grow < .6) continue; if (c.original) { if (c.grow===1 && brkContact(c,B,fx,fz)) brkSmash(c,B); continue; } const dx = c.x - B.x[0], dz = c.z - B.x[2], lx = dx * fx + dz * fz, lz = -dx * fz + dz * fx, r = c.kind === 'bale' ? .65 : .55;
        if (Math.abs(lx) < 2.8 + r && Math.abs(lz) < 1.15 + r && Math.abs(c.y + .7 - B.x[1]) < 2.6) { brkSmash(c, B); const k = c.kind === 'bale' ? .96 : .99; B.v[0] *= k; B.v[2] *= k; } } } }
  /* coming back: after about ten seconds, once no truck is right beside it, it grows back over most of a second */
  const back = +(S.breakBack ?? BRK.back);
  for (const c of list) { if (c.broken && TIME - c.broken > back) { const near = [TRUCK, ...(typeof AIS !== 'undefined' ? AIS : [])].some(T => T && T.body && Math.hypot(T.body.x[0] - c.x, T.body.x[2] - c.z) < 9); if (!near) { c.broken = 0; c.grow = 0; } }
    if (!c.broken && c.grow < 1) { c.grow = Math.min(1, c.grow + dt / .8); if (c.grow >= 1 && !c.original) BRK.dirty = true; }
    if (c.original && (c.broken || c.drop)) {
      const t = Math.min(1,Math.max(0,(TIME-c.broken)/(c.rows ? .65 : .23)));
      brkSink(c, (c.rows ? 6 : c.height+1)*(c.broken ? t*t : 1-smooth(c.grow)));
    }
  }
  if (BRK.dirty) brkBuild();
  /* the bits: fly, tumble, bounce, settle, then sink away */
  const g = typeof GRAV !== 'undefined' ? GRAV : 9.81;
  for (let i = BRK.bits.length - 1; i >= 0; i--) { const d = BRK.bits[i]; d.age += dt; if (d.age > d.life) { BRK.bits.splice(i, 1); continue; }
    d.v[1] -= g * dt; d.p = V.add(d.p, V.mul(d.v, dt)); if (d.ws > .05) d.q = Q.norm ? Q.norm(Q.mul(Q.axis(d.w, d.ws * dt), d.q)) : Q.mul(Q.axis(d.w, d.ws * dt), d.q);
    const gy = groundH(d.p[0], d.p[2]) + Math.min(d.s[0], d.s[1], d.s[2]) * .5; if (d.p[1] < gy) { d.p[1] = gy; d.v[1] = Math.abs(d.v[1]) > 1 ? -d.v[1] * .3 : 0; d.v[0] *= .6; d.v[2] *= .6; d.ws *= .55; } } });
function brkDraw(draw) { if (!BRK.list) return; const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  if (BRK.mesh) draw(BRK.mesh, ID);
  for (const c of BRK.list) if (!c.original && !c.broken && c.grow < 1) { const k = smooth(c.grow); draw(brkOne(c), M4.trs([c.x, c.y, c.z], Q.ident(), [k, k, k])); }
  if (BRK.bits.length) { const C = brkCubes(); for (const d of BRK.bits) { const f = d.age > d.life - 1 ? Math.max(0, d.life - d.age) : 1; draw(C[d.k], M4.trs(d.p, d.q, d.s.map(v => v * f))); } } }
if (typeof UI !== 'undefined' && UI.onChange) UI.onChange.push(k => { if (k !== 'raceBreakables') return; try { MESH.rally = rallyMesh(); } catch (e) { console.warn('breakables', e); } });
