'use strict';
const embedded=document.documentElement.classList.contains('embedded');
if(embedded){
  document.getElementById('source').disabled=true;
  document.getElementById('overlay').setAttribute('aria-label','KITTI scan with selectable cars. Drag to orbit, then test projected motion or a collision.');
}

const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],on=(id,cb)=>$(id).addEventListener('click',cb);
const view=new Renderer($('scan'),$('overlay')),g=view.g,cv=view.overlay;
let scene,cloud,base=[],boxes=[],sel=null,labels=true,tool='select',drag=null,undo=[],redo=[],sim=null,t=0,playing=false,loop=false,clock,lastFrame=0,drawQueued=false,dirty=true,toastTimer,prevView=null,loadSeq=0;
const by=(id,list=boxes)=>list.find(b=>b.id===id);
const fmt=x=>x.toFixed(2);
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3100)}
function redraw(repaint=true){
 dirty=dirty||repaint;
 if(!drawQueued){drawQueued=true;requestAnimationFrame(render)}
}
function render(){
 drawQueued=false;if(!scene||$('workspace').hidden||!view.im)return;
 if(dirty){
   if(view.mode===2&&!sim&&scene.key!=='market'){
     const key=JSON.stringify(base);
     if(view.partitionKey!==key||view.source!==scene){view.partitionKey=key;view.source=scene;view.split=splitCloud(scene.points,base)}
     view.paint(view.split,boxes,base)
   }else view.paint(cloud,boxes,base);
   dirty=false
 }
 g.clearRect(0,0,view.w,view.h);view.hits=[];
 const impact=sim?.impact,contact=impact&&t>=impact.t-1e-7;
 const ending=sim?.at(7.9);if(sim)for(let b of boxes){
   if(b.hidden)continue;
   const o=by(b.id,base),p=ending.find(x=>x.id===b.id),clr=sim.pair.includes(b.id)?'#ff986c':colors[b.type];
   g.setLineDash([6,5]);view.line([view.project(o.x,o.y,.12),view.project(p.x,p.y,.12)],clr+'e5',2);g.setLineDash([]);
 }
 for(let b of boxes.slice().sort((a,b)=>(a.id===sel)-(b.id===sel)))if(!b.hidden)view.box(b,b.id===sel,labels,contact&&sim.pair.includes(b.id));
 if(contact){
   const [x,y]=view.project(impact.x,impact.y,.85);g.strokeStyle='#ff6f50';g.lineWidth=2;
   for(const r of [9,17]){g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
   view.line([[x-5,y-5],[x+5,y+5]],'#ffb097',2);view.line([[x-5,y+5],[x+5,y-5]],'#ffb097',2)
 }
 view.gizmo();
 if(scene.key==='kitti'&&!$('camera').hidden&&!embedded){
   $('photo').innerHTML=base.filter(b=>!b.hidden).map(b=>{
     const pts=corners(b).map(cameraPixel);const d=edges.map(([i,j])=>pts[i]&&pts[j]?'M'+pts[i].join(' ')+'L'+pts[j].join(' '):'').join(' ');
     return '<path d="'+d+'" stroke="'+colors[b.type]+'" stroke-width="'+(b.id===sel?4:2.4)+'" fill="none"/>';
   }).join('');
 }
}
function save(){if(embedded||scene.key==='file')return;try{localStorage.setItem('pointline.v3.'+scene.key,JSON.stringify(base))}catch{}}
function pushEdit(){undo.push(structuredClone(base));if(undo.length>70)undo.shift();redo=[]}
function restoreHistory(from,to){if(!from.length||sim)return;to.push(structuredClone(base));base=from.pop();boxes=base;if(!by(sel))sel=base[0]?.id;sync();save()}
function resize(){if(!$('workspace').hidden){view.resize();redraw()}}
new ResizeObserver(resize).observe($('space'));
// Edits are stored on the shared Helios origin. Only restore a valid set of boxes.
function savedBoxes(key){
 if(embedded||key==='file')return null;
 try{
  const items=JSON.parse(localStorage.getItem('pointline.v3.'+key));
  if(!Array.isArray(items)||items.length>1000||new Set(items.map(b=>b.id)).size!==items.length)return null;
  return items.every(b=>Number.isSafeInteger(b.id)&&b.id>0&&typeof b.type==='string'&&Object.hasOwn(colors,b.type)
    &&['x','y','z','yaw','vx','vy'].every(k=>Number.isFinite(b[k])&&Math.abs(b[k])<=500)
    &&['l','w','h'].every(k=>b[k]>0&&Number.isFinite(b[k])&&b[k]<=500))?items:null;
 }catch{return null}
}
function loadScene(data){
 stop();sim=null;t=0;scene=data;undo=[];redo=[];prevView=null;
 const stored=savedBoxes(data.key);
 view.source=null;view.split=null;base=stored||structuredClone(scene.boxes);boxes=base;sel=base[0]?.id;cloud=data;view.home(data.key);setTool('select');
 document.body.dataset.scan=data.key;
 $('sourceName').textContent=scene.name;$('sourceName').title=data.fullname||scene.name;
 $('origin').textContent=({market:'Synthetic',kitti:'LiDAR scan',file:'Estimated boxes'})[scene.key];
 $('npts').textContent=(scene.points.length/4+(scene.bodies||[]).reduce((n,b)=>n+b.pts.length/4,0)).toLocaleString('en-US');
 $('cameraToggle').hidden=$('camera').hidden=data.key!=='kitti';$('camera').classList.remove('large');
 $('workspace').classList.remove('open');resize();sync();updateTime()
}
async function originalScan(){
 const seq=++loadSeq;
 try{
  const r=await fetch('sample/frame.xyzi');if(!r.ok)throw Error();
  const buf=await r.arrayBuffer();if(buf.byteLength!==1960880)throw Error();
  if(seq===loadSeq)loadScene(kittiSample(new Float32Array(buf)));
 }catch(e){if(seq===loadSeq){loadScene(market());toast('The KITTI scan could not load. Showing the synthetic street.')}} 
}
on('source',()=>{$('sources').hidden=!$('sources').hidden});
on('synthetic',()=>{loadSeq++;loadScene(market())});on('real',originalScan);
on('upload',()=>$('file').click());
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 const seq=++loadSeq;
 try{
   if(f.size>32000000)throw Error('Open a scan with up to 2 million points.');
   const data=parseKitti(await f.arrayBuffer());if(seq!==loadSeq)return;
   loadScene({...data,name:'Local scan',fullname:f.name,key:'file'});
   if(data.boxes.length){let b=base[0];view.x=b.x;view.y=b.y;redraw()}
   toast(data.boxes.length?data.boxes.length+' geometric proposals. Review boxes and set speeds.':'Draw boxes on the scan to begin.');
 }catch(err){toast(err.message)}
 e.target.value='';
};
function setSpeed(b,s){b.vx=Math.cos(rad*b.yaw)*s;b.vy=Math.sin(rad*b.yaw)*s}
function select(id,scroll=false){
 sel=id;
 if(by(id))by(id).hidden=false;
 sync();if(scroll)$('list').querySelector('.selected')?.scrollIntoView({block:'nearest'});
}
function populate(){
 const box=by(sel);
 $('empty').hidden=!!box;$('form').hidden=!box;$('del').disabled=!box||!!sim;$('focus').disabled=!box;
 if(!box)return;
 $('typeIcon').innerHTML=icon(box.type);$('typeIcon').style.color=colors[box.type];$('type').value=box.type;
 for(const k of ['l','w','h','x','y','z'])$(k).value=fmt(box[k]);
 $('angle').value=box.yaw;$('degrees').value=+box.yaw.toFixed(2);$('mps').value=+Math.hypot(box.vx,box.vy).toFixed(2);
}
function sync(){
 const hide=boxes.some(b=>!b.hidden),running=!!sim;
 $('workspace').classList.toggle('running',running);$('showall').innerHTML=icon(hide?'eye':'off');
 $('showall').title=hide?'Hide all boxes':'Show all boxes';$('showall').ariaLabel=$('showall').title;
 $('count').textContent=boxes.length;$('undo').disabled=!undo.length||running;$('redo').disabled=!redo.length||running;
 $('new').disabled=running;document.querySelector('[data-tool=add]').disabled=running;
 $('top').classList.toggle('on',view.e>1.56);
 $('actions').hidden=running;$('simState').hidden=!running;
 $('list').innerHTML=boxes.map(b=>'<div class="obj '+(b.id===sel?'selected ':'')+(b.hidden?'muted':'')+'" style="--c:'+colors[b.type]+'"><button class="objname" data-id="'+b.id+'">'+icon(b.type)+b.type+'<small>#'+num(b.id)+'</small></button><button class="icon" data-eye="'+b.id+'" aria-label="'+(b.hidden?'Show':'Hide')+' object '+b.id+'">'+icon(b.hidden?'off':'eye')+'</button></div>').join('');
 for(const el of all('#form input,#form select'))el.disabled=running;
 populate();redraw();
}
$('list').onclick=e=>{
 let btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.id)select(+btn.dataset.id);
 else{let b=by(+btn.dataset.eye);b.hidden=!b.hidden;if(sim)by(b.id,base).hidden=b.hidden;sync();save()}
};
on('showall',()=>{const hide=boxes.some(b=>!b.hidden);for(const b of [...boxes,...base])b.hidden=hide;sync();save()});
function change(key,value){
 const b=by(sel);if(!b||sim)return;
 pushEdit();if(key==='speed')setSpeed(b,value);else{b[key]=value;if(key==='yaw')setSpeed(b,Math.hypot(b.vx,b.vy))}
 sync();save()
}
for(const k of ['l','w','h','x','y','z']){
 let dim='lwh'.includes(k),inputs=dim?'dimensions':'position';
 $(inputs).insertAdjacentHTML('beforeend','<label class="field"><span>'+k.toUpperCase()+'</span><input id="'+k+'" aria-label="'+({l:'Length',w:'Width',h:'Height'}[k]||k.toUpperCase()+' position')+'" type="number" step="0.05"></label>');
 $(k).onchange=e=>{let v=e.target.valueAsNumber;if(Number.isFinite(v))change(k,clamp(v,dim?.1:-400,dim?50:400));else populate()}
}
$('type').onchange=e=>change('type',e.target.value);
$('degrees').onchange=e=>change('yaw',clamp(+e.target.value,-180,180));
$('mps').onchange=e=>change('speed',clamp(+e.target.value,0,40));
let rotating=false;
$('angle').oninput=e=>{
 if(sim||!by(sel))return;if(!rotating){pushEdit();rotating=true}
 const b=by(sel);b.yaw=+e.target.value;$('degrees').value=b.yaw;setSpeed(b,Math.hypot(b.vx,b.vy));redraw(false)
};
$('angle').onchange=()=>{rotating=false;sync();save()};
function del(){if(!by(sel)||sim)return;pushEdit();boxes=base=base.filter(b=>b.id!==sel);sel=boxes[0]?.id;sync();save()}
on('del',del);on('undo',()=>restoreHistory(undo,redo));on('redo',()=>restoreHistory(redo,undo));
function reset(){if(!scene)return;setTool('select');view.home(scene.key);$('top').classList.remove('on');redraw()}
function focusBox(){const b=by(sel);if(!b)return;view.x=b.x;view.y=b.y;view.z=b.z;view.zoom=clamp(11/Math.max(b.l,b.w),1.5,5);redraw()}
on('focus',focusBox);on('reset',reset);
on('top',()=>{setTool('select');if(view.e>1.56){view.e=.66;view.a=.52}else{view.e=Math.PI/2;view.a=Math.PI/2}sync()});
on('colors',()=>{$('palette').hidden=!$('palette').hidden});
for(let btn of all('[data-color]'))btn.onclick=()=>{view.mode=+btn.dataset.color;$('colorname').textContent=btn.textContent;document.querySelector('#colors .spectrum').className=btn.firstChild.className;redraw()};
document.addEventListener('click',e=>{if(!e.target.closest('#source'))$('sources').hidden=true;if(!e.target.closest('#colors,#palette label'))$('palette').hidden=true});
$('size').oninput=e=>{view.size=+e.target.value;redraw()};
on('camera',()=>$('camera').classList.toggle('large'));on('cameraToggle',()=>{$('camera').hidden=!$('camera').hidden});
on('labels',()=>{labels=!labels;$('labels').classList.toggle('on',!labels);redraw(false)});
on('expand',()=>{$('workspace').classList.toggle('expanded');$('expand').title=$('workspace').classList.contains('expanded')?'Restore workspace':'Expand viewer';resize()});
on('paneltoggle',()=>{$('workspace').classList.remove('expanded');$('workspace').classList.toggle('open')});on('closepanel',()=>$('workspace').classList.remove('open'));
function setTool(mode){
 if(mode==='add'&&sim)return;
 if(tool==='add'&&mode!=='add'&&prevView){Object.assign(view,prevView);prevView=null}
 if(mode==='add'&&tool!=='add'){
   prevView={a:view.a,e:view.e};view.a=view.e=Math.PI/2;$('workspace').classList.remove('open')
 }
 tool=mode;for(let el of all('[data-tool]'))el.classList.toggle('active',el.dataset.tool===mode);
 $('hint').hidden=mode!=='select';$('guide').hidden=mode==='select';$('guide').textContent=mode==='add'?'Drag a footprint on the ground · Esc to cancel':'Drag to pan · V to select';
 cv.style.cursor=mode==='add'?'crosshair':'grab';$('top').classList.toggle('on',view.e>1.56);redraw()
}
for(let el of all('[data-tool]'))el.onclick=()=>setTool(tool===el.dataset.tool?'select':el.dataset.tool);
on('new',()=>setTool('add'));
const coords=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
const pointers=new Map();let pinch=null;
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{
 if(!scene)return;cv.setPointerCapture(e.pointerId);
 const [x,y]=coords(e),hit=view.hit(x,y);pointers.set(e.pointerId,[x,y]);
 if(pointers.size===2){
    if(drag?.saved)restoreHistory(undo,redo);drag=null;
    const [a,b]=[...pointers.values()];pinch={dist:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])),zoom:view.zoom};return
 }
 const action=tool==='pan'||e.shiftKey||e.button!==0?'pan':tool==='add'?'add':hit&&!sim&&!embedded?'move':'orbit';
 if(hit&&['move','orbit'].includes(action))select(hit.id,true);
 const b=by(sel);
 drag={action,x,y,a:view.a,e:view.e,X:view.x,Y:view.y,bx:b?.x,by:b?.y,start:view.unproject(x,y,action==='move'?b.z:0)};
 cv.style.cursor=action==='add'?'crosshair':'grabbing'
};
cv.onpointermove=e=>{
 const [x,y]=coords(e);
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
 if(pinch&&pointers.size===2){
   const [a,b]=[...pointers.values()];view.zoom=clamp(pinch.zoom*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.dist,.28,8);redraw();return
 }
 if(!drag){cv.style.cursor=tool==='add'?'crosshair':tool==='select'&&view.hit(x,y)?'pointer':'grab';return}
 const d=drag,dx=x-d.x,dy=y-d.y;
 if(!d.moved&&Math.abs(dx)+Math.abs(dy)<4)return;d.moved=true;
 if(d.action==='orbit'){view.a=d.a-dx*.006;view.e=clamp(d.e+dy*.005,.16,Math.PI/2);$('top').classList.toggle('on',view.e>1.56)}
 else if(d.action==='pan'){
   view.x=d.X+(-view.s*dx+view.c*dy/view.b)/view.unit;view.y=d.Y+(view.c*dx+view.s*dy/view.b)/view.unit;
 }else{
   if(!d.saved){pushEdit();d.saved=true}
   const [u,v]=d.start;
   if(d.action==='move'){
     const b=by(sel);if(!b)return;const [X,Y]=view.unproject(x,y,b.z);b.x=d.bx+X-u;b.y=d.by+Y-v;
   }else{
     const [X,Y]=view.unproject(x,y);
     if(!d.id){sel=d.id=1+Math.max(0,...base.map(b=>b.id),...scene.boxes.map(b=>b.id));base.push({id:sel,type:'Car',z:.8,h:1.6,yaw:0,vx:0,vy:0})}
     Object.assign(by(d.id),{x:(X+u)/2,y:(Y+v)/2,l:Math.max(.1,Math.abs(X-u)),w:Math.max(.1,Math.abs(Y-v))})
   }
   populate();redraw(false);return
 }
 redraw()
};
cv.onpointerup=cv.onpointercancel=e=>{
 pointers.delete(e.pointerId);pinch=null;if(!drag)return;
 const d=drag;drag=null;
 if(d.id){setTool('select');select(d.id,true);toast('Box added. Adjust class, height and heading in Properties.')}
 if(d.saved){sync();save()}
 cv.style.cursor=tool==='add'?'crosshair':'grab'
};
cv.onwheel=e=>{if(embedded)return;e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(-e.deltaY*.0012),.28,8);redraw()};cv.ondblclick=e=>{if(view.hit(...coords(e)))focusBox()};
for(let i=0;i<80;i++){
 const big=i%10===0||i===79;
 $('ticks').insertAdjacentHTML('beforeend','<span class="'+(big?'big':'')+'">'+(big?'<b>'+i/10+'s</b>':'')+'</span>')
}
function stop(){
 playing=false;$('play').innerHTML=icon('play');$('play').ariaLabel='Play';cancelAnimationFrame(lastFrame)
}
function updateTime(){
 $('frame').textContent=t.toFixed(1)+' s';$('seek').value=1+Math.round(t*10);
 $('ruler').style.setProperty('--pct',100*t/7.9+'%');
 if(sim){
   boxes=sim.at(t);populate();
   const hit=sim.impact,contact=hit&&t>=hit.t-1e-7;
   $('simState').classList.toggle('hit',!!contact);
   $('result').textContent=contact?'Contact '+num(hit.a)+' + '+num(hit.b)+' · '+fmt(hit.t)+' s · '+fmt(hit.speed)+' m/s':sim.forced?'Collision test · '+num(hit.a)+' into '+num(hit.b)+(hit.t<1?' · Slow motion':''):t>=7.9?'No contact in 7.9 s':'Simulated · Assumed speeds';
 }
 redraw()
}
function simulate(force,autoplay=true){
 if(!scene)return false;
 stop();setTool('select');$('workspace').classList.remove('expanded','open');
 if(!base.length){toast('Draw a cuboid to simulate this scan.');return false}
 const plan=planMotion(base,force,sel);
 if(!plan){toast('Use two separated vehicle boxes at the same road level.');return false}
 if(!force&&!base.some(b=>Math.hypot(b.vx,b.vy)>.001)){toast('Set an assumed speed above zero in Properties.');$('workspace').classList.add('open');return false}
 sim=plan;sim.forced=force;
 if(force){
    const a=by(sim.pair[0],base),b=by(sim.pair[1],base);sel=a.id;
    a.hidden=b.hidden=false;
    sim.before={a:view.a,e:view.e,x:view.x,y:view.y,z:view.z,zoom:view.zoom};
    view.x=(a.x+b.x+2*sim.impact.x)/4;view.y=(a.y+b.y+2*sim.impact.y)/4;view.z=.8;
    view.zoom=clamp(18/(Math.hypot(a.x-b.x,a.y-b.y)+(a.l+b.l)/2),.3,2);
 }
 cloud=splitCloud(scene.points,base);
 if(scene.bodies)cloud.bodies.push(...scene.bodies);
 t=0;updateTime();sync();if(autoplay)play();return true
}
function endSim(){
 stop();if(sim?.before)Object.assign(view,sim.before);
 sim=null;boxes=base;cloud=scene;t=0;sync();updateTime()
}
function play(){
 if(playing){stop();return}
 if(!sim&&!simulate(false,false))return;
 if(t>=7.9||sim.impact&&t>=sim.impact.t&&sim.pausedAtContact){t=0;sim.pausedAtContact=false}
 playing=true;$('play').innerHTML=icon('pause');$('play').ariaLabel='Pause';
 clock=performance.now();lastFrame=requestAnimationFrame(tick)
}
function tick(now){
 if(!playing||!sim)return;
 const step=(now-clock)*.001*Number($('speed').value)*(sim.forced&&sim.impact.t<1?Math.max(.03,sim.impact.t/2.5):1);
 if(step<(sim.forced&&sim.impact.t<1?.002:.012)){lastFrame=requestAnimationFrame(tick);return}
 clock=now;const next=t+step;
 if(sim.impact&&t<sim.impact.t&&next>=sim.impact.t){
   t=sim.impact.t;sim.pausedAtContact=true;stop()
 }else if(next>=7.9){if(loop){t=0}else{t=7.9;stop()}}else t=next;
 updateTime();if(playing)lastFrame=requestAnimationFrame(tick)
}
function stepTo(time){stop();if(!sim&&!simulate(false,false))return;sim.pausedAtContact=false;t=clamp(time,0,7.9);updateTime()}
on('simulate',()=>simulate(false));on('crash',()=>simulate(true));on('back',endSim);
on('play',play);on('prev',()=>stepTo(Math.round((t-.1)*10)/10));on('next',()=>stepTo(Math.round((t+.1)*10)/10));
$('seek').oninput=e=>stepTo((+e.target.value-1)/10);
$('loop').ariaPressed='false';on('loop',()=>{loop=!loop;$('loop').ariaPressed=String(loop);toast(loop?'Loop on':'Loop off')});
on('export',()=>{
 if(!scene)return;
 const plan=sim||planMotion(base,false,sel);
 const data={source:scene.fullname||scene.name,attribution:scene.key==='kitti'?'KITTI 000008 · A. Geiger, P. Lenz, R. Urtasun. Boxes via CVHub520/X-AnyLabeling, CC BY-NC-SA 3.0 https://creativecommons.org/licenses/by-nc-sa/3.0/ · changed to yaw-only and projected with hypothetical velocities.':undefined,
 axes:'X forward, Y left, Z up. Cuboid centers, l/w/h in meters, yaw CCW degrees, vx/vy in m/s. Add ground to z to restore source coordinates.',ground:scene.ground,mode:plan.forced?'forced pair contact':'constant velocity',sourceBoxes:base,impact:plan.impact,
 simulation:'Assumed velocities. No recorded future frames. Fixed heading and height. First contact pair stops.',
 frames:Array.from({length:80},(_,i)=>({seconds:i/10,objects:plan.at(i/10)}))};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,(k,v)=>typeof v==='number'?+v.toFixed(6):v,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='pointline-'+scene.key+(plan.forced?'-collision':'')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
});
function help(copy=false){stop();$('modalTitle').textContent=copy?'Scale iframe':'Studio controls';$('copyarea').hidden=!copy;$('instructions').hidden=copy;$('restore').disabled=!!sim;$('modal').showModal()}
on('help',()=>help());on('dismiss',()=>$('modal').close());
on('restore',()=>{if(!scene||sim)return;pushEdit();boxes=base=structuredClone(scene.boxes);sel=base[0]?.id;sync();save();$('modal').close();toast('Original boxes restored. Undo to recover your edits.')});
const scaleLink='https://lidar-now.scale.com/examples/demo';
const prefix='https://www.nuscenes.org/frames/c075fbdd97124beaba95bc5c25149f30/';
const nuLink='https://lidar-now.scale.com/scene?title=scene-0011&frames='+encodeURIComponent(Array.from({length:40},(_,i)=>prefix+String(i+1).padStart(3,'0')+'.json').join(','))+'&annotations='+encodeURIComponent(prefix+'annotation.json')+'&showImages=true&frame=0';
function loadScale(){
 const src=$('srcChoose').value==='demo'?scaleLink:nuLink;
 $('openOriginal').href=src;
 const frame=document.createElement('iframe');frame.src=src;frame.title='Scale LiDAR viewer';frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';
 $('holder').replaceChildren(frame);
 $('snippet').value='<iframe src="'+src.replaceAll('&','&amp;')+'" title="Scale LiDAR viewer" width="100%" height="640" style="border:0" allowfullscreen></iframe>';
}
$('srcChoose').onchange=loadScale;
async function copyScale(){
 try{await navigator.clipboard.writeText($('snippet').value);$('modal').close();toast('Scale iframe copied')}
 catch{if(!$('modal').open)help(true);$('snippet').select()}
}
on('copy',copyScale);on('retry',copyScale);
let catalog;
function filterData(){
 const q=$('search').value.toLowerCase().trim(),c=$('category').value;
 const filtered=catalog.filter(row=>(c==='All categories'||row[2]===c)&&[row[0],...row.slice(2)].join(' ').toLowerCase().includes(q));
 $('matches').textContent=filtered.length+' of '+catalog.length;
 $('dataRows').replaceChildren();
 for(const [name,url,cat,what,terms] of filtered){
   const row=$('dataRows').insertRow(),link=document.createElement('a');link.textContent=name;link.href=url;link.target='_blank';link.rel='noopener';row.insertCell().append(link);
   for(let text of [cat,what,terms])row.insertCell().textContent=text
 }
}
async function showCatalog(){
 if(!catalog){
   try{const r=await fetch('catalog.json');catalog=await r.json();for(let c of new Set(catalog.map(row=>row[2])))$('category').add(new Option(c,c))}
   catch{toast('Could not open the dataset index.');return}
 }
 filterData()
}
$('search').oninput=filterData;$('category').onchange=filterData;
function tab(which){
 stop();$('holder').replaceChildren();
 $('workspace').hidden=$('export').hidden=which!=='studio';
 $('scale').hidden=$('copy').hidden=which!=='original';$('help').hidden=which!=='studio';$('catalog').hidden=which!=='datasets';
 for(let el of all('nav button'))el.classList.toggle('active',el.id===which);
 if(which==='original')loadScale();else if(which==='datasets')showCatalog();else resize();
}
for(let id of ['studio','original','datasets'])on(id,()=>{tab(id);historyReplace(id)});
function historyReplace(id){window.history.replaceState(null,'',id==='studio'?location.pathname+location.search:'#'+id)}
if(!embedded&&['#original','#datasets'].includes(location.hash))tab(location.hash.slice(1));
if(!embedded)window.addEventListener('hashchange',()=>tab(['#original','#datasets'].includes(location.hash)?location.hash.slice(1):'studio'));
document.addEventListener('keydown',e=>{
 if($('workspace').hidden||$('modal').open||!scene||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
 const k=e.key.toLowerCase();
 if(embedded&&(e.metaKey||e.ctrlKey||!['escape','r','f',' ','arrowright','arrowleft'].includes(k)))return;
 if(e.metaKey||e.ctrlKey){if(k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}return}
 if(k==='escape'){
   if(drag?.saved)restoreHistory(undo,redo);drag=null;setTool('select');$('workspace').classList.remove('expanded','open');$('camera').classList.remove('large');$('sources').hidden=$('palette').hidden=true;if(sim)endSim()
 }else if(k==='?')help();
 else if(k===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
 else{
  const id=({v:'select',b:'add',h:'pan',f:'focus',r:'reset',t:'top',l:'labels',delete:'del',backspace:'del',arrowright:'next',arrowleft:'prev',' ':'play'})[k];
  if(!id)return;e.preventDefault();if(['select','add','pan'].includes(id))setTool(id);else $(id).click()
 }
});
originalScan();
