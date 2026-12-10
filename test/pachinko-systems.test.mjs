import {test} from 'node:test';import assert from 'node:assert/strict';
import {SYSTEMS,ROWS,MAX_TOKENS,parameters,createSimulation,injectToken,advance,tokenPosition,makePath,randomStream} from '../public/pachinko-systems-model.js';
const run=(model,p,seconds,automatic=true)=>{for(let i=0;i<seconds*40;i++)advance(model,.025,p,automatic);return model;};
test('seeded routes stay inside the board and respond to routing tendency',()=>{
 const a=randomStream(12),b=randomStream(12);assert.deepEqual(makePath(a,.5),makePath(b,.5));
 assert.equal(makePath(()=>0,.5).bin,ROWS);assert.equal(makePath(()=>1,.5).bin,0);
 for(let i=0;i<100;i++){const path=makePath(a,.5);assert.equal(path.points.length,8);for(const p of path.points)assert.ok(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);}
});
test('flow conserves external tokens and completed passages even with feedback',()=>{
 const m=run(createSimulation(),{rate:8,capacity:2,feedback:.6},90);
 assert.equal(m.injected,m.exited+m.tokens.length);assert.equal(m.passes,m.exited+m.returns);assert.equal(m.bins.reduce((a,b)=>a+b,0),m.passes);
 assert.ok(m.tokens.length<=MAX_TOKENS);assert.equal(new Set(m.queue).size,m.queue.length);assert.ok(m.queue.every(id=>m.tokens.some(t=>t.id===id&&t.waiting)));
 for(const t of m.tokens){const p=tokenPosition(t);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));}
});
test('a capacity bottleneck creates a queue and a faster gate reduces it',()=>{
 const slow=run(createSimulation(),{rate:5,capacity:1,feedback:0},20),fast=run(createSimulation(),{rate:5,capacity:8,feedback:0},20);
 assert.ok(slow.queue.length>fast.queue.length);assert.ok(fast.exited>slow.exited);
});
test('manual injections finish without automatic arrivals and nine lenses have seven outcomes',()=>{
 const m=createSimulation();injectToken(m,{feedback:0});run(m,{rate:0,capacity:8,feedback:0},6,false);assert.equal(m.exited,1);assert.equal(m.tokens.length,0);
 assert.equal(Object.keys(SYSTEMS).length,9);for(const lens of Object.values(SYSTEMS))assert.equal(lens.outputs.length,7);
 assert.deepEqual(parameters({rate:999,bias:-2,capacity:Infinity,feedback:2}),{rate:8,bias:.1,capacity:3,feedback:.6});
});
test('one second of fixed steps admits the selected integer arrival rate',()=>{
 for(let rate=0;rate<=8;rate++){const m=run(createSimulation(),{rate,capacity:8,feedback:0},1);assert.equal(m.injected,rate);}
});
