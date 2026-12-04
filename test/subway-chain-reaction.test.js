import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const source = name => readFileSync(join(root, name), 'utf8');

test('Maple St chain reaction sits on the homepage right above Rainbow Brain', () => {
  const index = source('index.html');
  const subway = index.indexOf('id="subway-chain-feature"');
  const rainbow = index.indexOf('aria-labelledby="rainbow-pensieve-title"');
  expect(subway).toBeGreaterThan(-1);
  expect(subway).toBeLessThan(rainbow);
  expect(index).toContain("'./public/subway-chain-reaction.html?embed'");
  expect(index).not.toMatch(/<iframe/);
});

test('chain reaction page has step arrows and all five steps', () => {
  const page = source('public/subway-chain-reaction.html');
  expect(page).toContain('id="prev"');
  expect(page).toContain('id="next"');
  expect(page).toContain("e.code==='ArrowRight'");
  expect(page.match(/<li>/g)).toHaveLength(5);
  expect(page).toContain('three@0.160.0');
});
