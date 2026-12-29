import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialDreamState,chooseDreamScene,linkDreamViews} from '../public/inception-shared-dreams.js';
test('linked software views follow one imagined scene without mutating prior state',()=>{const original=initialDreamState(),next=chooseDreamScene(original,'mira','garden');assert.deepEqual(next.views,{mira:'garden',rowan:'garden',cat:'garden'});assert.equal(original.views.mira,'library');});
test('independent views can diverge and relink to the first fictional perspective',()=>{let state=linkDreamViews(initialDreamState(),false);state=chooseDreamScene(state,'mira','sky');state=chooseDreamScene(state,'cat','garden');assert.deepEqual(state.views,{mira:'sky',rowan:'library',cat:'garden'});assert.deepEqual(linkDreamViews(state,true).views,{mira:'sky',rowan:'sky',cat:'sky'});});
test('only listed fictional perspectives and scenes are accepted',()=>{for(const[view,scene]of[['unknown','sky'],['cat','real-neural-feed']])assert.throws(()=>chooseDreamScene(initialDreamState(),view,scene));assert.throws(()=>linkDreamViews(initialDreamState(),'true'));});
