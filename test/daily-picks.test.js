import {test,expect} from 'bun:test';
import {setup,client} from './helpers.js';
import {Problem} from '../src/store.js';
import {dateKey,previousDay,choicesFor,dailyPickStore} from '../src/daily-picks.js';

test('Book and Game are the only ballots and rotate deterministically at midnight UTC', () => {
  const day='2026-12-08',next='2026-12-09';
  expect(previousDay(next)).toBe(day);
  expect(choicesFor('book',day)).toEqual(choicesFor('book',day));
  expect(choicesFor('book',next)[0].id).not.toBe(choicesFor('book',day)[0].id);
  expect(choicesFor('game',day)).toHaveLength(4);
  expect(()=>choicesFor('movie',day)).toThrow();
});

test('shared Book/Game votes aggregate real ballots, change, retract, and preserve yesterday', async()=>{
  const rt=await setup();
  try {
    let clock=new Date('2026-12-08T23:58:00.000Z');
    const picks=dailyPickStore(rt.db,Problem,{now:()=>clock});
    let b=await picks.board('browser:A');
    expect(b.categories.map(c=>c.category)).toEqual(['book','game']);
    expect(b.categories[0].total).toBe(0);
    const book=b.categories[0].choices[0].id,another=b.categories[0].choices[1].id,game=b.categories[1].choices[0].id;
    await rt.db.transaction(q=>picks.voteIn(q,{day:b.day,category:'book',choice:book},'browser:A'));
    await rt.db.transaction(q=>picks.voteIn(q,{day:b.day,category:'book',choice:book},'browser:B'));
    await rt.db.transaction(q=>picks.voteIn(q,{day:b.day,category:'game',choice:game},'browser:A'));
    b=await picks.board('browser:A');
    expect(b.categories[0].total).toBe(2);
    expect(b.categories[0].myVote).toBe(book);
    expect(b.categories[1].total).toBe(1);
    await rt.db.transaction(q=>picks.voteIn(q,{day:b.day,category:'book',choice:another},'browser:A'));
    b=await picks.board('browser:A');
    expect(b.categories[0].total).toBe(2);
    expect(b.categories[0].tie).toBe(true);
    expect(b.categories[0].winners).toHaveLength(2);
    await rt.db.transaction(q=>picks.voteIn(q,{day:b.day,category:'book',choice:null},'browser:A'));
    b=await picks.board('browser:A');
    expect(b.categories[0].total).toBe(1);
    expect(b.categories[0].myVote).toBe(null);
    clock=new Date('2026-12-09T00:00:00.000Z');
    b=await picks.board('browser:A');
    expect(b.day).toBe('2026-12-09');
    expect(b.categories[0].total).toBe(0);
    expect(b.categories[0].previous.total).toBe(1);
    await expect(rt.db.transaction(q=>picks.voteIn(q,{day:'2026-12-08',category:'book',choice:book},'browser:A'))).rejects.toMatchObject({status:409});
  }finally{await rt.store.close();}
});

test('validation rejects fabricated candidates, extra categories, fields, and wrong day',async()=>{
 const rt=await setup();
 try{
  const picks=dailyPickStore(rt.db,Problem,{now:()=>new Date('2026-12-08T10:00:00Z')});
  for(const body of [
   {day:'2026-12-08',category:'movie',choice:'x'},
   {day:'2026-12-08',category:'book',choice:'fake-candidate'},
   {day:'2026-12-07',category:'book',choice:null},
   {day:'2026-12-08',category:'book',choice:null,actor:'pretend'},
  ])await expect(rt.db.transaction(q=>picks.voteIn(q,body,'browser:A'))).rejects.toMatchObject({status:body.day==='2026-12-07'?409:400});
 }finally{await rt.store.close();}
});

test('HTTP daily picks have real receipts and enforce origin, CSRF and idempotency',async()=>{
 const rt=await setup();
 try{
  const c=await client(rt);
  let r=await c.app(new Request('http://localhost/api/daily-picks',{headers:{cookie:c.cookie}}));
  expect(r.status).toBe(200);
  const data=await r.json(),item=data.categories[0].choices[0];
  expect(data.writable).toBe(true);
  expect(data.timeZone).toBe('UTC');
  const body={day:data.day,category:'book',choice:item.id};
  expect((await c.post('/api/daily-picks/vote',body,{'origin':'https://other.example'})).status).toBe(403);
  expect((await c.post('/api/daily-picks/vote',body,{'x-csrf-token':'invalid'})).status).toBe(403);
  const key=crypto.randomUUID();
  const first=await c.post('/api/daily-picks/vote',body,{'idempotency-key':key});
  expect(first.status).toBe(201);
  const replay=await c.post('/api/daily-picks/vote',body,{'idempotency-key':key});
  expect(replay.status).toBe(201);
  expect(await replay.json()).toEqual(await first.json());
  expect((await c.post('/api/daily-picks/vote',{...body,choice:null},{'idempotency-key':key})).status).toBe(409);
  r=await c.app(new Request('http://localhost/api/daily-picks',{headers:{cookie:c.cookie}}));
  const updated=await r.json();
  expect(updated.categories[0].total).toBe(1);
  expect(updated.categories[0].myVote).toBe(item.id);
 }finally{await rt.store.close();}
});
