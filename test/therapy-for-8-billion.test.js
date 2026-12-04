import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const source = name => readFileSync(join(root, name), 'utf8');

test('Therapy for 8B is the first slide of the homepage carousel, before the chain reaction', () => {
  const carousel = source('public/feature-carousel.js');
  const therapy = carousel.indexOf("page: './therapy-for-8-billion.html'");
  const subway = carousel.indexOf("page: './subway-chain-reaction.html'");
  expect(therapy).toBeGreaterThan(-1);
  expect(therapy).toBeLessThan(subway);
});

test('brochure page has the consent dial and opt-in form', () => {
  const page = source('public/therapy-for-8-billion.html');
  expect(page).toContain('id="dial"');
  expect(page).toContain('id="optin"');
  for (const level of ['Private', 'Signals', 'Journal', 'Pensieve']) expect(page).toContain(`'${level}'`);
});
