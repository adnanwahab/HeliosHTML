import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOSSES,MAX_TEAM_HEALTH,MAX_ROUNDS,createGame,currentBoss,bossIntent,chooseAction,resolveRound,nextBoss,retryBoss} from '../public/pensieve-spy-game-model.js';
function play(state,scout,anchor){return resolveRound(chooseAction(chooseAction(state,'scout',scout),'anchor',anchor));}
function win(state){
 for(let round=0;state.phase==='planning'&&round<MAX_ROUNDS;round++){
  const type=currentBoss(state).type;
  state=play(state,type==='cipher'?'trace':type==='echo'&&state.lastScout==='pulse'?'trace':'pulse',type==='cipher'?'spark':'cover');
 }
 assert.equal(state.phase,state.index===19?'unlocked':'victory');return state;
}
test('the original campaign contains 20 unique encounters, memories, and four mechanics',()=>{
 assert.equal(BOSSES.length,20);for(const field of ['id','name','memoryTitle','fragment'])assert.equal(new Set(BOSSES.map(boss=>boss[field])).size,20);
 assert.deepEqual([...new Set(BOSSES.map(boss=>boss.type))].sort(),['cipher','echo','sentinel','storm']);
});
test('both local players must make a valid choice before a round resolves',()=>{
 const start=createGame();assert.throws(()=>resolveRound(start),/Both players/);
 const one=chooseAction(start,'scout','trace');assert.throws(()=>resolveRound(one),/Both players/);assert.equal(start.choices.scout,null);
 assert.throws(()=>chooseAction(start,'anchor','trace'),RangeError);assert.throws(()=>chooseAction(start,'stranger','pulse'),RangeError);
 const result=play(start,'trace','spark');assert.equal(result.round,2);assert.deepEqual(result.choices,{scout:null,anchor:null});assert.equal(result.bossHealth,BOSSES[0].maxHealth-28);assert.equal(result.shield,0);
});
test('sentinel teamwork opens armor and a storm telegraphs its third-round burst',()=>{
 const sentinel=nextBoss(win(createGame())),opened=play(sentinel,'pulse','cover');assert.equal(opened.shield,0);assert.equal(opened.bossHealth,currentBoss(sentinel).maxHealth-31);
 const storm=nextBoss(win(sentinel));assert.equal(currentBoss(storm).type,'storm');assert.ok(bossIntent({...storm,round:3}).damage>bossIntent(storm).damage);
});
test('retries preserve earned fragments and restore only the current battle',()=>{
 const state=nextBoss(win(createGame())),damaged=play(state,'trace','spark'),retry=retryBoss(damaged);
 assert.equal(retry.index,1);assert.equal(retry.fragments.length,1);assert.equal(retry.round,1);assert.equal(retry.teamHealth,MAX_TEAM_HEALTH);assert.equal(retry.bossHealth,BOSSES[1].maxHealth);
 assert.throws(()=>nextBoss(createGame()),/Clear/);assert.throws(()=>retryBoss(win(createGame())),/Continue/);
});
test('stalled encounters have bounded rounds and health, with a retry path',()=>{
 let state=createGame();for(let i=0;state.phase==='planning'&&i<MAX_ROUNDS;i++)state=play(state,'veil','cover');
 assert.equal(state.phase,'defeat');assert.equal(state.round,MAX_ROUNDS);assert.ok(state.teamHealth>=0&&state.teamHealth<=MAX_TEAM_HEALTH);assert.ok(state.shield>=0&&state.shield<=BOSSES[0].maxShield);
 assert.equal(retryBoss(state).phase,'planning');assert.equal(state.fragments.length,0);
});
test('the Great Unlock is reached only after all 20 campaign victories',()=>{
 let state=createGame();for(let index=0;index<20;index++){
  assert.equal(state.index,index);assert.notEqual(state.phase,'unlocked');state=win(state);
  assert.equal(state.fragments.length,index+1);assert.ok(state.teamHealth>0&&state.teamHealth<=MAX_TEAM_HEALTH);assert.equal(state.bossHealth,0);assert.ok(state.shield>=0);
  if(index<19){assert.equal(state.phase,'victory');state=nextBoss(state);}
 }
 assert.equal(state.phase,'unlocked');assert.equal(new Set(state.fragments.map(fragment=>fragment.id)).size,20);assert.throws(()=>nextBoss(state),/Clear/);
});
