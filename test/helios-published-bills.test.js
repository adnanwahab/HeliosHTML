import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const catalog=JSON.parse(read('public/helios-published-bills.json'));

test('public design display has 23 published slots, preserving bill IDs 1–22 and 100',()=>{
 assert.equal(catalog.capacity,100);
 assert.equal(catalog.schemaVersion,2);
 assert.equal(catalog.slots.length,23);
 assert.deepEqual(catalog.slots.map(s=>s.number),[...Array.from({length:22},(_,i)=>i+1),100]);
 assert.deepEqual(catalog.slots.filter(s=>!s.title).map(s=>s.number),[15]);
 assert.equal(catalog.slots.filter(s=>s.title).length,22);
 assert.equal(catalog.publishedDraftCount,22);
 for(const s of catalog.slots)assert.equal(s.status,s.title?'editorial_draft':'unassigned');
 assert.match(catalog.slots[0].title,/Free Weed/);
 assert.match(catalog.slots[1].title,/Neuralink/);
 assert.equal(catalog.slots[1].demo,'/public/pensieve-311-bill.html');
 assert.equal(catalog.slots[1].connectomeDemo,'/public/connectome-webgpu.html');
 assert.equal(catalog.slots[1].museumDemo,'https://digital-pensieve.fly.dev/');
 assert.equal(catalog.slots[1].dailyQuestDemo,'/public/daily-quest.html');
 assert.match(catalog.slots[2].title,/UBI/);
 assert.match(catalog.slots[8].title,/Arcology/);
 assert.equal(catalog.slots[11].title,'Courtroom of the Future');
 assert.equal(catalog.slots[11].demo,'/public/courtroom-of-the-future.html');
 assert.match(catalog.slots[16].title,/Psychohistory/);
 assert.match(catalog.slots[17].title,/SimTube/);
 assert.equal(catalog.slots[17].demo,'/simtube');
 const globalConsensus=catalog.slots.find(slot=>slot.number===19);
 assert.equal(globalConsensus.title,'Global Consensus');
 assert.equal(globalConsensus.demo,'/public/global-consensus.html');
 assert.match(globalConsensus.summary,/Digital Pensieve.*Helios.*Civic Synthesis.*HappyBearLandia/);
 assert.match(globalConsensus.safeguards,/integration remains proposed/);
 const reactors=catalog.slots.find(slot=>slot.number===22);
 assert.equal(reactors.title,'Biotech Reactors in Every City · 10× Medical Research Funding');
 assert.match(reactors.summary,/10\s*[×x]|tenfold|ten times/i);
 assert.match(reactors.summary,/medical|research/i);
 assert.equal(reactors.demo,'/public/bioreactor-neighborhood.html');
 assert.match(read('public/feature-carousel.js'),/page: '\.\/happybearlandia-bioreactors\.html'/);
 const longevity=catalog.slots.find(slot=>slot.number===20);
 assert.equal(longevity.title,'Longevity Clock · Zerg Biotech Research');
 assert.equal(longevity.demo,'/public/longevity-clock.html');
 assert.match(longevity.summary,/2027–2036/);
 assert.match(longevity.summary,/fictional Zerg-inspired Mutalisk/);
 assert.match(longevity.summary,/planning assumptions/);
 assert.match(longevity.safeguards,/biosafety/);
 assert.equal(longevity.status,'editorial_draft');
 const starcraft=catalog.slots.find(slot=>slot.number===21);
 assert.equal(starcraft.title,'StarCraft in Real Life');
 assert.equal(starcraft.category,'Playable worlds');
 assert.equal(starcraft.demo,'/lunar-city-design-challenge');
 assert.match(starcraft.summary,/fan-inspired prototype/);
 assert.match(starcraft.summary,/fictional systems/);
 assert.equal(starcraft.status,'editorial_draft');
 const dailyQuest=catalog.slots.find(slot=>slot.number===100);
 assert.equal(dailyQuest.title,'Fake news or grand design or improv comedy?');
 assert.equal(dailyQuest.demo,'/public/daily-quest.html');
 assert.equal(dailyQuest.status,'editorial_draft');
});

test('Lunar #104 is a separate game prototype',()=>{
 assert.equal(catalog.prototypes.length,1);
 assert.equal(catalog.prototypes[0].conceptNumber,104);
 assert.equal(catalog.prototypes[0].status,'game_prototype_not_published_bill');
 assert.match(read('public/lunar-city-design-challenge.html'),/Lunar City Design Challenge/);
});

test('visitor URLs resolve to the public list with full-screen design',()=>{
 const config=read('netlify.toml');
 for(const route of ['/laws','/votes','/heliosai_acts_orbit','/heliosai_acts_orbit.html','/helios_100_frontend_demo.html','/law-atlas.html']){
   assert.ok(config.includes('from = "'+route+'"'+'\n  to = "/public/helios-published-laws.html"'),'missing route '+route);
 }
 const page=read('public/helios-published-laws.html');
 assert.match(page,/helios-published-bills\.json/);
 assert.match(page,/Lunar City Design Challenge/);
 assert.match(page,/min-height:100svh/);
 assert.match(page,/border-bottom:1px dotted #ff87ce/);
 assert.match(page,/ALL 23/);
 assert.match(page,/data\.slots\.length!==TOTAL/);
 assert.match(page,/const TOTAL=23/);
 assert.match(page,/const BILL_NUMBERS=\[\.\.\.Array\.from\(\{length:22\}/);
 assert.match(page,/Planning horizon<br>not a clinical ETA/);
 assert.match(page,/simtube-frame/);
 assert.match(page,/src="\/lunar-city-design-challenge"/);
 assert.match(page,/title="StarCraft in Real Life — Lunar City Design Challenge playable prototype"/);
 assert.match(page,/Play Lunar City full screen/);

 assert.match(page,/The Pensieve Toolkit/);
 assert.match(page,/data-museum-open/);
 assert.match(page,/museum-frame/);
 assert.match(page,/museumFrame\.src=url\.href/);
 assert.match(page,/museumFrame\.removeAttribute\('src'\)/);
 assert.match(page,/src="\/simtube"/);
 assert.doesNotMatch(page,/118 Acts|115 Acts|100 original Acts/);
});
