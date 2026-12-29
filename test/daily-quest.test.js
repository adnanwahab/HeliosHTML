import {afterEach, expect, test} from 'bun:test';
import {mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {cacheSeconds, chicagoDay, completeJournalRecord, createJournalRecord, generateQuest, REWARD_OPTIONS, validateQuest} from '../src/daily-quest.js';
import {config, createDailyQuestHandler} from '../netlify/functions/daily-quest.mjs';
import {fetchDailyQuest, runDailyQuestBot} from '../scripts/daily-quest.mjs';

const folders = [];
const temporary = async () => { const folder = await mkdtemp(join(tmpdir(), 'helios-daily-quest-')); folders.push(folder); return folder; };
afterEach(async () => { await Promise.all(folders.splice(0).map(folder => rm(folder, {recursive:true, force:true}))); });
const now = new Date('2026-12-09T19:00:00.000Z');
const apiURL = 'https://example.test/api/daily-quest';
const clone = data => JSON.parse(JSON.stringify(data));

test('the daily key follows Chicago midnight in winter and summer, including DST repetitions', () => {
  expect(chicagoDay('2026-12-10T05:59:59.999Z')).toBe('2026-12-09');
  expect(chicagoDay('2026-12-10T06:00:00.000Z')).toBe('2026-12-10');
  expect(chicagoDay('2026-07-10T04:59:59.999Z')).toBe('2026-07-09');
  expect(chicagoDay('2026-07-10T05:00:00.000Z')).toBe('2026-07-10');
  expect(chicagoDay('2026-11-01T06:30:00.000Z')).toBe(chicagoDay('2026-11-01T07:30:00.000Z'));
  expect(cacheSeconds('2026-12-10T05:59:59.900Z')).toBe(0);
  expect(cacheSeconds('2026-07-10T04:59:58.000Z')).toBe(2);
  expect(cacheSeconds(now)).toBe(300);
});

test('one deterministic, bounded activity and three fixed demo reward choices survive every catalogue entry', () => {
  const titles = new Set(), rewards = new Set();
  for (let index = 0; index < 24; index++) {
    const day = new Date(Date.parse('2026-12-01T12:00:00Z') + index * 86400000).toISOString().slice(0,10);
    const quest = generateQuest({day});
    expect(validateQuest(quest, {expectedDay:day})).toEqual(quest);
    expect(generateQuest({day})).toEqual(quest);
    expect(quest.source).toBe('curated');
    expect(quest.todo.id).toBe(`${quest.id}:todo`);
    expect(quest.reward.demo).toBe(true);
    expect(quest.rewardOptions).toEqual(REWARD_OPTIONS);
    titles.add(quest.todo.title); rewards.add(quest.reward.id);
  }
  expect(titles.size).toBeGreaterThanOrEqual(10);
  expect(rewards.size).toBe(3);
  const changed = generateQuest({now});
  changed.todo.steps[0] = 'Modified by one caller';
  expect(generateQuest({now}).todo.steps[0]).not.toBe(changed.todo.steps[0]);
  expect(() => generateQuest({day:'2026-02-30'})).toThrow();
});

test('remote validation rejects extra tasks, injected markup, wrong dates and invented reward fulfilment', () => {
  const quest = generateQuest({now});
  const invalid = [
    data => { data.tasks = [data.todo, data.todo]; },
    data => { data.todo.tasks = ['A second todo']; },
    data => { data.todo.title = '<img src=x onerror=alert(1)>'; },
    data => { data.todo.description = 'Hello\u0000world'; },
    data => { data.todo.minutes = '12'; },
    data => { data.todo.steps.push('A fourth instruction'); },
    data => { data.source = 'ai'; },
    data => { data.reward.demo = false; },
    data => { data.reward.description = 'A real $100 gift card will be sent.'; },
    data => { data.rewardOptions[0].id = 'cash'; },
    data => { data.todo.id = 'not-this-day'; },
  ];
  for (const change of invalid) {
    const data = clone(quest); change(data);
    expect(() => validateQuest(data)).toThrow();
  }
  expect(() => validateQuest(JSON.parse(JSON.stringify(quest).replace('{', '{"__proto__":{"polluted":true},')))).toThrow();
  expect(() => validateQuest(quest, {expectedDay:'2026-12-10'})).toThrow();
  expect({}.polluted).toBeUndefined();
});

test('the public endpoint is read-only, deterministic and cached only within the current date', async () => {
  let clock = new Date('2026-12-10T05:59:58.000Z');
  const handler = createDailyQuestHandler({now:() => clock});
  expect(config.path).toBe('/api/daily-quest');
  const first = await handler(new Request(apiURL));
  const data = await first.json(), etag = first.headers.get('etag');
  expect(data.day).toBe('2026-12-09');
  expect(first.headers.get('netlify-cdn-cache-control')).toContain('max-age=2');
  expect(first.headers.get('cache-control')).toContain('must-revalidate');
  const another = await handler(new Request(apiURL + '?irrelevant=anything', {headers:{Cookie:'example=private'}}));
  expect(await another.json()).toEqual(data);
  expect((await handler(new Request(apiURL, {headers:{'If-None-Match':etag}}))).status).toBe(304);
  const head = await handler(new Request(apiURL, {method:'HEAD'}));
  expect(head.status).toBe(200); expect(await head.text()).toBe('');
  const write = await handler(new Request(apiURL, {method:'POST', body:'private journal'}));
  expect(write.status).toBe(405);
  expect(write.headers.get('allow')).toBe('GET, HEAD');
  expect(write.headers.get('cache-control')).toBe('no-store');
  clock = new Date('2026-12-10T06:00:00.000Z');
  const next = await handler(new Request(apiURL, {headers:{'If-None-Match':etag}}));
  expect(next.status).toBe(200);
  expect((await next.json()).day).toBe('2026-12-10');
});

test('the bot calls the API once per date and journals locally without uploading its contents', async () => {
  const directory = await temporary(), calls = [];
  const fetchImpl = async (url, options) => { calls.push({url:String(url), options}); return Response.json(generateQuest({now})); };
  const initial = await runDailyQuestBot({apiUrl:apiURL, directory, now, fetchImpl});
  expect(initial.created).toBe(true); expect(initial.completed).toBe(false);
  expect(initial.file).toBe(join(directory, '2026-12-09.json'));
  expect(await readdir(directory)).toEqual(['2026-12-09.json']);
  const repeated = await runDailyQuestBot({apiUrl:apiURL, directory, now, fetchImpl});
  expect(repeated.created).toBe(false); expect(repeated.record).toEqual(initial.record);
  const privateText = 'I noticed a bright blue reflection.\nThis entry stays on my computer.';
  const completed = await runDailyQuestBot({apiUrl:apiURL, directory, now, fetchImpl, journalText:privateText});
  expect(completed.completed).toBe(true);
  expect(completed.record.reward.earned).toBe(true);
  expect(completed.record.reward.demo).toBe(true);
  expect(JSON.parse(await readFile(initial.file, 'utf8')).journal.text).toBe(privateText);
  expect(calls).toHaveLength(1);
  expect(calls[0].options.body).toBeUndefined();
  expect(JSON.stringify(calls)).not.toContain(privateText);
  const again = await runDailyQuestBot({apiUrl:apiURL, directory, now, fetchImpl, journalText:privateText});
  expect(again.record).toEqual(completed.record);
  await expect(runDailyQuestBot({apiUrl:apiURL, directory, now, fetchImpl, journalText:'Replace my earlier journal'})).rejects.toThrow('kept');
  expect(JSON.parse(await readFile(initial.file, 'utf8'))).toEqual(completed.record);
});

test('bad remote output never creates a todo file, and a stale date is not accepted', async () => {
  for (const response of [
    Response.json({...generateQuest({now}), tasks:['Another task']}),
    Response.json(generateQuest({day:'2026-12-08'})),
    new Response('<html>not JSON</html>', {headers:{'Content-Type':'text/html'}}),
    new Response('{broken', {headers:{'Content-Type':'application/json'}}),
    new Response('x'.repeat(17000), {headers:{'Content-Type':'application/json'}}),
  ]) {
    const directory = await temporary();
    await expect(runDailyQuestBot({apiUrl:apiURL, directory, now, fetchImpl:async () => response})).rejects.toThrow();
    expect(await readdir(directory)).toEqual([]);
  }
  let called = false;
  await expect(fetchDailyQuest('http://outside.example/api/daily-quest', {now, fetchImpl:async () => {called = true;}})).rejects.toThrow('HTTPS');
  expect(called).toBe(false);
});

test('existing files and locks are preserved rather than replaced or followed', async () => {
  const directory = await temporary(), target = join(directory, 'private.txt');
  await writeFile(target, 'Keep me');
  await symlink(target, join(directory, '2026-12-09.json'));
  const fetchImpl = async () => { throw Error('Must not fetch'); };
  await expect(runDailyQuestBot({directory, now, fetchImpl})).rejects.toThrow('regular');
  expect(await readFile(target, 'utf8')).toBe('Keep me');
  await rm(join(directory, '2026-12-09.json'));
  await mkdir(join(directory, '2026-12-09.lock'));
  await expect(runDailyQuestBot({directory, now, fetchImpl})).rejects.toThrow('lock');
});

test('journal completion needs a real entry and remains a demo reward', () => {
  const record = createJournalRecord(generateQuest({now}), {now});
  expect(() => completeJournalRecord(record, '   ', {now})).toThrow();
  const completed = completeJournalRecord(record, 'A private reflection.', {now});
  expect(record.status).toBe('planned');
  expect(completed.status).toBe('completed');
  expect(completed.reward.demo).toBe(true);
  expect(completed.journal.completedAt).toBe(now.toISOString());
});
