/* Cosmetic driveline. Unit meshes run from z=0 to z=1. Only their draw
   matrices change. Wheel hubs and body transforms are read-only inputs. */
function suspensionParts() {
  if (MESH.suspension) return MESH.suspension;
  const iron=[47,49,57], steel=[130,142,150], boot=[26,28,31], gold=[231,145,37];
  const make=fn=>{const b=MB();fn(b);return mbFinish(b);};
  const tube=(b,a,z,r,c,n=7)=>mbPrism(b,[0,0,a],[0,0,z],r,r,c,10,n);
  const shaft=make(b=>{
    tube(b,0,1,.038,steel);
    for(const end of [0,1]){
      const d=end? -1:1;
      tube(b,end,end+d*.155,.078,iron);
      for(let j=0;j<3;j++){
        const t=end+d*(.14+j*.048);
        tube(b,t,t+d*.03,.072-.008*j,boot);
      }
      tube(b,end+d*.116,end+d*.141,.081,steel);
    }
  });
  const arm=make(b=>{
    for(const sign of [-1,1]){
      mbPrism(b,[sign*.225,0,0],[0,0,1],.036,.026,iron,10,6,steel);
      mbPrism(b,[sign*.225-.04,0,0],[sign*.225+.04,0,0],.05,.05,boot,10,6);
    }
    tube(b,.86,1,.047,steel);
  });
  const shock=make(b=>{
    tube(b,0,1,.023,[213,222,224]);
    tube(b,.42,.98,.051,[41,60,82]);
    for(const end of [.06,.90]) tube(b,end,end+.048,.082,gold);
    const point=i=>[.063*Math.cos(i*Math.PI/4),.063*Math.sin(i*Math.PI/4),.11+i*.79/40];
    for(let i=0;i<40;i++) mbPrism(b,point(i),point(i+1),.012,.012,i%8<4?[215,53,32]:[255,113,41],10,4);
  });
  const housing=make(b=>{
    mbPrism(b,[0,0,-.21],[0,0,.21],.112,.112,iron,10,8);
    mbPrism(b,[0,0,-.08],[0,0,.08],.145,.145,steel,10,8);
  });
  const bracket=make(b=>{
    // Pivot carrier and vertical straps to the underside of the chassis.
    mbBox(b,[0,0,0],[.26,.035,.052],iron,10);
    for(const x of [-.21,.21]) mbBox(b,[x,.09,0],[.041,.226,.045],iron,10);
  });
  const knuckle=make(b=>{
    mbPrism(b,[0,-.135,0],[0,.135,0],.056,.056,steel,10,6);
    mbPrism(b,[0,0,-.055],[0,0,.055],.098,.098,iron,10,8);
  });
  const tank=make(b=>{
    mbPrism(b,[0,-.115,0],[0,.115,0],.052,.052,[50,64,78],10,8);
    for(const sign of [-1,1]){
      mbPrism(b,[0,sign*.092,0],[0,sign*.116,0],.059,.059,gold,10,8);
      // Rigid flat badge face, separate from the compressing spring.
      mbBox(b,[sign*.052,0,0],[.008,.064,.042],[236,218,168],10);
      mbBox(b,[sign*.062,.047,0],[.003,.009,.042],[185,47,31],10);
    }
  });
  return MESH.suspension={shaft,arm,shock,housing,tank,knuckle,bracket};
}
function drawRunningGear(T, origin, U, draw) {
  if(S.showRunningGear===false || T.bike || !T.body || !T.wheels) return;
  const dist=V.len(V.sub(CAM.pos,origin));
  if(dist>34 || (S.lite && dist>14)) return;
  const kit=suspensionParts(), q=T.body.q, nose=Q.rot(q,[1,0,0]);
  const local=p=>V.add(origin,Q.rot(q,p));
  // Match the interpolated body origin used by the AI renderer as well.
  const offset=V.sub(origin,V.sub(T.body.x,Q.rot(q,T.body.com)));
  const link=(mesh,a,b,scale=1)=>{
    const z=V.sub(b,a), y=V.cross(z,nose);
    if(V.len(y)<.001) return;
    const x=V.mul(V.norm(V.cross(y,z)),scale), v=V.mul(V.norm(y),scale);
    draw(mesh,U,[...x,0,...v,0,...z,0,...a,1]);
  };
  const size=sv('wheelSize'), halfWidth=.16*size*sv('wheelWidth');
  for(const w of T.wheels){
    if(!w.hub || !w.side) continue;
    const hub=V.add(w.hub,offset), side=w.side;
    const width=Math.abs(w.z), radius=Math.min(.46*size,width*.7);
    const axis=Q.rot(Q.mul(q,Q.axis([0,1,0],-w.steer||0)),[0,0,side]);
    const inner=V.sub(hub,V.mul(axis,Math.min(halfWidth*.87,width*.48)));
    const diff=local([w.x,.49,0]);
    const scale=clamp(radius/.46,.38,1.1);
    if(side<0) draw(kit.housing,U,M4.trs(diff,q,[scale,scale,scale]));
    link(kit.shaft,diff,hub,scale);
    if(dist>20) continue;
    draw(kit.bracket,U,M4.trs(local([w.x,.49,side*width*.21]),q,[1,scale,1]));
    draw(kit.knuckle,U,M4.trs(inner,Q.mul(q,Q.axis([0,1,0],-w.steer||0)),[scale,scale,scale]));
    for(const upper of [-1,1]){
      const h=upper*radius*.23;
      link(kit.arm,local([w.x,.49+h,side*width*.21]),V.add(inner,Q.rot(q,[0,h,0])),upper>0?.79:1);
    }
    const mountZ=side*Math.min(.58,width*.51);
    const top=local([w.x,TRUCK_BASE.mountY+.065,mountZ]);
    const lowerPin=local([w.x,.49-radius*.23,side*width*.21]);
    const foot=V.add(V.mul(V.add(inner,Q.rot(q,[0,-radius*.23,0])),.84),V.mul(lowerPin,.16));
    if(dist<13 && (!S.lite || (T===TRUCK && S.raceHigh))){
      link(kit.shock,foot,top,scale);
      draw(kit.tank,U,M4.trs(local([w.x+(w.front?-.13:.13),TRUCK_BASE.mountY-.045,mountZ]),q));
    } else link(kit.shaft,foot,top,.72);
  }
}
