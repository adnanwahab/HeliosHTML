import {dailyPreview,displayDay,displayReset} from './daily-picks-catalog.js';

let activeDay='';
function renderDailyPicks(){
  const now=new Date(),preview=dailyPreview(now);
  document.getElementById('daily-date').textContent=displayDay(now);
  document.getElementById('daily-reset').textContent='Next edition · '+displayReset(preview.closesAt);
  if(activeDay===preview.day)return;
  activeDay=preview.day;
  for(const {category,choices} of preview.categories){
    const card=document.getElementById(category+'-spotlight'),spotlight=choices[0];
    card.querySelector('.spotlight-title').textContent=spotlight.title;
    card.querySelector('.creator').textContent=spotlight.creator;
    card.dataset.titleId=spotlight.id;
    const list=document.getElementById(category+'-candidates');list.replaceChildren();
    for(const option of choices){
      const item=document.createElement('li'),title=document.createElement('strong'),creator=document.createElement('span');
      title.textContent=option.title;creator.textContent=option.creator;
      item.append(title,creator);list.append(item);
    }
  }
  document.body.dataset.dailyDay=preview.day;
  document.body.dataset.dailyReady='true';
}
renderDailyPicks();
setInterval(renderDailyPicks,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderDailyPicks();});
document.querySelectorAll('a[href="#more-daily-picks"]').forEach(link=>link.addEventListener('click',()=>{document.getElementById('more-daily-picks').open=true;}));
