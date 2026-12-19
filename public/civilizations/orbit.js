import {makeAtlas, randomStream, renderDisc} from './terrain.js';

const TAU = Math.PI*2;
const palette = ['#ff7777','#f47642','#58ed9d','#7fbfff','#4dcdfa','#93b8ff','#ffb454','#b586ff','#ef8ab9','#cccd92'];
export const hue = world => palette[world.philosophy];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const make = (tag, cls, parent) => {
  const el = document.createElement(tag);
  el.className = cls; parent.append(el); return el;
};

function halo(ctx,x,y,r,color,alpha) {
  const g = ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color+'00');
  ctx.fillStyle = g; ctx.globalAlpha=alpha; ctx.fillRect(x-r,y-r,2*r,2*r);
  ctx.globalAlpha=1;
}

function sky(ctx,w,h) {
  const rnd = randomStream(8865);
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx,.64*w,.37*h,.59*w,'#143460',.39);
  halo(ctx,.12*w,.8*h,.35*w,'#331a60',.27);
  // Scattered stars and diffuse dust along the galactic plane.
  for(let i=0;i<1650;i++) {
    const x=rnd(), spread=rnd()-.5;
    const y=(.91-.92*x+.055*Math.sin(x*11)+spread*(.15+rnd()*.55))*h;
    const r=(.016+.13*rnd()**3)*h;
    halo(ctx,x*w,y,r,x<.4?'#593d76':x<.78?'#1c4679':'#563966',.012+.019*rnd());
  }
  for(let i=0;i<Math.min(14000,w*10);i++) {
    const x=rnd(), dense=i%3===0;
    const y=dense?.91-.92*x+.06*Math.sin(x*11)+(rnd()-.5)*.52*rnd():rnd();
    const r=.28+1.3*Math.pow(rnd(),9);
    ctx.globalAlpha=(.1+.75*rnd()**2)*(dense?.51:1);
    ctx.fillStyle=rnd()<.27?'#ffd4a1':'#c7e3ff';
    ctx.fillRect(x*w,y*h,r,r);
    if (r>1.5 && rnd()<.32) {
      halo(ctx,x*w,y*h,6,'#668fcc',.43);
      ctx.fillRect(x*w-2.5,y*h,6,.55);
      ctx.fillRect(x*w,y*h-2.5,.55,6);
    }
  }
  ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
}

// Angled orbits pass through these initial label positions. Smaller worlds
// occupy the same orbital planes, with room reserved for readable labels.
function layout(w,h) {
  const rnd = randomStream(910);
  const narrow = w<660;
  const cx=w*.5, cy=h*(narrow ? .524 : .49);
  const r=Math.min(w*(narrow?.19:.164), h*.239);
  const spots = [{x:cx,y:cy,r}];
  const paths = [], exclusion=[];
  const squeeze = (narrow?.64:.61)*h/w, tilt = -.27*h/w;
  const anchors = narrow ? [[.16,.38,.235],[.81,.25,.21],[.84,.69,.235],[.21,.77,.19]]
    : [[.192,.392,.265],[.742,.179,.232],[.836,.55,.238],[.205,.739,.222],[.479,.104,.156],[.699,.807,.175]];
  const at = (a,t) => ({x:cx+a*Math.cos(t), y:cy+a*(squeeze*Math.sin(t)+tilt*Math.cos(t)),a,t});
  for(const [x,y,s] of anchors) {
    const dx = x*w-cx, dy=(y*h-cy-tilt*dx)/squeeze;
    const a = Math.hypot(dx,dy);
    paths.push(a);
    const p = at(a,Math.atan2(dy,dx));
    const radius = r*s;
    spots.push({...p,r:radius});
    exclusion.push([p.x,p.y+radius+22, narrow?38:50]);
  }
  paths.push(w*.298,w*.415,w*.54,w*.65,w*.76,w*.89);
  const labelCount = spots.length;
  for(let attempt=0;spots.length<100 && attempt<9000;attempt++){
    const a=paths[Math.floor(rnd()*paths.length)];
    const t=TAU*rnd(), p=at(a,t);
    const radius=(1.9+Math.pow(rnd(),3)*Math.min(12,w*.012));
    if(p.x<0 || p.x>w || p.y<0 || p.y>h)continue;
    if(p.x<Math.max(w*.32,270) && p.y<Math.min(150,h*.25))continue;
    if(p.y>h-73 && p.x<306 && w>660)continue;
    if(Math.hypot(p.x-cx,p.y-cy)<r*1.24)continue;
    if(Math.abs(p.x-cx)<82 && p.y>cy && p.y<cy+r+83)continue;
    if(exclusion.some(([x,y,d])=>Math.abs(x-p.x)<d && Math.abs(y-p.y)<30))continue;
    if(spots.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<(o.r+radius+Math.min(w*.015,13))))continue;
    spots.push({...p,r:radius});
  }
  while(spots.length<100) spots.push({...at(w*.72,rnd()*TAU),r:3.5});
  return {spots,paths,at,labelCount};
}

export function makeOrbit(container, onSelect, onBackend) {
  const bg=make('canvas','layer stars',container);
  const orbits=make('canvas','layer orbits',container);
  const base=make('canvas','layer planets',container);
  const fx=make('canvas','layer trails',container);
  const gpu=make('canvas','layer planets',container);
  const labels=make('div','layer labels',container);
  const hover=make('div','hover-name',container);
  hover.hidden=true;
  const atlas=makeAtlas();
  let width=0,height=0,dpr=1,angle=0,zoom=1,epoch=0,points=[],config,order,selected,renderer;
  let last=0,frame=0,enabled=true,dirty=true,drag,hovered,year=50;
  let orbitsDirty=true,pathsCache=[],motionTime=0;
  const cache = new Map();

  function resize(){
    const w=container.clientWidth,h=container.clientHeight;
    if(!w || !h || (w===width && h===height))return;
    width=w; height=h; dpr=Math.min(devicePixelRatio,2);
    for(const c of [bg,orbits,base,fx]) {
      c.width=w*dpr; c.height=h*dpr;
      c.getContext('2d').scale(dpr,dpr);
    }
    renderer?.resize(w,h,dpr);
    sky(bg.getContext('2d'),w,h);
    arrange();
  }
  function arrange() {
    if(!width) return;
    config=layout(width,height);
    rebuild();
  }

  function rebuild(){
    if(!config || !order)return;
    const list=[selected, ...order.filter(w=>w.id!==selected.id)];
    points=list.map((world,i)=>{
      const initial=config.spots[i];
      const pos=i===0 ? initial : config.at(initial.a*zoom,initial.t+angle);
      const p={...pos,r:initial.r*zoom};
      return {...p,...world,color:hue(world),turn:((world.id*137)%100)/100,
        lights:.22+.78*(year/50),r:p.r*(i>0&&i<config.labelCount ? .72+.28*Math.min(1,world.votes/300e6) : 1)};
    });
    labels.replaceChildren();
    points.slice(0,config.labelCount).forEach((p,i)=>{
      if(i && (p.x<38 || p.x>width-40 || p.y+p.r+52>height || p.y<10 ||
        Math.hypot(p.x-points[0].x,p.y-points[0].y)<points[0].r+p.r+10 ||
        p.x<235 && p.y<Math.min(130,height*.25)))return;
      const tag=make('button','map-name'+(!i?' focus':''),labels);
      tag.style.left=p.x+'px';tag.style.top=(p.y+p.r+(i?8:16))+'px';
      tag.style.setProperty('--hue',p.color);
      tag.innerHTML='<span>'+p.name+'</span><b>'+p.percent+'</b>';
      tag.ariaLabel='Inspect '+p.name+', '+p.percent+' of votes';
      tag.onclick=()=>onSelect(p.id);
    });
    epoch++; dirty=orbitsDirty=true;
    hover.hidden=true;
    wake();
  }

  function drawPaths() {
    const ctx=orbits.getContext('2d');
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    pathsCache=[];
    const rnd=randomStream(211);
    config.paths.forEach((radius,i)=>{
      const a=radius*zoom;
      ctx.beginPath();
      const hot=i%3===1, color=hot?'#fcb36a':'#6eabdd';
      for(let j=0;j<=300;j++) {
        const {x,y}=config.at(a,TAU*j/300);
        ctx.lineTo(x,y);
      }
      ctx.strokeStyle=hot?'#ecb87750':'#769ed240';
      ctx.lineWidth=.8;ctx.stroke();
      for(let k=0;k<440;k++) {
        const t=TAU*rnd(),p=config.at(a+(rnd()-.5)*(3+rnd()*14),t);
        ctx.globalAlpha=.11+.6*rnd()**2;ctx.fillStyle=color;
        ctx.fillRect(p.x,p.y,rnd()*1.7+.28,.84);
        if(k<13)pathsCache.push({a,t,color,rate:(.05+.15*rnd())*(i%2?1:-1)});
      }
      ctx.globalAlpha=1;
    });
    for (const {x,y,r,color} of points) {
      halo(ctx,x,y,2.15*r,color,.24);
      halo(ctx,x,y,1.33*r,color,.34);
    }
    const {x,y,r}=points[0];
    ctx.beginPath();ctx.arc(x,y,r+7,0,TAU);
    ctx.strokeStyle='#f3d39999';ctx.lineWidth=.82;ctx.stroke();
    for(let i=0;i<4;i++){
      const t=i*Math.PI/2;
      ctx.beginPath();ctx.arc(x+Math.cos(t)*(r+7),y+Math.sin(t)*(r+7),2.25,0,TAU);
      ctx.fillStyle='#ffda92';ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';
  }
  function drawSoftware(){
    const ctx=base.getContext('2d');
    ctx.clearRect(0,0,width,height);
    for (let i=points.length-1;i>=0;i--) {
      const p=points[i], size=i===0?Math.min(720,Math.ceil(p.r*2*dpr)):i<7?144:48;
      const key=[p.id,size].join('.');
      if(!cache.has(key)){
        if(cache.size>140)cache.delete(cache.keys().next().value);
        if(i===0 && cache.has('focus'))cache.delete(cache.get('focus'));
        if(i===0)cache.set('focus',key);
        cache.set(key,renderDisc(atlas,p.color,size,p.turn));
      }
      ctx.drawImage(cache.get(key),p.x-p.r,p.y-p.r,2*p.r,2*p.r);
    }
  }
  // During playback each leading world receives streams of ballots. Their
  // density follows vote share, with a cap for concentrated elections.
  function drawVotes(ctx){
    if(!voting || reduced.matches)return;
    for(const p of points.slice(0,config.labelCount)){
      const count=Math.min(240,Math.round(p.votes/5e6));
      ctx.fillStyle='#ffe0a6';
      for(let i=0;i<count;i++){
        const t=(motionTime*.7+i*.618)%1;
        const a=i*2.39+1.2*t, d=p.r+(.5+p.r*.003)*120*(1-t);
        ctx.globalAlpha=Math.sin(t*Math.PI)*.97;
        ctx.fillRect(p.x+d*Math.cos(a),p.y+d*Math.sin(a),1.9,1.9);
      }
    }
    ctx.globalAlpha=1;
  }
  let voting=false;
  function draw(time) {
    frame=0;
    if(!enabled || !points.length || document.hidden)return;
    const motion=!reduced.matches;
    if(motion)wake();
    if(!dirty && time-last<32)return;
    motionTime+=motion?Math.min(.1,(time-last)/1000):0;
    last=time;
    if(orbitsDirty)drawPaths();
    const ctx=fx.getContext('2d');
    ctx.clearRect(0,0,width,height);
    for(const {a,t,color,rate} of pathsCache){
      const phase=t+motionTime*rate;
      const p=config.at(a,phase), q=config.at(a,phase-rate*.17);
      ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(p.x,p.y);
      ctx.strokeStyle=color+'68';ctx.lineWidth=1.1;ctx.stroke();
      halo(ctx,p.x,p.y,5,color,.62);
      ctx.fillStyle='#fbf8e9';ctx.fillRect(p.x-.75,p.y-.75,1.5,1.5);
    }
    drawVotes(ctx);
    if(renderer){
      try {
        renderer.draw(points,motionTime,epoch);
        base.hidden=true;
      } catch {
        renderer=null;gpu.hidden=true;base.hidden=false;dirty=true;
        onBackend('Canvas 2D');
      }
    }
    if(!renderer && dirty)drawSoftware();
    dirty=orbitsDirty=false;
  }
  function wake(){ if(!frame && enabled)frame=requestAnimationFrame(draw); }
  function hit(e) {
    const b=container.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    let best,dist=Infinity;
    for(const p of points){
      const d=Math.hypot(x-p.x,y-p.y);
      if(d<Math.max(p.r+4,11)&&d<dist){best=p;dist=d;}
    }
    return best;
  }
  container.onpointerdown=e=>{
    if(e.target.closest('button')||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,start:angle,id:e.pointerId};
    container.setPointerCapture(e.pointerId);
  };
  container.onpointermove=e=>{
    if(drag){
      if(Math.abs(e.clientX-drag.x)>4){
        drag.moved=true;
        angle=drag.start+3.7*(e.clientX-drag.x)/width;
        rebuild();
      }
      return;
    }
    hovered=hit(e);
    container.style.cursor=hovered?'pointer':'grab';
    hover.hidden=!hovered||points.indexOf(hovered)<config.labelCount;
    if(!hover.hidden){
      hover.textContent=hovered.name+' · '+hovered.percent;
      hover.style.left=Math.max(76,Math.min(width-76,hovered.x))+'px';
      hover.style.top=Math.max(4,hovered.y-hovered.r-40)+'px';
    }
  };
  container.onpointerleave=()=>hover.hidden=true;
  container.onpointerup=e=>{
    if(drag&&!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7){
      const p=hit(e);if(p)onSelect(p.id);
    }
    drag=null;
  };
  container.onpointercancel=()=>drag=null;
  new ResizeObserver(resize).observe(container);
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',wake);
  resize();
  import('./gpu.js').then(m=>m.makeRenderer(gpu,atlas,100)).then(r=>{
    r.resize(width,height,dpr);
    renderer=r;dirty=true;onBackend(r.backend);wake();
  }).catch(()=>{gpu.hidden=true;onBackend('Canvas 2D');});
  return {
    voting(value) {voting=value;dirty=true;wake();},
    update(ranked,world,y) {order=ranked;selected=world;year=y;rebuild();},
    zoom(v) {
      if(!v){zoom=1;angle=0;}
      else zoom=Math.max(.7,Math.min(1.55,zoom+v));
      rebuild();return zoom;
    },
    show(state){enabled=state;if(state){dirty=true;wake();}}
  };
}
