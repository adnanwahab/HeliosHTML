// Build a public directory from the files that are actually shipped. Source
// documents, private data, API routes and assets never enter this inventory.
import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {FEATURE_ROUTES} from '../public/feature-routes.js';

const ORIGIN = 'https://helios-directory.invalid';
const WORKSPACES = new Set(['journal','account','drafting','pull-requests','email']);
const EXCLUDED = new Set(['/public/helios-published-laws.html','/public/feature-workspace.html']);
const PAGE_FILES = new Set(['/index.html','/welcome.html','/launch-dashboard.html','/experiments.html','/public/feature-directory.html','/public/helios-showcase.html','/public/helios-blog.html','/public/blogroll.html','/public/signup.html','/public/apps.html','/public/ecosystem.html','/public/carousel.html','/public/preview-carousel.html']);
const WORKSPACE_FILES = new Set(['/workshop.html','/research.html','/contribute.html','/public/helios-email.html','/public/government-ide.html','/public/law-research.html']);
const ENTITIES = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',times:'×',copy:'©',reg:'®',trade:'™',bull:'•',middot:'·',hearts:'♥'};

export function decodeLabel(value = '') {
  return String(value).replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(entity,key) => {
    if (key[0] !== '#') return ENTITIES[key.toLowerCase()] ?? entity;
    const code = key[1]?.toLowerCase() === 'x' ? parseInt(key.slice(2),16) : Number(key.slice(1));
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '';
  }).replace(/\s+/g,' ').trim();
}

export function isInternalPageUrl(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(value)) return false;
  try {
    const path = decodeURIComponent(value.split(/[?#]/,1)[0]);
    if (path.split('/').some(part => part === '.' || part === '..') || path.startsWith('//') || path.includes('\\')) return false;
    const url = new URL(value,ORIGIN);
    return url.origin === ORIGIN && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/email/unsubscribe');
  } catch { return false; }
}

const attributes = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map(match => [match[1].toLowerCase(),match[3]]));
function metadata(html,file) {
  const title = decodeLabel(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || file.split('/').pop().replace(/\.html$/i,'').replace(/[-_]/g,' '));
  let description = '';
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(tag[0]);
    if (attrs.name?.toLowerCase() === 'description') { description = decodeLabel(attrs.content); break; }
  }
  return {title:title || 'Helios page', ...(description ? {description} : {})};
}

async function htmlFiles(directory,prefix = '') {
  const result = [];
  for (const entry of await readdir(directory,{withFileTypes:true})) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await htmlFiles(join(directory,entry.name),relative+'/'));
    else if (entry.isFile() && /\.html$/i.test(entry.name)) result.push('/'+relative);
  }
  return result.sort();
}

function redirectsFrom(toml) {
  return toml.split('[[redirects]]').slice(1).flatMap(block => {
    const from = block.match(/^\s*from\s*=\s*"([^"]+)"/m)?.[1];
    const to = block.match(/^\s*to\s*=\s*"([^"]+)"/m)?.[1];
    const status = Number(block.match(/^\s*status\s*=\s*(\d+)/m)?.[1]);
    if (!isInternalPageUrl(from) || !isInternalPageUrl(to) || /[*:]/.test(from) || status !== 200) return [];
    return [{from,to,force:/^\s*force\s*=\s*true/m.test(block)}];
  });
}

const fileFor = value => decodeURIComponent(new URL(value,ORIGIN).pathname);
const encodedPath = file => file.split('/').map(part => encodeURIComponent(part)).join('/');
const routeRank = route => (route === '/' ? -10 : route.endsWith('/') ? 8 : route.startsWith('/embed/') ? 6 : route.endsWith('.html') ? 5 : 0);

export async function buildPageDirectory({root = process.cwd(),out = join(root,'dist')} = {}) {
  const files = await htmlFiles(out), fileSet = new Set(files);
  const redirects = redirectsFrom(await readFile(join(root,'netlify.toml'),'utf8'));
  const shadowed = new Set(redirects.filter(route => route.force && route.from !== route.to && fileSet.has(fileFor(route.from))).map(route => fileFor(route.from)));
  const byFile = new Map();
  for (const redirect of redirects) {
    const target = fileFor(redirect.to);
    if (!fileSet.has(target)) continue;
    const candidates = byFile.get(target) ?? [];
    if (!candidates.includes(redirect.from)) candidates.push(redirect.from);
    byFile.set(target,candidates);
  }
  byFile.set('/index.html',['/']);
  const pages = [],seen = new Set();
  const add = page => {
    if (!isInternalPageUrl(page.url)) throw Error('Unsafe page-directory URL: '+page.url);
    if (seen.has(page.url)) return;
    seen.add(page.url);pages.push({id:page.url,...page});
  };
  for (const file of files) {
    if (EXCLUDED.has(file) || shadowed.has(file) || file.startsWith('/public/chrome-learning-capture/')) continue;
    const aliases = (byFile.get(file) ?? []).filter(route => route === '/' || !route.endsWith('/'));
    // Among equally suitable routes, the first declaration is canonical.
    // This keeps friendly aliases such as /carousel ahead of typo aliases.
    const url = aliases.sort((a,b) => routeRank(a)-routeRank(b))[0] || encodedPath(file);
    const meta = metadata(await readFile(join(out,file.slice(1)),'utf8'),file);
    const feature = FEATURE_ROUTES.find(item => item.route === url && !['landing','law-catalog'].includes(item.id));
    const category = PAGE_FILES.has(file) ? 'Page' : WORKSPACE_FILES.has(file) ? 'Workspace' : 'Demo';
    add({url,...meta,...(feature ? {title:feature.title,description:feature.description} : {}),category});
  }
  // A shared HTML shell serves five genuinely different workspaces by route.
  // Keep those views while omitting the unselected shell itself.
  if (fileSet.has('/public/feature-workspace.html')) {
    for (const feature of FEATURE_ROUTES.filter(item => WORKSPACES.has(item.id))) {
      if (redirects.some(route => route.from === feature.route && fileFor(route.to) === '/public/feature-workspace.html')) {
        add({title:feature.title,url:feature.route,category:'Workspace',description:feature.description});
      }
    }
  }
  // Every index panel is a directly addressable page, even though the list is
  // rendered from a single HTML file. Do not invent unpublished bill slots.
  let catalog;
  try { catalog = JSON.parse(await readFile(join(out,'public','helios-published-bills.json'),'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (catalog?.slots) for (const bill of catalog.slots) {
    if (!Number.isInteger(bill.number) || bill.number < 1) throw Error('Invalid public bill number');
    add({title:`Bill ${bill.number} · ${bill.title || 'Open proposal slot'}`,url:`/?bill=${bill.number}`,category:'Bill',...(bill.summary ? {description:decodeLabel(bill.summary)} : {})});
  }
  const order = {Bill:0,Demo:1,Workspace:2,Page:3};
  pages.sort((a,b) => order[a.category]-order[b.category] || (a.category === 'Bill' ? Number(new URL(a.url,ORIGIN).searchParams.get('bill'))-Number(new URL(b.url,ORIGIN).searchParams.get('bill')) : a.title.localeCompare(b.title,'en')) || a.url.localeCompare(b.url));
  const manifest = {version:1,pages};
  await mkdir(join(out,'public'),{recursive:true});
  await writeFile(join(out,'public','helios-page-directory.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const manifest = await buildPageDirectory();
  console.log(`Indexed ${manifest.pages.length} published Helios pages.`);
}
