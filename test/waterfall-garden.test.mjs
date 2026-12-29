import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read = file => readFileSync(new URL('../public/'+file, import.meta.url), 'utf8');

test('Bill 9 keeps the Arcology Simulator and includes Waterfall Garden', () => {
  const bill=JSON.parse(read('helios-published-bills.json')).slots.find(s=>s.number===9);
  assert.equal(bill.demo,'/public/arcology-simulator.html');
  assert.equal(bill.waterfallDemo,'/public/waterfall-garden.html');
  const gallery=read('helios-published-laws.html');
  assert.ok(gallery.includes(bill.waterfallDemo));
  assert.match(gallery,/frame\.src=link\.href\+'\?embed=1'/);
  const html=read('waterfall-garden.html');
  assert.match(html,/<title>move the plants and rocks to change the water<\/title>/);
  for(const file of ['style.css','garden.js','cascade.js','ambience.js','gorge.webp','riverbed.webp']){
    const path='waterfall-garden/'+file;
    assert.ok(html.includes('./'+path));
    const bytes=readFileSync(new URL('../public/'+path,import.meta.url));
    assert.ok(bytes.byteLength>0);
    if(file.endsWith('.webp'))assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
});

function simulation() {
  // Stub the drawing surfaces. The actual solver still traces each jet,
  // samples the collision profile and computes splash and pool impact.
  const context={
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
  };
  const document={createElement:()=>({getContext:()=>context})};
  const Cascade=runInNewContext(read('waterfall-garden/cascade.js')+'\nCascade',{document});
  const sim=new Cascade();
  sim.resize(620);
  sim.composite=()=>{};
  return sim;
}

test('moving an obstacle opens the previous channel and splits the next',()=>{
  const sim=simulation();
  const stone={id:0,cx:290,base:598,h:90,w:112,split:0,contacts:[],profile:new Float32Array(256)};
  function sample(x){
    stone.cx=x;
    sim.barriers([stone]);
    sim.fall(.3,[stone]);
    assert.ok(stone.inLeft>0 && stone.inRight>0);
    const near=sim.impact.slice(282-sim.x0,298-sim.x0);
    return near.reduce((a,b)=>a+b,0);
  }
  const blocked=sample(290);
  assert.ok(sample(430)>blocked);
});

test('a closed inlet drains after the remaining water reaches the pool',()=>{
  const sim=simulation();
  sim.barriers([]);
  sim.setRate(0,0);
  sim.fall(.16,[]);
  assert.ok(sim.impact.some(n=>n>0));
  sim.fall(2,[]);
  assert.ok(sim.impact.every(n=>n===0));
  assert.ok(sim.density.every(n=>n===0));
});

test('the standalone waterfall shares the Bill 9 delivery plan',async()=>{
  const {buildPlanManifest}=await import('../scripts/build-delivery.mjs');
  const catalog=JSON.parse(read('helios-published-bills.json'));
  const {routes,bills}=buildPlanManifest(catalog);
  assert.equal(routes['/public/waterfall-garden.html'],bills[9]);
  assert.equal(routes['/public/arcology-simulator.html'],bills[9]);
});
