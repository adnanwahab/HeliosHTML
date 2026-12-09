import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AS_OF,EVENTS,EVENT_GROUPS} from '../public/personal-event-tree.js';

test('Bill 100 retains all eleven supplied story branches in their requested year groups',()=>{
  const expected={
    '1995':['Played Mega Man','Dream: being crushed by a foot in a white space, like The Matrix'],
    '2019':['Met Rena','Did LSD'],
    '2022':['Harry Potter','Make biotech · Scanpy'],
    '2026':['Make Helios','Pool party','Free Weed'],
    '2027-12-10':['Met Lauren','Got married'],
  };
  assert.equal(EVENTS.length,11);
  assert.equal(new Set(EVENTS.map(event=>event.id)).size,11);
  for(const [year,titles] of Object.entries(expected))assert.deepEqual(EVENTS.filter(event=>event.year===year).map(event=>event.title),titles);
  // The year spine rises diagonally in chronological order, rather than
  // turning the final date into an unrelated floating annotation.
  for(let index=1;index<EVENT_GROUPS.length;index++){
    assert.ok(EVENT_GROUPS[index].x>EVENT_GROUPS[index-1].x);
    assert.ok(EVENT_GROUPS[index].y<EVENT_GROUPS[index-1].y);
  }
});

test('future wedding scenes and the dream keep their visible context in every view',()=>{
  const future=EVENTS.filter(event=>event.year>AS_OF);
  assert.equal(future.length,2);
  for(const event of future){assert.equal(event.kind,'future');assert.match(event.description,/imagined future storyboard/i);assert.match(event.description,/not (recorded history|presented as an actual marriage record)/i);}
  assert.equal(EVENT_GROUPS.find(group=>group.year==='2027-12-10').future,true);
  assert.equal(EVENTS.find(event=>event.id==='white-space-dream').kind,'dream');
  const html=readFileSync(new URL('../public/personal-event-tree.html',import.meta.url),'utf8');
  assert.match(html,/class="future-note"[^>]*><strong>2027-12-10 is a future storyboard/);
  assert.match(html,/Connections are narrative associations/);
  assert.match(html,/id="show-list"[^>]*>Readable list/);
});
