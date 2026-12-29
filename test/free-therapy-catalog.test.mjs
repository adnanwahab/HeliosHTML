import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';

const html=readFileSync(new URL('../heliosai_acts_orbit.html',import.meta.url),'utf8');
const start=html.indexOf('const STAGES='),end=html.indexOf('const esc=');
assert.ok(start>=0&&end>start,'The authored catalogue must be extractable');
const inventory=JSON.parse(runInNewContext(html.slice(start,end)+'\nJSON.stringify({all:ALL,raw:RAW})',{}, {timeout:1000}));

test('free therapy expands the existing Act 4 without duplicating or dropping any original bill',()=>{
  assert.equal(inventory.all.length,119);
  assert.equal(inventory.raw.length,100);
  const ids=inventory.all.map(b=>b.id||b.t);
  assert.equal(new Set(ids).size,119);
  for(let n=1;n<=100;n++) assert.equal(ids.filter(id=>id==='Act '+n).length,1,'Original Act '+n);
  const therapy=inventory.all.find(b=>b.id==='Act 4');
  assert.equal(therapy.t,'Free Therapy for Everyone Act');
  assert.equal(inventory.raw.find(b=>b[0]===4)[1],therapy.t);
  assert.equal(therapy.draft,true);
  assert.equal(therapy.brochure.length,6);
  assert.deepEqual(ids.slice(0,4),['DRAFT-CANNABIS','NEURAL-001','DSN-003','PNS-311']);
});

test('the integrated catalogue remains executable after adding its lazy therapy preview',()=>{
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>m[2].trim());
  for(const [,attrs,code] of scripts){
    if(/type=["']application\/(?:ld\+)?json["']/.test(attrs)) JSON.parse(code);
    else new Script(code);
  }
});
