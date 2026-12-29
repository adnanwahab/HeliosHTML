import * as T from './vendor/three.module.min.js';

// Tile atlas for the window bays, masonry, copper, clocks and roofs.
function paint() {
  const sheet=document.createElement('canvas'), c=sheet.getContext('2d');
  sheet.width=sheet.height=1024;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const line=(x,y,u,v,color,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()};
  for(let i=0;i<16;i++){
    c.save(); c.translate((i%4)*256,Math.floor(i/4)*256);
    rect(0,0,256,256,'white');
    if(i>=1&&i<=8){
      const arch=i===4||i===6, open=i===2||i===5, lit=i===3||i===6||i===8;
      const w=i>6?181:i===5?86:113,x=(256-w)/2;
      let g=c.createLinearGradient(0,0,0,256);
      g.addColorStop(0,'#898891');g.addColorStop(.13,'#ece2d8');g.addColorStop(.6,'#fffbef');g.addColorStop(1,'#eee5de');rect(0,0,256,256,g);
      for(let j=0;j<256;j+=34){rect(0,j,256,2,'#74544822');rect(0,j+2,256,1,'#ffffff66')}
      rect(x-8,52,w+18,154,'#00000055');rect(x-12,48,w+22,155,'#fff7e8');
      rect(x-3,44,w+6,153,'#574a4b');
      if(arch){c.beginPath();c.arc(128,86,w/2,Math.PI,Math.PI*2);c.fillStyle='#433e40';c.fill();c.lineWidth=10;c.strokeStyle='white';c.stroke()}
      const gy=arch?86:52;g=c.createLinearGradient(x,gy,x+60,192);
      g.addColorStop(0,lit?'#ffdb90':'#1d3547');g.addColorStop(.6,lit?'#fff3b0':'#576572');g.addColorStop(.62,lit?'#ffce8d':'#344858');g.addColorStop(1,lit?'#f88b55':'#253743');
      rect(x+4,gy,w-8,195-gy,g);
      if(i>6){for(let j=x+4;j<x+w;j+=w/4)rect(j,gy,5,200-gy,'#bbb4ac')}
      rect(125,gy,6,200-gy,'#d1c7b6');rect(x,gy+37,w,6,'#a99586');
      rect(x,gy,w,8,'#00000066');rect(x,gy,9,200-gy,'#0000004a');
      rect(x-18,202,w+37,13,'#513e3e66');rect(x-20,195,w+38,11,'#fffdf4');
      if(open){for(const dx of [x-42,x+w+4]){rect(dx,49,36,147,'#374546');for(let j=60;j<192;j+=10)rect(dx+1,j,35,4,'#627169')}}
      if(i===3||i===2||i===7||i===4){
        rect(15,211,226,11,'#433c3a88');rect(11,205,234,8,'#fffbf2');
        for(let j=20;j<246;j+=14)rect(j,158,4,51,'#222d33');
        rect(18,153,222,6,'#1d2629');rect(18,169,222,3,'#252e34');
      }
      if(i===1||i===5||i===6){rect(0,244,256,7,'#686667');rect(0,237,256,8,'#fffdf8')}
    }
    if(i===9 || i===10){
      for(let j=0;j<256;j+=32){rect(0,j,256,6,'#422c3244');for(let k=-32;k<256;k+=32){const off=i===10?0:(j/32%2)*16;rect(k+off,j,5,32,'#27283a22');rect(k+off+4,j,4,32,'#0000000a')}}
    }
    if(i===11){
      rect(0,0,256,256,'#e6eee9');rect(0,0,256,8,'#41505a');rect(0,40,256,3,'#516770');rect(0,224,256,6,'#42515b');
      for(let k=0;k<256;k+=32){rect(k,44,29,164,'#253844');rect(k,63,26,81,k%96?'#576a70':'#fecc91');rect(k,146,26,60,'#122939')}
    }
    if(i===12){
      rect(0,0,256,256,'#3d4e55');c.beginPath(); c.arc(128,128,113,0,Math.PI*2); c.fillStyle='#fff0b5'; c.fill();c.lineWidth=9;c.strokeStyle='#b68944';c.stroke();
      for(let j=0;j<12;j++){let a=j*Math.PI/6;line(128+Math.cos(a)*83,128+Math.sin(a)*83,128+Math.cos(a)*101,128+Math.sin(a)*101,'#302d30',7)}
      line(128,128,71,99,'#341e20',11);line(128,128,158,51,'#341e20',7)
    }
    if(i===13){rect(0,0,256,256,'#344652');rect(0,0,256,10,'#111f27');rect(0,245,256,11,'#111e22');for(let j=0;j<256;j+=32)rect(j,10,4,235,'#938574')}
    if(i===14){rect(0,0,256,256,'#959393');for(let j of [13,239])rect(0,j,256,4,'#e9e8d5');rect(65,126,120,5,'#ffffff')}
    if(i===15){
      for(let j=0;j<256;j+=32)for(let k=-32;k<256;k+=64){
        const off=j%64?32:0;
        rect(k+off,j,64,32,'#d9d4c9');rect(k+off+1,j+1,62,30,'#f8f1e6');
      }
    }
    if(i!==12)for(let j=0;j<2200;j++)rect(Math.random()*256,Math.random()*256,Math.random()*3,Math.random()*6,'#1612110c');
    c.restore()
  }
  const map=new T.CanvasTexture(sheet);map.flipY=false;map.anisotropy=2;
  return map;
}
export function createCity(scene,bend){
  let seed=80269;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const range=(l,h)=>l+random()*(h-l),pick=a=>a[Math.floor(random()*a.length)],pi=Math.PI;
  const pos=[],tex=[],col=[],nor=[],anchor=[],elem=[];
  let pivot=0;
  const tint={};
  function rgb(hex){return tint[hex]??(tint[hex]=[(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255])}
  function face(A,B,C,D,color,style=0,u=1,v=1,ao=1,ao2=1){
    const n=pos.length/3,p=B[0]-A[0],q=B[1]-A[1],r=B[2]-A[2],s=C[0]-A[0],t=C[1]-A[1],h=C[2]-A[2];
    const nx=q*h-r*t,ny=r*s-p*h,nz=p*t-q*s,im=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1),clr=rgb(color);
    const record=(P,f)=>{pos.push(...P);nor.push(nx*im,ny*im,nz*im);col.push(clr[0]*f,clr[1]*f,clr[2]*f);anchor.push(pivot)};
    record(A,ao);record(B,ao);record(C,ao2);
    tex.push(0,v,style,u,v,style,u,0,style);
    elem.push(n,n+1,n+2);
    if(D){record(D,ao2);tex.push(0,0,style);elem.push(n,n+2,n+3)}
  }
  function box(x,y,z,w,h,d,color,style=0,u=1,v=1,ao=1,tw=w,td=d,roof=color){
    const a=x-w/2,b=x+w/2,j=z-d/2,k=z+d/2,l=y+h;
    const A=[a,y,k],B=[b,y,k],C=[b,y,j],D=[a,y,j],E=[x-tw/2,l,z+td/2],F=[x+tw/2,l,z+td/2],G=[x+tw/2,l,z-td/2],H=[x-tw/2,l,z-td/2];
    const side=style===12?1:style;
    face(A,B,F,E,color,style,u,v,ao);
    face(B,C,G,F,color,side,Math.max(1,Math.round(d*u/w)),v,ao);
    face(C,D,H,G,color,style,u,v,ao);
    face(D,A,E,H,color,side,Math.max(1,Math.round(d*u/w)),v,ao);
    if(td*tw>.001)face(E,F,G,H,style==13?0x5e707a:roof,style>=14?style:0,style===15?2:1,style===15?d/4:1,1);
    if(d>.4&&w>.4)face(D,C,B,A,color,0,1,1,.58,.58);
  }
  function lathe(x,y,z,start,end,h,n,color,style=0){
    let prev,lo;
    for(let i=0;i<=n;i++){
      let a=2*pi*i/n,l=[x+Math.sin(a)*start,y,z+Math.cos(a)*start],p=[x+Math.sin(a)*end,y+h,z+Math.cos(a)*end];
      if(i)face(lo,l,p,end>.008?prev:null,color,style,1,1,.8);prev=p;lo=l
    }
  }
  const copper=0x458080,gold=0xe7ad55,stone=0xf8e1ba,night=0x283b47;
  function spire(x,y,z,k,clock=false) {
    const block=(base,w,h,c,style=0,u=1,v=1,tw=w)=>box(x,y+base*k,z,w*k,h*k,w*k,c,style,u,v,.77,tw*k,tw*k);
    block(0,4.6,10,stone,1,3,4);block(9.75,4.95,.55,gold);block(10.3,4.1,3.8,stone,clock?12:4,clock?1:3);
    block(14.1,4.9,.43,stone);block(14.53,4.6,.36,night);block(14.89,4.3,3.9,stone,13,3);
    block(18.79,4.87,.38,gold);block(19.17,5.01,2.9,copper,10,2,1,2.3);block(22.07,2.5,.33,gold);
    const cone=(base,w,w2,h,c)=>lathe(x,y+base*k,z,w*k,w2*k,h*k,10,c);
    cone(22.4,1.08,1.06,1.5,stone);cone(23.9,1.46,.64,1.7,copper);cone(25.6,.64,.15,3.35,copper);cone(28.95,.11,.08,1.52,gold);cone(30.47,.3,0,.84,gold)
  }
  function dome(x,y,z,k){
    let height=y;
    const add=(r,R,h,c,tex=0)=>{lathe(x,height,z,r*k,R*k,h*k,16,c,tex);height+=h*k};
    add(3.85,3.85,3.1,stone,4);add(4.05,4.05,.37,gold);
    for(let j=0;j<6;j++)add(4*Math.cos(j*.235),4*Math.cos((j+1)*.235),4.7*(Math.sin((j+1)*.235)-Math.sin(j*.235)),copper);
    add(.8,.74,1.25,stone,6);add(.9,.15,1.4,gold);add(.09,.01,1.9,gold)
  }
  const facades=[0xf4e1c3,0xfce5be,0xd5c3aa,0xefce9c,0xebbb8b,0xf8edd7,0xd39a77,0xd17b57,0xffdc9b,0xcead94,0xe7dfc7,0xa1b8ae];
  const roofs=[0x374f5d,0x435864,0x54707d,0x3f5865,0xb55136,0xbc6947,0x466e70,0x2e4355,0x597374];
  function house(x,y,z,w,h,d,detail){
    const color=pick(facades),roof=pick(roofs),style=pick([1,1,1,2,2,3,4,4,5,5,6,7,7,8,11]),floors=Math.max(1,Math.round(h/2.5)),bays=Math.max(2,Math.round(w/1.6));
    box(x,y,z,w,h,d,color,style,bays,floors,.45);
    const top=y+h;
    box(x,top-.11,z,w+.38,.31,d+.38,stone);
    let pitched=random()<.91;
    if(pitched){
      let rh=Math.min(w*.57,range(1.1,2.8));
      box(x,top+.2,z,w+.42,rh,d+.42,roof,9,bays*.64,1,.66,w*.73,.28);
      if(detail){
        box(x,top+rh+.11,z,w*.76,.16,.38,roof);
        for(let i=0;i<(w>5?2:1);i++){
          let dx=x+(i===0?-.29:.29)*w;
          box(dx,top,z-.54,.47,rh+.7,.76,0x9c7664);
          box(dx,top+rh+.64,z-.54,.6,.24,.87,stone)
        }
        if(w>4.3&&rh>1.49)for(let i=-1;i<=1;i++){
          let dx=x+i*w*.27;
          box(dx,top+.2,z+d*.36,.95,1.15,d*.24,stone,5);
          box(dx,top+1.35,z+d*.36,1.21,.48,d*.29,roof,0,1,1,.67,.24,d*.24)
        }
      }
    }else{
      box(x,top+.2,z,w,.28,d,roof);
      box(x-.11*w,top+.48,z-.11*d,w*.52,range(.7,1.7),d*.57,color,13);
      if(detail)box(x+w*.34,top+.48,z+d*.28,.1,range(1.6,4.5),.1,night)
    }
    if(detail){
      box(x,y+.2,z,w+.07,.35,d+.07,0x817566);
      if(h>6)box(x,y+h/floors,z,w+.22,.19,d+.22,stone);
      if(random()<.35&&h>5)box(x,y+h/floors-.69,z+d*.5+.46,w*.85,.68,1.13,pick([0xc94f39,0x437d77,0xf6bd65]),0,1,1,.78,w*.85,.11);
      if(h>7&&random()<.44)for(let j=2;j<floors;j++)box(x,y+h*j/floors+.22,z+d*.5+.17,w*.86,.16,.65,stone)
    }
  }
  // Foliage uses uneven individual crowns. The same local gravity applies to trees and buildings.
  const foliage=[0x9d4325,0xb14417,0xc04b1c,0xd66b18,0xe99120,0xc88c2b,0x9a8526,0x244d42,0x2a5748,0x416653,0x6c712e];
  const crown=new T.IcosahedronGeometry(1,0).attributes.position;
  function tree(x,y,z,scale,detail){
    const c=pick(foliage),h=scale*range(2.4,4.2);
    const trunk=h*.46;
    box(x,y,z,.16*scale,trunk,.16*scale,0x563e2f);
    if(random()<.2){lathe(x,y+trunk*.32,z,h*.2,.03,h*1.22,7,0x365948);return}
    const radius=scale*range(.82,1.55);
    for(let j=0;j<(detail?5:1);j++){
      const r=radius*(j===0?1:range(.42,.76)),xx=x+(j===0?0:range(-.84,.84)*radius),zz=z+(j===0?0:range(-.81,.81)*radius);
      let yy=y+trunk+.5*r+(j===0?.16:range(-.35,.98))*radius;
      const p=i=>[xx+r*crown.getX(i),yy+r*crown.getY(i)*1.21,zz+r*crown.getZ(i)];
      for(let i=0;i<crown.count;i+=3){
        const l=range(.83,1.15)*(j===0?1:.97);
        face(p(i),p(i+1),p(i+2),null,c,0,1,1,l,l)
      }
    }
  }
  // The lagoon is in the middle. Two waterfronts follow the curve.
  for(let i=-13;i<=33;i++){
    const X=i*6+2;pivot=X;
    const curved=X>8&&X<125;
    const inland=X<-11||X>14;
    if(!inland) continue;
    const edge=X<0?range(10,24):X<18?9:X>113?range(9,22):range(8,16);
    const base=(X<-30?1.2:0);
    const stretch=curved?5.53:6.15;
    const back=X>105?55:94;box(X,-4,-back*.5+edge*.5,6.5,4+base,back+edge,0x625958,10,1,2,.52);
    box(X,base,-back*.5+edge*.5,6.28,.33,back+edge,0xd7bf94,15);
    box(X,base+.33,edge-.22,6.31,.42,.52,0xe9d6bc);
    if(X<0||X>17){
      box(X,.34+base,5.45,6.3,.08,4.38,0x8e9ba2,14,1,1);
      box(X,.34+base,-5.5,6.3,.08,4.38,0x8e9ba2,14,1,1);
    }
    const y=.35+base;
    for(let j=0;j<(X>105?5:8);j++){
      let z=-11.8-j*9.5+range(-.64,.64);
      const detailed=j<=3&&(X>-62&&X<191);
      let h=(range(4.2,12.9)+Math.min(j,4)*.76)*(curved?.80:1);
      if(j>3&&random()<.13)h*=1.3;
      const x=X+range(-.26,.26),w=stretch*range(.79,.99),d=range(5.8,8.1);
      if(X===-22&&j===1){spire(X,y,z,1.09,true);continue}
      if((X===-22||X===-16||X===-28)&&j===0)h=Math.min(h,6.1);
      if(X===-28&&j===1||X===50&&j===1||X===158&&j===2||X===-46&&j===3){
        box(X,y,z,6.3,9.4,8.5,stone,4,4,3,.5);dome(X,y+9.4,z,.99);continue
      }
      if(j>0&&random()<.033){spire(X,y,z,curved?.59:range(.57,.98),true);continue}
      house(x,y,z,w,h,d,detailed);
      if(j<3&&random()<.61)tree(X+2.32,y,z+4.17,range(.77,1.26),j===0)
    }
    if(edge>14&&X!==-16)house(X,y,11.5,stretch*.84,range(3.1,9),5.2,true);
    if(X>18||X<0)for(let j=0;j<4;j++)tree(X+range(-2.3,2.3),y,edge-range(.8,2.1),range(.86,1.4),true);
    for(let j=0;j<2;j++)tree(X+range(-2.4,2.4),y,-7.75,range(.86,1.52),true);
    if(X<-18||X>20)tree(X+range(-2,2),y,7.64,range(.72,1.27),true);
    for(let lane of [-1,1])if(random()<.73){
      const dx=range(-1.2,1.2),dz=lane*5.44+range(-1.05,1.05);
      const paint=pick([0xd16a3d,0xa3acb1,0xede2ca,0xb94528,0xf8d69b,0x4c788f,0x254c60]);
      box(X+dx,y+.17,dz,2.25,.48,1.14,paint);
      box(X+dx,y+.65,dz,1.42,.44,1.04,night,0,1,1,1,1.1,.97,paint);
      for(let l of [-1,1])box(X+dx+l*.74,y+.07,dz,.4,.32,1.17,night)
    }
    if(X>20||X<0)for(const z of [-3.02,3.02]){
      box(X,y,z,.074,3.05,.074,night);
      box(X,y+3,z,.33,.55,.33,0xffcc78,0,1,1,1,.43,.43);
      box(X,y+3.55,z,.54,.32,.54,night,0,1,1,1,.01,.01);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,n] of [['position',pos,3],['normal',nor,3],['tile',tex,3],['tint',col,3],['anchor',anchor,1]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
  geo.setIndex(elem);
  const mat=new T.ShaderMaterial({
    uniforms:{bend,atlas:{value:paint()}},
    vertexShader:`
      attribute vec3 tile,tint;
      attribute float anchor;
      uniform float bend;
      varying vec3 vtex,base,light;
      varying float fog,shine;
      void main(){
        // Same chord and tangent as the train's warp() in world.js.
        float d=max(0.,anchor-8.),arc=min(d,116.238928);
        float halfAngle=arc*bend/74.;
        vec2 dir=vec2(cos(halfAngle),sin(halfAngle));
        float chord=halfAngle>0.?arc*dir.y/halfAngle:arc;
        vec2 axis=vec2(1.-2.*dir.y*dir.y,2.*dir.x*dir.y);
        vec2 up=vec2(-axis.y,axis.x);
        vec3 p=position, n=normal;
        vec2 path=vec2(min(anchor,8.),0.)+dir*chord+axis*(d-arc);
        p.xy=path+axis*(position.x-anchor)+up*position.y;
        n.xy=n.x*axis+n.y*up;
        vec3 rel=p-cameraPosition;
        vec3 sun=normalize(vec3(-.92,.44,.13));
        float lamp=max(0.,dot(n,sun));
        float sky=normal.y*.3+.7;
        float ao=mix(.49,1.,smoothstep(-1.,12.,position.y));
        float fill=clamp((dot(n,vec3(.48,.46,.58))+.05)*.56,0.,.55);
        vec3 ambient=vec3(.246,.353,.50)+vec3(.38,.33,.25)*fill;
        light=(ambient*(.76+.39*sky)+vec3(1.07,.69,.37)*lamp)*ao;
        light+=vec3(.30,.21,.08)*max(0.,normal.y)*ao;
        base=tint;
        shine=(.42+lamp*.62)*ao;
        fog=1.-exp(-pow(max(0.,length(rel)-21.)*.0096,2.21));
        vtex=tile;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec3 vtex,base,light;
      varying float fog,shine;
      void main(){
        vec2 uv=vec2(mod(vtex.z+.001,4.),floor((vtex.z+.001)/4.));
        vec3 tx=textureGrad(atlas,(floor(uv)+fract(vtex.xy)*.98+.01)*.25,dFdx(vtex.xy)*.245,dFdy(vtex.xy)*.245).rgb;
        vec3 color=base*tx*light;
        float glass=smoothstep(.24,.52,tx.r-tx.b)*step(.91,tx.r);
        color+=glass*vec3(1.,.60,.15)*(.86-shine*.36);
        vec3 haze=mix(vec3(.39,.59,.72),vec3(1.,.81,.63),fog*fog);
        color=mix(color,haze,fog*.94);
        color=mix(vec3(dot(color,vec3(.299,.587,.114))),color,1.16);
        color+=vec3(.095,.044,.01)*fog;
        gl_FragColor=vec4(color,1.);
      }`
  });
  const city=new T.Mesh(geo,mat);
  city.frustumCulled=false;scene.add(city);
  return city;
}
