// Authored examples, not sensor observations or model-generated inferences.
export const REPLAY_SCENES=Object.freeze({
 cooking:{title:'Cooking with Mom',records:[
  {at:'00:00',title:'Choose the recipe together.',observation:'Two fictional people look at the recipe on the kitchen counter.',question:'What are we trying to make?',feedback:'Agree on the goal before dividing the work. In a real replay, ask each person rather than infer their intentions.'},
  {at:'00:40',title:'Divide the preparation.',observation:'One person prepares vegetables while the other reads the next instruction.',question:'Who has the next step?',feedback:'A short check-in could make the handoff clearer. This coaching line is an authored example.'},
  {at:'02:10',title:'Two hands, one pan.',observation:'Both people reach toward the same pan at the same moment.',question:'Could we make the handoff easier?',feedback:'Try asking who would like to handle the next step. Coordination can be a conversation rather than a score.'},
  {at:'03:30',title:'Pause and compare notes.',observation:'The pair stops to look at the recipe again.',question:'What would you do differently next time?',feedback:'Choose one small change together. The recording alone cannot tell us how either person felt.'}
 ]},
 keys:{title:'Where did I lose my keys?',records:[
  {at:'00:00',title:'Arriving home.',observation:'In this fictional record, the keys are visible in a hand near the front door.',question:'What is actually visible?',feedback:'Begin with an observable detail and a timestamp.',object:'keys',location:'In a hand by the front door'},
  {at:'01:20',title:'Set the bag down.',observation:'A bag is placed beside the entry console. The keys are outside the recorded view.',question:'Where is the gap?',feedback:'Mark the missing view instead of filling it with a confident guess.'},
  {at:'02:00',title:'The last clear sighting.',observation:'The keys are placed on the entry console in the example scene.',question:'Where were they last observed?',feedback:'The last observed location is a useful place to check; it is not proof of the current location.',object:'keys',location:'On the entry console'},
  {at:'05:15',title:'Looking for them later.',observation:'Someone checks a pocket. The entry console is no longer in the recording.',question:'What can we say with confidence?',feedback:'We can point to the last clear observation and say that later movements are unknown.'}
 ]}
});
export function recordAt(scene,index){const records=REPLAY_SCENES[scene]?.records;if(!records)return null;const n=Number.isFinite(Number(index))?Math.trunc(Number(index)):0;return records[Math.max(0,Math.min(records.length-1,n))];}
export function lastObservedObject(scene,object,index){const records=REPLAY_SCENES[scene]?.records;if(!records)return null;const selected=recordAt(scene,index),limit=records.indexOf(selected);return records.slice(0,limit+1).filter(record=>record.object===object&&record.location).at(-1)||null;}
