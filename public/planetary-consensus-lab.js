import {hash} from './consensus-world-engine.js';
import {CLAUSES,C04_REVISION} from './planetary-consensus-draft.js';
import {MODELED_CLAUSE,POPULATION,REPLAY_PATH,SAMPLE_SIZE,sampleVote,verifyPair} from './planetary-consensus-model.js';

const get=id=>document.getElementById(id);
const format=new Intl.NumberFormat('en-US');
const fmt=n=>format.format(n);
const labels=['Yes','Unsure','No'];
const colors=['#7df4d9','#ffd18c','#ff8aaf'];
const state={pair:null,revision:1,clause:null,busy:false};
const buttons=new Map();
get('revised-text').textContent=C04_REVISION;

function selectClause(id) {
  const clause=CLAUSES.find(c=>c.id===id)||CLAUSES.find(c=>c.id===MODELED_CLAUSE);
  state.clause=clause.id;
  const source=get('essay-source');
  source.hash=clause.id.toLowerCase();
  for(const [key,group] of buttons) for(const button of group) button.setAttribute('aria-pressed',String(key===clause.id));
  const modeled=clause.id===MODELED_CLAUSE;
  get('selected-label').textContent='Draft '+(modeled&&state.revision===2?'v2':'v1');
  get('selected-heading').textContent=clause.id+' · '+clause.title;
  get('selected-text').textContent=modeled&&state.revision===2?C04_REVISION:clause.body;
  get('question').textContent=clause.review;
  get('clause-status').textContent=modeled?'Modeled assumption: funding and cost. No direct clause vote.':'Human review only. This clause was not modeled, so there is no synthetic tally.';
  get('experiment').hidden=!modeled;
  get('results').hidden=!(modeled&&state.pair);
}
function choose(id){
  history.replaceState(null,'','#'+id);
  selectClause(id);
}
for (const clause of CLAUSES) {
  const list=[];
  for(const [target,text] of [['clause-list',clause.title],['objection-list',clause.review]]) {
    const b=document.createElement('button');
    const id=document.createElement('span');
    id.textContent=clause.id;
    b.type='button';
    b.append(id,document.createTextNode(' '+text));
    b.addEventListener('click',()=>choose(clause.id));
    get(target).append(b);
    list.push(b);
  }
  buttons.set(clause.id,list);
}
function readLink(){selectClause(location.hash.slice(1).toUpperCase());}
window.addEventListener('hashchange',readLink);
readLink();

function draw(revision) {
  const ctx=get('density').getContext('2d');
  if (!ctx) return;
  const w=960,h=500,cx=w/2,cy=h/2;
  ctx.fillStyle='#0b1023';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#344562';ctx.lineWidth=1;
  for(let k=1;k<5;k++){
    ctx.beginPath();ctx.ellipse(cx,cy,435*k/4,193*k/4,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalAlpha=.34;
  for(let i=0;i<SAMPLE_SIZE;i++){
    const r=Math.sqrt((hash(i^0x19b27053)+.5)/4294967296);
    const angle=Math.PI*2*((hash(i^0xc69abd2a)+.5)/4294967296);
    const x=cx+435*r*Math.cos(angle),y=cy+198*r*Math.sin(angle);
    ctx.fillStyle=colors[sampleVote(i,revision)];ctx.fillRect(x,y,2,2);
  }
  ctx.globalAlpha=1;
  ctx.font='16px monospace';ctx.fillStyle='#d0daf7';
  ctx.fillText('DRAFT V'+revision+' / 60,000 SAMPLED IDS',25,30);
  let left=25;
  labels.forEach((label,i)=>{
    ctx.fillStyle=colors[i];ctx.fillRect(left,467,11,11);
    ctx.fillText(label.toUpperCase(),left+17,478);left+=128;
  });
}
function showRevision(revision) {
  if(!state.pair) return;
  state.revision=revision;
  const votes=revision===2?state.pair.after:state.pair.before;
  ['yes','unsure','no'].forEach((id,i)=>{get(id).textContent=fmt(votes[i]);});
  get('show-before').setAttribute('aria-pressed',String(revision===1));
  get('show-after').setAttribute('aria-pressed',String(revision===2));
  draw(revision);
  selectClause(state.clause);
}
function show(pair,mode){
  state.pair=verifyPair(pair);
  get('result-mode').textContent=mode;
  const tbody=get('matrix');tbody.replaceChildren();
  labels.forEach((label,i)=>{
    const tr=tbody.insertRow(), th=document.createElement('th');
    th.scope='row';th.textContent=label;tr.append(th);
    for(let j=0;j<3;j++) tr.insertCell().textContent=fmt(pair.matrix[i*3+j]);
  });
  const stayed=pair.matrix[0]+pair.matrix[4]+pair.matrix[8];
  get('remaining').textContent=fmt(POPULATION-stayed)+' changed their modeled vote; '+fmt(pair.after[1]+pair.after[2])+' still did not say yes in v2. The size of the shift depends on the assumption we chose.';
  showRevision(2);
}
function busy(value,status){
  state.busy=value;
  get('run').disabled=value;get('replay').disabled=value;
  get('status').textContent=status;
}
get('show-before').addEventListener('click',()=>showRevision(1));
get('show-after').addEventListener('click',()=>showRevision(2));
get('replay').addEventListener('click',async()=>{
  if(state.busy)return;
  busy(true,'Loading verified replay…');
  try{
    const res=await fetch(new URL(REPLAY_PATH,import.meta.url),{credentials:'omit'});
    if(!res.ok)throw new Error('Could not load replay.');
    show(await res.json(),'Published replay · previously verified, not live');
    busy(false,'Replay loaded. All 8,000,000 matched synthetic IDs reconcile.');
  }catch{busy(false,'The replay could not be loaded or verified. Try the live run.');}
});
get('run').addEventListener('click',()=>{
  if(state.busy)return;
  const progress=get('progress');progress.value=0;progress.hidden=false;
  busy(true,'Evaluating matched synthetic IDs in a browser worker…');
  let worker;
  const fail=()=>{
    worker?.terminate();progress.hidden=true;
    busy(false,'Live calculation unavailable. View the verified replay instead.');
  };
  try{worker=new Worker(new URL('./planetary-consensus-worker.js',import.meta.url),{type:'module'});}
  catch{fail();return;}
  worker.onerror=fail;
  worker.onmessage=({data})=>{
    if(data.error){fail();return;}
    if(data.count){progress.value=data.count;return;}
    worker.terminate();
    try {
      show(data.pair,'Live · browser worker');
      progress.value=POPULATION;progress.hidden=true;
      busy(false,'All 8,000,000 matched IDs reconciled in '+(data.elapsedMs/1000).toFixed(2)+' seconds in this browser.');
    } catch {fail();}
  };
  worker.postMessage('run');
});
