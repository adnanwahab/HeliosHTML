import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const source = name => readFileSync(join(root, name), 'utf8');

test('the carousel page is routed at /carousel, /carousel/ and /carosuel', () => {
  const toml = source('netlify.toml');
  for (const from of ['/carousel', '/carousel/', '/carosuel'])
    expect(toml).toContain(`from = "${from}"\n  to = "/public/carousel.html"`);
  expect(source('public/carousel.html')).toContain("from '/public/feature-carousel.js'");
});

test('the carousel has left and right arrows and loads one iframe at a time', () => {
  const js = source('public/feature-carousel.js');
  expect(js).toContain("page: './comlink-park.html'");
  expect(source('public/comlink-park.html')).toContain('<title>Comlink: Lantern Park</title>');
  for (const page of ['who-speaks-for-everyone', 'who-speaks-in-words']) {
    expect(js).toContain(`page: './${page}.html'`);
    expect(source(`public/${page}.html`)).toContain('Who speaks for 3,000 people?');
  }
  expect(js).toContain('fc-prev');
  expect(js).toContain('fc-next');
  expect(js).toContain("stage.querySelector('iframe')?.remove()");
  expect(js).toContain("show(hash && fromHash() > -1 ? fromHash() : 0)");
});
