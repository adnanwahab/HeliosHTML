const PARTS={
 plasma:{index:'01 / PLASMA',title:'The energy-releasing fuel.',description:'In fusion, light nuclei combine and release energy. A tokamak is designed to hold the hot, electrically charged fuel as a plasma inside a ring-shaped chamber.',connection:'Magnets help confine the plasma. A future power plant would also need a way to capture the released energy.'},
 magnets:{index:'02 / MAGNETS',title:'A magnetic way to confine plasma.',description:'Strong magnetic fields help keep the charged plasma away from material surfaces. The surrounding coil rings illustrate that role; their geometry here is explanatory, not an engineered field design.',connection:'Confinement is one part of the system. Heating, materials, control, and the surrounding vessel also matter.'},
 heat:{index:'03 / HEAT LOOP',title:'From released energy toward electricity.',description:'In a proposed deuterium–tritium plant, a surrounding blanket would capture energy carried by neutrons. Heat would then be used to make steam for a turbine. The pipes and exchanger here are a schematic pointer to that process.',connection:'The heat loop connects fusion research to power-plant engineering. This exhibit does not model thermal performance or electricity output.'}
};
const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const state={part:'plasma',cutaway:true,motion:!reduced};
let sceneApi=null;
function apply(){
 const part=PARTS[state.part];document.body.dataset.part=state.part;document.body.dataset.cutaway=String(state.cutaway);
 for(const [id,key]of [['part-index','index'],['part-title','title'],['part-description','description']])$(id).textContent=part[key];$('part-connection').querySelector('p').textContent=part.connection;
 document.querySelectorAll('button[data-part]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.part===state.part)));
 $('view-mode-label').textContent=state.cutaway?'CONCEPTUAL TOKAMAK / CUTAWAY VIEW':'CONCEPTUAL TOKAMAK / FULL VESSEL VIEW';$('cutaway-toggle').setAttribute('aria-pressed',String(state.cutaway));$('cutaway-toggle').textContent=state.cutaway?'Cutaway on':'Cutaway off';
 $('motion-toggle').setAttribute('aria-pressed',String(!state.motion));$('motion-toggle').textContent=document.body.dataset.fusionReady==='fallback'?'Static diagram':state.motion?'Pause motion':'Resume motion';
 sceneApi?.apply();
}
document.querySelectorAll('button[data-part]').forEach(button=>button.addEventListener('click',()=>{state.part=button.dataset.part;apply();}));
$('cutaway-toggle').addEventListener('click',()=>{state.cutaway=!state.cutaway;apply();});
$('motion-toggle').addEventListener('click',()=>{state.motion=!state.motion;apply();});
$('reset-view').addEventListener('click',()=>sceneApi?.reset());
apply();
function showFallback(message){
 document.body.dataset.fusionReady='fallback';state.motion=false;apply();$('fusion-viewer').classList.remove('has-webgl');$('scene-labels').hidden=true;$('viewer-status').textContent=message;$('view-instructions').textContent='Static diagram · component controls remain available.';$('motion-toggle').disabled=true;$('reset-view').disabled=true;
}
async function start(){
 let release=null,rendererReference=null;
 try{
  const [THREE,{OrbitControls}]=await Promise.all([import('./molecular-vendor/three.module.min.js'),import('./molecular-vendor/addons/OrbitControls.js')]);
  const viewer=$('fusion-viewer'),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  rendererReference=renderer;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x10252c,0);renderer.domElement.id='fusion-canvas';renderer.domElement.setAttribute('aria-label','Interactive tokamak cutaway. Drag to orbit; use the component and view controls to explore.');renderer.domElement.setAttribute('role','img');viewer.insertBefore(renderer.domElement,$('scene-labels'));
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,100),controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=false;controls.enablePan=false;controls.minDistance=8;controls.maxDistance=34;controls.minPolarAngle=.3;controls.maxPolarAngle=Math.PI*.48;
  const geometries=new Set(),materials=new Set(),trackedGeometry=geometry=>{geometries.add(geometry);return geometry;},trackedMaterial=material=>{materials.add(material);return material;};
  const standard=(color,extra={})=>trackedMaterial(new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.35,...extra}));
  const mesh=(geometry,material)=>{const item=new THREE.Mesh(trackedGeometry(geometry),material);scene.add(item);return item;};
  scene.add(new THREE.HemisphereLight(0xd3e7d4,0x183645,2));const light=new THREE.DirectionalLight(0xffedcf,3);light.position.set(3,10,7);scene.add(light);const rim=new THREE.DirectionalLight(0x8cbfc5,2);rim.position.set(-7,5,-6);scene.add(rim);
  const machine=new THREE.Group();scene.add(machine);
  function machineMesh(geometry,material){const item=new THREE.Mesh(trackedGeometry(geometry),material);machine.add(item);return item;}
  const base=machineMesh(new THREE.CylinderGeometry(5.05,5.2,.28,64),standard(0x254b4f));base.position.y=-1.8;
  const innerPost=machineMesh(new THREE.CylinderGeometry(.7,.88,3.1,40),standard(0x6c9296));innerPost.position.y=-.15;
  const plasmaMaterial=standard(0xff9b64,{emissive:0xe8672c,emissiveIntensity:1.3,roughness:.9,metalness:0});
  const plasma=machineMesh(new THREE.TorusGeometry(3.15,.58,24,96),plasmaMaterial);plasma.rotation.x=Math.PI/2;
  const halo=machineMesh(new THREE.TorusGeometry(3.15,.72,16,80),trackedMaterial(new THREE.MeshBasicMaterial({color:0xffa569,transparent:true,opacity:.12,depthWrite:false})));halo.rotation.x=Math.PI/2;
  const vesselMaterial=standard(0x80abb3,{transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide,roughness:.3});
  const vesselFull=machineMesh(new THREE.TorusGeometry(3.15,1.04,24,96),vesselMaterial);vesselFull.rotation.x=Math.PI/2;
  const cutGeometry=new THREE.TorusGeometry(3.15,1.04,24,80,Math.PI*1.5);cutGeometry.rotateZ(Math.PI/2);const vesselCut=machineMesh(cutGeometry,vesselMaterial);vesselCut.rotation.x=Math.PI/2;
  const coilMaterial=standard(0x9ebbc0,{emissive:0x335e66,emissiveIntensity:.14}),coils=[];
  const coilGeometry=trackedGeometry(new THREE.TorusGeometry(1.28,.09,8,48));
  for(let i=0;i<12;i++){const angle=2*Math.PI*i/12,coil=new THREE.Mesh(coilGeometry,coilMaterial);coil.scale.set(.92,1.25,1);coil.position.set(3.15*Math.cos(angle),0,3.15*Math.sin(angle));coil.rotation.y=-angle;machine.add(coil);coils.push({mesh:coil,angle});}
  const hotMaterial=standard(0xc4906f,{emissive:0x8b4529,emissiveIntensity:.25}),coldMaterial=standard(0x99c6a8,{emissive:0x315d44,emissiveIntensity:.2});
  const hotCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(3.2,.25,1.5),new THREE.Vector3(5.2,.25,1.5),new THREE.Vector3(6.4,.5,.8),new THREE.Vector3(6.4,.5,-.7)]),coldCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(6.4,-.5,-.7),new THREE.Vector3(6.4,-.5,2.5),new THREE.Vector3(5,-.5,2.5),new THREE.Vector3(3.2,-.5,2.1)]);
  mesh(new THREE.TubeGeometry(hotCurve,40,.13,8,false),hotMaterial);mesh(new THREE.TubeGeometry(coldCurve,40,.13,8,false),coldMaterial);
  const exchanger=mesh(new THREE.BoxGeometry(1.45,2.1,1.7),standard(0x416d60));exchanger.position.set(6.4,.1,0);
  const finGeometry=trackedGeometry(new THREE.BoxGeometry(.06,1.8,1.82)),finMaterial=standard(0x8fae98);
  for(let i=0;i<6;i++){const fin=new THREE.Mesh(finGeometry,finMaterial);fin.position.set(5.82+i*.23,.1,0);scene.add(fin);}
  const particleGeometry=trackedGeometry(new THREE.SphereGeometry(.055,6,6)),particleMaterial=trackedMaterial(new THREE.MeshBasicMaterial({color:0xffedc2})),particles=[];
  for(let i=0;i<8;i++){const particle=new THREE.Mesh(particleGeometry,particleMaterial);machine.add(particle);particles.push(particle);}
  const labelTargets={plasma:new THREE.Vector3(1.4,.35,2.65),magnets:new THREE.Vector3(-2.4,1.55,-.9),heat:new THREE.Vector3(6.4,1.35,0)};
  let frame=0,lastTime=0,elapsed=0,visible=true,disposed=false;
  function labels(){const width=viewer.clientWidth,height=viewer.clientHeight;for(const [key,target]of Object.entries(labelTargets)){const point=target.clone().project(camera),label=$('scene-labels').querySelector(`[data-part="${key}"]`),x=Math.max(10,Math.min(width-label.offsetWidth-10,(point.x*.5+.5)*width-label.offsetWidth/2)),y=Math.max(10,Math.min(height-60,(-point.y*.5+.5)*height-37));label.style.left=x+'px';label.style.top=y+'px';}}
  function render(){if(disposed)return;renderer.render(scene,camera);labels();}
  function positionParticles(){particles.forEach((particle,index)=>{const angle=index/particles.length*2*Math.PI+elapsed*.3;particle.position.set(3.15*Math.cos(angle),.08*Math.sin(angle*2),3.15*Math.sin(angle));});}
  function animate(now){frame=0;if(disposed||!state.motion||!visible||document.hidden)return;if(now-lastTime>=33){const delta=lastTime?Math.min((now-lastTime)/1000,.1):0;elapsed+=delta;lastTime=now;plasmaMaterial.emissiveIntensity=1.2+Math.sin(elapsed*1.8)*.1;positionParticles();render();}frame=requestAnimationFrame(animate);}
  function motion(){cancelAnimationFrame(frame);frame=0;lastTime=0;if(state.motion&&visible&&!document.hidden&&!disposed)frame=requestAnimationFrame(animate);}
  function resize(){if(disposed)return;const width=Math.max(1,viewer.clientWidth),height=Math.max(1,viewer.clientHeight);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();reset();}
  function reset(){const distance=Math.max(17,12.6/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect))*1.1;const direction=new THREE.Vector3(10,8,12).normalize().multiplyScalar(distance);controls.target.set(1,0,0);camera.position.copy(controls.target).add(direction);controls.update();render();}
  controls.addEventListener('change',render);
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(viewer);
  const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;motion();},{threshold:.05});intersection.observe(viewer);
  const visibilityChange=()=>motion();document.addEventListener('visibilitychange',visibilityChange);
  release=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(frame);controls.dispose();resizeObserver.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',visibilityChange);geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());renderer.dispose();renderer.domElement.remove();};
  renderer.domElement.addEventListener('webglcontextlost',event=>{if(disposed)return;event.preventDefault();release();sceneApi=null;showFallback('The 3D context became unavailable. The static diagram and component guide remain usable.');});
  window.addEventListener('pagehide',event=>{if(!event.persisted)release();else{cancelAnimationFrame(frame);frame=0;}},{once:false});window.addEventListener('pageshow',event=>{if(event.persisted)motion();});
  sceneApi={reset,apply(){vesselFull.visible=!state.cutaway;vesselCut.visible=state.cutaway;coils.forEach(coil=>coil.mesh.visible=!state.cutaway||coil.angle>=Math.PI/2);plasmaMaterial.emissive.set(state.part==='plasma'?0xe8672c:0x9b4e29);coilMaterial.emissiveIntensity=state.part==='magnets' ? .5 : .14;hotMaterial.emissiveIntensity=state.part==='heat' ? .65 : .25;coldMaterial.emissiveIntensity=state.part==='heat' ? .6 : .2;render();motion();}};
  $('scene-labels').hidden=false;viewer.classList.add('has-webgl');document.body.dataset.fusionReady='ready';$('viewer-status').textContent='Live WebGL illustration · select a component to explore.';$('view-instructions').textContent='Drag to orbit · scroll or pinch to zoom.';
  positionParticles();reset();resize();apply();
 }catch(error){release?.();if(!release&&rendererReference){rendererReference.dispose();rendererReference.domElement.remove();}sceneApi=null;showFallback('The 3D view is unavailable here. Explore the static cutaway with the component controls.');console.warn('Fusion cutaway fallback',error);}
}
start();
