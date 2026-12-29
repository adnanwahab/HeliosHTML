import { readFileSync } from 'node:fs';
import { test, expect } from 'bun:test';

const studio = readFileSync(new URL('../public/pensieve-studio.html', import.meta.url), 'utf8');
const registry = JSON.parse(readFileSync(new URL('../public/pensieve-bill-exhibits.json', import.meta.url), 'utf8'));
const filename = 'sensory-reality-puppet-theater.html';

test('Pensieve Studio points to the canonical Digital Pensieve painting', () => {
  expect(studio).toContain('id="perception-chamber"');
  expect(studio).toContain('https://digital-pensieve.fly.dev/?painting=' + filename);
  expect(studio).toContain('https://digital-pensieve.fly.dev/visualizations/' + filename);
});

test('Pensieve bill #2 links to the same new painting', () => {
  const bill2 = registry.bills.find(entry => entry.bill === 2);
  expect(bill2).toBeDefined();
  expect(bill2.exhibits.find(exhibit => exhibit.path === '/visualizations/' + filename)).toMatchObject({
    title: 'The Perception Chamber',
    kind: 'related',
    embed: true
  });
});
