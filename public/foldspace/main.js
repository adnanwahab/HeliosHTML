import * as T from './vendor/three.module.min.js';
import {world,ease} from './world.js';
import {createGates} from './mirrors.js';

const el=id=>document.getElementById(id), canvas=el('view'), body=document.body;
const chapters=[...document.querySelectorAll('.chapter')];
const range=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a*(1-k)+b*k;
const span=18,duration=54,stamp=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
const embedded=new URLSearchParams(location.search).get('embed')==='1';
document.body.classList.toggle('embedded',embedded);
let inView=!embedded;
let renderer,update,gates;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,780),focus=new T.Vector3();
let time=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1,chapter=-1;
let dragX=0,dragY=0,zoom=1,dirty=true,busy=false,last=0,pixelRatio=1;
let performanceSum=0,samples=0;
const choice=[.5,1,1.5,2,.25];
function draw(t,aspect,thumb=false){
 const part=Math.min(2,Math.floor(t/span)),s=t-part*span,f=s/span;
 const narrow=ease((1.38-aspect)/.89);
 let fold,head,build=1,roll,fov;
 if(part===0){
   // Start mid-bend, let the harbor open to the sky, then carry the train over the city.
   const opening=ease((s-.8)/5.5),closing=ease((s-6.3)/7),lift=ease((s-7)/10);
   fold=.994-.268*opening+.274*closing;
   head=26+6.85*s;
   const arc=f*Math.PI;
   camera.position.set(-11+16*Math.sin(arc),19+8*lift+5*Math.sin(arc),54.5+4*Math.sin(arc)+narrow*26);
   focus.set(1+10*Math.sin(arc)-lift*2+narrow*(9+13*Math.sin(arc)-lift*7),23.4+17*lift+3*Math.sin(arc),-9);
   roll=-.075+.143*f-.075*Math.sin(arc);
   fov=63.5+1.8*Math.sin(arc)+narrow*13;
 }else if(part===1){
   const sweep=ease(s/13),go=ease((s-9)/9),rise=ease((s-11.6)/6.4);
   fold=.47+.5*ease((s-6)/11);
   head=-48+s*4.75;
   build=ease((s-.15)/8.35);
   camera.position.set(10-21*sweep+go*26,5.8+3.7*Math.sin(f*Math.PI)+8*rise,27-11*sweep+go*10+narrow*14);
   focus.set(-9+14*sweep+go*20,6.4+1.45*sweep+11*rise,0);
   roll=.045-.086*go;
   fov=61+6*(1-sweep)+narrow*14;
 }else{
   const approach=ease(s/10),fly=ease((s-7.2)/12.2);
   const c=Math.sin(f*Math.PI);
   fold=.953+.047*c;
   head=-45+s*6.5;
   camera.position.set(-4.8*(1-approach)+.95*Math.sin(.68*s),12.4+Math.sin(s*.53)*1.47,44-11*approach-81*fly+narrow*9*(1-fly));
   focus.set(.33*Math.sin(.42*s),12.8+1.2*Math.sin(s*.44),9-102*fly);
   roll=-.09+.28*c+fly*1.3;
   fov=60+9*c+narrow*20;
 }
 camera.aspect=aspect;camera.fov=fov;camera.zoom=thumb?1:zoom;
 camera.updateProjectionMatrix();
 camera.lookAt(focus);
 camera.rotateZ(roll);
 if(!thumb){camera.rotateY(dragX);camera.rotateX(dragY)}
 update(t,fold,head,build);
 gates(part===2?s:-1,camera);
 renderer.render(scene,camera);
}
function redrawPreview(){
 renderer.setSize(320,180,false);
 for(let i=0;i<chapters.length;i++){
   draw(i*span+[.92,11.55,3.67][i],16/9,true);
   const preview=chapters[i].querySelector('canvas');
   preview.getContext('2d').drawImage(canvas,0,0,320,180);
 }
}
function resize(){
 renderer.setPixelRatio(pixelRatio);
 renderer.setSize(innerWidth,innerHeight,false);
 dirty=true
}
function center(){
 zoom=1;dragX=dragY=0;dirty=true;
 el('tip').hidden=false;el('reset').hidden=true;
}
function manual(){
 dirty=true;el('tip').hidden=true;el('reset').hidden=false
}
function current(){
 const next=Math.min(2,Math.floor(time/span));
 if(chapter!==next){
   chapter=next;
   center();
   el('title').textContent=chapters[next].textContent;
   el('sceneNo').textContent='0'+(next+1);
   chapters.forEach((b,i)=>i===chapter?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
 }
 el('now').textContent=stamp(time);
 el('seek').value=time;
 el('seek').setAttribute('aria-valuetext',stamp(time)+' of 0:54');
 el('timeline').style.setProperty('--pos',time/duration*100+'%')
}
function jump(i){
 time=((i+3)%3)*span;
 center();current();dirty=true;last=performance.now()
}
function play(state){
 playing=state;
 if(time===duration&&state)jump(0);
 el('play').setAttribute('aria-label',state?'Pause':'Play');
 el('play').title=state?'Pause (Space)':'Play (Space)';
 el('play').querySelector('path').setAttribute('d',state?'M6.4 5.4h3.7v13.2H6.4zm7.5 0h3.7v13.2h-3.7z':'M7 4.4 20 12 7 19.6z');
 last=performance.now();
}
function tick(v){
 const dt=Math.max(0,(v-last)/1000);last=v;
 if(playing&&inView&&!busy&&!document.hidden){
   time=(time+Math.min(dt,.55)*speed)%duration;
   dirty=true;
   if(dt>0){
     performanceSum+=dt;samples++;
     if(samples===35){
       let avg=performanceSum/samples;
       if(avg>.053&&pixelRatio>.8){pixelRatio=Math.max(.78,pixelRatio*.82);resize()}
       samples=0;performanceSum=0;
     }
   }
 }
 if(dirty){
   current();draw(time,innerWidth/innerHeight);dirty=false;
 }
 requestAnimationFrame(tick);
}
function toggleUI(){
 const hidden=body.classList.toggle('no-ui');
 el('reveal').hidden=!hidden;
 document.querySelectorAll('.chrome').forEach(n=>n.inert=hidden)
}
async function full(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  else toggleUI()
 }catch{toggleUI()}
}
function toggleInfo(){
 if(el('info').open){el('info').close();return}
 busy=true;el('info').showModal();
}
function events(){
 el('prev').onclick=()=>jump(chapter-1);
 el('next').onclick=()=>jump(chapter+1);
 el('play').onclick=()=>play(!playing);
 el('reset').onclick=center;
 el('hide').onclick=el('reveal').onclick=toggleUI;
 el('help').onclick=el('close').onclick=toggleInfo;
 el('info').addEventListener('close',()=>{last=performance.now();busy=false});
 el('info').addEventListener('click',e=>{if(e.target===el('info')){
   let b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)toggleInfo()
 }});
 el('full').onclick=full;
 if(!document.fullscreenEnabled)el('full').hidden=true;
 document.addEventListener('fullscreenchange',()=>{
   const large=!!document.fullscreenElement;
   el('full').title=large?'Exit fullscreen (F)':'Fullscreen (F)';
   el('full').setAttribute('aria-label',large?'Exit fullscreen':'Fullscreen');
   el('full').querySelector('path').setAttribute('d',large?'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
 });
 chapters.forEach((b,i)=>b.onclick=()=>jump(i));
 el('speed').onclick=()=>{
   speed=choice[(choice.indexOf(speed)+1)%choice.length];
   el('speed').textContent=speed+'×';
   el('speed').setAttribute('aria-label','Playback speed, '+speed+' times')
 };
 const seek=el('seek');
 seek.addEventListener('pointerdown',e=>{seek.setPointerCapture(e.pointerId);busy=true});
 const endSeek=()=>{busy=false;last=performance.now()};
 seek.addEventListener('lostpointercapture',endSeek);
 seek.addEventListener('input',()=>{time=+seek.value;dirty=true;current()});
 seek.addEventListener('pointermove',e=>{
   const rect=seek.getBoundingClientRect(),p=range((e.clientX-rect.x)/rect.width,0,1);
   el('hoverTime').textContent=stamp(p*duration);el('hoverTime').style.left=p*100+'%'
 });
 document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard'));
 document.addEventListener('keydown',e=>{
   if(e.key==='Tab')document.body.classList.add('keyboard');
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   if(el('info').open){if(e.key==='i')toggleInfo();return}
   if(e.key===' '&&e.target.tagName==='BUTTON'&&document.body.classList.contains('keyboard'))return;
   switch(e.key.toLowerCase()){
    case ' ':play(!playing);break;
    case 'f':full();break;
    case 'r':center();break;
    case 'i':toggleInfo();break;
    case 'h':toggleUI();break;
    case '1':case '2':case '3':jump(+e.key-1);break;
    case 'arrowright':case 'arrowleft':time=range(time+(e.key==='ArrowRight'?1:-1),0,duration);dirty=true;break;
    default:return;
   }
   e.preventDefault()
 });
 const pointers=new Map();
 function gap(){let [p,q]=[...pointers.values()];return Math.hypot(p.x-q.x,p.y-q.y)}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})});
 canvas.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId))return;
   const prev=pointers.get(e.pointerId),d=pointers.size===2?gap():0;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pointers.size===1){
     dragX=range(dragX+(e.clientX-prev.x)*.0037/zoom,-1.17,1.17);
     dragY=range(dragY+(e.clientY-prev.y)*.0037/zoom,-.77,.95)
   }else if(d>0)zoom=range(zoom*gap()/d,.69,2.85);
   manual()
 });
 canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
 canvas.addEventListener('dblclick',center);
 if(!embedded)canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=range(zoom*Math.exp(-e.deltaY*.0012),.69,2.85);manual()},{passive:false});
 addEventListener('resize',resize);
 document.addEventListener('visibilitychange',()=>last=performance.now())
}
async function start(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 pixelRatio=Math.min(devicePixelRatio,1.7,Math.sqrt(3100000/(innerWidth*innerHeight)));
 update=await world(scene,renderer);
 gates=createGates(scene,renderer);
 if(!embedded)redrawPreview();
 resize();events();current();play(playing);
 draw(0,innerWidth/innerHeight);
 el('loading').classList.add('done');el('loading').setAttribute('aria-hidden','true');
 last=performance.now();requestAnimationFrame(tick);
}
const boot=()=>start().catch(error=>{
 console.error(error);
 document.querySelector('.loader').remove();
 document.querySelector('.loadStatus').textContent='Foldspace needs WebGL 2. Enable graphics acceleration in your browser and reload to try again.'
});

// Scrolling through the other bills should not initialize or keep rendering a 3D scene.
if(embedded && 'IntersectionObserver' in window){
  let started=false;
  const visibility=new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    last=performance.now();
    if(inView&&!started){started=true;boot()}
  });
  visibility.observe(el('experience'));
}else{
  inView=true;
  boot();
}
