'use strict';
const $=id=>document.getElementById(id);
const canvas=$('water'),ctx=canvas.getContext('2d'),app=$('experience');
const audioBed=new WaterAmbience();
const embedded=window.self!==window.top;
app.classList.toggle('embedded',embedded);
// The published Helios build appends the delivery launcher to each page.
window.addEventListener('load',()=>{
  const launcher=$('idea-delivery-launcher');
  if(launcher&&!embedded){
    launcher.setAttribute('aria-label','View the Bill 9 delivery plan');
    app.querySelector('.tools').prepend(launcher);
  }
},{once:true});
let inView=true;
function syncPlayback(){
  audioBed.setPaused(paused||!inView||document.hidden);
  last=performance.now();
}
const pieces=[
  ['Fern',3,.255,0,225,.61,.035],
  ['Slate rock',1,.436,0,230,.42,-.062],
  ['Wild hosta',5,.718,0,192,.68,.022],
  ['River boulder',0,.328,1,284,.62,-.093],
  ['Mossy rock',2,.644,1,245,.68,.064]
];
// Sampling a silhouette once also keeps the moving collision boundary
// aligned with the real upper contour of each of the stones.
function element(values,id){
  const [name,slot,u,lane,w0,ratio,split]=values;
  const art=surface(512,512,true),plant=slot>2;
  const [left,top,sw,sh]=[[15,73,484,388],[515,155,501,273],[1027,68,500,392],[4,536,500,444],[517,546,498,456],[1035,524,494,460]][slot];
  art.drawImage($('objects'),left,top,sw,sh,0,0,512,512);
  const data=art.getImageData(0,0,512,512).data;
  const profile=new Float32Array(256).fill(1);
  for(let x=0;x<256;x++){
    for(let y=0;y<512;y++){
      if(data[(y*512+x*2)*4+3]>(plant?202:145)){
        // The outermost leaf tips are permeable, the dense rosette and
        // root mass intercept the incoming column.
        if(plant&&(y<70||Math.abs(x-128)>110||y<260&&Math.abs(x-128)>65))continue;
        profile[x]=y/512;break;
      }
    }
  }
  const btn=document.createElement('button');
  btn.className='handle';btn.type='button';
  btn.setAttribute('aria-describedby','help');
  $('targets').append(btn);
  return {id,name,slot,art:art.canvas,btn,profile,u,lane,w0,ratio,split,plant,contacts:[]};
}
let sim,items=[],W=1672,span=1672,time=0,paused=false,drag=null,dirty=true;
let last=0,idleTimer,toastTimer,fullscreenFallback=false;
function msg(text){
  clearTimeout(toastTimer);$('caption').textContent=text;$('caption').classList.add('show');
  toastTimer=setTimeout(()=>$('caption').classList.remove('show'),1600);
}
function position(o){
  o.cx=W*o.u;
  o.base=o.lane===0?598:805;
  o.btn.style.left=o.u*100+'%';
  o.btn.style.top=(o.base-o.h*(o.plant?.42:.47)+(o.lane===1?o.h*.07-4:0))*100/941+'%';
  o.btn.style.setProperty('--w',o.w/W*90+'%');
  o.btn.style.setProperty('--h',o.h/941*83+'%');
  o.btn.style.zIndex=o===drag?.item?'9':o.lane+1;
  o.btn.setAttribute('aria-label',o.name+', '+(o.lane===0?'upper ledge':'pool')+', '+Math.round(o.u*100)+'% across');
}
function resize(){
  const aspect=app.clientWidth/app.clientHeight;
  W=Math.round(clip(aspect*941,619,1672)/2)*2;
  span=clip(aspect*941,1220,1672);
  const size=clip(W/1610,.42,1.04);
  const frame=$('gorge');frame.style.width=100*span/W+'%';
  frame.style.left=50-50*span/W+'%';
  canvas.width=W;canvas.height=941;
  sim.resize(W);
  for(const o of items){
    o.w=o.w0*size*clip(1+(1060-W)*.00052,1,1.23);
    o.h=o.w*o.ratio*clip(aspect*941/W,.869,1.18)*clip(1+(1672-W)*.00025,1,1.11);
    position(o);
  }
  for(const o of items)move(o,o.u,o.lane);
  dirty=true;
}
function draw(){sim.draw(ctx,items,time);dirty=false;}
function update(now){
  if(inView&&!document.hidden){
    if(!paused){
      time+=clip((now-last)*.001,0,.06);
      draw();
    }else if(dirty)draw();
  }
  last=now;
  requestAnimationFrame(update);
}
// Find the closest free spot on a shelf. If a new boulder needs more room,
// let its neighbours slide just far enough to clear the incoming object.
function move(o,candidate,lane){
  const others=items.filter(p=>p!==o&&p.lane===lane).sort((a,b)=>a.u-b.u);
  const edge=a=>Math.max(.115,.035+a.w*.5/W);
  const gap=(a,b)=>(a.w+b.w)/W*((a.plant||b.plant)?.387:.443);
  let best=null;
  for(let i=0;i<=others.length;i++){
    const order=others.slice();
    order.splice(i,0,o);
    const hi=order.length-1, xs=order.map(p=>p.u);
    let l=edge(order[0]),r=1-edge(order[hi]);
    for(let j=0;j<i;j++)l+=gap(order[j],order[j+1]);
    for(let j=hi;j>i;j--)r-=gap(order[j],order[j-1]);
    if(l>r)continue;
    xs[i]=clip(candidate,l,r);
    for(let j=i-1;j>=0;j--)xs[j]=Math.min(xs[j],xs[j+1]-gap(order[j],order[j+1]));
    for(let j=i+1;j<=hi;j++)xs[j]=Math.max(xs[j],xs[j-1]+gap(order[j],order[j-1]));
    const score=xs.reduce((sum,x,j)=>sum+(j===i?(candidate-x)**2:.68*(x-order[j].u)**2),0);
    if(!best||score<best.score)best={score,order,xs};
  }
  if(!best)return false;
  o.lane=lane;
  best.order.forEach((p,j)=>{
    if(p===o||p.u!==best.xs[j]){p.u=best.xs[j];position(p);}
  });
  dirty=true;
  return true;
}
function connect(o){
  const button=o.btn;
  button.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    e.preventDefault();button.setPointerCapture(e.pointerId);
    drag={item:o,pointer:e.pointerId,dx:o.u-e.clientX/app.clientWidth,startX:e.clientX,startY:e.clientY,base:o.base,moved:false};
    button.classList.add('drag');app.classList.add('dragging');
    button.style.zIndex='9';wake();
  });
  button.addEventListener('pointermove',e=>{
    if(drag?.pointer!==e.pointerId||drag?.item!==o)return;
    const delta=(e.clientY-drag.startY)/app.clientHeight*941;
    const lane=drag.base+delta>(o.lane===0?705:690)?1:0;
    const u=e.clientX/app.clientWidth+drag.dx;
    if(Math.abs(delta)>5||Math.abs(e.clientX-drag.startX)>3)drag.moved=true;
    if(!move(o,u,lane))move(o,u,o.lane);
  });
  function release(e){
    if(drag?.pointer!==e.pointerId)return;
    if(!drag.moved)msg('Drag across or between ledges');
    if(o.lane===1)sim.ring(o.cx,o.base,time);
    button.classList.remove('drag');app.classList.remove('dragging');
    drag=null;button.style.zIndex=o.lane+1;wake();
  }
  button.addEventListener('lostpointercapture',release);
  button.addEventListener('pointercancel',release);
  button.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const delta=e.shiftKey?.06:.017;
    if(e.key==='ArrowLeft')move(o,o.u-delta,o.lane);
    if(e.key==='ArrowRight')move(o,o.u+delta,o.lane);
    if(e.key==='ArrowUp')move(o,o.u,0);
    if(e.key==='ArrowDown')move(o,o.u,1);
  });
}
function setButton(btn,on,label,key){
  btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',label);btn.title=label+' ('+key+')';
}
function playback(){
  paused=!paused;
  syncPlayback();
  setButton($('play'),paused,paused?'Play waterfall':'Pause waterfall','Space');
}
function flow(immediate=false){
  const value=$('flow').value;
  $('flow').style.setProperty('--fill',value+'%');$('value').textContent=value+'%';
  $('flow').setAttribute('aria-valuetext',value+' percent');
  sim.setRate(+value/100,time,immediate||paused);audioBed.setFlow(+value/100);
  dirty=true;
}
function reset(){
  items.forEach((o,i)=>{o.u=pieces[i][2];o.lane=pieces[i][3];});
  sim.rings.length=0;$('flow').value='65';flow(true);resize();
  if(paused)playback();
  msg('Garden reset');
}
async function sound(){
  if($('sound').disabled)return;
  $('sound').disabled=true;
  try{
    const enabled=await audioBed.setEnabled(!audioBed.enabled);
    setButton($('sound'),enabled,enabled?'Mute water sound':'Enable water sound','M');
    if(enabled&&paused)msg('Sound will play when the water resumes');
  }catch(e){msg('Water sound unavailable in this browser');}
  finally{$('sound').disabled=false;}
}
function wake(){
  app.classList.remove('idle');clearTimeout(idleTimer);
  if(app.classList.contains('immersive'))idleTimer=setTimeout(()=>{
    if(!drag&&!document.querySelector('button:focus-visible,input:focus-visible'))app.classList.add('idle');
  },2300);
}
function fullscreen(){
  const on=!!(document.fullscreenElement||fullscreenFallback);
  app.classList.toggle('immersive',on);
  setButton($('expand'),on,on?'Exit fullscreen':'Enter fullscreen','F');
  wake();
}
async function expand(){
  if(fullscreenFallback)fullscreenFallback=false;
  else if(document.fullscreenElement)await document.exitFullscreen();
  else{
    try{await document.documentElement.requestFullscreen({navigationUI:'hide'});}
    catch(e){fullscreenFallback=true;}
  }
  fullscreen();
}
async function init(){
  await Promise.all([$('objects').decode(),$('gorge').decode()]);
  sim=new Waterfall();items=pieces.map(element);items.forEach(connect);
  resize();flow(true);draw();last=performance.now();requestAnimationFrame(update);
  window.addEventListener('resize',resize);
  $('flow').addEventListener('input',()=>flow());
  $('reset').onclick=reset;$('play').onclick=playback;$('sound').onclick=sound;$('expand').onclick=expand;
  document.addEventListener('fullscreenchange',fullscreen);
  document.addEventListener('visibilitychange',syncPlayback);
  if(embedded&&'IntersectionObserver' in window){
    const observer=new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(app);
  }
  document.body.dataset.waterfallReady='true';
  app.addEventListener('pointermove',wake);
  app.addEventListener('pointerdown',e=>{
    wake();
    if(e.target.closest('button,.console,.tools'))return;
    const y=e.clientY/app.clientHeight*941;
    if(y>777)sim.ring(e.clientX*W/app.clientWidth,y,time);
  });
  window.addEventListener('keydown',e=>{
    wake();
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(e.key==='Escape'&&fullscreenFallback)expand();
    if(e.code==='Space'&&!e.target.closest('.console button,.tools button')){e.preventDefault();playback();}
    if(e.key.toLowerCase()==='m')sound();
    if(e.key.toLowerCase()==='r')reset();
    if(e.key.toLowerCase()==='f')expand();
  });
}
init().catch(e=>{console.error(e);msg('Unable to load the garden. Reload to try again.');});
