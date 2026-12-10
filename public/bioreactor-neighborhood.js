// Original miniature district. Paths are a connected street graph; residents never
// take a straight-line shortcut through the buildings between those streets.
export const STREET_NODES = {
  a:[-15,-10],b:[-6,-10],c:[6,-10],d:[15,-10],
  e:[-15,-5],f:[-6,-5],g:[6,-5],h:[15,-5],
  i:[-15,5],j:[-6,5],k:[6,5],l:[15,5],
  m:[-15,10],n:[-6,10],o:[6,10],p:[15,10],
};
export const STREET_EDGES = [
  ['a','b'],['b','c'],['c','d'],['e','f'],['f','g'],['g','h'],
  ['i','j'],['j','k'],['k','l'],['m','n'],['n','o'],['o','p'],
  ['a','e'],['e','i'],['i','m'],['b','f'],['f','j'],['j','n'],
  ['c','g'],['g','k'],['k','o'],['d','h'],['h','l'],['l','p'],
];
export const SHIFT_TASKS = [
  {id:'brief',title:'Read the morning brief',station:'Research lab',node:'g',minutes:30,activity:'Reading the team’s fictional morning brief.'},
  {id:'visual-check',title:'Walk around the reactor',station:'Reactor plaza',node:'f',minutes:30,activity:'Looking over the illustrated tank and pipe connections.'},
  {id:'dashboard',title:'Review the simulation',station:'Research lab',node:'g',minutes:30,activity:'Comparing the toy dashboard with yesterday’s notes.'},
  {id:'observations',title:'Record an observation',station:'Research lab',node:'g',minutes:30,activity:'Writing a clear observation in the simulated lab journal.'},
  {id:'neighbors',title:'Ask the neighbors',station:'Pocket park',node:'j',minutes:30,activity:'Listening to the neighborhood’s ideas in the park.'},
  {id:'recharge',title:'Take a café break',station:'Corner café',node:'k',minutes:30,activity:'Taking a proper break with the little carebot.'},
  {id:'funding-review',title:'Compare research proposals',station:'Reactor plaza',node:'f',minutes:30,activity:'Reading the fictional community research proposals.'},
  {id:'handoff',title:'Share the shift handoff',station:'Research lab',node:'g',minutes:30,activity:'Sharing notes and closing the four-hour simulated shift.'},
];

export function routeBetween(start, goal) {
  if(!STREET_NODES[start]||!STREET_NODES[goal])throw Error('Unknown street node');
  const queue=[[start]],seen=new Set([start]);
  while(queue.length){const path=queue.shift(),last=path.at(-1);if(last===goal)return path;
    for(const edge of STREET_EDGES){const next=edge[0]===last?edge[1]:edge[1]===last?edge[0]:null;if(next&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}}
  }
  throw Error('Disconnected street graph');
}

export function shiftAt(value) {
  const elapsed=Math.min(240,Math.max(0,Number.isFinite(value)?value:0));
  let start=0;
  const tasks=SHIFT_TASKS.map(task=>{const begin=start;start+=task.minutes;return {...task,start:begin,end:start,status:elapsed>=start?'done':elapsed>=begin?'active':'queued'};});
  return {elapsed,remaining:240-elapsed,complete:elapsed===240,activeIndex:tasks.findIndex(task=>task.status==='active'),tasks};
}

const RESIDENTS = [
  {name:'Mira Chen',role:'Researcher · the white coat',color:0xf5f6ef,hair:0x34343b,skin:0xe8bba0,start:'g',destinations:['f','g','k'],coat:true},
  {name:'Theo Brooks',role:'Community gardener',color:0x86af83,hair:0x644d3c,skin:0xe8bd98,start:'j',destinations:['j','f','n']},
  {name:'Nia Okafor',role:'Designer & neighborhood listener',color:0xe58c79,hair:0x34313b,skin:0x9c6b52,start:'b',destinations:['k','j','g']},
  {name:'Luis Vega',role:'Lab coordinator',color:0x9aa6d9,hair:0x3f3731,skin:0xd3a17d,start:'c',destinations:['g','f','o']},
  {name:'Jun Park',role:'Research librarian',color:0xd5b966,hair:0x343339,skin:0xe4bb9c,start:'n',destinations:['g','j','b']},
  {name:'Bea Flores',role:'Café host',color:0xd2a1c6,hair:0x755a45,skin:0xd4a88a,start:'k',destinations:['k','o','j']},
  {name:'Omar Reed',role:'District caretaker',color:0x73aebc,hair:0x393332,skin:0xae7d5f,start:'e',destinations:['f','g','m']},
  {name:'Imani Bell',role:'Artist in residence',color:0xdb9d61,hair:0x453541,skin:0x9a6a50,start:'l',destinations:['j','k','f']},
];

if(typeof document!=='undefined'&&document.getElementById('world-canvas'))startNeighborhood();

function startNeighborhood(){
  const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.dataset.sceneReady='loading';
  const state={speed:reduced?0:1,shiftStarted:false,shiftRunning:false,elapsed:0,selected:0,cutaway:false,camera:'free',gatherUntil:0,time:0};
  const population=[];let sceneApi=null,lastTask=-2,lastUi=-1;
  const clock=minutes=>{const total=480+Math.floor(minutes);return `${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;};
  const select=$('resident-select');
  RESIDENTS.forEach((person,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=person.name;select.append(option);});
  function updateResident(){
    const person=RESIDENTS[state.selected],npc=population[state.selected];
    $('resident-name').textContent=person.name;$('resident-role').textContent=person.role;$('resident-token').textContent=person.name[0];
    $('resident-token').style.background='#'+person.color.toString(16).padStart(6,'0');
    $('resident-activity').textContent=npc?.activity||(state.selected===0?'Taking a walk before the shift.':'Heading out into the neighborhood.');
    $('follow-resident').textContent=state.camera==='follow'?'Stop following':'Follow '+person.name.split(' ')[0];select.value=String(state.selected);
  }
  function updateShift(force=false){
    const model=shiftAt(state.elapsed),stamp=Math.floor(model.elapsed);
    if(!force&&lastUi===stamp)return;lastUi=stamp;
    document.body.dataset.shiftMinute=String(model.elapsed);
    document.body.dataset.activeTask=state.shiftStarted?(model.tasks[model.activeIndex]?.id||'complete'):'';
    document.body.dataset.shiftStatus=model.complete?'complete':!state.shiftStarted?'ready':state.shiftRunning&&state.speed?'running':'paused';
    $('shift-clock').textContent=clock(model.elapsed);$('shift-progress').value=model.elapsed;
    $('shift-remaining').textContent=model.complete?'Shift complete':`${Math.floor(model.remaining/60)}h ${Math.ceil(model.remaining%60)}m remaining`;
    $('shift-state').textContent=model.complete?'Complete':!state.shiftStarted?'Ready':state.shiftRunning&&state.speed?'In progress':'Paused';
    $('shift-start').textContent=model.complete?'Restart shift':!state.shiftStarted?'Start shift':state.shiftRunning?'Pause shift':'Resume shift';
    $('shift-scale').textContent=`${state.speed||1}× = ${state.speed||1} simulated minute${state.speed===3?'s':''} per second.${state.speed===0?' World paused.':''}`;
    $('shift-queue').replaceChildren(...model.tasks.map((task,i)=>{
      const row=document.createElement('li');row.dataset.status=state.shiftStarted||model.complete?task.status:'queued';row.dataset.task=task.id;if(row.dataset.status==='active')row.setAttribute('aria-current','step');
      const symbol=document.createElement('span');symbol.className='task-symbol';symbol.textContent=row.dataset.status==='done'?'✓':String(i+1);
      const copy=document.createElement('span');copy.className='task-copy';const strong=document.createElement('strong');strong.textContent=task.title;const small=document.createElement('small');small.textContent=`${clock(task.start)}–${clock(task.end)} · ${task.station}`;copy.append(strong,small);
      const badge=document.createElement('span');badge.className='task-badge';badge.textContent=row.dataset.status==='active'?'ACTIVE':row.dataset.status==='done'?'DONE':'30 MIN';row.append(symbol,copy,badge);return row;
    }));
    $('shift-advance').disabled=model.complete;$('shift-next').disabled=model.complete;
    if(model.activeIndex!==lastTask&&state.shiftStarted){lastTask=model.activeIndex;if(model.complete){state.shiftRunning=false;if(population[0])population[0].activity='Shift complete. Notes shared; time for a neighborhood walk.';}else if(population[0])sceneApi?.assign(population[0],model.tasks[model.activeIndex].node,model.tasks[model.activeIndex].activity);}
    updateResident();
  }
  function setSpeed(speed){state.speed=speed;document.querySelectorAll('[data-speed]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.speed)===speed)));updateShift(true);}
  document.querySelectorAll('[data-speed]').forEach(button=>button.addEventListener('click',()=>setSpeed(Number(button.dataset.speed))));setSpeed(state.speed);
  select.addEventListener('change',()=>{state.selected=Number(select.value);sceneApi?.selectResident(state.selected);updateResident();});
  $('follow-resident').addEventListener('click',()=>{state.camera=state.camera==='follow'?'free':'follow';updateResident();});
  $('shift-start').addEventListener('click',()=>{if(state.elapsed>=240){state.elapsed=0;lastTask=-2;}state.shiftStarted=true;state.shiftRunning=!state.shiftRunning;if(state.shiftRunning&&state.speed===0)setSpeed(1);state.selected=0;sceneApi?.selectResident(0);updateShift(true);});
  $('shift-advance').addEventListener('click',()=>{state.shiftStarted=true;state.elapsed=Math.min(240,state.elapsed+15);updateShift(true);});
  $('shift-next').addEventListener('click',()=>{state.shiftStarted=true;const model=shiftAt(state.elapsed);state.elapsed=model.tasks[model.activeIndex]?.end??240;updateShift(true);});
  function cutaway(value){state.cutaway=value;$('cutaway-toggle').checked=value;sceneApi?.cutaway(value);$('diagram-copy').textContent=value?'Inside the illustrated tank: the shaft and blades mix the contents; the air ring sits below, and sensors help people observe the process. These are generic parts, with no operating settings.':'A bioreactor is a controlled vessel. This playful cutaway shows a tank, mixer, air ring, pipes, and sensors. The glowing dots illustrate connections, not actual production.';}
  $('cutaway-toggle').addEventListener('change',event=>cutaway(event.target.checked));
  function tour(){cutaway(true);state.camera='tour';sceneApi?.startTour();updateResident();}
  $('tour-reactor').addEventListener('click',tour);$('diagram-reactor').addEventListener('click',tour);
  $('gather-residents').addEventListener('click',()=>{state.gatherUntil=state.time+25;population.forEach((npc,i)=>{if(i===0&&state.shiftStarted&&state.elapsed<240)return;sceneApi?.assign(npc,['f','g','k','j'][i%4],'Meeting the neighbors around the reactor plaza.');npc.wait=0;});$('diagram-copy').textContent='The neighbors are taking the connected streets to the plaza. Mira keeps her current lab task when her shift is underway.';});
  const explanations={water:'Water connects to the illustrated vessel. The blue dots show a connection, not a real flow measurement.',feed:'Feed is represented by the amber line. A real process requires qualified design and its own reviewed material choices.',air:'The lilac line leads to the air ring inside the tank. The bubbles are an educational animation.',power:'The coral connection represents electrical support for equipment such as the mixer and monitoring tools.'};
  document.querySelectorAll('[data-input]').forEach(button=>button.addEventListener('click',()=>{$('diagram-copy').textContent=explanations[button.dataset.input];sceneApi?.highlight(button.dataset.input);}));
  updateShift(true);updateResident();
  let previous=performance.now();
  function frame(now){requestAnimationFrame(frame);const realDelta=Math.min((now-previous)/1000,.06);previous=now;const delta=realDelta*state.speed;state.time+=delta;if(state.shiftRunning&&state.speed&&state.elapsed<240){state.elapsed=Math.min(240,state.elapsed+delta);updateShift();}sceneApi?.animate(delta,state.time,realDelta);if(Math.floor(now/400)!==Math.floor((now-realDelta*1000)/400))updateResident();}
  requestAnimationFrame(frame);
  setupScene().then(api=>{sceneApi=api;$('scene-message').hidden=true;lastTask=-2;updateShift(true);}).catch(error=>{document.body.dataset.sceneReady='fallback';document.body.dataset.sceneError=String(error?.message||'Scene setup failed').slice(0,300);console.warn('Bioreactor neighborhood scene setup failed:',error);$('scene-message').hidden=true;$('webgl-fallback').hidden=false;['tour-reactor','gather-residents','follow-resident'].forEach(id=>$(id).disabled=true);});

  async function setupScene(){
    const [THREE,{OrbitControls}]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.module.js'),import('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/jsm/controls/OrbitControls.js')]);
    const canvas=$('world-canvas'),wrap=$('scene-wrap'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0xdcece8);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputEncoding=THREE.sRGBEncoding;
    const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xdcece8,65,110);
    const camera=new THREE.OrthographicCamera(-25,25,18,-18,.1,150);camera.position.set(30,30,34);camera.lookAt(0,0,0);
    const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.075;controls.maxPolarAngle=Math.PI*.45;controls.minPolarAngle=Math.PI*.12;controls.minZoom=.6;controls.maxZoom=3;controls.target.set(0,0,0);controls.addEventListener('start',()=>{state.camera='free';updateResident();});
    scene.add(new THREE.HemisphereLight(0xfff5e2,0x759c8c,.64));const sun=new THREE.DirectionalLight(0xffeed6,.86);sun.position.set(-16,30,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-28,right:28,top:25,bottom:-25,near:1,far:80});sun.shadow.bias=-.0007;scene.add(sun);
    const materials=new Map();const mat=(color,options={})=>{const key=color+JSON.stringify(options);if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.83,...options}));return materials.get(key);};
    const mesh=(geometry,material,parent=scene)=>{const object=new THREE.Mesh(geometry,material);object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;};
    function box(w,h,d,color,x,y,z,parent=scene){const object=mesh(new THREE.BoxGeometry(w,h,d),mat(color),parent);object.position.set(x,y,z);return object;}
    function cylinder(radius,height,color,x,y,z,parent=scene,sides=24){const object=mesh(new THREE.CylinderGeometry(radius,radius,height,sides),mat(color),parent);object.position.set(x,y,z);return object;}
    function sphere(radius,color,x,y,z,parent=scene){const object=mesh(new THREE.SphereGeometry(radius,12,10),mat(color),parent);object.position.set(x,y,z);return object;}
    function torus(radius,tube,color,x,y,z,parent=scene){const object=mesh(new THREE.TorusGeometry(radius,tube,8,40),mat(color),parent);object.rotation.x=Math.PI/2;object.position.set(x,y,z);return object;}
    const island=box(38,.7,29,0x9ec7a5,0,-.45,0);box(36,.12,27,0xb9d6ad,0,-.04,0);island.receiveShadow=true;
    // Streets are drawn from the same graph that controls every walk.
    for(const [from,to] of STREET_EDGES){const a=STREET_NODES[from],b=STREET_NODES[to],distance=Math.hypot(b[0]-a[0],b[1]-a[1]);const road=box(a[0]===b[0]?1.3:distance+.65,.08,a[1]===b[1]?1.3:distance+.65,0xe6d8bf,(a[0]+b[0])/2,.045,(a[1]+b[1])/2);road.castShadow=false;}
    for(const point of Object.values(STREET_NODES)){const join=cylinder(.67,.08,0xe6d8bf,point[0],.045,point[1]);join.castShadow=false;}
    box(9.4,.22,8.4,0xc7d9cb,0,.13,0);box(8.9,.12,8,0xe0e8df,0,.3,0);
    const labels=[];
    function label(text,x,y,z,className=''){const element=document.createElement('span');element.className='world-label '+className;element.textContent=text;$('scene-labels').append(element);labels.push({element,point:new THREE.Vector3(x,y,z)});}
    function building(x,z,w,d,color,roof,labelText,front=-1){
      const group=new THREE.Group();scene.add(group);group.position.set(x,0,z);box(w,2.45,d,color,0,1.3,0,group);box(w+.25,.17,d+.25,0xf0e9d6,0,2.55,0,group);
      const roofMesh=mesh(new THREE.ConeGeometry(Math.max(w,d)*.76,1.35,4),mat(roof),group);roofMesh.rotation.y=Math.PI/4;roofMesh.scale.z=d/w;roofMesh.position.y=3.25;
      const face=front*d/2;box(.7,1.55,.06,0x5c7c73,0,.85,face,group);box(.5,.75,.07,0xbde6e9,-w*.28,1.45,face,group);box(.5,.75,.07,0xbde6e9,w*.28,1.45,face,group);box(w+.1,.12,.4,0xe7ddc4,0,.11,face+front*.25,group);label(labelText,x,4.2,z);
      return group;
    }
    building(-10.7,-7.55,5.1,3.3,0xe5b29b,0xc97d70,'Neighborhood homes',1);
    building(10.5,-7.5,5.3,3.4,0xecf0e4,0x91b4ac,'Research lab',1);
    const cafe=building(10.5,7.5,5.3,3.4,0xf3d1b7,0xa69ac2,'Corner café',-1);
    for(let i=0;i<8;i++)box(.66,.12,.8,i%2?0xf1ead7:0xe58c85,-2.31+i*.66,2.2,-1.92,cafe);
    box(4.5,.07,3.2,0x8fbd8e,-10.7,.08,7.5);label('Pocket park',-10.7,2.8,7.5);
    function bench(x,z,angle=0){const group=new THREE.Group();scene.add(group);group.position.set(x,0,z);group.rotation.y=angle;box(1.8,.15,.55,0xb68e67,0,.55,0,group);box(1.8,.6,.12,0xc5a27b,0,.9,.27,group);for(const side of [-.65,.65])box(.1,.55,.4,0x61756a,side,.28,0,group);}
    bench(-10.5,8.3);bench(-12,6.4,Math.PI/2);bench(3,-4.5);
    function tree(x,z,size=1){cylinder(.16,1.6*size,0x9a7c59,x,.8*size,z,scene,7);const top=mesh(new THREE.IcosahedronGeometry(1.1*size,0),mat(0x72a784));top.position.set(x,2.1*size,z);top.scale.y=1.17;}
    [[-17,-11],[-17,-6],[-17,3],[-17,11],[-12,12],[-3,12],[5,12],[17,11],[17,0],[17,-11],[4,-12],[-4,-12],[-12,6]].forEach(([x,z],i)=>tree(x,z,.8+(i%3)*.1));
    for(const [x,z] of [[-13,8],[-8.5,8.5],[-10,6.3],[13.4,9],[-4.8,10.8]])for(let i=0;i<3;i++){sphere(.12,[0xf1b971,0xd993a5,0xf1e3b5][i],x+i*.25,.21,z+(i%2)*.3);}
    // Reactor: a generic vessel, mixer, sensor, sparger and visible connections.
    const reactor=new THREE.Group();scene.add(reactor);reactor.position.y=.4;
    const reactorHits=[];const tagReactor=object=>{object.userData.reactor=true;reactorHits.push(object);return object;};
    cylinder(2.45,.3,0x506f64,0,.2,0,reactor);const shellMat=mat(0xc3e5d5,{transparent:true,opacity:.82,metalness:.12,roughness:.35,side:THREE.DoubleSide});
    const shell=tagReactor(mesh(new THREE.CylinderGeometry(2.1,2.1,4.2,48,1,true),shellMat,reactor));shell.position.y=2.5;
    const cutShell=tagReactor(mesh(new THREE.CylinderGeometry(2.1,2.1,4.2,48,1,true,Math.PI/2,Math.PI*1.5),mat(0xb7e1d3,{transparent:true,opacity:.2,roughness:.35,side:THREE.DoubleSide}),reactor));cutShell.position.y=2.5;cutShell.visible=false;
    const broth=cylinder(1.94,2.7,0x70c5ba,0,1.9,0,reactor,40);broth.material=mat(0x70c5ba,{transparent:true,opacity:.47,roughness:.3});
    for(const y of [.45,4.6])torus(2.1,.13,0xe9f0df,0,y,0,reactor);
    const lid=tagReactor(cylinder(2.13,.22,0xe3e7dc,0,4.68,0,reactor,40));cylinder(.54,.7,0xf1927c,0,5.1,0,reactor);box(.26,.32,.15,0x596d68,1.85,3.5,.9,reactor);
    const agitator=new THREE.Group();reactor.add(agitator);cylinder(.08,4.0,0x77968d,0,2.6,0,agitator,12);for(const y of [1.3,2.8])for(let i=0;i<4;i++){const blade=box(1.25,.12,.35,0xf5cb77,0,y,0,agitator);blade.rotation.y=i*Math.PI/2;blade.position.x=Math.sin(i*Math.PI/2)*.6;blade.position.z=Math.cos(i*Math.PI/2)*.6;}
    torus(1.25,.07,0xbedddd,0,.72,0,reactor);const bubbles=[];for(let i=0;i<12;i++){const bubble=sphere(.06+(i%3)*.025,0xe5fff4,Math.sin(i*2.4)*1.2,1+(i%4)*.6,Math.cos(i*2.4)*1.2,reactor);bubble.material=mat(0xe5fff4,{transparent:true,opacity:.6});bubbles.push(bubble);}
    for(const x of [-1.4,1.4])for(const z of [-1.4,1.4])cylinder(.13,.65,0x688b7c,x,.15,z,reactor,10);
    label('Neighborhood bioreactor',0,6.2,0,'reactor-label');
    const inputSpecs=[{id:'water',name:'WATER',x:-3.6,z:-3.3,color:0x54aee8},{id:'feed',name:'FEED',x:3.6,z:-3.3,color:0xffb95f},{id:'air',name:'AIR',x:-3.6,z:3.3,color:0xbb9bea},{id:'power',name:'POWER',x:3.6,z:3.3,color:0xf78591}];
    const flows=[];
    for(const input of inputSpecs){const height=input.id==='air'?.85:1.25;cylinder(.48,height,0xeaf0e6,input.x,.4+height/2,input.z,scene,16);torus(.46,.07,input.color,input.x,.45+height,input.z);label(input.name,input.x,2.2,input.z,'input-label');
      const points=[new THREE.Vector3(input.x,.7,input.z),new THREE.Vector3(input.x*.85,.55,input.z*.65),new THREE.Vector3(input.x*.48,.55,input.z*.35),new THREE.Vector3(input.x*.42,1.25,input.z*.32)];const curve=new THREE.CatmullRomCurve3(points);const pipe=mesh(new THREE.TubeGeometry(curve,20,.07,7,false),mat(input.color,{roughness:.5}));const dots=[];for(let i=0;i<6;i++){const dot=sphere(.105,input.color,0,0,0);dots.push(dot);}flows.push({id:input.id,curve,dots,pipe,base:input.color});
    }
    const hitMeshes=[];
    function makeResident(person,index){
      const group=new THREE.Group();scene.add(group);const [x,z]=STREET_NODES[person.start];group.position.set(x,.14,z);
      const pants=person.coat?0x536b83:0x536962,shirt=person.color;
      const torso=cylinder(.22,.59,shirt,0,.98,0,group,8);torso.scale.z=.75;
      if(person.coat){box(.5,.53,.3,0xfafbf5,0,.88,0,group);box(.045,.48,.035,0xc5cfc9,0,.91,.17,group);box(.13,.12,.025,0xb5d8db,.12,1.02,.18,group);}
      const head=sphere(.22,person.skin,0,1.45,0,group);const hair=mesh(new THREE.SphereGeometry(.23,12,8,0,Math.PI*2,0,Math.PI*.52),mat(person.hair),group);hair.position.y=1.49;
      const arms=[];for(const side of [-1,1]){const pivot=new THREE.Group();group.add(pivot);pivot.position.set(side*.3,1.16,0);const arm=cylinder(.075,.43,person.coat?0xf5f7ef:shirt,0,-.2,0,pivot,7);sphere(.077,person.skin,0,-.45,0,pivot);arms.push(pivot);}
      const legs=[];for(const side of [-1,1]){const pivot=new THREE.Group();group.add(pivot);pivot.position.set(side*.12,.65,0);cylinder(.085,.49,pants,0,-.23,0,pivot,7);box(.19,.13,.32,0x465557,0,-.48,.055,pivot);legs.push(pivot);}
      group.traverse(object=>{if(object.isMesh){object.userData.resident=index;hitMeshes.push(object);}});
      const npc={group,legs,arms,node:person.start,route:[],target:null,destination:person.start,wait:index*.25,speed:1.2+(index%3)*.12,phase:index*1.7,activity:'Walking to a neighborhood stop.',arrivalActivity:'Enjoying a quiet moment.',person};population.push(npc);return npc;
    }
    RESIDENTS.forEach(makeResident);
    // Original soft, round companion with a simple friendly face.
    const carebot=new THREE.Group();scene.add(carebot);const botBody=sphere(.45,0xfafcf9,0,.65,0,carebot);botBody.scale.set(.9,1.15,.75);const botHead=sphere(.27,0xffffff,0,1.15,0,carebot);botHead.scale.set(1.15,.75,.85);for(const side of [-1,1])sphere(.034,0x465356,side*.12,1.16,.227,carebot);box(.18,.018,.018,0x465356,0,1.16,.237,carebot);for(const side of [-1,1]){const arm=sphere(.16,0xf8faf7,side*.41,.7,0,carebot);arm.scale.y=1.8;sphere(.16,0xf8faf7,side*.2,.19,.025,carebot);}
    carebot.position.copy(population[0].group.position).add(new THREE.Vector3(.65,0,-.65));
    document.body.dataset.residentCount=String(population.length);
    const plumbob=mesh(new THREE.OctahedronGeometry(.21,0),mat(0x83d49f,{emissive:0x234b2c,emissiveIntensity:.25}));plumbob.scale.y=1.5;plumbob.castShadow=false;
    function assign(npc,goal,activity){const begin=npc.target??npc.node;const route=routeBetween(begin,goal);npc.route=npc.target?[begin,...route.slice(1)]:route.slice(1);npc.destination=goal;npc.arrivalActivity=activity;npc.wait=0;if(!npc.route.length){npc.activity=activity;npc.wait=3;}}
    population.forEach((npc,i)=>assign(npc,npc.person.destinations[(i+1)%npc.person.destinations.length],'Spending a little time at the neighborhood stop.'));
    function nextAutonomous(npc){if(npc===population[0]&&state.shiftStarted&&state.elapsed<240){const task=shiftAt(state.elapsed).tasks[shiftAt(state.elapsed).activeIndex];npc.activity=task.activity;npc.wait=2;return;}if(state.time<state.gatherUntil){npc.activity='Chatting with neighbors around the plaza.';npc.wait=2;return;}const places=npc.person.destinations.filter(node=>node!==npc.node),goal=places[Math.floor(Math.random()*places.length)];assign(npc,goal,goal==='k'?'Enjoying a café break.':goal==='j'?'Getting fresh air at the pocket park.':goal==='g'?'Checking in at the research lab.':'Reading the plaza noticeboard.');}
    function updateNpc(npc,delta,time){
      if(!npc.target&&npc.route.length)npc.target=npc.route.shift();let walking=false;
      if(npc.target){const point=STREET_NODES[npc.target],dx=point[0]-npc.group.position.x,dz=point[1]-npc.group.position.z,distance=Math.hypot(dx,dz),step=npc.speed*delta;
        if(distance<=step+.001){npc.group.position.x=point[0];npc.group.position.z=point[1];npc.node=npc.target;npc.target=null;if(!npc.route.length){npc.activity=npc.arrivalActivity;npc.wait=3+Math.random()*3;}}
        else if(delta>0){npc.group.position.x+=dx/distance*step;npc.group.position.z+=dz/distance*step;npc.group.rotation.y=Math.atan2(dx,dz);walking=true;npc.activity='Walking '+(npc.person.coat?'to the next lab stop.':'along the neighborhood streets.');}
      }else if(!npc.route.length){npc.wait-=delta;if(npc.wait<=0)nextAutonomous(npc);}
      if(walking)npc.phase+=delta*7;const swing=walking?Math.sin(npc.phase)*.55:0;npc.legs[0].rotation.x=swing;npc.legs[1].rotation.x=-swing;npc.arms[0].rotation.x=-swing*.75;npc.arms[1].rotation.x=swing*.75;npc.group.position.y=.14+(walking?Math.abs(Math.sin(npc.phase))*.035:0);
    }
    let tourTime=0,highlightId=null,contextLost=false;
    const temp=new THREE.Vector3(),botTarget=new THREE.Vector3(),cameraOffset=new THREE.Vector3(13,12,15);
    function resize(){const width=wrap.clientWidth,height=wrap.clientHeight,aspect=width/height,view=width<580?48:34;camera.left=-view*aspect/2;camera.right=view*aspect/2;camera.top=view/2;camera.bottom=-view/2;camera.updateProjectionMatrix();renderer.setSize(width,height,false);}
    const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(wrap);resize();
    const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let pointerDown=null;
    canvas.addEventListener('pointerdown',event=>{pointerDown={x:event.clientX,y:event.clientY};});
    canvas.addEventListener('pointerup',event=>{if(!pointerDown||Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>6)return;const rect=canvas.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects([...hitMeshes,...reactorHits],false).find(item=>item.object.visible);if(hit?.object.userData.resident!==undefined){state.selected=hit.object.userData.resident;updateResident();}else if(hit?.object.userData.reactor)tour();});
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;document.body.dataset.sceneReady='fallback';$('webgl-fallback').hidden=false;});
    canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;$('webgl-fallback').hidden=true;});
    return {
      assign,
      selectResident(index){state.selected=index;updateResident();},
      cutaway(value){shell.visible=!value;cutShell.visible=value;lid.material=value?mat(0xe3e7dc,{transparent:true,opacity:.3}):mat(0xe3e7dc);},
      startTour(){tourTime=0;},
      highlight(id){highlightId=id;},
      animate(delta,time,realDelta){
        if(contextLost)return;
        population.forEach(npc=>updateNpc(npc,delta,time));const selected=population[state.selected];plumbob.position.copy(selected.group.position).add(new THREE.Vector3(0,2.05,0));plumbob.rotation.y=time*.8;
        botTarget.copy(population[0].group.position).add(new THREE.Vector3(.65,0,-.65));carebot.position.lerp(botTarget,Math.min(1,delta*3));carebot.rotation.y=population[0].group.rotation.y;carebot.position.y=.13+(delta?Math.sin(time*3)*.025:0);
        agitator.rotation.y=time*.8;bubbles.forEach((bubble,i)=>{bubble.position.y=.9+((time*.36+i*.24)%2.8);});
        flows.forEach(flow=>{flow.pipe.material=mat(flow.base,{emissive:highlightId===flow.id?flow.base:0x000000,emissiveIntensity:highlightId===flow.id?.45:0,roughness:.5});flow.dots.forEach((dot,i)=>dot.position.copy(flow.curve.getPoint((time*.11+i/flow.dots.length)%1)));});
        if(state.camera==='follow'){controls.target.lerp(selected.group.position,Math.min(1,realDelta*2));temp.copy(selected.group.position).add(cameraOffset);camera.position.lerp(temp,Math.min(1,realDelta*1.5));}
        else if(state.camera==='tour'){tourTime+=realDelta;const angle=.72+Math.min(tourTime,7)*.12;temp.set(Math.sin(angle)*15,12,Math.cos(angle)*15);camera.position.lerp(temp,Math.min(1,realDelta*1.8));controls.target.lerp(new THREE.Vector3(0,2,0),Math.min(1,realDelta*2));if(tourTime>8){state.camera='free';updateResident();}}
        controls.update();
        labels.forEach(item=>{temp.copy(item.point).project(camera);item.element.style.left=(temp.x*.5+.5)*wrap.clientWidth+'px';item.element.style.top=(-temp.y*.5+.5)*wrap.clientHeight+'px';item.element.hidden=temp.z>1||temp.z< -1;});
        renderer.render(scene,camera);
        if(document.body.dataset.sceneReady!=='webgl')document.body.dataset.sceneReady='webgl';
      },
    };
  }
}
