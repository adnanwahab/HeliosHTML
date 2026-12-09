import {test} from 'node:test';
import assert from 'node:assert/strict';
import {STORAGE_KEYS,chicagoDay,validDay,monthCalendar,shiftMonth,readRecords,saveRecord,removeRecord,makeRecord} from '../public/project-pathways-data.js';
class MemoryStorage{data=new Map();getItem(key){return this.data.get(key)??null;}setItem(key,value){this.data.set(key,value);}}
const clock=new Date('2026-12-10T00:30:00Z');
const journal=(token='a')=>makeRecord('journal',{date:'2026-12-09',room:'study',title:'A note',body:'Private text'},null,clock,token);

test('Chicago journal dates and date-only calendars remain correct across leap days and DST',()=>{
  assert.equal(chicagoDay(clock),'2026-12-09');assert.equal(chicagoDay('2026-07-10T00:30:00Z'),'2026-07-09');
  assert.equal(validDay('2024-02-29'),true);assert.equal(validDay('2026-02-29'),false);
  assert.equal(monthCalendar('2024-02-29').days.length,29);assert.equal(monthCalendar('2026-03-08').days.length,31);
  assert.equal(monthCalendar('2026-03-08').days[7],'2026-03-08');assert.equal(shiftMonth('2026-01-31',1),'2026-02-01');
});
test('local collections start empty, remain separate, and update only an explicit record ID',()=>{
  const storage=new MemoryStorage();assert.deepEqual(readRecords(storage,'journal'),[]);assert.deepEqual(readRecords(storage,'proposal'),[]);
  const entry=journal();saveRecord(storage,'journal',entry);saveRecord(storage,'journal',{...entry,body:'Updated text'});
  assert.equal(readRecords(storage,'journal').length,1);assert.equal(readRecords(storage,'journal')[0].body,'Updated text');assert.deepEqual(readRecords(storage,'proposal'),[]);
  saveRecord(storage,'journal',journal('b'));removeRecord(storage,'journal',entry.id);assert.equal(readRecords(storage,'journal').length,1);
  assert.notEqual(STORAGE_KEYS.journal,STORAGE_KEYS.proposal);assert.notEqual(STORAGE_KEYS.proposal,STORAGE_KEYS.conditions);
});
test('malformed or unsupported saved JSON is reported without overwriting existing data',()=>{
  for(const raw of ['broken json','{"schemaVersion":99,"records":[]}','{"schemaVersion":1,"kind":"journal","records":[{}]}']){
    const storage=new MemoryStorage();storage.setItem(STORAGE_KEYS.journal,raw);assert.throws(()=>readRecords(storage,'journal'),/could not be read|unsupported format/);
    assert.throws(()=>saveRecord(storage,'journal',journal()));assert.equal(storage.getItem(STORAGE_KEYS.journal),raw);
  }
});
test('a failed storage write leaves saved records intact and throws instead of claiming success',()=>{
  const storage=new MemoryStorage();saveRecord(storage,'journal',journal());const before=storage.getItem(STORAGE_KEYS.journal);
  storage.setItem=()=>{throw Error('Quota exceeded');};assert.throws(()=>saveRecord(storage,'journal',journal('c')),/Quota/);assert.equal(storage.getItem(STORAGE_KEYS.journal),before);
});
test('proposal IDs explicitly identify local drafts and reject invalid tracking statuses',()=>{
  const fields={title:'A repair update board',concern:'Updates are hard to find.',change:'Try a shared update page.',evidence:'Collect response times.',status:'draft'};
  const record=makeRecord('proposal',fields,null,clock,'abcdef123456');assert.match(record.id,/^LOCAL-DRAFT-20261209-/);
  assert.throws(()=>makeRecord('proposal',{...fields,status:'published'},null,clock,'x'));
  const updated=makeRecord('proposal',{...fields,status:'evidence'},record.id,clock,'ignored');assert.equal(updated.id,record.id);
});
test('condition notes preserve the writer’s exact conditions without claiming a vote',()=>{
  const storage=new MemoryStorage(),record=makeRecord('conditions',{question:'A shared workshop?',change:'Provide accessible hours.',evidence:'An access audit.',trial:'A small voluntary pilot.'},null,clock,'note');
  saveRecord(storage,'conditions',record);assert.deepEqual(readRecords(storage,'conditions'),[record]);assert.ok(!('vote' in record));assert.ok(!('support' in record));
});
