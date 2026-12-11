import {test} from 'node:test';import assert from 'node:assert/strict';import {PEOPLE,GAPS,pairPlan} from '../public/gap-finder-model.js';
test('every allocation has two distinct relevant people, full perspective coverage, and no overlap',()=>{
 const result=pairPlan(PEOPLE,GAPS,2),busy=new Map(PEOPLE.map(p=>[p.id,new Set()]));assert.ok(result.assigned.length>0);
 for(const spike of result.assigned){assert.equal(new Set(spike.people).size,2);assert.equal(spike.people.length,2);assert.equal(spike.end-spike.start,2);assert.ok(spike.start>=9&&spike.end<=13);const pair=spike.people.map(id=>PEOPLE.find(p=>p.id===id)),skills=new Set(pair.flatMap(p=>p.skills));assert.ok(spike.skills.every(s=>skills.has(s)));assert.ok(pair.every(p=>p.skills.some(s=>spike.skills.includes(s))));for(const id of spike.people)for(let h=spike.start;h<spike.end;h++){assert.ok(!busy.get(id).has(h));busy.get(id).add(h);}}
 assert.equal(result.assigned.length+result.unassigned.length,GAPS.length);assert.equal(result.reserved,Object.values(result.load).reduce((a,b)=>a+b,0));assert.ok(Object.values(result.load).every(n=>n<=4));assert.ok(result.reserved<=result.capacity);
});
test('one available person cannot be silently assigned as a research pair',()=>{
 const plan=pairPlan([PEOPLE[0]],GAPS,1);assert.equal(plan.assigned.length,0);assert.equal(plan.unassigned.length,GAPS.length);assert.ok(plan.unassigned.every(g=>/No two available people/.test(g.reason)));
});
test('higher-priority gaps get shared time first and capacity failures remain visible',()=>{
 const people=[{id:'a',skills:['research']},{id:'b',skills:['product']}],gaps=[{id:'low',skills:['research','product'],priority:1},{id:'high',skills:['research','product'],priority:3}];const result=pairPlan(people,gaps,4);assert.equal(result.assigned[0].id,'high');assert.equal(result.assigned.length,1);assert.equal(result.unassigned[0].id,'low');assert.match(result.unassigned[0].reason,/No shared time/);
});
test('all timeboxes stay within the window and planning leaves inputs unchanged',()=>{
 const before=JSON.stringify({PEOPLE,GAPS});for(const hours of [1,2,4]){const a=pairPlan(PEOPLE,GAPS,hours),b=pairPlan(PEOPLE,GAPS,hours);assert.deepEqual(a,b);assert.ok(a.assigned.every(s=>s.end-s.start===hours&&s.start>=9&&s.end<=13));}assert.equal(JSON.stringify({PEOPLE,GAPS}),before);assert.equal(pairPlan([],[],2).reserved,0);
});
test('invalid duration, duplicate IDs and unsupported perspectives fail clearly',()=>{
 assert.throws(()=>pairPlan(PEOPLE,GAPS,3),/one-, two-, or four-hour/);assert.throws(()=>pairPlan([PEOPLE[0],PEOPLE[0]],GAPS),/unique/);assert.throws(()=>pairPlan(PEOPLE,[{id:'x',skills:['unknown'],priority:1}]),/listed perspectives/);
});
