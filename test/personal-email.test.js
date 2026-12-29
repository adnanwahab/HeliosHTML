import {test,expect} from 'bun:test';
import {createRuntime} from '../src/runtime.js';
import {createPGliteDatabase} from '../src/db-pglite.js';
import {personalLocalClock,PERSONAL_EMAIL_TABLES} from '../src/personal-email.js';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const prefix='/api/email/personal';
const draft={recipients:[{name:'Alpha',email:'alpha@example.org'},{name:'Beta',email:'beta@example.org'}],subject:'A test invitation',text:'A private test message.\n<script>literal text</script>',gifs:['https://images.example.org/anime.gif?x=1&y=2'],time:null,timeZone:'America/Chicago',recipientPermissionConfirmed:false,copyTo:null};

async function setup({env={},respond,initial='2026-12-08T15:00:00.000Z',dataDir}={}){
 const db=await createPGliteDatabase(dataDir);let clock=Date.parse(initial);const calls=[];
 const fetch=async(url,init)=>{
  if(!String(url).startsWith('https://api.resend.com/emails'))throw Error('Unexpected external request');
  calls.push({url:String(url),init,payload:JSON.parse(init.body)});
  if(respond)return respond(calls.at(-1),calls.length);
  return Response.json({id:'provider-'+calls.length});
 };
 const runtime=await createRuntime({db,env:{RESEND_API_KEY:'test-only-key',EMAIL_FROM:'Helios <test@example.org>',PUBLIC_BASE_URL:'https://helioshtml.com',...env},adminToken:'test-admin',secure:false,fetch,now:()=>clock,log:{warn(){},error(){}}});
 const request=(path,options={})=>{
  const {method='GET',body,auth='test-admin',origin='http://localhost',key=crypto.randomUUID(),contentType='application/json'}=options;
  const headers={...(auth?{authorization:'Bearer '+auth}:{}),...(method==='POST'?{origin,'content-type':contentType,'idempotency-key':key}:{})};
  return runtime.app(new Request('http://localhost'+prefix+path,{method,headers,...(method==='POST'?{body:JSON.stringify(body??{})}:{})}));
 };
 const save=async(value=draft)=>{const response=await request('/schedules',{method:'POST',body:value});expect(response.status).toBe(value.id?200:201);return (await response.json()).schedule;};
 return {...runtime,db,calls,request,save,setTime:value=>{clock=Date.parse(value);},close:()=>runtime.store.close()};
}

test('public configuration exposes booleans only; schedules, history and writes require maintainer authorization',async()=>{
 const rt=await setup();try{
  const config=await (await rt.request('/config',{auth:null})).json();
  expect(config).toEqual({deliveryConfigured:true,administrationConfigured:true,schedulerConfigured:false});
  expect(JSON.stringify(config)).not.toContain('test-only-key');
  for(const path of ['/schedules','/history'])expect((await rt.request(path,{auth:null})).status).toBe(403);
  expect((await rt.request('/schedules',{method:'POST',body:draft,auth:'wrong'})).status).toBe(403);
  expect((await rt.request('/schedules',{method:'POST',body:draft,origin:'https://elsewhere.example'})).status).toBe(403);
  expect((await rt.request('/schedules',{method:'POST',body:draft,contentType:'text/plain'})).status).toBe(415);
  expect(rt.calls).toHaveLength(0);
 }finally{await rt.close();}
});

test('incomplete drafts persist privately and all saves remain paused, with a secret-free list view',async()=>{
 const rt=await setup();try{
  const row=await rt.save({...draft,recipients:[{name:'Alpha',email:''}],subject:'',text:'',gifs:[],time:null});
  expect(row.enabled).toBe(false);expect(row.automationId).toBeNull();expect(row.time).toBeNull();expect(row.revision).toBe(1);
  const list=await (await rt.request('/schedules')).json();expect(list.schedules).toHaveLength(1);
  expect(JSON.stringify(list)).not.toContain('unsubscribe_secret');
  expect((await rt.request('/schedules/'+row.id+'/send',{method:'POST'})).status).toBe(400);
  const updated=await rt.save({...draft,id:row.id});expect(updated.revision).toBe(2);expect(updated.enabled).toBe(false);
  expect((await rt.db.query('SELECT recipients FROM personal_email_schedules WHERE id=$1',[row.id])).rows[0].recipients).toContain('alpha@example.org');
  expect(rt.calls).toHaveLength(0);
 }finally{await rt.close();}
});

test('draft validation rejects injected fields, duplicate or invalid recipients, unsafe GIF URLs and invalid timezone/time',async()=>{
 const rt=await setup();try{
  for(const input of [
   {...draft,enabled:true},
   {...draft,recipients:[{name:'Alpha',email:'invalid'}]},
   {...draft,recipients:[{name:'Alpha',email:'alpha@example.org'},{name:'Alias',email:'ALPHA@example.org'}]},
   {...draft,gifs:['http://images.example.org/a.gif']},
   {...draft,gifs:['https://user:password@images.example.org/a.gif']},
   {...draft,gifs:['https://127.0.0.1/a.gif']},
   {...draft,time:'25:00'},
   {...draft,timeZone:'Not/AZone'},
   {...draft,copyTo:'not-an-email'},
   {...draft,copyTo:'alpha@example.org'},
   {...draft,subject:'Injected\nHeader'},
  ])expect((await rt.request('/schedules',{method:'POST',body:input})).status).toBe(400);
  expect(rt.calls).toHaveLength(0);
 }finally{await rt.close();}
});

test('one-time sends require complete fields but not daily consent or time, send privately, escape HTML and deduplicate retries',async()=>{
 const rt=await setup();try{
  const row=await rt.save({...draft,copyTo:'owner@example.org'}),key=crypto.randomUUID();
  const send=()=>rt.request('/schedules/'+row.id+'/send',{method:'POST',key});
  const response=await send();expect(response.status).toBe(200);const sent=await response.json();
  expect(sent.sent).toBe(true);expect(sent.acceptedCount).toBe(2);expect(sent.complete).toBe(true);
  expect(sent.deliveries.every(d=>d.status==='accepted'&&d.providerId)).toBe(true);
  expect(rt.calls).toHaveLength(2);
  for(const call of rt.calls){
   expect(call.payload.to).toHaveLength(1);expect(call.payload.bcc).toEqual(['owner@example.org']);
   expect(call.payload.html).toContain('&lt;script&gt;literal text&lt;/script&gt;');
   expect(call.payload.html).not.toContain('<script>');
   expect(call.payload.html).toContain('x=1&amp;y=2');
   expect(call.payload.headers['List-Unsubscribe']).toContain('/api/email/personal/opt-out?');
   expect(call.init.headers['Idempotency-Key']).toMatch(/^helios-personal\//);
  }
  expect(await (await send()).json()).toEqual(sent);expect(rt.calls).toHaveLength(2);
  const history=await (await rt.request('/history?scheduleId='+row.id)).json();expect(history.history).toHaveLength(2);
  expect(history.history.every(d=>d.providerId&&d.status==='accepted')).toBe(true);
  await rt.save({...draft,id:row.id,text:'Changed message'});
  expect((await send()).status).toBe(409);expect(rt.calls).toHaveLength(2);
 }finally{await rt.close();}
});

test('daily activation requires permission/time and automation link; due runs deduplicate by local date and pause stops future sends',async()=>{
 const rt=await setup({initial:'2026-12-08T14:59:00.000Z'});try{
  let row=await rt.save(draft);
  const action=(verb,body={})=>rt.request('/schedules/'+row.id+'/'+verb,{method:'POST',body});
  expect((await action('activate',{automationId:'native-automation-123'})).status).toBe(400);
  row=await rt.save({...draft,id:row.id,time:'09:00',recipientPermissionConfirmed:true});
  expect((await action('activate',{})).status).toBe(400);
  const active=await (await action('activate',{automationId:'native-automation-123'})).json();expect(active.schedule.enabled).toBe(true);
  expect((await (await action('run')).json()).reason).toBe('not_due');expect(rt.calls).toHaveLength(0);
  rt.setTime('2026-12-08T15:00:00.000Z');
  const first=await (await action('run')).json();expect(first.sent).toBe(true);expect(rt.calls).toHaveLength(2);
  const repeated=await (await action('run')).json();expect(repeated.sent).toBe(true);expect(rt.calls).toHaveLength(2);
  expect(await (await action('pause')).json()).toMatchObject({schedule:{enabled:false}});
  rt.setTime('2026-12-09T15:00:00.000Z');expect((await (await action('run')).json()).reason).toBe('paused');expect(rt.calls).toHaveLength(2);
  expect(personalLocalClock('America/Chicago',Date.parse('2026-07-01T14:00:00.000Z'))).toEqual({date:'2026-07-01',time:'09:00'});
  expect(personalLocalClock('America/Chicago',Date.parse('2026-12-08T15:00:00.000Z'))).toEqual({date:'2026-12-08',time:'09:00'});
 }finally{await rt.close();}
});

test('provider failures and missing confirmation never report a successful send or leak provider details',async()=>{
 const rt=await setup({respond:async()=>Response.json({message:'secret provider detail'},{status:500})});try{
  const row=await rt.save(draft),result=await (await rt.request('/schedules/'+row.id+'/send',{method:'POST'})).json();
  expect(result.sent).toBe(false);expect(result.acceptedCount).toBe(0);expect(result.complete).toBe(false);
  expect(result.deliveries.every(d=>d.status==='uncertain'&&!d.providerId)).toBe(true);
  expect(JSON.stringify(result)).not.toContain('secret provider detail');
 }finally{await rt.close();}
 const missing=await setup({respond:async()=>Response.json({})});try{
  const row=await missing.save(draft);const result=await (await missing.request('/schedules/'+row.id+'/send',{method:'POST'})).json();
  expect(result.sent).toBe(false);expect(result.deliveries.every(d=>d.status==='uncertain')).toBe(true);
 }finally{await missing.close();}
});

test('uncertain provider calls retry with the same key inside the provider window and stop after it expires',async()=>{
 let unavailable=true;
 const rt=await setup({respond:async(_call,n)=>{if(unavailable)throw Error('Network secret');return Response.json({id:'provider-'+n});}});try{
  const row=await rt.save({...draft,recipients:[draft.recipients[0]]}),key=crypto.randomUUID();
  const send=()=>rt.request('/schedules/'+row.id+'/send',{method:'POST',key});
  expect((await (await send()).json()).sent).toBe(false);const providerKey=rt.calls[0].init.headers['Idempotency-Key'];
  unavailable=false;
  expect((await (await send()).json()).sent).toBe(true);expect(rt.calls[1].init.headers['Idempotency-Key']).toBe(providerKey);
  expect((await (await send()).json()).sent).toBe(true);expect(rt.calls).toHaveLength(2);
 }finally{await rt.close();}
 const expired=await setup({respond:async()=>{throw Error('Network');}});try{
  const row=await expired.save({...draft,recipients:[draft.recipients[0]]}),key=crypto.randomUUID();
  const send=()=>expired.request('/schedules/'+row.id+'/send',{method:'POST',key});
  await send();expired.setTime('2026-12-09T15:01:00.000Z');const retry=await (await send()).json();
  expect(retry.sent).toBe(false);expect(retry.deliveries[0].reason).toBe('retry_window_expired_review_required');expect(expired.calls).toHaveLength(1);
 }finally{await expired.close();}
});

test('recipient opt-out needs its private bearer link, changes no state on GET, and prevents later personal sends',async()=>{
 const rt=await setup();try{
  const row=await rt.save({...draft,recipients:[draft.recipients[0]]});await rt.request('/schedules/'+row.id+'/send',{method:'POST'});
  const url=new URL(rt.calls[0].payload.headers['List-Unsubscribe'].slice(1,-1));
  expect(url.search).not.toContain('alpha');
  const preview=await rt.app(new Request(url));expect(preview.status).toBe(200);expect(await preview.text()).not.toContain('alpha@example.org');
  expect((await rt.db.query('SELECT * FROM personal_email_optouts')).rows).toHaveLength(0);
  const wrong=new URL(url);wrong.searchParams.set('token','wrong');expect((await rt.app(new Request(wrong,{method:'POST'}))).status).toBe(404);
  expect((await rt.app(new Request(url,{method:'POST',body:''}))).status).toBe(200);
  const next=await (await rt.request('/schedules/'+row.id+'/send',{method:'POST'})).json();
  expect(next.sent).toBe(false);expect(next.deliveries[0].status).toBe('opted_out');expect(rt.calls).toHaveLength(1);
  const other=await rt.save({...draft,recipients:[draft.recipients[0]]});
  const subsequent=await (await rt.request('/schedules/'+other.id+'/send',{method:'POST'})).json();expect(subsequent.deliveries[0].status).toBe('opted_out');expect(rt.calls).toHaveLength(1);
 }finally{await rt.close();}
});

test('unconfigured delivery and preview contexts cannot send, and private tables are part of store initialization',async()=>{
 for(const env of [{RESEND_API_KEY:''},{CONTEXT:'deploy-preview'}]){
  const rt=await setup({env});try{
   const config=await (await rt.request('/config',{auth:null})).json();expect(config.deliveryConfigured).toBe(false);
   const row=await rt.save(draft);expect((await rt.request('/schedules/'+row.id+'/send',{method:'POST'})).status).toBe(503);
   for(const name of PERSONAL_EMAIL_TABLES)expect((await rt.db.query('SELECT to_regclass($1) AS name',[name])).rows[0].name).toBe(name);
   expect(rt.calls).toHaveLength(0);
  }finally{await rt.close();}
 }
});

test('accepted receipts survive a server restart and prevent another provider request',async()=>{
 const dataDir=await mkdtemp(join(tmpdir(),'helios-private-mail-'));let rt=await setup({dataDir});
 try{
  const row=await rt.save({...draft,recipients:[draft.recipients[0]]}),key=crypto.randomUUID();
  const before=await (await rt.request('/schedules/'+row.id+'/send',{method:'POST',key})).json();expect(before.sent).toBe(true);
  await rt.close();rt=await setup({dataDir});
  const after=await (await rt.request('/schedules/'+row.id+'/send',{method:'POST',key})).json();
  expect(after).toEqual(before);expect(rt.calls).toHaveLength(0);
 }finally{await rt.close();await rm(dataDir,{recursive:true,force:true});}
});

test('concurrent dispatches share one provider attempt and cannot claim an in-flight recipient as accepted',async()=>{
 let release,started;
 const begin=new Promise(resolve=>{started=resolve;});
 const hold=new Promise(resolve=>{release=resolve;});
 const rt=await setup({respond:async()=>{started();await hold;return Response.json({id:'provider-shared'});}});
 try{
  const row=await rt.save({...draft,recipients:[draft.recipients[0]]}),key=crypto.randomUUID();
  const one=rt.request('/schedules/'+row.id+'/send',{method:'POST',key});await begin;
  const concurrent=await (await rt.request('/schedules/'+row.id+'/send',{method:'POST',key})).json();
  expect(concurrent.sent).toBe(false);expect(concurrent.deliveries[0].status).toBe('pending');expect(concurrent.deliveries[0].providerId).toBeNull();expect(rt.calls).toHaveLength(1);
  release();expect((await (await one).json()).sent).toBe(true);
  const retry=await (await rt.request('/schedules/'+row.id+'/send',{method:'POST',key})).json();expect(retry.sent).toBe(true);expect(rt.calls).toHaveLength(1);
 }finally{release();await rt.close();}
});

test('pausing a daily schedule stops unsent recipients even if one request was already in flight',async()=>{
 let release,started;
 const begin=new Promise(resolve=>{started=resolve;});const hold=new Promise(resolve=>{release=resolve;});
 const rt=await setup({respond:async()=>{started();await hold;return Response.json({id:'provider-in-flight'});}});
 try{
  const row=await rt.save({...draft,time:'09:00',recipientPermissionConfirmed:true});
  await rt.request('/schedules/'+row.id+'/activate',{method:'POST',body:{automationId:'native-automation-123'}});
  const running=rt.request('/schedules/'+row.id+'/run',{method:'POST'});await begin;
  await rt.request('/schedules/'+row.id+'/pause',{method:'POST'});release();
  const result=await (await running).json();expect(result.acceptedCount).toBe(1);expect(result.complete).toBe(false);expect(result.sent).toBe(false);expect(rt.calls).toHaveLength(1);
 }finally{release();await rt.close();}
});
