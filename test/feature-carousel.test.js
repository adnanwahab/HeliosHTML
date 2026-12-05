import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {SLIDES} from '../public/feature-carousel.js';

const root = new URL('../', import.meta.url).pathname;
// The December 1 landing pages, converted from one Claude Design canvas.
const DECEMBER_1 = ['forkworld', 'pensieve-studio', 'recipitivity', 'talk-to-helios', 'happybearlandia-bioreactors',
  'mirrorworld', 'hundredfold', 'firmament', 'holdfast', 'last-chapter', 'portmanteau-arcology', 'brief-legal', 'four-nodes'];
const source = name => readFileSync(join(root, name), 'utf8');
// A top-level `const NAME={...};` or `const NAME=[...];` literal from the Pour Decisions page.
const gameConst = name => {
  const html = source('public/double-date.html');
  return new Function(`return ${html.match(new RegExp(`const ${name}=([\\[{][^]*?\\n[\\]}]);\\n`))[1]}`)();
};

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
  for (const page of ['tabletwin', 'nanoswarm', 'security-level-triangle', ...DECEMBER_1]) {
    const html = source(`public/${page}.html`);
    expect(html).toContain('<script src="./dc-lite.js"></script>');
    expect(html).not.toContain('support.js');
    expect(html).not.toMatch(/<\/?(x-dc|helmet)>/);
    expect(html).toMatch(/<template data-dc>[^]*<\/template>\n<script data-dc-script data-props='[^']*'>/);
    expect(html).toContain('class Component extends DCLogic');
  }
});

test('the December 1 landing pages are slides, and draw their 3D figures with lp3d.js', () => {
  for (const page of DECEMBER_1) {
    expect(SLIDES.some(s => s.page === `./${page}.html`)).toBe(true);
    const html = source(`public/${page}.html`);
    expect(html).toContain('<script src="./lp3d.js"></script>');
    expect(html).toContain('LP3D.mount(');
    expect(html).not.toContain('/_blob/'); // the claude.ai-only helper bundle
  }
  const lp3d = source('public/lp3d.js');
  expect(lp3d).toContain('window.LP3D = {mount};');
  expect(lp3d).toContain("'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.js'");
});

test('Pour Decisions is slide 1, and its pensieve councils are complete and consistent', () => {
  expect(SLIDES[0]).toMatchObject({id: 'pour-decisions', title: 'Pour Decisions.', page: './double-date.html'});
  const html = source('public/double-date.html');
  expect(html).toContain('<title>Pour Decisions</title>');
  expect(html).toContain('<h1>Pour Decisions</h1>');
  const literal = gameConst;
  const factions = Object.keys(literal('FACTIONS'));
  const spies = literal('SPIES').map(d => d.id);
  const councils = literal('BOWL');
  expect(councils.map(b => b.day)).toEqual([1, 3, 5, 7, 9, 11, 13]);
  expect(new Set(councils.map(b => b.id)).size).toBe(councils.length);
  for (const b of councils) {
    for (const key of ['name', 'head', 'blurb', 'marlowe', 'note']) expect(b[key]).toBeTruthy();
    expect(Object.keys(b.say).sort()).toEqual(factions.filter(f => f !== 'lantern').sort());
    expect(b.opts).toHaveLength(3);
    expect(b.opts.filter(o => o.pro.includes('lantern'))).toHaveLength(1); // Marlowe's pick
    for (const o of b.opts) {
      for (const key of ['k', 'label', 'sub', 'out', 'after']) expect(o[key]).toBeTruthy();
      for (const f of [...o.pro, ...o.con]) expect(factions).toContain(f);
      expect(o.pro.filter(f => o.con.includes(f))).toEqual([]);
    }
    if (b.day > 1) expect(Object.keys(b.takes).sort()).toEqual([...spies].sort());
    if (b.clue) expect(b.mYes && b.mNo).toBeTruthy();
  }
  expect(Object.keys(literal('HEARD')).sort()).toEqual([...spies].sort());
});

test('Pour Decisions: the dinner-party case and the pocket pensieves are complete', () => {
  const spies = gameConst('SPIES');
  const ids = spies.map(d => d.id).sort();
  const ways = Object.keys(gameConst('WAYS')).sort();
  const theCase = gameConst('CASE');
  expect(Object.keys(theCase.wit).sort()).toEqual(ids);
  const best = [];
  for (const w of Object.values(theCase.wit)) {
    expect(Object.keys(w.ways).sort()).toEqual(ways);
    expect(Object.values(w.ways).sort()).toEqual([-1, 1, 2, 3]);
    expect(Object.keys(w.say).sort()).toEqual(ways);
    expect((w.bad.aff || 0) < 0 || (w.bad.sus || 0) > 0).toBe(true);
    for (const key of ['tease', 'pub', 'memory', 'accused']) expect(w[key]).toBeTruthy();
    best.push(Object.keys(w.ways).find(k => w.ways[k] === 3));
  }
  expect(new Set(best).size).toBe(best.length); // each witness answers to a different approach
  expect(theCase.suspects.filter(s => s.culprit).map(s => s.k)).toEqual(['gus']);
  for (const s of theCase.suspects.filter(s => s.spy)) expect(spies.find(d => d.id === s.spy).faction).toBe(s.k);
  for (const s of theCase.suspects.filter(s => !s.culprit)) expect(s.no).toBeTruthy();

  const deeds = gameConst('DEEDS'), taste = gameConst('TASTE'), forecast = gameConst('FORECAST');
  expect(deeds[0].k).toBe('cat');
  expect(new Set(deeds.map(x => x.k)).size).toBe(deeds.length);
  const tags = Object.keys(taste.ilse).sort();
  for (const x of deeds) for (const t of x.tags) expect(tags).toContain(t);
  expect(Object.keys(taste).sort()).toEqual(ids);
  expect(Object.keys(forecast).sort()).toEqual(ids);
  for (const id of ids) {
    expect(Object.keys(taste[id]).sort()).toEqual(tags);
    expect(Object.values(taste[id]).sort()).toEqual([0, 1, 2, 3]);
    expect(forecast[id]).toHaveLength(4);
  }
  expect(new Set(ids.map(id => Object.keys(taste[id]).find(t => taste[id][t] === 3))).size).toBe(ids.length);
});

test('Where are my keys? is slide 2, and the pensieve and memory-replay pages follow it', () => {
  expect(SLIDES.slice(0, 11).map(s => s.id)).toEqual(
    ['pour-decisions', 'pensieve-key-finder', 'retrace-replay', 'therapy-8b', 'golden-lantern', 'conversation-stage',
      'pensieve-journal', 'pensieve-studio', 'eight-billion-pensieves', 'hollowmere', 'world-commons-constitution']);
  expect(SLIDES[1].title).toBe('Where are my keys?');
  // Every page that mentions a pensieve is in that opening run. Hundredfold only lists
  // "A Pensieve for meetings" among its hundred ideas.
  for (const s of SLIDES.slice(11).filter(s => s.id !== 'hundredfold'))
    expect(source(`public/${s.page.slice(2)}`)).not.toMatch(/pensieve/i);
});

test('FlirtFlow follows the memory pages, keeps its fairness paragraph and names no real apps', () => {
  expect(SLIDES[11]).toMatchObject({id: 'flirtflow', page: './flirtflow.html'});
  const page = source('public/flirtflow.html');
  const text = page.replace(/<(script|style)[^>]*>[^]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  expect(text).toContain('More transparency from walled gardens and data pipelines');
  expect(text).toContain('In fairness');
  expect(text).toContain('more user feedback and more representation');
  expect(page).not.toMatch(/bumble|hinge|tinder|okcupid|grindr|match\.com/i);
});

test('every slide has a unique id and a standalone page in public/', () => {
  const ids = SLIDES.map(s => s.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const s of SLIDES) {
    expect(s.page).toMatch(/^\.\/[a-z0-9-]+(\/index)?\.html$/);
    for (const key of ['eyebrow', 'title', 'body', 'frameTitle', 'hint', 'accent', 'border', 'bg']) expect(s[key]).toBeTruthy();
    expect(source(`public/${s.page.slice(2)}`)).toMatch(/<title>[^<]+<\/title>/);
  }
});
