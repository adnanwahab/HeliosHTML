// KITTI Velodyne XYZI reader with geometric proposals, not classifier labels.
// Output uses metres, positive X forward, positive Y left, positive Z up.
function parseKitti(buffer) {
  const bytes = buffer && buffer.byteLength;
  if (Object.prototype.toString.call(buffer) !== '[object ArrayBuffer]' ||
      !Number.isInteger(bytes) || bytes < 16 * 24 || bytes % 16)
    throw new Error('Expected a KITTI .bin scan with four float32 values per point.');
  if (bytes > 16 * 2000000) throw new Error('Scan exceeds the 2 million point limit.');
  const src = new DataView(buffer), points = new Float32Array(bytes / 4);
  let maxI = 0, valid = 0, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const tileZ = new Map();
  const key = (x,y) => (x+512)*2048+y+512;
  for(let j=0; j<bytes; j+=16) {
    const x=src.getFloat32(j,true), y=src.getFloat32(j+4,true),
          z=src.getFloat32(j+8,true), v=src.getFloat32(j+12,true);
    if(!(Math.abs(x)<=350 && Math.abs(y)<=350 && Math.abs(z)<=100 && v>=0 && v<=255))
      throw new Error('Invalid XYZI values. Use a little-endian KITTI Velodyne .bin file.');
    if(x===0 && y===0 && z===0) continue;
    const k=4*valid++;
    points[k]=x; points[k+1]=y; points[k+2]=z; points[k+3]=v;
    maxI=Math.max(maxI,v);
    minX=Math.min(minX,x); maxX=Math.max(maxX,x);
    minY=Math.min(minY,y); maxY=Math.max(maxY,y);
    if(Math.abs(x)<40 && Math.abs(y)<22 && z>-5 && z<1.3) {
      const id=key(Math.floor(x/1.6),Math.floor(y/1.6));
      // Second-lowest return on each tile reduces the influence of isolated outliers.
      let t=tileZ.get(id);
      if(!t) tileZ.set(id,t={a:z,b:Infinity,x,y});
      else if(z<t.a){t.b=t.a;t.a=z;}
      else if(z<t.b)t.b=z;
    }
  }
  if(valid<24 || Math.max(maxX-minX,maxY-minY)<.5)
    throw new Error('The file contains too few spatially distinct LiDAR returns.');
  const local=[], all=[];
  for(const t of tileZ.values()){
    const v=Number.isFinite(t.b)?t.b:t.a;
    all.push(v);
    if(Math.abs(t.x)<16 && Math.abs(t.y)<8) local.push(v);
  }
  const zs=(local.length>=12 ? local : all).sort((a,b)=>a-b);
  let ground=-1.73;
  if(zs.length) {
    // Median of the densest 18 cm elevation band, one vote per occupied tile.
    let start=0,count=0;
    for(let i=0,j=0; i<zs.length; i++) {
      while(j<zs.length && zs[j]-zs[i]<.18) j++;
      if(j-i>count) {start=i;count=j-i;}
    }
    ground=zs[start+Math.floor(count/2)];
  }
  const data=points.subarray(0,4*valid), scale=maxI>1.01 ? 1/255 : 1;
  const bins=new Map(), size=.21;
  for(let i=0;i<data.length;i+=4) {
    const x=data[i], y=data[i+1], z=data[i+2]-=ground;
    data[i+3]=Math.min(1,data[i+3]*scale);
    if(z<.25 || x< -32 || x>52 || Math.abs(y)>32 || (Math.abs(x)<1.3 && Math.abs(y)<.65))continue;
    const cx=Math.floor(x/size), cy=Math.floor(y/size), id=key(cx,cy);
    let b=bins.get(id);
    if(!b) bins.set(id,b={cx,cy,ids:[],high:0,seen:0});
    if(z<4.35) b.ids.push(i);
    else b.high++;
  }
  const rotations=Array.from({length:30},(_,i)=>[Math.cos(i*Math.PI/60),Math.sin(i*Math.PI/60)]);
  const results=[];
  function fit(cells) {
    if(cells.length<8 || cells.length>580) return;
    let n=0,high=0,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    const heights=[];
    for(const b of cells) {
      n+=b.ids.length; high+=b.high;
      x0=Math.min(x0,b.cx);x1=Math.max(x1,b.cx);
      y0=Math.min(y0,b.cy);y1=Math.max(y1,b.cy);
      for(const i of b.ids) heights.push(data[i+2]);
    }
    if(n<17 || high>n*.085 || Math.max(x1-x0,y1-y0)*size>13.5) return;
    heights.sort((a,b)=>a-b);
    const zTop=heights[Math.floor((n-1)*.985)], zLow=heights[Math.floor(n*.06)];
    if(zLow>.97 || zTop<.82 || zTop-zLow<.44 || zTop>4.28) return;
    // Find the minimum-area oriented footprint using one vote per occupied cell.
    let best=Infinity, yaw=0, l=0, w=0, x=0, y=0;
    for(let a=0;a<rotations.length;a++) {
      const [c,s]=rotations[a];
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
      for(const b of cells){
        const u=b.cx*c+b.cy*s, v=-b.cx*s+b.cy*c;
        u0=Math.min(u0,u); u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
      }
      const du=(u1-u0+1)*size, dv=(v1-v0+1)*size;
      if(du*dv>=best)continue;
      best=du*dv; l=Math.max(du,dv);w=Math.min(du,dv);
      yaw=a*3+(dv>du?-90:0);
      x=((u0+u1)*c-(v0+v1)*s+1)*.5*size;
      y=((u0+u1)*s+(v0+v1)*c+1)*.5*size;
    }
    // Resolve the final extent on input points to avoid enlarging boxes by a grid cell.
    const c=Math.cos(yaw*Math.PI/180),s=Math.sin(yaw*Math.PI/180);
    let uMin=Infinity,uMax=-Infinity,vMin=Infinity,vMax=-Infinity;
    for(const cell of cells) for(const i of cell.ids){
      const u=data[i]*c+data[i+1]*s, v=data[i+1]*c-data[i]*s;
      uMin=Math.min(u,uMin); uMax=Math.max(u,uMax);
      vMin=Math.min(v,vMin); vMax=Math.max(v,vMax);
    }
    l=uMax-uMin+.12; w=vMax-vMin+.12;
    x=((uMin+uMax)*c-(vMin+vMax)*s)*.5;
    y=((uMin+uMax)*s+(vMin+vMax)*c)*.5;
    const truck=zTop>2.24 && l>3.55;
    if(l<(truck?3.55:1.84) || l>(truck?13:5.93) || w<(truck?1.2:.61) ||
        w>(truck?3.55:2.89) || zTop>(truck?4.28:2.45) ||
        l/w>(truck?5.8:5.3) || (l/w<1.19 && l>2.86) ||
        (l<2.65 && w<1.12) || (l<2.32 && zTop>1.99)) return;
    const dist=Math.hypot(x,y);
    const h=zTop+.055;
    let score=3.5 - Math.abs(l-(truck?7.5:4.34))*(truck ? .20 : .4)
                - Math.abs(w-(truck?2.51:1.91))*.72
                - Math.abs(h-(truck?3.1:1.54))*.87;
    score+=Math.min(1,Math.log2(n/16)*.20) + (x>0 ? .65 : 0) - dist*.024;
    if(x>0 && x<25 && Math.abs(y)<12) score+=.45;
    if(high>0) score-=.6;
    if(zLow>.70 || heights[Math.floor(n*.8)]<.57) score-=.75;
    if(score<.45) return;
    // For a partially visible vehicle, extend the unseen footprint away from the sensor.
    const dl=Math.max(0,(truck?5.05:3.62)-l), dw=Math.max(0,(truck?2.12:1.64)-w);
    const u=Math.sign(x*c+y*s)*.5*dl, v=Math.sign(y*c-x*s)*.5*dw;
    x+=u*c-v*s;y+=u*s+v*c;l+=dl;w+=dw;
    results.push({score,type:truck?'Truck':'Car',x,y,z:h/2,l,w,h,yaw,vx:0,vy:0});
  }
  // First separate close parked cars, then reconnect sparse or occluded returns.
  for(let step=1;step<=2;step++) {
    const offsets=[];
    for(let a=-step;a<=step;a++) for(let b=-step;b<=step;b++)
      if(a*a+b*b<=step*step+1 && (a||b)) offsets.push([a,b]);
    for(const b of bins.values()){
      if(!b.ids.length || b.seen===step) continue;
      const queue=[b];b.seen=step;
      for(let i=0;i<queue.length;i++){
        const t=queue[i];
        for(const [dx,dy] of offsets){
          const q=bins.get(key(t.cx+dx,t.cy+dy));
          if(q && q.seen!==step && q.ids.length) {q.seen=step;queue.push(q);}
        }
      }
      fit(queue);
    }
  }
  const boxes=[];
  for(const {score,...p} of results.sort((a,b)=>b.score-a.score)) {
    // Suppress redundant estimates from the second clustering pass.
    if(boxes.some(b=>{
      const a=b.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=p.x-b.x,dy=p.y-b.y;
      return Math.abs(dx*c+dy*s)<(p.l+b.l)*.355 && Math.abs(dy*c-dx*s)<(p.w+b.w)*.42;
    }))continue;
    boxes.push({id:boxes.length+1,...p});
    if(boxes.length===12) break;
  }
  return {points:data, boxes, ground};
}
