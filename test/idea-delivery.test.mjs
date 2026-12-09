import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {BUILD_DATE,PROFILES,phaseRows,planForBill,normalizePlanningTarget,planningStorageKey,planningMonthLimit,etaLabel} from '../public/idea-delivery-data.js';
import {buildPlanManifest,injectDeliveryHtml,isDeliveryPage,buildDelivery} from '../scripts/build-delivery.mjs';

test('catalog identity maps standalone demos, aliases and the museum companion to their bills',()=>{
  const catalog={slots:[
    {number:15,title:null},
    {number:26,title:'Neighborhood Hows',demo:'/public/neighborhood-hows.html'},
    {number:27,title:'Robot Nurse / Medic',demo:'/public/robot-nurse-medic.html'},
    {number:99,title:'Digital Pensieve',demo:'https://digital-pensieve.fly.dev/',dailyPicksDemo:'/public/museum-daily-picks.html'}
  ]};
  const manifest=buildPlanManifest(catalog,[{url:'/research',title:'A research tool'},{url:'/journal',title:'Private journal workspace'},{url:'/public/feature-workspace.html',title:'Shared workspace shell'}],[{from:'/hows',to:'/public/neighborhood-hows.html'},{from:'/journal',to:'/public/feature-workspace.html'}]);
  assert.equal(manifest.routes['/hows'],'bill-26');
  assert.equal(manifest.routes['/public/robot-nurse-medic.html'],'bill-27');
  assert.equal(manifest.routes['/public/museum-daily-picks.html'],'bill-99');
  assert.equal(manifest.plans[manifest.routes['/journal']].title,'Private journal workspace');
  assert.equal(manifest.plans[manifest.routes['/research']].title,'A research tool');
  assert.equal(manifest.plans['bill-27'].profile,'medical');
  assert.equal(manifest.plans['bill-27'].researchDependent,true);
  assert.equal(manifest.webSnapshot,'2026-12-09');
  assert.equal(Object.keys(manifest.routes).some(route=>route.startsWith('https:')),false);
});

test('an open slot has no project ETA; available web concepts do not imply world delivery dates',()=>{
  const open=planForBill({number:15,title:null}),medical=planForBill({number:27,title:'Robot Nurse / Medic'});
  assert.equal(open.open,true);assert.equal(etaLabel(open),'ETA · No idea yet');
  assert.equal(etaLabel(medical),'ETA · Web ready · World unestimated');
  assert.match(etaLabel(medical,'2027-06'),/Your world target: June 2027/);
  assert.equal(medical.webDate,BUILD_DATE);
  assert.equal('worldDate' in medical,false);
});

test('local planning targets accept bounded months only and use separate per-idea keys',()=>{
  for(const value of ['2026-12','2027-01','2036-12'])assert.equal(normalizePlanningTarget(value),value);
  for(const value of ['',null,{},['2027-01'],'2026-11','2037-01','2027-00','2027-13','2027-01-01','<script>','2027-1'])assert.equal(normalizePlanningTarget(value),null);
  assert.equal(planningMonthLimit(),'2036-12');
  assert.notEqual(planningStorageKey('bill-99'),planningStorageKey('page:/journal'));
  assert.match(planningStorageKey('page:/journal'),/^helios\.idea-delivery\.v1\./);
});

test('illustrative Gantt phases remain inside each relative axis and never claim calendar dates',()=>{
  for(const[name,profile]of Object.entries(PROFILES)){
    const rows=phaseRows(name);assert.equal(rows.length,4);let previous=0;
    for(const row of rows){assert.equal(row.start,previous);assert.ok(row.end>row.start);assert.ok(row.end<=profile.months);assert.ok(row.left>=0&&row.left+row.width<=100);assert.equal('date' in row,false);previous=row.end;}
    assert.equal(previous,profile.months);
  }
});

test('built-page enrichment is idempotent, uses absolute assets, and excludes private trees and extension UI',()=>{
  const html='<html><head><title>Example</title></head><body><h1>Example</h1></body></html>';
  const result=injectDeliveryHtml(html,'/public/example.html');
  assert.match(result,/href="\/public\/idea-delivery\.css"/);
  assert.match(result,/src="\/public\/idea-delivery\.js"/);
  assert.equal(injectDeliveryHtml(result,'/public/example.html'),result);
  for(const path of ['/public/chrome-learning-capture/popup.html','/src/private.html','/.git/private.html','/docs/private.html','/data/records.html','/../private.html']){
    assert.equal(isDeliveryPage(path),false);assert.equal(injectDeliveryHtml(html,path),html);
  }
  assert.equal(injectDeliveryHtml('<h1>Raw fragment</h1>','/fragment.html'),'<h1>Raw fragment</h1>');
});

test('the build touches only shipped HTML and writes a public plan catalog without source files',async t=>{
  const root=await mkdtemp(join(tmpdir(),'helios-delivery-')),out=join(root,'dist');t.after(()=>rm(root,{recursive:true,force:true}));
  await mkdir(join(out,'public','chrome-learning-capture'),{recursive:true});
  const html='<html><head><title>Public example</title></head><body>Demo</body></html>';
  await writeFile(join(root,'private-notes.html'),'<title>Private note should never be scanned</title>');
  await writeFile(join(root,'netlify.toml'),'[[redirects]]\nfrom = "/demo"\nto = "/public/demo.html"\nstatus = 200\n');
  await writeFile(join(out,'index.html'),html);await writeFile(join(out,'public','demo.html'),html);
  await writeFile(join(out,'public','chrome-learning-capture','popup.html'),html);
  await writeFile(join(out,'public','helios-published-bills.json'),JSON.stringify({slots:[{number:30,title:'A support proposal',demo:'/public/demo.html'}]}));
  const result=await buildDelivery({root,out});assert.equal(result.injected,2);
  const plans=JSON.parse(await readFile(join(out,'public','idea-delivery-plans.json'),'utf8'));
  assert.equal(plans.routes['/demo'],'bill-30');
  assert.equal(Object.values(plans.plans).some(plan=>plan.title.includes('Private note')),false);
  assert.equal(await readFile(join(out,'public','chrome-learning-capture','popup.html'),'utf8'),html);
  assert.equal((await buildDelivery({root,out})).injected,0);
  await assert.rejects(buildDelivery({root,out:root}),/separate publish directory/);
});

test('delivery assets preserve HTML documents embedded inside JavaScript strings',()=>{
  const script='const child="<html><head></head><body>Inner page</body></html>";';
  const source='<html><head><title>Outer</title></head><body><script>'+script+'</script></body></html>';
  const result=injectDeliveryHtml(source,'/public/outer.html');
  assert.ok(result.includes('<script>'+script+'</script>'));
  assert.ok(result.indexOf('data-idea-delivery-bootstrap')>result.indexOf('</script>'));
  assert.equal((result.match(/data-idea-delivery-bootstrap/g)||[]).length,1);
  assert.equal(injectDeliveryHtml(result,'/public/outer.html'),result);
});
