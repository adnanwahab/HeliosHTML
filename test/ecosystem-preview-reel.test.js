import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('cross-project routing and links are present', () => {
  const netlify = read('netlify.toml');
  for (const route of ['/ecosystem', '/previews', '/simtube', '/simtube/simulator']) {
    assert.match(netlify, new RegExp('from = "' + route.replace(/[.*+?^$()|[\]{}]/g, '\\$&') + '"'));
  }
  const home = read('index.html');
  const github = read('public/github.html');
  assert.match(home, /href="\/ecosystem"/);
  assert.match(home, /href="\/previews"/);
  assert.match(home, /href="\/simtube"/);
  assert.match(github, /href="\/previews\?mode=previews"/);
});

test('SimTube is a complete standalone static copy with rewritable relative links', () => {
  const index = read('public/simtube/index.html');
  const detail = read('public/simtube/simulator.html');
  for (const name of ['sim-core.js','sim-export.js','simulator.js','simulator.css']) {
    assert.ok(read('public/simtube/' + name).length > 100);
  }
  assert.match(index, /<base href="\/public\/simtube\/">/);
  assert.match(detail, /<base href="\/public\/simtube\/">/);
  assert.match(index, /simulator\.html\?id=/);
  assert.match(detail, /simulator\.js/);
});

test('the vertical iframe preview reel is syntactically valid, selective and accessible', () => {
  const html=read('public/preview-carousel.html');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  assert.doesNotThrow(()=>new Function(script));
  assert.match(html, /scroll-snap-type:y mandatory/);
  assert.match(html, /pointer-events:none/);
  assert.match(html, /is-interactive/);
  assert.match(html, /aria-label="Vertically scrollable iframe preview carousel"/);
  assert.match(html, /IntersectionObserver/);
  assert.match(html, /frame\.dataset\.src=entry\.src/);
  assert.match(html, /function stopInactive\(/);
  assert.match(html, /id="previous"/);
  assert.match(html, /id="next"/);
  assert.match(html, /aria-pressed/);
  for (const n of [133,134,136,137,138]) {
    assert.match(html, new RegExp('https://deploy-preview-' + n + '--heliosailol\\.netlify\\.app'));
  }
});

test('ecosystem hub assigns four owners and shows SimTube discovery', () => {
  const html=read('public/ecosystem.html');
  for (const name of ['Helios AI','Civic Synthesis','HappyBearLandia','Digital Pensieve','SimTube']) {
    assert.ok(html.includes(name));
  }
  assert.match(html, /\/previews\?mode=previews/);
  assert.match(html, /\/simtube/);
});
