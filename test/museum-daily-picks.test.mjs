import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailyPreview,previewBoard,choicesFor,dateKey,previousDay,displayDay,displayReset} from '../public/daily-picks-catalog.js';
import {dailyPickStore,choicesFor as serverChoices,dateKey as serverDay,previousDay as serverPreviousDay} from '../src/daily-picks.js';

test('museum spotlights use the unchanged shared daily ballot candidates',()=>{
  for(const day of ['1970-01-01','2026-12-09','2026-12-10','2028-02-29']){
    const preview=dailyPreview(day+'T12:00:00Z');
    assert.deepEqual(preview.categories.map(item=>item.category),['book','game']);
    for(const {category,choices} of preview.categories){
      assert.deepEqual(choices,serverChoices(category,day));
      assert.equal(choices.length,4);
      assert.equal(new Set(choices.map(item=>item.id)).size,4);
      assert.ok(choices.every(item=>item.title&&item.creator));
    }
    assert.equal(serverDay(day),dateKey(day));
    assert.equal(serverPreviousDay(day),previousDay(day));
  }
  assert.equal(choicesFor('book','2026-12-09')[0].id,'the-three-body-problem');
  assert.equal(choicesFor('game','2026-12-09')[0].id,'portal-2');
});

test('a loaded daily preview changes at the existing midnight UTC boundary',()=>{
  const before=dailyPreview('2026-12-09T23:59:59.999Z'),after=dailyPreview('2026-12-10T00:00:00.000Z');
  assert.equal(before.day,'2026-12-09');
  assert.equal(before.closesAt,'2026-12-10T00:00:00.000Z');
  assert.equal(after.day,'2026-12-10');
  assert.equal(after.closesAt,'2026-12-11T00:00:00.000Z');
  for(let i=0;i<2;i++)assert.notEqual(before.categories[i].choices[0].id,after.categories[i].choices[0].id);
});

test('offline ballot preview supplies titles without invented votes or winners',()=>{
  const board=previewBoard('2026-12-09T20:00:00Z');
  assert.equal(board.writable,false);assert.equal(board.countsAvailable,false);
  assert.equal(board.categories.length,2);
  for(const category of board.categories){
    assert.equal(category.myVote,null);
    assert.equal(category.choices.length,4);
    assert.ok(!('total' in category));assert.ok(!('winners' in category));
    assert.ok(category.choices.every(choice=>!('votes' in choice)));
  }
});

test('visible dates and reset times use Chicago across standard and daylight time',()=>{
  assert.match(displayDay('2026-12-10T00:00:00Z'),/Wednesday, December 9, 2026/);
  assert.match(displayReset('2026-12-10T00:00:00Z'),/Dec 9.*6:00 PM CST/);
  assert.match(displayReset('2026-07-10T00:00:00Z'),/Jul 9.*7:00 PM CDT/);
});


test('shared catalog extraction keeps both categories in the stored ballot board',async()=>{
  const store=dailyPickStore({query:async()=>({rows:[]})},Error,{now:()=>new Date('2026-12-09T20:00:00Z')});
  const board=await store.board();
  assert.deepEqual(board.categories.map(category=>category.category),['book','game']);
  for(const category of board.categories)assert.deepEqual(category.choices.map(({votes,...choice})=>choice),choicesFor(category.category,board.day));
});
