import {allocateCredits,LOCAL_VECTOR_SIZE,makeVectorInputs,referenceVectorSum,validateVectorSum} from './public-cloud-model.js';
const $=id=>document.getElementById(id),categories=['research','learning','community'];
function updateAllocation(){
 const budget=Number($('model-budget').value),weights=categories.map(category=>Number($(category+'-weight').value)),allocation=allocateCredits(budget,weights);
 $('budget-value').textContent=budget;
 categories.forEach((category,index)=>{const credits=allocation.shares[index],share=budget?100*credits/budget:0;$(category+'-weight-value').textContent=weights[index];$(category+'-credits').textContent=credits;$(category+'-share').textContent=share.toFixed(1).replace(/\.0$/,'')+'%';$(category+'-bar').style.width=share+'%';});
 $('allocation-status').textContent=allocation.unallocated?`${allocation.unallocated} model credits remain unallocated because every priority weight is zero.`:`${budget} model credits allocated by proportional weight and integer rounding. This is a model, not a live scheduler.`;
}
['model-budget',...categories.map(category=>category+'-weight')].forEach(id=>$(id).addEventListener('input',updateAllocation));
const presets={equal:[1,1,1],research:[60,20,20],learning:[20,60,20]};
document.querySelectorAll('[data-preset]').forEach(button=>button.addEventListener('click',()=>{presets[button.dataset.preset].forEach((value,index)=>$(categories[index]+'-weight').value=value);updateAllocation();}));
updateAllocation();

let activeRun=null;
const gpuAvailable=Boolean(navigator.gpu);
$('gpu-capability').textContent=gpuAvailable?'WebGPU API detected. No adapter or compute requested.':'WebGPU is unavailable in this browser. The CPU reference is available.';
function setBusy(busy){$('gpu-run').disabled=busy||!gpuAvailable;$('cpu-run').disabled=busy;$('gpu-cancel').hidden=!busy;}
function release(run){
 for(const buffer of run.buffers){try{if(buffer.mapState==='mapped')buffer.unmap();buffer.destroy();}catch{}}
 run.buffers=[];
 if(run.device){try{run.device.destroy();}catch{}run.device=null;}
}
function checkCancelled(run){if(run.cancelled)throw new Error('Local check cancelled.');}
function begin(mode){
 if(activeRun)return null;
 const run={cancelled:false,finished:false,buffers:[],device:null,error:null};activeRun=run;
 document.body.dataset.computeState='running';$('compute-mode').textContent=mode;$('compute-count').textContent='—';$('compute-result').textContent='Checking';setBusy(true);return run;
}
function complete(run,result,mode){
 if(activeRun!==run||run.cancelled)return;
 document.body.dataset.computeState=result.ok?'verified':'error';
 $('compute-count').textContent=result.checked.toLocaleString();$('compute-result').textContent=result.ok?'All matched':`${result.mismatches} mismatch(es)`;
 $('compute-status').textContent=result.ok?`${mode}: all ${result.checked.toLocaleString()} outputs matched the CPU reference. Local resources released.`:`${mode}: validation failed. ${result.mismatches} output(s) did not match; no result was accepted.`;
}
async function gpuWork(run){
 let scopeOpen=false;
 try{
  checkCancelled(run);const adapter=await navigator.gpu.requestAdapter();checkCancelled(run);
  if(!adapter)throw new Error('No compatible local WebGPU adapter is available. Try the CPU reference.');
  const device=await adapter.requestDevice();run.device=device;checkCancelled(run);
  device.lost.then(info=>{if(!run.finished&&!run.cancelled)run.error=info.message||'The local GPU device was lost.';});
  device.pushErrorScope('validation');scopeOpen=true;
  const {left,right}=makeVectorInputs(),bytes=left.byteLength;
  const create=(label,usage)=>{const buffer=device.createBuffer({label,size:bytes,usage});run.buffers.push(buffer);return buffer;};
  const a=create('Public Cloud local input A',GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),b=create('Public Cloud local input B',GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),output=create('Public Cloud local output',GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),readback=create('Public Cloud local validation',GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
  device.queue.writeBuffer(a,0,left);device.queue.writeBuffer(b,0,right);
  const shader=device.createShaderModule({label:'Bounded 2048-element local vector add',code:`@group(0) @binding(0) var<storage, read> a:array<f32>; @group(0) @binding(1) var<storage, read> b:array<f32>; @group(0) @binding(2) var<storage, read_write> output:array<f32>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3<u32>){if(id.x>=${LOCAL_VECTOR_SIZE}u){return;} output[id.x]=a[id.x]+b[id.x];}`});
  const pipeline=await device.createComputePipelineAsync({label:'One local arithmetic check',layout:'auto',compute:{module:shader,entryPoint:'main'}});checkCancelled(run);
  const bindGroup=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:b}},{binding:2,resource:{buffer:output}}]});
  const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bindGroup);pass.dispatchWorkgroups(Math.ceil(LOCAL_VECTOR_SIZE/64));pass.end();encoder.copyBufferToBuffer(output,0,readback,0,bytes);device.queue.submit([encoder.finish()]);
  await readback.mapAsync(GPUMapMode.READ);checkCancelled(run);
  const actual=new Float32Array(readback.getMappedRange()).slice();readback.unmap();
  const error=await device.popErrorScope();scopeOpen=false;checkCancelled(run);if(error)throw new Error(error.message);if(run.error)throw new Error(run.error);
  return validateVectorSum(actual,left,right);
 }finally{
  run.finished=true;
  if(scopeOpen&&run.device)run.device.popErrorScope().catch(()=>{});
  release(run);
 }
}
async function runGPU(){
 if(!gpuAvailable)return;
 const run=begin('Local WebGPU');if(!run)return;
 $('compute-status').textContent='Requesting a local adapter for one bounded arithmetic check…';
 let timer;
 try{
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{run.cancelled=true;release(run);reject(new Error('The local check timed out. Resources were released; try the CPU reference.'));},20000);});
  const result=await Promise.race([gpuWork(run),deadline]);complete(run,result,'Local WebGPU');
 }catch(error){if(activeRun===run){document.body.dataset.computeState='error';$('compute-result').textContent='Not verified';$('compute-status').textContent=run.error||error.message||'The local GPU check could not complete. Try the CPU reference.';}}
 finally{clearTimeout(timer);run.cancelled=true;release(run);if(activeRun===run){activeRun=null;setBusy(false);}}
}
async function runCPU(){
 const run=begin('Local CPU');if(!run)return;
 $('compute-status').textContent='Running the bounded CPU reference…';
 try{await new Promise(resolve=>setTimeout(resolve,0));checkCancelled(run);const {left,right}=makeVectorInputs();complete(run,validateVectorSum(referenceVectorSum(left,right),left,right),'Local CPU');}
 catch(error){if(activeRun===run){document.body.dataset.computeState='error';$('compute-result').textContent='Not verified';$('compute-status').textContent=error.message;}}
 finally{run.finished=true;if(activeRun===run){activeRun=null;setBusy(false);}}
}
$('gpu-run').addEventListener('click',runGPU);$('cpu-run').addEventListener('click',runCPU);
function cancelLocalCheck(){const run=activeRun;if(!run)return;run.cancelled=true;release(run);activeRun=null;setBusy(false);document.body.dataset.computeState='cancelled';$('compute-status').textContent='Local check cancelled. Allocated resources released.';$('compute-result').textContent='Cancelled';}
$('gpu-cancel').addEventListener('click',cancelLocalCheck);
window.addEventListener('pagehide',cancelLocalCheck);
setBusy(false);
document.body.dataset.cloudReady='true';
