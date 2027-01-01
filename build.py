import os
import os
HERE=os.path.dirname(os.path.abspath(__file__))
D=os.path.join(HERE,'src')+'/'
# race-only build: just the truck, the world, the courses and the AI racers
order=['racestubs.js','world.js','math.js','gl.js','meshes.js','looks.js','racetruck.js','rallytruck.js','hatchcar.js','suspension.js','patch.js','physics.js','ui.js','audio.js','game.js','rally.js','island.js','moon.js','baja.js', 'hell.js','codriver.js','ai.js','mud.js','ghost.js','scenery.js','extras.js','island2.js','island3.js','island4.js','bridges.js','loop.js','bike.js','spray.js','racemenu.js','replay.js','studio.js','lens.js','deluxe_data.js','deluxe2_data.js','drivers.js','eject.js','wheelbase.js','tumble.js','voice.js','crashsound.js','truckfade.js','skystorm.js','splash.js','radio.js','recap.js','quips.js','trophy.js','cer_data.js','ceremony.js','hiscore.js','kit_data.js','creator.js','drvmine.js','act_data.js','skins_data.js','drvact.js','career.js','garage.js','wear.js','cine.js','intro.js','teach.js','gamemenu.js','sound3d.js','base.js','maxgfx.js','ao.js','gp.js','repair.js','racers.js','imps.js','dusthaze.js', 'trackwear.js','unlocks.js','frontmenu.js', 'arcade.js','breakables.js', 'comm.js', 'castsheets.js', 'scene.js', 'crowd.js','crowdjokes.js', 'lineup.js', 'talk.js']
js='\n'.join(open(D+f).read() for f in order)
html='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Apple Orchard Grand Prix Racing</title>
<meta name="claude:search" content="Apple Orchard Grand Prix is a 3D off-road truck racing game. You drive a pickup with suspension physics around orchards, hills and a small town, and race AI trucks on three rally courses. It has a chunky low-resolution pixel look. Also a driving game, rally game or racing simulator, with a Low-spec mode for slow computers.">
<link rel="artifact-thumbnail" href="thumb.jpg">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#cv{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;image-rendering:pixelated}</style></head>
<body><canvas id="cv"></canvas><div id="ui"><div id="start" style="display:none"></div></div>
<div id="err" style="position:fixed;left:0;bottom:0;color:#f88;font:12px monospace;white-space:pre-wrap;z-index:9"></div>
<button id="gameScreen" style="position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#151921ed;color:#ffe24a;border:1px solid #ffe24a88;border-radius:6px;padding:7px 12px;font:bold 13px system-ui;cursor:pointer">⛶ Full Screen</button>
<script>
(() => {
  const root = document.documentElement, btn = document.getElementById('gameScreen');
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  function separate() {
    btn.textContent = '↗ Open Game in New Tab';
    btn.onclick = () => window.open(location.href, '_blank', 'noopener');
  }
  function syncScreen() {
    btn.hidden = !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  document.addEventListener('fullscreenchange', syncScreen);
  document.addEventListener('webkitfullscreenchange', syncScreen);
  btn.onpointerdown = e => e.stopPropagation();
  if (!request || enabled === false) separate();
  else btn.onclick = async e => {
    e.stopPropagation();
    btn.blur();
    try { await request.call(root); } catch { separate(); }
  };
})();
</script>
<script>
const driverView = new URLSearchParams(location.search).get('view') === 'cab';
const bikePreview = new URLSearchParams(location.search).get('view') === 'bike-setup';
const carPreview = new URLSearchParams(location.search).get('ride') === 'car';
const flatPreview = new URLSearchParams(location.search).get('ride') === 'flat-track';
const ovalPreview = new URLSearchParams(location.search).get('tour') === 'oval';
const hellPreview = new URLSearchParams(location.search).get('tour') === 'hell';
const sunsetPreview = hellPreview || new URLSearchParams(location.search).get('tour') === 'arizona';
if (sunsetPreview || ovalPreview) {
  try { localStorage.setItem('aogpWorld',ovalPreview?'farm':hellPreview?'hell':'baja'); } catch {}
  const url = new URL(location.href);
  url.searchParams.delete('tour'); url.searchParams.delete('ride'); url.searchParams.delete('view');
  history.replaceState(null,'',url);
}
const ERRS=new Set();window.onerror=(m,s,l,c,e)=>{const k=m+' '+l+':'+c;if(ERRS.has(k)||ERRS.size>5)return;ERRS.add(k);document.getElementById('err').textContent+=k+'\\n';};
''' + js + '''
if (sunsetPreview) {
  INTRO.done = true; // Skip the opening reel only for this direct preview.
  setS('raceMap',RT_MAPS.findIndex(m=>m.name===(hellPreview?'Hell':'Arizona')));
  if (!hellPreview) setS('raceTime',17.65);
}
if (ovalPreview) { INTRO.done = true; setS('rallyCourse','Big oval'); setS('raceBreakables',true,true); setS('crowdBoom',false); }
if (carPreview) { chooseRaceRide('hatch'); setS('raceHigh',true); }
if (bikePreview) { INTRO.done = true; chooseRaceRide('bike'); const url = new URL(location.href); url.searchParams.delete('view'); history.replaceState(null,'',url); }
if (flatPreview) { chooseRaceRide('bike'); setS('bikeArcade',true); setS('bikeFlat',true); setS('camMode','chase'); }
if (driverView) setS('camMode','cab');
boot().then(raceMenuInit).then(()=>{ if (bikePreview) { gmSync(); gmPage('bike'); } }).catch(e=>{document.getElementById('err').textContent+=e.stack||e;});
</script></body></html>'''
import subprocess, sys
open('/tmp/_check.js','w').write(js)
r = subprocess.run(['node', '--check', '/tmp/_check.js'], capture_output=True, text=True)
if r.returncode: print('SYNTAX ERROR, not built:\n' + r.stderr[:1500]); sys.exit(1)
open(os.path.join(HERE,'dist','index.html'),'w').write(html)
print(len(html))
