// Capture the public Helios UI from the PR build. This runs with read-only PR permissions.
import {spawn} from 'node:child_process';
import {mkdir, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {FIXTURE_REPO, routeGitHub} from '../test/fixtures/github-api.js';

const MAX_SEQUENTIAL=50;
const output = resolve('pr-visual-output');
await mkdir(output, {recursive: true});
// Backfill historical PRs by rendering their deployed preview. Ordinary
// pull_request runs still render an isolated, credential-free local build.
const remote = process.env.PR_PREVIEW_URL?.trim() || '';
if (remote) {
  const u = new URL(remote);
  if (u.protocol !== 'https:' || !/^deploy-preview-[0-9]+--heliosailol[.]netlify[.]app$/.test(u.hostname)) {
    throw new Error('Expected an HTTPS HeliosAI Netlify deploy-preview URL');
  }
}
const dbPath = remote ? null : await mkdtemp(join(tmpdir(), 'helios-pr-visual-'));
const port = 3137;
const base = remote || `http://127.0.0.1:${port}`;
const server = remote ? null : spawn(process.execPath, ['scripts/dev-server.js'], {
  env: {
    ...process.env, HOST: '127.0.0.1', PORT: String(port),
    SUPABASE_DB_URL: '', DATABASE_URL: '', HELIOS_PGLITE_DIR: dbPath,
    RESEND_API_KEY: '', RESEND_WEBHOOK_SECRET: '', HELIOS_ADMIN_TOKEN: '',
    NOTION_TOKEN: '', NOTION_API_KEY: '',
    OPENAI_API_KEY: '', HELIOS_GITHUB_TOKEN: '', HELIOS_RESEARCH_WORKER_TOKEN: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server?.stdout.on('data', chunk => process.stdout.write(chunk));
server?.stderr.on('data', chunk => process.stderr.write(chunk));

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitForServer() {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Dev server exited: ${server.exitCode}`);
    try {
      const res = await fetch(base + '/api/health', {signal: AbortSignal.timeout(3000)});
      if (res.ok) return;
    } catch {}
    await sleep(750);
  }
  throw new Error('Local preview server did not become ready');
}

let browser;
try {
  if (!remote) await waitForServer();
  browser = await chromium.launch({headless: true});
  const page = await browser.newPage({
    viewport: {width: 1440, height: 900}, deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const movo = await page.goto(base + '/movo', {waitUntil:'domcontentloaded'});
  if (!remote || (movo?.ok() && await page.locator('#preview .scene').count())) {
    for (const [size,width,height] of [['desktop',1440,900],['mobile',390,844]]) {
      await page.setViewportSize({width,height});
      await page.locator('[data-stage="0"]').click();
      await page.locator('#preview .images .on').evaluate(image => image.decode());
      await page.screenshot({path:join(output,'movo-' + size + '.png'),animations:'disabled'});
    }
    await page.setViewportSize({width:1440,height:900});
  }
  const atlas = await page.goto(base + '/planetary-atlas', {waitUntil: 'domcontentloaded'});
  if (atlas?.ok() && await page.locator('#space #earth').count()) {
    for (const [size, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      await page.setViewportSize({width, height});
      await page.locator('#labels .city:visible').first().waitFor({timeout: 20000});
      await page.screenshot({path: join(output, 'planetary-atlas-' + size + '.png'), animations: 'disabled'});
    }
    await page.setViewportSize({width: 1440, height: 900});
  }
  // Bill 99's daily cultural spotlights work without a vote-service response.
  const dailyPicksResponse=await page.goto(base+'/public/museum-daily-picks.html',{waitUntil:'domcontentloaded'});
  if(!remote||(dailyPicksResponse?.ok()&&await page.locator('#book-spotlight').count())){
    await page.locator('body[data-daily-ready="true"]').waitFor({state:'visible',timeout:20000});
    await page.screenshot({path:join(output,'museum-daily-picks-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'museum-daily-picks-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  // The site-wide alternate index is a 100-cell page directory. Capture the
  // exact new route before other UI, then the next group of actual pages.
  const alternateResponse=await page.goto(base+'/?view=alternate',{waitUntil:'domcontentloaded'});
  if(!remote||(alternateResponse?.ok()&&await page.locator('#alternate-view').count())){
    await page.locator('#page-grid a.page-card').first().waitFor({state:'visible',timeout:20000});
    if(await page.locator('#page-grid .page-tile').count()!==100)throw Error('Expected 100 alternate-view grid cells');
    await page.screenshot({path:join(output,'alternate-view-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'alternate-view-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
    await page.locator('#grid-next').click();
    await page.locator('#grid-prev').waitFor({state:'visible'});
    await page.screenshot({path:join(output,'alternate-view-page-2.png'),fullPage:true,animations:'disabled'});
    if(await page.locator('#grid-next').isEnabled()){
      await page.locator('#grid-next').click();
      await page.screenshot({path:join(output,'alternate-view-page-3.png'),fullPage:true,animations:'disabled'});
    }
  }
  // Slide 100: capture the exact new route before unrelated legacy pages.
  const questResponse = await page.goto(base + '/public/daily-quest.html', {waitUntil:'domcontentloaded'});
  if (!remote || questResponse?.ok() && await page.locator('#quest-title').count()) {
    await page.waitForFunction(() => document.getElementById('quest-status')?.textContent.includes('Curated by Helios'), null, {timeout:20000});
    await page.screenshot({path:join(output,'daily-quest-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'daily-quest-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  // Capture the personal plot itself, including its readable mobile view and
  // the persistent distinction between past recollections and future scenes.
  const treeResponse=await page.goto(base+'/public/personal-event-tree.html',{waitUntil:'domcontentloaded'});
  if(!remote||(treeResponse?.ok()&&await page.locator('#event-plot').count())){
    await page.locator('#event-plot [data-event-id="got-married"]').waitFor({state:'visible',timeout:20000});
    await page.locator('#event-plot [data-event-id="got-married"]').click();
    await page.screenshot({path:join(output,'personal-event-tree-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.locator('#show-list').click();
    await page.screenshot({path:join(output,'personal-event-tree-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  // Exact index routes for the newly authorized, non-contiguous bill numbers.
  for (const number of [...Array.from({length:MAX_SEQUENTIAL-18},(_,i)=>i+19),99,100]) {
    const response = await page.goto(base + '/?bill=' + number, {waitUntil:'domcontentloaded'});
    const panel = page.locator('#law-' + number);
    if (remote && (!response?.ok() || !await panel.count())) continue;
    await panel.waitFor({state:'visible',timeout:20000});
    if(number===23||number===47)await panel.locator('.art-core img').evaluate(img=>img.decode());
    await panel.screenshot({path:join(output,`bill-${number}-desktop.png`),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await panel.screenshot({path:join(output,`bill-${number}-mobile.png`),animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  const villageResponse=await page.goto(base+'/public/hogsmeade-in-reality.html',{waitUntil:'domcontentloaded'});
  if(!remote||(villageResponse?.ok()&&await page.locator('#page-title').count())){
    await page.locator('#page-title').waitFor({state:'visible',timeout:20000});
    await page.waitForFunction(()=>{const portrait=document.querySelector('#lauren img');return portrait?.complete&&portrait.naturalWidth>0;},null,{timeout:20000});
    await page.screenshot({path:join(output,'hogsmeade-in-reality-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'hogsmeade-in-reality-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  const combinerResponse=await page.goto(base+'/public/molecular-combiner.html',{waitUntil:'domcontentloaded'});
  if(!remote||(combinerResponse?.ok()&&await page.locator('#compound-results').count())){
    await page.locator('body[data-scene-ready="ready"]').waitFor({state:'visible',timeout:30000});
    await page.locator('button[data-pair="H,O"]').click();
    await page.locator('#compound-results [data-compound="water"]').waitFor({state:'visible'});
    await page.screenshot({path:join(output,'molecular-combiner-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.locator('button[data-layout="readable"]').click();
    await page.screenshot({path:join(output,'molecular-combiner-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  const supportResponse=await page.goto(base+'/public/less-punishment-world.html',{waitUntil:'domcontentloaded'});
  if(!remote||(supportResponse?.ok()&&await page.locator('#fiction-label').count())){
    await page.locator('body[data-scenario-ready="ready"]').waitFor({state:'visible',timeout:20000});
    await page.screenshot({path:join(output,'less-punishment-world-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'less-punishment-world-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  const howsResponse=await page.goto(base+'/public/neighborhood-hows.html',{waitUntil:'domcontentloaded'});
  if(!remote||(howsResponse?.ok()&&await page.locator('.synthetic-badge').count())){
    await page.locator('body[data-map-ready="ready"],body[data-map-ready="fallback"]').waitFor({state:'visible',timeout:30000});
    await page.screenshot({path:join(output,'neighborhood-hows-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'neighborhood-hows-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  for(const[route,ready,name]of [
    ['/public/robot-nurse-medic.html','body[data-placement-ready="ready"]','robot-nurse-medic'],
    ['/public/private-journal-rooms.html','body[data-pathways-ready="true"]','private-journal-rooms'],
    ['/public/concern-to-proposal.html','body[data-pathways-ready="true"]','concern-to-proposal'],
    ['/public/what-would-change.html','body[data-pathways-ready="true"]','what-would-change'],
    ['/public/public-cloud.html','body[data-cloud-ready="true"]','public-cloud'],
    ['/public/daily-idea-voting.html','body[data-idea-ready="true"]','daily-idea-voting'],
    ['/public/pensieve-spy-romance.html','body[data-spy-ready="true"]','pensieve-spy-romance'],
    ['/public/rainbow-brain-network.html','body[data-network-ready="true"]','rainbow-brain-network'],
    ['/public/city-concerts-poi.html','body[data-poi-ready="ready"],body[data-poi-ready="fallback"]','city-concerts-poi'],
    ['/public/braindance-yorinobu-suite.html','body[data-legal-ready="true"]','braindance-yorinobu-suite'],
    ['/public/legal-latency.html','body[data-legal-ready="true"]','legal-latency'],
    ['/public/fusion-reactor.html','body[data-fusion-ready="ready"],body[data-fusion-ready="fallback"]','fusion-reactor'],
    ['/public/inception-shared-dreams.html','body[data-dream-ready="true"]','inception-shared-dreams'],
    ['/public/replay-analyzer.html','body[data-replay-ready="true"]','replay-analyzer'],
    ['/public/gap-finder.html','body[data-gap-ready="true"]','gap-finder'],
    ['/public/waterfall-garden.html','body[data-waterfall-ready="true"]','waterfall-garden'],
    ['/public/geofence-rollout.html','body[data-map-ready="true"]','geofence-rollout'],
    ['/public/pointline/index.html','body[data-scan="kitti"]','pointline'],
    ['/public/ambient-sensing.html','#chart svg[aria-valuenow]','ambient-sensing'],
    ['/public/mushroom-world-garden.html','body[data-mushroom-ready="true"]','mushroom-world-garden'],
    ['/public/pachinko-systems.html','body[data-pachinko-ready="true"]','pachinko-systems'],
    ['/public/subsidized-babysitting.html','body[data-babysitting-ready="true"]','subsidized-babysitting'],
    ['/public/dyson-star-forge.html','body[data-dyson-ready="ready"],body[data-dyson-ready="fallback"]','dyson-star-forge'],
    ['/public/hologram-books.html','body[data-book-ready="ready"],body[data-book-ready="fallback"]','hologram-books']
  ]){
    const response=await page.goto(base+route,{waitUntil:'domcontentloaded'});
    if(remote&&!response?.ok())continue;
    await page.locator(ready).waitFor({state:'visible',timeout:30000});
    if(name==='robot-nurse-medic')await page.waitForFunction(()=>{const image=document.getElementById('nightingale-image');return image?.complete&&image.naturalWidth>0;},null,{timeout:20000});
    await page.screenshot({path:join(output,name+'-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,name+'-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  const consensusResponse=await page.goto(base+'/public/global-consensus.html',{waitUntil:'domcontentloaded'});
  if(!remote||(consensusResponse?.ok()&&await page.locator('#the-loop').count())){
    await page.locator('[data-step="happy"]').click();
    await page.screenshot({path:join(output,'global-consensus-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'global-consensus-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  for (const [route,name] of [['/public/bioreactor-neighborhood.html','bioreactor-neighborhood'],['/public/longevity-clock.html','longevity-clock']]) {
    const response=await page.goto(base+route,{waitUntil:'domcontentloaded'});
    if(remote&&!response?.ok())continue;
    await page.waitForFunction(()=>['webgl','fallback'].includes(document.body.dataset.sceneReady),null,{timeout:30000});
    await page.screenshot({path:join(output,`${name}-desktop.png`),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,`${name}-mobile.png`),animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  // Capture the complete feature directory and new workspaces first. These
  // views make no public submissions and need no provider credentials.
  for (const [route, selector, name] of [
    ['/features', '#feature-list .feature-card', 'features'],
    ['/journal', '#journal-body', 'private-journal'],
    ['/draft', '#draft-bill', 'ai-drafting'],
    ['/pull-requests', '#proposal-message', 'proposal-pull-requests'],
    ['/notifications', '#notification-email', 'email-follow-up'],
    ['/account', '#preferences-heading', 'account-preferences'],
    ['/agents', '#brief-form', 'research-agents'],
  ]) {
    const response = await page.goto(base + route, {waitUntil:'domcontentloaded'});
    if (remote && (!response?.ok() || !(await page.locator(selector).count()))) continue;
    if (!response?.ok()) throw new Error(`Feature route failed: ${route}`);
    await page.locator(selector).first().waitFor({state:'visible',timeout:20000});
    await page.screenshot({path:join(output,`${name}-desktop.png`),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,`${name}-mobile.png`),animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  // Capture the research dashboard from its exact route and a measured baseline.
  const researchResponse=await page.goto(base+'/public/law-research.html?law=HGA-031',{waitUntil:'domcontentloaded'});
  if(!remote||(researchResponse?.ok()&&await page.locator('#law-rows').count())){
    await page.locator('#law-rows button[data-law]').first().waitFor({state:'visible',timeout:25000});
    if(await page.locator('#law-rows button[data-law]').count()!==100)throw Error('Expected 100 research proposals');
    await page.locator('#run-one').click();
    await page.locator('#run-status').filter({hasText:'Complete · 1 laws'}).waitFor({timeout:30000});
    await page.screenshot({path:join(output,'law-research-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'law-research-mobile.png'),animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  // Capture the new workspace first so its artifacts survive unrelated legacy failures.
  const workspaceResponse=await page.goto(base+'/constitution?law=HGA-012&clause=implementation',{waitUntil:'domcontentloaded'});
  if(workspaceResponse?.ok()&&await page.locator('#explorer-title').count()){
    await page.locator('[data-section="HGA-012:implementation"]').waitFor({state:'visible'});
    await page.screenshot({path:join(output,'government-ide-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'government-ide-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  await page.goto(base + '/', {waitUntil: 'domcontentloaded', timeout: 45000});
  const loop = await page.locator('#journal-form').count() > 0;
  if (loop) await page.locator('#journal').waitFor({timeout: 20000});
  else if (await page.locator('#tab-helios-ai').count()) {
    await page.locator('#tab-helios-ai').waitFor({timeout: 20000});
    await page.frameLocator('#view-helios-ai').locator('body').waitFor({timeout: 30000});
  } else if (await page.locator('#screens').count()) {
    // The published bill studio is now the built homepage. Wait for its
    // fetched catalogue to render, rather than for the retired iframe tabs.
    await page.locator('#screens .law-screen').first().waitFor({state:'visible', timeout:20000});
  } else await page.locator('#hs-hero-title').waitFor({state:'visible', timeout:20000});
  await page.waitForTimeout(3000);
  await page.screenshot({path: join(output, 'desktop.png'), animations: 'disabled'});

  await page.setViewportSize({width: 390, height: 844});
  await page.waitForTimeout(700);
  await page.screenshot({path: join(output, 'mobile.png'), animations: 'disabled'});

  if (await page.locator('#world-map-feature').count()) {
    await page.setViewportSize({width: 1440, height: 1000});
    await page.goto(base + '/world-map?climate=70&cost=45&city=30&nature=60&coast=40', {waitUntil: 'domcontentloaded'});
    await page.locator('#world-hex-suitability[data-ready="true"]').waitFor({timeout: 20000});
    await page.screenshot({path: join(output, 'world-map-desktop.png'), fullPage: true, animations: 'disabled'});
    await page.setViewportSize({width: 390, height: 844});
    await page.screenshot({path: join(output, 'world-map-mobile.png'), fullPage: true, animations: 'disabled'});
    if (await page.locator('#kaleidoscope-toggle').count()) {
      await page.emulateMedia({reducedMotion: 'no-preference'});
      await page.setViewportSize({width: 1440, height: 1000});
      await page.goto(base + '/world-map?kaleidoscope=1&climate=70&cost=45&city=30&nature=60&coast=40', {waitUntil: 'domcontentloaded'});
      await page.locator('#world-hex-suitability[data-ready="true"][data-color-mode="kaleidoscope"][data-color-motion="running"]').waitFor({timeout: 20000});
      await page.screenshot({path: join(output, 'world-map-kaleidoscope-desktop.png'), fullPage: true, animations: 'disabled'});
      await page.setViewportSize({width: 390, height: 844});
      await page.screenshot({path: join(output, 'world-map-kaleidoscope-mobile.png'), fullPage: true, animations: 'disabled'});
      await page.emulateMedia({reducedMotion: 'reduce'});
    }
    await page.goto(base + '/', {waitUntil: 'domcontentloaded'});
  }

  if(await page.locator('#pr-compose-open').count()){
    await page.goto(base+'/workshop?compose=pr',{waitUntil:'domcontentloaded'});
    await page.locator('#pr-title').fill('Improve the childcare simulator');
    await page.locator('#pr-message').fill('Show the hourly rate and subsidy side by side with a short explanation of the estimated public cost.');
    await page.screenshot({path:join(output,'message-pr-mobile.png'),animations:'disabled'});
    await page.setViewportSize({width:1440,height:900});
    await page.locator('#pr-compose-form button[type=submit]').click();
    await page.screenshot({path:join(output,'message-pr-review.png'),animations:'disabled'});
    await page.locator('#pr-destination').selectOption('github');
    await page.screenshot({path:join(output,'message-pr-github.png'),animations:'disabled'});
    await page.locator('#pr-compose-close').click();
    await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  }
  await page.setViewportSize({width: 1440, height: 900});
  // The homepage lab embeds the board behind a tab, so capture the standalone atlas unless it is already showing.
  if (!(await page.locator('#law-tiles').isVisible())) await page.goto(base + '/original-atlas',{waitUntil:'domcontentloaded'});
  if (await page.locator('#law-tiles').count()) {
    await page.locator('#law-tiles .law-tile').first().waitFor({state:'visible'});
    await page.locator('#laws-workbench').scrollIntoViewIfNeeded();
    await page.screenshot({path: join(output,'law-atlas.png'), animations:'disabled'});
    if(await page.locator('#cannabis-budget').isVisible()) {
      await page.locator('#cannabis-budget').screenshot({path:join(output,'cannabis-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:390,height:844});
      await page.locator('#cannabis-budget').screenshot({path:join(output,'cannabis-mobile.png'),animations:'disabled'});
      await page.setViewportSize({width:1440,height:900});
      await page.locator('[data-law="HGA-031"]').click();
    }
    if(await page.locator('#childcare-budget').isVisible()) {
      await page.locator('#childcare-budget').screenshot({path:join(output,'childcare-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:390,height:844});
      await page.locator('#childcare-budget').screenshot({path:join(output,'childcare-mobile.png'),animations:'disabled'});
      await page.setViewportSize({width:1440,height:900});
    }
    await page.locator('#law-search').fill('HGA-011');
    await page.locator('[data-law="HGA-011"]').click();
    await page.locator('#law-input-reach').fill('90');
    await page.screenshot({path: join(output,'law-simulator.png'), animations:'disabled'});
    await page.locator('#law-search').fill('');
  }
  if (loop) {
    await page.goto(base + '/', {waitUntil:'domcontentloaded'});
    // Never submit to a real deployment; these screenshots stop at the editable draft.
    await page.locator('#example').click();
    await page.locator('#journal-form button[type=submit]').click();
    await page.locator('#outcome').fill('Accessible, comfortable bus stops.');
    await page.locator('#approach').fill('Test shaded stops on a voluntary city pilot.');
    await page.screenshot({path: join(output, 'synthesis.png'), fullPage: true, animations: 'disabled'});
    await page.locator('#synthesis-form button[type=submit]').click();
    await page.screenshot({path: join(output, 'proposal.png'), fullPage: true, animations: 'disabled'});
  }
  if (await page.locator('#mode-government').count()) {
    await page.locator('#mode-government').click();
    await page.screenshot({path: join(output, 'government-needs.png'), fullPage: true, animations: 'disabled'});
    await page.locator('#gov-example').click();
    await page.locator('#gov-authority').fill('Municipal transport authority (example)');
    await page.locator('#gov-evidence').fill('Study heat exposure at stops, shelter costs and maintenance options.');
    await page.locator('#gov-dissent').fill('Consult riders and disability advocates; test equitable placement.');
    await page.screenshot({path: join(output, 'government-evaluate.png'), fullPage: true, animations: 'disabled'});
    await page.locator('#gov-evaluate button[type=submit]').click();
    await page.locator('#gov-disposition').selectOption('Request more evidence');
    await page.locator('#gov-reason').fill('Compare accessible shelters and consult riders before recommending a pilot.');
    await page.locator('#gov-owner').fill('Transport planning team (example)');
    await page.screenshot({path: join(output, 'government-response.png'), fullPage: true, animations: 'disabled'});
    await page.locator('#gov-respond button[type=submit]').click();
    await page.locator('#gov-date').fill('2027-02-01');
    await page.screenshot({path: join(output, 'government-measure.png'), fullPage: true, animations: 'disabled'});
    await page.locator('#gov-measure button[type=submit]').click();
    await page.locator('#citizen-feedback').waitFor({state:'visible'});
    await page.screenshot({path: join(output, 'citizen-feedback.png'), fullPage: true, animations: 'disabled'});
  }
  if (await page.locator('#docs-open').count()) {
    await page.goto(base + '/workshop?review=practice', {waitUntil:'domcontentloaded'});
    await page.locator('#constitution-list .clause-card').first().waitFor({state:'visible'});
    await page.locator('#journal').fill('Our bus stops need accessible shade. Everyone should have a comfortable commute.');
    await page.locator('#review-match').click();
    // Only local practice controls; no connection or public writes.
    await page.locator('[data-clause-vote="support"]').click();
    await page.locator('#clause-comment').fill('Example: prioritize stops with the highest heat exposure.');
    await page.locator('#post-comment').click();
    await page.screenshot({path: join(output, 'constitution-workbench.png'), fullPage: true, animations: 'disabled'});
    await page.locator('#docs-open').click();
    await page.locator('#docs-drawer').waitFor({state:'visible'});
    await page.screenshot({path: join(output, 'docs-drawer.png'), animations: 'disabled'});
    if (await page.locator('#docs-viewer').count()) {
      await page.locator('#docs-links a[data-experience="Neighborhood Consensus"]').click();
      await page.frameLocator('#docs-frame').locator('body').waitFor({state:'visible'});
      await page.screenshot({path: join(output, 'docs-iframe.png'), animations: 'disabled'});
    }
    await page.locator('#docs-close').click();
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path: join(output, 'constitution-mobile.png'), fullPage: true, animations: 'disabled'});
    await page.setViewportSize({width:1440,height:900});
  }
  if (await page.locator('#mystery-link').count()) {
    await page.goto(base + '/public/mystery.html',{waitUntil:'domcontentloaded'});
    await page.locator('#scene-title').waitFor({state:'visible'});
    await page.screenshot({path:join(output,'mystery.png'),animations:'disabled'});
    for(const next of ['ledger','receipts','import','decision'])await page.locator('[data-next="'+next+'"]').click();
    await page.screenshot({path:join(output,'mystery-evidence.png'),animations:'disabled'});
    await page.goto(base + '/', {waitUntil:'domcontentloaded'});
  }
  const mailTab = page.locator('#tab-mail');
  if (await mailTab.count()) {
    // Never unlock the operator console or enter any credentials.
    await mailTab.click();
    await page.frameLocator('#view-mail').getByRole('heading', {name: 'Helios · Mail'}).waitFor({timeout: 20000});
    await page.screenshot({path: join(output, 'mail.png'), animations: 'disabled'});
  } else {
    console.log('Mail tab is absent in this historical PR; skipping that screenshot.');
  }
  await page.goto(base + '/grid', {waitUntil:'domcontentloaded'});
  if (await page.locator('#generate').count()) {
    if (await page.locator('#story-open').count()) {
      await page.locator('#story-open').click();
      await page.locator('#story-modal').waitFor({state:'visible'});
      await page.screenshot({path:join(output,'grid-story-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:join(output,'grid-story-mobile.png'),animations:'disabled'});
      await page.locator('#story-close').click();
      await page.setViewportSize({width:1440,height:900});
      await page.goto(base + '/grid?story=population', {waitUntil:'domcontentloaded'});
      if (await page.locator('#population-chamber').count()) {
        await page.locator('#population-chamber').waitFor({state:'visible'});
        await page.locator('#population-chamber').scrollIntoViewIfNeeded();
        await page.screenshot({path:join(output,'grid-population-desktop.png'),animations:'disabled'});
        await page.setViewportSize({width:390,height:844});
        await page.locator('#population-chamber').scrollIntoViewIfNeeded();
        await page.screenshot({path:join(output,'grid-population-mobile.png'),animations:'disabled'});
        await page.locator('#story-close').click();
        await page.setViewportSize({width:1440,height:900});
      }
    }
    await page.locator('#generate').click({timeout:15000});
    await page.locator('[data-preset="all"]').click();
    await page.locator('#inspect').click();
    await page.locator('[data-prompt]').first().click();
    await page.screenshot({path:join(output,'grid-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'grid-mobile.png'),fullPage:true,animations:'disabled'});
  }
  // Historical preview backfills may not have the new public page.
  await page.goto(base + '/', {waitUntil:'domcontentloaded'});
  if (!(await page.locator('[aria-labelledby="law-assembly-title"]').count())) await page.goto(base + '/original-atlas',{waitUntil:'domcontentloaded'});
  if (await page.locator('[aria-labelledby="law-assembly-title"]').count()) {
    await page.setViewportSize({width:1440,height:900});
    await page.locator('[aria-labelledby="law-assembly-title"]').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'law-assembly-index.png'),animations:'disabled'});
    await page.goto(base + '/public/helios-law-assembly.html',{waitUntil:'domcontentloaded'});
    for (const id of ['homes','places','water']) {
      const scene=page.locator('#'+id);
      await scene.locator('.finish').click();
      await page.waitForFunction(id=>document.querySelector('#'+id+' .pct')?.textContent==='100% ASSEMBLED',id);
      await page.screenshot({path:join(output,'law-assembly-'+id+'.png'),animations:'disabled'});
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('#water .replay').click();
    await page.waitForFunction(()=>document.querySelector('#water .pct')?.textContent==='00% ASSEMBLED');
    await page.screenshot({path:join(output,'law-assembly-mobile.png'),animations:'disabled'});
  }
  await page.goto(base + '/lunch', {waitUntil:'domcontentloaded'});
  if (await page.locator('#restaurants [data-place="yark"]').count()) {
    await page.locator('[data-place="yark"]').click();
    await page.locator('[data-place="phat"]').click();
    await page.locator('[data-place="yark"]').click();
    await page.locator('[data-place="yark"]').click();
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:join(output,'lunch-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'lunch-mobile.png'),fullPage:true,animations:'disabled'});
  }
  // Public futures fullscreen story, when present in this preview.
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  if(!(await page.locator('#law-futures-title').count())) await page.goto(base + '/original-atlas',{waitUntil:'domcontentloaded'});
  if(await page.locator('#law-futures-title').count()){
    await page.setViewportSize({width:1440,height:900});
    await page.goto(base+'/public/helios-futures.html',{waitUntil:'domcontentloaded'});
    await page.locator('.world').last().waitFor({state:'attached'});
    for(const [id,name] of [['city','city'],['decisions','branches'],['outcomes','street']]){
      if(id==='outcomes')await page.locator('.world').nth(36).click();
      await page.locator('nav a[href="#'+id+'"]').click();
      await page.waitForFunction(id=>{const stage=document.querySelector('#'+id+' .stage');if(!stage)return false;const r=stage.getBoundingClientRect();return r.top>=-2&&r.top<=58&&r.bottom>=innerHeight-5;},id);
      await page.screenshot({path:join(output,'futures-'+name+'.png'),animations:'disabled'});
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('nav a[href="#decisions"]').click();
    await page.screenshot({path:join(output,'futures-mobile.png'),animations:'disabled'});
  }
  // Capture the actual playable Rainbow Pensieve, not only the homepage card.
  await page.goto(base + '/', {waitUntil:'domcontentloaded'});
  if (await page.locator('#rainbow-pensieve-link').count()) {
    await page.setViewportSize({width:1440,height:900});
    await page.goto(base + '/public/rainbow-pensieve.html', {waitUntil:'domcontentloaded'});
    await page.locator('#garden-population').waitFor({state:'visible'});
    await page.waitForFunction(() => {
      const status=document.getElementById('garden-view-status');
      return status && !status.textContent.startsWith('Loading');
    }, {timeout:30000}).catch(() => {});
    await page.locator('[data-spell="chorus"]').click();
    await page.locator('#cast').click();
    await page.locator('#garden-viewport, #garden-map').filter({visible:true}).first().scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'rainbow-pensieve-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.locator('#scene-title').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'rainbow-pensieve-mobile.png'),animations:'disabled'});
  }
  // Research evidence is retained in the capture artifact. The trusted publisher
  // on main has its own filename allowlist; a PR cannot expand that allowlist.
  await page.goto(base + '/', {waitUntil:'domcontentloaded'});
  if (await page.locator('#research-entry-title').count()) {
    await page.setViewportSize({width:1440,height:1000});
    await page.goto(base + '/research', {waitUntil:'domcontentloaded'});
    await page.locator('#agent-grid [data-task]').first().waitFor({state:'visible'});
    await page.waitForFunction(() => !document.getElementById('save-status')?.textContent.includes('Loading'));
    await page.screenshot({path:join(output,'research-desktop.png'),animations:'disabled'});
    await page.locator('#keyframes').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'keyframe.png'),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.goto(base + '/research', {waitUntil:'domcontentloaded'});
    await page.locator('#agent-grid [data-task]').first().waitFor({state:'visible'});
    await page.waitForFunction(() => !document.getElementById('save-status')?.textContent.includes('Loading'));
    await page.screenshot({path:join(output,'research-mobile.png'),animations:'disabled'});
    await page.locator('#keyframes').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'keyframe-mobile.png'),animations:'disabled'});
    // The optional account panel is public UI. Never enter credentials or send
    // login email during visual capture; guests can dismiss it and keep working.
    if (await page.locator('[data-open-login]').count()) {
      await page.setViewportSize({width:1440,height:1000});
      await page.goto(base + '/research?open_login=1#coordinator', {waitUntil:'domcontentloaded'});
      await page.locator('#helios-account-dialog').waitFor({state:'visible'});
      await page.waitForFunction(() => !document.getElementById('helios-account-status')?.textContent.includes('Checking'));
      await page.screenshot({path:join(output,'optional-login-desktop.png'),animations:'disabled'});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:join(output,'optional-login-mobile.png'),animations:'disabled'});
      await page.locator('#helios-account-guest').click();
    }
  }
  // The launch dashboard is a public, source-controlled evidence view. Older
  // preview backfills may not contain it; no data is submitted by this capture.
  await page.goto(base + '/launch', {waitUntil:'domcontentloaded'});
  if (await page.locator('[data-launch-progress]').count()) {
    await page.locator('[data-launch-task]').last().waitFor({state:'visible'});
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:join(output,'launch-dashboard-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'launch-dashboard-mobile.png'),fullPage:true,animations:'disabled'});
  }
  await page.goto(base + '/contribute', {waitUntil:'domcontentloaded'});
  if (await page.locator('#paths').count()) {
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:join(output,'contribute-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'contribute-mobile.png'),fullPage:true,animations:'disabled'});
  }
  // Everyone blogs: the Helios line builder with Free Weed picked, and the blog
  // board. Previews without the shared database show the builder only.
  await page.goto(base + '/blogs?support=FREE-WEED', {waitUntil:'domcontentloaded'});
  if (await page.locator('#law-picker').count()) {
    await page.waitForFunction(() => !document.querySelector('#backend-status')?.textContent.startsWith('Loading'), null, {timeout: 20000});
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:join(output,'blogs-desktop.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'blogs-mobile.png'),fullPage:true,animations:'disabled'});
  }
  // Apps: the four sites side by side in live iframes. A frame shows once its page
  // loads, or after 6 s, so a slow site cannot hold up the capture.
  await page.goto(base + '/apps', {waitUntil:'domcontentloaded'});
  if (await page.locator('#grid .app').count()) {
    await page.setViewportSize({width:1440,height:900});
    await page.waitForFunction(() => document.querySelectorAll('#grid .view.ready').length === 4, null, {timeout: 20000});
    await page.screenshot({path:join(output,'apps-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:join(output,'apps-mobile.png'),fullPage:true,animations:'disabled'});
  }
  // GitHub visualizer: GitHub's API is replayed from test/fixtures/github-api.js, so the
  // capture spends none of the runner's unsigned budget (60 requests an hour per IP) and the
  // picture does not change with the live repository.
  await routeGitHub(page);
  await page.goto(base + '/github?repo=' + FIXTURE_REPO, {waitUntil:'domcontentloaded'});
  if (await page.locator('#map').count()) {
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.setViewportSize({width:1440,height:900});
    await page.waitForFunction(() => document.querySelector('#map')?.dataset.activity === 'ready', null, {timeout: 20000});
    await settle();
    await page.screenshot({path:join(output,'github-desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await settle();
    await page.screenshot({path:join(output,'github-mobile.png'),fullPage:true,animations:'disabled'});
  }
  await page.unroute('https://api.github.com/**');
  await page.unroute('https://avatars.githubusercontent.com/**');
  // The bottom law workshop is read-only during screenshot capture.
  await page.goto(base + '/workshop', {waitUntil:'domcontentloaded'});
  if(await page.locator('#linked-laws').count()){
    await page.setViewportSize({width:1440,height:900});
    await page.locator('#ll-tiles .ll-tile').first().waitFor({state:'visible',timeout:30000});
    await page.locator('#linked-laws').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'linked-laws-desktop.png'),animations:'disabled'});
    if(await page.locator('#ll-propose').isEnabled()){
      await page.locator('#ll-propose').click();
      await page.locator('#ll-problem').fill('Bus stops need shade and accessible seating.');
      await page.locator('#ll-change').fill('Pilot shaded neighborhood bus stops.');
      await page.screenshot({path:join(output,'linked-laws-quiz.png'),animations:'disabled'});
      await page.locator('#ll-manual').click();
      await page.locator('#ll-draft-chart').scrollIntoViewIfNeeded();
      await page.screenshot({path:join(output,'linked-laws-draft.png'),animations:'disabled'});
      await page.locator('#ll-close').click();
    }
    await page.setViewportSize({width:390,height:844});
    await page.locator('#ll-title').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'linked-laws-mobile.png'),animations:'disabled'});
  }
  // Visual evidence of a durable selected-law/selected-clause URL, without writes.
  await page.goto(base+'/workshop?clause=S-002&law=HGA-012#review-title',{waitUntil:'domcontentloaded'});
  if(await page.locator('#linked-laws').count()){
    await page.setViewportSize({width:1440,height:900});
    await page.locator('#constitution-list [data-clause-id="S-002"][aria-pressed="true"]').waitFor({state:'visible'});
    await page.locator('#review-title').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'shared-review-route.png'),animations:'disabled'});
    await page.goto(base+'/workshop?clause=S-002&law=HGA-012#ll-detail',{waitUntil:'domcontentloaded'});
    await page.locator('#ll-tiles [data-law-id="HGA-012"][aria-pressed="true"]').waitFor({state:'visible'});
    await page.locator('#ll-detail').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'law-detail-route.png'),animations:'disabled'});
  }
  console.log('Captured desktop and mobile screenshots from ' + (remote ? 'Netlify deployment' : 'local PR build'));
} finally {
  await browser?.close().catch(() => {});
  if (server) {
    server.kill('SIGTERM');
    await sleep(1000);
  }
  if (dbPath) await rm(dbPath, {recursive: true, force: true}).catch(() => {});
}
