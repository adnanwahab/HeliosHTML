import {launch,nActive,radius,pilotModel,expectedCrashes} from './model.js';

const geo=window.d3;
const load=async file=>{
  const res=await fetch(new URL('./'+file+'.json',import.meta.url));
  if(!res.ok)throw new Error('Failed to load '+file);
  return res.json();
};
async function init(){
const [cities,local,countries]=await Promise.all(['cities','houston','countries'].map(load));
if(!geo||cities.length!==launch.length||!countries.length)throw new Error('Missing map data');
const root=document.getElementById('fleet-lens');
const el=id=>root.querySelector('#fl-'+id);
const map=el('map'), time=el('time'), link=el('link'), factor=el('factor');
const countText=el('cities'), dots=el('dots'), clock=el('date'), pilot=root.querySelector('.fl-lot');
const ctx=map.getContext('2d'), bg=document.createElement('canvas'), base=bg.getContext('2d');
const TAU=2*Math.PI, clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v)), fmt=n=>n.toLocaleString('en-US');
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
const points=cities.map(row=>[row[2],row[3]]);
const mfmt=m=>Math.round(m)+' m';
let t=0,run=false,frame=0,prev=0,W=0,H=0,pr=1,project,px,py,rad,locs=[],theme,small=false;
let pinned=-1,hover=-1, font,normal, tiny;
const palette=()=>{
  const probe=document.createElement('span');
  probe.hidden=true;root.appendChild(probe);
  const resolve=s=>{probe.style.color=s;return getComputedStyle(probe).color};
  const mix=(portion,variable='foreground')=>resolve('color-mix(in srgb,var(--'+variable+') '+portion+'%,var(--background))');
  const p={bg:mix(0),fg:mix(100),mid:mix(75),dim:mix(51),border:mix(22),soft:mix(14),land:mix(9),grid:mix(5),lot:mix(33),water:mix(23,'viz-series-1'),park:mix(26,'viz-series-3'),blue:mix(100,'viz-series-1'),obstacle:mix(100,'viz-series-2'),sky:mix(28,'viz-series-1')};
  probe.remove();return p
};
function size(c,w,h){
  c.width=Math.round(w*pr); c.height=Math.round(h*pr);
  const c2=c.getContext('2d');c2.setTransform(pr,0,0,pr,0,0);return c2
}
function disk(c,x,y,r,fill,stroke,lw=1){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
function line(c,a,b,color,width=1){
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function textAt(c,label,x,y,align='center',strong=false,col=theme.fg){
  c.save();c.textAlign=align;c.textBaseline='middle';c.font=(strong?'500 ':'400 ')+tiny+'px '+font;
  c.lineJoin='round';c.lineWidth=3.6;c.strokeStyle=theme.bg;c.strokeText(label,x,y);c.fillStyle=col;c.fillText(label,x,y);c.restore()
}
const localProj=geo.geoAzimuthalEquidistant().rotate([-local.center[0],-local.center[1]]).translate([0,0]).scale(6371008.8);
function xy(a){let r=[];for(let j=0;j<a.length;j+=2)r.push(localProj([a[j],a[j+1]]));return r}
function shape(rows){
  const p=new Path2D();
  rows.forEach(row=>{const [a,...b]=xy(row);p.moveTo(...a);b.forEach(v=>p.lineTo(...v))});return p
}
const localShape={};
for(const key of ['water','parking','parks','buildings','major','roads','minor','paths','aisles'])localShape[key]=shape(local[key]);
localShape.lot=shape([local.lot]);
const {vehicle, bearing, obstacle}=pilotModel(local, xy);
function auto(c,x,y,a,length){
  c.save(); c.translate(x,y); c.rotate(a); c.scale(length/25,length/25);
  const block=(x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()};
  c.save(); c.globalAlpha=.22;c.fillStyle=theme.blue;
  c.beginPath();c.moveTo(9,-3);c.lineTo(25,-10);c.lineTo(25,10);c.lineTo(9,3);c.fill();c.restore();
  block(-13.8,-7.5,27.6,15,5.5,theme.bg);
  block(-12.5,-6.3,25,12.6,4,theme.fg);
  block(-10.7,-5,21.5,10,3,theme.blue);
  block(-8,-4.7,15,9.4,2,theme.fg);
  block(-5,-4.4,8,8.8,1.7,theme.bg);
  block(9,-4,2,2.6,.9,theme.bg);block(9,1.4,2,2.6,.9,theme.bg);
  disk(c,-1,0,2.4,theme.blue,theme.bg,.85);c.restore()
}
function drawLocal(){
  const c=ctx,r=radius(t);
  const view=66+Math.max(0,r-42)*1.13, scale=rad/view;
  const [vx,vy,angle,seg,route]=vehicle(t,link.checked);
  const [hx,hy]=locs[0];
  const a=Math.atan2(py-hy,px-hx);
  const b=Math.atan2(rad,Math.max(1,Math.hypot(py-hy,px-hx)));
  const arc=[a-b,a+b].map(v=>[px-rad*Math.cos(v),py-rad*Math.sin(v)]);
  c.save();c.beginPath();c.moveTo(hx,hy);arc.forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle=theme.blue;c.globalAlpha=.065;c.fill();c.restore();
  for(const p of arc)line(c,[hx,hy],p,theme.sky,.9);
  c.save();c.translate(px,py);
  disk(c,0,0,rad,theme.bg,theme.bg,5);
  c.beginPath();c.arc(0,0,rad,0,TAU);c.clip();
  c.save();c.scale(scale,scale);
  function zone(name,col){c.fillStyle=col;c.fill(localShape[name])}
  function street(name,col,w,minPx=.38){
    c.lineWidth=Math.max(w,minPx/scale);c.strokeStyle=col;c.stroke(localShape[name])
  }
  c.fillStyle=theme.land;c.fillRect(-view,-view,2*view,2*view);
  zone('water',theme.water);zone('parks',theme.park);
  zone('buildings',theme.border);zone('parking',theme.soft);
  c.lineCap='round';c.lineJoin='round';
  if(view<350)street('paths',theme.soft,1.7);
  if(view<650)street('minor',theme.bg,5.8);
  street('roads',theme.soft,14.2,1.2);street('roads',theme.bg,11.5,.85);
  street('major',theme.soft,19,1.45);street('major',theme.bg,15,1.2);
  if(scale>.5){
    c.setLineDash([2.5,4]);street('roads',theme.border,.78,.68);c.setLineDash([]);
  }
  zone('lot',theme.lot);
  if(view<180){
    c.save();c.clip(localShape.lot);c.rotate(bearing);
    c.beginPath();
    for(let row=-2;row<=1;row++){
      const y=row*15+7.5;
      c.moveTo(-27,y);c.lineTo(26,y);
      for(let x=-27;x<27;x+=3.1){c.moveTo(x,y-4.6);c.lineTo(x,y+4.6)}
    }
    c.lineWidth=.6/scale;c.strokeStyle=theme.bg;c.stroke();c.restore()
  }
  street('aisles',theme.soft,5.7);
  if(t<4&&link.checked){
    c.save();c.globalAlpha=.85;c.setLineDash([2.7/scale,3/scale]);
    c.beginPath();c.moveTo(...route[0]);for(const p of route.slice(1,5))c.lineTo(...p);
    c.strokeStyle=theme.blue;c.lineWidth=1.5/scale;c.stroke();c.restore()
  }
  if(t>0&&t<19){
    c.save();c.globalAlpha=clamp((19-t)/4);
    c.beginPath();c.moveTo(...route[0]);for(let j=1;j<seg;j++)c.lineTo(...route[j]);c.lineTo(vx,vy);
    c.lineWidth=2/scale;c.strokeStyle=theme.blue;c.stroke();c.restore()
  }
  c.restore();
  c.save(); c.globalAlpha=.17;disk(c,0,0,r*scale,theme.blue);c.restore();
  c.save();c.setLineDash([Math.max(4,rad*.065),3]);disk(c,0,0,r*scale,null,theme.blue,2);c.restore();
  if(view<=125&&rad>=75){
    for(const label of local.labels){
      const [q,u]=xy(label.slice(1)),theta=Math.atan2(u[1]-q[1],u[0]-q[0]);
      if(Math.hypot(...q)*scale<rad-8&&Math.abs(Math.hypot(...q)-r)*scale>9){
        c.save();c.translate(q[0]*scale,q[1]*scale);c.rotate(theta);c.font='400 '+tiny+'px '+font;
        if(c.measureText(label[0]).width<scale*85)textAt(c,label[0],0,0,'center',false,theme.mid);
        c.restore()
      }
    }
  }
  if(t<4){
    c.save();c.translate(obstacle[0]*scale,obstacle[1]*scale);c.rotate(Math.PI/4);
    c.beginPath();c.roundRect(-5,-5,10,10,1.5);c.fillStyle=theme.obstacle;c.fill();c.lineWidth=1.35;c.strokeStyle=theme.bg;c.stroke();
    line(c,[-2.2,0],[2.2,0],theme.fg,1.4);line(c,[0,-2.2],[0,2.2],theme.fg,1.4);c.restore()
  }
  if(t<12){
    const vlen=Math.min(24,Math.max(12,scale*15));
    auto(c,vx*scale,vy*scale,angle,vlen);
  }else{
    disk(c,vx*scale,vy*scale,4.3,theme.fg,theme.bg,1.6)
  }
  c.restore();disk(c,px,py,rad,null,theme.border,1);
  const scaleLabel=view<130?20:view<330?50:200;
  const bw=scaleLabel*scale,bx=px-bw/2,by=py+rad+10;
  line(c,[bx,by],[bx+bw,by],theme.mid,1.25);
  line(c,[bx,by-3],[bx,by+1],theme.mid,1.25);line(c,[bx+bw,by-3],[bx+bw,by+1],theme.mid,1.25);
  textAt(c,mfmt(scaleLabel),px,by+tiny*.9,'center',false,theme.mid);
}
const flows=[[0,5],[0,7],[0,9],[7,10],[9,11],[10,16],[10,17],[10,28],[16,15],[17,18],[18,23],[15,19],[19,13],[19,21]];
let links=[];
function prepareBase(){
  size(bg,W,H);
  const c=base;
  project=geo.geoNaturalEarth1().precision(.18).fitExtent([[5,4],[W-5,W*.54]],{type:'Sphere'});
  const path=geo.geoPath(project,c);
  const bounds=path.bounds({type:'FeatureCollection',features:countries});
  project.translate([project.translate()[0],project.translate()[1]+4-bounds[0][1]]);
  const graticule=geo.geoGraticule().extent([[-180,-57],[180,82]]).step([30,30]);
  c.beginPath();path(graticule());c.strokeStyle=theme.grid;c.lineWidth=.75;c.stroke();
  c.beginPath();countries.forEach(f=>path(f));c.fillStyle=theme.land;c.fill();c.strokeStyle=theme.bg;c.lineWidth=.85;c.stroke();
  c.beginPath();countries.forEach(f=>path(f));c.strokeStyle=theme.soft;c.lineWidth=.42;c.stroke();
  locs=points.map(project);
  const s=clamp(W/736,.68,1.15);
  c.fillStyle=theme.dim;c.globalAlpha=.8;
  for(const [x,y] of locs){
    c.beginPath();c.arc(x,y,s*.91,0,TAU);c.fill()
  }
  c.globalAlpha=1;
  links=flows.map(([i,j])=>{
    const connect=geo.geoInterpolate(points[i],points[j]);
    return [Math.max(launch[i],launch[j]),Array.from({length:65},(_,k)=>project(connect(k/64)))]
  });
}
function drawLinks(){
  if(!link.checked)return;
  const c=ctx;
  c.save();c.strokeStyle=theme.blue;c.lineWidth=W<500?.94:1.3;
  for(const [start,pts] of links){
    const age=t-start;
    if(age<0)continue;
    const f=clamp(age/1.7),max=1+Math.floor(63*f);
    c.globalAlpha=.18+.52*clamp(1-age/8);
    c.beginPath();c.moveTo(...pts[0]);
    for(let k=1;k<=max;k++)c.lineTo(...pts[k]);c.stroke();
    if(f<1){c.globalAlpha=1;disk(c,...pts[max],2.65,theme.blue,theme.bg,1)}
  }
  c.restore()
}
function worldDots(n){
  const c=ctx,s=clamp(W/736,.68,1.2);
  const grown=nActive(t-12);
  c.save();
  c.fillStyle=theme.blue;c.globalAlpha=.12;
  c.beginPath();
  for(let i=0;i<grown;i++){
    const [x,y]=locs[i];c.moveTo(x+s*3.2,y);c.arc(x,y,3.2*s,0,TAU)
  }
  c.fill();
  c.globalAlpha=.94;c.fillStyle=theme.blue;c.beginPath();
  for(let i=0;i<grown;i++){
    const [x,y]=locs[i];c.moveTo(x+s*1.65,y);c.arc(x,y,1.65*s,0,TAU)
  }
  c.fill();
  c.strokeStyle=theme.blue;c.lineWidth=1.05*s;c.globalAlpha=.86;
  c.beginPath();
  for(let i=grown;i<n;i++){
    const [x,y]=locs[i],r=(1.12+2.25*Math.sqrt(radius(Math.max(0,t-launch[i]))/800))*s;
    c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)
  }
  c.stroke();c.globalAlpha=.13;c.fill();
  if(n<2600){
    for(let i=n-1;i>=1&&i>n-28;i--){
      const delta=(t-launch[i])/2.45;
      if(delta>=1)break;
      c.globalAlpha=.8*(1-delta);disk(c,...locs[i],s*(3+delta*13),null,theme.blue,1.25*s)
    }
  }
  c.restore()
}
function worldLabels(n){
  const c=ctx;
  const [hx,hy]=locs[0];
  c.save();c.globalAlpha=.18;disk(c,hx,hy,small?10:15,theme.blue);c.restore();
  disk(c,hx,hy,(small?6:7)+radius(t)/240,null,theme.blue,1.4);
  disk(c,hx,hy,small?3.7:4.8,theme.blue,theme.bg,1.65);
  const focus=hover>=0?hover:pinned;
  if(focus<0){
    textAt(c,'Houston',hx+(small?10:14),hy+10,'left',true);
    if(!small){
      const hosts=[[10,-10,-15,'right'],[11,9,5,'left'],[13,10,1,'left'],[21,9,16,'right'],[18,10,6,'left']];
      for(const [i,dx,dy,align] of hosts){
        if(i>=n)continue;
        const [x,y]=locs[i];disk(c,x,y,3.4,theme.blue,theme.bg,1.45);
        textAt(c,cities[i][0],x+dx,y+dy,align,true)
      }
    }
    return
  }
  const [x,y]=locs[focus], city=cities[focus], active=focus<n;
  const status=active?mfmt(radius(Math.max(0,t-launch[focus])))+' radius':'Starts in month '+Math.round(launch[focus]*10)/10;
  let label=city[0]+', '+city[1];
  c.save();c.font='500 '+tiny+'px '+font;
  const measure=()=>c.measureText(label).width;
  if(measure()>W-28){
    let s=city[0];while(s.length>2&&c.measureText(s+'…, '+city[1]).width>W-28)s=s.slice(0,-1);
    label=s+'…, '+city[1]
  }
  const width=Math.min(W-4,Math.ceil(Math.max(measure(),c.measureText(status).width))+20),height=(tiny+5)*2+8;
  const tx=clamp(x-width/2,2,W-width-2),ty=y<height+17?y+13:y-height-13;
  disk(c,x,y,6,theme.bg,theme.fg,1.3);disk(c,x,y,3,active?theme.blue:theme.dim);
  c.beginPath();c.roundRect(tx,ty,width,height,6);c.fillStyle=theme.bg;c.fill();c.strokeStyle=theme.border;c.lineWidth=1;c.stroke();
  textAt(c,label,tx+width/2,ty+height*.32,'center',true);
  textAt(c,status,tx+width/2,ty+height*.71,'center',false,theme.mid);
  c.restore()
}
function redraw(){
  if(!W)return;
  const n=nActive(t);
  el('route').textContent=t<4?'Houston parking lot':n===1?'Houston streets':n<=10?'First ten cities':'Global rollout';
  ctx.clearRect(0,0,W,H);ctx.drawImage(bg,0,0,W,H);
  drawLinks();worldDots(n);drawLocal();worldLabels(n);
  const date='Month '+(Math.floor(t*10+1e-7)/10);
  clock.textContent=date;
  countText.textContent=fmt(n)+' of 10,000 cities';
  el('fleet').textContent=fmt(n)+(n===1?' vehicle':' vehicles');
  el('radius').textContent=mfmt(radius(t))+' radius';
  el('area').textContent=t===0?'Parking lot':t<4?(link.checked?'Detour around debris':t<1.2?'Debris ahead':'Stopped for debris'):t<6?'Leaving the lot':t<12?'Downtown blocks':'Full geofence';
  time.value=String(t);time.style.setProperty('--progress',(t/60*100)+'%');time.setAttribute('aria-valuetext',date+' of 60, '+fmt(n)+(n===1?' city':' cities'));
  const beams=root.querySelectorAll('.fl-beam');
  beams.forEach((b,i)=>{
    let flow=clamp((t-1.3*i)/1.3);
    b.style.setProperty('--travel',!run||reduce.matches?'50%':(flow===1?'90%':(8+flow*82)+'%'))
  });
}
function comparison(){
  const on=link.checked,remaining=expectedCrashes(on,+factor.value);
  el('pair').textContent='100 → '+remaining;
  el('delta').textContent=remaining===100?'No change':(100-remaining)+'% fewer';
  dots.setAttribute('aria-label',remaining+' expected '+(remaining===1?'crash':'crashes')+' for every 100 at baseline, over equal mileage.');
  el('relay').classList.toggle('offline',!on);
  el('second').textContent=on?'Verifies the alert':'No alert received';
  el('third').textContent=on?'Routes around it':'No shared detour';
  root.querySelectorAll('.fl-beam').forEach(b=>b.classList.toggle('is-off',!on));
  const r=dots.getBoundingClientRect(),w=r.width,h=r.height;
  if(w<=0)return;
  const c=size(dots,w,h),cols=25,rows=4;
  const gap=Math.min(w/cols,h/rows),d=gap*.345;
  for(let i=0;i<100;i++){
    disk(c,(i%cols+.5)*w/cols,(Math.floor(i/cols)+.5)*h/rows,d,i<remaining?theme.blue:theme.soft)
  }
}
function resize(){
  W=Math.floor(el('sheet').clientWidth);if(W<=0)return;
  const style=getComputedStyle(root);
  font=style.fontFamily; normal=parseFloat(style.fontSize)||14;tiny=clamp(normal-1,11,13);
  pr=Math.max(1.5,Math.min(3,window.devicePixelRatio||1));theme=palette();
  small=W<490;
  rad=small?clamp(W*.19,54,82):W*.122;
  px=small?Math.max(rad+2,(W-rad*2-166)/2+rad):rad+3;
  py=small?W*.44+rad+6:W*.37;
  H=Math.ceil(Math.max(W*.45,py+rad+tiny*1.65+11,small?0:W*.44+pilot.offsetHeight+10));
  map.style.height=H+'px';
  pilot.style.left=Math.round(px+rad+(small?Math.max(12,W*.045):12))+'px';
  pilot.style.top=Math.round(small?py-pilot.offsetHeight/2:W*.44+5)+'px';
  size(map,W,H);prepareBase();redraw();comparison()
}
function status(){
  const n=nActive(t);
  el('summary').textContent=clock.textContent+'. '+fmt(n)+' of 10,000 cities with '+el('fleet').textContent+'. Houston geofence '+el('radius').textContent+'. '+dots.getAttribute('aria-label')
}
function setButton(){
  const end=t>=60;
  el('action').textContent=run?'Pause':end?'Replay':t>0?'Resume':'Play rollout';
  el('play').dataset.mode=run?'pause':end?'replay':'play'
}
function stop(){
  run=false;cancelAnimationFrame(frame);setButton()
}
function advance(now){
  if(!run)return;
  const dt=Math.min(220,Math.max(0,now-prev));
  if(!reduce.matches||dt>=200){
    t=Math.min(60,t+dt*(t<12?.0016:.0029));prev=now;
    if(t>=60)stop();
    redraw();if(!run)status()
  }
  if(run)frame=requestAnimationFrame(advance)
}
el('play').addEventListener('click',()=>{
  if(run){stop();redraw();status();return}
  if(t>=60)t=0;
  pinned=hover=-1;run=true;prev=performance.now();setButton();redraw();frame=requestAnimationFrame(advance)
});
time.addEventListener('input',()=>{t=Number(time.value);stop();redraw()});
time.addEventListener('change',status);
let chosen=factor.value;
link.addEventListener('change',()=>{
  if(!link.checked){chosen=factor.value;factor.value='1'}else factor.value=chosen;
  factor.disabled=!link.checked;
  comparison();redraw();status()
});
factor.addEventListener('change',()=>{chosen=factor.value;comparison();status()});
function nearest(e){
  const rect=map.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  if(Math.hypot(x-px,y-py)<rad)return -1;
  let best=(e.pointerType==='touch'?22:14)**2,which=-1;
  for(let j=0;j<locs.length;j++){
    const dx=x-locs[j][0],dy=y-locs[j][1],d=dx*dx+dy*dy;
    if(d<best){which=j;best=d}
  }
  return which
}
map.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  const i=nearest(e);
  if(hover!==i){hover=i;map.classList.toggle('cursor-interaction',i>=0);redraw()}
});
map.addEventListener('pointerleave',()=>{hover=-1;redraw()});
map.addEventListener('click',e=>{
  const i=nearest(e);
  pinned=pinned===i?-1:i;hover=-1;redraw()
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run){stop();redraw();status()}});
new ResizeObserver(resize).observe(el('sheet'));

document.fonts.ready.then(resize);
resize();setButton();status();
document.body.dataset.mapReady='true';
el('loading').hidden=true;
const watcher=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting&&run){stop();redraw();status()}
});
watcher.observe(map);
}
init().catch(error=>{
  console.error(error);
  const notice=document.getElementById('fl-loading');
  notice.setAttribute('role','alert');
  notice.textContent='The map could not load. Reload this page to try again.';
});
