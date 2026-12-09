import {poiPose,projectPoiPoint} from './city-poi-math.js';
const $=id=>document.getElementById(id);
const CADENCES={monthly:{title:'Monthly open practice',description:'A recurring evening for music, LED flow practice, and hands-on art. A small gathering that neighbors can help shape.',needs:'An accessible space, willing local hosts, a sound plan, and an approach to setup and cleanup.'},quarterly:{title:'Quarterly city concert',description:'A seasonal gathering for local performers, collaborative installations, and neighbors meeting through shared creative work.',needs:'Performers, a suitable venue, a volunteer crew, accessibility planning, and coordination with neighbors.'},annual:{title:'Annual community arts festival',description:'A larger proposed celebration connecting the year’s local projects through music, art, and participation.',needs:'Local partners, a reviewed budget, venue permissions, accessibility, and a shared plan for the space.'}};
function setCadence(id){const plan=CADENCES[id];$('cadence-title').textContent=plan.title;$('cadence-description').textContent=plan.description;$('cadence-needs').textContent=plan.needs;document.querySelectorAll('[data-cadence]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cadence===id)));document.body.dataset.cadence=id;}
document.querySelectorAll('[data-cadence]').forEach(button=>button.addEventListener('click',()=>setCadence(button.dataset.cadence)));setCadence('monthly');

let canvas=$('poi-canvas'),pattern='butterfly',tempo=80,phase=0,trail=1,cycles=.15;
let yaw=.5,pitch=.22,distance=5.3,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,inView=true,frameId=0,lastTime=null,disposed=false,pageSuspended=false;
let renderer=null,ctx2d=null,gpu=null,pointsBuffer=null,uniformBuffer=null,pipeline=null,bindGroup=null,gpuContext=null,pixelRatio=1;
const MAX_POINTS=4096,STRIDE=8,pointData=new Float32Array(MAX_POINTS*STRIDE);
let pointCount=0;
function addPoint(position,size,color){if(pointCount>=MAX_POINTS)return;const at=pointCount++*STRIDE;pointData.set([position[0],position[1],position[2],size,...color],at);}
function segment(a,b,color,size=1.1,steps=24){for(let i=0;i<=steps;i++){const t=i/steps;addPoint(a.map((value,index)=>value+(b[index]-value)*t),size,color);}}
function scenePoints(){
  pointCount=0;
  const floor=[.25,.42,.47,.2],body=[.65,.69,.77,.3];
  for(let index=-3;index<=3;index++){const value=index*.55;segment([-1.65,-1.48,value],[1.65,-1.48,value],floor,.65,30);segment([value,-1.48,-1.65],[value,-1.48,1.65],floor,.65,30);}
  const bones=[[[0,.65,0],[0,-.6,0]],[[-.35,.5,0],[.35,.5,0]],[[-.35,.5,0],[-.43,.12,0]],[[.35,.5,0],[.43,.12,0]],[[0,-.6,0],[-.35,-1.4,.1]],[[0,-.6,0],[.35,-1.4,.1]]];
  for(const [a,b]of bones)segment(a,b,body,.9,22);
  for(let i=0;i<=44;i++){const angle=i/44*Math.PI*2;addPoint([Math.cos(angle)*.17,.86+Math.sin(angle)*.2,0],.9,body);}
  const colors=[[1,.47,.67],[.42,.94,.85]];
  for(let i=0;i<130;i++){const t=i/129,pose=poiPose(pattern,cycles-trail*(1-t),phase);for(let hand=0;hand<2;hand++)addPoint(pose.heads[hand],2.5+1.3*t,[...colors[hand],.04+.7*t*t]);}
  const pose=poiPose(pattern,cycles,phase);
  for(let hand=0;hand<2;hand++){segment(pose.hands[hand],pose.heads[hand],[...colors[hand],.32],.9,30);addPoint(pose.hands[hand],4,[.9,.9,.93,.8]);addPoint(pose.heads[hand],15,[...colors[hand],.8]);addPoint(pose.heads[hand],4,[1,1,1,1]);}
}
function resize(){const box=$('poi-stage').getBoundingClientRect();pixelRatio=Math.min(devicePixelRatio||1,2);const width=Math.max(1,Math.round(box.width*pixelRatio)),height=Math.max(1,Math.round(box.height*pixelRatio));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}requestDraw();}
function canAnimate(){return playing&&!document.hidden&&inView&&!disposed&&!pageSuspended;}
function requestDraw(){if(!disposed&&!pageSuspended&&!frameId)frameId=requestAnimationFrame(drawFrame);}
function updateMotion(){const active=canAnimate();$('poi-play').textContent=playing?'Pause motion':'Resume motion';$('poi-play').setAttribute('aria-pressed',String(!playing));$('poi-motion').textContent=active?'Motion running':playing?'Motion paused while out of view':'Motion paused';if(active)requestDraw();else{cancelAnimationFrame(frameId);frameId=0;lastTime=null;requestDraw();}}
function drawFrame(timestamp){frameId=0;if(disposed||!renderer)return;const active=canAnimate();if(active&&lastTime!==null)cycles+=Math.min(.05,(timestamp-lastTime)/1000)*tempo/60;lastTime=active?timestamp:null;scenePoints();try{renderer==='webgpu'?drawGpu():drawCanvas();}catch(error){activateFallback(error.message);}if(active)requestDraw();}
function drawCanvas(){
  ctx2d.globalCompositeOperation='source-over';ctx2d.fillStyle='#101323';ctx2d.fillRect(0,0,canvas.width,canvas.height);ctx2d.globalCompositeOperation='lighter';
  const view={yaw,pitch,distance,aspect:canvas.width/canvas.height};
  for(let i=0;i<pointCount;i++){const at=i*STRIDE,projected=projectPoiPoint(pointData.subarray(at,at+3),view);if(!projected)continue;const r=pointData[at+3]*pixelRatio*.6;ctx2d.beginPath();ctx2d.arc((projected[0]+1)*canvas.width/2,(1-projected[1])*canvas.height/2,r,0,Math.PI*2);ctx2d.fillStyle='rgba('+[pointData[at+4]*255,pointData[at+5]*255,pointData[at+6]*255,pointData[at+7]*.7].join(',')+')';ctx2d.fill();}
}
function drawGpu(){
  gpu.queue.writeBuffer(pointsBuffer,0,pointData,0,pointCount*STRIDE);
  gpu.queue.writeBuffer(uniformBuffer,0,new Float32Array([yaw,pitch,canvas.width/canvas.height,distance,canvas.width,canvas.height,pixelRatio,0]));
  const encoder=gpu.createCommandEncoder(),pass=encoder.beginRenderPass({colorAttachments:[{view:gpuContext.getCurrentTexture().createView(),clearValue:{r:.035,g:.045,b:.085,a:1},loadOp:'clear',storeOp:'store'}]});
  pass.setPipeline(pipeline);pass.setBindGroup(0,bindGroup);pass.setVertexBuffer(0,pointsBuffer);pass.draw(6,pointCount);pass.end();gpu.queue.submit([encoder.finish()]);
}
function releaseGpu(){gpuContext?.unconfigure();pointsBuffer?.destroy();uniformBuffer?.destroy();pointsBuffer=null;uniformBuffer=null;if(gpu){gpu.destroy();gpu=null;}gpuContext=null;}
function activateFallback(reason){
  if(disposed)return;
  renderer='canvas2d';releaseGpu();const replacement=document.createElement('canvas');replacement.id='poi-canvas';replacement.setAttribute('aria-label','Projected 3D LED poi diagram · Canvas 2D fallback');canvas.replaceWith(replacement);canvas=replacement;canvas.dataset.renderer='canvas2d';ctx2d=canvas.getContext('2d');document.body.dataset.poiRenderer='canvas2d';document.body.dataset.poiReady='fallback';$('poi-status').textContent='Canvas 2D fallback · projected 3D paths';$('poi-status').title=reason||'WebGPU is unavailable.';resize();updateMotion();
}
const shader=`
struct Camera { view: vec4f, screen: vec4f };
@group(0) @binding(0) var<uniform> camera: Camera;
struct Output { @builtin(position) position: vec4f, @location(0) uv: vec2f, @location(1) color: vec4f };
@vertex fn vertexMain(@builtin(vertex_index) index:u32, @location(0) center:vec3f, @location(1) size:f32, @location(2) color:vec4f) -> Output {
  let corners=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1));
  let cy=cos(camera.view.x); let sy=sin(camera.view.x); let cp=cos(camera.view.y); let sp=sin(camera.view.y);
  let a=vec3f(cy*center.x+sy*center.z,center.y,-sy*center.x+cy*center.z);
  let p=vec3f(a.x,cp*a.y-sp*a.z,sp*a.y+cp*a.z); let depth=camera.view.w+p.z;
  var clip=vec4f(p.x*2.1/camera.view.z,p.y*2.1,1.001001*depth-.1001001,depth);
  clip.x+=corners[index].x*size*camera.screen.z*2.0/camera.screen.x*depth;
  clip.y+=corners[index].y*size*camera.screen.z*2.0/camera.screen.y*depth;
  var output:Output; output.position=clip; output.uv=corners[index]; output.color=color; return output;
}
@fragment fn fragmentMain(input:Output) -> @location(0) vec4f {
  let radius=length(input.uv); if(radius>1.0){discard;}
  let alpha=input.color.a*(exp(-radius*radius*10.0)+pow(max(0.0,1.0-radius),2.0)*.25);
  return vec4f(input.color.rgb,alpha);
}`;
async function startGpu(){
  try{
    if(!navigator.gpu)throw Error('This browser does not expose WebGPU.');
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'low-power'});if(!adapter)throw Error('No WebGPU adapter is available.');if(disposed)return;
    gpu=await adapter.requestDevice();gpu.addEventListener('uncapturederror',event=>{event.preventDefault();if(!disposed&&renderer==='webgpu')activateFallback(event.error.message);});if(disposed){releaseGpu();return;}
    gpuContext=canvas.getContext('webgpu');if(!gpuContext)throw Error('The WebGPU canvas is unavailable.');
    const format=navigator.gpu.getPreferredCanvasFormat();gpuContext.configure({device:gpu,format,alphaMode:'opaque'});
    const module=gpu.createShaderModule({code:shader});const info=await module.getCompilationInfo();const errors=info.messages.filter(message=>message.type==='error');if(errors.length)throw Error(errors.map(message=>message.message).join(' '));
    pipeline=await gpu.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertexMain',buffers:[{arrayStride:32,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32'},{shaderLocation:2,offset:16,format:'float32x4'}]}]},fragment:{module,entryPoint:'fragmentMain',targets:[{format,blend:{color:{srcFactor:'src-alpha',dstFactor:'one',operation:'add'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}}}]},primitive:{topology:'triangle-list'}});
    if(disposed){releaseGpu();return;}
    pointsBuffer=gpu.createBuffer({size:pointData.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});uniformBuffer=gpu.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});bindGroup=gpu.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniformBuffer}}]});
    renderer='webgpu';canvas.dataset.renderer='webgpu';resize();scenePoints();drawGpu();document.body.dataset.poiRenderer='webgpu';document.body.dataset.poiReady='ready';$('poi-status').textContent='WebGPU renderer · 3D LED poi paths';
    gpu.lost.then(info=>{if(!disposed&&renderer==='webgpu')activateFallback('WebGPU device lost: '+info.message);});updateMotion();
  }catch(error){activateFallback(error.message);}
}
$('poi-pattern').addEventListener('change',event=>{pattern=event.target.value;requestDraw();});
$('poi-tempo').addEventListener('input',event=>{tempo=Number(event.target.value);$('tempo-value').textContent=tempo+' BPM';requestDraw();});
$('poi-phase').addEventListener('input',event=>{phase=Number(event.target.value);$('phase-value').textContent=phase+'°';requestDraw();});
$('poi-trail').addEventListener('input',event=>{trail=Number(event.target.value);$('trail-value').textContent=trail+' '+(trail===1?'turn':'turns');requestDraw();});
$('poi-play').addEventListener('click',()=>{playing=!playing;updateMotion();});
const VIEWS={front:[0,0],orbit:[.5,.22],top:[.35,1.08]};
document.querySelectorAll('[data-camera-view]').forEach(button=>button.addEventListener('click',()=>{[yaw,pitch]=VIEWS[button.dataset.cameraView];document.querySelectorAll('[data-camera-view]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));requestDraw();}));
let pointer=null;const stage=$('poi-stage');
stage.addEventListener('pointerdown',event=>{pointer=[event.clientX,event.clientY,yaw,pitch];stage.setPointerCapture(event.pointerId);});
stage.addEventListener('pointermove',event=>{if(!pointer)return;yaw=pointer[2]+(event.clientX-pointer[0])*.009;pitch=Math.max(-1.2,Math.min(1.2,pointer[3]+(event.clientY-pointer[1])*.009));document.querySelectorAll('[data-camera-view]').forEach(button=>button.setAttribute('aria-pressed','false'));requestDraw();});
stage.addEventListener('pointerup',()=>{pointer=null;});stage.addEventListener('pointercancel',()=>{pointer=null;});
document.addEventListener('visibilitychange',updateMotion);
const observer=new ResizeObserver(resize);observer.observe(stage);
const intersection=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;updateMotion();},{threshold:.05});intersection.observe(stage);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event=>{if(event.matches){playing=false;updateMotion();}});
window.addEventListener('pagehide',event=>{
  pageSuspended=true;cancelAnimationFrame(frameId);frameId=0;lastTime=null;pointer=null;
  if(event.persisted)return;
  disposed=true;observer.disconnect();intersection.disconnect();releaseGpu();
});
window.addEventListener('pageshow',event=>{
  if(!event.persisted||disposed)return;
  pageSuspended=false;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)playing=false;
  resize();updateMotion();
});
updateMotion();startGpu();
