import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {SLIDES} from '../public/feature-carousel.js';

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

test('the Claude Design slides run on dc-lite.js, not the Design runtime', () => {
  for (const page of ['tabletwin', 'nanoswarm']) {
    const html = source(`public/${page}.html`);
    expect(html).toContain('<script src="./dc-lite.js"></script>');
    expect(html).not.toContain('support.js');
    expect(html).not.toMatch(/<\/?(x-dc|helmet)>/);
    expect(html).toMatch(/<template data-dc>[^]*<\/template>\n<script data-dc-script data-props='[^']*'>/);
    expect(html).toContain('class Component extends DCLogic');
  }
});

test('every slide has a unique id and a standalone page in public/', () => {
  const ids = SLIDES.map(s => s.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const s of SLIDES) {
    expect(s.page).toMatch(/^\.\/[a-z0-9-]+\.html$/);
    for (const key of ['eyebrow', 'title', 'body', 'frameTitle', 'hint', 'accent', 'border', 'bg']) expect(s[key]).toBeTruthy();
    expect(source(`public/${s.page.slice(2)}`)).toMatch(/<title>[^<]+<\/title>/);
  }
});
