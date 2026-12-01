import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CLAUSES,C04_REVISION} from '../public/planetary-consensus-draft.js';
import {MODELED_CLAUSE,MODEL_AXIS,POPULATION,SAMPLE_SIZE,V1_EFFECTS,V2_EFFECTS,runMatched,sampleVote,verifyPair} from '../public/planetary-consensus-model.js';
const replay=JSON.parse(readFileSync(new URL('../public/planetary-consensus-replay.json',import.meta.url),'utf8'));

test('an exact, versioned five-clause draft binds just one assumption',()=>{
  assert.deepEqual(CLAUSES.map(c=>c.id),['C01','C02','C03','C04','C05']);
  assert.equal(MODELED_CLAUSE,'C04');
  assert.match(CLAUSES.find(c=>c.id===MODELED_CLAUSE).body,/cost estimate/);
  assert.match(C04_REVISION,/\$50,000.*\$40,000/);
  assert.deepEqual(V1_EFFECTS.flatMap((x,i)=>x!==V2_EFFECTS[i]?[i]:[]),[MODEL_AXIS]);
  assert.ok(CLAUSES.every(c=>c.review.length>0));
});

test('verification rejects mismatched reconciliation, settings and electorate',()=>{
  assert.equal(verifyPair(replay).population,8_000_000);
  assert.throws(()=>verifyPair({...replay,population:POPULATION-1}));
  assert.throws(()=>verifyPair({...replay,matrix:replay.matrix.map((n,i)=>i===0?n-1:i===1?n+1:n)}));
  assert.throws(()=>verifyPair({...replay,seed:0}));
  assert.throws(()=>verifyPair({...replay, effects:{v1:null, v2:V2_EFFECTS}}));
});

test('all eight million matched IDs are actually evaluated and reproduce the saved totals',()=>{
  let count=0,cursor=0;
  const live=runMatched(n=>{assert.ok(n>cursor);cursor=n;count++;});
  assert.equal(cursor,POPULATION);
  assert.ok(count>1);
  assert.deepEqual(live,replay);
});

test('sample identities produce deterministic bounded votes without being the tally',()=>{
  assert.ok(SAMPLE_SIZE<POPULATION);
  for (const i of [0,141,SAMPLE_SIZE-1]){
    assert.ok([0,1,2].includes(sampleVote(i,1)));
    assert.equal(sampleVote(i,2),sampleVote(i,2));
  }
  assert.throws(()=>sampleVote(SAMPLE_SIZE,2));
});
