import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runPersonalEmail} from '../scripts/run-personal-email.mjs';

const scheduleId='11111111-2222-4333-8444-555555555555';
const env={HELIOS_ADMIN_TOKEN:'private-test-token'};
test('the automation bridge rejects absent credentials and off-site destinations without sending',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;throw Error('Unexpected request');};
 await assert.rejects(runPersonalEmail({scheduleId,env:{},fetchImpl}),/configured privately/);
 await assert.rejects(runPersonalEmail({scheduleId:'invalid',env,fetchImpl}),/UUID/);
 for(const site of ['https://example.org','http://helioshtml.com','https://helioshtml.com:8443','https://user:password@helioshtml.com','https://helioshtml.com/private']){
  await assert.rejects(runPersonalEmail({scheduleId,env:{...env,HELIOS_EMAIL_SITE:site},fetchImpl}),/canonical Helios origin/);
 }
 assert.equal(calls,0);
});
test('the bridge authenticates one server-checked daily run and returns only a redacted result',async()=>{
 let calls=0;
 const result=await runPersonalEmail({scheduleId,env,fetchImpl:async(url,options)=>{
  calls++;assert.equal(url.href,`https://helioshtml.com/api/email/personal/schedules/${scheduleId}/run`);
  assert.equal(options.headers.Authorization,'Bearer '+env.HELIOS_ADMIN_TOKEN);
  assert.equal(options.headers.Origin,'https://helioshtml.com');assert.equal(options.method,'POST');assert.equal(options.body,'{}');assert.equal(options.redirect,'error');
  assert.match(options.headers['Idempotency-Key'],/^[a-f0-9-]{36}$/);
  return Response.json({sent:true,complete:true,deliveries:[{recipient:'person@example.test',status:'accepted',providerId:'provider-1'}]});
 }});
 assert.equal(calls,1);assert.deepEqual(result,{sent:true,skipped:false,complete:true,acceptedCount:1,failedCount:0,pendingCount:0});
 assert.doesNotMatch(JSON.stringify(result),/example\.test|private-test-token|provider-1/);
});
test('paused runs are reported as skipped and failures never expose provider error bodies',async()=>{
 const skipped=await runPersonalEmail({scheduleId,env,fetchImpl:async()=>Response.json({sent:false,skipped:true,reason:'paused',deliveries:[]})});
 assert.equal(skipped.skipped,true);assert.equal(skipped.sent,false);
 await assert.rejects(runPersonalEmail({scheduleId,env,fetchImpl:async()=>Response.json({error:'private provider details'},{status:503})}),error=>/HTTP 503/.test(error.message)&&!error.message.includes('provider details'));
 await assert.rejects(runPersonalEmail({scheduleId,env,fetchImpl:async()=>Response.json({sent:true,complete:true,deliveries:[]})}),/confirmed recipient receipts/);
 const partial=await runPersonalEmail({scheduleId,env,fetchImpl:async()=>Response.json({sent:false,complete:false,deliveries:[{status:'accepted',providerId:'one'},{status:'uncertain'},{status:'pending'}]})});
 assert.equal(partial.complete,false);assert.equal(partial.acceptedCount,1);assert.equal(partial.failedCount,1);assert.equal(partial.pendingCount,1);
});
