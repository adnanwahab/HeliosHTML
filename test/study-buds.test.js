import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url);
const source = filename => readFileSync(join(root.pathname, filename), 'utf8');

test('Study Buds concept page is built and routed at /study-buds', () => {
  expect(source('scripts/build-netlify.mjs')).toContain("'study_buds.html'");
  expect(source('scripts/build-pages.mjs')).toContain("'study_buds.html'");
  expect(source('netlify.toml')).toMatch(/from = "\/study-buds"\s+to = "\/study_buds.html"/);
});

test('Study Buds keeps its 21+ notice and concept label', () => {
  const page = source('study_buds.html');
  expect(page).toContain('21 or older');
  expect(page).toContain('Concept mockup');
  expect(page).not.toContain('{{');
});
