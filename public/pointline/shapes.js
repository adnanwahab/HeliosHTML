// One scan in local object coordinates, +x forward, +z up.
// Each return is [x, y, z, reflectivity]. No mutable global state.
function makeShape(type, L, W, H, seed = 1) {
  const dims = {
    Car:[4.5,1.91,1.56], Truck:[7.8,2.54,3.25],
    Pedestrian:[.78,.72,1.8], Cyclist:[1.95,.7,1.84]
  }[type];
  if (!dims) return new Float32Array();
  const [l,w,h] = dims, d = [], tau = Math.PI*2, sides = [-1,1];
  let state = Math.imul(seed|0, 2654435761) >>> 0;
  const rand = () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296);
  const noisy = n => (rand() - .5) * n;
  const clip = (v,lo,hi) => Math.max(lo, Math.min(hi,v));
  function put(x,y,z,r=.56,keep=.94) {
    if (rand() > keep) return;
    d.push(
      L * clip((x+noisy(.022))/l,-.49999,.49999),
      W * clip((y+noisy(.022))/w,-.49999,.49999),
      H * clip((z+noisy(.014))/h,0,.99999),
      clip(r+noisy(.28),.08,1)
    );
  }
  function edge(a,b,n,r=.84,keep=.95) {
    for (let i=0;i<=n;i++) {
      const t = (i+noisy(.24))/n;
      put(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t, r,keep);
    }
  }
  function ring(x,y,z,r,n,shine=.64,start=0,arc=tau) {
    for(let i=0;i<n;i++) {
      const a=start+arc*(i+noisy(.2))/n;
      put(x+r*Math.cos(a), y, z+r*Math.sin(a), shine);
    }
  }
  function wheel(x,y,R) {
    const s=Math.sign(y);
    ring(x,y,R,R,40,.33);
    ring(x,y+s*.013,R,R*.9,34,.28);
    ring(x,y+s*.02,R,R*.68,27,.72);
    ring(x,y+s*.025,R,R*.26,12,.6);
    for(let i=0;i<7;i++){
      const a=tau*i/7;
      edge([x,y+s*.022,R],[x+R*.67*Math.cos(a),y+s*.022,R+R*.67*Math.sin(a)],3,.52);
    }
    ring(x,y+s*.011,R,R*1.19,24,.74,0,Math.PI);
  }
  if(type==='Car') {
    const axles=[-1.42,1.39];
    // Rounded rocker panels and quarter panels. Remove wheel arches before adding tires.
    function width(x,z) {
      const end=Math.max(0, Math.abs(x)-1.88)/.37;
      return .902-.24*Math.pow(z-.61,2)-.16*end*end;
    }
    for (let row=0;row<=10;row++) {
      const z=.205+row*.068+noisy(.012);
      const nose=2.25-Math.pow(z-.46,2)*.86, tail=-2.25+Math.pow(z-.56,2)*.42;
      for(const s of sides){
        for(let i=0;i<63;i++){
          const x=tail+(nose-tail)*(i+rand())/63;
          if(axles.some(a=>Math.hypot(x-a,Math.max(0,z-.326))<.38))continue;
          put(x,s*width(x,z),z,(row===1||row===9) ? .78:.51);
        }
        for(let i=-14;i<=14;i++){
          const x=s>0?nose:tail;
          const y=(i+noisy(.5))*width(x,z)/14;
          const lamp=Math.abs(y)>.43&&row>=6&&row<=8;
          const plate=Math.abs(y)<.25&&row>=2&&row<=4;
          put(x-s*.04*y*y,y,z,lamp||plate ? .97:row===2 ? .76:s===1&&row<7 ? .3:.55);
        }
      }
    }
    // Trunk, hood, roof and window seams.
    for (const [xa,xb,za,zb,half,n] of [[-2.2,-1.63,.894,.985,.82,8],[.94,2.11,.96,.868,.83,15],[-.99,.22,1.494,1.485,.677,18]]) {
      for(let i=0;i<=n;i++){
        const t=i/n,x=xa+(xb-xa)*t;
        for(let j=-11;j<=11;j++){
          const y=j/11;
          put(x+noisy(.03),y*half,za*(1-t)+zb*t+.031*Math.sin(t*Math.PI)+.035*(1-y*y),.56);
        }
      }
    }
    for(const s of sides) {
      for (const x of axles) wheel(x,.888*s,.326);
      edge([-1.69,.837*s,.94],[.96,.837*s,.94],42,.84);
      edge([-.99,.677*s,1.5],[.22,.677*s,1.49],19);
      edge([-1.68,.834*s,.95],[-.99,.677*s,1.49],16,.72);
      edge([.22,.677*s,1.49],[.94,.834*s,.95],16,.78);
      edge([-.38,.849*s,.95],[-.42,.678*s,1.5],13,.6);
      edge([-.90,.883*s,.86],[-.74,.886*s,.86],5,.85);
      edge([-.20,.886*s,.86],[-.04,.886*s,.86],5,.85);
      edge([.55,.785*s,1.05],[.64,.95*s,1.08],5,.83);
      edge([.53,.94*s,1.11],[.69,.94*s,1.11],5,.68);
      for(let i=0;i<8;i++){
        const t=i/7, a=-1.68+t*.69,b=.94-.72*t, y=.84-.16*t, z=.95+.54*t;
        edge([a,-y,z],[a,y,z],21,.42,i===0||i===7 ? .85:.16);
        edge([b,-y,z],[b,y,z],21,.42,i===0||i===7 ? .85:.12);
        edge([a,s*y,z],[b,s*y,z],28,.35,.12);
      }
    }
  } else if(type==='Truck') {
    // Box body with riveted panels, conspicuity tape and split rear doors.
    for(const s of sides) {
      for(let r=0;r<=22;r++) {
        const z=.99+r*.102;
        for(let i=0;i<56;i++) {
          const x=-3.89+(i+rand())*5.6/56;
          put(x,s*1.242,z,r===1&&Math.floor(x*2)%2===0 ? .97:r===0||r===22 ? .77:.49,.84);
        }
        for(let i=-9;i<=9;i++) {
          put(s===1?1.71:-3.89,i*.136,z,r%5===0 ? .64:.42,s===1 ? .47:.88);
        }
      }
      for(const x of [-3.89,-2.49,-1.09,.31,1.71])
        edge([x,s*1.255,.98],[x,s*1.255,3.24],20,.68);
      edge([-3.9,s*.205,1.02],[-3.9,s*.205,3.21],22,.74);
      edge([-3.89,s*1.263,.88],[1.7,s*1.263,.88],48,.74);
      edge([-3.84,s*.93,.73],[3.69,s*.93,.73],50,.3);
      edge([-3.84,s*.93,.53],[3.69,s*.93,.53],50,.37);
      for(const x of [-2.33,2.87]) wheel(x,1.116*s,.437);
    }
    for(let i=0;i<48;i++) for(let j=0;j<23;j++)
      put(-3.89+(i+rand())*.116,-1.24+(j+rand())*.108,3.238,j%4===0 ? .65:.48,.85);
    // Forward-control cab, grille and lights.
    for(let i=0;i<22;i++) {
      const z=.29+i*.111, t=clip((z-1.65)/.92,0,1), x=3.895-.35*t, y=1.114-.076*t;
      const glass=i>12&&i<20;
      for(const s of sides){
        for(let a=0;a<=15;a++){
          const gx=1.82+(x-1.82)*(a+rand())/16;
          if(Math.hypot(gx-2.87,Math.max(0,z-.437))<.514) continue;
          put(gx,s*y,z,i===3 ? .78:.55,glass&&a>1&&a<15 ? .08:.93);
        }
      }
      for(let b=-10;b<=10;b++) {
        const lamp=Math.abs(b)>6&&i>2&&i<6;
        put(x-.04*(b/10)**2,b*y/10,z,lamp ? .99:i%2===0 ? .6:.43,glass&&Math.abs(b)<10 ? .13:.96);
      }
    }
    for(let i=0;i<14;i++) edge([1.82+i*.13,-1.04,2.63],[1.82+i*.13,1.04,2.63],16,.54);
    for(const s of sides) {
      edge([3.66,s*1.04,1.93],[3.73,s*1.26,1.93],5);
      edge([3.73,s*1.26,1.84],[3.73,s*1.26,2.32],9);
      edge([-3.86,s*1.12,.65],[-3.86,s*.74,.65],6,.98);
      edge([-3.86,s*1.12,.56],[-3.86,s*.74,.56],6,.96);
    }
  } else {
    // Body parts are stacks of horizontal returns. Tilt the centerline for the gait or riding pose.
    function limb(a,b,rx,ry,n,k,shine=.59,taper=0) {
      for(let i=0;i<n;i++){
        const t=(i+.5)/n, f=1-taper*t;
        for(let j=0;j<k;j++){
          const theta=tau*(j+rand())/k;
          put(a[0]+(b[0]-a[0])*t+rx*f*Math.cos(theta),
              a[1]+(b[1]-a[1])*t+ry*f*Math.sin(theta),
              a[2]+(b[2]-a[2])*t,shine,.91);
        }
      }
    }
    function head(x,z,helmet) {
      for(let i=0;i<8;i++){
        const t=(i+.5)/4-1, r=Math.sqrt(1-t*t);
        for(let j=0;j<9;j++){
          const a=tau*(j+rand())/9;
          put(x+.114*r*Math.cos(a),.102*r*Math.sin(a),z+.144*t,helmet&&i>=4 ? .87:.55);
        }
      }
    }
    if(type==='Pedestrian') {
      head(.038,1.654,false);
      limb([0,0,.79],[.015,0,1.52],.123,.173,14,13,.66,-.13);
      for(const s of sides){
        limb([0,.091*s,.87],[.133*s+.065,.096*s,.47],.086,.077,8,5,.5,.2);
        limb([.133*s+.065,.096*s,.47],[.216*s,.107*s,.063],.068,.061,8,5,.48,.27);
        limb([.216*s+.042,.107*s,.008],[.216*s+.023,.107*s,.112],.119,.069,3,6,.68,.21);
        limb([0,.186*s,1.46],[-.12*s-.045,.232*s,1.17],.064,.068,6,5,.66,.12);
        limb([-.12*s-.045,.232*s,1.17],[-.191*s+.077,.25*s,.9],.053,.06,6,5,.63,.17);
      }
    } else {
      for(const s of sides) {
        const x=.61*s;
        ring(x,0,.352,.35,75,.46);
        ring(x,0,.352,.312,68,.73);
        for(let i=0;i<8;i++){
          const a=tau*i/8;
          edge([x,0,.352],[x+.32*Math.cos(a),0,.352+.32*Math.sin(a)],6,.34,.77);
        }
      }
      const rear=[-.61,0,.352], front=[.61,0,.352], bb=[-.053,0,.323],
        seat=[-.184,0,.874], stem=[.385,0,.839], bar=[.47,0,1.006];
      for(const [a,b] of [[rear,seat],[rear,bb],[seat,bb],[seat,stem],[stem,front],[stem,bb],[stem,bar]]) edge(a,b,20,.76);
      edge([.47,-.295,1.006],[.47,.295,1.006],13);
      head(.327,1.626,true);
      limb([-.169,0,.932],[.215,0,1.463],.148,.187,14,13,.62);
      for(const s of sides){
        const pedal=[-.053+s*.084,.132*s,.323+s*.138], knee=[.141+.116*s,.137*s,.691+s*.14];
        limb([-.17,.099*s,.95],knee,.112,.081,8,6,.55,.32);
        limb(knee,pedal,.07,.062,7,5,.56,.22);
        edge(pedal,[pedal[0]+.14,pedal[1],pedal[2]],6,.75);
        limb([.2,.171*s,1.435],[.31,.256*s,1.205],.053,.06,6,5,.69);
        limb([.31,.256*s,1.205],[.47,.262*s,1.009],.048,.053,6,5,.64);
      }
    }
  }
  return new Float32Array(d);
}
