import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../public/global-regulatory-atlas.html', import.meta.url), 'utf8');
const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'));
const canonical = /^HGA-(?:00[1-9]|0[1-9]\d|100)$/;

const supplemental = JSON.parse(readFileSync(new URL('../public/featured-bills.json', import.meta.url),'utf8'));
const goalsClient = readFileSync(new URL('../public/goals.js', import.meta.url),'utf8');
const routes = readFileSync(new URL('../public/feature-routes.js', import.meta.url),'utf8');
const catalogHTML = readFileSync(new URL('../helios_100_frontend_demo.html', import.meta.url),'utf8');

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

test('Bill 311 is explicitly supplemental and not an official law', () => {
  expect(supplemental.bills).toHaveLength(1);
  const [bill] = supplemental.bills;
  expect(bill.id).toBe('BILL-311');
  expect(bill.billNumber).toBe('311');
  expect(bill.legalStatus).toBe('editorial_draft_not_law');
  expect(bill.publicVoteStatus).toBe('not_open');
  expect(bill.sourceVisualizationFile).toBe('security-level-triangle.html');
  expect(catalog.goals).toHaveLength(100);
  expect(catalog.goals.some(item=>item.id==='BILL-311')).toBe(false);
});
test('bills UI loads and lists Bill 311 separately, with no API route breakage', () => {
  expect(html).toContain("fetch('./featured-bills.json'");
  expect(html).toContain('100 CORE BILLS + BILL 311');
  expect(html).toContain('selectableBill');
  expect(goalsClient).toContain("fetch('./public/featured-bills.json'");
  expect(goalsClient).toContain('Supplemental Bill 311');
  expect(catalogHTML).toContain('Bills · 100 Core + #311');
  expect(routes).toContain("route:'/bills'");
});
