// Copies the static pages into dist/ for Netlify. Only these files are published;
// the source tree, data, scripts and .git stay out of the site.
import {copyFile, cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildPlanetaryAtlas} from './build-planetary-atlas.mjs';
import {buildAccount} from './build-account.mjs';
import {buildPageDirectory} from './build-page-directory.mjs';
import {buildDelivery} from './build-delivery.mjs';
import {buildPlanDocument} from '../src/notion.js';
import seedCatalog from '../data/catalog.json' with {type: 'json'};

const root = process.cwd();
const out = join(root, 'dist');
const pages = [
  'index.html',
  'research.html',
  'contribute.html',
  'launch-dashboard.html',
  'law-atlas.html',
  'welcome.html',
  'helios_mail.html',
  'helios_ai_landing_page.html',
  'helios_hippie_landing.html',
  'helios_fork.html',
  'helios_braindance.html',
  'world_plan_simulator.html',
  'vote_radar.html',
  'happybearlandia_pocket.html',
  'eight_billion_map.html',
  'three_editor_merge.html',
  'grid.html',
  'lunch.html',
  'helios_100_frontend_demo.html',
  'heliosai_acts_orbit.html',
  'support_every_country.html',
  'neighborhood_consensus.html',
  'long_coil.html',
  'helios-unified.html',
  'helios_notion_preview.html',
  'health_wealth_of_nations.html',
  'heliosai-particle-interface.html',
  'sand_castle.html',
  'sunshine_breakfast.html',
  'communal_science_lab_webgpu (1).html',
  'rainbow_brain.html',
  'morphlab.html',
  'morphlab-offline-demo.html',
  'study_buds.html',
  // Crawlers look for these at the site root.
  'robots.txt',
  'sitemap.xml',
];

await rm(out, {recursive: true, force: true});
await mkdir(out, {recursive: true});
for (const name of pages) await copyFile(join(root, name), join(out, name));
// Preview deployments must not advertise the production contribution inbox.
// Stamp only the built homepage; local and Fly source pages keep their live mode.
const previewBuild = ['deploy-preview','branch-deploy'].includes(process.env.CONTEXT) ||
  (process.env.NETLIFY === 'true' && process.env.CONTEXT !== 'production');
if (previewBuild) {
  const homepage = join(out, 'index.html');
  const html = await readFile(homepage, 'utf8');
  const marker = '<meta name="helios-contribution-mode" content="live">';
  if (html.split(marker).length !== 2) throw new Error('Missing unique contribution mode marker');
  await writeFile(homepage, html.replace(marker, '<meta name="helios-contribution-mode" content="preview">'));
}
await copyFile(join(root, 'docs', 'legacy-home.html'), join(out, 'experiments.html'));
// Preserve the full original workshop at a dedicated route before replacing /.
// Keep old root-relative links and scripts working on /workshop and /workshop/.
const originalWorkshop = await readFile(join(out, 'index.html'), 'utf8');
if (!originalWorkshop.includes('<head>')) throw new Error('Workshop <head> is missing');
const workshopHtml = originalWorkshop
  .replace('<head>', '<head><base href="/">')
  .replace('<link rel="canonical" href="https://helioshtml.com/">', '<link rel="canonical" href="https://helioshtml.com/workshop">')
  .replace('<meta property="og:url" content="https://helioshtml.com/">', '<meta property="og:url" content="https://helioshtml.com/workshop">');
await writeFile(join(out, 'workshop.html'), workshopHtml);
await cp(join(root, 'public'), join(out, 'public'), {recursive: true});
// The published bill studio is the new homepage. The dedicated /laws route stays intact.
// The civilization simulator uses the WebGPU renderer and its WebGL 2 fallback.
// Keep the module pair and its license together without publishing node_modules.
const worldsDir = join(out, 'public', 'civilizations');
for (const name of ['three.core.min.js', 'three.webgpu.min.js']) {
  await copyFile(join(root, 'node_modules', 'three', 'build', name), join(worldsDir, name));
}
await copyFile(join(root, 'node_modules', 'three', 'LICENSE'), join(worldsDir, 'three.LICENSE.txt'));

const publishedBills = await readFile(join(out, 'public', 'helios-published-laws.html'), 'utf8');
const originalBillDefault = "ALIASES[String(raw||'').toUpperCase()]||1";
if (!publishedBills.includes(originalBillDefault)) throw new Error('Published bill selection initializer changed');
const homepageBills = publishedBills
  .replace(' <a class="blog-nav" id="blog-link"', ' <a class="blog-nav" href="/workshop">Workshop</a> <a class="blog-nav" id="blog-link"')
  .replace('</style>', '@media(max-width:580px){#blog-link{display:none}}</style>')
  .replace(originalBillDefault, "ALIASES[String(raw||'').toUpperCase()]||(location.pathname==='/'?5:1)")
  .replace('<link rel="canonical" href="https://helioshtml.com/laws">', '<link rel="canonical" href="https://helioshtml.com/">')
  .replace(/<title>HELIOS AI — \d+ Public Bill Designs<\/title>/, '<title>Helios AI · Public Bill Design Studio</title>');
await writeFile(join(out, 'index.html'), homepageBills);
await buildAccount(root, out);
await buildPlanetaryAtlas(root, out);
// The public editorial catalog is bundled for offline simulations; no database rows or secrets.
await writeFile(join(out, 'public', 'law-catalog.json'), JSON.stringify(seedCatalog));
// Fallback for the Notion screen if the API is unreachable.
await writeFile(join(out, 'notion-preview.json'), JSON.stringify(buildPlanDocument(seedCatalog)));
await writeFile(join(out, 'grid-catalog.json'), JSON.stringify({goals: seedCatalog.goals}));
const pageDirectory = await buildPageDirectory({root,out});
await buildDelivery({root,out});
console.log(`Indexed ${pageDirectory.pages.length} published Helios pages.`);
console.log(`Built Netlify static site in dist/ (${pages.length} files plus public assets).`);
