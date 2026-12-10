export const SKILLS=Object.freeze({research:'Research',product:'Product',systems:'Systems',data:'Data',design:'Design',accessibility:'Accessibility',engineering:'Engineering',privacy:'Privacy',evaluation:'Evaluation',operations:'Operations'});
export const COMPANIES=Object.freeze([
 {id:'lantern',name:'Lantern Labs',focus:'Tools for shared knowledge',symbol:'✦'},
 {id:'moss',name:'Moss Grid',focus:'Community energy coordination',symbol:'⌁'},
 {id:'harbor',name:'Harbor Works',focus:'Useful neighborhood services',symbol:'⌂'},
 {id:'orbit',name:'Orbit Tools',focus:'Workflows for people who build',symbol:'◎'}
]);
export const PEOPLE=Object.freeze([
 {id:'mira',name:'Mira',skills:['product','systems']},{id:'rowan',name:'Rowan',skills:['research','data']},
 {id:'lee',name:'Lee',skills:['design','accessibility']},{id:'sam',name:'Sam',skills:['engineering','systems']},
 {id:'imani',name:'Imani',skills:['privacy','research']},{id:'theo',name:'Theo',skills:['evaluation','data']},
 {id:'ari',name:'Ari',skills:['product','operations']},{id:'nova',name:'Nova',skills:['accessibility','design']}
]);
export const GAPS=Object.freeze([
 {id:'G01',company:'lantern',title:'Why do first-time readers stop?',skills:['product','research'],priority:3,evidence:'A short observation plan and a first-use journey sketch.',decision:'Which onboarding question should we test next?'},
 {id:'G02',company:'lantern',title:'Can exported notes reopen offline?',skills:['engineering','privacy'],priority:2,evidence:'A minimal offline round-trip example with data-handling notes.',decision:'Is an offline prototype worth a longer investigation?'},
 {id:'G03',company:'moss',title:'Where do demand signals disagree?',skills:['systems','data'],priority:3,evidence:'A small synthetic comparison and a list of mismatched assumptions.',decision:'Which signal needs better measurement?'},
 {id:'G04',company:'moss',title:'What changes when one feed arrives late?',skills:['data','evaluation'],priority:1,evidence:'A bounded delay experiment and its limitations.',decision:'Which delay case should the next prototype handle?'},
 {id:'G05',company:'harbor',title:'Where does a service handoff break?',skills:['operations','research'],priority:3,evidence:'A handoff map and three questions for participants.',decision:'Which handoff should a voluntary pilot examine?'},
 {id:'G06',company:'harbor',title:'Can the booking flow work from a keyboard?',skills:['accessibility','design'],priority:2,evidence:'A keyboard walkthrough and a prioritized set of questions.',decision:'Which interaction needs a design revision?'},
 {id:'G07',company:'orbit',title:'Which retry rule creates duplicate work?',skills:['engineering','systems'],priority:2,evidence:'A tiny reproducible retry example and an observation log.',decision:'Which retry rule should be investigated further?'},
 {id:'G08',company:'orbit',title:'What evidence closes a reliability gap?',skills:['evaluation','privacy'],priority:1,evidence:'A proposed evidence checklist with retention boundaries.',decision:'What would justify a narrowly scoped trial?'}
]);
export function pairPlan(people,gaps,hours=2){
 if(![1,2,4].includes(hours))throw Error('Choose a one-, two-, or four-hour spike.');
 if(!Array.isArray(people)||!Array.isArray(gaps)||people.length>24||gaps.length>24)throw Error('Use a bounded planning group.');
 if(new Set(people.map(p=>p.id)).size!==people.length||new Set(gaps.map(g=>g.id)).size!==gaps.length)throw Error('Planning IDs must be unique.');
 for(const p of people)if(typeof p.id!=='string'||!Array.isArray(p.skills)||p.skills.some(s=>!Object.hasOwn(SKILLS,s)))throw Error('Choose listed research perspectives.');
 for(const g of gaps)if(typeof g.id!=='string'||!Array.isArray(g.skills)||!g.skills.length||g.skills.some(s=>!Object.hasOwn(SKILLS,s))||!Number.isFinite(g.priority))throw Error('A gap needs listed perspectives and a priority.');
 const busy=new Map(people.map(p=>[p.id,new Set()])),load=Object.fromEntries(people.map(p=>[p.id,0])),assigned=[],unassigned=[];
 const ordered=[...gaps].sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
 for(const gap of ordered){
  const eligible=[];
  for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++){
   const a=people[i],b=people[j],skills=new Set([...a.skills,...b.skills]);
   if(gap.skills.every(s=>skills.has(s))&&[a,b].every(p=>p.skills.some(s=>gap.skills.includes(s))))eligible.push([a,b]);
  }
  const candidates=[];
  for(const pair of eligible)for(let start=0;start<=4-hours;start++){
   if(pair.every(p=>Array.from({length:hours},(_,i)=>start+i).every(hour=>!busy.get(p.id).has(hour))))candidates.push({pair,start,load:pair.reduce((sum,p)=>sum+load[p.id],0),peak:Math.max(...pair.map(p=>load[p.id])),key:pair.map(p=>p.id).sort().join('/')});
  }
  candidates.sort((a,b)=>a.start-b.start||a.load-b.load||a.peak-b.peak||a.key.localeCompare(b.key));
  const chosen=candidates[0];
  if(!chosen){unassigned.push({...gap,reason:eligible.length?'No shared time remains for an eligible pair in this window.':'No two available people cover the requested perspectives.'});continue;}
  const ids=chosen.pair.map(p=>p.id);
  for(const id of ids){for(let hour=chosen.start;hour<chosen.start+hours;hour++)busy.get(id).add(hour);load[id]+=hours;}
  assigned.push({...gap,people:ids,start:9+chosen.start,end:9+chosen.start+hours,hours,status:'planned'});
 }
 return {version:1,example:true,window:{start:9,end:13},hours,assigned,unassigned,load,capacity:people.length*4,reserved:assigned.length*hours*2};
}
export function clock(hour){return String(hour).padStart(2,'0')+':00';}
