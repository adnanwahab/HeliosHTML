import {BUILD_DATE,PROFILES,phaseRows,normalizePlanningTarget,planningStorageKey,planningMonthLimit,formatPlanningMonth,etaLabel} from '/public/idea-delivery-data.js';

let manifest=null,activePlan=null,opener=null;
const script=document.querySelector('script[data-idea-delivery-route]');
const fileRoute=script?.dataset.ideaDeliveryRoute||location.pathname;
const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;};
const dialog=make('dialog','idea-delivery-dialog');dialog.id='idea-delivery-dialog';dialog.setAttribute('aria-labelledby','idea-delivery-title');
const head=make('div','idea-delivery-head'),headCopy=make('div');
headCopy.append(make('p','idea-delivery-eyebrow','FROM IDEA TO DELIVERY'));
const title=make('h2');title.id='idea-delivery-title';headCopy.append(title);
const close=make('button','idea-delivery-close','Close ×');close.type='button';close.id='idea-delivery-close';close.setAttribute('autofocus','');close.addEventListener('click',()=>dialog.close());head.append(headCopy,close);
const content=make('div','idea-delivery-content');dialog.append(head,content);document.body.append(dialog);
dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
// Keep the index/game's background keyboard shortcuts out of the modal.
dialog.addEventListener('keydown',event=>event.stopPropagation());
const launcher=make('button','idea-delivery-launcher','ETA · View delivery plan');launcher.type='button';launcher.id='idea-delivery-launcher';launcher.setAttribute('aria-haspopup','dialog');launcher.addEventListener('click',()=>openPlan(currentPlan(),launcher));document.body.append(launcher);

function readTarget(plan){
  if(plan.open)return null;
  try{return normalizePlanningTarget(localStorage.getItem(planningStorageKey(plan.id)));}catch{return null;}
}
function currentPlan(){
  if(!manifest)return null;
  if(document.getElementById('screens')){
    const number=Number(document.getElementById('current-number')?.textContent||new URLSearchParams(location.search).get('bill'));
    const id=manifest.bills[number];if(id)return manifest.plans[id];
  }
  const path=decodeURI(location.pathname),id=manifest.routes[path]||manifest.routes[fileRoute];
  const plan=manifest.plans[id];
  return plan?.bill?plan:plan?{...plan,title:document.title||plan.title}:null;
}
function updateButtons(){
  if(!manifest)return;
  const current=currentPlan();if(current){launcher.textContent=etaLabel(current,readTarget(current));launcher.title='Web concept and real-world delivery are separate tracks';}
  for(const button of document.querySelectorAll('[data-idea-delivery-bill]')){
    const plan=manifest.plans[manifest.bills[button.dataset.ideaDeliveryBill]];
    if(plan)button.textContent=etaLabel(plan,readTarget(plan));
  }
}
function mountBillButtons(){
  if(!manifest)return;
  for(const[number,id]of Object.entries(manifest.bills)){
    const actions=document.querySelector('#law-'+number+' .actions');
    if(!actions||actions.querySelector('[data-idea-delivery-bill]'))continue;
    const button=make('button','action secondary idea-delivery-bill',etaLabel(manifest.plans[id],readTarget(manifest.plans[id])));
    button.type='button';button.dataset.ideaDeliveryBill=number;button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click',()=>openPlan(manifest.plans[id],button));actions.append(button);
  }
  updateButtons();
}
function explain(text){document.getElementById('idea-delivery-phase-detail').textContent=text;}
function phaseButton(label,status,detail,className=''){
  const button=make('button','idea-delivery-web-phase '+className);button.type='button';
  button.append(make('strong','',label),make('span','',status));button.addEventListener('click',()=>explain(detail));return button;
}
function renderPlan(){
  const plan=activePlan,target=readTarget(plan),profile=PROFILES[plan.profile]||PROFILES.community;content.replaceChildren();title.textContent=plan.title;
  const scope=make('p','idea-delivery-intro',plan.open?'This slot has no proposed idea. There is no project delivery ETA to estimate.':'The web concept and real-world delivery are different things. A working page does not establish a funded service, an operating facility, or a clinical outcome.');content.append(scope);
  const web=make('section','idea-delivery-track');web.setAttribute('aria-labelledby','idea-delivery-web-title');
  const webHeading=make('h3','',plan.open?'Web placeholder':'1 / Web concept');webHeading.id='idea-delivery-web-title';web.append(webHeading,make('p','idea-delivery-track-status',plan.open?'Open idea · No delivery claim':'Web concept ready · 9 December 2026'));
  web.append(make('p','idea-delivery-note','This HTML page is included in the web build. Availability is separate from independent verification of its claims or features.'));
  const webChart=make('div','idea-delivery-web-chart');
  webChart.append(phaseButton('Design concept',plan.open?'Open slot':'Available in this build','The interface or concept document is available in this build. No historical design-start date is asserted.'),
    phaseButton('Web page / demo','Available in this build','The web page can be opened now. This does not establish that the proposed real-world system exists.'),
    phaseButton('Independent verification','Review needed','The build alone does not establish independent functional, scientific, clinical, or safety verification.','unestimated'));
  web.append(webChart);content.append(web);
  const world=make('section','idea-delivery-track idea-delivery-world');world.setAttribute('aria-labelledby','idea-delivery-world-title');
  const worldHeading=make('h3','','2 / Real-world delivery');worldHeading.id='idea-delivery-world-title';world.append(worldHeading,make('p','idea-delivery-track-status',plan.open?'No idea submitted':'ETA unestimated'));
  world.append(make('p','idea-delivery-note',plan.open?'Choose and scope an idea before planning delivery.':'No delivery date is established. Scope, funding, responsible owners, approvals, and independent evidence would be needed.'));
  if(plan.researchDependent)world.append(make('p','idea-delivery-research','Research-dependent or fictional ambitions: feasibility and outcomes are not established by this demonstration. The chart does not promise prediction, neural memory capture, engineered creatures, or clinical benefit.'));
  if(!plan.open){
    world.append(make('p','idea-delivery-profile',profile.label+' · Illustrative planning assumptions'));
    const scroll=make('div','idea-delivery-chart-scroll');scroll.tabIndex=0;scroll.setAttribute('aria-label','Scrollable illustrative Gantt chart; phases are clickable');
    const chart=make('div','idea-delivery-chart');
    const axis=make('div','idea-delivery-axis');axis.append(make('span','','Phase'));
    const ticks=make('div','idea-delivery-ticks');for(let i=0;i<=4;i++)ticks.append(make('span','',String(profile.months*i/4)));axis.append(ticks);chart.append(axis);
    for(const phase of phaseRows(plan.profile)){
      const row=make('button','idea-delivery-phase');row.type='button';row.dataset.ideaPhase=phase.id;
      row.setAttribute('aria-label',phase.label+', months '+phase.start+' to '+phase.end+'. Illustrative planning assumption.');
      const label=make('span','idea-delivery-phase-label');label.append(make('strong','',phase.label),make('small','','Months '+phase.start+'–'+phase.end));
      const track=make('span','idea-delivery-phase-track'),bar=make('span','idea-delivery-phase-bar');bar.style.left=phase.left+'%';bar.style.width=phase.width+'%';bar.setAttribute('aria-hidden','true');track.append(bar);row.append(label,track);
      row.addEventListener('click',()=>{for(const other of chart.querySelectorAll('[data-idea-phase]'))other.setAttribute('aria-pressed',String(other===row));explain(phase.label+': '+phase.description+' The months are an illustrative assumption, not an estimate or a commitment.');});row.setAttribute('aria-pressed','false');chart.append(row);
    }
    scroll.append(chart);world.append(scroll,make('p','idea-delivery-legend','Axis: months after funding and required approvals. Durations and ordering are illustrative planning assumptions. Phases may change, repeat, stop, or never begin. Select a phase for its open questions.'));
    const form=make('form','idea-delivery-target-form');form.noValidate=true;
    const targetLabel=make('label','','Optional personal planning target');targetLabel.htmlFor='idea-delivery-target';
    const input=make('input');input.type='month';input.id='idea-delivery-target';input.min=BUILD_DATE.slice(0,7);input.max=planningMonthLimit();input.value=target||'';
    const controls=make('div','idea-delivery-target-controls'),save=make('button','','Save target on this device'),clear=make('button','','Clear target');save.type='submit';save.id='idea-delivery-save';clear.type='button';clear.id='idea-delivery-clear';controls.append(save,clear);
    const status=make('p','idea-delivery-target-status',target?'Your planning target: '+formatPlanningMonth(target)+' — not a commitment.':'No target chosen. World ETA remains unestimated.');status.id='idea-delivery-target-status';status.setAttribute('role','status');
    form.append(targetLabel,input,controls,status,make('p','idea-delivery-note','Stored only in this browser for this idea. Your target is a note; it does not schedule or validate the phases above.'));
    form.addEventListener('submit',event=>{
      event.preventDefault();const value=normalizePlanningTarget(input.value);
      if(!value){status.textContent='Choose a valid month from December 2026 through December 2036. Nothing was saved.';input.focus();return;}
      try{localStorage.setItem(planningStorageKey(plan.id),value);status.textContent='Your planning target: '+formatPlanningMonth(value)+' — not a commitment.';updateButtons();}catch{status.textContent='Browser storage is unavailable. Your target was not saved.';}
    });
    clear.addEventListener('click',()=>{try{localStorage.removeItem(planningStorageKey(plan.id));input.value='';status.textContent='Target cleared. World ETA remains unestimated.';updateButtons();}catch{status.textContent='Browser storage is unavailable; the saved target could not be cleared.';}});
    world.append(form);
  }
  content.append(world);
  const detail=make('aside','idea-delivery-detail','Select a phase to explore the work and questions behind it.');detail.id='idea-delivery-phase-detail';detail.setAttribute('role','status');content.append(detail);
}
function openPlan(plan,button){
  if(!plan)return;activePlan=plan;opener=button;renderPlan();if(!dialog.open)dialog.showModal();
}
document.addEventListener('helios:bill-catalog-ready',mountBillButtons);
window.addEventListener('popstate',updateButtons);
window.addEventListener('storage',event=>{if(event.key?.startsWith('helios.idea-delivery.v1.')){updateButtons();if(dialog.open)renderPlan();}});
try{
  const response=await fetch('/public/idea-delivery-plans.json',{credentials:'same-origin'});
  if(!response.ok)throw Error('Plan catalog unavailable');
  manifest=await response.json();mountBillButtons();
  const currentNumber=document.getElementById('current-number');if(currentNumber)new MutationObserver(updateButtons).observe(currentNumber,{childList:true,characterData:true,subtree:true});
}catch{
  launcher.textContent='ETA · Unavailable';launcher.disabled=true;launcher.title='Delivery-plan metadata is unavailable; no estimate has been made.';
}
