import * as THREE from './vendor/three.module.min.js';

// All spans and rolling stock share the same handful of instance buffers.
// The railway follows the local "up" of the town, including on the ceiling.
export function createRail(scene, warp) {
  const base = 6.5, steel = 0x254453, paint = 0x416574, sun = 0xcea675,
    edge = 0xf3d497, steelDark = 0x152936, ballast = 0x645454;
  const paintMat = new THREE.MeshLambertMaterial({color:0xffffff});
  const enamel = new THREE.MeshPhongMaterial({color:0xffffff, shininess:40, specular:0x373031});
  const lit = new THREE.MeshBasicMaterial({color:0xffffff});
  const boxGeo = new THREE.BoxGeometry();
  const cylGeo = new THREE.CylinderGeometry(.5,.5,1,10);
  const buffers = [], fixed = [], mobile = [];
  const batch = (geometry, material, capacity, dynamic=false) => {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0;
    scene.add(mesh);
    buffers.push({mesh,dynamic});
    return mesh;
  };
  const track = batch(boxGeo, paintMat, 5100), signal = batch(boxGeo, lit, 96);
  const metal = batch(boxGeo, enamel, 1400,true), glass = batch(boxGeo, lit, 400,true);
  const wheels = batch(cylGeo, enamel,160,true), lamps = batch(cylGeo,lit,16,true);
  const root = new THREE.Matrix4(), tmp = new THREE.Matrix4();
  let items = [];
  function part(mesh,x,y,z,w,h,d,color, rz=0,rx=0,ry=0) {
    const index = mesh.count++;
    if(index>=mesh.instanceMatrix.count) throw Error('Rail instance capacity exceeded');
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz));
    local.scale(new THREE.Vector3(w,h,d));
    local.setPosition(x,y,z);
    mesh.setColorAt(index,new THREE.Color(color));
    items.push({mesh,index,local});
  }
  function put(list,x,y,z,a,sx=1,sy=1,sz=1) {
    const c=Math.cos(a),s=Math.sin(a);
    root.set(c*sx,-s*sy,0,x,s*sx,c*sy,0,y,0,0,sz,z,0,0,0,1);
    for (const p of list) p.mesh.setMatrixAt(p.index,tmp.multiplyMatrices(root,p.local));
  }
  const box = (...p) => part(track,...p);
  const rod = (x,y,xx,yy,z,r,d,col) =>
    box(.5*(x+xx),.5*(y+yy),z,Math.hypot(xx-x,yy-y)+.025,r,d,col,Math.atan2(yy-y,xx-x));
  const span=40/3, cuts=6, step=span/cuts, half=step*.5;
  const sags=t=>2.68+2.64*Math.sqrt(Math.max(0,1-(2*t-1)**2));
  for(let i=-6;i<=18;i++) {
    const left=-18+i*span;
    items=[];
    // Tapered, banded pier with a corbel under each arch spring.
    box(0,-.3,0,1.87,3.04,3.8,0x746d66);
    box(0,1.28,0,1.7,.19,3.66,sun);
    box(0,2.06,0,1.38,1.52,3.26,0x998779);
    box(0,2.73,0,1.72,.26,3.72,sun);
    box(0,3.87,0,1.07,2.28,3.07,0xb5a188);
    box(0,4.92,0,1.42,.31,3.32,sun);
    box(0,5.23,0,1.98,.35,3.53,0xcdb18e);
    box(0,5.48,0,2.08,.17,3.55,steelDark);
    for(const side of [-1,1]){
      box(0,3.93,side*1.54,.4,1.74,.055,0x88786a);
      box(0,2.97,side*1.63,1.25,.19,.39,steel);
    }
    fixed.push({x:left,y:0,items,pier:true});
    if(i===18)break;
    for(let j=0;j<cuts;j++){
      const x=left+step*(j+.5);
      items=[];
      const t0=j/cuts, t1=(j+1)/cuts;
      const h0=sags(t0),h1=sags(t1);
      box(0,5.95,0,step+.087,.54,3.54,steelDark);
      box(0,6.23,0,step+.055,.12,3.39,ballast);
      box(-.46,6.29,0,.23,.11,2.09,0x3b342f);
      box(.51,6.29,0,.23,.11,2.09,0x3b342f);
      box(-half,h0,0,.19,.18,3.25,steel);
      for(const side of [-1,1]){
        const z=side*1.57;
        box(0,5.88,side*1.79,step+.05,.36,.12,paint);
        box(0,6.15,side*1.78,step+.045,.126,.21,sun);
        box(0,5.59,side*1.72,step+.09,.13,.22,steel);
        box(0,6.41,side*.77,step+.025,.17,.114,0xbca489);
        rod(-half,h0,half,h1,z,.27,.28,paint);
        rod(-half,h0+.18,half,h1+.18,z,.063,.28,sun);
        box(-half,(5.74+h0)/2,z,.138,5.74-h0,.168,steel);
        if(j<3)rod(-half,h0,half,5.68,z,.112,.12,steel);
        else rod(-half,5.68,half,h1,z,.112,.12,steel);
        box(-half,6.53,1.69*side,.065,.74,.067,steel);
        box(0,6.87,1.69*side,step+.035,.062,.06,steel);
      }
      // Catenary and tie rods.
      box(0,10.10,0,step+.08,.035,.03,steelDark);
      const b=t=>10.24+2.56*(t-.5)**2;
      rod(-half,b(t0),half,b(t1),0,.03,.03,steel);
      if(j===2||j===4)box(-half,(10.10+b(t0))/2,0,.027,b(t0)-10.10,.028,steel);
      if(j===0){
        const z=-1.62;
        box(-half,8.52,z,.136,5.05,.136,steel);
        box(-half,10.77,-.56,.096,.092,2.32,paint);
        box(-half,10.12,-.72,.077,.07,1.77,steel);
        box(-half,10.31,-.96,.08,.09,1.66,steel,0,-.55);
        box(-half,10.87,z,.196,.22,.196,sun);
        box(-half,10.66,.06,.12,.32,.12,edge);
        box(-half,6.54,z,.31,.69,.3,steel);
        box(-half,5.91,1.9,.33,.24,.16,steelDark);
        part(signal,-half,5.93,2,.216,.13,.05,0xffd896);
      }
      // Articulate about the rail height for a continuous running surface.
      for(const p of items)p.local.elements[13]-=base;
      fixed.push({x,y:base,items,idx:i*cuts+j,build:i>=0&&i<3});
    }
  }
  const red=0xda2317, vermilion=0xff3919, wine=0x9f1712, cream=0xffebbb,
    navy=0x172938, rubber=0x201f28, alloy=0x948a7c;
  const body=(...p)=>part(metal,...p);
  const light=(...p)=>part(glass,...p);
  for(let car=0;car<4;car++) {
    items=[];
    // Undercarriage, wheelsets, air tanks, and suspension.
    body(0,.49,0,6.87,.25,2.23,navy);
    body(0,.33,0,2.48,.4,1.85,steelDark);
    body(-3.69,.54,0,.61,.23,.48,rubber);
    for(const s of [-1,1]){
      const xx=2.34*s;
      body(xx,.34,0,1.76,.26,2.07,steelDark);
      for(const offset of [-.55,.55]){
        part(wheels,xx+offset,.34,0,.66,1.82,.66,rubber,0,Math.PI/2);
        for(const dir of [-1,1])part(wheels,xx+offset,.34,dir*.97,.33,.16,.33,alloy,0,Math.PI/2);
      }
      for(const dir of [-1,1])body(xx,.38,dir*1.073,1.44,.105,.074,0x514b46);
    }
    body(0,1.65,0,7.21,2.11,2.49,red);
    body(0,.76,0,7.25,.24,2.52,wine);
    body(0,1.34,0,7.24,.18,2.52,cream);
    body(0,1.13,0,7.235,.054,2.519,cream);
    body(0,2.02,0,7.225,1.02,2.515,cream);
    body(0,2.64,0,7.23,.235,2.52,vermilion);
    body(0,2.796,0,7.3,.115,2.56,wine);
    body(0,2.905,0,7.16,.156,2.27,alloy);
    body(0,3.005,0,7.08,.112,1.93,0xc0b4a2);
    for(const s of [-1,1]){
      body(0,2.89,s*1.136,7.13,.095,.35,alloy,0,s*.45);
      body(s*1.44,3.122,0,1.58,.155,1.38,0x7c7975);
      for(let l=0;l<5;l++)body(s*1.44+(l-2)*.236,3.21,0,.125,.045,1.05,steel);
      // Double pocket doors near each end of the carriage.
      for(const end of [-1,1]) {
        const q=end*2.55;
        body(q,1.585,s*1.267,1.038,1.866,.035,wine);
        body(q,1.61,s*1.288,.967,1.793,.019,vermilion);
        body(q,1.34,s*1.307,.967,.18,.016,cream);
        body(q,1.13,s*1.307,.967,.054,.016,cream);
        body(q,1.58,s*1.316,.028,1.78,.015,wine);
        body(q,.65,s*1.293,1.08,.086,.149,alloy);
        for(const sub of [-1,1]){
          body(q+sub*.239,2.024,s*1.313,.38,.764,.027,navy);
          light(q+sub*.239,2.027,s*1.331,.288,.628,.014,0xffb654);
        }
      }
      for(let k=-2;k<=2;k++){
        const q=k*.78;
        body(q,2.021,s*1.274,.707,.825,.049,navy);
        light(q,2.025,s*1.305,.621,.704,.022,[0xffdf99,0xffb763,0xffd089,0xffcf77,0xffebb3][(car+k+2)%5]);
        body(q,2.245,s*1.319,.651,.031,.015,steel);
        // Small silhouettes and distinct blind heights.
        if((k+car)%2===0)body(q,2.311,s*1.32,.626,.135,.018,0xde8a43);
        if((k+car)%3!==0){
          body(q+.09,1.731,s*1.319,.255,.176,.02,0x714135);
          body(q+.09,1.876,s*1.319,.145,.159,.019,0x714135);
        }
      }
      body(0,.936,s*1.275,.54,.14,.034,cream);
      for(const end of [-1,1]){
        body(3.33*end,2.017,s*1.274,.428,.804,.042,navy);
        light(3.33*end,2.006,s*1.297,.34,.713,.02,0x647e83);
      }
    }
    if(car===0||car===3) {
      const f=car===0?1:-1;
      body(f*3.633,2.001,0,.07,.954,2.228,navy);
      for(const s of [-1,1]){
        light(f*3.678,2.008,s*.543,.029,.81,.956,0x445969);
        light(f*3.696,2.236,s*.543,.012,.238,.956,0x7c979b);
        body(f*3.711,1.85,s*.533,.034,.036,.67,navy,0,s*.32);
        part(wheels,f*3.669,1.066,.866*s,.36,.146,.36,navy,Math.PI/2);
        part(lamps,f*3.756,1.066,.866*s,.237,.044,.237,f===1?0xfffae0:0xff2e14,Math.PI/2);
      }
      body(f*3.642,2.638,0,.101,.219,.782,navy);
      light(f*3.699,2.64,0,.019,.112,.583,0xffd785);
      body(f*3.685,.676,0,.161,.176,2.395,steelDark);
      body(f*3.655,1.055,0,.044,.335,.34,cream,0,Math.PI/4);
      body(f*3.68,1.055,0,.031,.169,.176,vermilion,0,Math.PI/4);
    }
    if(car<3) body(-3.8,1.657,0,.446,1.915,1.86,rubber);
    if(car===1||car===3){
      for(const s of [-1,1]){
        body(s*.312,3.225,0,.714,.052,.059,steel,s*-.4);
        body(s*.312,3.477,0,.714,.052,.059,steel,s*.4);
      }
      body(0,3.604,0,.096,.048,1.555,steel);
    }
    mobile.push(items);
  }
  let lastB, lastAngle, lastHeight;
  const clamp=v=>Math.min(1,Math.max(0,v));
  function update(headX,build=1,time=0) {
    const probe=warp(84,0,0);
    const change=lastB!==build||lastAngle!==probe.a||lastHeight!==probe.y;
    if(change){
      lastB=build;lastAngle=probe.a;lastHeight=probe.y;
      for(const unit of fixed) {
        const {x,y,items,pier}=unit, m=warp(x,y,0);
        let stretch=1;
        if(!pier) {
          const a=warp(x-half,base,0),b=warp(x+half,base,0);
          stretch=Math.hypot(a.x-b.x,a.y-b.y)/step;
        }
        if(unit.build&&build<1) {
          const p=clamp((build*23-unit.idx)/6), q=1-p*p*(3-2*p);
          const dz=(unit.idx%2===0?1:-1)*q*(5.4+Math.sin(unit.idx*1.7)*2);
          const dy=q*(8+1.7*Math.sin(unit.idx*2.3));
          const scale=1-q;
          put(items,m.x+Math.sin(m.a)*dy,m.y-Math.cos(m.a)*dy,m.z+dz,m.a+1.45*q,stretch*scale,scale,scale);
        } else put(items,m.x,m.y,m.z,m.a,stretch);
      }
    }
    let x=headX;
    for(let i=0;i<4;i++){
      // Car lengths remain fixed even when the railway arcs around the town.
      const p=warp(x,base,0);
      let stepX=7.7, q;
      for(let j=0;j<4;j++){
        q=warp(x-stepX,base,0);
        stepX*=7.7/Math.max(.01,Math.hypot(p.x-q.x,p.y-q.y));
      }
      const angle=Math.atan2(p.y-q.y,p.x-q.x);
      const lift=.033-.595*((p.x+q.x)*.5-warp(x-stepX*.5,base,0).x)*-Math.sin(angle)
        -.595*((p.y+q.y)*.5-warp(x-stepX*.5,base,0).y)*Math.cos(angle);
      put(mobile[i],(p.x+q.x)*.5-Math.sin(angle)*lift,(p.y+q.y)*.5+Math.cos(angle)*lift,(p.z+q.z)*.5,angle);
      x-=stepX;
    }
    for(const {mesh,dynamic} of buffers)if(dynamic||change)mesh.instanceMatrix.needsUpdate=true;
  }
  update(9,1,0);
  return update;
}
