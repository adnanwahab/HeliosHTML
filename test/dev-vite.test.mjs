import {afterAll, beforeAll, expect, test} from 'bun:test';
import {copyFile, mkdir, mkdtemp, readFile, rm, utimes, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHeliosViteServer} from '../scripts/dev-vite.mjs';

let root, dev, origin, socket;
let builds = 0;
const messages = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, description) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    const result = await check();
    if (result) return result;
    await pause(30);
  }
  throw Error(`Timed out waiting for ${description}`);
}
async function messageAfter(index, check, description) {
  return until(() => messages.slice(index).find(check), description);
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'helios-vite-test-'));
  await Promise.all(['public', 'scripts', 'docs', 'data', 'src'].map(folder => mkdir(join(root, folder))));
  await Promise.all([
    writeFile(join(root, 'netlify.toml'), '[[redirects]]\nfrom = "/laws"\nto = "/public/laws.html"\nstatus = 200\n\n[[redirects]]\nfrom = "/workshop"\nto = "/workshop.html"\nstatus = 200\n'),
    writeFile(join(root, 'public', 'laws.html'), '<!doctype html><html><head><link rel="stylesheet" href="/public/theme.css"></head><body><h1>Published bills</h1><script type="module" src="/public/live.js"></script></body></html>'),
    writeFile(join(root, 'public', 'theme.css'), 'body { color: maroon; }'),
    writeFile(join(root, 'public', 'live.js'), 'export const value = 1; if (import.meta.hot) import.meta.hot.accept();'),
    writeFile(join(root, 'public', 'classic.js'), 'window.classicValue = 1;'),
    writeFile(join(root, 'public', 'catalog.json'), '{"title":"First catalog"}'),
    writeFile(join(root, 'index.html'), '<html><body>Original workshop</body></html>'),
    writeFile(join(root, '.env'), 'PRIVATE_TEST_TOKEN=do-not-serve'),
    writeFile(join(root, 'private-source.js'), 'const privateSource = "do-not-serve";'),
  ]);
  dev = await createHeliosViteServer({root, port: 0, build: async () => {
    builds++;
    await rm(join(root, 'dist'), {recursive: true, force: true});
    await mkdir(join(root, 'dist', 'public'), {recursive: true});
    const bills = await readFile(join(root, 'public', 'laws.html'), 'utf8');
    await writeFile(join(root, 'dist', 'index.html'), bills.replace('Published bills', 'Built homepage'));
    for (const name of ['laws.html', 'theme.css', 'live.js', 'classic.js', 'catalog.json']) await copyFile(join(root, 'public', name), join(root, 'dist', 'public', name));
    await copyFile(join(root, 'index.html'), join(root, 'dist', 'workshop.html'));
  }, api: {app: async request => {
    const headers = new Headers({'content-type': 'application/json'});
    headers.append('set-cookie', 'first=one; Path=/');
    headers.append('set-cookie', 'second=two; Path=/');
    return new Response(JSON.stringify({path: new URL(request.url).pathname, query: new URL(request.url).search, method: request.method, body: await request.text()}), {status: 201, headers});
  }}});
  origin = `http://127.0.0.1:${dev.server.httpServer.address().port}`;
  // Use the same token as Vite's injected client, including its origin check.
  const client = await (await fetch(origin + '/@vite/client')).text();
  const token = client.match(/const wsToken = "([^"]+)"/)?.[1];
  if (!token) throw Error('Vite client WebSocket token is missing');
  socket = new WebSocket(origin.replace('http:', 'ws:') + '/?token=' + token, 'vite-hmr');
  socket.addEventListener('message', event => messages.push(JSON.parse(event.data)));
  await until(() => messages.some(message => message.type === 'connected'), 'Vite WebSocket connection');
}, 15000);

afterAll(async () => {
  socket?.close();
  await dev?.close();
  if (root) await rm(root, {recursive: true, force: true});
});

test('serves built homepage and Netlify aliases through Vite without source access', async () => {
  const [home, laws, workshop, missing, privateFile, outside] = await Promise.all([
    fetch(origin + '/?bill=100'), fetch(origin + '/laws?bill=23'), fetch(origin + '/workshop'), fetch(origin + '/missing-page'), fetch(origin + '/.env'), fetch(origin + '/@fs' + join(root, 'private-source.js')),
  ]);
  expect(await home.text()).toContain('Built homepage');
  const lawsHtml = await laws.text();
  expect(lawsHtml).toContain('Published bills');
  expect(lawsHtml).toContain('/@vite/client');
  expect(await workshop.text()).toContain('Original workshop');
  expect(missing.status).toBe(404);
  expect(privateFile.status).toBe(404);
  expect(outside.status).toBe(403);
  expect(await outside.text()).not.toContain('do-not-serve');
});

test('preserves API methods, body, query and multiple cookies', async () => {
  const response = await fetch(origin + '/api/example?bill=23', {method: 'POST', body: 'journal entry'});
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({path: '/api/example', query: '?bill=23', method: 'POST', body: 'journal entry'});
  expect(response.headers.getSetCookie()).toEqual(['first=one; Path=/', 'second=two; Path=/']);
  for (const path of ['/email/unsubscribe', '/proxy/ycr/story']) {
    expect((await (await fetch(origin + path)).json()).path).toBe(path);
  }
});

test('CSS edits send an HMR update without a build or full reload', async () => {
  await (await fetch(origin + '/public/theme.css?direct')).text();
  const initialBuilds = builds;
  const start = messages.length;
  await writeFile(join(root, 'public', 'theme.css'), 'body { color: gold; }');
  const update = await messageAfter(start, event => event.type === 'update' && event.updates.some(item => item.type === 'css-update'), 'CSS HMR');
  expect(update.updates.some(item => item.path.includes('theme.css'))).toBe(true);
  expect(await (await fetch(origin + '/public/theme.css?direct')).text()).toContain('gold');
  expect(builds).toBe(initialBuilds);
  expect(messages.slice(start).some(event => event.type === 'full-reload')).toBe(false);
});

test('accepted module edits send module HMR without rebuilding', async () => {
  await (await fetch(origin + '/public/live.js')).text();
  const initialBuilds = builds;
  const start = messages.length;
  await writeFile(join(root, 'public', 'live.js'), 'export const value = 2; if (import.meta.hot) import.meta.hot.accept();');
  const update = await messageAfter(start, event => event.type === 'update' && event.updates.some(item => item.type === 'js-update'), 'module HMR');
  expect(update.updates.some(item => item.path.includes('live.js'))).toBe(true);
  expect(builds).toBe(initialBuilds);
});

test('classic script edits reload when no module accept boundary exists', async () => {
  // Classic scripts may have no Vite module entry; they still need a reload.
  const initialBuilds = builds;
  const start = messages.length;
  await writeFile(join(root, 'public', 'classic.js'), 'window.classicValue = 2;');
  await messageAfter(start, event => event.type === 'full-reload', 'classic script reload');
  expect(await (await fetch(origin + '/public/classic.js')).text()).toContain('classicValue = 2');
  expect(builds).toBe(initialBuilds);
});

test('modules without an HMR accept boundary reload the page', async () => {
  await (await fetch(origin + '/public/classic.js')).text();
  const initialBuilds = builds;
  const start = messages.length;
  await writeFile(join(root, 'public', 'classic.js'), 'window.classicValue = 3;');
  await messageAfter(start, event => event.type === 'full-reload', 'unaccepted module reload');
  expect(builds).toBe(initialBuilds);
});

test('HTML and catalog edits rebuild once and reload after output is ready', async () => {
  const initialBuilds = builds;
  let start = messages.length;
  await writeFile(join(root, 'public', 'laws.html'), '<html><body>Revised published bills</body></html>');
  await messageAfter(start, event => event.type === 'full-reload', 'HTML rebuild reload');
  expect(await (await fetch(origin + '/')).text()).toContain('Revised published bills');
  expect(builds).toBe(initialBuilds + 1);
  start = messages.length;
  await writeFile(join(root, 'public', 'catalog.json'), '{"title":"Revised catalog"}');
  await messageAfter(start, event => event.type === 'full-reload', 'catalog rebuild reload');
  expect(await (await fetch(origin + '/public/catalog.json')).json()).toEqual({title: 'Revised catalog'});
  await pause(250);
  expect(builds).toBe(initialBuilds + 2);
  expect(messages.slice(start).filter(event => event.type === 'full-reload')).toHaveLength(1);
});

test('production builder edits trigger a rebuild and full reload', async () => {
  const initialBuilds = builds;
  const start = messages.length;
  await writeFile(join(root, 'scripts', 'build-fixture.mjs'), '// revised builder input\n');
  await messageAfter(start, event => event.type === 'full-reload', 'builder edit reload');
  await pause(150);
  expect(builds).toBe(initialBuilds + 1);
});

test('unchanged source writes and metadata changes do not cause a rebuild loop', async () => {
  const initialBuilds = builds;
  const start = messages.length;
  const html = join(root, 'public', 'laws.html');
  await writeFile(html, await readFile(html));
  const later = new Date(Date.now() + 1000);
  await utimes(join(root, 'index.html'), later, later);
  await pause(400);
  expect(builds).toBe(initialBuilds);
  expect(messages.slice(start).some(event => event.type === 'full-reload')).toBe(false);
});
