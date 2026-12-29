import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from '../public/foldspace/vendor/three.module.min.js';
import {createRail} from '../public/foldspace/rail.js';
import {warp} from '../public/foldspace/world.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} should be near ${b}`);
const end=8+37*Math.PI;

test('zero fold is flat across the entire railway, with no minimum bend',()=>{
  for(const x of [-98,8,48,end,200,222]){
    assert.deepEqual(warp(x,6.5,3,0),{x,y:6.5,z:3,a:0});
  }
  near(warp(82,0,0,1e-8).y,74e-8);
});

test('the far shore follows the final tangent and the rail stays above local ground',()=>{
  for(const fold of [.25,.5,.75,1]){
    const a=Math.PI*fold, radius=37/fold, c=Math.cos(a), s=Math.sin(a);
    const shore=warp(end+30,0,1,fold), track=warp(end+30,6.5,1,fold);
    near(shore.a,a);
    near(shore.x,8+radius*s+30*c);
    near(shore.y,radius*(1-c)+30*s);
    near(track.x-shore.x,-6.5*s);
    near(track.y-shore.y,6.5*c);
  }
});

test('moving the fold back to zero restores track and train transforms',()=>{
  const scene=new Scene();
  let fold=0;
  const update=createRail(scene,(x,y,z)=>warp(x,y,z,fold));
  const snapshot=()=>{
    update(105);
    return scene.children.map(mesh=>mesh.instanceMatrix.array.slice(0,16*mesh.count));
  };
  const flat=snapshot();
  for(fold of [.01,.5,1]){
    const bent=snapshot();
    assert.ok(bent.every(buffer=>buffer.every(Number.isFinite)));
    assert.notDeepEqual(bent,flat);
  }
  fold=0;
  assert.deepEqual(snapshot(),flat);
});
