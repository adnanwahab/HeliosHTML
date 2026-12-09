import {STORAGE_KEYS,ROOM_NAMES,STATUS_NAMES,chicagoDay,dayLabel,monthCalendar,shiftMonth,readRecords,saveRecord,removeRecord,makeRecord} from './project-pathways-data.js';
const $=id=>document.getElementById(id),kind=document.body.dataset.pathway;
let storage,records=[],storageReady=true,currentId=null,dirty=false;
const status=(message,error=false)=>{$('save-status').textContent=message;$('save-status').dataset.error=String(error);};
try{storage=window.localStorage;records=readRecords(storage,kind);}catch(error){storageReady=false;status(error.message||'Browser storage is unavailable. Saving is disabled.',true);}
const form=$(kind+'-form');
// Keep native submission blocked even if later initialization fails.
form.addEventListener('submit',event=>event.preventDefault());
form.addEventListener('input',()=>{dirty=true;$('edit-state').textContent='Unsaved changes';if(kind!=='journal')renderPreview();});
function appendText(parent,tag,text,className){const element=document.createElement(tag);element.textContent=text;if(className)element.className=className;parent.append(element);return element;}
function readFields(){const data=new FormData(form);return Object.fromEntries([...data.entries()].map(([key,value])=>[key,String(value).trim()]));}
function download(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function canReplace(){return !dirty||window.confirm('Discard the unsaved changes in this editor?');}
function savedState(message){dirty=false;$('edit-state').textContent='Saved in this browser';status(message);}
function savedOptions(){
  const select=$('saved-items');select.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent=kind==='proposal'?'Start a new local draft':'Start a new local note';select.append(blank);
  for(const record of records){const option=document.createElement('option');option.value=record.id;option.textContent=(kind==='proposal'?record.title:record.question);select.append(option);}select.value=currentId||'';
  $('download-saved').disabled=!currentId||!storageReady;
}
function renderPreview(){
  const fields=readFields(),preview=$('draft-preview');preview.replaceChildren();
  if(kind==='proposal'){
    appendText(preview,'span','LOCAL DRAFT','output-kicker');appendText(preview,'h3',fields.title||'Your proposal starts here.');
    const badge=appendText(preview,'span',STATUS_NAMES[fields.status]||'Draft','status-badge');badge.dataset.status=fields.status;
    for(const [label,value] of [['Everyday concern',fields.concern],['Change to explore',fields.change],['Evidence and open questions',fields.evidence]]){appendText(preview,'h4',label);appendText(preview,'p',value||'Add your notes in the workbench.');}
    $('tracking-id').textContent=currentId||'Assigned when you save';$('tracking-status').textContent=STATUS_NAMES[fields.status]||'Draft';
  }else{
    appendText(preview,'span','LOCAL CONDITION NOTE · PLANNED WORKBENCH','output-kicker');appendText(preview,'h3',fields.question||'Start with a question.');
    for(const [label,value] of [['What would need to change?',fields.change],['Evidence I would want',fields.evidence],['A trial I would want',fields.trial]]){appendText(preview,'h4',label);appendText(preview,'p',value||'Add a condition in the workbench.');}
    $('tracking-id').textContent=currentId||'Assigned when you save';
  }
  preview.dataset.empty=String(!Object.values(fields).some(value=>value&&value!=='draft'));
}
function loadSaved(id){
  if(!canReplace()){$('saved-items').value=currentId||'';return;}
  currentId=id||null;form.reset();
  if(currentId){const record=records.find(item=>item.id===id);for(const [key,value] of Object.entries(record)){const input=form.elements.namedItem(key);if(input)input.value=value;}}
  dirty=false;$('edit-state').textContent=currentId?'Saved in this browser':'Nothing saved yet';if(storageReady)status(currentId?'Opened a saved local '+(kind==='proposal'?'draft.':'note.'):'Write a new local '+(kind==='proposal'?'draft.':'note.'));savedOptions();renderPreview();
}
function saveWorkbench(event){
  event.preventDefault();if(!storageReady)return;
  try{const record=makeRecord(kind,readFields(),currentId);records=saveRecord(storage,kind,record);currentId=record.id;savedState(kind==='proposal'?'Local draft saved. Nothing was published or submitted.':'Local condition note saved. No vote or endorsement was recorded.');savedOptions();renderPreview();}
  catch(error){status('Could not save in this browser. Your text remains in the editor. '+(error.message||''),true);}
}
if(kind!=='journal'){
  $('saved-items').addEventListener('change',event=>loadSaved(event.target.value));$('new-item').addEventListener('click',()=>loadSaved(''));
  $('download-saved').addEventListener('click',()=>{const record=records.find(item=>item.id===currentId);if(record)download({schemaVersion:1,kind,record},record.id.toLowerCase()+'.json');});
  form.addEventListener('submit',saveWorkbench);savedOptions();renderPreview();
}else{
  let selectedDay=chicagoDay(),monthCursor=selectedDay,roomFilter='all';
  $('entry-date').value=selectedDay;
  function renderCalendar(){
    const calendar=monthCalendar(monthCursor);$('calendar-month').textContent=calendar.label;const grid=$('calendar-days');grid.replaceChildren();
    for(let i=0;i<calendar.offset;i++){const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.append(blank);}
    for(const day of calendar.days){const button=document.createElement('button');button.type='button';button.textContent=String(Number(day.slice(8)));button.dataset.date=day;button.setAttribute('aria-pressed',String(day===selectedDay));const count=records.filter(record=>record.date===day).length;button.dataset.hasEntry=String(count>0);button.setAttribute('aria-label',dayLabel(day)+(count?', '+count+' saved '+(count===1?'entry':'entries'):''));button.addEventListener('click',()=>{selectedDay=day;if(!currentId)$('entry-date').value=day;renderCalendar();renderEntries();});grid.append(button);}
  }
  function renderEntries(){
    $('entry-list-heading').textContent='Entries · '+dayLabel(selectedDay);const list=$('journal-entries');list.replaceChildren();const visible=records.filter(record=>record.date===selectedDay&&(roomFilter==='all'||record.room===roomFilter));
    if(!visible.length){appendText(list,'p','No saved entries here yet. Write a note to make this space yours.','empty-state');}
    for(const record of visible){const article=document.createElement('article'),button=document.createElement('button');button.type='button';button.className='entry-open';button.setAttribute('aria-label','Open '+(record.title||'untitled entry'));appendText(button,'span',ROOM_NAMES[record.room],'entry-room');appendText(button,'strong',record.title||'Untitled entry');appendText(article,'p',record.body.slice(0,220)+(record.body.length>220?'…':''),'entry-excerpt');article.prepend(button);button.addEventListener('click',()=>openEntry(record));list.append(article);}
    document.querySelectorAll('[data-room-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.roomFilter===roomFilter)));
    document.querySelectorAll('.room-patch').forEach(room=>room.dataset.active=String(room.dataset.room===roomFilter));
    $('active-room-caption').textContent=roomFilter==='all'?'Explore every room.':ROOM_NAMES[roomFilter]+' · your '+(roomFilter==='study'?'place to reflect.':roomFilter==='garden'?'place to breathe.':'place to create.');
    $('export-journal').disabled=!records.length||!storageReady;$('delete-entry').disabled=!currentId||!storageReady;
  }
  function openEntry(record){if(!canReplace())return;currentId=record.id;selectedDay=record.date;monthCursor=record.date;roomFilter=record.room;for(const key of ['date','room','title','body'])form.elements.namedItem(key).value=record[key];dirty=false;$('edit-state').textContent='Saved in this browser';$('journal-submit').textContent='Save changes';renderCalendar();renderEntries();}
  function newEntry(){if(!canReplace())return;currentId=null;form.reset();$('entry-date').value=selectedDay;$('entry-room').value=roomFilter==='all'?'study':roomFilter;dirty=false;$('edit-state').textContent='Nothing saved yet';$('journal-submit').textContent='Save private entry';if(storageReady)status('Write a private entry, then choose Save.');renderEntries();}
  document.querySelectorAll('[data-room-filter]').forEach(button=>button.addEventListener('click',()=>{roomFilter=button.dataset.roomFilter;if(!currentId&&roomFilter!=='all')$('entry-room').value=roomFilter;renderEntries();}));
  document.querySelectorAll('[data-calendar-step]').forEach(button=>button.addEventListener('click',()=>{monthCursor=shiftMonth(monthCursor,Number(button.dataset.calendarStep));renderCalendar();}));
  $('entry-date').addEventListener('change',()=>{try{monthCalendar($('entry-date').value);selectedDay=$('entry-date').value;monthCursor=selectedDay;renderCalendar();renderEntries();}catch{status('Choose a valid calendar date.',true);}});
  $('new-entry').addEventListener('click',newEntry);
  form.addEventListener('submit',event=>{event.preventDefault();if(!storageReady)return;try{const record=makeRecord(kind,readFields(),currentId);records=saveRecord(storage,kind,record);currentId=record.id;selectedDay=record.date;monthCursor=record.date;roomFilter=record.room;savedState('Private entry saved in this browser. Nothing was uploaded.');$('journal-submit').textContent='Save changes';renderCalendar();renderEntries();}catch(error){status('Could not save in this browser. Your text remains in the editor. '+(error.message||''),true);}});
  $('export-journal').addEventListener('click',()=>download({schemaVersion:1,kind,records},'helios-private-journal-'+chicagoDay()+'.json'));
  $('delete-entry').addEventListener('click',()=>{const record=records.find(item=>item.id===currentId);if(!record||!window.confirm('Permanently delete this saved entry from this browser?'))return;try{records=removeRecord(storage,kind,currentId);dirty=false;newEntry();status('The selected entry was deleted from this browser.');renderCalendar();}catch{status('Could not delete the entry. Existing data was not changed.',true);}});
  renderCalendar();renderEntries();
}
form.querySelector('[type="submit"]').disabled=!storageReady;
document.body.dataset.pathwaysReady='true';
