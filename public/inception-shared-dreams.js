export const DREAM_SCENES=Object.freeze({library:'Cloud Library',garden:'Moon Garden',sky:'Shared Sky'});
export const DREAM_VIEWS=Object.freeze(['mira','rowan','cat']);
export const CAT_NAME='Cat companion';
export function initialDreamState(){return {linked:true,views:{mira:'library',rowan:'library',cat:'library'}};}
export function chooseDreamScene(state,view,scene){
  if(!DREAM_VIEWS.includes(view)||!Object.hasOwn(DREAM_SCENES,scene))throw Error('Choose a listed imagined scene and perspective.');
  return {...state,views:state.linked?Object.fromEntries(DREAM_VIEWS.map(key=>[key,scene])):{...state.views,[view]:scene}};
}
export function linkDreamViews(state,linked){
  if(typeof linked!=='boolean')throw Error('Choose whether to link the software views.');
  return {linked,views:linked?Object.fromEntries(DREAM_VIEWS.map(view=>[view,state.views.mira])):{...state.views}};
}

function initDreamComposer(){
  const $=id=>document.getElementById(id);let state=initialDreamState(),mood='night',honmoon=true;
  const palettes={night:{sky:'#20324b',ground:'#294453',cloud:'#d9dddc',accent:'#ebcb8e',leaf:'#9ab9aa'},dawn:{sky:'#c7b6b0',ground:'#8b9e8e',cloud:'#f5e7d4',accent:'#fff0af',leaf:'#c8d4a8'},twilight:{sky:'#665979',ground:'#4a536d',cloud:'#d9cede',accent:'#f1c8b4',leaf:'#acbdd2'}};
  const ns='http://www.w3.org/2000/svg';
  function node(tag,attrs={},children=[]){const el=document.createElementNS(ns,tag);for(const[key,value]of Object.entries(attrs))el.setAttribute(key,String(value));for(const child of children)el.append(child);return el;}
  const rect=(x,y,width,height,fill,extra={})=>node('rect',{x,y,width,height,fill,...extra});
  const circle=(cx,cy,r,fill,extra={})=>node('circle',{cx,cy,r,fill,...extra});
  const ellipse=(cx,cy,rx,ry,fill,extra={})=>node('ellipse',{cx,cy,rx,ry,fill,...extra});
  const path=(d,fill,extra={})=>node('path',{d,fill,...extra});
  function cloud(x,y,scale,p){return node('g',{transform:`translate(${x} ${y}) scale(${scale})`},[ellipse(0,3,43,13,p.cloud),circle(-20,-4,15,p.cloud),circle(4,-12,23,p.cloud),circle(28,-4,16,p.cloud)]);}
  function drawScene(scene,view){
    const p=palettes[mood],svg=node('svg',{viewBox:'0 0 420 280',role:'img','aria-label':DREAM_SCENES[scene]+' · '+(view==='cat'?CAT_NAME:view==='mira'?'Mira':'Rowan')+' · imagined perspective'});
    svg.append(rect(0,0,420,280,p.sky));
    for(let i=0;i<15;i++)svg.append(circle(18+(i*67)%390,16+(i*31)%160,i%3===0?1.5:1,p.accent,{opacity:.45+(i%3)*.12}));
    const transform=view==='rowan'?'translate(-32 7) scale(1.06)':view==='cat'?'translate(-25 45) scale(1.14)':'translate(0 0)';
    const world=node('g',{transform});
    if(scene==='library'){
      world.append(cloud(90,92,.8,p),cloud(326,48,.65,p),ellipse(210,240,230,72,p.ground));
      world.append(path('M72 210Q190 167 346 206L367 235Q205 200 51 239Z',p.cloud,{opacity:.7}));
      const shelf=node('g',{transform:'translate(185 67)'});shelf.append(rect(0,0,154,132,p.ground,{rx:4,stroke:p.leaf,'stroke-width':2}));
      for(let row=0;row<3;row++){shelf.append(rect(5,38+row*42,144,4,p.leaf));for(let i=0;i<8;i++)shelf.append(rect(11+i*17,8+row*42,10,27-(i%3)*3,[p.cloud,p.accent,p.leaf][(i+row)%3],{rx:1}));}
      world.append(shelf,rect(86,131,51,61,p.sky,{rx:23,stroke:p.accent,'stroke-width':2}),ellipse(110,190,43,6,p.leaf,{opacity:.5}));
      world.append(path('M84 215q28-16 56 0l-7 21q-24-12-47 0Z',p.accent));
    }else if(scene==='garden'){
      world.append(circle(334,53,29,p.accent),circle(346,42,26,p.sky),ellipse(220,249,250,75,p.ground));
      world.append(path('M173 280q-4-55 81-83q-69 29-44 83Z',p.cloud,{opacity:.5}));
      for(let i=0;i<6;i++){
        const x=31+i*66,y=216-(i%3)*12;
        world.append(path(`M${x} ${y+18}q12-38 3-80`,'none',{stroke:p.leaf,'stroke-width':3}),ellipse(x-10,y-24,16,6,p.leaf,{transform:`rotate(25 ${x-10} ${y-24})`}),ellipse(x+14,y-43,18,6,p.leaf,{transform:`rotate(-30 ${x+14} ${y-43})`}));
        for(let j=0;j<5;j++){const a=j*Math.PI*2/5;world.append(circle(x+3+Math.cos(a)*9,y-64+Math.sin(a)*9,7,p.cloud,{opacity:.9}));}world.append(circle(x+3,y-64,5,p.accent));
      }
    }else{
      world.append(cloud(76,185,1.3,p),cloud(282,240,1.6,p),cloud(352,140,.75,p));
      for(let i=0;i<7;i++){
        const x=46+i*52,y=53+(i*43)%115;
        world.append(ellipse(x,y,12,18,i%2?p.cloud:p.accent,{opacity:.85}),path(`M${x-7} ${y+12}h14m-7 6q7 20-2 31`,'none',{stroke:p.accent,'stroke-width':1.4}));
      }
      world.append(path('M167 199l32-20-9 30-23-10 29-16','none',{stroke:p.cloud,'stroke-width':2}));
    }
    let foreground=null;
    if(view==='cat'){
      foreground=node('g',{},[path('M44 242l3-31 18 16q13-7 25 0l18-16 4 31q0 27-34 27-34 0-34-27Z',p.ground,{stroke:p.leaf,'stroke-width':1.2}),ellipse(64,241,4,6,p.accent),ellipse(90,241,4,6,p.accent),path('m74 251 4 3 4-3M44 250l-19-3m20 9-18 3m82-9 19-3m-20 9 18 3','none',{stroke:p.leaf,'stroke-width':1.2})]);
    }else{
      const x=view==='mira'?151:368;world.append(circle(x,190,7,p.cloud),path(`M${x-8} 202q8-9 16 0l4 29h-24Z`,p.accent),path(`M${x-4} 229v17m8-17v17`,'none',{stroke:p.cloud,'stroke-width':3}));
    }
    svg.append(world);if(foreground)svg.append(foreground);
    if(honmoon){const arch=node('g',{'data-honmoon-arc':'true'},[path('M15 247C15 17 405 17 405 247','none',{stroke:'#e7cb88','stroke-width':2,opacity:.7}),path('M24 249C24 34 396 34 396 249','none',{stroke:'#c5b1dd','stroke-width':1,opacity:.55}),path('M32 249C32 48 388 48 388 249','none',{stroke:'#a5d5d5','stroke-width':1,opacity:.5})]);svg.append(arch);}
    return svg;
  }
  function render(){
    $('cat-name').textContent=CAT_NAME;$('honmoon-boundary').hidden=!honmoon;document.body.dataset.dreamHonmoon=String(honmoon);
    $('dream-scene').value=state.views.mira;$('dream-scene').disabled=!state.linked;
    $('link-dream-views').checked=state.linked;
    for(const view of DREAM_VIEWS){$('dream-view-'+view).replaceChildren(drawScene(state.views[view],view));const select=document.querySelector('[data-view-scene="'+view+'"]');select.value=state.views[view];select.disabled=state.linked;}
    document.body.dataset.dreamLinked=String(state.linked);document.body.dataset.dreamScene=state.linked?state.views.mira:'mixed';
    $('dream-status').textContent=state.linked?'Three software perspectives share the '+DREAM_SCENES[state.views.mira]+'.':'The software views are independent. Choose an imagined scene in each panel.';
    const descriptions={library:['A quiet path between floating shelves.','An open window onto the same story.'],garden:['A path through moonlit flowers.','A garden of little questions and soft light.'],sky:['Follow the lanterns into an imagined sky.','Find another angle on a floating world.']};
    $('mira-caption').textContent=descriptions[state.views.mira][0];$('rowan-caption').textContent=descriptions[state.views.rowan][1];
    document.body.dataset.dreamReady='true';
  }
  $('dream-scene').addEventListener('change',event=>{state=chooseDreamScene(state,'mira',event.target.value);render();});
  $('show-honmoon').addEventListener('change',event=>{honmoon=event.target.checked;render();});
  $('dream-mood').addEventListener('change',event=>{mood=event.target.value;render();});
  $('link-dream-views').addEventListener('change',event=>{state=linkDreamViews(state,event.target.checked);render();});
  for(const select of document.querySelectorAll('[data-view-scene]'))select.addEventListener('change',()=>{state=chooseDreamScene(state,select.dataset.viewScene,select.value);render();});
  render();
}
if(typeof document!=='undefined')initDreamComposer();
