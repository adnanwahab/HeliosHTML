import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script } from 'node:vm';

const base = resolve(import.meta.dirname ?? new URL('.', import.meta.url).pathname, '..');
const file = path => readFileSync(resolve(base,path),'utf8');
const inlineScripts = html => [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
  .map(m=>({type:m[1].match(/\btype=["']([^"']+)["']/i)?.[1]||'text/javascript',code:m[2]}))
  .filter(script=>script.code.trim());

test('Dyson page has no iframes and subdivides to 720 triangles', () => {
  const html=file('public/dyson-sphere.html');
  assert.doesNotMatch(html,/<iframe\b/i);
  assert.match(html,/var F=\[/);
  const faces=JSON.parse(html.match(/var F=(\[[^\n;]+\]);/)[1]);
  assert.equal(faces.length,20);
  const subdivision=Number(html.match(/,n=(\d+);/)[1]);
  assert.equal(faces.length*subdivision*subdivision,720);
  assert.match(html,/3\.828e26/);
});
test('Free Weed and Neural Rights lead, followed by Dyson and Pensieve, without removing the 100 original Acts', () => {
  const page=file('heliosai_acts_orbit.html');
  assert.match(page,/const ALL=\[FREE_WEED,NEURAL,DYSON,PENSIEVE311,UBI,ARCOLOGY,NITROUS,DRUID_SPHERE,ZERG_CITY,\.\.\.ACTS\];/);
  assert.match(page,/const originalList=/);
  assert.match(page,/DSN-003/);
  assert.match(page,/PNS-311/);
  const goalPage=file('helios_100_frontend_demo.html');
  assert.match(goalPage,/100 canonical editorial bills plus supplemental Bill 311/);
  assert.match(goalPage,/ACT #3 · DSN-003/);
  assert.match(goalPage,/ACT #4 · PNS-311/);
  const dataset=JSON.parse(goalPage.match(/<script id="dataset" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(dataset.goals.map(goal=>goal.id),Array.from({length:100},(_,i)=>'HGA-'+String(i+1).padStart(3,'0')));
});
test('Pages and extension scripts parse', () => {
  for (const path of ['public/dyson-sphere.html','public/pensieve-311-bill.html','public/discovery-studio.html','heliosai_acts_orbit.html','helios_100_frontend_demo.html']) {
    const scripts=inlineScripts(file(path));
    assert.ok(scripts.length>0,path+' has no inline scripts');
    scripts.forEach(({type,code},i)=>assert.doesNotThrow(
      ()=>type==='application/json'||type==='application/ld+json'?JSON.parse(code):new Script(code),
      path+':script'+i
    ));
  }
  const extensionScript=file('public/chrome-learning-capture/popup.js');
  assert.doesNotThrow(()=>new Script(extensionScript));
});
test('Chrome extension needs activeTab and storage, not broad history or host permissions', () => {
  const manifest=JSON.parse(file('public/chrome-learning-capture/manifest.json'));
  assert.equal(manifest.manifest_version,3);
  assert.deepEqual(manifest.permissions.sort(),['activeTab','storage'].sort());
  assert.equal(manifest.host_permissions,undefined);
});
test('Pensieve 311 cannot publish private notes in public preview', () => {
  const page=file('public/pensieve-311-bill.html');
  assert.match(page,/private_note:\$\("private"\)\.value/);
  assert.match(page,/PUBLIC_PREVIEW_ONLY:item/);
  assert.match(page,/not_collected/);
});
