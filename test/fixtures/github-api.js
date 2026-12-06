// Recorded-shape GitHub REST API responses for the /github visualizer (public/github.html).
// The browser tests and the PR screenshot run replay these instead of calling api.github.com:
// unsigned requests are capped at 60 an hour per IP, and a live repository would change the
// pictures and counts from run to run. Shapes follow docs.github.com/rest (repos, commits,
// git trees, pulls), including fields the page must ignore, such as commit author emails.
// The repository, people, files, commits and pull requests are invented.

export const FIXTURE_REPO = 'example/helios-fixture';
const AUTHORS = {
  'helios-dev': {id: 101, name: 'Helios Dev'},
  'civic-coder': {id: 102, name: 'Civic Coder'},
  'river-ops': {id: 103, name: 'River Ops'},
};
const HOUR = 3600e3;

// Every file on the fixture's default branch.
export const FILES = [
  'index.html', 'welcome.html', 'laws.html', 'vote_radar.html', 'long_coil.html', 'grid.html', 'lunch.html', 'research.html',
  'README.md', 'LICENSE', 'package.json', 'netlify.toml', 'fly.toml', 'Dockerfile', 'robots.txt', 'sitemap.xml', '.gitignore',
  'HELIOS concept preview.mp4',
  ...['apps.html', 'blogroll.html', 'github.html', 'law-research.html', 'site.webmanifest', 'favicon.svg', 'og.png'].map(n => 'public/' + n),
  ...Array.from({length: 24}, (_, i) => `public/flags/flag-${String(i + 1).padStart(2, '0')}.svg`),
  ...['index.html', 'map.js', 'hexes.json', 'style.css'].map(n => 'public/world-map/' + n),
  ...['bear.glb', 'sun.glb', 'city.glb'].map(n => 'public/models/' + n),
  ...Array.from({length: 10}, (_, i) => `public/img/scene-${i + 1}.webp`),
  ...['app.js', 'db.js', 'store.js', 'email.js', 'moderation.js', 'pglite.js'].map(n => 'src/' + n),
  ...['laws.js', 'votes.js', 'blogs.js', 'health.js'].map(n => 'src/routes/' + n),
  ...['api.mjs', 'email-tick.mjs', 'blogroll-tick.mjs'].map(n => 'netlify/functions/' + n),
  ...['build-netlify.mjs', 'build-pages.mjs', 'dev-server.js', 'pr-visual-capture.mjs', 'pr-visual-publish.mjs', 'launch-status.mjs', 'migrate-sqlite.js', 'email-status.js'].map(n => 'scripts/' + n),
  ...['apps', 'blogroll', 'consensus', 'email', 'laws', 'long-coil', 'merge', 'pages-build', 'radar', 'welcome', 'world-map', 'backend', 'account', 'pocket'].map(n => `test/${n}.test.js`),
  ...['apps', 'blogroll', 'consensus', 'laws', 'merge', 'radar', 'world-map', 'lunch'].map(n => `test/browser/${n}.e2e.js`),
  ...['backend', 'email', 'pages', 'pr-visual-previews', 'blogroll', 'data-safety', 'experiences', 'fly-deploy', 'notion', 'security-registry'].map(n => `docs/${n}.md`),
  ...['backend', 'pages', 'pr-evidence', 'pr-visual-capture', 'pr-visual-publish', 'fly-image-smoke'].map(n => `.github/workflows/${n}.yml`),
];

// Oldest first. Each file: [path, status, additions, deletions, previous path].
const flags = Array.from({length: 12}, (_, i) => [`public/flags/flag-${i + 13}.svg`, 'added', 1, 0]);
export const HISTORY = [
  {pr: 4, title: 'Add the world map lab', login: 'helios-dev', files: [['public/world-map/index.html', 'added', 212, 0], ['public/world-map/map.js', 'added', 388, 0], ['public/world-map/hexes.json', 'added', 1, 0], ['public/world-map/style.css', 'added', 96, 0], ['netlify.toml', 'modified', 8, 0], ['README.md', 'modified', 3, 1]]},
  {pr: 5, title: 'Add twelve more flags', login: 'civic-coder', files: [...flags, ['sitemap.xml', 'modified', 12, 0]]},
  {pr: 6, title: 'Fix the map legend on phones', login: 'civic-coder', files: [['public/world-map/style.css', 'modified', 14, 6], ['public/world-map/index.html', 'modified', 5, 2], ['test/browser/world-map.e2e.js', 'modified', 22, 0]]},
  {pr: 7, title: 'Retire the old home page', login: 'helios-dev', files: [['legacy/old-home.html', 'removed', 0, 410], ['legacy/old-home.css', 'removed', 0, 120], ['index.html', 'modified', 18, 40], ['docs/experiences.md', 'modified', 6, 2]]},
  {pr: 8, title: 'Send email from a scheduled function', login: 'river-ops', files: [['netlify/functions/email-tick.mjs', 'added', 31, 0], ['src/email.js', 'modified', 40, 12], ['netlify.toml', 'modified', 4, 0], ['docs/email.md', 'modified', 20, 3], ['test/email.test.js', 'modified', 35, 4]]},
  {pr: 9, title: 'Rename the radar backdrop', login: 'civic-coder', files: [['public/img/scene-10.webp', 'renamed', 0, 0, 'public/img/radar-old.webp'], ['vote_radar.html', 'modified', 2, 2]]},
  {pr: 10, title: 'Poll every blog once an hour', login: 'river-ops', files: [['netlify/functions/blogroll-tick.mjs', 'added', 24, 0], ['src/routes/blogs.js', 'modified', 51, 9], ['test/blogroll.test.js', 'modified', 44, 0], ['docs/blogroll.md', 'modified', 12, 1]]},
  {pr: 11, title: 'Speed up the law atlas', login: 'helios-dev', files: [['laws.html', 'modified', 63, 88], ['src/routes/laws.js', 'modified', 17, 5], ['test/laws.test.js', 'modified', 9, 0]]},
  {pr: 12, title: 'Add three models for the city scene', login: 'helios-dev', files: [['public/models/bear.glb', 'added', 0, 0], ['public/models/sun.glb', 'added', 0, 0], ['public/models/city.glb', 'added', 0, 0], ['grid.html', 'modified', 28, 4]]},
  {pr: 13, title: 'Use PGlite for local development', login: 'river-ops', files: [['src/pglite.js', 'added', 77, 0], ['src/db.js', 'modified', 30, 22], ['scripts/dev-server.js', 'modified', 12, 3], ['package.json', 'modified', 2, 0], ['README.md', 'modified', 9, 4], ['docs/backend.md', 'modified', 25, 10], ['test/backend.test.js', 'modified', 60, 8]]},
  {pr: 14, title: 'Fix a moderation false positive', login: 'civic-coder', files: [['src/moderation.js', 'modified', 6, 2], ['test/consensus.test.js', 'modified', 14, 0]]},
  {pr: 15, title: 'Screenshot every pull request', login: 'helios-dev', files: [['.github/workflows/pr-visual-capture.yml', 'added', 76, 0], ['.github/workflows/pr-visual-publish.yml', 'added', 36, 0], ['scripts/pr-visual-capture.mjs', 'added', 120, 0], ['scripts/pr-visual-publish.mjs', 'added', 190, 0], ['docs/pr-visual-previews.md', 'added', 70, 0]]},
  {pr: 16, title: 'Lunch vote: ties go to soup', login: 'civic-coder', files: [['lunch.html', 'modified', 11, 3], ['test/browser/lunch.e2e.js', 'modified', 18, 2]]},
  {pr: 17, title: 'Add the Long Coil', login: 'helios-dev', files: [['long_coil.html', 'added', 2400, 0], ['test/long-coil.test.js', 'added', 58, 0], ['netlify.toml', 'modified', 10, 0], ['sitemap.xml', 'modified', 2, 0], ['README.md', 'modified', 1, 0], ['scripts/build-pages.mjs', 'modified', 4, 0], ['scripts/build-netlify.mjs', 'modified', 1, 0]]},
  {pr: null, title: 'Fix a typo on the welcome page', login: 'helios-dev', files: [['welcome.html', 'modified', 1, 1]]},
  {pr: 19, title: 'Phone-first pocket feed', login: 'river-ops', files: [['src/app.js', 'modified', 33, 6], ['test/pocket.test.js', 'added', 40, 0]]},
  {pr: 20, title: 'Merge consensus revisions', login: 'civic-coder', files: [['src/store.js', 'modified', 48, 20], ['test/merge.test.js', 'modified', 31, 3], ['test/browser/merge.e2e.js', 'modified', 12, 1]]},
  {pr: 21, title: 'Add the four-app page', login: 'helios-dev', files: [['public/apps.html', 'added', 220, 0], ['test/apps.test.js', 'added', 26, 0], ['test/browser/apps.e2e.js', 'added', 67, 0], ['netlify.toml', 'modified', 12, 0], ['README.md', 'modified', 2, 0]]},
  {pr: 22, title: 'Keep app names whole at every width', login: 'helios-dev', files: [['public/apps.html', 'modified', 24, 9]]},
  {pr: 24, title: 'Add /github: a live map of this repo', login: 'helios-dev', files: [['public/github.html', 'added', 1180, 0], ['netlify.toml', 'modified', 12, 0], ['README.md', 'modified', 2, 0], ['scripts/pr-visual-capture.mjs', 'modified', 14, 0]]},
];
// Pull requests with no commit in the history above.
const EXTRA_PULLS = [
  {n: 1, title: 'Start the civic workshop', state: 'merged', login: 'helios-dev', hoursAgo: 290},
  {n: 2, title: 'Add the contribution hub', state: 'merged', login: 'civic-coder', hoursAgo: 270},
  {n: 3, title: 'Experiment: particle home page', state: 'closed', login: 'river-ops', hoursAgo: 300},
  {n: 18, title: 'Try a dark theme everywhere', state: 'closed', login: 'civic-coder', hoursAgo: 60},
  {n: 23, title: 'Send pushes live with a webhook', state: 'draft', login: 'river-ops', hoursAgo: 20},
  {n: 25, title: 'Translate the welcome page into Spanish', state: 'open', login: 'civic-coder', hoursAgo: 3},
];

export function hex(seed) {
  let out = '';
  for (let i = 0; out.length < 40; i++) {
    let h = (2166136261 ^ i) >>> 0;
    for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    out += h.toString(16).padStart(8, '0');
  }
  return out.slice(0, 40);
}
function sizeOf(path) {
  const h = parseInt(hex(path).slice(0, 6), 16) / 0xffffff;
  const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
  const range = {html: [4e3, 6e4], js: [1e3, 2.5e4], mjs: [1e3, 2.5e4], md: [1e3, 1.5e4], json: [300, 4e5], svg: [800, 3e3], webp: [2e4, 9e4], png: [3e4, 2e5],
    glb: [3e5, 2e6], mp4: [8.4e6, 8.4e6], css: [1e3, 8e3], yml: [800, 4e3], toml: [500, 9e3]}[ext] || [200, 4e3];
  return Math.round(range[0] + (range[1] - range[0]) * h);
}
const avatar = id => `https://avatars.githubusercontent.com/u/${id}?v=4`;
const notFound = {message: 'Not Found', documentation_url: 'https://docs.github.com/rest', status: '404'};

export function fixture({repo = FIXTURE_REPO, now = Date.now()} = {}) {
  const [owner, name] = repo.split('/');
  const files = new Set(FILES);
  const commits = [];   // newest first, list shape
  const details = new Map();
  const pulls = [];
  const html = `https://github.com/${repo}`;
  const user = login => ({login, id: AUTHORS[login]?.id || 199, avatar_url: avatar(AUTHORS[login]?.id || 199), type: 'User', html_url: 'https://github.com/' + login});

  function makeCommit({title, pr, login, files: touched}, date, treeSha) {
    const sha = hex(repo + ':' + title + ':' + date);
    const message = pr ? `${title} (#${pr})\n\nSquashed from pull request #${pr}.` : title;
    const item = {
      sha, node_id: 'C_' + sha.slice(0, 12),
      commit: {
        author: {name: AUTHORS[login]?.name || login, email: `${login}@users.noreply.github.com`, date: new Date(date).toISOString()},
        committer: {name: 'GitHub', email: 'noreply@github.com', date: new Date(date).toISOString()},
        message, tree: {sha: treeSha, url: `https://api.github.com/repos/${repo}/git/trees/${treeSha}`}, comment_count: 0,
      },
      url: `https://api.github.com/repos/${repo}/commits/${sha}`,
      html_url: `${html}/commit/${sha}`,
      author: user(login),
      committer: {login: 'web-flow', id: 19864447, avatar_url: avatar(19864447), type: 'User'},
      parents: commits.length ? [{sha: commits[0].sha}] : [],
    };
    const changed = touched.map(([path, status, additions, deletions, previous]) => ({
      sha: hex(path + date), filename: path, status, additions, deletions, changes: additions + deletions,
      blob_url: `${html}/blob/${sha}/${encodeURI(path)}`, raw_url: `${html}/raw/${sha}/${encodeURI(path)}`,
      ...(previous ? {previous_filename: previous} : {}),
    }));
    const add = changed.reduce((s, f) => s + f.additions, 0), del = changed.reduce((s, f) => s + f.deletions, 0);
    details.set(sha, {...item, stats: {total: add + del, additions: add, deletions: del}, files: changed});
    commits.unshift(item);
    if (pr) pulls.push({
      url: `https://api.github.com/repos/${repo}/pulls/${pr}`, id: 5000 + pr, number: pr, state: 'closed', title,
      user: user(login), body: '', created_at: new Date(date - 3 * HOUR).toISOString(), updated_at: new Date(date).toISOString(),
      closed_at: new Date(date).toISOString(), merged_at: new Date(date).toISOString(), merge_commit_sha: sha, draft: false,
      html_url: `${html}/pull/${pr}`, head: {ref: 'feature-' + pr}, base: {ref: 'main'},
    });
    return sha;
  }

  const tree = {sha: '', url: '', tree: [], truncated: false};
  function buildTree(sha) {
    const dirs = new Set();
    for (const f of files) { const parts = f.split('/'); for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/')); }
    const entries = [
      ...[...dirs].map(path => ({path, mode: '040000', type: 'tree', sha: hex('tree:' + path), url: ''})),
      ...[...files].map(path => ({path, mode: '100644', type: 'blob', sha: hex('blob:' + path), size: sizeOf(path), url: ''})),
    ].sort((a, b) => a.path < b.path ? -1 : 1);
    Object.assign(tree, {sha, url: `https://api.github.com/repos/${repo}/git/trees/${sha}`, tree: entries});
  }

  HISTORY.forEach((c, i) => {
    const date = now - 2 * HOUR - (HISTORY.length - 1 - i) * 10 * HOUR;
    makeCommit(c, date, hex(repo + ':tree:' + i));
  });
  buildTree(commits[0].commit.tree.sha);
  for (const p of EXTRA_PULLS) {
    const t = new Date(now - p.hoursAgo * HOUR).toISOString();
    pulls.push({
      url: `https://api.github.com/repos/${repo}/pulls/${p.n}`, id: 5000 + p.n, number: p.n, state: p.state === 'open' || p.state === 'draft' ? 'open' : 'closed',
      title: p.title, user: user(p.login), body: '', created_at: t, updated_at: t,
      closed_at: p.state === 'closed' || p.state === 'merged' ? t : null, merged_at: p.state === 'merged' ? t : null,
      merge_commit_sha: p.state === 'merged' ? hex('old-merge:' + p.n) : null, draft: p.state === 'draft',
      html_url: `${html}/pull/${p.n}`, head: {ref: 'feature-' + p.n}, base: {ref: 'main'},
    });
  }
  pulls.sort((a, b) => b.number - a.number);

  const head = commits[0];
  const info = {
    id: 777, node_id: 'R_fixture', name, full_name: repo, private: false, html_url: html,
    owner: {login: owner, id: 100, avatar_url: avatar(100), type: 'Organization'},
    description: 'Fixture repository for the GitHub visualizer: invented files, commits and pull requests.',
    fork: false, url: `https://api.github.com/repos/${repo}`, created_at: new Date(now - 400 * HOUR).toISOString(),
    updated_at: head.commit.committer.date, pushed_at: head.commit.committer.date, size: 9100,
    stargazers_count: 42, watchers_count: 42, forks_count: 7, open_issues_count: 5, default_branch: 'main', archived: false,
  };

  return {
    repo, info, commits, details, pulls, tree, files,
    // A new commit lands on main: it becomes the newest commit and the tree follows it.
    push({title, login = 'helios-dev', files: touched}) {
      for (const [path, status, , , previous] of touched) {
        if (status === 'removed') files.delete(path); else files.add(path);
        if (previous) files.delete(previous);
      }
      const date = now + 5 * 60e3, treeSha = hex(repo + ':tree:' + title);
      const sha = makeCommit({title, pr: null, login, files: touched}, date, treeSha);
      buildTree(treeSha);
      info.pushed_at = new Date(date).toISOString();
      return sha;
    },
  };
}

function answer(url, data) {
  const m = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)(\/.*)?$/);
  if (!m || `${m[1]}/${m[2]}`.toLowerCase() !== data.repo.toLowerCase()) return [404, notFound];
  const rest = m[3] || '', per = Number(url.searchParams.get('per_page')) || 30;
  if (!rest) return [200, data.info];
  if (rest === '/commits') return [200, data.commits.slice(0, per)];
  if (rest === '/pulls') return [200, data.pulls.slice(0, per)];
  let x = rest.match(/^\/commits\/([0-9a-f]{40})$/);
  if (x) return data.details.has(x[1]) ? [200, data.details.get(x[1])] : [404, notFound];
  x = rest.match(/^\/git\/trees\/([0-9a-f]{40})$/);
  if (x) return x[1] === data.tree.sha ? [200, data.tree] : [404, notFound];
  return [404, notFound];
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-expose-headers': 'ETag, Link, Location, Retry-After, X-GitHub-OTP, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Used, X-RateLimit-Resource, X-RateLimit-Reset, X-OAuth-Scopes, X-Accepted-OAuth-Scopes, X-Poll-Interval, X-GitHub-Media-Type, X-GitHub-SSO, X-GitHub-Request-Id, Deprecation, Sunset',
};
function face(id) {
  const hue = (Number(id) * 67) % 360, letter = {100: 'E', 101: 'H', 102: 'C', 103: 'R'}[id] || '?';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${hue} 55% 45%)"/><text x="32" y="42" font-family="Arial,sans-serif" font-size="30" font-weight="700" text-anchor="middle" fill="#fff">${letter}</text></svg>`;
}

// Serve the fixture to a Playwright page or browser context. requests collects every API path
// asked for; respond(url, data) may return a {status, body, headers} to answer a request itself.
export async function routeGitHub(target, {repo = FIXTURE_REPO, now = Date.now(), requests = [], respond, remaining = 60} = {}) {
  const data = fixture({repo, now});
  const reset = Math.floor(now / 1000) + 3600;
  await target.route('https://api.github.com/**', async route => {
    const url = new URL(route.request().url());
    requests.push(url.pathname + url.search);
    remaining = Math.max(0, remaining - 1);
    const budget = {'x-ratelimit-limit': '60', 'x-ratelimit-remaining': String(remaining), 'x-ratelimit-reset': String(reset), 'x-ratelimit-used': String(60 - remaining), 'x-ratelimit-resource': 'core'};
    const custom = respond?.(url, data);
    if (custom) return route.fulfill({status: custom.status, contentType: 'application/json; charset=utf-8', headers: {...CORS, ...budget, ...custom.headers}, body: JSON.stringify(custom.body)});
    const [status, body] = answer(url, data);
    return route.fulfill({status, contentType: 'application/json; charset=utf-8', headers: {...CORS, ...budget}, body: JSON.stringify(body)});
  });
  await target.route('https://avatars.githubusercontent.com/**', route => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    return route.fulfill({status: 200, contentType: 'image/svg+xml', headers: CORS, body: face(id)});
  });
  return data;
}
