// Original stylized LED-poi paths. These are visual studies, not instruction
// for physical performance or simulations of tether dynamics/collision safety.
export const POI_PATTERNS=Object.freeze(['butterfly','weave','split']);
const TAU=Math.PI*2;
export function wrapPhase(degrees){return ((degrees%360)+360)%360;}
export function poiPose(pattern,cycles,phaseDegrees=0){
  if(!POI_PATTERNS.includes(pattern)||!Number.isFinite(cycles)||!Number.isFinite(phaseDegrees))throw Error('Choose a valid poi pattern, time, and phase.');
  const phase=wrapPhase(phaseDegrees)*Math.PI/180,theta=cycles*TAU,hands=[[-.43,.12,0],[.43,.12,0]];
  const heads=hands.map((hand,index)=>{
    const offset=index?phase:0;
    if(pattern==='butterfly'){const angle=(index?-theta:theta)+offset;return [hand[0]+.87*Math.cos(angle),hand[1]+.87*Math.sin(angle),.18*Math.sin(angle*2)];}
    if(pattern==='weave'){const angle=theta+(index?Math.PI:0)+offset;return [1.1*Math.sin(angle),.14+.77*Math.cos(angle*2),.68*Math.cos(angle)];}
    const angle=theta+(index?Math.PI:0)+offset;return [hand[0]+.9*Math.cos(angle),hand[1]+.9*Math.sin(angle),.55*Math.sin(angle+(index?.6:-.6))];
  });
  return {hands,heads};
}
export function projectPoiPoint(point,{yaw=.45,pitch=.2,distance=5.3,aspect=1}={}){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x=cy*point[0]+sy*point[2],z=-sy*point[0]+cy*point[2],y=cp*point[1]-sp*z,depth=distance+sp*point[1]+cp*z;
  if(depth<=.1)return null;return [x*2.1/aspect/depth,y*2.1/depth,depth];
}
