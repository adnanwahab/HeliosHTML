// The same integer model used by Consensus World; no claims about real people.
import {AXES, BINS, CPU_BATCH, VERSION, assertBatch, cpuBatch, evaluate} from './consensus-world-engine.js';

import {CLAUSES,C04_REVISION} from './planetary-consensus-draft.js';

export const POPULATION = 8_000_000;
export const SEED = 20261201;
export const DAY = 0;
export const SAMPLE_SIZE = 60_000;
export const MODELED_CLAUSE = 'C04';
export const MODEL_AXIS = AXES.indexOf('Funding / cost');
export const V1_EFFECTS = Object.freeze([-1, 0, 0, 0, 0, 0, 0, 0]);
export const V2_EFFECTS = Object.freeze([1, 0, 0, 0, 0, 0, 0, 0]);
export const SCENARIO = 'planetary-consensus-draft-v1-to-v2';
export const REPLAY_PATH = './planetary-consensus-replay.json';
const draftFingerprint = text => {
  let key = 2166136261;
  for (let i=0; i<text.length; i++) key = Math.imul(key ^ text.charCodeAt(i), 16777619);
  return (key >>> 0).toString(16).padStart(8,'0');
};
const textForRevision = revised => JSON.stringify(CLAUSES.map(c=>[c.id,c.title,
  revised && c.id===MODELED_CLAUSE ? C04_REVISION : c.body]));
export const DRAFTS = Object.freeze({v1:draftFingerprint(textForRevision(false)),v2:draftFingerprint(textForRevision(true))});


export function verifyPair(r) {
  if (r?.scenario !== SCENARIO || r.model !== VERSION || r.population !== POPULATION
      || r.seed !== SEED || r.day !== DAY || r.clause !== MODELED_CLAUSE
      || r.drafts?.v1 !== DRAFTS.v1 || r.drafts?.v2 !== DRAFTS.v2
      || !Array.isArray(r.before) || !Array.isArray(r.after)
      || !Array.isArray(r.effects?.v1) || !Array.isArray(r.effects?.v2)
      || r.effects.v1.join() !== V1_EFFECTS.join() || r.effects.v2.join() !== V2_EFFECTS.join()
      || !Array.isArray(r.matrix) || r.matrix.length !== 9
      || ![...r.before, ...r.after, ...r.matrix].every(n => Number.isSafeInteger(n) && n >= 0)
      || r.before.length !== 3 || r.after.length !== 3
      || r.before.reduce((a,b) => a+b,0) !== POPULATION || r.after.reduce((a,b) => a+b,0) !== POPULATION) {
    throw new Error('Invalid replay metadata or totals.');
  }
  for (let i=0;i<3;i++) {
    if (r.matrix[i*3] + r.matrix[i*3+1] + r.matrix[i*3+2] !== r.before[i]
        || r.matrix[i] + r.matrix[i+3] + r.matrix[i+6] !== r.after[i]) {
      throw new Error('Matched vote transitions do not reconcile.');
    }
  }
  return r;
}

export function runMatched(progress=()=>{}, inspect=cpuBatch) {
  const bins = Array(BINS).fill(0);
  for (let start=0; start<POPULATION; start+=CPU_BATCH) {
    const count=Math.min(CPU_BATCH,POPULATION-start);
    const batch=inspect({start, count, effects:V2_EFFECTS, prior:V1_EFFECTS, seed:SEED, day:DAY, compare:true});
    assertBatch(batch,count,true);
    for (let i=0;i<BINS;i++) bins[i]+=batch[i];
    if ((start/CPU_BATCH)%32===0 || start+count===POPULATION) progress(start+count);
  }
  const matrix=bins.slice(3,12);
  const before=Array.from({length:3},(_,i)=>matrix[i*3]+matrix[i*3+1]+matrix[i*3+2]);
  return verifyPair({scenario:SCENARIO, model:VERSION, population:POPULATION, seed:SEED, day:DAY,
    clause:MODELED_CLAUSE, drafts:DRAFTS, effects:{v1:[...V1_EFFECTS],v2:[...V2_EFFECTS]}, before, after:bins.slice(0,3), matrix});
}

export function sampleVote(i,revision) {
  if (!Number.isInteger(i)||i<0||i>=SAMPLE_SIZE) throw new Error('Invalid sample index.');
  const id=Math.floor((i+0.5)*POPULATION/SAMPLE_SIZE);
  return evaluate(id,revision===2?V2_EFFECTS:V1_EFFECTS,SEED,DAY,false).vote;
}
