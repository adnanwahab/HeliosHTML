import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

const catalog=JSON.parse(readFileSync(new URL('../../data/catalog.json',import.meta.url),'utf8'));
const feature={type:'Feature',id:'840',properties:{name:'United States'},geometry:{type:'Polygon',coordinates:[[
 [-125,24],[-66,24],[-66,49],[-125,49],[-125,24]
]]}};
const mockDeck=`
 window.deck={
   Deck:class{constructor(props){this.props=props;window.__testDeck=this;}setProps(p){this.props={...this.props,...p};}},
   MapView:class{constructor(p){Object.assign(this,p);}},
   GeoJsonLayer:class{constructor(p){Object.assign(this,p);}},
   ScatterplotLayer:class{constructor(p){Object.assign(this,p);}}
 };`;
const mockTopo=`window.topojson={feature:()=>({features:[${JSON.stringify(feature)}]})};`;

async function stubMap(page){
 await page.route('https://unpkg.com/deck.gl@9.1.14/dist.min.js',route=>route.fulfill({contentType:'application/javascript',body:mockDeck}));
 await page.route('https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js',route=>route.fulfill({contentType:'application/javascript',body:mockTopo}));
 await page.route('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({objects:{countries:{}}})}));
}
test('atlas displays rainbow synthetic choropleth for 101 bills without contaminating real votes',async({page})=>{
 await stubMap(page);
 await page.route('**/api/catalog',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)}));
 await page.goto('/public/global-regulatory-atlas.html');
 await expect(page.locator('#sourceState')).toContainText('Live Helios API');
 await expect(page.locator('#law option')).toHaveCount(101);
 await expect(page.locator('#countryCount')).toContainText('1 geographic zones');
 await expect(page.locator('#lawlist button')).toHaveCount(101);
 await page.locator('#search').fill('311');
 await expect(page.locator('#lawlist button')).toHaveCount(1);
 await expect(page.locator('#lawbox')).toContainText('311 Service Requests');
 await expect(page.locator('#lawbox')).toContainText('Supplemental Bill 311');
 await page.locator('#search').fill('HGA-100');
 await expect(page.locator('#lawlist button')).toHaveCount(1);
 await expect(page.locator('#lawbox')).toContainText('A Fair Inheritance for Future Generations');
 await expect(page.locator('#mode')).toHaveValue('demo');
 await expect(page.locator('#syntheticLabel')).toBeVisible();
 await expect(page.locator('#mockSummary')).toContainText('1 zones × 101 bills');
 const firstColor=await page.evaluate(f=>window.__testDeck.props.layers[0].getFillColor(f),feature);
 await page.evaluate(()=>{const slider=document.querySelector('#mockSeed');slider.value='19';slider.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.locator('#seedLabel')).toHaveText('19');
 const secondColor=await page.evaluate(f=>window.__testDeck.props.layers[0].getFillColor(f),feature);
 expect(firstColor).not.toEqual(secondColor);
 await page.evaluate(f=>window.__testDeck.props.onClick({object:f}),feature);
 await expect(page.locator('#countryName')).toHaveText('United States');
 await expect(page.locator('#stats')).toContainText('SYNTHETIC PREVIEW');
 await page.locator('#mockPattern').selectOption('regional');
 await expect(page.locator('#stats')).toContainText('SYNTHETIC PREVIEW');
 await page.locator('#mode').selectOption('actual');
 await expect(page.locator('#syntheticLabel')).toBeHidden();
 await expect(page.locator('#stats')).toContainText('No country approval records supplied');
 await page.locator('#mode').selectOption('demo');
 await expect(page.locator('#stats')).toContainText('SYNTHETIC PREVIEW');
});
test('atlas falls back to its locally bundled 100-law snapshot if API is unavailable',async({page})=>{
 await stubMap(page);
 await page.route('**/api/catalog',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"Unavailable"}'}));
 await page.route('**/public/law-catalog.json',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)}));
 await page.goto('/public/global-regulatory-atlas.html');
 await expect(page.locator('#sourceState')).toContainText('Bundled catalog snapshot');
 await expect(page.locator('#law option')).toHaveCount(101);
});

test('bill catalog page includes supplemental Bill 311 and never calls the shared write API for it',async({page})=>{
 await page.route('**/api/catalog',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)}));
 const writes=[];page.on('request',request=>{if(request.method()!=='GET')writes.push(request.url());});
 await page.goto('/helios_100_frontend_demo.html?goal=BILL-311');
 await expect(page.locator('#cards article.card')).toHaveCount(101);
 await expect(page.locator('#dialogBackdrop')).toHaveClass(/open/);
 await expect(page.locator('#drawerTitle')).toContainText('311 Service Requests');
 await expect(page.locator('#drawerSource')).toContainText('Supplemental Bill 311');
 await expect(page.locator('#serverHistory')).toBeHidden();
 expect(writes).toEqual([]);
});

test('full synthetic approval export is valid CSV with explicit provenance',async({page})=>{
 await stubMap(page);
 await page.route('**/api/catalog',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(catalog)}));
 await page.goto('/public/global-regulatory-atlas.html');
 await expect(page.locator('#law option')).toHaveCount(101);
 const promise=page.waitForEvent('download');
 await page.locator('#downloadMock').click();
 const download=await promise;
 expect(download.suggestedFilename()).toMatch(/helios-synthetic-rainbow-bills-seed-7[.]csv$/);
 const stream=await download.createReadStream();
 const chunks=[];for await(const chunk of stream)chunks.push(chunk);
 const csv=Buffer.concat(chunks).toString('utf8').trim().split('\\n');
 expect(csv).toHaveLength(102); // 101 bills x 1 mocked country + header
 expect(csv[0]).toContain('bill_id,country,yes,no,abstain,eligible,source,seed,pattern');
 expect(csv.some(line=>line.startsWith('BILL-311,840,')&&line.includes('synthetic-demo,7,rainbow'))).toBe(true);
});
