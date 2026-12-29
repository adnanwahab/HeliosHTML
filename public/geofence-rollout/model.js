// Illustrative month and launch-count milestones. Every site has its own expansion clock.
const clamp=v=>Math.max(0,Math.min(1,v));
const steps=[[0,1],[6,1],[7,2],[15,10],[26,100],[38,1000],[51,5000],[60,10000]];
function debut(i){
  if(i===0)return 0;
  const n=i+1;
  for(let j=2;j<steps.length;j++){
    const [start,a]=steps[j-1], [end,b]=steps[j];
    if(n<=b)return start+(end-start)*Math.log(n/a)/Math.log(b/a);
  }
}
export const launch=Array.from({length:10000},(_,i)=>debut(i));
export function nActive(t){
  let l=0,h=launch.length;
  while(l<h){const m=(l+h)>>1;if(launch[m]<=t+1e-7)l=m+1;else h=m}
  return l
}
export function radius(age){
  if(age<0)return 0;
  if(age<2)return 25+5*age;
  if(age<6)return 35+150*((age-2)/4)**2;
  if(age<12)return 185+615*(age-6)/6;
  return 800
}

export function pilotModel(local, xy){
const aisle=xy(local.mainAisle);
const bearing=Math.atan2(aisle[1][1]-aisle[0][1],aisle[1][0]-aisle[0][0]);
const mainPath=xy(local.route);
const detour=[mainPath[0],aisle[0],...xy(local.aisles[3]).reverse(),...mainPath.slice(2)];
const obstacle=aisle[1].map(v=>v*.7);
function lengths(route){
  const distances=[0];
  for(let i=1;i<route.length;i++)distances.push(distances[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
  return distances
}
const via=lengths(detour),straight=lengths(mainPath);
function pointAlong(route,distances,d){
  let i=1;
  while(i<route.length-1&&distances[i]<d)i++;
  const a=route[i-1],b=route[i],q=clamp((d-distances[i-1])/(distances[i]-distances[i-1]));
  return [a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,Math.atan2(b[1]-a[1],b[0]-a[0]),i]
}
function vehicle(t,connected){
  const route=connected?detour:mainPath,distances=connected?via:straight;
  const turn=connected?4:2;
  let distance=0;
  if(t<4.8){
    if(connected){
      if(t<2.8)distance=via[1]*t/2.8;
      else if(t<3.25)distance=via[1]+(via[2]-via[1])*(t-2.8)/.45;
      else distance=via[2]+(via[4]-via[2])*(t-3.25)/1.55
    }else{
      distance=t<1.2?8*t/1.2:t<4?8:8+(straight[2]-8)*(t-4)/.8
    }
  }else if(t<6)distance=distances[turn]+(distances[turn+1]-distances[turn])*(t-4.8)/1.2;
  else distance=distances[turn+1]+(distances.at(-1)-distances[turn+1])*clamp((t-6)/9);
  const [x,y,,seg]=pointAlong(route,distances,distance);
  const before=pointAlong(route,distances,distance-3),after=pointAlong(route,distances,distance+3);
  return [x,y,Math.atan2(after[1]-before[1],after[0]-before[0]),seg,route]
}
  return {vehicle, bearing, obstacle};
}

export const expectedCrashes=(share,factor)=>share ? 100 / factor : 100;
