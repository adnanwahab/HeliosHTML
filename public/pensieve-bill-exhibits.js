const ORIGIN = 'https://digital-pensieve.fly.dev';
let entries = [];
let dialog, frame;
const element = (tag,className,text) => {const node=document.createElement(tag); if(className)node.className=className;if(text)node.textContent=text;return node;};
function exhibitUrl(exhibit) {
  const url=new URL(exhibit.path,ORIGIN);
  if(url.origin!==ORIGIN||!url.pathname.startsWith('/visualizations/')||!url.pathname.endsWith('.html'))throw Error('Invalid Pensieve exhibit');
  return url.href;
}
function viewer() {
  if(dialog)return dialog;
  dialog=element('dialog','pensieve-modal');dialog.id='pensieve-exhibit-dialog';dialog.setAttribute('aria-labelledby','pensieve-exhibit-title');
  const head=element('div','pensieve-modal-head'),copy=element('div'),title=element('h2','','Digital Pensieve exhibit'),fit=element('p');title.id='pensieve-exhibit-title';fit.id='pensieve-exhibit-fit';copy.append(title,fit);
  const tools=element('div','pensieve-modal-tools'),external=element('a','','Open full exhibit ↗'),close=element('button','','Close ✕');external.id='pensieve-exhibit-external';external.target='_blank';external.rel='noopener noreferrer';close.type='button';close.setAttribute('aria-label','Close Pensieve exhibit');close.addEventListener('click',()=>dialog.close());tools.append(external,close);head.append(copy,tools);
  frame=element('iframe');frame.id='pensieve-exhibit-frame';frame.setAttribute('allow','fullscreen; gamepad');frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';
  const foot=element('div','pensieve-modal-foot','Interactive exhibit from Digital Pensieve. If it cannot load here, open the full exhibit.');
  dialog.append(head,frame,foot);document.body.append(dialog);
  dialog.addEventListener('close',()=>frame.removeAttribute('src'));
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  return dialog;
}
function open(exhibit) {
  const url=exhibitUrl(exhibit),modal=viewer();
  if(typeof modal.showModal!=='function'){location.href=url;return;}
  modal.querySelector('h2').textContent=exhibit.title;modal.querySelector('#pensieve-exhibit-fit').textContent=exhibit.fit;
  modal.querySelector('a').href=url;frame.title=exhibit.title+' · Digital Pensieve';frame.src=url;modal.showModal();
}
function actions(entry) {
  const list=element('div','pensieve-exhibit-actions');
  for(const exhibit of entry.exhibits){
    const control=element(exhibit.embed?'button':'a','',exhibit.title);
    if(exhibit.embed){control.type='button';control.setAttribute('aria-haspopup','dialog');control.addEventListener('click',()=>open(exhibit));}
    else {control.href=exhibitUrl(exhibit);control.target='_blank';control.rel='noopener noreferrer';}
    control.title=exhibit.fit;
    const badge=element('span','pensieve-fit',exhibit.kind==='direct'?'Exhibit':'Related');badge.setAttribute('aria-hidden','true');control.append(badge);list.append(control);
  }
  return list;
}
function populate() {
  if(!entries.length)return;
  for(const slot of document.querySelectorAll('[data-pensieve-bill]')){
    if(slot.dataset.ready==='true')continue;
    const entry=entries.find(item=>item.bill===Number(slot.dataset.pensieveBill));if(!entry)continue;
    slot.dataset.ready='true';slot.className='pensieve-exhibits';
    slot.append(element('p','pensieve-kicker','From Digital Pensieve'),element('p','',entry.note),actions(entry));
  }
  const map=document.getElementById('pensieve-bill-map');
  if(map&&!map.dataset.ready){
    map.dataset.ready='true';map.classList.add('pensieve-bill-map');
    for(const entry of entries){const card=element('article','pensieve-map-card'),link=element('a','',`Bill ${String(entry.bill).padStart(2,'0')} ↗`);link.href='/?bill='+entry.bill;card.append(link,element('h3','',entry.title),element('p','',entry.note),actions(entry));map.append(card);}
  }
}
document.addEventListener('helios:bill-catalog-ready',populate);
if(new URLSearchParams(location.search).get('view')!=='alternate'){
  fetch('/public/pensieve-bill-exhibits.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)}).then(response=>{if(!response.ok)throw Error();return response.json();}).then(data=>{
    if(data.version!==1||data.origin!==ORIGIN||!Array.isArray(data.bills)||data.bills.length!==18||data.bills.some((entry,index)=>entry.bill!==index+1||!Array.isArray(entry.exhibits)))throw Error('Invalid exhibit map');
    for(const entry of data.bills)for(const exhibit of entry.exhibits)exhibitUrl(exhibit);
    entries=data.bills;populate();
  }).catch(()=>{for(const slot of document.querySelectorAll('[data-pensieve-bill]'))slot.textContent='Pensieve exhibit links are temporarily unavailable.';});
}
