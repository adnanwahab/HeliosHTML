import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPageDirectory,decodeLabel,isInternalPageUrl} from '../scripts/build-page-directory.mjs';

const MAX_SEQUENTIAL=50,PUBLIC_COUNT=MAX_SEQUENTIAL+2;
const source = new URL('../',import.meta.url);
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(),'helios-pages-')),out = join(root,'dist');
  t.after(() => rm(root,{recursive:true,force:true}));
  const files = {
    'index.html':'<title>Helios index</title>',
    'workshop.html':'<title>The original workshop</title>',
    'law-atlas.html':'<title>Shadowed archive</title>',
    'public/carousel.html':'<title>All &amp; everything &#x2197;</title><meta content="Browse &quot;every&quot; page" name="description">',
    'public/feature-workspace.html':'<title>Unselected shell</title>',
    'public/helios-published-laws.html':'<title>Duplicate list</title>',
    'public/chrome-learning-capture/popup.html':'<title>Extension popup</title>',
  };
  for (const file of ['public/bioreactor-neighborhood.html','public/longevity-clock.html','public/personal-event-tree.html','public/global-consensus.html','public/hogsmeade-in-reality.html','public/molecular-combiner.html','public/museum-daily-picks.html','public/less-punishment-world.html','public/neighborhood-hows.html','public/robot-nurse-medic.html','public/private-journal-rooms.html','public/concern-to-proposal.html','public/what-would-change.html','public/public-cloud.html','public/daily-idea-voting.html','public/pensieve-spy-romance.html','public/rainbow-brain-network.html','public/city-concerts-poi.html','public/braindance-yorinobu-suite.html','public/legal-latency.html','public/replay-analyzer.html','public/fusion-reactor.html','public/inception-shared-dreams.html','public/mushroom-world.html','public/mushroom-world-garden.html','public/pachinko-systems.html','public/subsidized-babysitting.html','public/dyson-star-forge.html','public/hologram-books.html','public/gap-finder.html','public/helios-published-bills.json']) files[file] = await readFile(new URL(file,source),'utf8');
  await writeFile(join(root,'netlify.toml'),await readFile(new URL('netlify.toml',source),'utf8'));
  // A source document outside dist must never become a public directory entry.
  await writeFile(join(root,'private-notes.html'),'<title>Private notes</title>');
  await Promise.all(Object.entries(files).map(async([file,contents]) => {
    const target = join(out,file);
    await mkdir(join(target,'..'),{recursive:true});
    await writeFile(target,contents);
  }));
  return {root,out};
}

test('the public page directory keeps actual demos, distinct workspace views and Bill 100 without aliases or shells',async t => {
  const options = await fixture(t),manifest = await buildPageDirectory(options);
  assert.equal(manifest.version,1);
  assert.equal(new Set(manifest.pages.map(page => page.url)).size,manifest.pages.length);
  assert.equal(new Set(manifest.pages.map(page => page.id)).size,manifest.pages.length);
  const urls = new Set(manifest.pages.map(page => page.url));
  for (const url of ['/','/workshop','/carousel','/journal','/account','/draft','/pull-requests','/notifications','/public/bioreactor-neighborhood.html','/public/longevity-clock.html','/public/personal-event-tree.html','/public/global-consensus.html','/public/hogsmeade-in-reality.html','/public/molecular-combiner.html','/public/museum-daily-picks.html','/public/less-punishment-world.html','/public/neighborhood-hows.html','/public/robot-nurse-medic.html','/public/private-journal-rooms.html','/public/concern-to-proposal.html','/public/what-would-change.html','/public/public-cloud.html','/public/daily-idea-voting.html','/public/pensieve-spy-romance.html','/public/rainbow-brain-network.html','/public/city-concerts-poi.html','/public/braindance-yorinobu-suite.html','/public/legal-latency.html','/public/replay-analyzer.html','/public/fusion-reactor.html','/public/inception-shared-dreams.html','/public/mushroom-world.html','/public/mushroom-world-garden.html','/public/pachinko-systems.html','/public/subsidized-babysitting.html','/public/dyson-star-forge.html','/public/hologram-books.html','/public/gap-finder.html','/?bill=22','/?bill=23','/?bill=24','/?bill=25','/?bill=26','/?bill=27','/?bill=28','/?bill=29','/?bill=30','/?bill=31','/?bill=32','/?bill=33','/?bill=34','/?bill=35','/?bill=36','/?bill=37','/?bill=38','/?bill=39','/?bill=40','/?bill=41','/?bill=42','/?bill=43','/?bill=44','/?bill=45','/?bill=99','/?bill=100']) assert.ok(urls.has(url),'missing '+url);
  for (const url of ['/index.html','/workshop.html','/carosuel','/carousel/','/public/carousel.html','/law-atlas.html','/laws','/public/helios-published-laws.html','/public/feature-workspace.html','/public/chrome-learning-capture/popup.html','/private-notes.html']) assert.equal(urls.has(url),false,'unexpected '+url);
  assert.equal(manifest.pages.filter(page => page.category === 'Bill').length,PUBLIC_COUNT);
  assert.equal(manifest.pages.find(page => page.url === '/?bill=23').title,'Bill 23 · Making Hogsmeade in Reality');
  assert.equal(manifest.pages.find(page => page.url === '/?bill=24').title,'Bill 24 · Molecular Combiner');
  assert.equal(manifest.pages.find(page => page.url === '/?bill=25').title,'Bill 25 · Less Punishment in the World');
  assert.equal(manifest.pages.find(page => page.url === '/?bill=26').title,'Bill 26 · Measure 13 Hows in Every Neighborhood');
  assert.equal(manifest.pages.find(page => page.url === '/?bill=47').title,'Bill 47 · ZCOMBINATOR');
  assert.equal(manifest.pages.find(page => page.url === '/?bill=99').title,'Bill 99 · Digital Pensieve');
  assert.match(manifest.pages.find(page => page.url === '/public/museum-daily-picks.html').title,/Book.*Game|Game.*Book/);
  for(let number=27;number<=MAX_SEQUENTIAL;number++)assert.equal(manifest.pages.filter(page=>page.url==='/?bill='+number).length,1);
  assert.equal(urls.has('/?bill='+(MAX_SEQUENTIAL+1)),false);
  assert.equal(urls.has('/?bill=98'),false);
  assert.ok(manifest.pages.every(page => isInternalPageUrl(page.url)));
  assert.deepEqual(JSON.parse(await readFile(join(options.out,'public','helios-page-directory.json'),'utf8')),manifest);
});

test('directory labels decode basic HTML and preserve a meta description regardless of attribute order',async t => {
  const options = await fixture(t),manifest = await buildPageDirectory(options);
  const carousel = manifest.pages.find(page => page.url === '/carousel');
  assert.equal(carousel.title,'All & everything ↗');
  assert.equal(carousel.description,'Browse "every" page');
  assert.equal(decodeLabel('Biotech &times; 10 &#8212; <em>tomorrow</em>'),'Biotech × 10 — tomorrow');
});

test('page URLs cannot escape the site or point to API and private unsubscribe endpoints',() => {
  for (const url of ['https://elsewhere.example/','//elsewhere.example/','javascript:alert(1)','/../secret','/%2e%2e/secret','/public/\\elsewhere','/api/private','/email/unsubscribe?token=private','/bad%ZZ']) assert.equal(isInternalPageUrl(url),false,url);
  for (const url of ['/','/?bill=100','/public/bioreactor-neighborhood.html','/communal_science_lab_webgpu%20(1).html']) assert.equal(isInternalPageUrl(url),true,url);
});
