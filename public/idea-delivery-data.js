// Planning assumptions for public concepts. These are not delivery forecasts.
export const BUILD_DATE = '2026-12-09';
export const PROFILES = Object.freeze({
  community: {label:'Software & community',months:12,phases:[
    ['scope','Scope with participants',0,2,'Define the need, owners, access, costs, and a measurable outcome.'],
    ['review','Review the proposal',2,4,'Invite objections and independent privacy, policy, and budget review.'],
    ['pilot','Try a voluntary pilot',4,8,'A bounded, opt-in trial would need an agreed owner, resources, and safeguards.'],
    ['evaluate','Evaluate and revise',8,12,'Review evidence and unintended effects before deciding whether to expand.']
  ]},
  physical: {label:'Physical spaces & engineering',months:24,phases:[
    ['scope','Scope the site and need',0,3,'Identify willing participants, a site, ownership, costs, and feasibility questions.'],
    ['review','Engineering and public review',3,9,'Qualified people would assess safety, accessibility, permits, budgets, and alternatives.'],
    ['pilot','Build a bounded pilot',9,18,'An approved, funded pilot is a planning scenario, not an operating facility.'],
    ['evaluate','Evaluate before expansion',18,24,'Inspect performance, independent safety findings, access, and ongoing operating costs.']
  ]},
  medical: {label:'Medical & research-dependent',months:36,phases:[
    ['scope','Define the research question',0,6,'Qualified researchers would establish the question, existing evidence, and feasibility gaps.'],
    ['review','Evidence and ethics review',6,12,'Independent ethics, clinical, privacy, and regulatory review would set appropriate boundaries.'],
    ['pilot','Design a research-only pilot',12,24,'Study design and any permitted research require qualified oversight. This does not schedule treatment or trials.'],
    ['evaluate','Evaluate the evidence',24,36,'Independent findings would determine whether any next step is justified. Clinical benefit is not promised.']
  ]}
});

const PHYSICAL = new Set([9,13,14,16,21,23,35,39,44]);
const MEDICAL = new Set([2,4,8,10,20,22,25,27]);
const RESEARCH = new Set([2,7,17,20,21,25,27,34,36,38,39,40,44,100]);
export function profileFor({number,title='',category=''}={}) {
  if(MEDICAL.has(number))return 'medical';
  if(PHYSICAL.has(number))return 'physical';
  return /biotech|medical|therapy|neural|longevity|nurse|medic/i.test(title+' '+category)?'medical':'community';
}
export function planForBill(bill) {
  const open=!bill.title;
  return {id:'bill-'+bill.number,bill:bill.number,title:bill.title||'Open proposal slot',open,
    profile:profileFor(bill),researchDependent:RESEARCH.has(bill.number),webDate:BUILD_DATE};
}
export function planForPage(route,title) {
  return {id:'page:'+route,title:title||'Helios page',route,open:false,profile:profileFor({title}),
    researchDependent:/fiction|nanotech|constructor|perfect prediction|swarm/i.test(title||''),webDate:BUILD_DATE};
}
export function normalizePlanningTarget(value,baseMonth=BUILD_DATE.slice(0,7)) {
  if(typeof value!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))return null;
  const index=monthIndex(value),base=monthIndex(baseMonth);
  return Number.isInteger(base)&&index>=base&&index<=base+120?value:null;
}
export function monthIndex(value) {
  if(typeof value!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))return NaN;
  const [year,month]=value.split('-').map(Number);return year*12+month-1;
}
export function planningMonthLimit(baseMonth=BUILD_DATE.slice(0,7)) {
  const index=monthIndex(baseMonth)+120;return String(Math.floor(index/12)).padStart(4,'0')+'-'+String(index%12+1).padStart(2,'0');
}
export function planningStorageKey(id) {return 'helios.idea-delivery.v1.'+encodeURIComponent(String(id));}
export function phaseRows(profile='community') {
  const selected=PROFILES[profile]||PROFILES.community;
  return selected.phases.map(([id,label,start,end,description])=>({id,label,start,end,description,
    left:100*start/selected.months,width:100*(end-start)/selected.months}));
}
export function formatPlanningMonth(value) {
  return new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'long',year:'numeric'}).format(new Date(value+'-15T18:00:00Z'));
}
export function etaLabel(plan,target=null) {
  if(plan.open)return 'ETA · No idea yet';
  return target?'ETA · Your world target: '+formatPlanningMonth(target):'ETA · Web ready · World unestimated';
}
