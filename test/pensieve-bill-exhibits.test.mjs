import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const map = JSON.parse(read('public/pensieve-bill-exhibits.json'));
const catalog = JSON.parse(read('public/helios-published-bills.json'));
const ORIGIN = 'https://digital-pensieve.fly.dev';
// These paths were checked against the Pensieve collection. Adding another
// remote embed should require the same deliberate exhibit review.
const reviewedPaths = new Set([
  '/visualizations/the-six-factions.html',
  '/visualizations/pensieve-journal.html',
  '/visualizations/heliosai-03-quadratic-vote.html',
  '/visualizations/helios-research-commons.html',
  '/visualizations/nyc-311-sla-accountability.html',
  '/visualizations/lifestream-relationships.html',
  '/visualizations/same-event-different-stories.html',
  '/visualizations/rumor-mill-pixel-market.html',
  '/visualizations/sensory-reality-puppet-theater.html',
  '/visualizations/portmanteau-arcology.html',
  '/visualizations/therapy-for-8-billion.html',
  '/visualizations/courtroom-of-the-future-wikipedia-exhibit.html',
  '/visualizations/dynamicland-every-city.html',
  '/visualizations/self-driving-world.html',
  '/visualizations/idea-commons.html',
  '/visualizations/communal-science-lab.html',
  '/visualizations/grand-designer.html',
  '/visualizations/contraption-voice-workshop.html',
  '/visualizations/molecular-dynamics-lab.html',
]);

test('the first eighteen bill mappings use reviewed public Pensieve exhibits only',()=>{
  assert.equal(map.version,1);
  assert.equal(map.origin,ORIGIN);
  assert.deepEqual(map.bills.map(entry=>entry.bill),Array.from({length:18},(_,index)=>index+1));
  for(const entry of map.bills){
    assert.ok(typeof entry.title==='string'&&entry.title.trim());
    assert.ok(typeof entry.note==='string'&&entry.note.trim());
    assert.ok(Array.isArray(entry.exhibits));
    assert.equal(new Set(entry.exhibits.map(exhibit=>exhibit.path)).size,entry.exhibits.length);
    for(const exhibit of entry.exhibits){
      assert.ok(reviewedPaths.has(exhibit.path),'unreviewed exhibit: '+exhibit.path);
      assert.match(exhibit.path,/^\/visualizations\/[a-z0-9-]+\.html$/);
      const url=new URL(exhibit.path,map.origin);
      assert.equal(url.origin,ORIGIN);
      assert.equal(url.pathname,exhibit.path);
      assert.equal(url.search,'');
      assert.equal(url.hash,'');
      assert.ok(typeof exhibit.title==='string'&&exhibit.title.trim());
      assert.ok(typeof exhibit.fit==='string'&&exhibit.fit.trim());
      assert.ok(['direct','related'].includes(exhibit.kind));
      assert.equal(typeof exhibit.embed,'boolean');
    }
  }
});

test('missing exact matches remain explicit instead of becoming invented direct embeds',()=>{
  const nitrous=map.bills.find(entry=>entry.bill===8);
  assert.deepEqual(nitrous.exhibits,[]);
  assert.match(nitrous.note,/no direct.*matched/i);
  for(const number of [11,16]){
    const entry=map.bills.find(item=>item.bill===number);
    assert.match(entry.note,/no .*exhibit matched/i);
    assert.ok(entry.exhibits.every(exhibit=>exhibit.kind==='related'&&exhibit.embed===false));
  }
});

test('the idea-forming exhibit leaves public Bill 15 unassigned',()=>{
  const open=catalog.slots.find(bill=>bill.number===15);
  assert.equal(open.title,null);
  assert.equal(open.status,'unassigned');
  const entry=map.bills.find(item=>item.bill===15);
  assert.match(entry.note,/remains open/i);
  assert.ok(entry.exhibits.every(exhibit=>exhibit.kind==='related'));
});

test('News and Psychohistory launch the same playable Rumor Mill exhibit',()=>{
  for(const number of [7,17]){
    const entry=map.bills.find(item=>item.bill===number);
    const game=entry.exhibits.find(exhibit=>exhibit.path==='/visualizations/rumor-mill-pixel-market.html');
    assert.ok(game,'missing Rumor Mill on bill '+number);
    assert.equal(game.title,'Rumor Mill · Pixel Market');
    assert.equal(game.embed,true);
    assert.equal(game.kind,'direct');
  }
});
