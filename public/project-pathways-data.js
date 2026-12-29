export const STORAGE_KEYS=Object.freeze({journal:'helios.pathways.journal.v1',proposal:'helios.pathways.proposals.v1',conditions:'helios.pathways.conditions.v1'});
export const ROOM_NAMES=Object.freeze({study:'Study',garden:'Garden',studio:'Studio'});
export const STATUS_NAMES=Object.freeze({draft:'Draft',evidence:'Gathering evidence',ready:'Ready to share'});
const PREFIXES={journal:'LOCAL-JOURNAL',proposal:'LOCAL-DRAFT',conditions:'LOCAL-CONDITION'};
export function chicagoDay(value=new Date()){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
  const part=type=>parts.find(item=>item.type===type).value;return part('year')+'-'+part('month')+'-'+part('day');
}
export function validDay(day){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const date=new Date(day+'T12:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day;
}
export function dayLabel(day){return new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'long',day:'numeric',year:'numeric'}).format(new Date(day+'T12:00:00Z'));}
export function monthCalendar(day){
  if(!validDay(day))throw Error('Choose a valid calendar date.');
  const first=new Date(day+'T12:00:00Z');first.setUTCDate(1);const end=new Date(first);end.setUTCMonth(end.getUTCMonth()+1);end.setUTCDate(0);
  const prefix=first.toISOString().slice(0,7);
  return {month:prefix,label:new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'long',year:'numeric'}).format(first),offset:first.getUTCDay(),days:Array.from({length:end.getUTCDate()},(_,index)=>prefix+'-'+String(index+1).padStart(2,'0'))};
}
export function shiftMonth(day,step){const date=new Date(day+'T12:00:00Z');date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+step);return date.toISOString().slice(0,10);}
function text(value,max=12000){return typeof value==='string'&&value.length<=max;}
export function validRecord(kind,record){
  if(!record||typeof record!=='object'||Array.isArray(record)||typeof record.id!=='string'||!record.id.startsWith(PREFIXES[kind]+'-')||!text(record.savedAt,40)||!Number.isFinite(Date.parse(record.savedAt)))return false;
  if(kind==='journal')return validDay(record.date)&&Object.hasOwn(ROOM_NAMES,record.room)&&text(record.title,180)&&text(record.body)&&Boolean(record.body.trim());
  if(kind==='proposal')return text(record.title,180)&&Boolean(record.title.trim())&&text(record.concern,4000)&&Boolean(record.concern.trim())&&text(record.change,4000)&&Boolean(record.change.trim())&&text(record.evidence,6000)&&Object.hasOwn(STATUS_NAMES,record.status);
  if(kind==='conditions')return text(record.question,240)&&Boolean(record.question.trim())&&text(record.change,4000)&&Boolean(record.change.trim())&&text(record.evidence,4000)&&text(record.trial,4000);
  return false;
}
export function readRecords(storage,kind){
  if(!Object.hasOwn(STORAGE_KEYS,kind))throw Error('Unknown local collection.');
  const raw=storage.getItem(STORAGE_KEYS[kind]);if(raw===null)return [];
  let data;try{data=JSON.parse(raw);}catch{throw Error('Saved data could not be read. Existing data was not changed.');}
  if(data?.schemaVersion!==1||data.kind!==kind||!Array.isArray(data.records)||!data.records.every(record=>validRecord(kind,record))||new Set(data.records.map(record=>record.id)).size!==data.records.length)throw Error('Saved data has an unsupported format. Existing data was not changed.');
  return data.records;
}
export function saveRecord(storage,kind,record){
  if(!validRecord(kind,record))throw Error('Complete the required fields before saving.');
  const records=readRecords(storage,kind),index=records.findIndex(item=>item.id===record.id);
  const next=records.slice();if(index<0)next.unshift(record);else next[index]=record;
  storage.setItem(STORAGE_KEYS[kind],JSON.stringify({schemaVersion:1,kind,records:next}));return next;
}
export function removeRecord(storage,kind,id){
  const records=readRecords(storage,kind),next=records.filter(record=>record.id!==id);
  storage.setItem(STORAGE_KEYS[kind],JSON.stringify({schemaVersion:1,kind,records:next}));return next;
}
export function makeRecord(kind,fields,existingId=null,now=new Date(),token=globalThis.crypto.randomUUID()){
  if(!Object.hasOwn(PREFIXES,kind))throw Error('Unknown local collection.');
  const id=existingId||PREFIXES[kind]+'-'+chicagoDay(now).replaceAll('-','')+'-'+token.replaceAll('-','').slice(0,12).toUpperCase();
  const record={...fields,id,savedAt:new Date(now).toISOString()};if(!validRecord(kind,record))throw Error('Complete the required fields before saving.');return record;
}
