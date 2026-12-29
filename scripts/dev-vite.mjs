// Vite serves the same publish directory as Netlify. Sources are watched, never
// served: the production builder owns the homepage, route inventory and bundles.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {watch} from 'node:fs';
import {copyFile, mkdir, readFile, readdir, realpath, stat} from 'node:fs/promises';
import {dirname, extname, join, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';

export function readRewrites(toml) {
  return new Map([...toml.matchAll(/\[\[redirects\]\]([\s\S]*?)(?=\n\[|$)/g)].flatMap(([, block]) => {
    const from = block.match(/^\s*from\s*=\s*"([^"]+)"/m)?.[1];
    const to = block.match(/^\s*to\s*=\s*"([^"]+)"/m)?.[1];
    const status = Number(block.match(/^\s*status\s*=\s*(\d+)/m)?.[1] || 301);
    return from && to?.startsWith('/') && status === 200 ? [[from, decodeURI(to)]] : [];
  }));
}

export const isApiPath = path => path.startsWith('/api/') || path === '/email/unsubscribe' || path === '/proxy/ycr' || path.startsWith('/proxy/ycr/');

function sourceAction(root, file) {
  const name = relative(root, file).split(sep).join('/');
  if (name.startsWith('src/planetary-atlas/')) return 'build';
  if (name.startsWith('public/')) {
    if (['.html', '.json'].includes(extname(name)) || ['public/account.js', 'public/feature-routes.js', 'public/idea-delivery-data.js'].includes(name)) return 'build';
    return 'copy';
  }
  if (/^[^/]+\.(html|txt|xml)$/.test(name) || name === 'netlify.toml' || name === 'docs/legacy-home.html' || name === 'data/catalog.json' || name === 'src/notion.js' || /^scripts\/build[^/]*\.mjs$/.test(name)) return 'build';
  return null;
}

function runBuild(root) {
  return new Promise((resolveBuild, reject) => {
    const child = spawn(process.execPath, ['scripts/build-netlify.mjs'], {cwd: root, stdio: 'inherit'});
    child.on('error', reject);
    child.on('exit', (code, signal) => code === 0 ? resolveBuild() : reject(new Error(`Netlify build failed (${signal || code}).`)));
  });
}

// Native source watches are separate from Vite's output graph. Ignoring native
// dist events avoids reloads halfway through a rebuild and rebuild feedback loops.
async function watchSources({root, dist, server, build, onBuilt}) {
  const pending = new Set();
  const watchers = [];
  const fingerprints = new Map();
  async function fingerprint(file) {
    try {
      if (!(await stat(file)).isFile()) return null;
      return createHash('sha256').update(await readFile(file)).digest('hex');
    } catch (error) {
      if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null;
      throw error;
    }
  }
  async function remember(folder, recursive = false) {
    for (const entry of await readdir(folder, {withFileTypes: true})) {
      const file = join(folder, entry.name);
      if (entry.isDirectory()) { if (recursive) await remember(file, true); }
      else if (sourceAction(root, file)) fingerprints.set(file, await fingerprint(file));
    }
  }
  // APFS/Bun copy operations can report source metadata changes. Compare bytes,
  // so rebuilding dist cannot count as a fresh edit of an unchanged source.
  await remember(root);
  await remember(join(root, 'public'), true);
  await remember(join(root, 'src'), true);
  for (const folder of ['scripts', 'docs', 'data']) await remember(join(root, folder));
  let timer;
  let closed = false;
  let active = Promise.resolve();
  const report = error => {
    server.config.logger.error(error.stack || String(error));
    server.ws.send({type: 'error', err: {message: error.message, stack: ''}});
  };
  async function sync(files) {
    const changes = (await Promise.all(files.map(async file => ({file, hash: await fingerprint(file)}))))
      .filter(({file, hash}) => hash !== (fingerprints.get(file) ?? null));
    if (!changes.length) return;
    files = changes.map(change => change.file);
    let rebuild = files.some(file => sourceAction(root, file) === 'build');
    if (!rebuild) {
      // Additions/removals can change the generated page inventory.
      rebuild = (await Promise.all(files.map(file => stat(file).catch(() => null)))).some(info => !info?.isFile());
    }
    if (rebuild) {
      await build(root);
      await onBuilt();
      server.environments.client.moduleGraph.invalidateAll();
      server.ws.send({type: 'full-reload', path: '*'});
    } else {
      for (const file of files) {
        const target = join(dist, relative(root, file));
        await mkdir(dirname(target), {recursive: true});
        await copyFile(file, target);
        if (['.css', '.js', '.mjs'].includes(extname(file)) && server.environments.client.moduleGraph.getModulesByFile(target)?.size) {
          // Let Vite choose CSS/module HMR or reload when no accept boundary exists.
          server.watcher.emit('change', target);
        } else {
          server.ws.send({type: 'full-reload', path: '*'});
        }
      }
    }
    for (const {file, hash} of changes) {
      if (hash === null) fingerprints.delete(file);
      else fingerprints.set(file, hash);
    }
  }
  function changed(file) {
    if (closed || !sourceAction(root, file)) return;
    pending.add(file);
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      const files = [...pending];
      pending.clear();
      active = active.then(() => sync(files)).catch(report);
    }, 80);
  }
  const locations = [['.', false], ['public', true], ['scripts', false], ['docs', false], ['data', false], ['src', true]];
  for (const [folder, recursive] of locations) {
    const location = resolve(root, folder);
    const watcher = watch(location, {recursive}, (_, filename) => {
      if (filename) changed(resolve(location, String(filename)));
    });
    watcher.on('error', report);
    watchers.push(watcher);
  }
  return {
    async waitForCurrentWork() {
      let current;
      do { current = active; await current; } while (current !== active);
    },
    async close() {
      closed = true;
      clearTimeout(timer);
      for (const watcher of watchers) watcher.close();
      await active;
    },
  };
}

async function localApi() {
  const [{createPGliteDatabase, pgliteDataDir}, {createRuntime}, {createDailyQuestHandler}] = await Promise.all([
    import('../src/db-pglite.js'), import('../src/runtime.js'), import('../src/daily-quest.js'),
  ]);
  const dailyQuest = createDailyQuestHandler();
  let runtime;
  return {
    async app(request, address) {
      if (new URL(request.url).pathname === '/api/daily-quest') return dailyQuest(request);
      runtime ??= (async () => {
        const db = (process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || '').trim() ? undefined : await createPGliteDatabase(pgliteDataDir());
        return createRuntime({db, secure: Boolean(process.env.FLY_APP_NAME)});
      })().catch(error => { runtime = undefined; throw error; });
      return (await runtime).app(request, address);
    },
    async close() { if (runtime) await (await runtime).store.close(); },
  };
}

async function serveApi(req, res, api) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  const init = {method: req.method, headers};
  if (chunks.length) init.body = Buffer.concat(chunks);
  const response = await api.app(new Request(new URL(req.url, `http://${req.headers.host || 'localhost'}`), init), req.socket.remoteAddress || 'local');
  const out = {};
  response.headers.forEach((value, name) => { if (name !== 'set-cookie') out[name] = value; });
  const cookies = response.headers.getSetCookie?.() ?? [];
  if (cookies.length) out['set-cookie'] = cookies;
  res.writeHead(response.status, out);
  res.end(Buffer.from(await response.arrayBuffer()));
}

export async function createHeliosViteServer({root = process.cwd(), host = '127.0.0.1', port = 3000, build = runBuild, api: providedApi} = {}) {
  // macOS /var -> /private/var aliases must match Vite's real file IDs.
  root = await realpath(resolve(root));
  const dist = join(root, 'dist');
  await build(root);
  let rewrites = readRewrites(await readFile(join(root, 'netlify.toml'), 'utf8'));
  const api = providedApi || await localApi();
  let sourceSync;
  let server;
  try {
    server = await createServer({
      root: dist,
      configFile: false,
      envDir: false,
      publicDir: false,
      appType: 'mpa',
      cacheDir: join(root, '.data', 'vite'),
      optimizeDeps: {noDiscovery: true, include: []},
      server: {
        host, port, strictPort: true,
        fs: {strict: true, allow: [dist]},
        watch: {ignored: [dist.replaceAll('\\', '/') + '/**']},
      },
      plugins: [{
        name: 'helios-netlify-development',
        configureServer(vite) {
          vite.middlewares.use((req, res, next) => {
            (async () => {
              const url = new URL(req.url, 'http://localhost');
              if (isApiPath(url.pathname)) return serveApi(req, res, api);
              await sourceSync?.waitForCurrentWork();
              const target = rewrites.get(url.pathname.replace(/\/$/, '')) ?? rewrites.get(url.pathname);
              if (target) req.url = target + url.search;
              next();
            })().catch(next);
          });
        },
      }],
    });
    sourceSync = await watchSources({root, dist, server, build, onBuilt: async () => { rewrites = readRewrites(await readFile(join(root, 'netlify.toml'), 'utf8')); }});
    await server.listen();
  } catch (error) {
    await sourceSync?.close();
    await server?.close();
    await api.close?.();
    throw error;
  }
  return {
    server,
    async close() {
      await sourceSync.close();
      await server.close();
      await api.close?.();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const value = flag => { const i = process.argv.indexOf(flag); return i < 0 ? undefined : process.argv[i + 1]; };
  const port = Number(value('--port') || process.env.PORT || 3000);
  const host = value('--host') || process.env.HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid development server port.');
  const dev = await createHeliosViteServer({port, host});
  dev.server.printUrls();
  console.log('Serving the Netlify build. CSS/modules use Vite HMR; HTML/catalog/build edits rebuild and reload.');
  let stopping = false;
  const stop = async () => { if (stopping) return; stopping = true; await dev.close(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
