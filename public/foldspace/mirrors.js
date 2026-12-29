import * as T from './vendor/three.module.min.js';
import {ease} from './world.js';

// A set of articulated brass astrolabes, followed by a second view of the
// lagoon rendered on individually moving, triangulated pieces of silver glass.
export function createGates(scene,renderer){
 const group=new T.Group();scene.add(group);
 const pane=new T.Group();scene.add(pane);
 const C=0,Y=12,Z=22,R=8.4,TAU=Math.PI*2;
 const gates=[];
 const brass=new T.MeshPhongMaterial({color:0xd4974b,specular:0xffdda2,shininess:25}),
       dark=new T.MeshPhongMaterial({color:0x214256,specular:0x757e72,shininess:13}),
       trim=new T.MeshBasicMaterial({color:0xffedb6}),
       glow=new T.MeshBasicMaterial({color:0xffba5f});
 const ring=(rad,thick,mat)=>new T.Mesh(new T.TorusGeometry(rad,thick,7,96),mat);
 function band(rad,thick,mat,num){
   const m=new T.InstancedMesh(new T.BoxGeometry(),mat,num);
   let ob=new T.Object3D();
   for(let j=0;j<num;j++){
     let a=TAU*j/num;
     ob.position.set(Math.sin(a)*rad,Math.cos(a)*rad,.17);
     ob.rotation.z=-a;ob.scale.set(.043,j%4?.16:thick,.12);ob.updateMatrix();
     m.setMatrixAt(j,ob.matrix)
   }
   return m;
 }
 const model=new T.Group();
 model.add(ring(R+.24,.33,dark),ring(R+.63,.1,brass),ring(R+.04,.093,trim),ring(R+1.25,.052,glow),band(R+.87,.68,brass,128));
 const cross=new T.Group();
 for(let i=0;i<4;i++){
   let a=i*TAU/4;
   let s=new T.Mesh(new T.OctahedronGeometry(.71),brass);
   s.position.set((R+.65)*Math.sin(a),(R+.65)*Math.cos(a),.27);
   s.rotation.z=-a;s.scale.set(.61,1.64,.72);cross.add(s);
   let gem=new T.Mesh(new T.OctahedronGeometry(.24),trim);
   gem.position.copy(s.position);gem.position.z=.69;gem.scale.y=1.57;gem.rotation.z=-a;cross.add(gem);
 }
 model.add(cross);
 for(let j=0;j<14;j++){
   const gate=model.clone();
   gate.position.set(C,Y,Z-j*9.8);
   if(j>=4){
     for(const p of gate.children.slice(3))p.visible=false;
   }
   group.add(gate);gates.push(gate);
 }
 const target=new T.WebGLRenderTarget(768,768,{depthBuffer:true});
 target.texture.colorSpace=T.SRGBColorSpace;
 const alt=new T.PerspectiveCamera(63,1,.13,780);
 const geom=new T.BufferGeometry(),a=[],b=[],s=[],edge=[],uv=[];
 let seed=72;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const seg=28;
 const rows=[Array.from({length:seg},()=>[0,0])];
 for(let j=1;j<=7;j++){
   let row=[];
   for(let i=0;i<seg;i++){
     const alpha=(i+(rand()-.5)*.48)*TAU/seg+j*.101;
     const rad=j===7?R+0.04:(j+rand()*.76-.38)*R/7;
     row.push([Math.cos(alpha)*rad,Math.sin(alpha)*rad]);
   }
   rows.push(row)
 }
 function add(v1,v2,v3){
   const x=(v1[0]+v2[0]+v3[0])/3,y=(v1[1]+v2[1]+v3[1])/3;
   const seed=[rand(),rand(),rand()];
   let i=0;
   for(const v of [v1,v2,v3]){
     a.push(v[0]-x,v[1]-y,0); b.push(x,y,0);s.push(...seed);
     edge.push(i===0?1:0,i===1?1:0,i===2?1:0);i++;
     uv.push(v[0]/(R*2)+.5,v[1]/(R*2)+.5)
   }
 }
 for(let j=1;j<rows.length;j++)for(let i=0;i<seg;i++){
   const next=(i+1)%seg,l=rows[j-1],u=rows[j];add(u[i],u[next],l[i]);
   if(j>1)add(l[i],u[next],l[next]);
 }
 for(let [key,data,num] of [['position',a,3],['center',b,3],['randomness',s,3],['edge',edge,3],['uv',uv,2]])geom.setAttribute(key,new T.Float32BufferAttribute(data,num));
 const glass=new T.ShaderMaterial({
  uniforms:{mirror:{value:target.texture},ts:{value:0},viewOffset:{value:new T.Vector2()}},
  side:T.DoubleSide,
  vertexShader:`
    uniform float ts;attribute vec3 center,randomness,edge;
    varying vec2 tc;varying vec3 bc; varying float p,glint,cracks;
    mat2 spin(float ang){return mat2(cos(ang),sin(ang),-sin(ang),cos(ang));}
    void main(){
      vec3 piece=position;
      float d=length(center.xy);
      float start=d*.13+randomness.x*.5;
      float time=max(0.,ts-start);
      p=clamp(time/4.2,0.,1.);
      float r=pow(p,1.5);
      float a=(randomness.x-.5)*r*14.,b=(randomness.z-.5)*r*17.;
      piece.xz=spin(a)*piece.xz; piece.yz=spin(b)*piece.yz;
      piece.xy=spin(r*6.*(randomness.y-.5))*piece.xy;
      vec3 loc=center;
      loc.xy+=normalize(center.xy+vec2(.0001))*r*(5.+24.*randomness.y);
      loc.z+=r*(randomness.z*35.-16.);
      loc.y-=time*time*.45;
      tc=uv+vec2(sin(b),sin(a))*.27;
      glint=abs(cos(a)*cos(b));
      bc=edge;cracks=smoothstep(-.9,.6,ts-start);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(piece+loc,1.);
    }`,
  fragmentShader:`
    varying vec2 tc;varying vec3 bc;varying float p,glint,cracks;
    uniform sampler2D mirror;
    uniform vec2 viewOffset;
    void main(){
      vec2 t=tc+viewOffset;
      vec3 col=texture2D(mirror,clamp(t,.002,.998)).rgb;
      col=pow(max(col,vec3(.0)),vec3(.4545));
      col=col*vec3(.85,.96,1.06)+vec3(.017,.051,.073);
      col=mix(col,vec3(1.,.91,.59),pow(1.-glint,3.)*.84);
      float line=min(bc.x,min(bc.y,bc.z));
      col+=vec3(1.,.94,.8)*(1.-smoothstep(0.,max(.005,fwidth(line)*1.68),line))*cracks;
      col+=vec3(.4,.43,.44)*pow(clamp(2.*length(tc-.5),0.,1.),9.)*(1.-p);
      gl_FragColor=vec4(col,1.);
    }`
 });
 const m=new T.Mesh(geom,glass);m.position.set(C,Y,Z+.02);m.frustumCulled=false;pane.add(m);
 return (t,camera)=>{
   group.visible=t>=0;
   pane.visible=t>=0&&t<11;
   if(!group.visible)return;
   for(let j=0;j<gates.length;j++){
     const gate=gates[j];
     let q=ease((t-1.55-j*.133)/2.72);
     gate.rotation.z=t*.12+.26*j;
     gate.rotation.x=.08*Math.sin(t*.7+j*.48)*q;
     gate.rotation.y=(j===0?.81*(1-ease(t/3.6)):.16*Math.cos(t*.78+j*.67)*q);
     gate.position.x=.8*q*Math.sin(t*.39+j*.53);
     gate.position.y=Y+q*1.8*Math.sin(t*.57+j*.65);
     gate.scale.setScalar(j===0?1:Math.max(.001,q)*(1-.03*j));
     if(j===0){m.rotation.y=gate.rotation.y;m.position.x=gate.position.x;m.position.y=gate.position.y}
   }
   if(pane.visible){
     pane.visible=false;group.visible=false;
     if(t<=7.4||!target.userDataReady||target.userDataReady<7.399){
       alt.position.set(10+camera.position.x*.49,23,43);
       alt.lookAt(2,26,-7);alt.rotateZ(Math.PI+.14*Math.min(t,7.4));
       renderer.setRenderTarget(target);renderer.render(scene,alt);renderer.setRenderTarget(null);
       target.userDataReady=Math.max(.001,Math.min(7.4,t));
     }
     glass.uniforms.viewOffset.value.set(camera.position.x*.004,(camera.position.y-Y)*.004);
     glass.uniforms.ts.value=t-4.42;
     group.visible=true;pane.visible=true;
   }
 }
}
