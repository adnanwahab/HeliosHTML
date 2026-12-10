import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SHIFT_TASKS,STREET_NODES,STREET_EDGES,routeBetween,shiftAt} from '../public/bioreactor-neighborhood.js';

test('the shift covers four hours with one active task and explicit completion',()=>{
  assert.equal(SHIFT_TASKS.reduce((sum,task)=>sum+task.minutes,0),240);
  assert.equal(new Set(SHIFT_TASKS.map(task=>task.id)).size,SHIFT_TASKS.length);
  for(const minute of [0,15,29.9,30,119,180,239.9]){
    const shift=shiftAt(minute);assert.equal(shift.tasks.filter(task=>task.status==='active').length,1);
    assert.equal(shift.remaining,240-minute);assert.equal(shift.complete,false);
  }
  assert.equal(shiftAt(240).tasks.every(task=>task.status==='done'),true);
  assert.equal(shiftAt(500).elapsed,240);
  assert.equal(shiftAt(-10).elapsed,0);
});

test('every task station is reachable on orthogonal connected streets',()=>{
  const edges=new Set(STREET_EDGES.flatMap(([a,b])=>[a+':'+b,b+':'+a]));
  for(const task of SHIFT_TASKS){
    assert.ok(STREET_NODES[task.node]);
    for(const start of Object.keys(STREET_NODES)){
      const route=routeBetween(start,task.node);assert.equal(route[0],start);assert.equal(route.at(-1),task.node);
      for(let i=1;i<route.length;i++){
        assert.ok(edges.has(route[i-1]+':'+route[i]));
        const a=STREET_NODES[route[i-1]],b=STREET_NODES[route[i]];assert.ok(a[0]===b[0]||a[1]===b[1]);
      }
    }
  }
  assert.throws(()=>routeBetween('missing','g'),/Unknown street node/);
});
