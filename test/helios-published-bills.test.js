import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const MAX_SEQUENTIAL=50,PUBLIC_COUNT=MAX_SEQUENTIAL+2;
const catalog=JSON.parse(read('public/helios-published-bills.json'));

test('public design display preserves authorized bill IDs and the open slot',()=>{
 assert.equal(catalog.capacity,100);
 assert.equal(catalog.schemaVersion,2);
 assert.equal(catalog.slots.find(s=>s.number===46).demo,'/movo');
 const accelerator=catalog.slots.find(s=>s.number===47);
 assert.equal(accelerator.title,'ZCOMBINATOR');
 assert.match(accelerator.summary,/Y Combinator.*partner with every university/);
 assert.equal(catalog.slots.find(s=>s.number===49).demo,'/daily-picks');
 assert.equal(catalog.slots.find(s=>s.number===50).title,'Sulforaphane Farms for Every Home');
 assert.equal(catalog.slots.length,PUBLIC_COUNT);
 assert.deepEqual(catalog.slots.map(s=>s.number),[...Array.from({length:MAX_SEQUENTIAL},(_,i)=>i+1),99,100]);
 assert.deepEqual(catalog.slots.filter(s=>!s.title).map(s=>s.number),[15]);
 assert.equal(catalog.slots.filter(s=>s.title).length,PUBLIC_COUNT-1);
 assert.equal(catalog.publishedDraftCount,PUBLIC_COUNT-1);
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
 const hogsmeade=catalog.slots.find(slot=>slot.number===23);
 assert.equal(hogsmeade.title,'Making Hogsmeade in Reality');
 assert.equal(hogsmeade.demo,'/public/hogsmeade-in-reality.html');
 assert.equal(hogsmeade.status,'editorial_draft');
 const molecularCombiner=catalog.slots.find(slot=>slot.number===24);
 assert.equal(molecularCombiner.title,'Molecular Combiner');
 assert.equal(molecularCombiner.demo,'/public/molecular-combiner.html');
 assert.equal(molecularCombiner.status,'editorial_draft');
 const lessPunishment=catalog.slots.find(slot=>slot.number===25);
 assert.equal(lessPunishment.title,'Less Punishment in the World');
 assert.equal(lessPunishment.demo,'/public/less-punishment-world.html');
 assert.equal(lessPunishment.status,'editorial_draft');
 const neighborhoodHows=catalog.slots.find(slot=>slot.number===26);
 assert.equal(neighborhoodHows.title,'Measure 13 Hows in Every Neighborhood');
 assert.equal(neighborhoodHows.demo,'/public/neighborhood-hows.html');
 assert.equal(neighborhoodHows.status,'editorial_draft');
 const newDemos=[
  [27,'Robot Nurse / Medic','robot-nurse-medic'],
  [28,'Private Journal, Memory Calendar & Explorable Rooms','private-journal-rooms'],
  [29,'Turn an Everyday Concern Into a Tracked Proposal','concern-to-proposal'],
  [30,'What Would Need to Change for Your Support?','what-would-change'],
  [31,'Public Cloud · GPUs for Everyone','public-cloud'],
  [32,'Daily Voting · Everyone Can Make an Idea','daily-idea-voting'],
  [33,null,'pensieve-spy-romance'],
  [34,null,'rainbow-brain-network'],
  [35,null,'city-concerts-poi'],
  [36,null,'braindance-yorinobu-suite'],
  [37,null,'legal-latency'],
  [38,null,'replay-analyzer'],
  [39,null,'fusion-reactor'],
  [40,null,'inception-shared-dreams'],
  [41,null,'mushroom-world-garden'],
  [42,'Pachinko · Systems We Can See','pachinko-systems'],
  [43,'Subsidized Babysitting','subsidized-babysitting'],
  [44,'Dyson Sphere · A Star Forge for Civilization','dyson-star-forge'],
  [45,'Hologram Books','hologram-books'],
  [48,'Gap Finder','gap-finder']
 ];
 for(const[number,title,path]of newDemos){
  const bill=catalog.slots.find(slot=>slot.number===number);
  assert.equal(bill.demo,'/public/'+path+'.html');
  assert.equal(bill.status,'editorial_draft');
  if(title)assert.equal(bill.title,title);else assert.ok(bill.title?.length>0);
 }
 const digitalPensieve=catalog.slots.find(slot=>slot.number===99);
 assert.equal(digitalPensieve.title,'Digital Pensieve');
 assert.equal(digitalPensieve.demo,'https://digital-pensieve.fly.dev/');
 assert.equal(digitalPensieve.dailyPicksDemo,'/public/museum-daily-picks.html');
 assert.equal(digitalPensieve.status,'editorial_draft');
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
 assert.ok(page.includes('ALL '+PUBLIC_COUNT));
 assert.match(page,/data\.slots\.length!==TOTAL/);
 assert.ok(page.includes('const TOTAL='+PUBLIC_COUNT));
 assert.ok(page.includes('const BILL_NUMBERS=[...Array.from({length:'+MAX_SEQUENTIAL));
 assert.match(page,/src="https:\/\/digital-pensieve\.fly\.dev\/"/);
 assert.match(page,/data-museum-daily-picks/);
 assert.match(page,/Book &amp; Game of the Day|Book & Game of the Day/);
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
