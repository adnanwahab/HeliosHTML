import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const source = name => readFileSync(join(root, name), 'utf8');

test('Therapy for 8B card leads the homepage, above the chain reaction', () => {
  const index = source('index.html');
  const therapy = index.indexOf('id="therapy-8b-feature"');
  const subway = index.indexOf('id="subway-chain-feature"');
  expect(therapy).toBeGreaterThan(-1);
  expect(therapy).toBeLessThan(subway);
  expect(index).toContain("'./public/therapy-for-8-billion.html?embed'");
});

test('brochure page has the consent dial and opt-in form', () => {
  const page = source('public/therapy-for-8-billion.html');
  expect(page).toContain('id="dial"');
  expect(page).toContain('id="optin"');
  for (const level of ['Private', 'Signals', 'Journal', 'Pensieve']) expect(page).toContain(`'${level}'`);
});
