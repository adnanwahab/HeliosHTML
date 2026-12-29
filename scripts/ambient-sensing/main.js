import {traceRoom} from './acoustics.js';
import {createChart} from './chart.js';
import {buildRoom} from './room.js';

const $=id=>document.getElementById(id);
const icons={
 info:'M12 11v5m0-9v.5M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 speaker:'M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 muted:'M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6',
 mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6',
 cube:'M12 2 3 7v10l9 5 9-5V7zM3.5 7 12 12l8.5-5M12 12v9.5',
 plan:'M3 3h18v18H3zM3 12h6m5 0h7M9 12V3m6 9v4m0 4v1',
 focus:'M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 orbit:'M20 14c1-1 2-2 2-3.4C22 8 17 6 12 6S2 8.3 2 11s5.1 5 10 5h4m-3-3 3 3-3 3M8 8q-.8 5.5 1.2 10m6.6-7c0-3-1-8-4-8a2 2 0 0 0-2 1',
 waves:'M2 10v4M6 6v12M10 3v18M14 7v10M18 5v14M22 10v4',
 pause:'M7 5h2.5v14H7zM14.5 5H17v14h-2.5z',play:'M7 4 20 12 7 20z',
 loop:'M17 2.8 21 7l-4 4M21 7H7a4 4 0 0 0-4 4v1M7 21l-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-1',
 down:'m6 9 6 6 6-6',
 sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 reset:'M3.5 4v6h6m-5.9-.2a8.5 8.5 0 1 1 .6 6',
 layers:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 activity:'M1 12h5l3-9 5 18 3-9h6',
 path:'M5 18 10 5l4 14 5-13M5 18h.1M3 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 shell:'M5 6a9 9 0 0 0 0 12m3-9a5 5 0 0 0 0 6m8 0a5 5 0 0 0 0-6m3 9a9 9 0 0 0 0-12M12 11v2',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 radar:'M21 12a9 9 0 1 1-7-8.8M17 12a5 5 0 1 1-5-5M12 12l9-9m-10 9a1 1 0 1 0 2 0 1 1 0 0 0-2 0',
 x:'m5 5 14 14M5 19 19 5'
};
function icon(el,name){
 el.querySelector('svg')?.remove();
 el.insertAdjacentHTML('afterbegin','<svg class="svg-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'" '+(name==='pause'||name==='play'?'fill="currentColor" stroke-width="1"':'')+'/></svg>');
}
document.querySelectorAll('[data-i]').forEach(e=>icon(e,e.dataset.i));
$('sun').innerHTML=Array.from({length:24},(_,i)=>'<path d="M20 2L20 11" stroke="currentColor" stroke-linecap="round" stroke-width="2.15" transform="rotate('+i*15+' 20 20)"/>').join('');
const embedded=new URLSearchParams(location.search).get('embed')==='1';
let inView=true;
if(embedded){
 document.documentElement.classList.add('embed');
 const expand=document.createElement('a');
 expand.className='open-lab';expand.textContent='Open lab';
 expand.href=location.pathname;expand.target='_top';
 icon(expand,'focus');document.querySelector('header').append(expand);
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting}).observe($('room'));
 }
}
const defaults=()=>({source:[2.05,1.6,4.05],sensor:[8.13,1.32,2.72],size:[10,4,7],absorption:.12,order:3,rays:true,hits:true,waves:true});
const state=defaults();
let current=9,duration=80,paths=[],running=!matchMedia('(prefers-reduced-motion: reduce)').matches,loop=true,playingAudio=false,previous=performance.now(),ctx,voice,toastTimer;
function toast(message){
 clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('active');
 toastTimer=setTimeout(()=>$('toast').classList.remove('active'),2100);
}
function playSound(){
 if(!playingAudio||!ctx||ctx.state!=='running')return;
 // One short broadband tick for every modeled arrival. Bake the arrivals
 // into one mono buffer, so there is no scheduling drift between bounces.
 const rate=ctx.sampleRate,n=Math.ceil(rate*.007),wave=new Float32Array(n);
 let seed=7732;
 for(let i=0;i<n;i++){
  const t=i/rate;
  seed=seed*16807%2147483647;
  wave[i]=(.72*(seed/1073741824-1)+.28*Math.sin(2*Math.PI*860*t))*Math.exp(-790*t)*Math.min(1,t*9000);
 }
 const buffer=ctx.createBuffer(1,Math.ceil(rate*(duration/1000+.02)),rate);
 const signal=buffer.getChannelData(0);
 for(const path of paths){
  const offset=Math.round(path.time*rate/1000);
  for(let i=0;i<n;i++)signal[offset+i]+=wave[i]*path.amplitude;
 }
 const peak=signal.reduce((max,x)=>Math.max(max,Math.abs(x)),1);
 for(let i=0;i<signal.length;i++)signal[i]*=.38/peak;
 voice=ctx.createBufferSource();voice.buffer=buffer;voice.connect(ctx.destination);voice.start();
}
const chart=createChart($('chart'),{
 seek(ms){current=ms;setRun(false);paint()},
 inspect(p){room?.inspect(p)}
});
const room=buildRoom($('room'),[$('source'),$('sensor')],state,refresh,isTop=>{
 $('perspective').setAttribute('aria-pressed',!isTop);$('top').setAttribute('aria-pressed',isTop);
});
function refresh(){
 paths=traceRoom(state.source,state.sensor,state.size,state.order,state.absorption).filter(p=>p.amplitude>0);
 duration=Math.max(80,Math.ceil((paths.at(-1).time+.05)/20)*20);
 current=Math.min(current,duration);
 $('distance').textContent=paths[0].distance.toFixed(2)+' m';$('directTime').textContent=paths[0].time.toFixed(1)+' ms';
 $('echoTime').textContent=paths.length>1?paths[1].time.toFixed(1)+' ms':'None';
 room.setPaths(paths);chart.update(paths,duration);
 paint();
}
function paint(){
 room.render(current);chart.tick(current);
 const shown=current.toFixed(1)+' ms';
 if($('time').value!==shown)$('time').value=shown;
 let count=0;
 for(const path of paths){if(path.time>current)break;count++}
 const status=count+' / '+paths.length;
 if($('arrivals').textContent!==status)$('arrivals').textContent=status;
}
function setRun(value){
 running=value;previous=performance.now();
 $('running').textContent=value?'Running':'Paused';$('running').classList.toggle('paused',!value);
 icon($('play'),value?'pause':'play');
 $('play').setAttribute('aria-label',value?'Pause simulation':'Play simulation');
 $('play').title=(value?'Pause':'Play')+' simulation (Space)';
}
function emit(){
 current=0;setRun(true);paint();playSound();
}
function togglePlay(){
 if(!running&&current>=duration)emit();
 else setRun(!running);
}
function materialSwatch(){
 const c=document.createElement('canvas');c.width=c.height=56;
 const g=c.getContext('2d'),key=$('material').value;
 const colors={6:[88,157,175],12:[144,151,160],29:[166,109,58],56:[118,85,130],85:[77,88,103],custom:[61,142,131]};
 const rgb=colors[key];
 for(let x=0;x<56;x++)for(let y=0;y<56;y++){
  const noise=(Math.random()-.5)*57;
  let b=key==='12'?noise+11*Math.cos(x*.8)*Math.sin(y*.75):noise*.45;
  if(key==='29')b+=Math.sin(y+Math.sin(x*.08)*1.6)*20;
  if(key==='6')b+=Math.cos((x+y)*.2)*35;
  if(key==='56')b+=Math.cos(x*.58)*36;
  if(key==='85')b+=Math.cos(x*.6)*Math.sin(y*.6)*48;
  const rgbText=rgb.map(v=>Math.round(v+b+(.5-(x+y)/112)*39)).join(',');
  g.fillStyle='rgb('+rgbText+')';g.fillRect(x,y,1,1);
 }
 $('sample').style.backgroundImage='url('+c.toDataURL()+')';
}
function sliders(){
 for(const id of ['absorption','order']){
  const input=$(id);
  input.style.setProperty('--fill',input.value/input.max*100+'%');
 }
 $('absval').value=Math.round(state.absorption*100)+'%';$('ordval').value=String(state.order);
}
$('material').onchange=()=>{
 if($('material').value!=='custom'){
  state.absorption=Number($('material').value)/100;
  $('absorption').value=$('material').value;
 }
 sliders();materialSwatch();refresh();
};
$('absorption').oninput=e=>{
 state.absorption=Number(e.target.value)/100;
 if($('material').value!=='custom'){$('material').value='custom';materialSwatch()}
 sliders();refresh();
};
$('order').oninput=e=>{state.order=Number(e.target.value);sliders();refresh()};
for(const id of ['rays','waves','hits'])$(id).onchange=e=>{state[id]=e.target.checked;room.render(current,true)};
$('reset').onclick=()=>{
 Object.assign(state,defaults());
 $('absorption').value='12';$('material').value='12';$('order').value='3';$('speed').value='1';
 for(const id of ['rays','waves','hits'])$(id).checked=true;
 loop=true;$('loop').setAttribute('aria-pressed','true');
 room.view('3d');current=9;sliders();materialSwatch();refresh();toast('Room reset');
};
for(const id of ['perspective','top','center'])$(id).onclick=()=>room.view(id==='top'?'top':'3d');
$('play').onclick=togglePlay;
$('emit').onclick=emit;
$('loop').onclick=()=>{loop=!loop;$('loop').setAttribute('aria-pressed',loop);toast(loop?'Pulse repeats':'Stops after this pulse')};
$('audio').onclick=async()=>{
 try{
  if(!playingAudio){
   ctx??=new AudioContext();await ctx.resume();playingAudio=true;emit();
  }else{playingAudio=false;voice?.stop()}
  $('audio').setAttribute('aria-pressed',playingAudio);
  $('audio').querySelector('span').textContent=playingAudio?'Sound on':'Sound off';
  $('audio').title=playingAudio?'Mute simulated sound':'Hear simulated pulses and echoes';
  icon($('audio'),playingAudio?'speaker':'muted');
 }catch{playingAudio=false;toast('Audio unavailable in this browser')}
};
const dialog=document.querySelector('dialog');
let wasRunning=false;
$('help').onclick=()=>{wasRunning=running;setRun(false);dialog.showModal()};
$('close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{if(wasRunning)setRun(true)});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&!e.repeat&&!dialog.open&&!e.target.closest('input,select,button')&&!e.metaKey&&!e.ctrlKey){
  e.preventDefault();togglePlay();
 }
});
function animate(now){
 const dt=Math.min(120,now-previous);previous=now;
 if(running&&inView&&!document.hidden){
  current+=Math.max(0,dt)/70*Number($('speed').value);
  if(current>=duration){
   if(loop){current%=duration;playSound()}else{current=duration;setRun(false)}
  }
  paint();
 }else room.render(current);
 requestAnimationFrame(animate);
}
sliders();materialSwatch();refresh();setRun(running);
requestAnimationFrame(animate);
