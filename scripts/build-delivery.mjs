// Enrich only the published build. Never scan or publish source/config files.
import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {planForBill,planForPage,BUILD_DATE} from '../public/idea-delivery-data.js';

const ORIGIN='https://helios-plans.invalid';
const MARKER='data-idea-delivery-bootstrap';
const decode=s=>String(s).replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function isDeliveryPage(file) {
  return typeof file==='string'&&file.startsWith('/')&&!file.includes('..')&&!file.includes('\\')&&/\.html$/i.test(file)&&
    !file.startsWith('/public/chrome-learning-capture/')&&!/(^|\/)(\.git|node_modules|\.data|scripts|src|test|tests|data|docs)(\/|$)/.test(file);
}
export function injectDeliveryHtml(html,file) {
  if(!isDeliveryPage(file)||html.includes(MARKER)||!/<\/head\s*>/i.test(html)||!/<\/body\s*>/i.test(html))return html;
  // Some demos contain a complete HTML document inside a JavaScript string.
  // The final body close belongs to the outer page; earlier matches can be data.
  const closing=[...html.matchAll(/<\/body\s*>/gi)].at(-1).index;
  const assets='<link rel="stylesheet" href="/public/idea-delivery.css" '+MARKER+'>\n'+
    '<script type="module" src="/public/idea-delivery.js" data-idea-delivery-route="'+esc(file)+'"></script>\n';
  return html.slice(0,closing)+assets+html.slice(closing);
}
async function filesIn(folder,prefix='') {
  const files=[];
  for(const entry of await readdir(folder,{withFileTypes:true})){
    if(entry.name.startsWith('.'))continue;
    const name=prefix+'/'+entry.name;
    if(entry.isDirectory()){
      if(!['node_modules','scripts','src','test','tests','data','docs'].includes(entry.name))files.push(...await filesIn(join(folder,entry.name),name));
    }else if(entry.isFile()&&isDeliveryPage(name))files.push(name);
  }
  return files;
}
function internalRoute(value) {
  if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//'))return null;
  try{const u=new URL(value,ORIGIN);return u.origin===ORIGIN&&!u.pathname.startsWith('/api/')?decodeURIComponent(u.pathname):null;}catch{return null;}
}
export function buildPlanManifest(catalog,pages=[],rewrites=[]) {
  const plans={},bills={},routes={};
  for(const bill of catalog.slots||[]){
    if(!Number.isInteger(bill.number)||bill.number<1)throw Error('Invalid public bill number');
    const plan=planForBill(bill);plans[plan.id]=plan;bills[bill.number]=plan.id;
    for(const field of ['demo','connectomeDemo','eventTreeDemo','dailyQuestDemo','dailyPicksDemo','waterfallDemo','geofenceDemo','pointlineDemo']){
      const route=internalRoute(bill[field]);if(route&&!routes[route])routes[route]=plan.id;
    }
  }
  if(bills[2])routes['/public/memory-chorus.html']=bills[2];
  // The companion page has an explicit museum identity, independent of order.
  if(bills[99])routes['/public/museum-daily-picks.html']=bills[99];
  for(const page of pages){
    const route=internalRoute(page.url);if(!route||page.url.includes('?bill=')||routes[route])continue;
    const plan=planForPage(route,page.title);plans[plan.id]=plan;routes[route]=plan.id;
  }
  for(let pass=0;pass<2;pass++)for(const {from,to}of rewrites){
    if(routes[to]&&(!routes[from]||plans[routes[to]]?.bill))routes[from]=routes[to];
  }
  return {version:1,webSnapshot:BUILD_DATE,plans,bills,routes};
}
export async function buildDelivery({root=process.cwd(),out=join(root,'dist')}={}) {
  root=resolve(root);out=resolve(out);if(root===out)throw Error('Delivery assets must target a separate publish directory.');
  const catalog=JSON.parse(await readFile(join(out,'public','helios-published-bills.json'),'utf8'));
  let directory={pages:[]};try{directory=JSON.parse(await readFile(join(out,'public','helios-page-directory.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  const toml=await readFile(join(root,'netlify.toml'),'utf8');
  const rewrites=toml.split('[[redirects]]').slice(1).flatMap(block=>{
    const from=internalRoute(block.match(/^\s*from\s*=\s*"([^"]+)"/m)?.[1]),to=internalRoute(block.match(/^\s*to\s*=\s*"([^"]+)"/m)?.[1]);
    return from&&to&&/^\s*status\s*=\s*200\b/m.test(block)&&!from.includes('*')?[{from,to}]:[];
  });
  const files=await filesIn(out),pages=[...directory.pages];
  const contents=new Map();
  for(const file of files){const html=await readFile(join(out,file.slice(1)),'utf8');contents.set(file,html);pages.push({url:file,title:decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'Helios page')});}
  const manifest=buildPlanManifest(catalog,pages,rewrites);
  let injected=0;
  for(const[file,html]of contents){const next=injectDeliveryHtml(html,file);if(next!==html){await writeFile(join(out,file.slice(1)),next);injected++;}}
  await mkdir(join(out,'public'),{recursive:true});
  await writeFile(join(out,'public','idea-delivery-plans.json'),JSON.stringify(manifest));
  return {injected,plans:Object.keys(manifest.plans).length};
}
