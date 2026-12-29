import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HOWS,NEIGHBORHOODS,MIN_DEMO_SAMPLE,scoreFor,scoreColor,metricSummary} from '../public/neighborhood-hows-data.js';

test('the draft question set has thirteen unique dimensions and synthetic neighborhood aggregates',()=>{
  assert.equal(HOWS.length,13);assert.deepEqual(HOWS.slice(0,12).map(how=>how.label),['Climate','Water','Shelter','Cooperation','Education','Ecology','Pollution','Energy','Population','Rights','Health','Food']);assert.equal(HOWS[12].heliosAddition,true);assert.equal(new Set(HOWS.map(how=>how.id)).size,13);
  assert.ok(HOWS.every(how=>how.question.startsWith('How ')&&how.question.endsWith('?')));
  assert.equal(NEIGHBORHOODS.length,24);assert.equal(new Set(NEIGHBORHOODS.map(item=>item.id)).size,24);
  for(const item of NEIGHBORHOODS){assert.equal(item.synthetic,true);assert.ok(item.position[0]>=-180&&item.position[0]<=180);assert.ok(item.position[1]>=-85&&item.position[1]<=85);assert.ok(Number.isInteger(item.sample));}
});

test('scores below the illustrative sample threshold are omitted from delivered data',()=>{
  const suppressed=NEIGHBORHOODS.filter(item=>item.sample<MIN_DEMO_SAMPLE);
  assert.equal(suppressed.length,3);
  for(const item of suppressed){assert.equal(item.scores,null);for(const how of HOWS)assert.equal(scoreFor(item,how.id),null);}
  for(const item of NEIGHBORHOODS.filter(item=>item.sample>=MIN_DEMO_SAMPLE)){
    assert.deepEqual(Object.keys(item.scores),HOWS.map(how=>how.id));
    for(const how of HOWS){const score=scoreFor(item,how.id);assert.ok(Number.isFinite(score)&&score>=0&&score<=100);}
  }
});

test('map metric summaries exclude withheld values and invalid metrics do not produce scores',()=>{
  for(const how of HOWS){const summary=metricSummary(how.id);assert.equal(summary.shown,21);assert.equal(summary.withheld,3);assert.ok(summary.average>=0&&summary.average<=100);}
  assert.equal(scoreFor(NEIGHBORHOODS[0],'unknown'),null);
  assert.deepEqual(metricSummary('unknown'),{shown:0,withheld:24,average:null});
});

test('map colors distinguish missing values, clamp the visible scale, and change with the selected metric',()=>{
  assert.deepEqual(scoreColor(null),[112,128,136,190]);
  assert.deepEqual(scoreColor(-20),scoreColor(0));assert.deepEqual(scoreColor(120),scoreColor(100));
  const record=NEIGHBORHOODS[0];assert.notDeepEqual(scoreColor(scoreFor(record,'health')),scoreColor(scoreFor(record,'energy')));
});
