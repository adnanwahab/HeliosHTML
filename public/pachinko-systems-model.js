// A discrete routing analogy, not a physical or predictive model of these systems.
export const SYSTEMS = Object.freeze({
  ideas:{title:'Ideas & institutions',unit:'ideas',input:'Everyday concerns',gate:'Review capacity',outputs:['Archive','Reframe','Explore','Pilot','Adopt','Expand','Share'],question:'What happens when more ideas arrive than people can review?',note:'A path is an authored analogy for a proposal workflow, not a score of an idea’s value.'},
  care:{title:'Care & appointments',unit:'requests',input:'Requests for care',gate:'Available appointments',outputs:['Follow-up','Support','Triage','Visit','Referral','Plan','Return'],question:'Would more capacity or a different route reduce the queue?',note:'These interchangeable tokens do not model patients, clinical urgency, or treatment outcomes.'},
  learning:{title:'Learning & discovery',unit:'attempts',input:'Questions & practice',gate:'Feedback capacity',outputs:['Revisit','Ask','Practice','Connect','Explain','Apply','Teach'],question:'How can another attempt change the route through learning?',note:'The bins are different learning activities, not a ranking of people or ability.'},
  supply:{title:'Supply chains',unit:'orders',input:'Incoming orders',gate:'Packing capacity',outputs:['Local','North','South','East','West','Remote','Return'],question:'When does adding arrivals stop increasing completed deliveries?',note:'The board omits prices, inventories, geography, and real transport constraints.'},
  ecology:{title:'Ecological cycles',unit:'parcels',input:'Illustrative nutrient parcels',gate:'Processing capacity',outputs:['Soil','Roots','Leaves','Grazers','Fungi','Water','Air'],question:'How does recirculation change the amount still inside a system?',note:'A schematic cycle, not a food-web, nutrient-budget, or ecosystem forecast.'},
  computing:{title:'Computing & services',unit:'jobs',input:'Incoming jobs',gate:'Worker capacity',outputs:['Read','Parse','Cache','Compute','Store','Respond','Retry'],question:'What if retries arrive faster than workers can finish them?',note:'Real workloads have different costs and dependencies; these tokens are identical.'},
  energy:{title:'Energy pathways',unit:'units',input:'Illustrative resource units',gate:'Conversion capacity',outputs:['Light','Heat','Motion','Storage','Industry','Homes','Other'],question:'Which flows grow when the routing tendency changes?',note:'Tokens are abstract units. This is not an energy-conserving thermodynamic simulation.'},
  community:{title:'Community projects',unit:'requests',input:'People bringing requests',gate:'Coordination capacity',outputs:['Listen','Connect','Repair','Create','Gather','Learn','Revisit'],question:'What changes when coordination becomes the limiting step?',note:'No real participants, priorities, or public votes are represented.'},
  custom:{title:'Your own system',unit:'tokens',input:'Your input',gate:'Your bottleneck',outputs:['Path A','Path B','Path C','Path D','Path E','Path F','Path G'],question:'What is a token, a decision, a delay, and an outcome in your system?',note:'Use the board as a conversation aid. A useful analogy still needs evidence and domain-specific structure.'}
});
export const ROWS=6,MAX_TOKENS=180;
const bounded=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
export function parameters(input={}){return {rate:bounded(input.rate,0,8,3),bias:bounded(input.bias,.1,.9,.5),capacity:bounded(input.capacity,1,8,3),feedback:bounded(input.feedback,0,.6,.15)};}
export function randomStream(seed=42){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
export function makePath(random,bias=.5){
  let column=0;const points=[{x:.5,y:.045}];
  for(let row=0;row<ROWS;row++){points.push({x:.5+(column-row/2)*.105,y:.17+row*.105});if(random()<bias)column++;}
  points.push({x:.5+(column-ROWS/2)*.105,y:.90});return {points,bin:column};
}
export function createSimulation(seed=42){return {random:randomStream(seed),time:0,tokens:[],queue:[],gateCredit:0,arrivals:0,injected:0,exited:0,passes:0,returns:0,blocked:0,nextId:1,bins:Array(ROWS+1).fill(0)};}
export function injectToken(state,input={}){
  if(state.tokens.length>=MAX_TOKENS){state.blocked++;return false;}
  const p=parameters(input);state.tokens.push({id:state.nextId++,...makePath(state.random,p.bias),segment:0,progress:0,waiting:false,cycles:0});state.injected++;return true;
}
export function advance(state,delta,input={},automatic=true){
  const p=parameters(input),dt=bounded(delta,0,.05,0);state.time+=dt;
  if(automatic){state.arrivals+=dt*p.rate;while(state.arrivals>=1-1e-9){injectToken(state,p);state.arrivals=Math.max(0,state.arrivals-1);}}
  state.gateCredit=Math.min(1,state.gateCredit+dt*p.capacity);
  if(state.queue.length&&state.gateCredit>=1){const id=state.queue.shift(),token=state.tokens.find(t=>t.id===id);if(token)token.waiting=false;state.gateCredit=0;}
  const remove=new Set();
  for(const token of state.tokens){
    if(token.waiting)continue;token.progress+=dt/.37;
    if(token.progress<1)continue;token.progress=0;token.segment++;
    if(token.segment===4){token.waiting=true;state.queue.push(token.id);continue;}
    if(token.segment<token.points.length-1)continue;
    state.bins[token.bin]++;state.passes++;
    if(state.random()<p.feedback){Object.assign(token,makePath(state.random,p.bias),{segment:0,progress:0,cycles:token.cycles+1});state.returns++;}
    else{remove.add(token.id);state.exited++;}
  }
  state.tokens=state.tokens.filter(t=>!remove.has(t.id));return state;
}
export function tokenPosition(token){
  const a=token.points[token.segment],b=token.points[Math.min(token.segment+1,token.points.length-1)];
  if(token.waiting)return {...a};
  const t=Math.max(0,Math.min(1,token.progress));return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-.012*Math.sin(Math.PI*t)};
}
