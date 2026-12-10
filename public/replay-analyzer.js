import {REPLAY_SCENES,recordAt,lastObservedObject} from './replay-analyzer-model.js';
const $=id=>document.getElementById(id);let scene='cooking',index=0;
function render(){
 const record=recordAt(scene,index);for(const[id,key]of [['replay-time','at'],['replay-moment-title','title'],['replay-observation','observation'],['replay-question','question'],['replay-feedback','feedback']])$(id).textContent=record[key];
 $('replay-position').value=index;$('replay-position-label').textContent=(index+1)+' / '+REPLAY_SCENES[scene].records.length;
 document.querySelectorAll('[data-replay-record]').forEach(button=>{if(Number(button.dataset.replayRecord)===index)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
 document.querySelectorAll('[data-replay-scene]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.replayScene===scene)));
 for(const[id,visible]of [['kitchen-props',scene==='cooking'],['entry-props',scene==='keys']]){if(visible)$(id).removeAttribute('hidden');else $(id).setAttribute('hidden','');}$('object-card').hidden=scene!=='keys';
 $('replay-art-title').textContent=scene==='keys'?'Illustrative entryway with a console and a set of keys':'Illustrative kitchen with two people working together';
 const focus=scene==='keys'?[436,146]:index===2?[194,178]:[325,215];$('replay-focus').setAttribute('cx',focus[0]);$('replay-focus').setAttribute('cy',focus[1]);
 const last=lastObservedObject(scene,'keys',index);
 $('replay-object-location').textContent=last?last.location:'No keys observed in this view';
 $('replay-object-note').textContent=last?'Last observed at '+last.at+' in the fictional record. Later movements may be missing.':'A missing observation is not evidence that the keys were absent.';
 $('keys-art').style.opacity=scene==='keys'&&index===2?'1':'.25';document.body.dataset.replayScene=scene;document.body.dataset.replayReady='true';
}
function chooseScene(value){
 if(!REPLAY_SCENES[value])return;scene=value;index=0;const list=$('replay-moments');list.replaceChildren();
 REPLAY_SCENES[scene].records.forEach((record,i)=>{const li=document.createElement('li'),button=document.createElement('button'),time=document.createElement('span');button.type='button';button.dataset.replayRecord=i;time.textContent=record.at;button.append(time,document.createTextNode(record.title));button.addEventListener('click',()=>{index=i;render();});li.append(button);list.append(li);});$('replay-position').max=REPLAY_SCENES[scene].records.length-1;render();
}
document.querySelectorAll('[data-replay-scene]').forEach(button=>button.addEventListener('click',()=>chooseScene(button.dataset.replayScene)));
$('replay-position').addEventListener('input',event=>{index=Number(event.target.value);render();});chooseScene(scene);
