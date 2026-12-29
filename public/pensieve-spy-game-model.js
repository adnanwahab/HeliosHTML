// Original fictional, same-device co-op campaign. No network or private journals.
export const MAX_TEAM_HEALTH=64;
export const MAX_ROUNDS=12;
export const ACTIONS=Object.freeze({
 scout:Object.freeze({pulse:{name:'Pulse',detail:'14 damage. Pair with Cover against a Sentinel.',damage:14},trace:{name:'Trace',detail:'8 damage. Break shields; pair with Spark against a Cipher.',damage:8},veil:{name:'Veil',detail:'4 damage + 8 protection for this round.',damage:4,guard:8}}),
 anchor:Object.freeze({spark:{name:'Spark',detail:'12 damage. Pair with Trace against a Cipher.',damage:12},cover:{name:'Cover',detail:'5 damage + 12 protection for this round.',damage:5,guard:12},mend:{name:'Mend',detail:'2 damage + restore up to 16 team health.',damage:2,heal:16}})
});
const encounters=[
 ['glass-auditor','The Glass Auditor','cipher','The Station','Ari and Nova, two adult agents, meet beneath an abandoned observatory. Nova offers to share one memory. Ari asks which one Nova wants to share.'],
 ['copper-regent','The Copper Regent','sentinel','A Narrow Bridge','Their first mission ends on a narrow bridge. Ari waits until Nova is ready to cross. Neither calls patience a weakness.'],
 ['static-orchard','The Static Orchard','storm','Signal Seven','They invent a signal that means, “I need a pause.” They promise to honor it even when the mission feels urgent.'],
 ['mirror-ferryman','The Mirror Ferryman','echo','The Yellow Mug','Nova remembers a yellow mug in the safehouse. Ari remembers the terrible tea. The archive holds both versions without choosing a winner.'],
 ['velvet-firewall','The Velvet Firewall','cipher','A Pair of Gloves','Ari returns a lost pair of gloves. Inside is a note: “You do not owe me your secrets.” Nova keeps the note.'],
 ['marble-custodian','The Marble Custodian','sentinel','Rain on Glass','In the rain, Nova asks to borrow Ari’s coat. Ari says yes. Their shoulders touch beneath a tiny awning.'],
 ['rain-engine','The Rain Engine','storm','The Backstairs','A false alarm sends them to separate exits. They reunite on the backstairs, laugh, and agree that a changed plan is still a plan.'],
 ['borrowed-voice','The Borrowed Voice','echo','The Borrowed Coat','The coat comes back with a repaired button. Nova asks whether Ari would like dinner when the mission ends. Ari smiles and says yes.'],
 ['violet-cipher','The Violet Cipher','cipher','The Paper Moon','At dinner, they fold a paper moon. They leave their communicators on the table, face down, and tell each other an ordinary story.'],
 ['brass-ballroom','The Brass Ballroom','sentinel','The Unsent Letter','Ari finds an unsent letter and closes it unread. Later, Nova decides to read one line aloud. The rest stays private.'],
 ['aurora-maw','The Aurora Maw','storm','The Balcony','On a quiet balcony, Nova asks to hold Ari’s hand. Ari says yes. For a moment, the city’s signals can wait.'],
 ['echo-bellringer','The Echo Bellringer','echo','A Second Name','They trade the nicknames they used as children. The archive marks them as chosen memories, never as identities to expose.'],
 ['paper-eclipse','The Paper Eclipse','cipher','The Unlatched Door','A safehouse door is left unlatched. They check it together, then change the lock. Care becomes a task they share.'],
 ['harbor-colossus','The Harbor Colossus','sentinel','The Quiet Room','After a difficult mission, Ari asks for a quiet evening. Nova stays nearby without asking for an explanation.'],
 ['thunder-loom','The Thunder Loom','storm','The False Ending','A forged memory claims that one of them betrayed the other. They compare the evidence instead of treating the loudest story as truth.'],
 ['waking-double','The Waking Double','echo','The Honest Version','Nova admits being afraid. Ari admits the same. The honest version is smaller than the legend, and much easier to carry together.'],
 ['silent-index','The Silent Index','cipher','The Unwritten Page','They leave a page empty in the archive. Not every experience needs to be recorded. Some memories can belong only to the people who lived them.'],
 ['lattice-sovereign','The Lattice Sovereign','sentinel','A Hand Offered','At the final approach, Ari offers a hand rather than a command. Nova takes it. They enter the last corridor together.'],
 ['crown-of-weather','The Crown of Weather','storm','The Last Gate','The archive asks for a final secret. They refuse the bargain. A shared future does not require surrendering every private part of a life.'],
 ['last-rememberer','The Last Rememberer','echo','The Great Unlock','The last memory opens by mutual choice. Nova asks whether Ari wants to make the next one together. Ari says yes. They kiss, then step into a future neither has recorded yet.']
];
export const BOSSES=Object.freeze(encounters.map(([id,name,type,memoryTitle,fragment],index)=>Object.freeze({id,name,type,memoryTitle,fragment,maxHealth:43+Math.floor(index/4)*6+(type==='storm'?5:0),maxShield:type==='cipher'?18+Math.floor(index/4)*2:type==='sentinel'?10+Math.floor(index/4):type==='echo'?30:0,initialShield:type==='echo'?0:type==='cipher'?18+Math.floor(index/4)*2:type==='sentinel'?10+Math.floor(index/4):0})));
export const MECHANICS=Object.freeze({cipher:{name:'Cipher',hint:'Trace breaks the cipher shell. Trace + Spark adds an 8-damage opening. Without Trace, the shell regrows by 6.'},sentinel:{name:'Sentinel',hint:'Pulse + Cover breaks the stance and adds 12 damage. Other pairs meet 5 points of armor.'},storm:{name:'Storm',hint:'Every third round brings a larger burst. Veil and Cover can combine their protection.'},echo:{name:'Echo',hint:'Repeating Ari’s previous move adds 14 enemy shield. Change the Scout’s move to keep an opening.'}});
function makeEncounter(index,fragments=[]){
 const boss=BOSSES[index];
 return{index,phase:'planning',round:1,teamHealth:MAX_TEAM_HEALTH,bossHealth:boss.maxHealth,shield:boss.initialShield,choices:{scout:null,anchor:null},lastScout:null,fragments:[...fragments],feedback:['Choose a move for Ari and a move for Nova, then resolve the round.']};
}
export function createGame(){return makeEncounter(0);}
export function currentBoss(state){if(!Number.isInteger(state.index)||!BOSSES[state.index])throw new RangeError('Unknown encounter.');return BOSSES[state.index];}
export function bossIntent(state){
 const boss=currentBoss(state),rank=Math.floor(state.index/4);
 if(boss.type==='storm')return state.round%3===0?{name:'Storm burst',damage:28+rank,detail:'A larger pulse is coming this round. Protection reduces the damage.'}:{name:'Gathering charge',damage:8+rank,detail:'The storm is gathering. Every third round is a larger burst.'};
 if(boss.type==='sentinel')return{name:'Counterpunch',damage:13+rank,detail:'The Sentinel holds its stance. Pulse + Cover opens it.'};
 if(boss.type==='echo')return{name:'Returned pulse',damage:14+rank,detail:'The Echo watches Ari’s previous move. Change the pattern.'};
 return{name:'Cipher pulse',damage:8+rank,detail:'The cipher shell will regrow unless Ari uses Trace.'};
}
export function chooseAction(state,role,action){
 if(state.phase!=='planning')throw new Error('This encounter is not accepting moves.');
 if(!Object.hasOwn(ACTIONS,role)||!Object.hasOwn(ACTIONS[role],action))throw new RangeError('Choose a listed move for this role.');
 return{...state,choices:{...state.choices,[role]:action}};
}
export function resolveRound(state){
 if(state.phase!=='planning')throw new Error('This encounter is not accepting moves.');
 if(!state.choices.scout||!state.choices.anchor)throw new Error('Both players must choose a move first.');
 const boss=currentBoss(state),scout=state.choices.scout,anchor=state.choices.anchor,a=ACTIONS.scout[scout],b=ACTIONS.anchor[anchor],intent=bossIntent(state);
 let shield=state.shield,damage=a.damage+b.damage,teamHealth=Math.min(MAX_TEAM_HEALTH,state.teamHealth+(b.heal||0));
 const feedback=[`Ari uses ${a.name}; Nova uses ${b.name}.`];
 if(scout==='trace'){const removed=boss.type==='cipher'?shield:Math.min(8,shield);shield-=removed;if(removed)feedback.push(`Trace removes ${removed} shield.`);}
 if(boss.type==='cipher'&&scout==='trace'&&anchor==='spark'){damage+=8;feedback.push('Shared signal: Trace + Spark opens the cipher for 8 extra damage.');}
 if(boss.type==='sentinel'){
  if(scout==='pulse'&&anchor==='cover'){shield=0;damage+=12;feedback.push('Crosswind: Pulse + Cover breaks the stance and adds 12 damage.');}
  else{damage=Math.max(0,damage-5);feedback.push('The Sentinel’s armor absorbs 5 damage.');}
 }
 if(boss.type==='echo'&&scout===state.lastScout){shield=Math.min(boss.maxShield,shield+14);feedback.push('The repeated Scout move gives the Echo 14 shield, up to its limit.');}
 const absorbed=Math.min(shield,damage);shield-=absorbed;
 const healthDamage=Math.min(state.bossHealth,Math.max(0,damage-absorbed)),bossHealth=state.bossHealth-healthDamage;
 feedback.push(`${boss.name} loses ${absorbed} shield and ${healthDamage} health.`);
 if(b.heal)feedback.push(`Mend restores ${teamHealth-state.teamHealth} team health.`);
 let phase='planning',fragments=state.fragments;
 if(bossHealth===0){
  fragments=[...state.fragments,{id:boss.id,title:boss.memoryTitle,text:boss.fragment}];
  phase=fragments.length===BOSSES.length&&state.index===BOSSES.length-1?'unlocked':'victory';
  feedback.push(`Gate ${state.index+1} cleared. Memory recovered: ${boss.memoryTitle}.`);
 }else{
  const protection=(a.guard||0)+(b.guard||0),taken=Math.max(0,intent.damage-protection);
  teamHealth=Math.max(0,teamHealth-taken);feedback.push(`${intent.name}: ${intent.damage} incoming − ${Math.min(intent.damage,protection)} protection = ${taken} team damage.`);
  if(boss.type==='cipher'&&scout!=='trace'){shield=Math.min(boss.maxShield,shield+6);feedback.push('The cipher shell regrows by up to 6 shield.');}
  if(teamHealth===0){phase='defeat';feedback.push('The shared signal fades. Retry this gate with a different pair of moves.');}
  else if(state.round>=MAX_ROUNDS){phase='defeat';feedback.push('The gate closes after 12 rounds. Retry this encounter; recovered memories stay with you.');}
 }
 return{...state,phase,teamHealth,bossHealth,shield,fragments,round:phase==='planning'?state.round+1:state.round,choices:{scout:null,anchor:null},lastScout:scout,feedback:feedback.slice(-8)};
}
export function nextBoss(state){
 if(state.phase!=='victory'||state.fragments.length!==state.index+1||state.index>=BOSSES.length-1)throw new Error('Clear the current gate before continuing.');
 return makeEncounter(state.index+1,state.fragments);
}
export function retryBoss(state){if(!['planning','defeat'].includes(state.phase))throw new Error('Continue from a completed gate.');return makeEncounter(state.index,state.fragments);}
