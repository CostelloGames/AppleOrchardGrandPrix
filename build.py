import os
import os
HERE=os.path.dirname(os.path.abspath(__file__))
D=os.path.join(HERE,'src')+'/'
order=['truckdata.js','world.js','math.js','gl.js','meshes.js','looks.js','fpsprite.js','patch.js','haul.js','physics.js','ui.js','audio.js','zombies.js','game.js','plane.js','backhoe.js','rally.js','codriver.js','ai.js','mud.js','ghost.js','warehouse.js','street.js','home.js','club.js','scenes.js','merc.js','mercar.js','setbuild.js','setprops.js','cineart.js','cinema.js','citysound.js','joystick.js','heroanim.js']
js='\n'.join(open(D+f).read() for f in order)
html='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Apple Orchard Grand Prix</title>
<meta name="claude:search" content="Apple Orchard Grand Prix is a 3D off-road truck racing game. You drive a pickup with suspension physics around orchards, hills and a small town, and race AI trucks on three rally courses. It has a chunky low-resolution pixel look. Also a driving game, rally game or racing simulator, with a Low-spec mode for slow computers.">
<link rel="artifact-thumbnail" href="thumb.jpg">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#cv{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}</style></head>
<body><canvas id="cv"></canvas><div id="ui"><div id="start"><div><b>Apple Orchard Grand Prix</b><br>W / S throttle and brake (hold S when stopped to reverse) · A / D steer · Space handbrake<br>
E load / unload · T hitch the trailer · G drive mode · J / K lock diffs · L lights · C camera · M map · R right the truck<br>
Drag to look around, scroll to zoom. Click any box to change it. Tab shows or hides the settings panel.<br>A controller works too.<br><br><b>Click to start</b></div></div></div>
<div id="err" style="position:fixed;left:0;bottom:0;color:#f88;font:12px monospace;white-space:pre-wrap;z-index:9"></div>
<script>
const ERRS=new Set();window.onerror=(m,s,l,c,e)=>{const k=m+' '+l+':'+c;if(ERRS.has(k)||ERRS.size>5)return;ERRS.add(k);document.getElementById('err').textContent+=k+'\\n';};
''' + js + '''
boot().catch(e=>{document.getElementById('err').textContent+=e.stack||e;});
</script></body></html>'''
import subprocess, sys
open('/tmp/_check.js','w').write(js)
r = subprocess.run(['node', '--check', '/tmp/_check.js'], capture_output=True, text=True)
if r.returncode: print('SYNTAX ERROR, not built:\n' + r.stderr[:1500]); sys.exit(1)
open(os.path.join(HERE,'dist','index.html'),'w').write(html)
print(len(html))
