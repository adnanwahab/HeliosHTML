import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BRAINDANCE_SCENE,legalLatencyModel} from '../public/braindance-legal.js';
test('the fictional scene preserves the requested source and scene selection',()=>{
  const url=new URL(BRAINDANCE_SCENE);assert.equal(url.origin,'https://digital-pensieve.fly.dev');assert.equal(url.pathname,'/braindance/webgpu-lab.html');assert.equal(url.searchParams.get('scene'),'cp2077-yorinobu-suite');
});
test('changing one synthetic delay changes only the records stage and the modeled total',()=>{
  const a=legalLatencyModel(18),b=legalLatencyModel(5);assert.equal(a.total,66);assert.equal(b.total,53);assert.equal(a.total-b.total,13);assert.equal(a.synthetic,true);
  assert.deepEqual(a.phases.filter(p=>p.id!=='records').map(p=>p.days),b.phases.filter(p=>p.id!=='records').map(p=>p.days));
  for(const model of[a,b,legalLatencyModel(0),legalLatencyModel(90)]){let end=0;for(const phase of model.phases){assert.equal(phase.start,end);assert.ok(phase.end>=phase.start);end=phase.end;}assert.equal(end,model.total);assert.ok(model.total<=140);assert.match(model.basis,/not court statistics/);}
});
test('the model rejects unbounded or non-numeric inputs',()=>{for(const value of[-1,91,3.5,NaN,Infinity,'20',null])assert.throws(()=>legalLatencyModel(value));});
