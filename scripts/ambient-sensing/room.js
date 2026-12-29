// Three.js orthographic scene. Project the geometry into layered canvases so
// fine lines and additive light trails also render on machines without WebGL.
import { Scene, Vector3, Vector2, Matrix4, OrthographicCamera, BoxGeometry, EdgesGeometry, LineSegments, Points, BufferGeometry, Float32BufferAttribute, Plane, Raycaster, MathUtils } from 'three';

const { sin, cos, abs, PI, sqrt, max, min, hypot } = Math;
const TAU=2*PI, clamp=MathUtils.clamp, V=(...p)=>new Vector3(...p);
const mint='#64ffdb', sky='#52baff', amber='#ffae51';
const rgba=(hex,a)=>hex+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0');
const solid=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const normals={back:[0,0,1],front:[0,0,1],floor:[0,1,0],ceiling:[0,1,0],left:[1,0,0],right:[1,0,0]};
const edges = new EdgesGeometry(new BoxGeometry(10,4,7)).translate(5,2,3.5);
const center=V(5,2,3.5);
const home={az:.555,el:.415};
const scratch=V();
const pointLights = new Map();

function glowSprite(color) {
 if(pointLights.has(color))return pointLights.get(color);
 const c=document.createElement('canvas'); c.width=c.height=144;
 const g=c.getContext('2d'), grad=g.createRadialGradient(72,72,0,72,72,72);
 for(const [pos,a] of [[0,1],[.09,.88],[.2,.56],[.38,.26],[.66,.07],[1,0]])grad.addColorStop(pos,rgba(color,a));
 g.fillStyle=grad;g.fillRect(0,0,144,144);pointLights.set(color,c);return c;
}
function glow(c,p,r,color,alpha=1,ratio=1){
 if(alpha<=0||r<=0)return;
 c.globalAlpha=clamp(alpha,0,1);
 c.drawImage(glowSprite(color),p[0]-r,p[1]-r*ratio,2*r,2*r*ratio);
 c.globalAlpha=1;
}
function line(c,points,color,width=1,dash=null,fill=false){
 if(!points.length)return;
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 if(fill){c.closePath();c.fillStyle=color;c.fill();return;}
 if(dash)c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.stroke();if(dash)c.setLineDash([]);
}
function dot(c,p,r,color){c.beginPath();c.arc(...p,r,0,TAU);c.fillStyle=color;c.fill()}
function circle(c,p,r,color,width=1){c.beginPath();c.arc(...p,r,0,TAU);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
function lightLine(c,points,color,w,a){
 line(c,points,rgba(color,a*.07),w*7);line(c,points,rgba(color,a*.15),w*3);
 line(c,points,rgba(color,a),w);
}
function planeRing(c,p,n,r,col,width=1){
 let [x,y,z]=p;const run=[];
 for(let i=0;i<=56;i++){
  const a=i*TAU/56, u=r*cos(a),v=r*sin(a);
  run.push(project([x+(n[0]?0:u),y+(n[1]?0:v),z+(n[2]?0:n[0]?u:v)]));
 }
 line(c,run,col,width);
}
let sx=0,sy=0,px=0,py=0,pz=0,qx=0,qy=0,qz=0;
function project([x,y,z]){
 return [sx+x*px+y*py+z*pz,sy+x*qx+y*qy+z*qz];
}
function grad(c,start,end,...colors){
 const g=c.createLinearGradient(...start,...end);
 colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
}

export function buildRoom(canvas,pins,state,onMove,onView){
 const scene=new Scene(), camera = new OrthographicCamera(-6,6,5,-5,.1,140);
 const chamber = new LineSegments(edges);
 const cloud=new Points(new BufferGeometry());
 const shell=new Points(new BufferGeometry());
 scene.add(chamber,cloud,shell);
 const cast=new Raycaster(),mvp=new Matrix4(),plane=new Plane(V(0,1,0),0);
 const ctx=canvas.getContext('2d'), b=document.createElement('canvas'),base=b.getContext('2d');
 const f=document.createElement('canvas'),front=f.getContext('2d');
 let w=1,h=1,dpr=1,az=home.az,el=home.el,top=false,zoom=1,unit=45,clock=0,selection=null;
 let paths=[],show=[],focus=null,dirty=true,backgroundDirty=true;
 let offsetY=0,rayCount=0;
 const rays=[];
 // Equal-area directions on a sphere. A moving dot is reflected by folding
 // the ray coordinates into the room, at the same speed as the sensor paths.
 function directions(count){
  rayCount=count;rays.length=0;
  let near=[];
  for(let i=0;i<count;i++){
   const dy=1-2*(i+.5)/count, a=i*PI*(3-sqrt(5)),r=sqrt(1-dy*dy);
   const direction=[cos(a)*r,dy,sin(a)*r];
   rays.push(direction);
   if(i%4===0)near.push(...direction);
  }
  cloud.geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(count*3),3));
  shell.geometry.setAttribute('position',new Float32BufferAttribute(near,3));
 }
 directions(2200);
 function fit(){
  const mobile=w<=650,small=h<555;
  const embedded=document.documentElement.classList.contains('embed');
  const upper=embedded?10:top||el>.96||abs(sin(az)*cos(az))<.19?70:mobile?62:small?21:28,lower=embedded?61:mobile?94:small?99:116;
  const avail=h-upper-lower;
  const heightFit=sin(el)*(abs(sin(az))*10+abs(cos(az))*7)+cos(el)*4;
  const widthFit=abs(cos(az))*10+abs(sin(az))*7;
  unit=min((w-(mobile?32:85))/widthFit,avail/heightFit)*zoom;
  offsetY=(upper-lower)*.5;
  camera.position.set(sin(az)*cos(el),sin(el),cos(az)*cos(el)).multiplyScalar(30).add(center);
  camera.up.set(0,1,0);camera.lookAt(center);
  camera.left=-w/2/unit;camera.right=-camera.left;
  camera.top=(h/2+offsetY)/unit;camera.bottom=camera.top-h/unit;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  mvp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  // The affine basis is shared by the static geometry and the particle pass.
  const m=mvp.elements;
  sx=(1+m[12])*w*.5;sy=(1-m[13])*h*.5;
  px=m[0]*w*.5;py=m[4]*w*.5;pz=m[8]*w*.5;
  qx=-m[1]*h*.5;qy=-m[5]*h*.5;qz=-m[9]*h*.5;
  backgroundDirty=dirty=true;
 }
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
  dpr=min(2,window.devicePixelRatio||1);
  for(const c of [ctx,base,front]){
   c.canvas.width=Math.round(w*dpr);c.canvas.height=Math.round(h*dpr);
   c.setTransform(dpr,0,0,dpr,0,0);c.lineCap='round';c.lineJoin='round';
  }
  if(w<=600&&rayCount>1500)directions(1400);
  else if(w>600&&rayCount<=1500)directions(2200);
  fit();render(clock,true);
 }
 function wall(c,p,axis,length,far){
  const pt=(t,y)=>project([p[0]+axis[0]*t,y,p[2]+axis[2]*t]);
  const p1=pt(0,0),p2=pt(length,0),p3=pt(length,4),p4=pt(0,4);
  const depth=abs(pt(1,0)[0]-p1[0])/unit;
  if(!top&&far){
   const wallColor=axis[0]?['#1c384f','#162e47','#14283c']:['#17354d','#132d45','#102438'];
   line(c,[p1,p2,p3,p4],grad(c,pt(length*.5,0),pt(length*.5,4),...wallColor),1,null,true);
   c.save();c.clip();
   const sx0=project(state.source),sx1=project(state.sensor);
   c.globalCompositeOperation='lighter';
   glow(c,sx0,unit*4.8,'#0cafbc',.25);glow(c,sx1,unit*4,'#c26e3e',.13);
   c.restore();
   // Panel recesses, dotted acoustic tile and milled top edge.
   for(let i=0;i<length;i++){
    const fill=grad(c,pt(i,2),pt(i+1,2),'#10253b29','#4f8eaa12','#07162929');
    line(c,[pt(i,0),pt(i+1,0),pt(i+1,4),pt(i,4)],fill,1,null,true);
   }
   if(depth>.25){
    c.fillStyle='#83b8dc41';
    for(let i=.125;i<length;i+=.125)for(let j=.125;j<4;j+=.125){
     if(i%1===0||j%1===0)continue;
     const q=pt(i,j);c.fillRect(q[0]-.45,q[1]-.45,.9,.9);
    }
   }
   for(let i=0;i<=length;i++){
    line(c,[pt(i,0),pt(i,4)],'#0c1b2bc4',1.9);
    line(c,[pt(i+.012,0),pt(i+.012,4)],'#638eaf82',.7);
    for(let j=0;j<=4;j++)dot(c,pt(i,j),.97,'#90b6cd94');
   }
   for(let j=1;j<4;j++)line(c,[pt(0,j),pt(length,j)],'#6b9bb44d',.75);
   for(let j of [.05,3.925])line(c,[pt(0,j),pt(length,j)],'#87aaca87',.7);
   line(c,[pt(0,3.99),pt(length,3.99)],'#a4c8e6aa',1.5);
   for(let i=0;i<length;i+=2){
    lightLine(c,[pt(i+.13,3.94),pt(min(length-.13,i+.58),3.94)],'#9adaff',1.15,.82);
   }
  }else if(!far&&!top){
   line(c,[p1,p2,p3,p4],grad(c,pt(0,0),pt(0,4),'#5598cf11','#81bdf101','#84c6ff07'),1,null,true);
   for(let i=1;i<length;i++){
    line(c,[pt(i,0),pt(i,.085)],'#badcfca3',1);
    line(c,[pt(i,3.945),pt(i,4)],'#badcfc6b',1);
   }
  }
 }
 function floor(){
  const c=base,pt=(x,z,y=0)=>project([x,y,z]);
  const outline=[pt(0,0),pt(10,0),pt(10,7),pt(0,7)];
  const drop=.19*unit*cos(el);
  for(let i=0;i<4;i++){
   const p=outline[i],q=outline[(i+1)%4];
   const under=[q[0],q[1]+drop],under2=[p[0],p[1]+drop];
   line(c,[p,q,under,under2],'#122337',1,null,true);
   line(c,[under,under2],'#47647c9c',1);
   line(c,[[p[0],p[1]+drop*.45],[q[0],q[1]+drop*.45]],'#040c18',2);
  }
  line(c,outline,grad(c,pt(0,0),pt(10,7),'#163049','#132941','#0c2035'),1,null,true);
  c.save();c.clip();
  c.globalCompositeOperation='lighter';
  for(let i=0;i<2;i++){
   const p=i?state.sensor:state.source,r=pt(p[0],p[2]);
   glow(c,r,unit*3.6,i?'#ff842b':'#00e7c5',i?.19:.24,.62);
   glow(c,r,unit*1.6,i?'#ff9d4d':'#2bdbef',.25,.48);
   glow(c,[r[0],r[1]+unit*.48],unit*.54,i?'#c47535':'#169592',.25,2.2);
  }
  c.restore();
  for(let k=0;k<=20;k++)line(c,[pt(k/2,0),pt(k/2,7)],k%2===0?'#678aa964':'#5b80a52a',.8);
  for(let k=0;k<=14;k++)line(c,[pt(0,k/2),pt(10,k/2)],k%2===0?'#678aa964':'#5b80a52a',.8);
  for(let k=1;k<10;k++)for(let j=1;j<7;j++){
   line(c,[pt(k-.047,j),pt(k+.047,j)],'#a5cee67d',.8);
   line(c,[pt(k,j-.047),pt(k,j+.047)],'#a5cee67d',.8);
  }
  for(let k of [.09,.16]){
   const edge=[pt(k,k),pt(10-k,k),pt(10-k,7-k),pt(k,7-k),pt(k,k)];
   line(c,edge,k<.1?'#85a7cc62':'#7594bb48',.9);
  }
  if(top)line(c,[...outline,outline[0]],'#8fb5d8ab',3);
 }
 function background(){
  base.clearRect(0,0,w,h);front.clearRect(0,0,w,h);
  const corners=chamber.geometry.attributes.position;
  const farX=sin(az)>0?0:10, farZ=cos(az)>0?0:7;
  const middle=project([5,0,3.5]);
  glow(base,[middle[0],middle[1]+unit*1.8],unit*9.3,'#00040a',.75,.42);
  wall(base,[farX,0,0],[0,0,1],7,true);wall(base,[0,0,farZ],[1,0,0],10,true);
  floor();
  wall(front,[10-farX,0,0],[0,0,1],7,false);wall(front,[0,0,7-farZ],[1,0,0],10,false);
  for(let i=0;i<corners.count;i+=2){
   const p=scratch.fromBufferAttribute(corners,i).toArray(),q=scratch.fromBufferAttribute(corners,i+1).toArray();
   const a=project(p),b=project(q),low=p[1]+q[1]===0;
   if(top&&!low)continue;
   let far=(p[0]===q[0]&&p[0]===farX)||(p[2]===q[2]&&p[2]===farZ);
   let c=far?base:front;
   line(c,[a,b],low?'#adcce8a6':far?'#94bad8cf':'#93b6d976',low?1.55:1.2);
   for(const [u,v] of [[a,b],[b,a]]){
    line(c,[u,solid(u,v,.035)],'#c4e3f4df',1.6);dot(c,u,1.9,'#d5effff0');
    glow(c,u,9,sky,.29);
   }
  }
  // Downward guides and anodized circular stands directly under the endpoints.
  for(let i=0;i<2;i++){
   const p=i?state.sensor:state.source, color=i?amber:mint,q=[p[0],0,p[2]];
   const u=project(p),v=project(q);
   if(!top){
    line(base,[u,v],rgba(color,.6),1,[2,4]);glow(base,v,unit*.83,color,.35,.34);
    for(let k=0;k<3;k++)planeRing(base,q,[0,1,0],.20+k*.18,rgba(color,.95-.29*k),k===0?2:1);
    dot(base,v,2.25,color);
   }
   const pin=pins[i];
   const point=project(i?state.source:state.sensor);
   pin.style.left=u[0]+'px';pin.style.top=u[1]+'px';
   const overlap=abs(point[0]-u[0])<94&&abs(point[1]-u[1])<60;
   pin.classList.toggle('below',u[1]<76||(overlap&&(u[1]>point[1]||(u[1]===point[1]&&i))));
  }
  backgroundDirty=false;
 }
 function setPaths(all){
  paths=all;
  const display=new Set();
  for(const path of all)if(path.order<=1&&path.amplitude>0)display.add(path);
  for(let order=2;order<=state.order;order++){
   // Spread the highlighted routes over different faces of the room.
   const candidates=all.filter(p=>p.order===order&&p.amplitude>0);
   for(const face of ['back','left','right','front','floor','ceiling'].slice(0,order===2?6:order===3?4:3)){
    const choices=candidates.filter(p=>p.walls[0]===face&&new Set(p.walls).size>1);
    if(!choices.length)continue;
    const choice=choices.find(p=>p.walls.includes('ceiling')&&p.walls.includes('back'))||choices[Math.floor(choices.length*.42)];
    display.add(choice);
   }
  }
  show=[...display].sort((a,b)=>b.order-a.order);
  selection=null;dirty=backgroundDirty=true;
 }
 function waves(dist){
  if(!state.waves)return;
  const s=state.source, p=project(s),size=state.size;
  const field=cloud.geometry.attributes.position;
  const loss=sqrt(1-state.absorption);
  // The pulse envelope expands over all directions, including paths which
  // miss the sensor. Color turns blue on the first surface collision.
  const bins=[[],[],[],[],[],[]];
  for(let i=0;i<rays.length;i++){
   const a=rays[i];let hits=0;
   for(let j=0;j<3;j++){
    const v=s[j]+dist*a[j],cell=Math.floor(v/size[j]),t=v-cell*size[j];
    hits+=abs(cell);
    field.array[i*3+j]=cell%2===0?t:size[j]-t;
   }
   if(hits>state.order)continue;
   const x=field.getX(i),y=field.getY(i),z=field.getZ(i);
   bins[hits].push(sx+x*px+y*py+z*pz,sy+x*qx+y*qy+z*qz);
  }
  for(let j=0;j<bins.length;j++){
   const bag=bins[j];if(!bag.length)continue;
   const strength=(.3+.16*min(dist,2))*(loss*.88)**j;
   ctx.fillStyle=rgba(j===0?mint:'#6fcaff',strength);
   const r=j===0?1.25:1.1;
   for(let k=0;k<bag.length;k+=2)ctx.fillRect(bag[k],bag[k+1],r,r);
  }
  // Faint concentric near-field contours mark the omnidirectional emitter.
  const maxPulse=min(1.57,s[0],10-s[0],s[1],4-s[1],s[2],7-s[2]);
  const attr=shell.geometry.attributes.position;
  for(let k=0;k<4;k++){
   const phase=((dist*.23+k*.25)%1);
   if(maxPulse<.28)continue;
   const r=.2+(maxPulse-.2)*phase;
   const strength=sin(PI*phase)**.55;
   const radius=unit*r;
   circle(ctx,p,radius,rgba(mint,.52*strength),1.05);
   circle(ctx,p,radius-1.9,rgba('#27e0dd',.12*strength),1.3);
   const grad=ctx.createRadialGradient(...p,0,...p,radius);
   grad.addColorStop(0,rgba(mint,0));grad.addColorStop(.83,rgba(mint,.018*strength));grad.addColorStop(1,rgba(mint,.098*strength));
   dot(ctx,p,radius,grad);
   ctx.fillStyle=rgba('#67f9dc',.47*strength);
   for(let j=0;j<attr.count;j++){
    const a=attr.getX(j),b=attr.getY(j),d=attr.getZ(j);
    ctx.fillRect(p[0]+r*(a*px+b*py+d*pz),p[1]+r*(a*qx+b*qy+d*qz),1.12,1.12);
   }
  }
 }
 function drawRay(path,dist,isolated){
  const {points,order,amplitude}=path;
  if(!amplitude)return;
  const col=order?sky:mint;
  const intensity=isolated?1:selection?.08:order===0?.98:order===1?.83:order===2?.46:.29;
  const opacity=intensity*(order?sqrt(amplitude)*1.05+.06:1);
  const width=isolated?2.2:order===0?2.0:order===1?1.4:1.04;
  const coords=points.map(project);
  if(state.rays||isolated)lightLine(ctx,coords,col,width,opacity);
  let length=0;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],u=coords[i],v=coords[i+1];
   const d=hypot(...a.map((x,j)=>b[j]-x)), when=dist-length;
   if((state.rays||isolated)&&when>0&&when<d+1.75){
    const t0=clamp((when-1.75)/d,0,1),t1=clamp(when/d,0,1);
    const tail=solid(u,v,t0),head=solid(u,v,t1);
    const fade=opacity*(1-max(0,(when-d)/1.75));
    lightLine(ctx,[tail,head],col,width*1.4,fade);
    line(ctx,[tail,head],grad(ctx,tail,head,rgba(col,0),rgba('#edffff',fade)),width*1.1);
    if(when<d){
     glow(ctx,head,19,col,fade);dot(ctx,head,isolated?3:2.2,rgba('#eaffff',fade+.10));
    }
   }
   length+=d;
   if(i<points.length-2&&(state.hits||isolated)){
    const dt=dist-length;
    const pulse=dt>0&&dt<1.8?1-dt/1.8:0;
    const strength=min(1,opacity*(.95+1.5*pulse));
    glow(ctx,v,14+13*pulse,col,strength*.77);
    dot(ctx,v,(order===1||isolated?2.65:1.9)+pulse*1.7,rgba('#c0f4ff',strength+.03));
    if(pulse||isolated||order===1){
     const normal=normals[path.walls[i]];
     planeRing(ctx,b,normal,.126+pulse*.064,rgba('#96e6ff',strength),1.15);
     planeRing(ctx,b,normal,pulse?.19+(1-pulse)*.44:.22,rgba(col,strength*(pulse||.47)),.95);
    }
   }
  }
 }
 function beacon(point,i,energy){
  const p=project(point),col=i?amber:mint;
  const r=clamp(unit*.163,6,13);
  glow(ctx,p,r*6.3,col,.43+energy*.45);glow(ctx,p,r*3.1,col,.75);
  if(i){
   circle(ctx,p,r*1.51,rgba(col,.94),1.4);circle(ctx,p,r*2.07,rgba(col,.34),1);
   if(energy>.01)circle(ctx,p,r*(2.07+2.2*(1-energy)),rgba(col,energy*.84),1.6);
  }else circle(ctx,p,r*1.45,rgba(col,.89),1.4);
  const g=ctx.createRadialGradient(p[0]-r*.21,p[1]-r*.21,0,...p,r);
  g.addColorStop(0,'#ffffff');g.addColorStop(.43,i?'#ffefbe':'#cafff6');g.addColorStop(1,i?'#ffab39':'#20d5b9');
  ctx.globalCompositeOperation='source-over';dot(ctx,p,r,g);
  circle(ctx,p,r,'#ffffffba',1.2);ctx.globalCompositeOperation='lighter';
 }
 function render(ms,force=false){
  if(ms===clock&&!dirty&&!force)return;clock=ms;dirty=false;
  if(backgroundDirty)background();
  const dist=.343*ms;
  ctx.clearRect(0,0,w,h);ctx.drawImage(b,0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  waves(dist);
  for(const path of show)if(path!==selection)drawRay(path,dist,false);
  // Short moving glints show longer paths outside the persistent selection.
  // Keep these sparse until the early, high-energy arrivals have passed.
  if(state.rays&&!selection)for(const path of paths){
   if(path.distance<dist||show.includes(path)||(dist<8&&path.order>2))continue;
   let remaining=dist;
   for(let k=1;k<path.points.length;k++){
    const u=path.points[k-1],v=path.points[k];
    const length=hypot(v[0]-u[0],v[1]-u[1],v[2]-u[2]);
    if(remaining>length){remaining-=length;continue}
    const a=project(solid(u,v,max(0,remaining-.76)/length)),b=project(solid(u,v,remaining/length));
    const strength=sqrt(path.amplitude)*min(.96,32/paths.length+.32);
    line(ctx,[a,b],grad(ctx,a,b,rgba(sky,0),rgba(sky,strength)),1.25);
    glow(ctx,b,8,sky,strength*.83);dot(ctx,b,1.25,rgba('#ccf7ff',strength));
    break;
   }
  }
  if(selection)drawRay(selection,dist,true);
  ctx.globalCompositeOperation='source-over';ctx.drawImage(f,0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  let energy=0;
  for(const path of paths)if(dist>=path.distance&&dist-path.distance<1.4)energy=max(energy,sqrt(path.amplitude)*(1-(dist-path.distance)/1.4));
  beacon(state.source,0,max(0,1-dist*.37));beacon(state.sensor,1,energy);ctx.globalCompositeOperation='source-over';
 }
 function view(mode){
  top=mode==='top';az=top?0:home.az;el=top?PI/2-.0001:home.el;zoom=1;fit();onView(top);
 }
 function planePoint(e,y){
  const r=canvas.getBoundingClientRect();
  cast.setFromCamera(new Vector2((e.clientX-r.left)*2/w-1,1-(e.clientY-r.top)*2/h),camera);
  plane.constant=-y;
  return cast.ray.intersectPlane(plane,V());
 }
 function moveMarker(i,x,z){
  const item=i?state.sensor:state.source;
  item[0]=clamp(x,.35,9.65);item[2]=clamp(z,.35,6.65);
  onMove();
 }
 function orbit(dx,dy){
  az+=dx;el=clamp(el+dy,.145,PI*.485);top=false;
  fit();onView(false);
 }
 const host=canvas.parentElement;
 host.addEventListener('pointerdown',e=>{
  if(e.button!==0||focus)return;
  const target=e.target.closest('button')||canvas;
  const i=pins.indexOf(target);
  focus={startX:e.clientX,startY:e.clientY,i,id:e.pointerId};
  if(i>=0){
   const pos=i?state.sensor:state.source;
   const hit=planePoint(e,pos[1]);
   if(!hit){focus=null;return;}
   focus.offset=V(...pos).sub(hit);focus.height=pos[1];
  }
  target.setPointerCapture(e.pointerId);e.preventDefault();
 });
 host.addEventListener('pointermove',e=>{
  if(!focus||e.pointerId!==focus.id)return;
  if(focus.i>=0){
   const q=planePoint(e,focus.height);if(!q)return;
   q.add(focus.offset);moveMarker(focus.i,q.x,q.z);
  }else{
   orbit((focus.startX-e.clientX)*.007,(e.clientY-focus.startY)*.005);
   focus.startX=e.clientX;focus.startY=e.clientY;
  }
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,e=>{if(focus?.id===e.pointerId)focus=null});
 host.addEventListener('keydown',e=>{
  const xy={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!xy)return;e.preventDefault();
  const i=pins.indexOf(e.target);
  if(i<0)orbit(xy[0]*.09,-xy[1]*.055);
  else {
   const point=i?state.sensor:state.source;
   moveMarker(i,point[0]+.25*(xy[0]*cos(az)+xy[1]*sin(az)),point[2]+.25*(xy[1]*cos(az)-xy[0]*sin(az)));
  }
 });
 new ResizeObserver(resize).observe(canvas);resize();
 return {view,setPaths,render,inspect(path){selection=path;dirty=true}};
}
