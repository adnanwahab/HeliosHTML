// Synthetic illustration only. These are fictional neighborhoods and invented
// aggregate scores, not measurements of the people living at these coordinates.
export const MIN_DEMO_SAMPLE = 30;
// Twelve topic areas appear in Alan Kay, “How?” (2019), page 1:
// https://tinlizzie.org/VPRIPapers/Kay_How.pdf . Question wording and scores here
// are Helios proposals. Happiness is the user-approved Helios thirteenth addition.
export const HOWS = Object.freeze([
  {id:'climate',label:'Climate',question:'How resilient is the neighborhood to climate impacts?'},
  {id:'water',label:'Water',question:'How reliable is access to safe water?'},
  {id:'shelter',label:'Shelter',question:'How secure is access to safe shelter?'},
  {id:'cooperation',label:'Cooperation',question:'How well can neighbors work together?'},
  {id:'education',label:'Education',question:'How accessible is learning and education?'},
  {id:'ecology',label:'Ecology',question:'How healthy are local ecosystems?'},
  {id:'pollution',label:'Pollution',question:'How free from harmful pollution is the neighborhood?'},
  {id:'energy',label:'Energy',question:'How reliable is access to clean energy?'},
  {id:'population',label:'Population',question:'How well do services meet population needs?'},
  {id:'rights',label:'Rights',question:'How well are people’s rights protected?'},
  {id:'health',label:'Health',question:'How accessible are conditions for good health?'},
  {id:'food',label:'Food',question:'How reliably can people access nourishing food?'},
  {id:'happiness',label:'Happiness · Helios addition',question:'How happy do people feel?',heliosAddition:true}
]);
const seeds=[
  ['lantern-quarter','Lantern Quarter',[-87.68,41.89],84,'Demo cluster'],
  ['mossbank','Mossbank',[-87.72,41.94],116,'Demo cluster'],
  ['orchard-loop','Orchard Loop',[-87.61,41.93],62,'Demo cluster'],
  ['copper-gardens','Copper Gardens',[-87.76,41.87],18,'Demo cluster'],
  ['paper-harbor','Paper Harbor',[-87.64,41.83],95,'Demo cluster'],
  ['cloud-courts','Cloud Courts',[-87.73,41.81],140,'Demo cluster'],
  ['willow-station','Willow Station',[-87.80,41.96],51,'Demo cluster'],
  ['ribbon-market','Ribbon Market',[-87.62,42.00],24,'Demo cluster'],
  ['sunroom','Sunroom',[-87.83,41.79],73,'Demo cluster'],
  ['river-workshop','River Workshop',[-87.82,42.03],108,'Demo cluster'],
  ['marigold-rise','Marigold Rise',[-87.66,42.05],43,'Demo cluster'],
  ['cedar-steps','Cedar Steps',[-87.56,41.85],128,'Demo cluster'],
  ['atlas-cove','Atlas Cove',[-122.42,37.77],101,'World sample'],
  ['alder-crossing','Alder Crossing',[-74.02,40.72],77,'World sample'],
  ['brightwater','Brightwater',[-0.12,51.50],90,'World sample'],
  ['woven-square','Woven Square',[3.40,6.46],54,'World sample'],
  ['juniper-bend','Juniper Bend',[-46.64,-23.55],119,'World sample'],
  ['tamarind-court','Tamarind Court',[36.82,-1.29],12,'World sample'],
  ['starlight-row','Starlight Row',[139.72,35.68],68,'World sample'],
  ['quiet-orchard','Quiet Orchard',[77.59,12.97],132,'World sample'],
  ['blue-terrace','Blue Terrace',[151.21,-33.86],82,'World sample'],
  ['kite-gardens','Kite Gardens',[106.82,-6.18],47,'World sample'],
  ['salt-meadow','Salt Meadow',[18.42,-33.91],96,'World sample'],
  ['cedar-light','Cedar Light',[-99.13,19.43],63,'World sample']
];
function hash(value){let h=2166136261;for(const char of value)h=Math.imul(h^char.charCodeAt(0),16777619);return h>>>0;}
export const NEIGHBORHOODS=Object.freeze(seeds.map(([id,name,position,sample,group])=>Object.freeze({
  id,name,position,sample,group,synthetic:true,
  // Even sample payloads omit low-count scores; production suppression would
  // need to happen before delivery, using a reviewed privacy policy.
  scores: sample<MIN_DEMO_SAMPLE?null:Object.freeze(Object.fromEntries(HOWS.map(how=>[how.id,25+hash(id+':'+how.id)%67])))
})));
export function scoreFor(neighborhood,metric){
  if(!HOWS.some(how=>how.id===metric))return null;
  if(neighborhood.sample<MIN_DEMO_SAMPLE)return null;
  const score=neighborhood.scores?.[metric];
  return Number.isFinite(score)&&score>=0&&score<=100?score:null;
}
export function scoreColor(score){
  if(score===null||!Number.isFinite(score))return [112,128,136,190];
  const t=Math.max(0,Math.min(100,score))/100;
  const low=[204,132,108],high=[177,229,155];
  return low.map((value,index)=>Math.round(value+(high[index]-value)*t)).concat(235);
}
export function metricSummary(metric){
  const displayed=NEIGHBORHOODS.map(neighborhood=>scoreFor(neighborhood,metric)).filter(value=>value!==null);
  return {shown:displayed.length,withheld:NEIGHBORHOODS.length-displayed.length,
    average:displayed.length?Math.round(displayed.reduce((sum,value)=>sum+value,0)/displayed.length):null};
}
