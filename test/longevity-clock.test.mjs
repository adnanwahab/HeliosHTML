import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlan,DEFAULT_TRACKS,exportPlan,HORIZON,tracksInYear,updateTrackWindow,validateWindow} from '../public/longevity-clock.js';

test('the ten-year plan separates five research tracks from the fictional creature design',()=>{
 const plan=createPlan();
 assert.deepEqual(HORIZON,{start:2027,end:2036});
 assert.equal(HORIZON.end-HORIZON.start+1,10);
 assert.equal(plan.tracks.length,6);
 assert.equal(new Set(plan.tracks.map(track=>track.id)).size,6);
 assert.equal(plan.tracks.filter(track=>track.kind==='research').length,5);
 assert.equal(plan.tracks.filter(track=>track.kind==='fiction').length,1);
 for(const track of plan.tracks){validateWindow(track.start,track.end);assert.ok(track.questions.length>0);}
 assert.equal(tracksInYear(plan,2027).some(track=>track.id==='clinical'),false);
 assert.equal(tracksInYear(plan,2036).some(track=>track.id==='clinical'),true);
});

test('editing one planning window preserves the other tracks and includes both endpoints',()=>{
 const original=createPlan(), edited=updateTrackWindow(original,'evidence',2029,2031);
 assert.equal(original.tracks.find(track=>track.id==='evidence').start,2027);
 assert.equal(edited.tracks.find(track=>track.id==='evidence').start,2029);
 assert.deepEqual(edited.tracks.filter(track=>track.id!=='evidence'),original.tracks.filter(track=>track.id!=='evidence'));
 assert.equal(tracksInYear(edited,2028).some(track=>track.id==='evidence'),false);
 assert.equal(tracksInYear(edited,2029).some(track=>track.id==='evidence'),true);
 assert.equal(tracksInYear(edited,2031).some(track=>track.id==='evidence'),true);
 assert.equal(tracksInYear(edited,2032).some(track=>track.id==='evidence'),false);
 assert.deepEqual(validateWindow(2036,2036),{start:2036,end:2036});
});

test('invalid dates cannot create a reversed or out-of-horizon research window',()=>{
 for(const [start,end] of [[2026,2030],[2030,2037],[2034,2033],[2027.5,2029],['2027',2030],[NaN,2030],[2027,Infinity]])assert.throws(()=>validateWindow(start,end));
 assert.throws(()=>updateTrackWindow(createPlan(),'invented-track',2027,2030));
 assert.throws(()=>tracksInYear(createPlan(),2040));
});

test('JSON export preserves edited windows and labels the output as project planning',()=>{
 let plan=updateTrackWindow(createPlan(),'methods',2028,2032);plan.selectedYear=2033;
 const exported=JSON.parse(JSON.stringify(exportPlan(plan)));
 assert.equal(exported.selectedYear,2033);
 assert.deepEqual(exported.horizon.start,2027);
 assert.equal(exported.tracks.find(track=>track.id==='methods').end,2032);
 assert.match(exported.horizon.interpretation,/no lifespan measurement or clinical deadline forecast/i);
 assert.match(exported.creature,/fantasy artwork/);
 exported.tracks[0].questions.push('An exported edit');
 assert.equal(plan.tracks[0].questions.length,DEFAULT_TRACKS[0].questions.length);
});

test('the page supplies an accessible fallback, ten year columns and a historical primary source',()=>{
 const html=readFileSync(new URL('../public/longevity-clock.html',import.meta.url),'utf8');
 assert.match(html,/id="creature-fallback"/);
 assert.match(html,/id="model-status" role="status"/);
 assert.match(html,/id="retry-model"/);
 assert.match(html,/id="creature-stage"[^>]*tabindex="0"/);
 for(let year=2027;year<=2036;year++)assert.ok(html.includes(`scope="col" data-year="${year}"`));
 assert.ok(html.includes('https://www.fda.gov/news-events/press-announcements/fda-approves-first-gene-therapies-treat-patients-sickle-cell-disease'));
 assert.ok(html.includes('./bioreactor-neighborhood.html'));
 assert.ok(html.includes('/lunar-city-design-challenge'));
});
