import {createHash, createHmac, randomBytes, randomUUID, timingSafeEqual} from 'node:crypto';

export const PERSONAL_EMAIL_TABLES=['personal_email_schedules','personal_email_runs','personal_email_deliveries','personal_email_optouts'];
export const PERSONAL_EMAIL_SCHEMA=[
  `CREATE TABLE IF NOT EXISTS personal_email_schedules(
    id TEXT PRIMARY KEY, recipients TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL,
    gifs TEXT NOT NULL, local_time TEXT, time_zone TEXT NOT NULL, permission_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    copy_to TEXT, enabled BOOLEAN NOT NULL DEFAULT FALSE, automation_id TEXT, revision INTEGER NOT NULL DEFAULT 1,
    unsubscribe_secret TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS personal_email_runs(
    id TEXT PRIMARY KEY, schedule_id TEXT NOT NULL REFERENCES personal_email_schedules(id), request_key TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('manual','daily')), occurrence TEXT NOT NULL, revision INTEGER NOT NULL,
    payload_hash TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(schedule_id,request_key))`,
  `CREATE TABLE IF NOT EXISTS personal_email_deliveries(
    id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES personal_email_runs(id), schedule_id TEXT NOT NULL REFERENCES personal_email_schedules(id),
    recipient TEXT NOT NULL, recipient_hash TEXT NOT NULL, provider_key TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK(status IN ('pending','sending','sent','failed','uncertain','skipped')),
    provider_id TEXT, attempts INTEGER NOT NULL DEFAULT 0, first_attempt_at BIGINT, claimed_at BIGINT,
    last_error TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(run_id,recipient_hash))`,
  'CREATE INDEX IF NOT EXISTS personal_email_deliveries_history ON personal_email_deliveries(schedule_id,created_at DESC,id DESC)',
  'CREATE TABLE IF NOT EXISTS personal_email_optouts(recipient_hash TEXT PRIMARY KEY,created_at TEXT NOT NULL)',
];

const digest=value=>createHash('sha256').update(value).digest('hex');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const requestKey=/^[A-Za-z0-9-]{16,80}$/;
// Resend retains idempotency keys for 24h. Stop uncertain retries one hour
// before that boundary rather than risking a second delivery after expiry.
const HOUR=3600000,RETRY_WINDOW=23*HOUR,CLAIM_MS=120000;
const scheduleView=row=>({id:row.id,recipients:JSON.parse(row.recipients),subject:row.subject,text:row.body,gifs:JSON.parse(row.gifs),time:row.local_time,timeZone:row.time_zone,recipientPermissionConfirmed:row.permission_confirmed,copyTo:row.copy_to,enabled:row.enabled,automationId:row.automation_id,revision:row.revision,createdAt:row.created_at,updatedAt:row.updated_at});
const deliveryView=(row,occurrence)=>({id:row.id,scheduleId:row.schedule_id,recipient:row.recipient,status:row.status==='sent'?'accepted':row.status==='skipped'?'opted_out':row.status==='sending'?'pending':row.status,providerId:row.provider_id,createdAt:row.created_at,updatedAt:row.updated_at,occurrence,reason:row.last_error});

export function personalLocalClock(timeZone,timestamp){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(timestamp));
  const fields=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return {date:`${fields.year}-${fields.month}-${fields.day}`,time:`${fields.hour}:${fields.minute}`};
}

export function createPersonalEmail({store,config,adminToken,origins=[],normalizeEmail,Problem,readBody,fetchImpl=fetch,now=Date.now,deploymentContext=null}){
  const db=store.db;
  const fail=(status,message)=>{throw new Problem(status,message);};
  const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  const stamp=()=>new Date(now()).toISOString();
  const deliveryConfigured=()=>Boolean(config.apiKey&&config.from)&&!['deploy-preview','branch-deploy','preview-server'].includes(deploymentContext);
  const auth=request=>{if(!adminToken)fail(503,'Mail administration is not configured.');if(!equal(request.headers.get('authorization'),'Bearer '+adminToken))fail(403,'Maintainer authorization required.');};
  const requireKey=request=>{const key=request.headers.get('idempotency-key');if(!key||!requestKey.test(key))fail(400,'Provide a unique Idempotency-Key.');return key;};
  const getSchedule=async(id,q=db)=>{if(!uuid.test(id))fail(404,'Email schedule not found.');const row=(await q.query('SELECT * FROM personal_email_schedules WHERE id=$1',[id])).rows[0];if(!row)fail(404,'Email schedule not found.');return row;};
  const stopped=async(hash,q=db)=>Boolean((await q.query('SELECT recipient_hash FROM personal_email_optouts WHERE recipient_hash=$1',[hash])).rows.length);
  const token=(row,recipientHash)=>createHmac('sha256',row.unsubscribe_secret).update(recipientHash).digest('base64url');
  function optOutUrl(row,recipientHash){
    const url=new URL('/api/email/personal/opt-out',config.publicUrl);url.searchParams.set('schedule',row.id);url.searchParams.set('recipient',recipientHash);url.searchParams.set('token',token(row,recipientHash));return url.href;
  }
  function draft(input){
    const fields=new Set(['id','recipients','subject','text','gifs','time','timeZone','recipientPermissionConfirmed','copyTo']);
    if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!fields.has(k)))fail(400,'Provide the email draft fields only.');
    if(input.id!==undefined&&!uuid.test(input.id))fail(400,'Invalid schedule identifier.');
    const recipients=input.recipients??[];
    if(!Array.isArray(recipients)||recipients.length>10)fail(400,'Provide at most 10 recipients.');
    const normalized=recipients.map(item=>{
      if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(k=>!['name','email'].includes(k))||typeof item.name!=='string'||item.name.length>80||typeof item.email!=='string')fail(400,'Each recipient needs a name and email field.');
      const email=item.email.trim()?normalizeEmail(item.email):'';if(email===null)fail(400,'A recipient email address is invalid.');
      return {name:item.name.trim(),email};
    });
    const emails=normalized.filter(r=>r.email).map(r=>r.email);if(new Set(emails).size!==emails.length)fail(400,'Use each recipient email address once.');
    const strings={subject:input.subject??'',text:input.text??''};
    for(const [key,max] of [['subject',200],['text',10000]])if(typeof strings[key]!=='string'||strings[key].length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(strings[key])||key==='subject'&&/[\r\n]/.test(strings[key]))fail(400,`Invalid ${key}; maximum ${max} characters.`);
    const gifs=input.gifs??[];if(!Array.isArray(gifs)||gifs.length>6)fail(400,'Provide at most six HTTPS GIF URLs.');
    const images=gifs.map(value=>{
      if(typeof value!=='string'||value.length>2048)fail(400,'Each GIF needs a valid HTTPS URL.');
      try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443'||!url.hostname.includes('.')||/^[\d.]+$/.test(url.hostname)||url.hostname.endsWith('.localhost')||url.hostname.includes(':'))throw Error();url.hash='';return url.href;}catch{fail(400,'Each GIF needs a public HTTPS URL without credentials.');}
    });
    const time=input.time===null||input.time===undefined||input.time===''?null:input.time;
    if(time!==null&&(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))fail(400,'Use a daily time in HH:mm format.');
    const timeZone=input.timeZone||'America/Chicago';
    if(typeof timeZone!=='string'||timeZone.length>80)fail(400,'Use a valid time zone.');
    try{personalLocalClock(timeZone,now());}catch{fail(400,'Use a valid time zone.');}
    if(input.recipientPermissionConfirmed!==undefined&&typeof input.recipientPermissionConfirmed!=='boolean')fail(400,'Daily recipient permission must be true or false.');
    const copyTo=input.copyTo===null||input.copyTo===undefined||input.copyTo===''?null:normalizeEmail(input.copyTo);
    if(copyTo===null&&input.copyTo&&input.copyTo!=='')fail(400,'The optional copy address is invalid.');
    if(copyTo&&emails.includes(copyTo))fail(400,'Use a separate copy address, rather than a recipient address.');
    return {recipients:normalized,subject:strings.subject.trim(),text:strings.text.trim(),gifs:[...new Set(images)],time,timeZone,recipientPermissionConfirmed:input.recipientPermissionConfirmed===true,copyTo};
  }
  function complete(row,daily=false){
    const view=scheduleView(row);
    if(!view.recipients.length||view.recipients.some(r=>!normalizeEmail(r.email))||!view.subject||!view.text)fail(400,'Complete the recipient email addresses, subject and message before sending.');
    if(daily&&(!view.time||!view.recipientPermissionConfirmed))fail(400,'Set a daily time and confirm permission from every daily recipient before activation.');
    return view;
  }
  async function save(input){
    const value=draft(input),id=input.id||randomUUID();
    return db.transaction(async q=>{
      await q.query('SELECT pg_advisory_xact_lock(hashtext($1))',['personal-schedule:'+id]);
      const prior=input.id?await getSchedule(id,q):null;
      const values=[JSON.stringify(value.recipients),value.subject,value.text,JSON.stringify(value.gifs),value.time,value.timeZone,value.recipientPermissionConfirmed,value.copyTo,stamp(),id];
      if(prior)await q.query('UPDATE personal_email_schedules SET recipients=$1,subject=$2,body=$3,gifs=$4,local_time=$5,time_zone=$6,permission_confirmed=$7,copy_to=$8,updated_at=$9,enabled=FALSE,automation_id=NULL,revision=revision+1 WHERE id=$10',values);
      else await q.query('INSERT INTO personal_email_schedules(recipients,subject,body,gifs,local_time,time_zone,permission_confirmed,copy_to,updated_at,id,enabled,automation_id,revision,unsubscribe_secret,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,FALSE,NULL,1,$11,$9)',[...values,randomBytes(32).toString('hex')]);
      return scheduleView(await getSchedule(id,q));
    });
  }
  function payload(row,view,recipient){
    const unsubscribe=optOutUrl(row,digest(recipient.email));
    const images=view.gifs.map((src,i)=>`<p><img src="${escape(src)}" alt="Anime GIF ${i+1}" style="display:block;max-width:100%;height:auto"></p>`).join('');
    return {from:config.from,to:[recipient.email],subject:view.subject,text:view.text+'\n\nStop future personal emails: '+unsubscribe,
      html:`<!doctype html><html lang="en"><body><div style="font:16px/1.6 Arial,sans-serif;max-width:620px;margin:auto"><p style="white-space:pre-wrap">${escape(view.text)}</p>${images}<p style="font-size:12px"><a href="${escape(unsubscribe)}">Stop future personal emails from Helios</a></p></div></body></html>`,
      ...(view.copyTo?{bcc:[view.copyTo]}:{}),...(config.replyTo?{reply_to:config.replyTo}:{}),headers:{'List-Unsubscribe':`<${unsubscribe}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}};
  }
  async function prepareRun(id,kind,key){
    return db.transaction(async q=>{
      await q.query('SELECT pg_advisory_xact_lock(hashtext($1))',['personal-schedule:'+id]);
      const row=await getSchedule(id,q);
      if(kind==='daily'&&!row.enabled)return {skipped:true,reason:'paused'};
      const view=complete(row,kind==='daily');
      const clock=personalLocalClock(view.timeZone,now());
      if(kind==='daily'&&!row.automation_id)return {skipped:true,reason:'automation_not_linked'};
      if(kind==='daily'&&clock.time<view.time)return {skipped:true,reason:'not_due'};
      const occurrence=kind==='daily'?'daily:'+clock.date:'manual:'+key;
      const request=kind==='daily'?occurrence:'manual:'+key;
      const hash=digest(JSON.stringify({recipients:view.recipients,subject:view.subject,text:view.text,gifs:view.gifs,copyTo:view.copyTo,from:config.from,replyTo:config.replyTo,publicUrl:config.publicUrl}));
      let run=(await q.query('SELECT * FROM personal_email_runs WHERE schedule_id=$1 AND request_key=$2',[id,request])).rows[0];
      if(run&&run.payload_hash!==hash)fail(409,'This request already refers to a different version of the message. Use a new one-time request, or wait for the next daily occurrence.');
      if(!run){
        run={id:randomUUID(),occurrence,kind};
        await q.query('INSERT INTO personal_email_runs(id,schedule_id,request_key,kind,occurrence,revision,payload_hash,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[run.id,id,request,kind,occurrence,row.revision,hash,stamp()]);
        for(const recipient of view.recipients){
          const recipientHash=digest(recipient.email),providerKey='helios-personal/'+run.id+'/'+recipientHash;
          await q.query('INSERT INTO personal_email_deliveries(id,run_id,schedule_id,recipient,recipient_hash,provider_key,status,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,\'pending\',$7,$7)',[randomUUID(),run.id,id,recipient.email,recipientHash,providerKey,stamp()]);
        }
      }
      return {row,view,run};
    });
  }
  async function sendRecipient(prepared,delivery){
    const claimed=await db.transaction(async q=>{
      const current=(await q.query('SELECT * FROM personal_email_deliveries WHERE id=$1 FOR UPDATE',[delivery.id])).rows[0];
      if(['sent','skipped'].includes(current.status))return null;
      const schedule=await getSchedule(current.schedule_id,q);
      if(prepared.run.kind==='daily'&&(!schedule.enabled||!schedule.permission_confirmed||!schedule.automation_id))return null;
      if(schedule.revision!==prepared.row.revision)fail(409,'The message changed while sending. Review the current draft before continuing.');
      if(await stopped(current.recipient_hash,q)){
        await q.query("UPDATE personal_email_deliveries SET status='skipped',last_error='recipient_opted_out',updated_at=$1 WHERE id=$2",[stamp(),current.id]);return null;
      }
      if(current.status==='sending'&&current.claimed_at>now()-CLAIM_MS)return null;
      if(['sending','uncertain'].includes(current.status)&&current.first_attempt_at!==null&&current.first_attempt_at<now()-RETRY_WINDOW){
        await q.query("UPDATE personal_email_deliveries SET status='uncertain',last_error='retry_window_expired_review_required',updated_at=$1 WHERE id=$2",[stamp(),current.id]);return null;
      }
      await q.query("UPDATE personal_email_deliveries SET status='sending',attempts=attempts+1,first_attempt_at=COALESCE(first_attempt_at,$1),claimed_at=$1,updated_at=$2 WHERE id=$3",[now(),stamp(),current.id]);
      return current;
    });
    if(!claimed)return;
    const recipient=prepared.view.recipients.find(r=>r.email===delivery.recipient);
    let status='uncertain',providerId=null,error='provider_confirmation_unavailable';
    try{
      const response=await fetchImpl(config.apiBase+'/emails',{method:'POST',headers:{Authorization:'Bearer '+config.apiKey,'Content-Type':'application/json','Idempotency-Key':delivery.provider_key},body:JSON.stringify(payload(prepared.row,prepared.view,recipient)),signal:AbortSignal.timeout(10000)});
      const result=await response.json().catch(()=>({}));
      if(response.ok&&typeof result.id==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(result.id)){status='sent';providerId=result.id;error=null;}
      else{status=[400,401,403,404,422,429].includes(response.status)?'failed':'uncertain';error='provider_status_'+response.status;}
    }catch{}
    await db.query('UPDATE personal_email_deliveries SET status=$1,provider_id=$2,last_error=$3,claimed_at=NULL,updated_at=$4 WHERE id=$5',[status,providerId,error,stamp(),delivery.id]);
  }
  async function dispatch(id,kind,key){
    if(!deliveryConfigured())fail(503,'Resend sending is not configured on this deployment.');
    const prepared=await prepareRun(id,kind,key);
    if(prepared.skipped)return {sent:false,acceptedCount:0,complete:false,deliveries:[],...prepared};
    await store.limit('personal-email-dispatch',30,HOUR);
    const started=Date.now();
    const deliveries=(await db.query('SELECT * FROM personal_email_deliveries WHERE run_id=$1 ORDER BY created_at,id',[prepared.run.id])).rows;
    for(const delivery of deliveries){if(Date.now()-started>35000)break;await sendRecipient(prepared,delivery);}
    const latest=(await db.query('SELECT * FROM personal_email_deliveries WHERE run_id=$1 ORDER BY created_at,id',[prepared.run.id])).rows;
    const acceptedCount=latest.filter(row=>row.status==='sent'&&row.provider_id).length;
    const complete=latest.every(row=>['sent','skipped'].includes(row.status));
    return {sent:acceptedCount>0&&complete,acceptedCount,complete,deliveries:latest.map(row=>deliveryView(row,prepared.run.occurrence))};
  }
  async function optOut(request,url){
    if(!['GET','HEAD','POST'].includes(request.method))return json({error:'Use GET or POST.'},405);
    const id=url.searchParams.get('schedule'),recipient=url.searchParams.get('recipient'),given=url.searchParams.get('token');
    if(!uuid.test(id||'')||!/^[a-f0-9]{64}$/.test(recipient||''))fail(404,'This stop-email link is invalid.');
    const row=await getSchedule(id);
    if(!equal(given,token(row,recipient)))fail(404,'This stop-email link is invalid.');
    if(request.method==='POST'){
      await readBody(request,2048);
      await db.query('INSERT INTO personal_email_optouts(recipient_hash,created_at) VALUES($1,$2) ON CONFLICT(recipient_hash) DO NOTHING',[recipient,stamp()]);
    }
    const done=request.method==='POST';
    const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Personal email preferences</title><body><main><h1>${done?'Personal emails stopped':'Stop personal emails from Helios?'}</h1><p>${done?'This address will be skipped in future personal-message sends.':'Use this button to stop future personal-message sends to this address.'}</p>${done?'':`<form method="post" action="${escape(url.pathname+url.search)}"><button type="submit">Stop personal emails</button></form>`}</main></body></html>`;
    return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; form-action 'self'; base-uri 'none'",'X-Content-Type-Options':'nosniff'}});
  }
  async function handle(request,url){
    if(!url.pathname.startsWith('/api/email/personal/'))return null;
    if(url.pathname==='/api/email/personal/config')return request.method==='GET'?json({deliveryConfigured:deliveryConfigured(),administrationConfigured:Boolean(adminToken),schedulerConfigured:false}):json({error:'Use GET.'},405);
    if(url.pathname==='/api/email/personal/opt-out')return optOut(request,url);
    auth(request);
    const action=url.pathname.match(/^\/api\/email\/personal\/schedules\/([a-f0-9-]{36})\/(send|run|pause|activate)$/i);
    if(request.method==='GET'){
      if(url.pathname==='/api/email/personal/schedules')return json({schedules:(await db.query('SELECT * FROM personal_email_schedules ORDER BY updated_at DESC,id DESC LIMIT 100')).rows.map(scheduleView)});
      if(url.pathname==='/api/email/personal/history'){
        const id=url.searchParams.get('scheduleId');if(id)await getSchedule(id);
        const rows=(await db.query(`SELECT d.*,r.occurrence FROM personal_email_deliveries d JOIN personal_email_runs r ON r.id=d.run_id ${id?'WHERE d.schedule_id=$1':''} ORDER BY d.created_at DESC,d.id DESC LIMIT 100`,id?[id]:[])).rows;
        return json({history:rows.map(row=>deliveryView(row,row.occurrence))});
      }
      return json({error:'Personal email route not found.'},404);
    }
    if(request.method!=='POST')return json({error:'Use GET or POST.'},405);
    if(![url.origin,...origins].includes(request.headers.get('origin')))fail(403,'A same-origin request is required.');
    if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))fail(415,'Use application/json.');
    let input;try{input=JSON.parse(await readBody(request,65536));}catch(error){if(error instanceof Problem)throw error;fail(400,'Invalid JSON.');}
    if(url.pathname==='/api/email/personal/schedules')return json({schedule:await save(input)},input.id?200:201);
    if(!action)return json({error:'Personal email route not found.'},404);
    const [,id,verb]=action;
    if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>verb==='activate'?k!=='automationId':true))fail(400,'Provide only the fields required for this action.');
    if(verb==='send'||verb==='run')return json(await dispatch(id,verb==='run'?'daily':'manual',requireKey(request)));
    if(verb==='pause'){
      await getSchedule(id);await db.query('UPDATE personal_email_schedules SET enabled=FALSE,updated_at=$1 WHERE id=$2',[stamp(),id]);return json({schedule:scheduleView(await getSchedule(id))});
    }
    if(!deliveryConfigured())fail(503,'Resend sending is not configured on this deployment.');
    if(typeof input.automationId!=='string'||!/^[A-Za-z0-9_-]{8,160}$/.test(input.automationId))fail(400,'Link the native automation identifier after creating the daily automation.');
    const activated=await db.transaction(async q=>{
      await q.query('SELECT pg_advisory_xact_lock(hashtext($1))',['personal-schedule:'+id]);const row=await getSchedule(id,q);complete(row,true);
      await q.query('UPDATE personal_email_schedules SET enabled=TRUE,automation_id=$1,updated_at=$2 WHERE id=$3',[input.automationId,stamp(),id]);return scheduleView(await getSchedule(id,q));
    });return json({schedule:activated});
  }
  return {handle};
}
