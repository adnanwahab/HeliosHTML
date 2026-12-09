export const DRAFT_KEY='helios.daily-idea-voting.v1.draft';
export const DRAFT_LIMITS=Object.freeze({idea:100,why:350,first:250});
export function normalizeIdeaDraft(raw,{requireIdea=true}={}){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Please give your idea a name.');
  const draft={};
  for(const[field,max]of Object.entries(DRAFT_LIMITS)){
    const value=raw[field]??'';
    if(typeof value!=='string'||value.length>max)throw Error('Please keep each field within its character limit.');
    draft[field]=value.trim();
  }
  if(requireIdea&&!draft.idea)throw Error('Please give your idea a name first.');
  return draft;
}
export function publicIdeaUrl(raw){
  const draft=normalizeIdeaDraft(raw),url=new URL('https://github.com/adnanwahab/HeliosHTML/issues/new');
  url.searchParams.set('title','[Daily idea] '+draft.idea);
  url.searchParams.set('body',[
    '## Idea',draft.idea,'','## Why it matters',draft.why||'Not added yet.','',
    '## First thing to try',draft.first||'Open for discussion.','',
    '## Questions for public review','Who is affected? What evidence, objections, costs, or small tests should we consider?','',
    'Prepared from the Daily Voting idea desk. This is an idea for discussion, not a recorded public vote or an approved project.'
  ].join('\n'));
  return url.href;
}

const EXAMPLES={
  shade:{idea:'More shade where we wait',why:'People waiting at our bus stops could use a cooler, more comfortable place to pause.',first:'Ask neighbors which stop needs shade most, then explore one small pilot with the people responsible for the site.'},
  study:{idea:'A quiet study room after work',why:'People who work during the day may need a welcoming place to read, study, or take an evening class.',first:'Ask one library about a weekly evening room, accessibility needs, and a small trial.'},
  repair:{idea:'A shared neighborhood repair shelf',why:'Useful things sometimes get discarded when someone is missing a tool or a little help.',first:'Talk with a local community space about an optional repair hour and a small shared-tool shelf.'}
};
const STEPS={
  idea:'Bring one idea and explain why it matters. You can prepare a public GitHub issue below, then decide whether to post it.',
  priority:'A future advisory process could help people choose which questions deserve attention. This page does not collect general priority votes or display vote counts.',
  review:'Volunteers would read the idea, hear affected people, examine evidence and objections, and identify useful next questions. Review depends on people and capacity; it is not an automatic assignment.',
  findings:'A reviewer could publish sources, uncertainties, reasons, and a suggested next step. Findings remain open to correction, and an idea may be revised, deferred, or explored through a small trial.'
};

function initDailyIdeas(){
  const $=id=>document.getElementById(id),form=$('idea-form'),link=$('public-review-link');
  const fields={idea:$('idea-title'),why:$('idea-why'),first:$('idea-first')};
  const values=()=>Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value]));
  function status(message,error=false){$('idea-status').textContent=message;$('idea-status').dataset.state=error?'error':'info';}
  function invalidatePrepared(){link.hidden=true;link.removeAttribute('href');$('public-review-note').hidden=true;}
  function preview(){
    const draft=values();$('idea-preview-title').textContent=draft.idea.trim()||'Your idea could start here.';
    $('idea-preview-why').textContent=draft.why.trim()||'The people, the problem, the possibility.';
    $('idea-preview-first').textContent=draft.first.trim()||'One useful next question.';
  }
  form.addEventListener('input',()=>{const prepared=!link.hidden;invalidatePrepared();preview();if(prepared)status('Draft changed. Prepare it again before opening the public idea form.');});
  form.addEventListener('invalid',()=>status('Please give your idea a name first.',true),true);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try{
      link.href=publicIdeaUrl(values());link.hidden=false;$('public-review-note').hidden=false;
      link.setAttribute('aria-describedby','public-review-note');
      status('Draft prepared, not posted. Open the public idea form to check it and choose whether to post on GitHub.');
      link.focus({preventScroll:true});
    }catch(error){invalidatePrepared();status(error.message,true);}
  });
  $('save-local-draft').addEventListener('click',()=>{
    try{
      const draft=normalizeIdeaDraft(values(),{requireIdea:false}),savedAt=new Date().toISOString();
      localStorage.setItem(DRAFT_KEY,JSON.stringify({version:1,draft,savedAt}));
      const time=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(savedAt));
      status('Draft saved on this device at '+time+'. Nothing was posted publicly.');
    }catch{status('Your draft is still on the page, but browser storage could not save it.',true);}
  });
  $('clear-local-draft').addEventListener('click',()=>{
    try{localStorage.removeItem(DRAFT_KEY);form.reset();invalidatePrepared();preview();status('Draft cleared on this device. Nothing was posted.');}
    catch{status('Browser storage could not clear the saved copy. Your visible draft has been kept.',true);}
  });
  for(const button of document.querySelectorAll('[data-example]'))button.addEventListener('click',()=>{
    const example=EXAMPLES[button.dataset.example];if(!example)return;
    for(const[field,input]of Object.entries(fields))input.value=example[field];
    invalidatePrepared();preview();status('Example loaded for you to edit. Nothing was saved or posted.');
    fields.idea.focus();
  });
  for(const button of document.querySelectorAll('[data-review-step]'))button.addEventListener('click',()=>{
    for(const other of document.querySelectorAll('[data-review-step]'))other.setAttribute('aria-pressed',String(other===button));
    $('review-step-copy').textContent=STEPS[button.dataset.reviewStep];
  });
  try{
    const value=localStorage.getItem(DRAFT_KEY);
    if(value){
      const saved=JSON.parse(value);if(saved.version!==1)throw Error('Unsupported draft');
      const draft=normalizeIdeaDraft(saved.draft,{requireIdea:false});
      for(const[field,input]of Object.entries(fields))input.value=draft[field];
      status('Your saved draft was restored from this device. It has not been posted by this page.');
    }
  }catch{status('A saved draft could not be restored. You can still write an idea here.',true);}
  preview();$('prepare-idea').disabled=false;document.body.dataset.ideaReady='true';
}
if(typeof document!=='undefined')initDailyIdeas();
