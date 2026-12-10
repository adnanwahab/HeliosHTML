import {ACTIONS,BOSSES,MECHANICS,MAX_TEAM_HEALTH,MAX_ROUNDS,createGame,currentBoss,bossIntent,chooseAction,resolveRound,nextBoss,retryBoss} from './pensieve-spy-game-model.js';
const $=id=>document.getElementById(id);
let state=createGame(),previousPhase='planning',lastFeedback=null;
const two=value=>String(value).padStart(2,'0');
function meter(id,value,max){const track=$(id);track.setAttribute('aria-valuemax',max);track.setAttribute('aria-valuenow',value);track.querySelector('i').style.width=(100*value/max)+'%';}
function render(){
 const boss=currentBoss(state),intent=bossIntent(state),planning=state.phase==='planning',complete=state.phase==='unlocked',won=state.phase==='victory'||complete;
 document.body.dataset.phase=state.phase;document.body.dataset.bossType=boss.type;
 $('current-gate').textContent=`GATE ${two(state.index+1)} / 20`;$('round-count').textContent=`ROUND ${state.round} / ${MAX_ROUNDS}`;
 $('hero-progress').replaceChildren(document.createTextNode(two(state.fragments.length)+' '));const total=document.createElement('small');total.textContent='/ 20';$('hero-progress').append(total);
 const progress=$('gate-progress');progress.replaceChildren();
 BOSSES.forEach((encounter,index)=>{const item=document.createElement('li'),cleared=index<state.fragments.length;item.textContent=two(index+1);item.className=cleared?'cleared':index===state.index?'current':'';item.setAttribute('aria-label',`Gate ${index+1}: ${encounter.name}${cleared?', cleared':index===state.index?', current':', locked'}`);if(index===state.index)item.setAttribute('aria-current','step');progress.append(item);});
 $('boss-name').textContent=boss.name;$('boss-type').textContent=MECHANICS[boss.type].name.toUpperCase();$('mechanic-name').textContent=MECHANICS[boss.type].name;$('boss-mechanic').textContent=MECHANICS[boss.type].hint;
 $('boss-health-value').textContent=`${state.bossHealth} / ${boss.maxHealth}`;$('boss-shield').textContent=state.shield;meter('boss-health',state.bossHealth,boss.maxHealth);
 $('boss-intent').textContent=won?'Gate cleared':`${intent.name} · ${intent.damage} incoming`;$('boss-intent-detail').textContent=won?'This guardian’s chosen memory is open.':intent.detail;
 document.querySelectorAll('[data-glyph]').forEach(glyph=>{if(glyph.dataset.glyph===boss.type)glyph.removeAttribute('hidden');else glyph.setAttribute('hidden','');});
 $('team-health-value').replaceChildren(document.createTextNode(state.teamHealth+' '));const maximum=document.createElement('small');maximum.textContent='/ '+MAX_TEAM_HEALTH;$('team-health-value').append(maximum);meter('team-health',state.teamHealth,MAX_TEAM_HEALTH);
 document.querySelectorAll('button[data-role]').forEach(button=>{const selected=state.choices[button.dataset.role]===button.dataset.action;button.setAttribute('aria-pressed',String(selected));button.disabled=!planning;button.title=ACTIONS[button.dataset.role][button.dataset.action].detail;});
 for(const [role,person]of [['scout','Ari'],['anchor','Nova']])$(role+'-choice').textContent=state.choices[role]?`${person} chooses ${ACTIONS[role][state.choices[role]].name}.`:`Choose ${person}’s move.`;
 $('resolve-round').disabled=!planning||!state.choices.scout||!state.choices.anchor;$('retry-battle').hidden=won;
 if(lastFeedback!==state.feedback){const feedback=$('feedback-list');feedback.replaceChildren();state.feedback.forEach(line=>{const item=document.createElement('li');item.textContent=line;feedback.append(item);});lastFeedback=state.feedback;}
 $('memory-recovered').hidden=!won;$('continue-battle').hidden=state.phase!=='victory';
 if(won){const memory=state.fragments.at(-1);$('memory-recovered-title').textContent=memory.title;$('memory-fragment').textContent=memory.text;}
 $('signal-lost').hidden=state.phase!=='defeat';$('great-unlock').hidden=!complete;
 $('memory-count').textContent=`${state.fragments.length} / 20 memories recovered`;$('archive-count').textContent=`${state.fragments.length} / 20`;$('archive-empty').hidden=Boolean(state.fragments.length);
 const memories=$('memory-list');memories.replaceChildren();state.fragments.forEach((fragment,index)=>{const item=document.createElement('li'),serial=document.createElement('span'),title=document.createElement('h3'),copy=document.createElement('p');serial.textContent=`MEMORY ${two(index+1)} / RECOVERED`;title.textContent=fragment.title;copy.textContent=fragment.text;item.append(serial,title,copy);memories.append(item);});
 if(complete&&previousPhase!=='unlocked')$('ending-title').focus();previousPhase=state.phase;
}
document.querySelectorAll('button[data-role]').forEach(button=>button.addEventListener('click',()=>{state=chooseAction(state,button.dataset.role,button.dataset.action);render();}));
$('resolve-round').addEventListener('click',()=>{state=resolveRound(state);render();if(state.phase==='planning')document.querySelector('[data-role="scout"][data-action="pulse"]').focus({preventScroll:true});else if(state.phase==='victory')$('continue-battle').focus({preventScroll:true});else if(state.phase==='defeat')$('retry-battle').focus({preventScroll:true});});
$('continue-battle').addEventListener('click',()=>{state=nextBoss(state);render();$('boss-name').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});});
$('retry-battle').addEventListener('click',()=>{state=retryBoss(state);render();});
$('restart-story').addEventListener('click',()=>{state=createGame();render();});
render();
document.body.dataset.spyReady='true';
