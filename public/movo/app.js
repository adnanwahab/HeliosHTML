'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu'), nav = $('#nav');
function openMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) openMenu(false); });
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && nav.classList.contains('open')){
    openMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if(!e.target.closest('.main-header')) openMenu(false);
});

// The coordinates map the same pieces across the three illustrations.
// Measurements are illustrative, in centimeters.
const stages = ['Before the move', 'In transit', 'After the move'];
const items = [
  {name:'Sofa', size:218, axis:'wide', icon:'sofa', spots:[[27,52],[47,46],[72,53]]},
  {name:'Armchair', size:84, axis:'wide', icon:'chair', spots:[[78,61],[80,54],[24,60]]},
  {name:'Coffee table', size:120, axis:'long', icon:'table', spots:[[45,66],[47,62],[53,67]]},
  {name:'Ficus', size:172, axis:'tall', icon:'plant', spots:[[90,34],[90,32],[13,34]]}
];
const scene = $('.scene'), sceneImages = $$('.images img');
const stageButtons = $$('[data-stage]');
let stage = 0, selected = 0;
const pins = items.map((item,i) => {
  const pin = document.createElement('button');
  pin.className = 'spot';
  pin.setAttribute('aria-label', item.name + ', ' + item.size + ' cm ' + item.axis);
  pin.addEventListener('click', () => { selected=i; highlight(); });
  $('.hotspots').append(pin);
  return pin;
});
const label = $('.callout');
function positionLabel() {
  const [x,y] = items[selected].spots[stage];
  const half = label.offsetWidth/2;
  const safe = Math.min(18, Math.max(0, document.documentElement.clientWidth - scene.getBoundingClientRect().right - 6));
  const center = Math.max(half-safe, Math.min(x/100*scene.offsetWidth, scene.offsetWidth-half+safe));
  label.style.left = center + 'px';
  const bottomEdge = pins[selected].getBoundingClientRect().top + 22 - parseFloat(getComputedStyle(pins[selected], '::after').height) - 5;
  const overlaps = pins.some((pin,i)=>{
    const marker = pin.getBoundingClientRect();
    const xDistance = Math.abs(marker.x + 22 - center - scene.getBoundingClientRect().left);
    const fromBottom = bottomEdge - (marker.top + 22);
    return i !== selected && xDistance < half+14 && fromBottom > -13 && fromBottom < label.offsetHeight+13;
  });
  scene.classList.toggle('below',overlaps);
  label.style.top = 'calc(' + y + (overlaps?'% + var(--line) + 5px)':'% - var(--line) - 5px)');
}
function highlight() {
  const item = items[selected];
  pins.forEach((pin,i) => pin.setAttribute('aria-pressed', String(i===selected)));
  $('.item-name').textContent = item.name;
  $('.item-size').textContent = item.size + ' cm';
  $('.item-icon use').setAttribute('href','#'+item.icon);
  positionLabel();
  $('#item-description').textContent = stages[stage] + '. ' + item.name + ', ' + item.size + ' centimeters ' + item.axis + '.';
}
function showStage(index, animate = true) {
  stage=index;
  scene.dataset.scene=stage;
  stageButtons.forEach((button,i) => {
    button.setAttribute('aria-pressed',String(stage===i));
    sceneImages[i].classList.toggle('on',i===stage);
    sceneImages[i].setAttribute('aria-hidden',String(i!==stage));
  });
  pins.forEach((pin,i)=>{
    const [x,y] = items[i].spots[stage];
    pin.style.setProperty('--x',x+'%');
    pin.style.setProperty('--y',y+'%');
  });
  if (animate) {
    scene.classList.remove('change');
    void scene.offsetWidth;
    scene.classList.add('change');
  }
  highlight();
}
stageButtons.forEach((button,i) => {
  button.addEventListener('click', () => { if (stage!==i) showStage(i); });
  button.addEventListener('keydown', e => {
    if(!['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const next=(i + (e.key==='ArrowLeft'?-1:1) + stages.length)%stages.length;
    showStage(next);
    stageButtons[next].focus();
  });
});
showStage(0,false);
new ResizeObserver(positionLabel).observe(scene);
document.fonts.ready.then(positionLabel);
$('[data-example]').addEventListener('click', () => { selected=0;showStage(0); });

// A short, local walkthrough with scrubbable chapters and text captions.
const tour = $('#tour');
const chapters = [
  ['Meet your robot', 'A Movo robot meets you at home. Its LiDAR sensor measures each room as it rolls through your space.',''],
  ['Check the fit', 'Your sofa is 218 cm wide. Preview it against the new wall before you decide where it goes.','Sofa · 218 cm'],
  ['Follow your sofa', 'As your belongings leave, check each one against your inventory. The sofa is on the truck.','Sofa · In transit'],
  ['Walk into your new home', 'There’s your sofa, right under the windows. Check the final layout against your plan, piece by piece.','Sofa · In place']
];
const movie = $('.movie'), frames=$$('.frames img');
const pause = $('.pause'), scan = $('.movie-scan');
const parts = chapters.map(([name],index) => {
  const control=document.createElement('button');
  control.setAttribute('aria-label',name);
  control.addEventListener('click', () => {
    const restart = elapsed>=duration;
    elapsed = index*segment;
    lastTick=performance.now();
    drawFrame();
    if(restart) playMovie();
  });
  $('.progress').append(control);
  return control;
});
const segment=5400, duration=segment*chapters.length;
let elapsed=0,lastTick=0,raf=0,playing=false;
function drawFrame(){
  const i=Math.min(chapters.length-1,Math.floor(elapsed/segment));
  const part=Math.min(1,elapsed/segment-i);
  if(movie.dataset.part!==String(i)){
    movie.dataset.part=i;
    $('#chapter').textContent=chapters[i][0];
    $('#script').textContent=chapters[i][1];
    $('.movie-tag span').textContent=chapters[i][2];
    frames.forEach((img,n) => {
      img.classList.toggle('active',i===n);
      img.setAttribute('aria-hidden',String(i!==n));
      if(i!==n) img.style.transform='';
      if(i===n) parts[n].setAttribute('aria-current','step');
      else parts[n].removeAttribute('aria-current');
    });
  }
  if(!reducedMotion.matches){
    frames[i].style.transform='scale('+(1+part*.056)+')';
    scan.style.left=part*105+'%';
  }else scan.style.display='none';
  parts.forEach((p,n) => p.style.setProperty('--fill',(i>n?100:i===n?part*100:0)+'%'));
}
function changePlayback(on){
  playing=on;
  const replay=elapsed>=duration;
  pause.setAttribute('aria-label',on?'Pause demo':replay?'Replay demo':'Play demo');
  $('path',pause).setAttribute('d',on?'M8 6v12m8-12v12':replay?'M3 11a9 9 0 1 1 2 7M3 4v7h7':'M6 4v16l13-8Z');
  $('path',pause).setAttribute('stroke-width',on?'4':'2');
  $('path',pause).setAttribute('fill',on||replay?'none':'currentColor');
}
function stopMovie(){
  cancelAnimationFrame(raf);
  changePlayback(false);
}
function tick(now){
  if(!playing) return;
  elapsed=Math.min(duration,elapsed+Math.max(0,now-lastTick));
  lastTick=now;
  drawFrame();
  if(elapsed>=duration) stopMovie();
  else raf=requestAnimationFrame(tick);
}
function playMovie(){
  if(elapsed>=duration) elapsed=0;
  cancelAnimationFrame(raf);
  lastTick=performance.now();
  changePlayback(true);
  raf=requestAnimationFrame(tick);
}
pause.addEventListener('click', () => playing?stopMovie():playMovie());
$$('[data-tour]').forEach(btn=>btn.addEventListener('click',()=>{
  elapsed=0;
  drawFrame();
  tour.showModal();
  playMovie();
}));
tour.addEventListener('close',stopMovie);
document.addEventListener('visibilitychange',()=>{ if(document.hidden && playing) stopMovie(); });

// This creates a local plan. No contact information is submitted.
const planner=$('#planner'), form=$('#plan-form'), ready=$('#ready');
const dateInput=form.elements.date;
function dateKey(date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
$$('[data-plan]').forEach(btn=>btn.addEventListener('click',()=>{
  dateInput.min=dateKey(new Date());
  planner.showModal();
}));
function planView(showReady){
  form.hidden=showReady;
  ready.hidden=!showReady;
  $('#plan-title').textContent=showReady?'Your move plan':'Plan your move';
  planner.scrollTop=0;
  if(showReady) $('.checklist input').focus({preventScroll:true});
  else form.elements.from.focus({preventScroll:true});
}
function formatDate(date){
  return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'}).format(date);
}
function schedule(date, offset, action) {
  const when=new Date(date);
  when.setDate(when.getDate()-offset);
  const sameDay=dateKey(date)===dateKey(new Date());
  const due=offset===0?'Move day':sameDay?'Before pickup':dateKey(when)<=dateKey(new Date())?'Today':formatDate(when);
  return due+' — '+action;
}
form.addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(form);
  const moving=new Date(data.get('date')+'T12:00:00');
  const size=data.get('size');
  $('.route').textContent=data.get('from').trim()+' to '+data.get('to').trim();
  $('.plan-meta').textContent=size+' · '+formatDate(moving);
  const first={
    'Studio':'Make a list by zone, including closets and storage.',
    '1 bedroom':'Make a list for the bedroom, living spaces, closets, and storage.',
    '2 bedrooms':'List the items in both bedrooms, living spaces, and storage areas.',
    '3 bedrooms':'Start with the three bedrooms, then list items in shared spaces and storage.',
    '4+ bedrooms':'Give each bedroom its own list, then work through shared spaces and storage.'
  }[size];
  const tasks=[
    schedule(moving,21,first),
    schedule(moving,14,'Arrange a home scan and review everything coming with you.'),
    schedule(moving,7,'Check the new layout, doorway widths, and furniture clearances.'),
    schedule(moving,1,'Confirm access at both homes and set aside your overnight bag.'),
    schedule(moving,0,'Check each item at pickup and again in its new room.')
  ];
  $('.checklist').replaceChildren(...tasks.map(task=>{
    const row=document.createElement('label');
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';
    row.append(checkbox,document.createTextNode(task));
    return row;
  }));
  planView(true);
});
$('#edit').addEventListener('click',()=>planView(false));
$('#save').addEventListener('click',()=>{
  const lines=['Movo — My move plan',$('.route').textContent,$('.plan-meta').textContent,'',...$$('.checklist label').map(row=>($('input',row).checked?'[x] ':'[ ] ')+row.textContent),'','This is a planning checklist. No move or visit has been booked.'];
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='Movo-plan-'+dateInput.value+'.txt';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
});
$$('[data-close]').forEach(btn=>btn.addEventListener('click',()=>btn.closest('dialog').close()));
$$('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{
  const box=dialog.getBoundingClientRect();
  if(e.target===dialog && (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)) dialog.close();
}));
