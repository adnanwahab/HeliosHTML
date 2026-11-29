import {test, expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {FILES, HISTORY, fixture} from './fixtures/github-api.js';

const root = new URL('../', import.meta.url);
const source = filename => readFileSync(join(root.pathname, filename), 'utf8');
const page = source('public/github.html');
// The page keeps its pure helpers in one script block, free of the DOM, so they run here as they are.
const G = new Function(page.match(/<script id="ghviz-core">([\s\S]*?)<\/script>/)[1] + '\nreturn GHViz;')();

test('the GitHub visualizer is routed at /github and /github/ for Netlify and the Fly server', () => {
  const toml = source('netlify.toml');
  expect(toml).toMatch(/from = "\/github"\s+to = "\/public\/github.html"/);
  expect(toml).toMatch(/from = "\/github\/"\s+to = "\/public\/github.html"/);
});

test('the page is self-contained, works under a subpath and only talks to GitHub', () => {
  // No root-relative URLs, so the GitHub Pages copy works under a subpath.
  expect(page).not.toMatch(/(?:href|src)="\/(?!\/)/);
  expect(page).not.toMatch(/<script[^>]+\ssrc=/);
  expect(page).not.toMatch(/<link[^>]+stylesheet/);
  const hosts = new Set([...page.matchAll(/https:\/\/([a-z0-9.-]+)/gi)].map(m => m[1].toLowerCase()));
  for (const host of hosts) expect(['api.github.com', 'github.com']).toContain(host);
  expect([...page.matchAll(/\bfetch\(([^,)]+)/g)].map(m => m[1].trim())).toEqual(['API + path']);
  // Only the Accept header, so GitHub's API is a simple CORS request with no preflight.
  expect(page).toContain("headers: {Accept: 'application/vnd.github+json'}");
  expect(page).toContain("const DEFAULT_REPO = 'adnanwahab/HeliosHTML'");
});

test('?repo= accepts owner/name and GitHub links, and nothing else', () => {
  expect(G.parseRepo('adnanwahab/HeliosHTML')).toBe('adnanwahab/HeliosHTML');
  expect(G.parseRepo('https://github.com/adnanwahab/happybearlandia/tree/main/src')).toBe('adnanwahab/happybearlandia');
  expect(G.parseRepo('git@github.com:adnanwahab/HeliosHTML.git')).toBe('adnanwahab/HeliosHTML');
  expect(G.parseRepo(' github.com/a-b/c.d_e?tab=readme ')).toBe('a-b/c.d_e');
  for (const bad of ['', null, 'nope', '/x', 'a/', '-a/b', 'a/..', 'a b/c', '../etc/passwd', 'https://evil.example/a/b', 'javascript:alert(1)//x/y']) {
    expect([bad, G.parseRepo(bad)]).toEqual([bad, null]);
  }
});

test('files are colored by type, with a label for every type', () => {
  const cases = {
    'index.html': 'page', 'src/app.js': 'code', 'netlify/functions/api.mjs': 'code', 'Makefile': 'code',
    'public/site.css': 'style', 'README.md': 'doc', 'LICENSE': 'doc', 'LICENSE-CC0': 'doc',
    'netlify.toml': 'data', '.gitignore': 'data', '.env.example': 'data', 'Dockerfile': 'data', 'bun.lock': 'data',
    'public/og.png': 'image', 'public/flags/a.svg': 'image', 'HELIOS - Concept Preview.mp4': 'media', 'public/models/bear.glb': 'media',
    'weird.xyz': 'other',
  };
  for (const [path, type] of Object.entries(cases)) expect([path, G.fileType(path)]).toEqual([path, type]);
  for (const t of G.TYPES) { expect(t.label).toBeTruthy(); expect(t.color).toMatch(/^#[0-9a-f]{6}$/); }
});

test('the map puts every file on the ring, folders inside it, and a gap between top-level folders', () => {
  const m = G.layout(G.buildTree([
    ['src', 'tree', 0], ['src/app.js', 'blob', 1200], ['src/routes', 'tree', 0], ['src/routes/laws.js', 'blob', 900],
    ['docs/a.md', 'blob', 10], ['index.html', 'blob', 5000], ['README.md', 'blob', 800],
  ], 'demo'));
  expect(m.root.leaves).toBe(5);
  expect(m.dirs.map(d => d.path).sort()).toEqual(['docs', 'src', 'src/routes']);
  // Folders first, then files, each by name.
  expect(m.root.children.map(c => c.name)).toEqual(['docs', 'src', 'index.html', 'README.md']);
  for (const f of m.files) { expect(f.t).toBe(1); expect(f.a).toBeGreaterThan(0); expect(f.a).toBeLessThan(Math.PI * 2); }
  for (const d of m.dirs) { expect(d.t).toBeGreaterThan(0); expect(d.t).toBeLessThan(1); expect(d.a0).toBeLessThan(d.a); expect(d.a).toBeLessThan(d.a1); }
  expect(m.byPath.get('src/routes').t).toBeGreaterThan(m.byPath.get('src').t);
  // Walking the tree visits files clockwise, never two at one angle.
  const angles = m.nodes.filter(n => !n.dir).map(n => n.a);
  for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
  expect(m.groups.map(g => [g.label, g.n])).toEqual([['docs/', 1], ['src/', 2], ['root files', 2]]);
  for (let i = 1; i < m.groups.length; i++) expect(m.groups[i].a0).toBeGreaterThan(m.groups[i - 1].a1);
  expect(m.groups.at(-1).a1).toBeLessThan(Math.PI * 2);
  // Bigger files get bigger dots, within limits.
  expect(m.byPath.get('index.html').rr).toBeGreaterThan(m.byPath.get('docs/a.md').rr);
  for (const f of m.files) { expect(f.rr).toBeGreaterThanOrEqual(1.5); expect(f.rr).toBeLessThanOrEqual(3.8); }
});

test('replay knows which files existed after each commit, and how hot each one was', () => {
  const commits = ['c3', 'c2', 'c1', 'c0'].map((sha, i) => ({sha, msg: sha, date: `2026-01-0${4 - i}T00:00:00Z`}));  // newest first
  const details = new Map([
    ['c1', {files: [{f: 'page.html', s: 'added', a: 10, d: 0}, {f: 'README.md', s: 'modified', a: 1, d: 0}], a: 11, d: 0}],
    ['c2', {files: [{f: 'old.html', s: 'removed', a: 0, d: 9}, {f: 'README.md', s: 'modified', a: 2, d: 1}], a: 2, d: 10}],
    ['c3', {files: [{f: 'new-name.md', s: 'renamed', a: 0, d: 0, p: 'old-name.md'}], a: 0, d: 0}],
  ]);
  const tl = G.timeline(commits, details);
  expect(tl.list.map(c => c.sha)).toEqual(['c1', 'c2', 'c3']);  // c0 has no details, so replay starts at c1
  const at = (path, k) => tl.visibleAt(path, k);
  expect([at('page.html', 0), at('page.html', 1)]).toEqual([false, true]);
  expect([at('old.html', 0), at('old.html', 1), at('old.html', 2)]).toEqual([true, true, false]);
  expect([at('old-name.md', 2), at('old-name.md', 3)]).toEqual([true, false]);
  expect([at('new-name.md', 2), at('new-name.md', 3)]).toEqual([false, true]);
  expect([at('README.md', 0), at('untouched.js', 0)]).toEqual([true, true]);
  const heat = tl.heatAt(3);
  expect(heat.get('README.md')).toMatchObject({n: 2, at: 1});
  expect(heat.get('README.md').score).toBeCloseTo(0.86 + 0.86 ** 2);
  expect(heat.has('old.html')).toBe(false);  // removed files don't glow
  expect(tl.heatAt(0).size).toBe(0);
  // A missing detail breaks the run: only the newest unbroken run replays.
  const gap = new Map(details);
  gap.delete('c2');
  expect(G.timeline(commits, gap).list.map(c => c.sha)).toEqual(['c3']);
  expect(G.timeline(commits, new Map()).list).toEqual([]);
});

test('pull requests are sorted into merged, open, draft and closed, and squash commits name theirs', () => {
  expect(G.prState({state: 'closed', merged_at: '2026-01-01T00:00:00Z'})).toBe('merged');
  expect(G.prState({state: 'open', draft: true})).toBe('draft');
  expect(G.prState({state: 'open'})).toBe('open');
  expect(G.prState({state: 'closed', merged_at: null})).toBe('closed');
  expect(G.prNumber('Add /apps: the four apps side by side in live iframes (#122)\n\n* body line (#99)')).toBe(122);
  expect(G.prNumber('Merge pull request #7 from a/b')).toBe(7);
  expect(G.prNumber('Fix a typo')).toBeNull();
});

test('checks slow down as the hourly budget runs low, and wait for the reset once it is gone', () => {
  const now = Date.UTC(2026, 10, 29, 22, 0), base = 300000, reset = s => now / 1000 + s;
  expect(G.nextPollDelay({remaining: null}, now, base)).toBe(base);
  expect(G.nextPollDelay({remaining: 50, reset: reset(3000)}, now, base)).toBe(base);
  expect(G.nextPollDelay({remaining: 12, reset: reset(3000)}, now, base)).toBe(base * 3);
  expect(G.nextPollDelay({remaining: 0, reset: reset(1800)}, now, base)).toBe(1800e3 + 5000);
  expect(G.nextPollDelay({remaining: 2, reset: reset(60)}, now, base)).toBe(base);
});

test('what the page stores from GitHub keeps no email addresses', () => {
  const data = fixture({now: Date.UTC(2026, 10, 29)});
  expect(JSON.stringify(data.commits)).toContain('@users.noreply.github.com');  // the raw API shape has them
  const stored = {
    commits: data.commits.map(G.trimCommit), detail: G.trimDetail(data.details.get(data.commits[0].sha)),
    pulls: data.pulls.map(G.trimPull), info: G.trimInfo(data.info), tree: G.trimTree(data.tree),
  };
  expect(JSON.stringify(stored)).not.toContain('@');
  expect(stored.commits[0]).toMatchObject({login: 'helios-dev', tree: data.tree.sha});
  expect(stored.detail.files.map(f => f.f)).toContain('public/github.html');
  expect(stored.tree.entries.filter(([, type]) => type === 'blob')).toHaveLength(FILES.length);
});

test('times, sizes and counts read naturally', () => {
  const now = Date.UTC(2026, 10, 29, 12);
  const before = s => new Date(now - s * 1000).toISOString();
  expect(G.ago(before(10), now)).toBe('just now');
  expect(G.ago(before(60), now)).toBe('1 minute ago');
  expect(G.ago(before(3600 * 3), now)).toBe('3 hours ago');
  expect(G.ago(before(86400), now)).toBe('1 day ago');
  expect(G.ago(before(86400 * 45), now)).toBe('1 month ago');
  expect(G.ago(null, now)).toBe('');
  expect([G.bytes(900), G.bytes(5120), G.bytes(204800), G.bytes(8.4e6)]).toEqual(['900 B', '5.0 KB', '200 KB', '8.0 MB']);
  expect([G.compact(999), G.compact(1234), G.compact(12500)]).toEqual(['999', '1.2k', '13k']);
});

test('the fixture history only touches files that exist, except the ones it removes', () => {
  for (const c of HISTORY) for (const [path, status, , , previous] of c.files) {
    expect([path, status, FILES.includes(path)]).toEqual([path, status, status !== 'removed']);
    if (previous) expect(FILES).not.toContain(previous);
  }
});

test('README lists /github, and the PR screenshot run captures it from the fixture', () => {
  const readme = source('README.md');
  expect(readme).toContain('| GitHub visualizer | `/github`');
  expect(readme).toContain('`public/github.html`');
  const capture = source('scripts/pr-visual-capture.mjs');
  expect(capture).toContain("import {FIXTURE_REPO, routeGitHub} from '../test/fixtures/github-api.js'");
  expect(capture).toContain("'github-desktop.png'");
  expect(capture).toContain("'github-mobile.png'");
});
