import {test, expect} from 'bun:test';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setup, client} from './helpers.js';
import {createPGliteDatabase} from '../src/db-pglite.js';
import {createApp} from '../src/app.js';

const path = '/api/capture-the-flag/posts';
const draft = {title: 'Inner compass makes good art', body: 'Do whatever.\n<script>literal text, never HTML</script>'};
const read = (rt, suffix = '', headers = {}) => rt.app(new Request('http://localhost' + path + suffix, {headers}));
const post = async (browser, content = draft, headers = {}) => browser.post(path, content, headers);
const deletedPath = id => path + '/' + id + '/delete';

test('blog publication persists across restart, is public, and exposes ownership only as a boolean', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'helios-public-blog-'));
  let rt = await setup({db: await createPGliteDatabase(dir), env: {}});
  try {
    const browser = await client(rt), stranger = await client(rt);
    const initial = await (await read(rt)).json();
    expect(initial).toEqual({posts: [], nextCursor: null, writable: true});
    const result = await post(browser);
    expect(result.status).toBe(201);
    const {post: published} = await result.json();
    expect(published).toMatchObject({...draft, canDelete: true});
    expect(published.id).toMatch(/^[a-f0-9-]{36}$/);
    expect(Number.isFinite(Date.parse(published.createdAt))).toBe(true);
    const publicFeed = await (await read(rt)).json();
    expect(publicFeed.posts).toEqual([{...published, canDelete: false}]);
    expect(Object.keys(publicFeed.posts[0]).sort()).toEqual(['body', 'canDelete', 'createdAt', 'id', 'title']);
    expect((await (await read(rt, '', {cookie: browser.cookie})).json()).posts[0].canDelete).toBe(true);
    expect((await (await read(rt, '', {cookie: stranger.cookie})).json()).posts[0].canDelete).toBe(false);
    expect(JSON.stringify(publicFeed)).not.toContain(browser.cookie.split('=')[1]);
    const actor = (await rt.store.authenticate(browser.cookie.split('=')[1])).id;
    expect(JSON.stringify(publicFeed)).not.toContain(actor);
    await rt.store.close();
    rt = await setup({db: await createPGliteDatabase(dir), env: {}});
    expect((await (await read(rt)).json()).posts).toEqual([{...published, canDelete: false}]);
  } finally { await rt.store.close(); await rm(dir, {recursive: true, force: true}); }
});

test('publication rejects missing session, bad CSRF, cross-origin requests and invalid plain-text payloads', async () => {
  const rt = await setup({env: {}});
  try {
    const browser = await client(rt);
    expect((await post(browser, draft, {cookie: ''})).status).toBe(403);
    expect((await post(browser, draft, {'x-csrf-token': 'wrong'})).status).toBe(403);
    expect((await post(browser, draft, {origin: 'https://evil.test'})).status).toBe(403);
    expect((await post(browser, draft, {'idempotency-key': ''})).status).toBe(400);
    for (const value of [null, [], {...draft, actor: 'forged'}, {...draft, title: ''}, {...draft, title: 'a'.repeat(161)}, {...draft, body: 'b'.repeat(16001)}, {...draft, body: 'bad\u0000text'}, {...draft, title: 'two\nlines'}]) {
      expect((await post(browser, value)).status).toBe(400);
    }
    expect((await (await read(rt)).json()).posts).toEqual([]);
    const response = await post(browser, {title: 'Unicode text', body: '界'.repeat(16000)});
    expect(response.status).toBe(201);
    expect((await response.json()).post.body.length).toBe(16000);
  } finally { await rt.store.close(); }
});

test('retry receipts publish only once, reject changed text, and do not republish deleted posts', async () => {
  const rt = await setup({env: {}});
  try {
    const browser = await client(rt), stranger = await client(rt), key = crypto.randomUUID();
    const headers = {'idempotency-key': key};
    const created = await (await post(browser, draft, headers)).json();
    expect(await (await post(browser, draft, headers)).json()).toEqual(created);
    expect((await post(browser, {...draft, title: 'Changed'}, headers)).status).toBe(409);
    expect((await (await read(rt)).json()).posts).toHaveLength(1);
    const quota = (await rt.db.query("SELECT count FROM limits WHERE key LIKE 'capture-post-session:%'")).rows;
    expect(quota).toEqual([{count: 1}]);
    expect((await stranger.post(deletedPath(created.post.id), {})).status).toBe(403);
    expect((await browser.post(deletedPath(created.post.id), {}, {'x-csrf-token': 'wrong'})).status).toBe(403);
    const deleteHeaders = {'idempotency-key': crypto.randomUUID()};
    const deleted = await browser.post(deletedPath(created.post.id), {}, deleteHeaders);
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toEqual({id: created.post.id, deleted: true});
    expect(await (await browser.post(deletedPath(created.post.id), {}, deleteHeaders)).json()).toEqual({id: created.post.id, deleted: true});
    expect((await (await read(rt)).json()).posts).toEqual([]);
    expect((await post(browser, draft, headers)).status).toBe(410);
    const receipts = JSON.stringify((await rt.db.query('SELECT response FROM receipts')).rows);
    expect(receipts).not.toContain(draft.body);
    expect(receipts).not.toContain(draft.title);
  } finally { await rt.store.close(); }
});

test('an optional verified account owns posts across browsers without claiming earlier guest posts', async () => {
  const accountFetch = async (_url, options) => {
    const token = new Headers(options.headers).get('authorization');
    return token === 'Bearer same-account' ? Response.json({id: '11111111-1111-4111-8111-111111111111'}) : Response.json({}, {status: 401});
  };
  const rt = await setup({env: {}, accountFetch});
  try {
    const one = await client(rt), two = await client(rt);
    const guest = (await (await post(one)).json()).post;
    const auth = {'x-helios-access-token': 'same-account'};
    const signed = (await (await post(one, {...draft, title: 'Account post'}, auth)).json()).post;
    const viewed = (await (await read(rt, '', {...auth, cookie: two.cookie})).json()).posts;
    expect(viewed.find(p => p.id === signed.id).canDelete).toBe(true);
    expect(viewed.find(p => p.id === guest.id).canDelete).toBe(false);
    expect((await two.post(deletedPath(guest.id), {}, auth)).status).toBe(403);
    expect((await two.post(deletedPath(signed.id), {}, auth)).status).toBe(200);
  } finally { await rt.store.close(); }
});

test('the public feed uses stable cursor pages capped at 50 without duplicates', async () => {
  const rt = await setup({env: {}});
  try {
    // Distinct test sessions populate the feed without bypassing the per-session limit.
    for (let i = 0; i < 51; i++) {
      await rt.db.transaction(q => rt.store.capturePosts.createIn(q, {title: 'Post ' + i, body: 'Public text'}, 'actor-' + i, 'session-' + i));
    }
    const first = await (await read(rt)).json();
    expect(first.posts).toHaveLength(50);
    expect(first.nextCursor).toBeTruthy();
    const second = await (await read(rt, '?cursor=' + first.nextCursor)).json();
    expect(second.posts).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    expect(new Set([...first.posts, ...second.posts].map(post => post.id)).size).toBe(51);
    expect((await read(rt, '?cursor=invalid')).status).toBe(400);
    const cursor = Buffer.from(JSON.stringify(['not-a-date', 'bad-id'])).toString('base64url');
    expect((await read(rt, '?cursor=' + cursor)).status).toBe(400);
  } finally { await rt.store.close(); }
});

test('only ten new posts per browser per hour are accepted and retrying does not consume that quota', async () => {
  const rt = await setup({env: {}});
  try {
    const browser = await client(rt), headers = {'idempotency-key': crypto.randomUUID()};
    expect((await post(browser, draft, headers)).status).toBe(201);
    expect((await post(browser, draft, headers)).status).toBe(201);
    for (let i = 0; i < 9; i++) expect((await post(browser, {...draft, title: 'Post ' + i})).status).toBe(201);
    expect((await post(browser)).status).toBe(429);
    expect((await post(browser, draft, headers)).status).toBe(201);
    expect((await (await read(rt)).json()).posts).toHaveLength(10);
  } finally { await rt.store.close(); }
});

test('previews and unsupported adapters are read-only; unavailable storage never reports a publication', async () => {
  const rt = await setup({env: {}});
  try {
    const browser = await client(rt);
    for (const health of [
      {storage: 'pglite', runtime: 'node-server', deploymentContext: 'deploy-preview'},
      {storage: 'supabase-postgres', runtime: 'netlify-functions', deploymentContext: 'deploy-preview'},
      {storage: 'pglite', runtime: 'fly-machine'},
      {storage: 'unknown', runtime: 'node-server'},
    ]) {
      const app = createApp({store: rt.store, health, secure: false});
      expect((await (await app(new Request('http://localhost' + path))).json()).writable).toBe(false);
      expect((await app(new Request('http://localhost' + path, {method: 'POST'}))).status).toBe(503);
    }
    const missing = createApp({store: {...rt.store, capturePosts: undefined}, health: {storage: 'pglite', runtime: 'node-server'}, secure: false});
    expect((await missing(new Request('http://localhost' + path))).status).toBe(503);
    expect((await missing(new Request('http://localhost' + path, {method: 'POST'}))).status).toBe(503);
    const offline = createApp({store: {...rt.store, capturePosts: {...rt.store.capturePosts, createIn: async () => { throw Error('secret database password'); }}}, health: {storage: 'pglite', runtime: 'node-server'}, secure: false});
    const failed = await offline(new Request('http://localhost' + path, {method: 'POST', headers: {origin: 'http://localhost', 'content-type': 'application/json', cookie: browser.cookie, 'x-csrf-token': browser.session.csrfToken, 'idempotency-key': crypto.randomUUID()}, body: JSON.stringify(draft)}));
    expect(failed.status).toBe(503);
    expect(await failed.text()).not.toContain('secret');
    expect((await (await read(rt)).json()).posts).toEqual([]);
  } finally { await rt.store.close(); }
});

test('production capability requires a canonical host and Supabase, without relying on build-only CONTEXT', async () => {
  const rt = await setup({env: {}});
  try {
    for (const deploymentContext of [null, 'production']) {
      const app = createApp({store: rt.store, health: {storage: 'supabase-postgres', runtime: 'netlify-functions', deploymentContext}, secure: false});
      expect((await (await app(new Request('https://helioshtml.com' + path))).json()).writable).toBe(true);
      expect((await (await app(new Request('https://deploy-preview-149--heliosailol.netlify.app' + path))).json()).writable).toBe(false);
      expect((await app(new Request('https://deploy-preview-149--heliosailol.netlify.app' + path, {method: 'POST'}))).status).toBe(503);
    }
    const preview = createApp({store: rt.store, health: {storage: 'supabase-postgres', runtime: 'netlify-functions', deploymentContext: 'deploy-preview'}, secure: false});
    expect((await (await preview(new Request('https://helioshtml.com' + path))).json()).writable).toBe(false);
  } finally { await rt.store.close(); }
});
