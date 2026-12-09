import {HOWS,NEIGHBORHOODS,MIN_DEMO_SAMPLE,scoreFor,scoreColor,metricSummary} from './neighborhood-hows-data.js';
const $=id=>document.getElementById(id);
let metric='health',selected=NEIGHBORHOODS[0].id,map=null,geography=null;
const worldView={longitude:5,latitude:20,zoom:.2,minZoom:-1,maxZoom:15,pitch:0,bearing:0};
const clusterView={longitude:-87.70,latitude:41.92,zoom:9.8,minZoom:.2,maxZoom:15,pitch:0,bearing:0};

for(const how of HOWS){const option=document.createElement('option');option.value=how.id;option.textContent=how.label+' · '+how.question;$('how-metric').append(option);const item=document.createElement('li'),title=document.createElement('strong'),question=document.createElement('span');title.textContent=how.label;question.textContent=how.question;item.append(title,question);$('question-list').append(item);}
$('how-metric').value=metric;
for(const neighborhood of NEIGHBORHOODS){const button=document.createElement('button');button.type='button';button.dataset.neighborhood=neighborhood.id;button.addEventListener('click',()=>selectNeighborhood(neighborhood.id,true));$('neighborhood-list').append(button);}
function scoreText(score){return score===null?'Not shown':score+' / 100';}
function render(){
  const record=NEIGHBORHOODS.find(item=>item.id===selected),how=HOWS.find(item=>item.id===metric),score=scoreFor(record,metric),summary=metricSummary(metric);
  document.body.dataset.selected=selected;document.body.dataset.metric=metric;
  $('selected-name').textContent=record.name;$('selected-sample').textContent=record.sample+' simulated responses · '+record.group;
  $('selected-question').textContent=how.question;$('selected-score').textContent=scoreText(score);
  $('selected-rule').textContent=score===null?'Below the demo threshold of '+MIN_DEMO_SAMPLE+'.':'Synthetic aggregate · not a measured result.';
  $('shown-summary').textContent=summary.shown+' displayed · '+summary.withheld+' below threshold · '+NEIGHBORHOODS.length+' fictional neighborhoods';
  const rows=$('score-table').tBodies[0];rows.replaceChildren();
  for(const dimension of HOWS){const row=document.createElement('tr'),label=document.createElement('th'),value=document.createElement('td'),valueText=scoreFor(record,dimension.id);label.scope='row';label.textContent=dimension.label;value.textContent=valueText===null?'Not shown':String(valueText);row.dataset.active=String(dimension.id===metric);row.append(label,value);rows.append(row);}
  for(const button of $('neighborhood-list').children){const item=NEIGHBORHOODS.find(record=>record.id===button.dataset.neighborhood),value=scoreFor(item,metric);button.replaceChildren();button.setAttribute('aria-pressed',String(item.id===selected));const name=document.createElement('strong'),sub=document.createElement('span'),badge=document.createElement('b');name.textContent=item.name;sub.textContent=item.sample+' simulated responses';badge.textContent=value===null?'—':value;badge.style.backgroundColor='rgba('+scoreColor(value).map((n,i)=>i===3?n/255:n).join(',')+')';button.append(name,sub,badge);button.setAttribute('aria-label',item.name+' · '+how.label+' '+scoreText(value)+' · '+item.sample+' simulated responses');}
  if(map)map.setProps({layers:layers()});
}
function layers(){
  return [new window.deck.GeoJsonLayer({id:'world-land',data:geography,filled:true,stroked:true,getFillColor:[30,59,65],getLineColor:[59,89,93],getLineWidth:1,lineWidthUnits:'pixels',pickable:false}),new window.deck.ScatterplotLayer({id:'neighborhoods',data:NEIGHBORHOODS,pickable:true,filled:true,stroked:true,radiusUnits:'pixels',getPosition:item=>item.position,getRadius:item=>item.id===selected?10:7,radiusMinPixels:6,radiusMaxPixels:16,getFillColor:item=>scoreColor(scoreFor(item,metric)),getLineColor:item=>item.id===selected?[247,246,218,255]:[12,30,38,255],getLineWidth:item=>item.id===selected?3:1,lineWidthUnits:'pixels',updateTriggers:{getFillColor:[metric],getRadius:[selected],getLineColor:[selected],getLineWidth:[selected]}})];
}
function worldViewForSize(){return {...worldView,zoom:Math.max(-1,Math.log2(Math.max(240,$('neighborhood-map').clientWidth)/512)-.2)};}
function setView(view){map?.setProps({initialViewState:view===worldView?worldViewForSize():{...view}});}
function selectNeighborhood(id,focus=false){selected=id;render();if(focus){const record=NEIGHBORHOODS.find(item=>item.id===id);$('map-focus').value=record.group==='Demo cluster'?'cluster':'world';setView(record.group==='Demo cluster'?clusterView:{...worldView,longitude:record.position[0],latitude:record.position[1],zoom:3});}}
$('how-metric').addEventListener('change',event=>{metric=event.target.value;render();});
$('map-focus').addEventListener('change',event=>setView(event.target.value==='cluster'?clusterView:worldView));
$('reset-map').addEventListener('click',()=>setView($('map-focus').value==='cluster'?clusterView:worldView));
render();

function loadDeck(){return new Promise((resolve,reject)=>{if(window.deck?.Deck)return resolve();const script=document.createElement('script');script.src='/public/neighborhood-map-vendor/deck-9.1.14.min.js';script.onload=resolve;script.onerror=()=>reject(Error('Map library could not load.'));document.head.append(script);});}
function mapUnavailable(error){document.body.dataset.mapReady='fallback';$('map-fallback').hidden=false;$('map-status').textContent='Map unavailable · use the neighborhood list.';console.warn('Neighborhood map unavailable',error);}
async function startMap(){
  try{
    const [land]=await Promise.all([fetch('/public/world-map/world-data.json').then(response=>{if(!response.ok)throw Error('Land outlines could not load.');return response.json();}),loadDeck()]);
    geography=land.countries;
    let ready=false;
    map=new window.deck.Deck({parent:$('neighborhood-map'),width:'100%',height:'100%',initialViewState:worldViewForSize(),controller:{dragRotate:false,touchRotate:false},views:[new window.deck.MapView({id:'world',repeat:true})],layers:layers(),useDevicePixels:Math.min(devicePixelRatio,2),onClick:info=>{if(info.object?.id)selectNeighborhood(info.object.id);},getTooltip:info=>{const item=info.object;return item?.id?{text:item.name+'\n'+HOWS.find(how=>how.id===metric).label+': '+scoreText(scoreFor(item,metric))+'\n'+item.sample+' simulated responses\nSynthetic demonstration'}:null;},onAfterRender:()=>{if(!ready){ready=true;document.body.dataset.mapReady='ready';$('map-status').textContent='Drag to pan · scroll to zoom · select a dot.';}},onError:mapUnavailable});
  }catch(error){mapUnavailable(error);}
}
startMap();
