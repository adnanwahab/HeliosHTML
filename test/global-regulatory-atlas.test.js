import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../public/global-regulatory-atlas.html', import.meta.url), 'utf8');
const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'));
const canonical = /^HGA-(?:00[1-9]|0[1-9]\d|100)$/;

test('global atlas reads the existing Helios API before the static catalog fallback', () => {
  expect(html).toContain("CATALOG_SOURCES=['/api/catalog','/public/law-catalog.json']");
  expect(html).toContain('Expected 100 canonical proposals');
  expect(html).toContain('Live Helios API');
});

test('atlas points to the canonical, complete editorial collection', () => {
  const ids = catalog.goals.filter(goal => canonical.test(goal.id)).map(goal => goal.id);
  expect(ids).toHaveLength(100);
  expect(new Set(ids).size).toBe(100);
  expect(catalog.metadata.notLaws).toBe(true);
  expect(catalog.metadata.notOfficialVotes).toBe(true);
});

test('approval and enactment remain separate from catalog proposals', () => {
  expect(html).toContain('Actual approval records (none loaded)');
  expect(html).toContain('Synthetic preview (illustration only)');
  expect(html).toContain('No country approval records supplied');
  expect(html).toContain('Enactment status: not evaluated');
});

test('all 100 titles, country polygons and separate approval overlays have controls', () => {
  for (const id of ['lawlist', 'lawbox', 'zones', 'approval', 'columns', 'markers']) {
    expect(html).toContain('id="'+id+'"');
  }
  expect(html).toContain('new deck.GeoJsonLayer');
  expect(html).toContain('new deck.ScatterplotLayer');
});
