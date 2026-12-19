import test from 'node:test';
import assert from 'node:assert/strict';
import { metrics, philosophies, worlds, simulate } from '../public/civilizations/model.js';

function checkElection(result) {
  assert.equal(result.length, 100);
  let total = 0;
  for (const { votes, scores } of result) {
    assert.ok(Number.isSafeInteger(votes) && votes >= 0);
    total += votes;
    assert.equal(scores.length, metrics.length);
    assert.ok(scores.every(v => Number.isFinite(v) && v >= 0 && v <= 100));
  }
  assert.equal(total, 8_000_000_000);
}

test('ten philosophies each have ten distinct worlds', () => {
  assert.equal(philosophies.length, 10);
  assert.equal(metrics.length, 5);
  assert.equal(worlds.length, 100);
  for (const key of ['name', 'policy']) {
    assert.equal(new Set(worlds.map(w => w[key])).size, 100);
  }
  worlds.forEach((w, i) => {
    assert.equal(w.id, i);
    assert.ok(w.tradeoff && w.tradeoff.length < 100 && w.policy.length <= 150);
  });
  philosophies.forEach((_, i) => {
    assert.equal(worlds.filter(w => w.philosophy === i).length, 10);
  });
});

test('identical starting conditions split the electorate evenly', () => {
  for (const world of simulate(0)) {
    assert.deepEqual(world.scores, [50, 50, 50, 50, 50]);
    assert.equal(world.votes, 80_000_000);
  }
});

test('yearly elections conserve every vote as the leader changes', () => {
  const leaders = new Set();
  for (let year = 1; year <= 50; year++) {
    const result = simulate(year);
    checkElection(result);
    leaders.add(result.indexOf(result.reduce((a, b) => a.votes > b.votes ? a : b)));
  }
  assert.ok(leaders.size > 1);
});

test('changing priorities affects votes only and a single priority rewards its best score', () => {
  const baseline = simulate();
  const outcomes = baseline.map(w => w.scores);
  metrics.forEach((_, i) => {
    const result = simulate(50, metrics.map((_, j) => i === j ? 2 : 0));
    checkElection(result);
    assert.deepEqual(result.map(w => w.scores), outcomes);
    assert.notDeepEqual(result, baseline);
    const leader = result.reduce((a, b) => a.votes > b.votes ? a : b);
    assert.equal(leader.scores[i], Math.max(...outcomes.map(s => s[i])));
  });
});

test('zero priorities revert to baseline and rescaling preserves relative preferences', () => {
  assert.deepEqual(simulate(50, [0, 0, 0, 0, 0]), simulate());
  assert.deepEqual(simulate(50, [2, 1, 1, 1, 1]), simulate(50, [1, .5, .5, .5, .5]));
});

test('results are repeatable even after scrubbing and modifying a returned score', () => {
  const first = simulate(25);
  simulate(45);
  simulate(25)[0].scores[0] = -1;
  assert.deepEqual(simulate(25), first);
});
