import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeIdeaDraft,publicIdeaUrl,DRAFT_LIMITS,DRAFT_KEY} from '../public/daily-idea-voting.js';

test('public review opens the intended GitHub draft with literal text and no extra private fields',()=>{
  const draft={idea:'A quiet room & a <script> story',why:'Neighbors ask: "What could we try?"',first:'Ask one library.\nHear objections.',privateJournal:'Do not include me'};
  const url=new URL(publicIdeaUrl(draft));
  assert.equal(url.origin,'https://github.com');
  assert.equal(url.pathname,'/adnanwahab/HeliosHTML/issues/new');
  assert.equal(url.searchParams.get('title'),'[Daily idea] '+draft.idea);
  assert.ok(url.searchParams.get('body').includes(draft.why));
  assert.ok(url.searchParams.get('body').includes(draft.first));
  assert.equal(url.searchParams.get('body').includes(draft.privateJournal),false);
  assert.match(url.searchParams.get('body'),/not a recorded public vote or an approved project/);
});

test('a public idea needs a name; optional context and incomplete local drafts remain supported',()=>{
  assert.throws(()=>publicIdeaUrl({idea:'  '}),/name first/);
  assert.deepEqual(normalizeIdeaDraft({idea:' A small idea '}),{idea:'A small idea',why:'',first:''});
  assert.deepEqual(normalizeIdeaDraft({}, {requireIdea:false}),{idea:'',why:'',first:''});
  for(const value of [null,[],{idea:42},{idea:'x'.repeat(101)}])assert.throws(()=>normalizeIdeaDraft(value));
  assert.match(DRAFT_KEY,/^helios\.daily-idea-voting\.v1\./);
});

test('maximum-length non-Latin text fits a practical issue-composer URL',()=>{
  const draft=Object.fromEntries(Object.entries(DRAFT_LIMITS).map(([key,size])=>[key,'界'.repeat(size)]));
  assert.ok(publicIdeaUrl(draft).length<8000);
  for(const[field,size]of Object.entries(DRAFT_LIMITS))assert.throws(()=>publicIdeaUrl({...draft,[field]:'x'.repeat(size+1)}));
});
