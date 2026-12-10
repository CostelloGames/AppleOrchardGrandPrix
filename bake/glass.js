const fs=require('fs');let src=fs.readFileSync('/home/claude/truck/truck2.js','utf8');
src=src.replace('return { render, scene, colour, WHEELS }; })();','return { render, scene, colour, WHEELS }; })(); globalThis.T2=T2;');eval(src);
// project from the plane outward: find surface along normal through each plane point and check colour
const n=[.8,.6,0], up=[-.6,.8,0]; const O=[1.26,1.25,0];
const surf=(p,dir)=>{ // march from p+dir*0.4 back along -dir to find surface
  let q=[p[0]+dir[0]*.4,p[1]+dir[1]*.4,p[2]+dir[2]*.4]; for(let i=0;i<200;i++){const d=T2.scene(q)[0]; if(d<.001) return q; q=[q[0]-dir[0]*d,q[1]-dir[1]*d,q[2]-dir[2]*d]; if(Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])>.8)return null;} return null};
const kind=q=>{const e=.002,f=x=>T2.scene(x)[0];const g=[f([q[0]+e,q[1],q[2]])-f([q[0]-e,q[1],q[2]]),f([q[0],q[1]+e,q[2]])-f([q[0],q[1]-e,q[2]]),f([q[0],q[1],q[2]+e])-f([q[0],q[1],q[2]-e])];const l=Math.hypot(...g);return T2.colour(q,g.map(v=>v/l),T2.scene(q)[1])[0]};
let rows=[];for(let s=.4;s<=.9;s+=.04){let line='';for(let z=-1;z<=1;z+=.05){const p=[O[0]+up[0]*s,O[1]+up[1]*s,z];const q=surf(p,n);line+=q?(kind(q)==='glass'?'#':'.'):' ';} rows.push(s.toFixed(2)+' '+line);} console.log(rows.reverse().join('\n'));
// side window: z=+0.99 plane, x from -0.2..1.4, y .9..1.9
let r2=[];for(let y=1.9;y>=.9;y-=.05){let line='';for(let x=-.2;x<=1.5;x+=.05){const q=surf([x,y,.9],[0,0,1]);line+=q?(kind(q)==='glass'?'#':'.'):' ';} r2.push(y.toFixed(2)+' '+line);} console.log(r2.join('\n'));
