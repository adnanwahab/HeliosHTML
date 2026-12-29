'use strict';
const clip=(v,l=0,h=1)=>v<l?l:v>h?h:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=v=>clip(v)*clip(v)*(3-2*clip(v));
const TAU=Math.PI*2;
function seeded(seed){
  return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
}
function surface(w,h,read=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:read});
}
function softSprite(rgb,falloff){
  const c=surface(128,128),g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of falloff) g.addColorStop(p,'rgba('+rgb+','+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);return c.canvas;
}
// Each axis of this tile wraps. Two correlated scales describe billows and
// dense filaments. Sampling in emission time stretches the texture in free fall.
function noiseTile(rand,octaves){
  const a=new Float32Array(1024*1024);
  for(const [sx,sy,amp] of octaves){
    let w=1024/sx,h=1024/sy,n=Float32Array.from({length:w*h},()=>rand()*2-1);
    for(let y=0,i=0;y<1024;y++){
      const r=((y/sy)|0)*w,b=(r+w)%n.length,t=smooth(y%sy/sy);
      for(let x=0;x<1024;x++,i++){
        const u=(x/sx)|0,v=(u+1)%w,f=smooth(x%sx/sx);
        a[i]+=amp*lerp(lerp(n[r+u],n[r+v],f),lerp(n[b+u],n[b+v],f),t);
      }
    }
  }
  return a;
}
class Cascade{
  constructor(){
    let rand=seeded(5308);
    this.start=288;this.pool=793;
    this.drift=noiseTile(rand,[[64,64,.56],[32,32,.36],[16,16,.22],[8,8,.115],[4,4,.065],[2,2,.028],[1,1,.02]]);
    this.foam=noiseTile(rand,[[32,32,.46],[16,16,.35],[8,16,.27],[4,8,.25],[2,4,.17],[1,2,.14],[1,1,.17]]);
    this.noise=Float32Array.from({length:65536},()=>rand());
    this.light=new Uint32Array(4096);
    for(let j=0;j<4096;j++){
      const a=j/460,shade=1-Math.exp(-a*.87);
      this.light[j]=((255*(1-Math.exp(-1.28*a)))<<24)|((199+55*shade)<<16)|((190+62*shade)<<8)|(162+84*shade);
    }
    this.spray=softSprite('231,249,255',[[0,1],[.32,.77],[.6,.35],[1,0]]);
    this.haze=softSprite('205,231,235',[[0,.95],[.34,.65],[.71,.16],[1,0]]);
    this.shade=softSprite('1,12,10',[[0,1],[.5,.88],[.72,.48],[1,0]]);
    this.flow=.65;
    this.history=new Float32Array(512).fill(this.flow);this.lastSample=0;
    this.rowFlow=new Float32Array(560);this.rowTime=new Float32Array(560);
    for(let i=0;i<560;i++)this.rowTime[i]=(Math.sqrt(125*125+2*935*i)-125)/935;
    this.rings=[];
  }
  resize(W){
    this.w=W;this.x0=Math.floor(W*.07);this.width=W-this.x0*2;
    const w=this.width;
    this.fluid=surface(w,542);this.picture=this.fluid.createImageData(w,542);
    this.pixels=new Uint32Array(this.picture.data.buffer);
    this.density=new Float32Array(w*542);
    this.exposure=new Float32Array(w*542);
    this.impact=new Float32Array(w);this.hitY=new Float32Array(w);
    this.hitIndex=new Int16Array(w);this.opening=new Float32Array(w);
    this.swell=new Float32Array(w);this.angle=new Float32Array(w);
    this.poolLine=new Float32Array(w);
    this.cloud=surface(Math.ceil(w/12),47);
    this.sheen=surface(w,73);
    // Individual orifices form an almost continuous curtain. Some places run
    // dry at low pressure. The natural variation is persistent between frames.
    const rand=seeded(10286);
    const slots=[
      [.191,.039,.58],[.234,.038,.94],[.276,.025,.88],
      [.315,.065,1.05],[.378,.048,.64],[.42,.029,1],[.474,.06,1.1],
      [.536,.080,.96],[.598,.033,.89],[.646,.036,1.03],[.692,.046,.68],
      [.735,.052,1],[.779,.026,.72],[.811,.017,.51]
    ];
    for(let i=0;i<w;i++){
      let x=(i+this.x0)/W,channel=0;
      for(const [c,b,v]of slots)channel=Math.max(channel,v*smooth((1-Math.abs(x-c)*2/b)*3.5));
      const d=this.drift[(x*1887&1023)+51200],n=this.foam[(x*3150&1023)+40960];
      this.opening[i]=clip(channel*(.83+.43*d+.35*n+.28*(rand()-.5)),0,1.45);
      this.swell[i]=d;
      this.angle[i]=((x-.5)*.046+.033*d+.009*n+.0018*(rand()-.5))*W;
      this.poolLine[i]=this.pool+this.drift[(i&1023)+120832]*12;
    }
  }
  setRate(f,time,instant=false){
    this.flow=f;
    if(instant){this.history.fill(f);this.lastSample=Math.round(time*120);}
  }
  barriers(items){
    const {width:w,x0,hitY,hitIndex}=this;
    hitY.fill(9999);hitIndex.fill(-1);
    for(const o of items){
      o.inLeft=0;o.inRight=0;o.splash=0;
      o.contacts.length=0;
      const left=o.cx-x0-o.w/2,top=o.base-o.h+(o.lane===1?o.h*.115-6:0);
      for(let x=Math.max(0,Math.ceil(left));x<Math.min(w,left+o.w);x++){
        const h=o.profile[clip(((x-left)*256/o.w)|0,0,255)];
        if(h>=1)continue;
        const y=top+o.h*h;
        if(y<hitY[x]){hitY[x]=y;hitIndex[x]=o.id;}
      }
    }
  }
  // A discretized water sheet, integrated vertically using time of flight.
  // The normal component of each collision is transferred to lateral runoff.
  fall(t,items){
    const {width:w,x0,opening,angle,swell,drift,foam,noise,density,hitY,hitIndex,poolLine,impact,start,history,rowTime,rowFlow}=this;
    const step=Math.round(t*120);
    for(let i=Math.max(this.lastSample+1,step-511);i<=step;i++)history[i&511]=this.flow;
    this.lastSample=step;
    for(let y=0;y<540;y++){
      const frame=step-Math.round(rowTime[y]*120);
      const a=(history[frame&511]+history[(frame-5)&511]+history[(frame-9)&511]+history[(frame-14)&511])*.25;
      rowFlow[y]=a+.11*Math.sqrt(a)*(1-a);
    }
    density.fill(0);impact.fill(0);
    const size=clip(this.w/1450,.59,1.1);
    let seed=t*18721&65535;
    for(let i=2;i<w-2;i++){
      const nozzle=opening[i];
      if(nozzle<.02)continue;
      let x=i,y=0,m=0;
      const wide=angle[i],k=(i*1.24)&1023,k2=(i*2.05+961)&1023;
      const z=1+swell[i]*.18;
      for(;y<530;y++){
        const ft=rowTime[y],f=rowFlow[y],emission=(t-ft)*189,base=Math.floor(emission);
        const r=emission-base;
        let p=((base&1023)<<10)+k;
        const d=lerp(drift[p],drift[(p+1024)&1048575],r);
        p=(((base+222)&1023)<<10)+k2;
        const air=lerp(foam[p],foam[(p+1024)&1048575],r);
        const scatter=ft*(.67+ft)*size;
        // Gravity pulls the sheet apart into ropes and small free droplets.
        const turbulent=(noise[seed++&65535]-.5);
        x=i+wide*ft+(d*23.7+air*3.3+turbulent*4.15)*scatter;
        const ix=x|0;
        if(ix<1||ix>=w-2)break;
        const q=nozzle+air*.45+d*.14;
        m=clip((q-.97+f*1.14)*1.45,0,2.2)*clip(f*8)*z;
        m*=.62+f*.56;
        const worldY=start+y;
        if(worldY>=poolLine[ix]+turbulent*8){
          impact[ix]+=m;break;
        }
        if(worldY>=hitY[ix]){
          const o=items[hitIndex[ix]];
          if(o&&m>0){
            const u=(x+x0-o.cx)/o.w;
            if(u<o.split)o.inLeft+=m;else o.inRight+=m;
            o.splash+=m;
            if(i%2===0)o.contacts.push(x+x0,worldY,m);
          }
          break;
        }
        if(m<=0)continue;
        const weight=m*(.88+.28*turbulent),offs=y*w+ix,b=x-ix;
        density[offs]+=weight*(1-b);density[offs+1]+=weight*b;

      }
    }
    for(const o of items){
      if(o.splash<.1)continue;
      this.runoff(o,-1,o.inLeft,t,items);
      this.runoff(o,1,o.inRight,t,items);
    }
    this.composite(t);
  }
  runoff(o,side,flux,t,items){
    if(flux<.18)return;
    const {density,width:w,x0,start,foam,drift,impact,poolLine,noise,hitY,hitIndex}=this;
    const rand=seeded(399+o.id*173+side*33), f=this.rowFlow[clip(o.base-o.h-start|0,0,529)];
    const fraction=clip(flux/(o.w*.46),0,1.55),plant=o.plant;
    const jets=Math.min(90,Math.ceil(o.w*(plant?.35:.425)));
    const r=o.w*.5;
    let seed=(t*3321)&65535;
    for(let j=0;j<jets;j++){
      const u=rand(),v=rand(),fan=rand(),key=rand()*1024|0;
      const edge=(plant?.28:.36)+u*(plant?.37:.435);
      const ox=o.cx-x0+side*r*edge;
      const oy=o.base-o.h*((plant?.18:.245)+.28*(1-u)+.14*v);
      const y0=Math.max(0,(oy-start)|0);
      const velX=side*r*(.77+2.95*fan+v*.46)*(.62+clip(fraction)*.59);
      const velY=12+v*134;
      const thick=(.14+1.18*rand())*flux/jets*(plant?.69:.72);
      // Falling runoff spreads with depth. The fan narrows as momentum is lost.
      for(let y=y0;y<530;y++){
        const age=(Math.sqrt(velY*velY+2*935*(y-y0))-velY)/935;
        const n=foam[((((t-age)*195)&1023)<<10)+key];
        const x=ox+velX*age/(1+1.7*age)+age*(n*14+6*(noise[seed++&65535]-.5));
        const i=x|0;
        if(i<1||i>=w-2)break;
        const m=thick*clip(1+n*1.8,0,2.35);
        if(y+start>=poolLine[i]+n*11){impact[i]+=m;break;}
        if(hitIndex[i]!==-1&&hitIndex[i]!==o.id&&y+start>=hitY[i]){
          const other=items[hitIndex[i]];
          if(other.base>o.base+40&&m>.1){
            other.splash+=m;
            if(j%2===0)other.contacts.push(x+x0,y+start,m);
          }
          break;
        }
        const a=x-i,b=y*w+i;
        density[b]+=m*(1-a);density[b+1]+=m*a;
      }
    }
  }
  // Approximate the optical depth of the aerated sheet, preserving fine
  // filaments while scattering some light across neighbouring rays.
  composite(t){
    let {width:w,pixels,density:d,light,exposure}=this;
    const shutter=t>this.shotAt && this.flow>0 ? .245 : 0;
    this.shotAt=t;
    for(let i=w,n=w*532;i<n;i++){
      const c=d[i]*.54+.172*(d[i-1]+d[i+1])+.058*(d[i-2]+d[i+2]);
      const e=exposure[i]=c+(exposure[i]-c)*shutter;
      pixels[i]=light[e>=7.45?4095:(e*548)|0];
    }
    this.fluid.putImageData(this.picture,0,0);
    const fog=this.cloud;
    fog.clearRect(0,0,fog.canvas.width,47);
    fog.drawImage(this.fluid.canvas,0,0,fog.canvas.width,47);
  }
  drawCurtain(c){
    let {x0,width:w,start}=this;
    c.globalAlpha=.43;
    c.drawImage(this.cloud.canvas,x0-11,start,w+22,549);
    c.globalAlpha=1;
    c.drawImage(this.fluid.canvas,x0,start);
  }
}
// Spray has a depth component. A shallow viewing angle projects its flight
// onto the pool as a much flatter ellipse than the falling sheets.
class Waterfall extends Cascade{
  constructor(){
    super();
    this.bubble=softSprite('249,255,255',[[0,1],[.56,.88],[.78,.6],[1,0]]);
    let rand=seeded(238);
    this.drops=Array.from({length:5800},()=>({
      offset:rand(),speed:.7+.6*rand(),angle:TAU*rand(),power:rand(),v:rand(),w:rand(),x:rand(),z:rand()
    }));
  }
  resize(w){
    super.resize(w);
    this.poolImage=this.sheen.createImageData(this.width,73);
    this.poolPixels=new Uint32Array(this.poolImage.data.buffer);
    this.strength=new Float32Array(this.width);
    this.contact=new Float32Array(this.width);
  }
  ring(x,y,t){
    this.rings.push({x,y,t});
    if(this.rings.length>14)this.rings.shift();
  }
  poolSurface(c,t){
    const {density:d,drift,foam,strength,contact,width:w,x0,poolPixels:p,impact}=this;
    // Scatter incoming momentum into adjacent surface cells.
    let a=0,b=0;
    for(let i=0;i<w;i++){
      a+=impact[i]-(i>=29?impact[i-29]:0);
      b+=impact[i]-(i>=79?impact[i-79]:0);
      if(i>=14)contact[i-14]=clip(a/34,0,1.6);
      if(i>=39)strength[i-39]=clip(b/76,0,1.5);
    }
    const tick=t*36|0;
    for(let j=0,i=0;j<145;j+=2){
      let y=j-23,a=y/122,n=(t*52-j*2.2|0)&1023;
      let k=clip(.6+a*.63);
      let offset=t*8+j*.5;
      for(let x=0;x<w;x++,i++){
        const u=(x+offset)&1023;
        const f=foam[(n<<10)+u],h=drift[(((tick-4*j)&1023)<<10)+(x&1023)];
        const q=foam[(((j*9-tick)&1023)<<10)+((x+287)&1023)];
        const X=clip(x+f*32+q*11,1,w-2)|0;
        const value=strength[X],high=contact[X];
        const s=clip(1-Math.abs(y-4+21*h+8*f)/38);
        const reflected=d[(clip(503-y-52*q-19*h,300,512)|0)*w+X];
        const shine=clip((h*.38+q*.77+f*.26-.28)*2);
        let milk=clip((high*.55+.59*value)*s*(1+1.24*f+.8*q));
        let alpha=milk+clip(y/22)*(.105*clip(reflected,0,2.2)+.14*value)*clip(1-a)*(1+q)
          +k*shine*(.12+.32*value);
        if(y<0)alpha*=clip(1+y/22);
        p[i]=(clip(alpha*.86)*255<<24)|((223+30*milk)<<16)|((221+31*milk)<<8)|(172+68*milk);
      }
    }
    this.sheen.putImageData(this.poolImage,0,0);c.drawImage(this.sheen.canvas,x0,this.pool-23,w,146);
    for(let i=0;i<w;i+=13){
      const f=contact[i];if(f<.01)continue;
      const x=x0+i;
      c.globalAlpha=clip(.48*f);
      c.drawImage(this.spray,x-46,this.pool-19+this.foam[((t*59&1023)<<10)+(i&1023)]*13,92,38);
    }
    c.globalAlpha=1;
    this.rings=this.rings.filter(r=>t-r.t<1.55);
    c.lineWidth=1.35;
    for(const r of this.rings){
      for(let i=0;i<3;i++){
        const age=t-r.t-i*.145;
        if(age<0)continue;
        const radius=9+142*age;
        c.strokeStyle='rgba(200,254,244,'+clip((1.15-age)*.65)+')';
        c.beginPath();c.ellipse(r.x,r.y,radius,.175*radius,0,0,TAU);c.stroke();
      }
    }
  }
  splashPool(c,t){
    const {width:w,x0,pool,drops,contact,foam}=this;
    const size=clip(this.w/1410,.63,1.1);
    // Backlit clouds rise above the plunge pool.
    for(let j=0;j<260;j++){
      const d=drops[j],i=(d.x*w)|0;
      const flux=contact[i];if(flux<.02)continue;
      const age=(t*d.speed*.44+d.offset)%1;
      const x=x0+i+age*(d.w-.52)*116,y=pool+7-age*(47+64*d.v),
        r=(38+44*d.w+age*84)*size;
      c.globalAlpha=clip(.23*Math.sin(age*Math.PI)*flux);
      c.drawImage(this.haze,x-r,y-r*.81,r*2,r*1.62);
    }
    c.fillStyle='#efffff';
    for(let j=0;j<3400;j++){
      const d=drops[j],i=(d.x*w)|0;
      const flux=contact[i];if(flux<.036)continue;
      const v=60+260*d.v*d.v;
      const duration=2*v/1040;
      const age=((t/duration+d.offset)%1)*duration;
      const dx=age*Math.cos(d.angle)*d.power*224,dz=age*Math.sin(d.angle)*d.power*224;
      const x=x0+i+dx*size,y=pool+dz*.19+age*(520*age-v)*size+(d.z-.46)*18;
      const r=(.46+1.67*d.w)*size;
      c.globalAlpha=clip((.19+.63*d.z)*flux);
      if(j<1050)c.drawImage(this.spray,x-r*4,y-r*3,8*r,6*r);
      else c.fillRect(x,y,r,r*(1+Math.abs(1040*age-v)*.004));
    }
    c.globalAlpha=1;
  }
  splashRock(c,o,t){
    const {drops}=this,points=o.contacts,len=points.length/3;
    if(!len||o.splash<=.02)return;
    const size=clip(o.w/203,.54,1.32),plant=o.plant;
    const level=clip(o.splash/(.49*o.w));
    for(let i=0;i<len;i+=3){
      const x=points[i*3],y=points[3*i+1];
      const r=(plant?15:21)*size;
      c.globalAlpha=clip(.295*points[i*3+2],0,.6);
      c.drawImage(this.spray,x-r,y-r*.55,r*2,r*1.16);
    }
    const n=Math.floor(clip(3*o.splash,50,680));
    for(let j=0;j<n;j++){
      const d=drops[o.id*731+j];
      const k=Math.floor(d.x*len)*3;
      const ox=points[k],oy=points[k+1];
      const s=(ox-o.cx)/o.w;
      const vy=-(46+209*d.v*d.v)*size,vx=(Math.cos(d.angle)*175*d.power+s*206)*size;
      const life=(-2*vy/973+.16)*d.speed;
      const age=(t/life+d.offset)%1;
      const a=age*life;
      const z=d.z+Math.sin(d.angle)*a;
      const x=ox+vx*a,y=oy+(vy+486*a)*a+z*5;
      let radius=(.55+1.3*d.w)*size;
      if(z<.25&&y>oy+12)continue;
      c.globalAlpha=clip((.32+.58*d.power)*(1-age*age)*points[k+2]*level);
      if(j%5===1){
        radius=radius*4+age*9;
        c.globalAlpha*=.36;c.drawImage(this.haze,x-radius,y-radius,radius*2,radius*2);
      }else if(j%3===2){
        c.fillStyle='#edffff';c.fillRect(x,y,radius,radius*(1+Math.abs(vy+973*a)*.004));
      }else c.drawImage(this.bubble,x-radius,y-radius,radius*2,radius*2);
    }
    c.globalAlpha=1;
  }
  draw(c,objects,t){
    this.barriers(objects);
    this.fall(t,objects);
    c.clearRect(0,0,this.w,941);
    this.drawCurtain(c);this.poolSurface(c,t);this.splashPool(c,t);
    const sorted=objects.slice().sort((a,b)=>a.base-b.base);
    for(const o of sorted){
      const x=o.cx,y=o.base,w=o.w,h=o.h;
      c.globalAlpha=.91;
      c.drawImage(this.shade,x-w*.48,y-h*.2,w*.96,h*.255);
      c.globalAlpha=1;
      if(o.lane===1){
        // The pool intersects the base of the rock. Render the submerged
        // fraction at reduced contrast and the exposed part above the meniscus.
        const line=y-6;
        const bottom=line+h*.115;
        c.save();
        c.translate(x,line);
        c.scale(1,-.39);
        c.globalAlpha=.28;
        c.drawImage(o.art,-.5*w,-h*.115,w,h);
        c.restore();
        c.drawImage(o.art,0,0,512,453,x-w*.5,bottom-h,w,h*.885);
        c.globalAlpha=.23;
        c.drawImage(o.art,0,453,512,59,x-w*.5,line,w,h*.09);
        c.globalAlpha=1;
      }else c.drawImage(o.art,x-w*.5,y-h,w,h);
      this.overflow(c,o,t);
      this.splashRock(c,o,t);
      if(o.lane===1){
        const power=clip(o.splash/(.33*w));
        for(let i=0;i<100;i++){
          const d=this.drops[i+o.id*150],u=(d.x-.5)*.93;
          const wave=(t*d.speed+d.offset)%1;
          const q=x+w*u+(u>0?1:-1)*wave*(6+power*20);
          const crest=y-6+wave*(3+4*power)-7*Math.abs(u)+d.z*5;
          c.globalAlpha=(.15+power*.62)*Math.sin(Math.PI*wave)*(.22+.78*d.z);
          c.drawImage(this.spray,q-9,crest-2,6+24*d.v,1.3+d.x*3);
        }
        c.globalAlpha=1;
      }
    }
  }
  overflow(c,o,t){
    const f=clip(o.splash/(o.w*.55),0,1.55),x=o.cx,y=o.base,w=o.w;
    if(f<.015)return;
    const n=o.contacts.length/3;
    // Small amounts of water crest the front face as rivulets and droplets.
    const rand=seeded(8198+o.id*17);
    const start=o.lane===1?y-o.h*.885:y-o.h;
    c.lineCap='round';
    for(let b=0;b<10;b++){
      const side=b%2?1:-1;
      const anchor=(b<4?.13+.57*rand():.64+.345*rand())*side;
      const amount=clip((side>0?o.inRight:o.inLeft)*3.4/w);
      if(amount<.02)continue;
      const k=clip((128+anchor*113)|0,0,255);
      const crest=start+o.h*o.profile[k];
      const base=x+anchor*w*.41;
      const length=Math.max(8,this.pool-crest);
      const runoff=(o.plant?.36:.73)*(.26+.65*rand())*amount;
      const wind=.015+rand()*.065;
      for(let j=0;j<8;j++){
        const phase=rand(),fx=base+rand()*w*.077-w*.035,vel=(rand()-.3)*.059;
        const age=(phase+t*(.95+.26*rand()))%1;
        const p=length*age*age;
        const tail=Math.min(length,p+length*(.028+.31*age)*rand()+1.4);
        const startX=fx+(side*wind+vel)*p+Math.sin((t+phase)*7)*age*3;
        c.lineWidth=(.55+rand()*1.3);
        c.strokeStyle='rgba(228,249,255,'+(runoff*(.08+.46*rand()))+')';
        c.beginPath();c.moveTo(startX,crest+p);c.lineTo(startX+(tail-p)*(side*wind+vel),crest+tail);c.stroke();
      }
    }
    for(let i=0;i<15;i++){
      const d=this.drops[o.id*47+i];
      if(!n)break;
      const k=(d.x*n|0)*3;
      const age=(t*d.speed*1.16+d.offset)%1;
      const r=(16+age*31)*clip(w/185,.6,1.2);
      const x=o.contacts[k]+age*(d.v-.5)*75;
      const y=o.contacts[k+1]+5-age*37;
      c.globalAlpha=clip(f*.38*Math.sin(age*Math.PI));
      c.drawImage(this.haze,x-r,y-r*.66,2*r,r*1.32);
    }
    c.globalAlpha=1;
  }
}
