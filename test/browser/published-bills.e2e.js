import {test,expect} from '@playwright/test';

const MAX_SEQUENTIAL=50,PUBLIC_COUNT=MAX_SEQUENTIAL+2;
const BILL_19='Global Consensus';
const BILL_22='Biotech Reactors in Every City · 10× Medical Research Funding';
const BILL_20='Longevity Clock · Zerg Biotech Research';
const BILL_21='StarCraft in Real Life';
const BILL_23='Making Hogsmeade in Reality';
const BILL_24='Molecular Combiner';
const BILL_25='Less Punishment in the World';
const BILL_26='Measure 13 Hows in Every Neighborhood';
const BILL_99='Digital Pensieve';
const BILL_100='Fake news or grand design or improv comedy?';

test('moving Biotech to 22 preserves its private response without attributing it to Global Consensus',async({page})=>{
 await page.addInitScript(()=>{if(!localStorage.getItem('helios.published.v2.reading.19'))localStorage.setItem('helios.published.v2.reading.19','support');});
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 [data-choice][aria-pressed="true"]')).toHaveCount(0);
 await page.goto('/?bill=22');
 await expect(page.locator('#law-22 [data-choice="support"]')).toHaveAttribute('aria-pressed','true');
 await page.locator('#law-22 [data-choice="amend"]').click();
 await page.reload();
 await expect(page.locator('#law-22 [data-choice="amend"]')).toHaveAttribute('aria-pressed','true');
 await page.goto('/?bill=19');
 await expect(page.locator('#law-19 [data-choice][aria-pressed="true"]')).toHaveCount(0);
});

test('the main index opens Bill 100 and the picker preserves the authorized bill IDs',async({page})=>{
 test.setTimeout(60000);
 await page.goto('/?bill=100');
 await expect(page.locator('#screens .law-screen')).toHaveCount(PUBLIC_COUNT);
 await expect(page.locator('#law-100 .law-title')).toHaveText(BILL_100);
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page.locator('#open-picker')).toContainText('ALL '+PUBLIC_COUNT);
 await expect(page.locator('#law-100 a[href="/public/daily-quest.html"]')).toBeVisible();
 // The unpublished gap stays empty, and Bill 100 keeps its explicit identity.
 for(let number=1;number<=18;number++)await expect(page.locator('#law-'+number)).toHaveCount(1);
 await expect(page.locator('#law-18 .law-title')).toContainText('SimTube');
 await expect(page.locator('#law-19 .law-title')).toHaveText(BILL_19);
 await expect(page.locator('#law-20 .law-title')).toHaveText(BILL_20);
 await expect(page.locator('#law-21 .law-title')).toHaveText(BILL_21);
 await expect(page.locator('#law-23 .law-title')).toHaveText(BILL_23);
 await expect(page.locator('#law-24 .law-title')).toHaveText(BILL_24);
 await expect(page.locator('#law-25 .law-title')).toHaveText(BILL_25);
 await expect(page.locator('#law-26 .law-title')).toHaveText(BILL_26);
 await expect(page.locator('#law-99 .law-title')).toHaveText(BILL_99);
 await expect(page.locator('#law-'+(MAX_SEQUENTIAL+1))).toHaveCount(0);
 await page.locator('#open-picker').click();
 await expect(page.locator('#bill-picker')).toBeVisible();
 await expect(page.locator('#picker-heading')).toHaveText(PUBLIC_COUNT+' spaces for the future');
 await expect(page.locator('.picker-head p')).toContainText((PUBLIC_COUNT-1)+' draft ideas · 1 open slot');
 await expect(page.locator('#picker-grid .pick')).toHaveCount(PUBLIC_COUNT);
 for(let number=1;number<=MAX_SEQUENTIAL;number++)await expect(page.locator(`#picker-grid a[href="#law-${number}"]`)).toHaveCount(1);
 await expect(page.locator('#picker-grid a[href="#law-20"]')).toContainText(BILL_20);
 await expect(page.locator('#picker-grid a[href="#law-21"]')).toContainText(BILL_21);
 await expect(page.locator('#picker-grid a[href="#law-100"]')).toContainText(BILL_100);
 await expect(page.locator('#picker-grid a[href="#law-23"]')).toContainText(BILL_23);
 await expect(page.locator('#picker-grid a[href="#law-24"]')).toContainText(BILL_24);
 await expect(page.locator('#picker-grid a[href="#law-25"]')).toContainText(BILL_25);
 await expect(page.locator('#picker-grid a[href="#law-26"]')).toContainText(BILL_26);
 await expect(page.locator('#picker-grid a[href="#law-99"]')).toContainText(BILL_99);
 await expect(page.locator('#picker-grid a[href="#law-'+(MAX_SEQUENTIAL+1)+'"]')).toHaveCount(0);
 await page.locator('#picker-grid a[href="#law-19"]').click();
 await expect(page.locator('#bill-picker')).toBeHidden();
 await expect(page.locator('#law-19 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('19');
 await expect(page).toHaveURL(/\?bill=19(?:#.*)?$/);
 await expect(page.locator('#law-19 a[href="/public/global-consensus.html"]')).toBeVisible();
 await expect(page.locator('#law-19 .next')).toHaveAttribute('href','#law-20');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-20"]').click();
 await expect(page.locator('#law-20 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('20');
 await expect(page).toHaveURL(/\?bill=20(?:#.*)?$/);
 await expect(page.locator('#law-20 a[href="/public/longevity-clock.html"]')).toBeVisible();
 await expect(page.locator('#law-20 .next')).toHaveAttribute('href','#law-21');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-21"]').click();
 await expect(page.locator('#law-21 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('21');
 await expect(page).toHaveURL(/\?bill=21(?:#.*)?$/);
 await expect(page.locator('#law-21 .next')).toHaveAttribute('href','#law-22');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-22"]').click();
 await expect(page.locator('#law-22 .law-title')).toBeInViewport();
 await expect(page.locator('#law-22 .law-title')).toHaveText(BILL_22);
 await expect(page.locator('#law-22 .next')).toHaveAttribute('href','#law-23');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-23"]').click();
 await expect(page.locator('#law-23 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('23');
 await expect(page).toHaveURL(/\?bill=23(?:#.*)?$/);
 await expect(page.locator('#law-23 a[href="/public/hogsmeade-in-reality.html"]')).toBeVisible();
 await expect(page.locator('#law-23 .next')).toHaveAttribute('href','#law-24');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-24"]').click();
 await expect(page.locator('#law-24 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('24');
 await expect(page).toHaveURL(/\?bill=24(?:#.*)?$/);
 await expect(page.locator('#law-24 a[href="/public/molecular-combiner.html"]')).toBeVisible();
 await expect(page.locator('#law-24 .next')).toHaveAttribute('href','#law-25');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-25"]').click();
 await expect(page.locator('#law-25 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('25');
 await expect(page.locator('#law-25 a[href="/public/less-punishment-world.html"]')).toBeVisible();
 await expect(page.locator('#law-25 .next')).toHaveAttribute('href','#law-26');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-26"]').click();
 await expect(page.locator('#law-26 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('26');
 await expect(page.locator('#law-26 a[href="/public/neighborhood-hows.html"]')).toBeVisible();
 await expect(page.locator('#law-26 .next')).toHaveAttribute('href','#law-27');
 for(const[number,path]of [[27,'robot-nurse-medic'],[28,'private-journal-rooms'],[29,'concern-to-proposal'],[30,'what-would-change'],[31,'public-cloud'],[32,'daily-idea-voting'],[33,'pensieve-spy-romance'],[34,'rainbow-brain-network'],[35,'city-concerts-poi'],[36,'braindance-yorinobu-suite'],[37,'legal-latency'],[38,'replay-analyzer'],[39,'fusion-reactor'],[40,'inception-shared-dreams'],[41,'mushroom-world-garden'],[42,'pachinko-systems'],[43,'subsidized-babysitting'],[44,'dyson-star-forge'],[45,'hologram-books'],[48,'gap-finder']]){
  await page.locator('#open-picker').click();
  await page.locator('#picker-grid a[href="#law-'+number+'"]').click();
  await expect(page.locator('#current-number')).toHaveText(String(number));
  await expect(page.locator('#law-'+number+' .law-title')).toBeInViewport();
  await expect(page.locator('#law-'+number+' a[href="/public/'+path+'.html"]')).toBeVisible();
  await expect(page.locator('#law-'+number+' .next')).toHaveAttribute('href','#law-'+(number===MAX_SEQUENTIAL?99:number+1));
 }

 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-99"]').click();
 await expect(page.locator('#law-99 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('99');
 await expect(page).toHaveURL(/\?bill=99(?:#.*)?$/);
 await expect(page.locator('#law-99 .next')).toHaveAttribute('href','#law-100');
 await page.locator('#open-picker').click();
 await page.locator('#picker-grid a[href="#law-100"]').click();
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('100');
 await expect(page).toHaveURL(/\?bill=100(?:#.*)?$/);
});

test('keyboard navigation follows sequential bills and the gap before 99 and 100',async({page})=>{
 await page.goto('/?bill='+(MAX_SEQUENTIAL-1));
 await expect(page.locator('#current-number')).toHaveText(String(MAX_SEQUENTIAL-1));
 for(const[key,number]of [['PageDown',MAX_SEQUENTIAL],['ArrowDown',99],['PageDown',100],['PageUp',99],['ArrowUp',MAX_SEQUENTIAL],['PageUp',MAX_SEQUENTIAL-1]]){
  await page.keyboard.press(key);
  await expect(page.locator('#law-'+number+' .law-title')).toBeInViewport();
  await expect(page.locator('#current-number')).toHaveText(String(number));
 }
 await expect(page.locator('#law-'+(MAX_SEQUENTIAL+1))).toHaveCount(0);
});

test('Bill 20 opens directly on the index with its research clock and demo link',async({page})=>{
 await page.goto('/?bill=20');
 await expect(page.locator('#screens .law-screen')).toHaveCount(PUBLIC_COUNT);
 await expect(page.locator('#law-20 .law-title')).toHaveText(BILL_20);
 await expect(page.locator('#law-20 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('20');
 await expect(page.locator('#current-position')).toContainText('20 / '+PUBLIC_COUNT);
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('2027');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('2036');
 await expect(page.locator('#law-20 .longevity-clock')).toContainText('not a clinical ETA');
 await expect(page.locator('#law-20 a[href="/public/longevity-clock.html"]')).toBeVisible();
});

test('Bill 21 embeds the existing lunar game and links to its full-screen route',async({page})=>{
 await page.goto('/?bill=21');
 await expect(page.locator('#screens .law-screen')).toHaveCount(PUBLIC_COUNT);
 await expect(page.locator('#law-21 .law-title')).toHaveText(BILL_21);
 await expect(page.locator('#law-21 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('21');
 await expect(page.locator('#current-position')).toContainText('21 / '+PUBLIC_COUNT);
 await expect(page.locator('#law-21 iframe')).toHaveAttribute('src','/lunar-city-design-challenge');
 await expect(page.locator('#law-21 iframe')).toHaveAttribute('title','StarCraft in Real Life — Lunar City Design Challenge playable prototype');
 await expect(page.locator('#law-21 .actions a[href="/lunar-city-design-challenge"]')).toHaveText(/Play Lunar City full screen/);
 await expect(page.locator('#law-21 .meta-line')).toContainText('Fan-inspired prototype');
 await expect(page.locator('#law-21 .next')).toHaveAttribute('href','#law-22');
});

test('Bill 23 opens directly and reaches Lauren’s winter village page',async({page})=>{
 await page.goto('/?bill=23');
 await expect(page.locator('#law-23 .law-title')).toHaveText(BILL_23);
 await expect(page.locator('#law-23 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('23');
 await expect(page.locator('#current-position')).toContainText('23 / '+PUBLIC_COUNT);
 await page.locator('#law-23 a[href="/public/hogsmeade-in-reality.html"]').click();
 await expect(page).toHaveURL(/\/public\/hogsmeade-in-reality\.html$/);
 await expect(page.locator('#page-title')).toContainText(/Making\s*Hogsmeade\s*in Reality/);
 await expect(page.locator('#lauren img')).toHaveAttribute('alt',/Lauren Whiting.*wizard hat/);
 await page.locator('.site-header .brand').click();
 await expect(page.locator('#law-23 .law-title')).toBeInViewport();
});

test('Bill 24 opens the Molecular Combiner and discovers known compounds',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/?bill=24');
 await expect(page.locator('#law-24 .law-title')).toHaveText(BILL_24);
 await expect(page.locator('#law-24 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('24');
 await expect(page.locator('#current-position')).toContainText('24 / '+PUBLIC_COUNT);
 await page.locator('#law-24 a[href="/public/molecular-combiner.html"]').click();
 await expect(page).toHaveURL(/\/public\/molecular-combiner\.html$/);
 await expect(page.locator('#page-title')).toContainText(/Molecular\s*Combiner/);
 await expect(page.locator('body')).toHaveAttribute('data-scene-ready','ready');
 await expect(page.locator('body')).toHaveAttribute('data-layout','table');
 await page.locator('#periodic-stage button[data-element="H"]').click();
 await page.locator('#periodic-stage button[data-element="O"]').click();
 await expect(page.locator('body')).toHaveAttribute('data-pair','H,O');
 await expect(page.locator('#compound-results [data-compound="water"]')).toBeVisible();
 await expect(page.locator('#compound-results [data-compound="hydrogen-peroxide"]')).toBeVisible();
});

test('Bill 25 opens a clearly fictional voluntary-support scenario',async({page})=>{
 await page.goto('/?bill=25');
 await expect(page.locator('#law-25 .law-title')).toHaveText(BILL_25);
 await expect(page.locator('#current-number')).toHaveText('25');
 await page.locator('#law-25 a[href="/public/less-punishment-world.html"]').click();
 await expect(page.locator('#page-title')).toContainText(/Less\s*Punishment\s*in\s*the\s*World/);
 await expect(page.locator('body')).toHaveAttribute('data-scenario-ready','ready');
 await expect(page.locator('#fiction-label')).toContainText('fiction');
 await expect(page.locator('#back-to-bill')).toHaveAttribute('href','/?bill=25');
 await page.locator('#back-to-bill').click();
 await expect(page.locator('#current-number')).toHaveText('25');
});

test('Bill 26 links to the neighborhood Hows map',async({page})=>{
 await page.goto('/?bill=26');
 await expect(page.locator('#law-26 .law-title')).toHaveText(BILL_26);
 await expect(page.locator('#current-number')).toHaveText('26');
 await page.locator('#law-26 a[href="/public/neighborhood-hows.html"]').click();
 await expect(page).toHaveURL(/\/public\/neighborhood-hows\.html$/);
 await expect(page.locator('#page-title')).toContainText(/How is life/);
 await expect(page.locator('body')).toHaveAttribute('data-map-ready',/ready|fallback/);
 await expect(page.locator('.synthetic-badge')).toHaveText('Synthetic demonstration');
 await expect(page.locator('#score-table tbody tr')).toHaveCount(13);
 await page.locator('[data-back-to-bill]').first().click();
 await expect(page.locator('#current-number')).toHaveText('26');
});

test('Braindance loads only on request and preserves the selected fictional scene',async({page})=>{
 await page.goto('/public/braindance-yorinobu-suite.html');
 const frame=page.locator('#braindance-frame');
 await expect(frame).not.toHaveAttribute('src');
 await page.locator('#load-braindance').click();
 await expect(frame).toHaveAttribute('src','https://digital-pensieve.fly.dev/braindance/webgpu-lab.html?scene=cp2077-yorinobu-suite');
 await page.locator('#unload-braindance').click();
 await expect(frame).not.toHaveAttribute('src');
 await expect(page.locator('#braindance-fullscreen')).toHaveAttribute('href','https://digital-pensieve.fly.dev/braindance/webgpu-lab.html?scene=cp2077-yorinobu-suite');
});

test('legal latency changes an illustrative assumption without claiming measured court effects',async({page})=>{
 await page.goto('/public/legal-latency.html');
 await page.locator('#records-delay').press('Home');
 await expect(page.locator('#legal-total')).toContainText('48');
 await page.locator('#records-delay').press('End');
 await expect(page.locator('#legal-total')).toContainText('138');
 await expect(page.locator('#legal-model-status')).toContainText('synthetic');
 await page.locator('[data-legal-stage="checking"]').click();
 await expect(page.locator('#legal-stage-note')).toContainText('authenticity');
});

test('Bill 99 embeds the Digital Pensieve museum and preserves Bill 100',async({page})=>{
 await page.goto('/?bill=99',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#law-99 .law-title')).toHaveText(BILL_99);
 await expect(page.locator('#law-99 .law-title')).toBeInViewport();
 await expect(page.locator('#current-number')).toHaveText('99');
 await expect(page.locator('#current-position')).toContainText((PUBLIC_COUNT-1)+' / '+PUBLIC_COUNT);
 const museum=page.locator('#law-99 iframe');
 await expect(museum).toHaveAttribute('src','https://digital-pensieve.fly.dev/');
 await expect(museum).toHaveAttribute('title','Digital Pensieve Museum — interactive exhibits');
 await expect(museum).toHaveAttribute('loading','lazy');
 await expect(page.locator('#law-99 a[href="https://digital-pensieve.fly.dev/"]')).toBeVisible();
 await expect(page.locator('#law-99 .next')).toHaveAttribute('href','#law-100');
 await page.locator('#law-99 .next').click();
 await expect(page.locator('#law-100 .law-title')).toBeInViewport();
 await expect(page.locator('#law-100 .law-title')).toHaveText(BILL_100);
 await expect(page.locator('#current-number')).toHaveText('100');
});

test('Bill 99 opens daily book and game spotlights without a vote-service dependency',async({page})=>{
 await page.goto('/?bill=99',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#screens .law-screen')).toHaveCount(PUBLIC_COUNT);
 const dailyLink=page.locator('#law-99 [data-museum-daily-picks]');
 await expect(dailyLink).toHaveAttribute('href','/public/museum-daily-picks.html');
 await expect(dailyLink).toContainText('Book & Game of the Day');
 let dailyApiRequests=0;
 page.on('request',request=>{if(new URL(request.url()).pathname==='/api/daily-picks')dailyApiRequests++;});
 await dailyLink.click();
 await expect(page).toHaveURL(/\/public\/museum-daily-picks\.html$/);
 await expect(page.locator('body')).toHaveAttribute('data-daily-ready','true');
 await expect(page.locator('#book-spotlight .spotlight-title')).not.toBeEmpty();
 await expect(page.locator('#game-spotlight .spotlight-title')).not.toBeEmpty();
 await page.locator('#more-daily-picks summary').click();
 await expect(page.locator('#book-candidates').locator('li')).toHaveCount(4);
 await expect(page.locator('#game-candidates').locator('li')).toHaveCount(4);
 expect(dailyApiRequests).toBe(0);
 await page.locator('[data-back-to-bill]').first().click();
 await expect(page.locator('#current-number')).toHaveText('99');
 await expect(page.locator('#law-99 iframe')).toHaveAttribute('src','https://digital-pensieve.fly.dev/');
});

test('the existing daily ballot keeps read-only candidates visible when the API is unavailable',async({page})=>{
 await page.route('**/api/daily-picks',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"Unavailable"}'}));
 await page.goto('/public/daily-picks.html');
 await expect(page.locator('#status')).toContainText(/read-only/i);
 for(const category of ['book','game']){
  const choices=page.locator(`#${category} .choices button`);
  await expect(choices).toHaveCount(4);
  for(const choice of await choices.all()){
   await expect(choice).toBeDisabled();
   await expect(choice.locator('.count')).toHaveText('Counts unavailable');
  }
 }
 await expect(page.locator('.previous').first()).toContainText('Historical results unavailable');
});


test('Global Consensus keeps the project loop exploratory and loads exhibits only on request',async({page})=>{
 await page.goto('/public/global-consensus.html');
 await expect(page.locator('h1')).toContainText('Global');
 await expect(page.locator('.proposal-status')).toContainText('Proposed integration');
 await expect(page.locator('#exhibit-frame')).not.toHaveAttribute('src');
 await page.locator('[data-step="civic"]').click();
 await expect(page.locator('#step-title')).toHaveText('Make the disagreement useful.');
 await expect(page.locator('#step-project-link')).toHaveAttribute('href','https://civic-synthesis.fly.dev/');
 await page.locator('[data-exhibit="observatory"]').click();
 await expect(page.locator('#exhibit-dialog')).toBeVisible();
 await expect(page.locator('#exhibit-frame')).toHaveAttribute('src','https://digital-pensieve.fly.dev/visualizations/helios-planetary-consensus-observatory.html');
 await expect(page.locator('#exhibit-note')).toContainText('Hypothetical');
 await page.locator('#close-exhibit').click();
 await expect(page.locator('#exhibit-dialog')).toBeHidden();
 await expect(page.locator('#exhibit-frame')).not.toHaveAttribute('src');
});

test('Gap Finder keeps capacity limits and local questions visible without external assignments',async({page})=>{
 await page.goto('/public/gap-finder.html');
 await expect(page.locator('body')).toHaveAttribute('data-gap-ready','true');
 await expect(page.locator('#assigned-count')).toHaveText('6');
 await expect(page.locator('#plan-rows .pair-chip')).toHaveCount(12);
 for(const input of await page.locator('input[data-person-id]:not([data-person-id="mira"])').all())await input.uncheck();
 await expect(page.locator('#export-plan')).toBeDisabled();
 await page.locator('#build-plan').click();
 await expect(page.locator('#assigned-count')).toHaveText('0');
 await expect(page.locator('#unassigned-count')).toHaveText('8');
 await expect(page.locator('#unallocated-list')).toContainText('No two available people');
 const literal='<script>alert("local question")</script>';
 await page.locator('#gap-question').fill(literal);
 await page.locator('#gap-evidence').fill('A short observation outline and questions for review.');
 await page.locator('#add-gap').click();
 await expect(page.locator('#gap-selected-count')).toHaveText('9 selected');
 await expect(page.locator('#company-gaps')).toContainText(literal);
 await expect(page.locator('#company-gaps script')).toHaveCount(0);
 await expect(page.locator('#gap-form-status')).toContainText('Nothing was submitted.');
});

test('ZCOMBINATOR follows Movo and respects reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/laws?bill=47');
 const panel=page.locator('#law-47');
 await expect(panel.locator('.law-title')).toHaveText('ZCOMBINATOR');
 await expect(panel.locator('.law-title')).toBeInViewport();
 await expect(page.locator('#law-46 .next')).toHaveAttribute('href','#law-47');
 await expect(panel.locator('.next')).toHaveAttribute('href','#law-48');
 await expect(page.locator('#picker-grid a[href="#law-47"]')).toContainText('ZCOMBINATOR');
 const art=panel.getByRole('img',{name:/robot cat/});
 await expect(art).toHaveAttribute('src','/public/media/zcombinator.png');
 await art.evaluate(img=>img.decode());
 await panel.getByRole('button',{name:'Play GIF'}).click();
 await expect(art).toHaveAttribute('src','/public/media/zcombinator.gif');
 await art.evaluate(img=>img.decode());
 await panel.getByRole('button',{name:'Show still'}).click();
 await expect(art).toHaveAttribute('src','/public/media/zcombinator.png');
});

test('home farms deep link skips unpublished slots',async({page})=>{
 await page.goto('/?bill=50');
 await expect(page.locator('#law-50 .law-title')).toBeInViewport();
 await expect(page.locator('#law-50 .next')).toHaveAttribute('href','#law-99');
});

test('Art of the Day retains the book and game ballots and links to the archive',async({page})=>{
 await page.goto('/laws?bill=49');
 await expect(page.locator('#law-49 .law-title')).toHaveText('Art of the Day — Game, Book & Movie');
 await expect(page.locator('#law-49 .next')).toHaveAttribute('href','#law-50');
 await page.locator('#law-49 a[href="/daily-picks"]').click();
 await expect(page.locator('.archive-day')).toHaveCount(5);
 await expect(page.locator('.archive-pick')).toHaveCount(15);
 await expect(page.locator('#book, #game')).toHaveCount(2);
});
