// Geometry in metres. X forward, Y left, Z up, yaw counterclockwise.
const rad=Math.PI/180, clamp=(v,min,max)=>Math.min(max,Math.max(min,v)), dot=(u,v)=>u.reduce((r,n,i)=>r+n*v[i],0);
const colors={Car:'#b6fa68',Truck:'#ffb361',Pedestrian:'#54d5ff',Cyclist:'#d09bff',Bus:'#ffd453',Other:'#ff8dba'};
const num=(i)=>String(i).padStart(2,'0');
function kittiSample(points){
  const ground=-1.73;
  for(let i=2;i<points.length;i+=4) points[i]-=ground;
  const boxes=kittiData.map(({id,center:[x,y,z],size:[l,w,h],rotation},i)=>{
    const yaw=rotation[2]/rad, speed=[0,0,.85,1.25,0,0][i];
    return {id,type:'Car',x,y,z:z-ground,l,w,h,yaw,vx:speed*Math.cos(yaw*rad),vy:speed*Math.sin(yaw*rad)};
  });
  return {name:'KITTI · 000008',key:'kitti',points,boxes,ground};
}
function market(){
  let seed=72;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),n=()=>r()-.5;
  const p=[],pt=(x,y,z,c=.38)=>p.push(x+.022*n(),y+.022*n(),z+.018*n(),c*.6+r()*.33);
  const road=(x,y)=>Math.abs(y)<7.3||(x>3&&x<13);
  for(let d=1.45;d<46;d+=.085+.012*d+.00043*d*d)for(let a=0;a<6.283;a+=.0038){
    const t=d+n()*.07,x=t*Math.cos(a)-6.5,y=t*Math.sin(a)-1.85;
    if(r()>.91||(!road(x,y)&&Math.abs(y)>11))continue;
    pt(x,y,road(x,y)?0:.17,r()*.27);
  }
  for(let s of [-1,1]){
    for(let x=-34;x<42;x+=.03)if(x<3||x>13){
      for(let j=0;j<4;j++)pt(x,s*(7.3+n()*.09),r()*.19,.8);
      pt(x,s*.12,.014,.78);
      if(x%6<2.4&&x%6>=0||x%6< -3.6)for(let j=0;j<4;j++)pt(x,s*3.64+n()*.12,.02,.94);
      if(r()<.42)pt(x,s*6.9,.02,.95);
    }
    for(let x of [1.25,14.75])for(let y=.3;y<7.2;y+=.86)for(let i=0;i<230;i++)pt(x+n()*2.2,s*(y+n()*.42),.02,.92);
    for(let x of [-23,-17,-10,-3,15,21,28,37]){
      const y=s*(8.85+r()*.45);
      for(let i=0;i<360;i++){let a=r()*6.28;pt(x+.18*Math.cos(a),y+.18*Math.sin(a),r()*3.8,.55)}
      for(let j=0;j<42;j++){
        const X=x+n()*3.7,Y=y+n()*3.4,Z=4.8+n()*3.1;
        for(let k=0;k<53;k++){
          let dx=n()*2,dy=n()*2,dz=n()*2;
          if(dx*dx+dy*dy+dz*dz<1.05)pt(X+dx,Y+dy,Z+dz,.4);
        }
      }
    }
    for(let x0=-33;x0<39;x0+=6){
      if(x0>=3&&x0<13)continue;
      let y=s*(11.6+r()*1.25),h=7+r()*8;
      for(let z=.15;z<h;z+=.135+.018*z)for(let x=0;x<5.99;x+=.095){
        const window=x%2<1.5&&z%3.1>1;
        if(r()<(window?.11:.69))pt(x0+x,y+(.12*n()),z,.22);
      }
      for(let i=0;i<1800;i++)pt(x0+r()*6,y+n()*.07,.18+r()*.2,.58);
    }
    for(let x of [-15,2.65,13.35,25]){
      const y=s*7.57;
      for(let i=0;i<680;i++)pt(x+n()*.13,y+n()*.13,.1+r()*5.5,.73);
      for(let i=0;i<350;i++)pt(x+n()*.1,y-s*r()*2.4,5.5+n()*.1,.7);
      for(let i=0;i<330;i++)pt(x+n()*.26,y-s*2.2+n()*.35,r()*.95+4.52,.82);
    }
  }
  const boxes=[],bodies=[];
  function add(type,x,y,yaw,speed,z=0){
    const [l,w,h]=({Car:[4.5,1.91,1.56],Truck:[7.8,2.54,3.25],Pedestrian:[.78,.72,1.8],Cyclist:[1.95,.7,1.84]})[type];
    const id=boxes.length+1;
    boxes.push({id,type,x,y,z:z+h/2,l,w,h,yaw,vx:speed*Math.cos(yaw*rad),vy:speed*Math.sin(yaw*rad)});
    const pts=makeShape(type,l,w,h,id*7);
    for(let i=0;i<pts.length;i+=4){let u=pts[i],v=pts[i+1];pts[i]=x+Math.cos(yaw*rad)*u-Math.sin(yaw*rad)*v;pts[i+1]=y+Math.sin(yaw*rad)*u+Math.cos(yaw*rad)*v;pts[i+2]+=z}
    bodies.push({pts,id});
  }
  add('Car',-3.8,-1.8,0,1.6);add('Truck',8.7,-1.7,0,1.3);add('Car',-8.5,1.9,180,.8);
  add('Pedestrian',-6.8,8.05,0,.7,.17);add('Cyclist',-.15,-5.5,0,1.45);add('Car',2.2,5.2,180,1);
  add('Pedestrian',-5.9,-8,0,.46,.17);
  return {key:'market',name:'Market Street',boxes,points:new Float32Array(p),bodies,ground:0};
}
function splitCloud(points,boxes){
  const groups=boxes.map(b=>({...b,c:Math.cos(b.yaw*rad),s:Math.sin(b.yaw*rad),data:[]}));
  const rest=new Float32Array(points.length);let len=0;
  for(let i=0;i<points.length;i+=4){
    let x=points[i],y=points[i+1],z=points[i+2],dest;
    for(const b of groups){
      if(z<.09||Math.abs(z-b.z)>b.h/2+.08)continue;
      let dx=x-b.x,dy=y-b.y;
      if(Math.abs(dx*b.c+dy*b.s)<=b.l/2+.06&&Math.abs(dy*b.c-dx*b.s)<=b.w/2+.06){dest=b.data;break}
    }
    if(dest)dest.push(x,y,z,points[i+3]);
    else {rest[len++]=x;rest[len++]=y;rest[len++]=z;rest[len++]=points[i+3]}
  }
  return {points:rest.subarray(0,len),bodies:groups.map(g=>({id:g.id,pts:new Float32Array(g.data)}))};
}
function corners(b){
  let c=Math.cos(b.yaw*rad),s=Math.sin(b.yaw*rad);
  return Array.from({length:8},(_,i)=>{
    const u=(i%4===0||i%4===3?-1:1)*b.l/2,v=(i%4<2?-1:1)*b.w/2;
    return [b.x+c*u-s*v,b.y+s*u+c*v,b.z+(i<4?-1:1)*b.h/2]
  });
}
const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
function cameraPixel([x,y,z]){
  const [X,Y,Z]=kittiCam.T_pointcloud_to_camera.map(row=>dot(row,[x,y,z-1.73,1]));
  if(Z<.07)return null;
  return [X/Z*721.5377+609.5593,Y/Z*721.5377+172.854];
}
// A depth-aware point rasterizer works even with GPU acceleration disabled.
class Renderer{
 constructor(canvas,overlay){
  this.canvas=canvas;this.overlay=overlay;this.ctx=canvas.getContext('2d',{alpha:false});this.g=overlay.getContext('2d');
  this.mode=0;this.size=1;this.hits=[];
  this.palette=new Uint32Array(256*64);
  const stops=[[0,98,63,244],[.18,70,104,255],[.28,37,152,255],[.39,22,217,251],[.53,24,245,189],[.64,115,250,106],[.77,233,234,73],[.91,255,133,71],[1,255,79,90]];
  for(let i=0;i<256;i++){
    const u=i/256,j=stops.findIndex(k=>k[0]>u),a=stops[j-1],b=stops[j],mix=(u-a[0])/(b[0]-a[0]);
    for(let l=0;l<64;l++){
      const ch=k=>clamp((a[k]+mix*(b[k]-a[k]))*l/46,0,255)|0;
      this.palette[i*64+l]=0xff000000|(ch(3)<<16)|(ch(2)<<8)|ch(1);
    }
  }
  this.gray=Array.from({length:64},(_,l)=>0xff000000|((l*4)<<16)|((l*3.8)<<8)|(l*3.6));
  this.classLUT={};for(let [key,val] of Object.entries({...colors,Road:'#71829e'})){
    let rgb=val.slice(1).match(/../g).map(a=>parseInt(a,16));
    this.classLUT[key]=Array.from({length:64},(_,l)=>{let [r,g,b]=rgb.map(v=>Math.min(255,v*l/49)|0);return 0xff000000|(b<<16)|(g<<8)|r});
  }
 }
 home(key){
   Object.assign(this,key==='kitti'?{x:10.5,y:-1.85,z:1.08,a:.34,e:.53,zoom:1.03}:key==='market'?{x:-.3,y:-.3,z:.7,a:.69,e:.64,zoom:1}:{x:8,y:0,z:.7,a:.4,e:.83,zoom:.72});
 }
 resize(){
   this.d=Math.min(2,Math.max(1,devicePixelRatio));this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
   const W=Math.round(this.w*this.d),H=Math.round(this.h*this.d);
   if(!W||!H)return;
   for(let cv of [this.canvas,this.overlay]){cv.width=W;cv.height=H}
   this.g.setTransform(this.d,0,0,this.d,0,0);this.im=this.ctx.createImageData(W,H);this.buf=new Uint32Array(this.im.data.buffer);this.depth=new Float32Array(W*H);
 }
 prepare(){
   this.s=Math.sin(this.a);this.c=Math.cos(this.a);this.b=Math.sin(this.e);this.q=Math.cos(this.e);
   this.unit=Math.min(this.w/29,this.h/19)*this.zoom;this.dist=this.e>1.56?1e6:44/Math.pow(this.zoom,.45);
 }
 project(x,y,z){
   let X=x-this.x,Y=y-this.y,Z=z-this.z,t=X*this.c+Y*this.s;
   let k=this.unit*this.dist/(this.dist+t*this.q-Z*this.b);
   return [this.w/2+(X*this.s-Y*this.c)*k,this.h/2-(t*this.b+Z*this.q)*k,k]
 }
 unproject(px,py,z=0){
   const u=(px-this.w/2)/this.unit,v=(this.h/2-py)/this.unit, dz=z-this.z;
   const t=(v*(1-dz*this.b/this.dist)-dz*this.q)/Math.max(.03,this.b-v*this.q/this.dist),h=u*(1+(t*this.q-dz*this.b)/this.dist);
   return [this.x+this.s*h+this.c*t,this.y-this.c*h+this.s*t]
 }
 cloud(pts,dx=0,dy=0,type='Road',gain=1){
   const {c,s,b,q,buf,depth,palette,gray,mode,d,unit,dist}=this,W=this.im.width,H=this.im.height,ox=this.x-dx,oy=this.y-dy,oz=this.z,cls=this.classLUT[type];
   const sz=this.size*d*Math.min(2.4,Math.pow(this.zoom,.34))*gain;
   for(let i=0;i<pts.length;i+=4){
     const X=pts[i]-ox,Y=pts[i+1]-oy,Z=pts[i+2]-oz,t=X*c+Y*s,dep=t*q-Z*b;
     if(dep<1.5-dist)continue;
     const factor=dist/(dist+dep),k=unit*d*factor,px=W/2+(X*s-Y*c)*k,py=H/2-(t*b+Z*q)*k;
     if(px<1||px>=W-4||py<1||py>=H-4)continue;
     const refl=pts[i+3],z=pts[i+2];
     const lum=Math.min(63,(mode===1?14+89*refl:25+refl*39+Math.min(8,z*5))*(1.16-Math.min(.62,Math.abs(dep)*.021))*gain)|0;
     const idx=Math.min(255,Math.max(0,42+(z<.25?z*122:30+Math.sqrt(z-.25)*78)+refl*14))|0;
     const color=mode===0?palette[(idx<<6)+Math.max(4,lum)]:mode===1?gray[lum]:cls[lum];
     const radius=sz*(1.2+refl*.8)*Math.min(1.4,factor);
     const side=radius>=3.4?4:radius>=2.45?3:radius>=1.15?2:1;
     const pos=(py-(side-1)*.5|0)*W+(px-(side-1)*.5|0);
     if(dep>=depth[pos])continue;
     depth[pos]=dep;buf[pos]=color;
     if(side>=2){buf[pos+1]=color;buf[pos+W]=color;buf[pos+W+1]=color}
     if(side>=3){buf[pos+2]=color;buf[pos+W+2]=color;buf[pos+2*W]=color;buf[pos+2*W+1]=color;buf[pos+2*W+2]=color}
     if(side===4){for(let j=0;j<4;j++){buf[pos+3*W+j]=color;buf[pos+3+j*W]=color}}
   }
 }
 paint(data,boxes,base){
   if(!this.im)return;this.prepare();this.buf.fill(0xff0e0907);this.depth.fill(Infinity);
   this.cloud(data.points);
   if(data.bodies)for(const part of data.bodies){
     let b=boxes.find(b=>b.id===part.id),o=base.find(b=>b.id===part.id);
     this.cloud(part.pts,b&&o?b.x-o.x:0,b&&o?b.y-o.y:0,b?.type||'Road',1.17);
   }
   this.ctx.putImageData(this.im,0,0);
 }
 line(points,color,width=1,close=false,fill=false){
   const g=this.g;g.beginPath();for(let p of points)g.lineTo(p[0],p[1]);if(close)g.closePath();
   if(fill){g.fillStyle=color;g.fill()}else{g.lineWidth=width;g.strokeStyle=color;g.stroke()}
 }
 box(b,selected,labels,crash=false){
   const g=this.g,pp=corners(b).map(p=>this.project(...p)),center=this.project(b.x,b.y,b.z);
   if(pp.some(p=>p[2]<0))return;
   const x=pp.map(p=>p[0]),y=pp.map(p=>p[1]),left=Math.min(...x),right=Math.max(...x),top=Math.min(...y),bottom=Math.max(...y);
   if(right<0||left>this.w||top>this.h||bottom<0)return;
   const color=crash?'#ff715e':colors[b.type],id=num(b.id);
   g.lineJoin='round';g.lineCap='round';
   this.line(pp.slice(4),color+(selected?'29':'13'),1,true,true);
   this.line([pp[1],pp[2],pp[6],pp[5]],color+'37',1,true,true);
   for(let [a,b] of edges)this.line([pp[a],pp[b]],color+(selected?'ff':'e6'),selected?1.85:1.25);
   if(selected){
     g.fillStyle='white';g.strokeStyle='#20262c';g.lineWidth=.7;
     for(const [u,v] of pp){g.fillRect(u-2.5,v-2.5,5,5);g.strokeRect(u-2.5,v-2.5,5,5)}
     const tip=this.project(b.x+(b.l/2+.65)*Math.cos(rad*b.yaw),b.y+(b.l/2+.65)*Math.sin(rad*b.yaw),b.z);
     const a=Math.atan2(tip[1]-center[1],tip[0]-center[0]);
     this.line([center,tip],color,2);this.line([tip,[tip[0]-8*Math.cos(a-.48),tip[1]-8*Math.sin(a-.48)],[tip[0]-8*Math.cos(a+.48),tip[1]-8*Math.sin(a+.48)]],color,1,true,true);
     g.beginPath();g.arc(center[0],center[1],4.5,0,7);g.fill();g.stroke();
   }
   let tag=null;
   if(labels){
     const text=b.type+' '+id;g.font='600 12px Inter, Arial, sans-serif';
     const w=Math.ceil(g.measureText(text).width)+16,h=22;
     let tx=clamp(center[0]-w/2,4,this.w-w-4),ty=top-31;
     for(const hit of this.hits)if(hit.tag&&tx<hit.tag[0]+hit.tag[2]+4&&tx+w>hit.tag[0]-4&&Math.abs(ty-hit.tag[1])<25)ty=hit.tag[1]<top&&hit.bottom<top?bottom+8:hit.tag[1]-26;
     if(ty<6||(ty<65&&tx+w>this.w-290))ty=bottom+8;
     tag=[tx,ty,w,h];
     this.line([[tx+w/2,ty+h/2],[center[0],ty>top?bottom:top]],color+'c0',1.1);
     g.beginPath();g.roundRect(tx,ty,w,h,5);g.fillStyle=selected||crash?color:'#0b1118ef';g.fill();g.lineWidth=1;g.strokeStyle=color;g.stroke();
     g.fillStyle=selected||crash?'#10150d':color;g.textBaseline='middle';g.fillText(text,tx+8,ty+h/2+.5);
   }
   this.hits.push({id:b.id,left,right,top,bottom,tag,center})
 }
 hit(x,y){
   return this.hits.slice().reverse().find(h=>(x>=h.left-3&&x<=h.right+3&&y>=h.top-3&&y<=h.bottom+3)||(h.tag&&x>=h.tag[0]&&x<=h.tag[0]+h.tag[2]&&y>=h.tag[1]&&y<=h.tag[1]+h.tag[3]))
 }
 gizmo(){
   const g=this.g,origin=[46,this.h-46];
   for(const [dx,dy,color,n] of [[this.s,-this.c*this.b,'#ff8183','X'],[-this.c,-this.s*this.b,'#6be1a1','Y'],[0,-this.q,'#68a7ff','Z']]){
     if(Math.hypot(dx,dy)<.03)continue;
     this.line([origin,[origin[0]+dx*26,origin[1]+dy*26]],color,1.5);g.font='600 11px Arial';g.fillStyle=color;g.textBaseline='middle';g.fillText(n,origin[0]+dx*34-4,origin[1]+dy*34);
   }
   g.beginPath();g.arc(...origin,3,0,7);g.fillStyle='#e8eaf4';g.fill();
 }
}
