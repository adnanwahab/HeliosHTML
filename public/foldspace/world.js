import * as T from './vendor/three.module.min.js';
import {createCity} from './city.js';
import {createRail} from './rail.js';

const clamp=x=>Math.max(0, Math.min(1,x));
export const ease=x=>(x=clamp(x),x*x*(3-2*x));
const bend={value:1}, clock={value:0};
// Match the city shader. A chord avoids subtracting nearly equal radii as the city flattens.
export function warp(x,y,z,fold=bend.value){
  if(x<=8||fold===0)return {x,y,z,a:0};
  const d=x-8,arc=Math.min(37*Math.PI,d),a=arc*fold/37;
  const u=Math.cos(a*.5),v=Math.sin(a*.5),s=2*u*v,c=1-2*v*v;
  const chord=arc*v/(a*.5);
  return {x:8+chord*u+c*(d-arc)-s*y,y:chord*v+s*(d-arc)+c*y,z,a};
}
const skyFunction=`
  uniform sampler2D panorama;
  vec3 sky(vec3 v) {
    float angle=atan(v.x,-v.z);
    vec2 uv=vec2(.497+(angle+.026)/3.06,.049+asin(clamp(v.y,-1.,1.))/.994);
    uv.x=1.-abs(mod(uv.x,2.)-1.);
    vec3 s=texture2D(panorama,uv).rgb;
    return mix(s,vec3(1.,.76,.54),1.-smoothstep(-.18,.01,v.y));
  }`;
export async function world(scene,renderer){
  scene.fog=new T.FogExp2(0xafbbc1,.0078);
  const hemi=new T.HemisphereLight(0xfff0de,0x9ec2df,1.67);scene.add(hemi);
  const sun=new T.DirectionalLight(0xffdbaf,2.2);sun.position.set(-25,21,9);scene.add(sun);
  const rim=new T.DirectionalLight(0xffb661,2.2);rim.position.set(3,18,-15);scene.add(rim);
  const panorama={value:await new T.TextureLoader().loadAsync('./sky.png')};
  const sky=new T.Mesh(new T.SphereGeometry(500,44,26),new T.ShaderMaterial({
    uniforms:{panorama},side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+dir,1.);}`,
    fragmentShader:skyFunction+`varying vec3 dir;void main(){gl_FragColor=vec4(sky(normalize(dir)),1.);}`
  }));
  sky.frustumCulled=false;sky.renderOrder=95;scene.add(sky);
  createCity(scene,bend);
  let rail=createRail(scene,warp);
  const geom=new T.PlaneGeometry(480,420);
  const sea=new T.Mesh(geom,new T.ShaderMaterial({
    uniforms:{panorama,clock},vertexShader:`
    varying vec3 w;
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
    fragmentShader:skyFunction+`
    varying vec3 w;
    uniform float clock;
    float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 p){
      vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    void main(){
      vec3 dir=normalize(w-cameraPosition);
      vec2 p=w.xz;
      float t=clock*.51;
      float waves=(noise(p*vec2(1.2,6.7)+t)-.5)*.11+(noise(p*vec2(.51,3.34)-t)-.5)*.16;
      float waves2=noise(p*vec2(.21,1.7)-t*.7);
      vec3 reflec=normalize(vec3(dir.x+waves*.7,-dir.y+waves*1.8+.05*(waves2-.5),dir.z));
      vec3 s=sky(reflec);
      vec3 deep=mix(vec3(.035,.24,.31),vec3(.25,.57,.59),waves2+.03);
      float shadow=smoothstep(-4.,-.6,w.z)*(1.-smoothstep(0.,4.,w.z));
      float spec=length(reflec-vec3(-.034,.088,-.995));
      vec3 c=mix(deep,s,.2+.61*pow(1.-abs(dir.y),3.));
      c+=vec3(1.,.64,.25)*(.88*exp(-16.*spec)+.8*exp(-52.*spec))*(1.-shadow);
      float pierX=abs(mod(w.x+18.+6.6667+waves*3.,13.3333)-6.6667);
      float pier=1.-smoothstep(.7,1.22,pierX);
      float pr=pier*(1.-smoothstep(1.,9.5,w.z))*smoothstep(-2.25,.9,w.z);
      c*=1.-shadow*.41;
      c=mix(c,vec3(.16,.26,.29)+.55*waves,pr*.7);
      float foam=1.-smoothstep(.03,.15,abs(max(pierX-1.,abs(w.z)-2.05)+waves));
      c+=foam*(.22+.25*waves2);
      float wharf=smoothstep(7.,17.,abs(w.x+waves*21.))*smoothstep(0.,19.,-w.z);
      c=mix(c,vec3(.09,.27,.32),wharf*.58*(1.-smoothstep(65.,108.,abs(w.z))));
      gl_FragColor=vec4(mix(c,vec3(1.,.76,.54),smoothstep(80.,220.,length(w-cameraPosition))),1.);
    }`
  }));
  sea.renderOrder=80;sea.rotation.x=-Math.PI/2;sea.position.set(0,-.29,-37);scene.add(sea);
  coastline(scene);
  const paperBirds=birds(scene);
  const motes=sparks(scene);
  return (t,fold,head,build)=>{
    bend.value=clamp(fold);
    clock.value=t;
    rail(head,build,t);paperBirds(t);motes(t);
  }
}
function birds(scene){
  const geo=new T.BufferGeometry(),arr=new Float32Array(25*12*3);
  geo.setAttribute('position',new T.BufferAttribute(arr,3));
  const flock=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x2c2527,side:T.DoubleSide}));
  flock.frustumCulled=false;scene.add(flock);
  return t=>{
    for(let i=0;i<25;i++){
      const b=i*.48,k=i%3,s=i%2===0?1:-1;
      let x=((i*4.3+t*(1.6+.12*k))%88)-51,y=17+9*Math.sin(i*44.6)+7*k+1.9*Math.sin(.55*t+i),z=-18+16*Math.cos(i*47)+7*Math.sin(.23*t+i);
      let flap=Math.sin(t*4+i*4.24)*.33+.04;let scale=.47+.43*Math.sin(i*3.75)**2;
      let j=i*36;
      function vert(a,b,c){arr[j++]=x+a*scale;arr[j++]=y+b*scale;arr[j++]=z+c*scale}
      for(const d of [-1,1]){
        vert(.24,0,0);vert(-.25,0,0);vert(.01,.16+flap*.4,d*.44);
        vert(-.13,0,0);vert(.01,.16+flap*.4,d*.44);vert(-.33,flap,d*.92);
      }
    }
    geo.attributes.position.needsUpdate=true
  }
}
function sparks(scene){
 const geo=new T.BufferGeometry(),p=[];
 for(let i=0;i<430;i++)p.push((Math.random()-.5)*100,Math.random()*67,-20+Math.random()*73);
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const pts=new T.Points(geo,new T.ShaderMaterial({
   uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float clock;varying float lum;void main(){
     vec3 p=position+vec3(2.*cos(clock*.42+position.z)+clock*.31,1.6*sin(clock*.48+position.x)-clock*.52,1.);
     p.y=mod(p.y,67.);vec4 v=viewMatrix*vec4(p,1.);
     lum=.24+.36*pow(cos(position.z+clock),2.);
     gl_PointSize=clamp(98./(-v.z),1.,19.);
     gl_Position=projectionMatrix*v;
   }`,
   fragmentShader:`varying float lum;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.78,.45,(1.-smoothstep(.04,.5,r))*lum);}`
 }));scene.add(pts);pts.frustumCulled=false;return ()=>{}
}

function coastline(scene){
  // Three rows of distant hills interrupt the horizon at different depths.
  const a=[],colors=[];
  const tri=(p,q,r,c)=>{a.push(...p,...q,...r);colors.push(...c,...c,...c)};
  for(let k=0;k<3;k++){
    const z=-242+k*37.8;
    function height(x){
      const valley=1.-.82*Math.exp(-((x+6)**2)/1330);
      return 1+(20-k*6+6*Math.cos(x*.081+5*k)+3*Math.sin(x*.23+3*k)+1.4*Math.sin(x*1.42))*valley
    }
    const c=[[1.,.725,.50],[.89,.60,.46],[.715,.505,.445]][k];
    for(let i=-250;i<250;i+=2){
      let b=[i,-1,z],d=[i+2,-1,z],e=[i,height(i),z],f=[i+2,height(i+2),z];
      tri(b,d,e,c);tri(e,d,f,c)
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  scene.add(new T.Mesh(g,new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    vertexShader:`varying vec3 c;void main(){c=mix(vec3(1.,.736,.55),color,smoothstep(-1.,7.,position.y));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`
  })));
}
