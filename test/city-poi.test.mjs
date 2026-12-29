import {test} from 'node:test';
import assert from 'node:assert/strict';
import {POI_PATTERNS,wrapPhase,poiPose,projectPoiPoint} from '../public/city-poi-math.js';
test('all LED poi studies produce two finite, bounded heads and hands across time and phase',()=>{
  for(const pattern of POI_PATTERNS)for(const time of [-1,0,.15,.5,1,10])for(const phase of [-360,0,90,360,725]){
    const pose=poiPose(pattern,time,phase);assert.equal(pose.heads.length,2);assert.equal(pose.hands.length,2);
    for(const point of [...pose.heads,...pose.hands])assert.ok(point.length===3&&point.every(value=>Number.isFinite(value)&&Math.abs(value)<2));
  }
});
test('pattern, time, and relative phase visibly alter the study instead of returning a fixed path',()=>{
  assert.notDeepEqual(poiPose('butterfly',.17).heads,poiPose('weave',.17).heads);
  assert.notDeepEqual(poiPose('weave',.17).heads,poiPose('split',.17).heads);
  assert.notDeepEqual(poiPose('butterfly',0).heads,poiPose('butterfly',.2).heads);
  assert.deepEqual(poiPose('butterfly',.2,90).heads[0],poiPose('butterfly',.2,0).heads[0]);
  assert.notDeepEqual(poiPose('butterfly',.2,90).heads[1],poiPose('butterfly',.2,0).heads[1]);
});
test('phase wraps consistently and invalid controls do not feed NaN into a renderer',()=>{
  assert.equal(wrapPhase(-90),270);assert.equal(wrapPhase(450),90);
  assert.deepEqual(poiPose('split',.3,720),poiPose('split',.3,0));
  assert.throws(()=>poiPose('unknown',0));assert.throws(()=>poiPose('weave',NaN));assert.throws(()=>poiPose('weave',0,Infinity));
});
test('perspective projection responds to depth, camera orbit, and aspect ratio',()=>{
  const front=projectPoiPoint([1,0,0],{yaw:0,pitch:0,distance:5,aspect:1});
  const far=projectPoiPoint([1,0,2],{yaw:0,pitch:0,distance:5,aspect:1});assert.ok(front[0]>far[0]);
  assert.notDeepEqual(projectPoiPoint([1,.5,.2],{yaw:0}),projectPoiPoint([1,.5,.2],{yaw:.8}));
  assert.equal(projectPoiPoint([1,0,0],{yaw:0,pitch:0,distance:5,aspect:2})[0],front[0]/2);
  assert.equal(projectPoiPoint([0,0,-10],{yaw:0,pitch:0,distance:5}),null);
});
