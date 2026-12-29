import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Exercise the actual localResult and minds definitions embedded in the shipped page.
const html=readFileSync(new URL('../public/druid-sphere-consensus.html',import.meta.url),'utf8');
function between(start,end){
  const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
  if(a<0||b<0)throw new Error('Missing Druid Sphere source: '+start);
  return html.slice(a,b);
}
const mindsSource=between('const minds=','\nconst amendments=');
const matcherSource=between('function localResult(v)','\nfunction cards()');
const evaluate=runInNewContext(mindsSource+'\nconst reactions=Array.from({length:6},()=>["concern","amendment"]);\nlet turns=1;\n'+matcherSource+'\nlocalResult;');

test('the photographed fairness proposal is approved by all six local minds',()=>{
  const proposal='Share resources fairly. Choose voluntary participation. Protect boundaries and safety. Test ideas with evidence. Keep personal thoughts private. Allow joy and creativity.';
  expect(evaluate(proposal).map(r=>r.agrees)).toEqual([true,true,true,true,true,true]);
});

test('Sol recognizes everyday fairness wording with whole-word matching',()=>{
  for(const text of ['Share resources fairly.','Make it fair.','Promote fairness.','Seek a fairer policy.','Equal access.','Share equally.','Strive for equality.','Protect equity.','Ensure equitable access.','Distribute equitably.','Justice matters.']){
    expect(evaluate(text)[2].agrees).toBe(true);
  }
});

test('Sol does not approve negated and unrelated words by substring',()=>{
  for(const text of ['This is unfair.','No one should be equalized.','The fairy is here.','We share resources.']){
    expect(evaluate(text)[2].agrees).toBe(false);
  }
});
