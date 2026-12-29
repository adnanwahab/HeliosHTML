import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {warp} from '../public/foldspace/world.js';
const get=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');

test('Foldspace is a second experience for the shared dreams bill',()=>{
 const catalog=JSON.parse(get('helios-published-bills.json'));
 const dream=catalog.slots.find(b=>b.number===40);
 assert.equal(dream.demo,'/public/inception-shared-dreams.html');
 assert.equal(dream.foldspaceDemo,'/public/foldspace/');
 assert.ok(get('inception-shared-dreams.html').includes('href="'+dream.foldspaceDemo+'"'));
 const studio=get('helios-published-laws.html');
 assert.ok(studio.includes("n===40&&b.foldspaceDemo==='"+dream.foldspaceDemo+"'"));
 assert.ok(studio.includes("scene.src=link.href+'?embed=1'"));
 assert.match(get('foldspace/index.html'),/href="\/\?bill=40"/);
});

test('The train follows the curved railway onto the ceiling',()=>{
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5);
 const base=warp(8,6.5,0),wall=warp(8+37*Math.PI/2,6.5,0),sky=warp(8+37*Math.PI,6.5,0);
 near(base.x,8);near(base.y,6.5);near(wall.x,38.5);near(wall.y,37);
 near(sky.x,8);near(sky.y,67.5);near(sky.a,Math.PI);
});

test('All three chapters use local render assets',()=>{
 const page=get('foldspace/index.html');
 for(const name of ['The Fold','Skybridge','Mirrorfall'])assert.ok(page.includes(name));
 for(const f of ['style.css','sky.png','fonts/sans.woff2','fonts/title.woff2','vendor/three.module.min.js','vendor/three.core.min.js','main.js','mirrors.js','rail.js','world.js','city.js']){
   assert.ok(readFileSync(new URL('../public/foldspace/'+f,import.meta.url)).length>0,f);
 }
});
