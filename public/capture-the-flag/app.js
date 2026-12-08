import {initPodcast} from './audio.js';
import {initDoodle} from './doodle.js';

const $=id=>document.getElementById(id);
if($('read-helios-blog'))$('read-helios-blog').href=new URL('../helios-blog.html',import.meta.url).href;
const api=new URL('../../api/capture-the-flag/posts',import.meta.url);
const sessionURL=new URL('../../api/session',import.meta.url);
const draftKey='helios-ctf-blog-draft-v1';
const pendingKey='helios-ctf-blog-pending-v1';
const flags=[...document.querySelectorAll('.capture input')];
let writable=false,publishing=false,nextCursor=null,pending=null;
let posts=[];
const setStatus=(message,error=false)=>{$('blog-status').textContent=message;$('blog-status').classList.toggle('error',error);};
const readJSON=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const saveJSON=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
function updateFlags(){
  const captured=flags.filter(flag=>flag.checked).length;
  $('count').textContent=`${captured} / 3 captured`;
  $('result').textContent=captured===3?'All three flags captured. Keep creating.':'Follow your inner compass. Start anywhere.';
  saveJSON('helios-capture-the-flag-v1',flags.filter(flag=>flag.checked).map(flag=>flag.id));
}
function capture(name){const flag=$('flag-'+name);flag.checked=true;updateFlags();}
const savedFlags=readJSON('helios-capture-the-flag-v1');
if(Array.isArray(savedFlags))for(const flag of flags)flag.checked=savedFlags.includes(flag.id);
for(const flag of flags)flag.addEventListener('change',updateFlags);
updateFlags();

const draft=readJSON(draftKey);
if(draft&&typeof draft.title==='string'&&typeof draft.body==='string'){
  $('blog-title').value=draft.title.slice(0,160);$('blog-body').value=draft.body.slice(0,16000);
}
pending=readJSON(pendingKey);
function currentDraft(){return {title:$('blog-title').value,body:$('blog-body').value};}
function updateEditor(save=false){
  const value=currentDraft();
  const words=value.body.trim()?value.body.trim().split(/\s+/u).length:0;
  $('word-count').textContent=`${words} ${words===1?'word':'words'} · ${value.body.length.toLocaleString()} / 16,000 characters`;
  $('blog-export').disabled=!value.title.trim()&&!value.body.trim();
  $('blog-submit').disabled=!writable||publishing||!value.title.trim()||!value.body.trim();
  if(save){
    if(pending&&(pending.title!==value.title.trim()||pending.body!==value.body.trim())){pending=null;saveJSON(pendingKey,null);}
    $('draft-status').textContent=saveJSON(draftKey,value)?'Draft saved on this device.':'Draft is here for this visit. Download a copy to keep it.';
  }
}
for(const id of ['blog-title','blog-body'])$(id).addEventListener('input',()=>updateEditor(true));
updateEditor();
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('blog-export').addEventListener('click',()=>{const d=currentDraft();download(`${d.title}\n\n${d.body}\n`,'capture-the-flag-blog.txt','text/plain;charset=utf-8');});

async function jsonFetch(url,options={}){
  const response=await fetch(url,{credentials:'same-origin',...options,signal:AbortSignal.timeout(15000)});
  let result;
  try{result=await response.json();}catch{throw Error('The public blog is unavailable. Your draft is still here.');}
  if(!response.ok)throw Error(result.error||'The request could not be completed. Your draft is still here.');
  return result;
}
async function identityHeaders(){return window.HeliosAccount?.fetchHeaders?await window.HeliosAccount.fetchHeaders():{};}
async function write(url,body,key){
  const identity=await identityHeaders();
  const session=await jsonFetch(sessionURL,{headers:identity});
  if(typeof session.csrfToken!=='string')throw Error('Could not establish a publishing session. Please try again.');
  return jsonFetch(url,{method:'POST',headers:{...identity,'Content-Type':'application/json','X-CSRF-Token':session.csrfToken,'Idempotency-Key':key},body:JSON.stringify(body)});
}
function renderPosts(){
  $('blog-posts').replaceChildren();
  for(const post of posts){
    const article=document.createElement('article');article.className='blog-post';article.id='post-'+post.id;
    const title=document.createElement('h3');title.textContent=post.title;
    const time=document.createElement('time');time.dateTime=post.createdAt;
    const date=new Date(post.createdAt);time.textContent=Number.isNaN(date.valueOf())?'Published on Helios':date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
    const body=document.createElement('p');body.className='post-body';body.textContent=post.body;
    article.append(title,time,body);
    if(post.canDelete){
      const button=document.createElement('button');button.type='button';button.className='quiet';button.textContent='Delete this post';
      button.addEventListener('click',async()=>{
        if(!confirm('Delete this public blog post?'))return;
        button.disabled=true;
        try{
          await write(new URL(api.href+'/'+encodeURIComponent(post.id)+'/delete'),{},crypto.randomUUID());
          posts=posts.filter(item=>item.id!==post.id);renderPosts();setStatus('Post deleted.');
        }catch(error){button.disabled=false;setStatus(error.message,true);}
      });article.append(button);
    }
    $('blog-posts').append(article);
  }
  $('blog-empty').hidden=posts.length>0;
  $('blog-more').hidden=!nextCursor;
}
async function loadPosts(append=false){
  const button=$('blog-more');button.disabled=true;
  try{
    const url=new URL(api);if(append&&nextCursor)url.searchParams.set('cursor',nextCursor);
    const result=await jsonFetch(url,{headers:await identityHeaders()});
    if(!Array.isArray(result.posts))throw Error('Could not load the public blog.');
    writable=result.writable===true;nextCursor=result.nextCursor||null;
    const incoming=result.posts.filter(post=>post&&typeof post.id==='string'&&typeof post.title==='string'&&typeof post.body==='string');
    posts=append?[...posts,...incoming.filter(post=>!posts.some(item=>item.id===post.id))]:incoming;
    $('publish-note').textContent=writable?'Posts are public on Helios. This browser can delete its own posts.':'This preview is read-only. Open the live Helios page to publish.';
    $('blog-live').hidden=writable;
    $('blog-empty').textContent='No posts yet. Write the first one.';
    renderPosts();
    if(!publishing)setStatus(writable?'Ready when you are.':'You can draft here; public posting is available on the live page.');
  }catch(error){writable=false;$('blog-empty').textContent='The public blog could not be loaded.';$('publish-note').textContent='Public posting is unavailable here. Your draft stays on this device.';$('blog-live').hidden=false;setStatus(error.message,true);}
  finally{button.disabled=false;updateEditor();}
}
$('blog-more').addEventListener('click',()=>loadPosts(true));
$('blog-refresh').addEventListener('click',()=>loadPosts());
$('blog-form').addEventListener('submit',async event=>{
  event.preventDefault();if(!writable||publishing||!$('blog-form').reportValidity())return;
  const value=currentDraft();const body={title:value.title.trim(),body:value.body.trim()};
  if(!body.title||!body.body)return;
  if(!pending||pending.title!==body.title||pending.body!==body.body||typeof pending.key!=='string')pending={...body,key:crypto.randomUUID()};
  saveJSON(pendingKey,pending);
  publishing=true;$('blog-title').readOnly=true;$('blog-body').readOnly=true;updateEditor();setStatus('Publishing to Helios…');
  try{
    const result=await write(api,body,pending.key);
    if(!result.post||typeof result.post.id!=='string')throw Error('The server did not confirm publication. Keep this draft and try again.');
    posts=[result.post,...posts.filter(post=>post.id!==result.post.id)];renderPosts();
    $('blog-title').value='';$('blog-body').value='';saveJSON(draftKey,{title:'',body:''});pending=null;saveJSON(pendingKey,null);
    $('draft-status').textContent='Start another draft whenever you like.';capture('blog');setStatus('Posted publicly to the Helios blog.');
    $('blog-posts').firstElementChild?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
  }catch(error){setStatus(error.message,true);}
  finally{publishing=false;$('blog-title').readOnly=false;$('blog-body').readOnly=false;updateEditor();}
});
loadPosts();
initPodcast({onCapture:()=>capture('podcast')});
initDoodle({onCapture:()=>capture('doodle')});
