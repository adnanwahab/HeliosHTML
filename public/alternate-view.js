const $ = id => document.getElementById(id);
const parameters = new URLSearchParams(location.search);
const alternate = parameters.get('view') === 'alternate';
const toggle = $('view-toggle');
if (alternate) {
  document.title = 'Helios · Alternate view · All pages';
  document.documentElement.dataset.indexView = 'alternate';
  $('alternate-view').hidden = false;
  toggle.textContent = 'Slide view';
  const returnUrl = new URL('/',location.origin);
  const bill = Number(parameters.get('bill'));
  if (Number.isInteger(bill) && bill > 0 && bill <= 100) returnUrl.searchParams.set('bill',String(bill));
  toggle.href = returnUrl.pathname + returnUrl.search;
  toggle.setAttribute('aria-label','Return to slide view');
  const state = {pages:[],page:1,query:'',category:'all'};
  const categories = ['all','Bill','Demo','Workspace','Page'];
  const symbols = {Bill:'✳',Demo:'◈',Workspace:'⌘',Page:'✦'};
  const input = $('page-search'), category = $('page-category'), grid = $('page-grid');
  function readUrl() {
    const params = new URLSearchParams(location.search);
    state.page = Math.max(1,Math.floor(Number(params.get('page')))||1);
    state.query = (params.get('q')||'').slice(0,180);
    state.category = categories.includes(params.get('category')) ? params.get('category') : 'all';
    input.value = state.query; category.value = state.category;
  }
  function writeUrl(push=false) {
    const url = new URL(location.href);
    url.searchParams.set('view','alternate');
    for (const [name,value] of [['page',state.page > 1 ? String(state.page) : ''],['q',state.query],['category',state.category === 'all' ? '' : state.category]]) {
      if (value) url.searchParams.set(name,value); else url.searchParams.delete(name);
    }
    url.hash = '';
    if (url.href !== location.href) history[push ? 'pushState' : 'replaceState'](null,'',url);
  }
  function card(page,index) {
    const link = document.createElement('a');
    link.className = 'page-tile page-card'; link.href = page.url; link.dataset.category = page.category;
    link.setAttribute('aria-label',page.title+' · '+page.category);
    const top = document.createElement('span'); top.className = 'page-tile-top';
    const number = document.createElement('span'); number.textContent = String(index+1).padStart(3,'0');
    const glyph = document.createElement('span'); glyph.className = 'page-glyph'; glyph.textContent = symbols[page.category] || '✦'; glyph.setAttribute('aria-hidden','true');
    top.append(number,glyph);
    const title = document.createElement('span'); title.className = 'page-tile-title'; title.textContent = page.title;
    const type = document.createElement('span'); type.className = 'page-tile-category'; type.textContent = page.category;
    link.append(top,title,type); link.title = page.title+'\n'+page.url;
    const inspect = () => {$('grid-detail-title').textContent = page.title; $('grid-detail-link').textContent = page.url; $('grid-detail-link').href = page.url; $('grid-detail-link').hidden = false;};
    link.addEventListener('focus',inspect); link.addEventListener('pointerenter',inspect);
    return link;
  }
  function render(push=false) {
    const query = state.query.trim().toLocaleLowerCase();
    const filtered = state.pages.filter(page => (state.category === 'all' || page.category === state.category) && (!query || [page.title,page.url,page.description||''].join(' ').toLocaleLowerCase().includes(query)));
    const count = filtered.length, pageCount = Math.max(1,Math.ceil(count/100));
    state.page = Math.min(state.page,pageCount); writeUrl(push);
    const start = (state.page-1)*100, fragment = document.createDocumentFragment();
    for(let position=0;position<100;position++) {
      const page = filtered[start+position];
      if (page) fragment.append(card(page,start+position));
      else {const empty = document.createElement('div'); empty.className = 'page-tile page-tile-empty'; empty.setAttribute('aria-hidden','true'); empty.textContent = '·'; fragment.append(empty);}
    }
    grid.replaceChildren(fragment);
    $('directory-result-status').textContent = count ? `${count} ${count === 1 ? 'page' : 'pages'}${query || state.category !== 'all' ? ' found' : ' to explore'} · showing ${start+1}–${Math.min(start+100,count)}` : 'No pages found. Try a different search or category.';
    $('grid-page-status').textContent = `Page ${state.page} of ${pageCount}`;
    $('grid-prev').disabled = state.page <= 1; $('grid-next').disabled = state.page >= pageCount;
    $('grid-detail-title').textContent = 'Point to or focus a tile to see its full title and address.'; $('grid-detail-link').hidden = true;
  }
  function resetScroll(scrollPage=false) {$('page-grid-scroll').scrollTo({top:0,left:0,behavior:'instant'}); if(scrollPage)$('page-grid-scroll').scrollIntoView({behavior:'instant',block:'start'});}
  input.addEventListener('input',()=>{state.query = input.value.slice(0,180); state.page=1; render(); resetScroll();});
  category.addEventListener('change',()=>{state.category=category.value; state.page=1; render(); resetScroll();});
  $('grid-prev').addEventListener('click',()=>{state.page--; render(true); resetScroll(true);});
  $('grid-next').addEventListener('click',()=>{state.page++; render(true); resetScroll(true);});
  for (const button of document.querySelectorAll('[data-grid-scale]')) button.addEventListener('click',()=>{
    $('alternate-view').classList.toggle('grid-fit',button.dataset.gridScale === 'fit');
    for(const item of document.querySelectorAll('[data-grid-scale]')) item.setAttribute('aria-pressed',String(item===button));
    $('grid-scale-hint').textContent = button.dataset.gridScale === 'fit' ? '100 tiles per page. Choose Readable to enlarge the grid.' : '100 tiles per page. Scroll across and down to explore.';
  });
  window.addEventListener('popstate',()=>{readUrl(); render(); resetScroll();});
  async function load() {
    $('directory-result-status').textContent = 'Gathering the Helios pages…';
    try {
      const response = await fetch('/public/helios-page-directory.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw Error('Directory unavailable');
      const data = await response.json();
      if (data.version !== 1 || !Array.isArray(data.pages) || !data.pages.length) throw Error('Invalid directory');
      const unique = new Set();
      state.pages = data.pages.map(page=>{
        if (!page || typeof page.title !== 'string' || !page.title.trim() || typeof page.url !== 'string' || !page.url.startsWith('/') || page.url.startsWith('//') || new URL(page.url,location.origin).origin !== location.origin || unique.has(page.url) || !categories.includes(page.category) || page.category==='all') throw Error('Invalid page');
        unique.add(page.url); return page;
      });
      $('page-directory-count').textContent = String(state.pages.length);
      readUrl(); render();
    } catch {
      grid.replaceChildren();
      const message = document.createElement('div'); message.className='directory-error'; message.style.gridColumn='1 / -1';
      const text = document.createElement('p'); text.textContent='The page directory is temporarily unavailable.';
      const retry = document.createElement('button'); retry.type='button'; retry.textContent='Try again'; retry.addEventListener('click',load);
      message.append(text,retry); grid.append(message);
      $('directory-result-status').textContent='Unable to load pages. Retry, or return to Slide view.';
      $('grid-page-status').textContent='Directory unavailable'; $('grid-prev').disabled=true; $('grid-next').disabled=true;
    }
  }
  load();
}
