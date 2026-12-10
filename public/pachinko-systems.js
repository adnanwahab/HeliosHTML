import {SYSTEMS,ROWS,parameters,createSimulation,injectToken,advance,tokenPosition} from './pachinko-systems-model.js';
const $=id=>document.getElementById(id),canvas=$('systems-board'),ctx=canvas.getContext('2d');
let model=createSimulation(),lens='ideas',running=false,last=0,accumulator=0,raf=0,disposed=false,wasRunning=false;
const inputs={rate:$('arrival-rate'),bias:$('routing-bias'),capacity:$('gate-capacity'),feedback:$('feedback-share')};
const settings=()=>parameters({rate:inputs.rate.value,bias:inputs.bias.value/100,capacity:inputs.capacity.value,feedback:inputs.feedback.value/100});
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
for(const[id,system]of Object.entries(SYSTEMS)){
  const option=make('option',system.title);option.value=id;$('system-preset').append(option);
  const button=make('button');button.type='button';button.dataset.systemLens=id;button.append(make('span',String(Object.keys(SYSTEMS).indexOf(id)+1).padStart(2,'0')+' / SYSTEM LENS'),make('strong',system.title),make('small',system.question));button.addEventListener('click',()=>chooseLens(id));$('lens-cards').append(button);
}
function chooseLens(id){if(!SYSTEMS[id])return;lens=id;model=createSimulation();accumulator=0;$('system-preset').value=id;render();}
function controls(){const p=settings();$('arrival-value').textContent=p.rate+' / second';$('routing-value').textContent=Math.round(p.bias*100)+'%';$('capacity-value').textContent=p.capacity+' / second';$('feedback-value').textContent=Math.round(p.feedback*100)+'%';$('flow-toggle').textContent=running?'Pause flow Ⅱ':'Start flow ▶';$('flow-toggle').setAttribute('aria-pressed',String(running));$('step-flow').disabled=running;}
function draw(){
  if(!ctx)return;const w=800,h=720;ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#102128';ctx.fillRect(0,0,w,h);ctx.lineWidth=1;ctx.strokeStyle='#afc7c216';
  for(let r=0;r<ROWS;r++)for(let c=0;c<=r;c++){
    const x=w*(.5+(c-r/2)*.105),y=h*(.17+r*.105);
    if(r<ROWS-1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-w*.0525,y+h*.105);ctx.moveTo(x,y);ctx.lineTo(x+w*.0525,y+h*.105);ctx.stroke();}
    ctx.beginPath();ctx.fillStyle=r===3?'#e6bb72':'#8ba8a7';ctx.arc(x,y,r===3?6:4,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle='#e6bb7266';ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(w*.25,h*.515);ctx.lineTo(w*.75,h*.515);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#e6bb72';ctx.font='12px system-ui';ctx.textAlign='left';ctx.fillText('CAPACITY GATE',w*.06,h*.52);ctx.fillStyle='#a7bfbb';ctx.font='11px system-ui';ctx.fillText('WAITING  '+model.queue.length,w*.06,h*.55);
  ctx.strokeStyle='#b9a2c85a';ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(w*.86,h*.88);ctx.bezierCurveTo(w*.97,h*.8,w*.97,h*.05,w*.54,h*.045);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#b9a2c8';ctx.save();ctx.translate(w*.945,h*.51);ctx.rotate(-Math.PI/2);ctx.fillText('FEEDBACK / ANOTHER PASS',0,0);ctx.restore();
  for(let i=0;i<=ROWS;i++){const x=w*(.5+(i-ROWS/2)*.105);ctx.strokeStyle='#abc5bd55';ctx.beginPath();ctx.moveTo(x-29,h*.86);ctx.lineTo(x-29,h*.94);ctx.lineTo(x+29,h*.94);ctx.lineTo(x+29,h*.86);ctx.stroke();ctx.textAlign='center';ctx.fillStyle='#cee1d2';ctx.fillText(String(model.bins[i]),x,h*.979);}
  for(const token of model.tokens){const p=tokenPosition(token);if(token.waiting){const index=model.queue.indexOf(token.id);p.x=.5+((index%12)-5.5)*.019;p.y=.46-Math.floor(index/12)*.017;}ctx.beginPath();ctx.fillStyle=token.cycles?'#dfa8b1':'#bee3c0';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=9;ctx.arc(p.x*w,p.y*h,5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
  ctx.textAlign='center';ctx.fillStyle='#bee3c0';ctx.beginPath();ctx.arc(w*.5,h*.045,7,0,Math.PI*2);ctx.strokeStyle='#bee3c0';ctx.stroke();ctx.fillStyle='#a7bfbb';ctx.fillText('INPUT',w*.5,h*.025);
}
function render(){
  const s=SYSTEMS[lens];$('input-label').textContent=s.input;$('gate-label').textContent=s.gate;$('system-question').textContent=s.question;$('lens-note').textContent=s.note;
  for(const[key,id]of [['injected','injected'],['active','tokens'],['queue','queue'],['exited','exited'],['returns','returns']])$('count-'+key).textContent=Array.isArray(model[id])?model[id].length:model[id];
  $('model-summary').textContent=model.injected?`${model.injected} ${s.unit} injected = ${model.tokens.length} still inside + ${model.exited} exited. ${model.passes} completed passages include ${model.returns} repeat trips.${model.blocked?' Display limit reached: '+model.blocked+' new arrivals were not admitted.':''}`:'No tokens have entered yet.';
  $('flow-status').textContent=!ctx?'Canvas is unavailable. Use Step to explore the counts and table.':running?'Running a generated example. Pause to inspect or step.':'Paused. Start the flow or drop a token and step through it.';
  const rows=$('outcome-rows');rows.replaceChildren();const max=Math.max(1,...model.bins);
  s.outputs.forEach((name,i)=>{const row=make('tr'),label=make('th',name);label.scope='row';const bar=make('td'),track=make('span'),fill=make('i');track.className='histogram';fill.style.width=model.bins[i]/max*100+'%';track.setAttribute('aria-hidden','true');track.append(fill);bar.append(track);row.append(label,bar,make('td',String(model.bins[i])));rows.append(row);});
  document.querySelectorAll('[data-system-lens]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.systemLens===lens)));controls();draw();
}
let lastText=0;
function frame(now){if(disposed)return;if(running&&!document.hidden){const elapsed=last?Math.min(.1,(now-last)/1000):0;accumulator+=elapsed;while(accumulator>=.025){advance(model,.025,settings());accumulator-=.025;}draw();if(now-lastText>250){render();lastText=now;}}last=now;if(running&&!document.hidden)raf=requestAnimationFrame(frame);else raf=0;}
function schedule(){last=0;if(running&&!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
$('flow-toggle').addEventListener('click',()=>{running=!running;render();schedule();});
$('drop-one').addEventListener('click',()=>{injectToken(model,settings());render();});
$('step-flow').addEventListener('click',()=>{for(let i=0;i<40;i++)advance(model,.025,settings());render();});
$('reset-flow').addEventListener('click',()=>{model=createSimulation();accumulator=0;render();});
$('system-preset').addEventListener('change',e=>chooseLens(e.target.value));Object.values(inputs).forEach(input=>input.addEventListener('input',()=>{controls();draw();}));
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else schedule();});
window.addEventListener('pagehide',e=>{wasRunning=running;cancelAnimationFrame(raf);raf=0;if(!e.persisted)disposed=true;});window.addEventListener('pageshow',e=>{if(e.persisted){running=wasRunning;schedule();}});
render();document.body.dataset.pachinkoReady='true';
