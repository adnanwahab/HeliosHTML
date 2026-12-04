import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const source = name => readFileSync(join(root, name), 'utf8');

test('the featured carousel sits on the homepage right above Rainbow Brain', () => {
  const index = source('index.html');
  const carousel = index.indexOf('id="feature-carousel"');
  const rainbow = index.indexOf('aria-labelledby="rainbow-pensieve-title"');
  expect(carousel).toBeGreaterThan(-1);
  expect(carousel).toBeLessThan(rainbow);
  expect(index).toContain("from './public/feature-carousel.js'");
  expect(source('public/feature-carousel.js')).toContain("page: './subway-chain-reaction.html'");
});

test('chain reaction page has step arrows and all five steps', () => {
  const page = source('public/subway-chain-reaction.html');
  expect(page).toContain('id="prev"');
  expect(page).toContain('id="next"');
  expect(page).toContain("e.code==='ArrowRight'");
  expect(page.match(/<li>/g)).toHaveLength(5);
  expect(page).toContain('three@0.160.0');
});
