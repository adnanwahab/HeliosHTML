// Periodic table, sphere, helix and grid layouts adapted from the Three.js
// CSS3D periodic-table example. Copyright 2010–2024 Three.js authors, MIT.
// https://threejs.org/examples/css3d_periodictable.html
import { ELEMENTS, compoundsForPair, selectElement, formulaParts } from './molecular-data.js';

const $=id=>document.getElementById(id);
const bySymbol=new Map(ELEMENTS.map(element=>[element.symbol,element]));
let selection=[],sceneApi=null;

function elementButton(element, css3d=false){
 const button=document.createElement('button');button.type='button';
 button.className='element-tile'+(css3d?' css-element':'');button.dataset.element=element.symbol;button.dataset.family=element.family;
 button.setAttribute('aria-label',`Select ${element.name}, ${element.symbol}, atomic number ${element.number}`);button.setAttribute('aria-pressed','false');
 for(const [name,text]of [['number',element.number],['symbol',element.symbol],['name',element.name],['weight',element.weight]]){const span=document.createElement('span');span.className=name;span.textContent=text;span.setAttribute('aria-hidden','true');if(name==='weight')span.title='Atomic weight / representative isotope mass, as reported by PubChem';button.append(span);}
 // OrbitControls captures pointer gestures on its parent. Keep native tile
 // presses local so pointerup/click reaches this button; empty-space drags
 // still bubble to the viewer and orbit the table.
 button.addEventListener('pointerdown',event=>event.stopPropagation());
 button.addEventListener('click',()=>{selection=selectElement(selection,element.symbol);updateSelection();});
 return button;
}

function addText(parent,tag,text,className){const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;parent.append(node);return node;}
function reference(parent,text,url){const a=addText(parent,'a',text);a.href=url;a.target='_blank';a.rel='noopener';return a;}

function compoundCard(compound){
 const card=document.createElement('article');card.className='compound-card';card.dataset.compound=compound.id;
 const top=addText(card,'div','','compound-top'),titles=addText(top,'div','');
 addText(titles,'p',compound.kind.toUpperCase(),'eyebrow');addText(titles,'h3',compound.name);
 const formula=addText(top,'div','','compound-formula');formula.setAttribute('aria-label',compound.formula);
 for(const part of formulaParts(compound.formula)){formula.append(document.createTextNode(part.symbol));if(part.count>1)addText(formula,'sub',part.count);}
 const body=addText(card,'div','','compound-body'),atoms=addText(body,'div','','atoms');atoms.setAttribute('aria-hidden','true');
 for(const [symbol,count]of Object.entries(compound.atoms))for(let i=0;i<count;i++){const atom=addText(atoms,'span',symbol,'atom');atom.dataset.element=symbol;}
 addText(atoms,'span',compound.kind.startsWith('Ionic')?'Formula-unit ion ratio':'Schematic atom count','atom-note');
 const properties=addText(body,'dl','','property-list');
 const ratio=Object.entries(compound.atoms).map(([symbol,count])=>`${symbol} ${count}`).join(' : ');
 for(const [label,value]of [['Approx. molar mass',`${compound.molarMass} g/mol`],['State at 20 °C, 1 atm',compound.phase],['Atom ratio',ratio],['Atoms per '+(compound.kind.startsWith('Ionic')?'formula unit':'molecule'),Object.values(compound.atoms).reduce((a,b)=>a+b,0)]]){const item=addText(properties,'div','');addText(item,'dt',label);addText(item,'dd',value);}
 addText(body,'p',compound.description,'compound-description');
 const sources=addText(body,'div','','compound-sources');reference(sources,'NIST · formula & mass ↗',compound.source);reference(sources,'Physical properties ↗',compound.propertySource);if(compound.structureSource)reference(sources,'ACS · crystal structure ↗',compound.structureSource);
 return card;
}

function updateSelection(){
 selection.forEach((symbol,index)=>{const element=bySymbol.get(symbol),slot=$(index?'slot-b':'slot-a');slot.querySelector('strong').textContent=symbol;slot.querySelector('small').textContent=element.name;});
 for(let i=selection.length;i<2;i++){const slot=$(i?'slot-b':'slot-a');slot.querySelector('strong').textContent='?';slot.querySelector('small').textContent=i?'Second element':'First element';}
 document.querySelectorAll('[data-element]').forEach(button=>{if(button.tagName==='BUTTON'){const selected=selection.includes(button.dataset.element);button.dataset.selected=String(selected);button.setAttribute('aria-pressed',String(selected));}});
 const results=$('compound-results');results.replaceChildren();
 if(selection.length<2){$('selection-status').textContent=selection.length?'Now choose a second element. The same element works, too.':'Choose your first element.';$('results-title').textContent='A pair is a beginning.';$('results-status').textContent=selection.length?`${bySymbol.get(selection[0]).name} is selected. Choose one more element to explore known examples.`:'Your discoveries will appear here after you choose two elements.';document.body.dataset.pair='';return;}
 const matches=compoundsForPair(...selection),pair=selection.join(' + ');document.body.dataset.pair=selection.join(',');
 $('selection-status').textContent=`${pair} selected. Choose another element to start a new pair.`;
 $('results-title').textContent=`${pair}. ${matches.length?'Meet the possibilities.':'Keep exploring.'}`;
 if(matches.length){$('results-status').textContent=`${matches.length} documented example${matches.length===1?'':'s'} in this collection. The formula sets the atom ratio; this is not an exhaustive list or a predicted reaction.`;matches.forEach(compound=>results.append(compoundCard(compound)));}
 else{$('results-status').textContent=`No example for ${pair} in our small reference collection. This does not mean a compound cannot exist. Try a suggested pair below or search PubChem for more evidence.`;reference($('results-status'),' Search PubChem ↗',`https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(selection.map(symbol=>bySymbol.get(symbol).name).join(' '))}`);}
}

function setLayout(name){
 if(name!=='readable'&&!sceneApi)return;
 const readable=name==='readable';$('readable-picker').hidden=!readable;$('periodic-stage').hidden=readable;$('zoom-controls').hidden=readable;
 document.querySelectorAll('[data-layout]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.layout===name)));
 document.body.dataset.layout=name;
 if(readable)$('scene-status').textContent='Search or choose an element. Buttons work with touch and keyboard.';
 else{sceneApi.layout(name);$('scene-status').textContent='Click two tiles · drag to orbit · scroll or use + / − to zoom.';}
}

const list=$('element-list');ELEMENTS.forEach(element=>list.append(elementButton(element)));
$('element-count').textContent='118 elements';
$('element-search').addEventListener('input',event=>{const query=event.target.value.trim().toLowerCase();let count=0;[...list.children].forEach((button,index)=>{const element=ELEMENTS[index],match=`${element.name} ${element.symbol} ${element.number}`.toLowerCase().includes(query);button.hidden=!match;if(match)count++;});$('element-count').textContent=`${count} element${count===1?'':'s'}`;});
$('clear-pair').addEventListener('click',()=>{selection=[];updateSelection();});
document.querySelectorAll('[data-pair]').forEach(button=>button.addEventListener('click',()=>{selection=button.dataset.pair.split(',');updateSelection();}));
document.querySelectorAll('[data-layout]').forEach(button=>button.addEventListener('click',()=>setLayout(button.dataset.layout)));
$('zoom-in').addEventListener('click',()=>sceneApi?.zoom(.8));$('zoom-out').addEventListener('click',()=>sceneApi?.zoom(1.25));$('reset-view').addEventListener('click',()=>sceneApi?.reset());
updateSelection();

async function startScene(){
 try{
  const [THREE,{CSS3DRenderer,CSS3DObject},{OrbitControls}]=await Promise.all([import('./molecular-vendor/three.module.min.js'),import('./molecular-vendor/addons/CSS3DRenderer.js'),import('./molecular-vendor/addons/OrbitControls.js')]);
  const stage=$('periodic-stage'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,1,30000),renderer=new CSS3DRenderer();
  stage.append(renderer.domElement);renderer.domElement.style.position='absolute';renderer.domElement.style.inset='0';
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=true;controls.minDistance=750;controls.maxDistance=16000;controls.enableZoom=true;
  const objects=[],targets={table:[],sphere:[],helix:[],grid:[]};
  ELEMENTS.forEach((element,index)=>{
   const object=new CSS3DObject(elementButton(element,true));scene.add(object);objects.push(object);
   const table=new THREE.Object3D();table.position.set((element.column-9.5)*142,(5-element.row)*168,0);targets.table.push(table);
   const sphere=new THREE.Object3D(),phi=Math.acos(-1+2*index/ELEMENTS.length),theta=Math.sqrt(ELEMENTS.length*Math.PI)*phi;
   sphere.position.setFromSphericalCoords(1000,phi,theta);sphere.lookAt(sphere.position.clone().multiplyScalar(2));targets.sphere.push(sphere);
   const helix=new THREE.Object3D(),angle=index*.175+Math.PI;helix.position.setFromCylindricalCoords(900,angle,980-index*17);helix.lookAt(new THREE.Vector3(helix.position.x*2,helix.position.y,helix.position.z*2));targets.helix.push(helix);
   const grid=new THREE.Object3D();grid.position.set((index%5)*360-720,-(Math.floor(index/5)%5)*300+600,Math.floor(index/25)*500-1000);targets.grid.push(grid);
  });
  let active='table',animation=0,baseDistance=4000;
  const render=()=>renderer.render(scene,camera);
  function fit(){const width=stage.clientWidth||1000,height=stage.clientHeight||620;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);const dimensions=active==='table'?[2700,1650,0]:active==='helix'?[2100,2300,950]:[2300,2300,1100];baseDistance=Math.max(dimensions[1],dimensions[0]/camera.aspect)/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*1.12+dimensions[2];camera.position.set(0,0,baseDistance);controls.target.set(0,0,0);controls.update();render();}
  function layout(name){active=name;cancelAnimationFrame(animation);const starts=objects.map(object=>({position:object.position.clone(),quaternion:object.quaternion.clone()}));fit();const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,start=performance.now();function frame(now){const t=reduced?1:Math.min(1,(now-start)/950),ease=1-(1-t)**3;objects.forEach((object,index)=>{object.position.lerpVectors(starts[index].position,targets[name][index].position,ease);object.quaternion.slerpQuaternions(starts[index].quaternion,targets[name][index].quaternion,ease);});render();if(t<1)animation=requestAnimationFrame(frame);}animation=requestAnimationFrame(frame);}
  controls.addEventListener('change',render);
  new ResizeObserver(()=>{if(!stage.hidden)fit();}).observe(stage);
  sceneApi={layout,reset:fit,zoom(factor){const offset=camera.position.clone().sub(controls.target),distance=Math.max(750,Math.min(16000,offset.length()*factor));offset.setLength(distance);camera.position.copy(controls.target).add(offset);controls.update();render();}};
  updateSelection();document.querySelectorAll('[data-layout]').forEach(button=>button.disabled=false);document.body.dataset.sceneReady='ready';
  setLayout(matchMedia('(max-width: 680px)').matches?'readable':'table');
 }catch(error){document.body.dataset.sceneReady='fallback';setLayout('readable');$('scene-status').textContent='The 3D viewer is unavailable. The readable table and compound explorer still work.';console.warn('Periodic table viewer unavailable',error);}
}
startScene();
