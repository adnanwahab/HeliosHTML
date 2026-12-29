import {simulate, worlds, metrics, philosophies} from './model.js';
import {makeOrbit, hue} from './orbit.js';

const $ = id => document.getElementById(id);
const paths = {
  orbit:'M21 12a9 9 0 1 1-9-9M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M3 21l6-6m6-6 2-2',
  chart:'M3 20h18M5 16v-6h3v6m3 0V4h3v12m3 0V8h3v8',
  columns:'M3 4h7v16H3zM14 4h7v16h-7z',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2M12 17h.01',
  users:'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8m1 3q5 1 5 6',
  plus:'M5 12h14M12 5v14', minus:'M5 12h14',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M12 12h.01',
  drag:'M2 12h20M6 8l-4 4 4 4m12-8 4 4-4 4',
  prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
  play:'M7 4v16l13-8z', pause:'M6 5h4v14H6zM14 5h4v14h-4z',
  restart:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  crown:'M3 6l5 5 4-8 4 8 5-5-2 12H5zM5 21h14',
  vote:'M5 13H3v8h18v-8h-2M7 16h10M5 8l7-7 7 7-7 7zM10 8l1.5 1.5L14 7',
  done:'m4 13 5 5L20 6',
  house:'M3 9l9-6 9 6H3zm2 3v6m5-6v6m4-6v6m5-6v6M3 21h18',
  Freedom:'M3 21l13-13M6 18v-6L15 3a4.25 4.25 0 0 1 6 6l-9 9zM11 13h5',
  Equality:'M12 3v17m-5 1h10M3 7l9-2 9 2M5 7l-3 8h6L5 7m14 0-3 8h6z',
  Prosperity:'M2 18l8-8 4 4 8-9m-7 0h7v7',
  Stability:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
  Ecology:'M4 20 16 8M6 18C-2 5 14 7 21 2c0 12-3 20-15 16z'
};
function icon(key,size=18) {
  const fill=['play','pause'].includes(key)?'currentColor':'none';
  return '<svg width="'+size+'" height="'+size+'" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="'+fill+'"><path d="'+paths[key]+'"/></svg>';
}
document.querySelectorAll('i[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
for(let i=0;i<24;i++) $('sun').insertAdjacentHTML('beforeend','<path d="M0 -12V-'+(i%2?16:20)+'" stroke-width="1.5" transform="rotate('+i*15+')" />');

const tones=['#84b8ff','#be99f9','#f2cb7b','#7ed4d8','#7bdba4'];
const format = n => n.toLocaleString('en-US');
const share = n => n>0 && n<400000?'<0.01%':(n/80e6).toFixed(2)+'%';
const key='helios.worlds.choice.v1';
let choice=null;
try{const raw=localStorage.getItem(key);if(raw!==null && worlds[+raw])choice=+raw;}catch{}
let year=50, weights=metrics.map(()=>1), mode='orbit', selection, pair=[], timer=null,speed=1,toast;
let ranked,byId;
const orbit=makeOrbit($('map'),id=>inspect(id),name=>$('engine').textContent=name);
function evaluate(y,settings){
  const outcome=simulate(y,settings);
  return worlds.map(w=>({...w,...outcome[w.id],percent:share(outcome[w.id].votes)}))
    .sort((a,b)=>b.votes-a.votes||a.id-b.id);
}
function meter(value,color){
  return '<div class="bar" style="--meter:'+color+';--level:'+value+'%"><div></div></div>';
}
function indicators(w){
  return metrics.map((label,i)=>'<div class="metric" style="--meter:'+tones[i]+'"><i>'+icon(label,17)+'</i><label>'+label+'</label>'+meter(w.scores[i],tones[i])+'<span>'+Math.round(w.scores[i])+'</span></div>').join('');
}
function philosophy(w){
  return '<div class="philosophy" style="--accent:'+hue(w)+'">'+icon('house',17)+philosophies[w.philosophy]+'</div>';
}
function notify(text){
  clearTimeout(toast);$('message').textContent=text;
  toast=setTimeout(()=>$('message').textContent='',3000);
}
function calculate(){
  ranked=evaluate(year,weights);
  ranked.forEach((w,i)=>w.rank=(ranked[i-1]?.votes===w.votes?ranked[i-1].rank:i+1));
  byId=new Map(ranked.map(w=>[w.id,w]));
  selection??=ranked[0].id;
  $('year').textContent=year;
  $('clock').value=year;
  $('clock').style.setProperty('--pct',year*2+'%');
  const event=year===0?'All worlds start equal':year>=8&&year<=11?'Supply shock':year>=22&&year<=25?'Automation boom':year>=37&&year<=41?'Heat wave':'';
  $('shock').textContent=event;
  $('shock').hidden=!event;
  $('clock').setAttribute('aria-valuetext','Year '+year+(event?', '+event:''));
  render();
}

function render(){
  if(mode==='rankings')return showRankings();
  if(mode==='compare')return compare();
  const w=byId.get(selection);
  orbit.update(ranked,w,year);
  $('leader').hidden=w.rank===1;
  $('leader').innerHTML=icon('crown',15)+ranked[0].name+' leads · '+ranked[0].percent;
  $('rank').innerHTML=(w.rank===1?icon('crown',19):icon('chart'))+(year===0?'All tied':('Rank '+String(w.rank).padStart(2,'0')+' <b>/ 100</b>'));
  $('name').textContent=w.name;
  $('philosophy').innerHTML=philosophy(w);
  $('policy').textContent=w.policy;
  $('percent').textContent=w.percent;
  $('votes').textContent=format(w.votes);
  $('metrics').innerHTML=indicators(w);
  const voted=choice===w.id;
  $('vote').innerHTML=icon(voted?'done':'vote',20)+(voted?'Voted for ':choice===null?'Vote for ':'Switch to ')+w.name;
  $('vote').setAttribute('aria-pressed',String(voted));
  $('vote').title=voted?'Withdraw your local vote':'Save your personal vote on this device only';
  $('ballotNote').hidden=choice===null;
  if(choice!==null)$('ballotNote').innerHTML='Your local vote · <button>'+worlds[choice].name+'</button>'+(voted?' · Tap above to undo':'');
}

function inspect(id) {
  selection=id;
  if(mode!=='orbit') switchView('orbit');
  else render();
  $('detail').scrollTop=0;
  if(matchMedia('(max-width:850px)').matches)window.scrollTo(0,0);
}
function step(n){
  const index=ranked.findIndex(w=>w.id===selection);
  inspect(ranked[(index+n+ranked.length)%ranked.length].id);
}
$('leader').onclick=()=>inspect(ranked[0].id);
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('ballotNote').onclick=()=>inspect(choice);
$('vote').onclick=()=>{
  choice=choice===selection?null:selection;
  render();
  let saved=true;
  try{if(choice===null)localStorage.removeItem(key);else localStorage.setItem(key,String(choice));}catch{saved=false;}
  notify(choice===null?'Personal vote withdrawn':worlds[choice].name+(saved?' · Saved on this device only':' · Saved for this visit only'));
};
function zoom(delta){
  const v=orbit.zoom(delta);
  $('closer').disabled=v>=1.55;
  $('farther').disabled=v<=.7;
}
$('closer').onclick=()=>zoom(.15);
$('farther').onclick=()=>zoom(-.15);
$('center').onclick=()=>zoom(0);

function switchView(next){
  if(mode===next)return;
  $('message').textContent='';
  if(next==='compare'){
    const other=pair.find(id=>id!==selection)??ranked.find(w=>w.id!==selection).id;
    pair=[selection,other];
  }
  mode=next;
  for(const button of document.querySelectorAll('[data-mode]')){
    const active=mode===button.dataset.mode;
    button.setAttribute('aria-pressed',String(active));
    $(button.dataset.mode).hidden=!active;
  }
  orbit.show(mode==='orbit');
  render();
  window.scrollTo(0,0);
}
for(const button of document.querySelectorAll('[data-mode]'))
  button.onclick=()=>switchView(button.dataset.mode);
philosophies.forEach((p,i)=>$('filter').add(new Option(p,String(i))));
function showRankings(){
  const q=$('search').value.trim().toLowerCase(), filter=$('filter').value;
  const list=ranked.filter(w=>(!filter||w.philosophy===+filter)&&w.name.toLowerCase().includes(q));
  $('count').textContent=list.length+(list.length===1?' world':' worlds');
  const focused=document.activeElement?.dataset.world;
  $('results').innerHTML=list.map(w=>
    '<div role="listitem"><button data-world="'+w.id+'" style="--accent:'+hue(w)+'" aria-label="'+w.name+', rank '+w.rank+', '+format(w.votes)+' votes">'+
    '<span class="rankNum">'+w.rank+'</span><b><em></em>'+w.name+(choice===w.id?icon('done',15):'')+'</b>'+
    '<span class="philosophy">'+philosophies[w.philosophy]+'</span>'+meter(w.votes/ranked[0].votes*100,hue(w))+
    '<span class="num">'+format(w.votes)+'</span><span class="share">'+w.percent+'</span><i>'+icon('next')+'</i></button></div>').join('') || '<p>No worlds match. Try another name or philosophy.</p>';
  if(focused) $('results').querySelector('[data-world="'+focused+'"]')?.focus({preventScroll:true});
}
$('results').onclick=e=>{const b=e.target.closest('button');if(b)inspect(+b.dataset.world);};
$('search').oninput=$('filter').onchange=showRankings;
function compare(){
  ['left','right'].forEach((side,i)=>{
    const w=byId.get(pair[i]);
    $(side).value=w.id;
    for(const o of $(side).options)o.disabled=+o.value===pair[1-i];
    $(side+'Detail').innerHTML=philosophy(w)+'<div class="pairVotes"><span>'+format(w.votes)+' votes</span><b>'+w.percent+'</b></div>'+
      indicators(w)+'<p>'+w.policy+'</p><p class="tradeoff">'+w.tradeoff+'</p><button class="outline" data-pick="'+w.id+'">View in orbit</button>';
  });
}
['left','right'].forEach((side,i)=>{
  for(const w of [...worlds].sort((a,b)=>a.name.localeCompare(b.name)))
    $(side).add(new Option(w.name,w.id));
  $(side).onchange=()=>{pair[i]=+$(side).value;compare();};
  $(side+'Detail').onclick=e=>{const b=e.target.closest('button');if(b)inspect(+b.dataset.pick);};
});

function stop(){
  clearInterval(timer);timer=null;orbit.voting(false);
  $('play').innerHTML=icon('play');
  $('play').title=$('play').ariaLabel=year===50?'Replay 50 years':'Play simulation';
}
function play(){
  orbit.voting(true);
  if(year===50){year=0;calculate();}
  $('play').innerHTML=icon('pause');
  $('play').title=$('play').ariaLabel='Pause simulation';
  timer=setInterval(()=>{
    year++;calculate();
    if(year===50){stop();notify('Year 50 · '+ranked[0].name+' leads with '+ranked[0].percent);}
  },550/speed);
}
$('clock').oninput=e=>{year=+e.target.value;stop();calculate();};
$('play').onclick=()=>timer?stop():play();
$('restart').onclick=()=>{year=0;stop();calculate();};
$('speed').onclick=()=>{
  speed=speed===4?.5:speed*2;
  $('speed').textContent=speed+'×';
  if(timer){stop();play();}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});

$('sliders').innerHTML=metrics.map((label,i)=>
  '<label class="voter-label" style="--meter:'+tones[i]+'" for="w'+i+'"><i>'+icon(label)+'</i>'+label+'<output id="out'+i+'"></output></label>'+
  '<input type="range" id="w'+i+'" value="1" min="0" max="2" step=".1" style="--thumb:'+tones[i]+'">').join('');
const inputs=[...$('sliders').querySelectorAll('input')];
function preview(){
  const draft=inputs.map((s,i)=>{
    $('out'+i).textContent=(+s.value).toFixed(1)+'×';
    s.style.setProperty('--pct',s.value*50+'%');
    return +s.value;
  });
  const allowed=draft.some(Boolean);
  $('apply').disabled=!allowed;
  const w=evaluate(year,draft)[0];
  $('preview').textContent=!allowed?'Set at least one priority above zero.':year===0?'All worlds are equal at year zero.':
    'Year '+year+' leader · '+w.name+' with '+w.percent;
}
function populate(values){inputs.forEach((s,i)=>s.value=values[i]);preview();}
$('sliders').oninput=preview;
$('reset').onclick=()=>populate(metrics.map(()=>1));
$('priorities').onclick=()=>{stop();populate(weights);$('settings').showModal();};
$('weights').onsubmit=e=>{
  e.preventDefault();
  weights=inputs.map(s=>+s.value);
  $('priorities').classList.toggle('is-custom',weights.some(v=>v!==1));
  $('settings').close();
  if(mode==='orbit')selection=undefined;
  calculate();
  if(year)notify(ranked[0].name+' now leads · '+ranked[0].percent);
};
$('help').onclick=()=>{stop();$('about').showModal();};
document.querySelectorAll('.popup .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
calculate();
