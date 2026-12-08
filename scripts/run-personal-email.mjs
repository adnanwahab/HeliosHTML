// Native Codex automation bridge. Credentials stay in environment variables.
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';

export async function runPersonalEmail({scheduleId,env=process.env,fetchImpl=fetch}={}){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(scheduleId||''))throw Error('Provide the saved schedule UUID.');
  const token=env.HELIOS_ADMIN_TOKEN?.trim();
  if(!token)throw Error('HELIOS_ADMIN_TOKEN must be configured privately in the automation environment.');
  const site=new URL(env.HELIOS_EMAIL_SITE||'https://helioshtml.com');
  const canonical=site.protocol==='https:'&&(!site.port||site.port==='443')&&['helioshtml.com','www.helioshtml.com','heliosailol.netlify.app'].includes(site.hostname);
  const local=env.HELIOS_EMAIL_ALLOW_LOCAL==='1'&&site.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(site.hostname);
  if(site.username||site.password||site.pathname!=='/'||site.search||site.hash||(!canonical&&!local))throw Error('Use the canonical Helios origin; local test origins require explicit opt-in.');
  const response=await fetchImpl(new URL(`/api/email/personal/schedules/${scheduleId}/run`,site),{
    method:'POST',headers:{Authorization:`Bearer ${token}`,Origin:site.origin,'Content-Type':'application/json','Idempotency-Key':randomUUID()},
    body:'{}',signal:AbortSignal.timeout(45000),redirect:'error',
  });
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result)throw Error(`Email dispatch was not confirmed (HTTP ${response.status}). No automatic retry was performed.`);
  const deliveries=Array.isArray(result.deliveries)?result.deliveries:[];
  const accepted=deliveries.filter(item=>item&&typeof item.providerId==='string'&&item.providerId&&['sent','accepted'].includes(item.status)).length;
  const failed=deliveries.filter(item=>item&&['failed','uncertain'].includes(item.status)).length;
  const pending=deliveries.filter(item=>item&&['pending','sending'].includes(item.status)).length;
  const skipped=result.skipped===true;
  if(!skipped&&(!Array.isArray(result.deliveries)||result.sent===true&&!accepted))throw Error('The email service did not provide confirmed recipient receipts.');
  const complete=!skipped&&result.complete===true;
  // Do not print recipient addresses, message text, tokens or provider payloads.
  return {sent:result.sent===true,skipped,complete,acceptedCount:accepted,failedCount:failed,pendingCount:pending};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  runPersonalEmail({scheduleId:process.argv[2]}).then(result=>{
    process.stdout.write(JSON.stringify(result)+'\n');
    if(!result.skipped&&(!result.complete||result.failedCount||result.pendingCount))process.exitCode=1;
  }).catch(error=>{process.stderr.write(error.message+'\n');process.exitCode=1;});
}
