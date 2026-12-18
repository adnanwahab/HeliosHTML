import { test, expect } from 'bun:test';
import { cities } from '../src/planetary-atlas/cities.js';
import { simulate } from '../src/planetary-atlas/futures.js';

test('all 52 city stories support the 100 scenario comparison', async () => {
  expect(new Set(cities.map((c) => c.name)).size).toBe(52);
  for (const [i, c] of cities.entries()) {
    expect(c.entry && c.law && c.proposal).toBeTruthy();
    const { runs } = await simulate(i + 1);
    expect(runs).toHaveLength(100);
    expect(
      runs.every(
        (value, j) =>
          value >= 0 && value <= 1 && (j % 10 === 0 || value >= runs[j - 1]) && (j < 10 || value >= runs[j - 10]),
      ),
    ).toBe(true);
  }
});
