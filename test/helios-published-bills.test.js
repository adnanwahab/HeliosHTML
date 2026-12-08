import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const catalog=JSON.parse(read('public/helios-published-bills.json'));

test('public display has only positions 1 to 15',()=>{
 assert.equal(catalog.capacity,100);
 assert.equal(catalog.slots.length,15);
 assert.deepEqual(catalog.slots.map(s=>s.number),Array.from({length:15},(_,i)=>i+1));
 assert.deepEqual(catalog.slots.filter(s=>!s.title).map(s=>s.number),[10,13]);
 assert.equal(catalog.slots.filter(s=>s.title).length,13);
 assert.equal(catalog.publishedDraftCount,13);
 for(const s of catalog.slots)assert.equal(s.status,s.title?'editorial_draft':'unassigned');
});

test('Lunar #104 is a separate game prototype',()=>{
 assert.equal(catalog.prototypes.length,1);
 assert.equal(catalog.prototypes[0].conceptNumber,104);
 assert.equal(catalog.prototypes[0].status,'game_prototype_not_published_bill');
 assert.match(read('public/lunar-city-design-challenge.html'),/Lunar City Design Challenge/);
});

test('visitor URLs resolve to the public list',()=>{
 const config=read('netlify.toml');
 for(const route of ['/laws','/votes','/heliosai_acts_orbit','/heliosai_acts_orbit.html','/helios_100_frontend_demo.html','/law-atlas.html']){
   assert.ok(config.includes('from = "'+route+'"\n  to = "/public/helios-published-laws.html"'),'missing route '+route);
 }
 const page=read('public/helios-published-laws.html');
 assert.match(page,/helios-published-bills\.json/);
 assert.match(page,/Lunar City Design Challenge/);
 assert.doesNotMatch(page,/118 Acts|115 Acts|100 original Acts/);
});
