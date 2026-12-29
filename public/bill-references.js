// Keep research optional. The catalog and its demos work even if the file fails to load.
const byId = id => document.getElementById(id);
const dialog = byId('bill-references');
const current = byId('refs-current');
const all = byId('refs-all');
const search = byId('refs-search');
const list = byId('refs-list');
const count = byId('refs-count');
const pad = n => String(n).padStart(2,'0');
let selected, groups, loading;
const element = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};

async function loadPapers() {
  const response = await fetch(new URL('./bill-references.json', import.meta.url), {cache:'no-cache'});
  if (!response.ok) throw Error('Could not load references');
  const index = await response.json();
  // Match both identities. A reassigned slot must never inherit another proposal's papers.
  return [...document.querySelectorAll('.law-screen .refs-link')].flatMap(link => {
    const panel = link.closest('.law-screen');
    const number = Number(panel.id.slice(4));
    const title = panel.querySelector('.law-title').textContent;
    const entry = index[number];
    if (entry?.title !== title || !entry.papers?.length) return [];
    return [{number, title, papers:entry.papers}];
  });
}

function citation(paper) {
  const item = document.createElement('li');
  const source = element('a', paper.title);
  const url = new URL(paper.url);
  if (url.protocol === 'https:') {
    source.href = url.href;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
  }
  item.append(source, element('small', [paper.authors, paper.year, paper.venue].join(' · ')), element('p', paper.note));
  return item;
}

function render() {
  if (!groups) return;
  const query = search.value.trim().toLowerCase();
  const content = document.createDocumentFragment();
  let bills = 0, total = 0;
  for (const {number, title, papers} of groups) {
    if (search.hidden && number !== selected) continue;
    const matchBill = !query || title.toLowerCase().includes(query) || [String(number),pad(number)].includes(query.replace(/^#/, ''));
    const matches = matchBill ? papers : papers.filter(p => Object.values(p).join(' ').toLowerCase().includes(query));
    if (!matches.length) continue;
    bills++;
    total += matches.length;
    const section = document.createElement('section');
    const heading = element('h3',title);
    if (!search.hidden && number !== selected) {
      const link = element('a',title + ' →');
      link.href = '?bill=' + number + '#references';
      heading.replaceChildren(link);
    }
    const ordered = document.createElement('ol');
    ordered.append(...matches.map(citation));
    section.append(element('strong','Bill ' + pad(number)), heading, ordered);
    content.append(section);
  }
  count.textContent = total + (total === 1 ? ' paper' : ' papers') +
    (search.hidden ? '' : ' · ' + bills + (bills === 1 ? ' bill' : ' bills'));
  if (!total) content.append(element('p', query ? 'No matches. Try a different title, name or keyword.' : 'No papers listed for this bill yet.'));
  list.replaceChildren(content);
  list.scrollTop = 0;
}

function setScope(showAll) {
  search.hidden = !showAll;
  search.value = '';
  current.setAttribute('aria-pressed', String(!showAll));
  all.setAttribute('aria-pressed', String(showAll));
  const url = new URL(location.href);
  url.searchParams.set('bill', selected);
  url.hash = showAll ? 'references-all' : 'references';
  history.replaceState(history.state, '', url);
  render();
}

async function openReferences(number, showAll = false) {
  selected = number;
  current.textContent = 'Bill ' + pad(number);
  const panel = byId('law-' + number);
  current.hidden = !panel.querySelector('.refs-link');
  dialog.style.setProperty('--accent', panel.style.getPropertyValue('--accent'));
  if (!groups) {
    count.textContent = 'Loading…';
    list.replaceChildren();
  }
  setScope(showAll);
  dialog.showModal();
  if (groups) return;
  try {
    loading ??= loadPapers();
    groups = await loading;
    render();
  } catch {
    loading = null;
    count.textContent = 'Unavailable';
    list.replaceChildren(element('p','The papers could not be loaded. Close and reopen References to try again.'));
  }
}

byId('screens').addEventListener('click', event => {
  const link = event.target.closest('.refs-link');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openReferences(Number(link.closest('.law-screen').id.slice(4)));
});
current.addEventListener('click', () => setScope(false));
all.addEventListener('click', () => setScope(true));
search.addEventListener('input', render);
byId('refs-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  const url = new URL(location.href);
  if (['#references','#references-all'].includes(url.hash)) {
    url.hash = '';
    history.replaceState(history.state, '', url);
  }
});

function followLink() {
  const number = Number(byId('current-number').textContent);
  const showAll = location.hash === '#references-all';
  if (!showAll && location.hash !== '#references') {
    if (dialog.open) dialog.close();
    return;
  }
  if (dialog.open) return setScope(showAll);
  if (showAll || document.querySelector('#law-' + number + ' .refs-link')) openReferences(number, showAll);
}
if (document.querySelector('.law-screen')) followLink();
else document.addEventListener('helios:bill-catalog-ready', followLink, {once:true});
if (new URLSearchParams(location.search).get('view') !== 'alternate') window.addEventListener('hashchange', followLink);
