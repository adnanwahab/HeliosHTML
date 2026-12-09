const JOURNAL_KEY = 'helios-private-journal-v1';
const TIME_ZONE = 'America/Chicago';
const $ = id => document.getElementById(id);
const plainObject = value => value && Object.getPrototypeOf(value) === Object.prototype;
const exactKeys = (value, keys) => plainObject(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const safeText = (value, max) => typeof value === 'string' && Boolean(value.trim()) && value.length <= max && !/[<>\u0000-\u001f\u007f]/u.test(value);
const validDate = value => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
const today = () => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:TIME_ZONE, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date()).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};
const rewards = {
  coffee:{label:'Coffee', description:'A pretend coffee stamp. This demo does not place an order or provide a voucher.'},
  'art-pack':{label:'Art pack', description:'A pretend art-pack badge. No physical gift or download is promised.'},
  'seed-packet':{label:'Seed packet', description:'A pretend seed-packet badge. No purchase, shipment or planting supplies are included.'},
};

export function validateBrowserQuest(value, expectedDay = today()) {
  const fail = () => { throw Error('The API did not return one valid activity for today. Reload before accepting a task.'); };
  if (!exactKeys(value, ['id','day','timeZone','source','todo','reward','rewardOptions'])) fail();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.day) || value.day !== expectedDay || value.id !== `daily-quest:${value.day}` || value.timeZone !== TIME_ZONE || value.source !== 'curated') fail();
  if (new Date(`${value.day}T12:00:00Z`).toISOString().slice(0,10) !== value.day) fail();
  const task = value.todo;
  if (!exactKeys(task, ['id','title','description','minutes','theme','steps','journalPrompt']) || task.id !== `${value.id}:todo`) fail();
  if (!safeText(task.title,100) || !safeText(task.description,500) || !safeText(task.theme,60) || !safeText(task.journalPrompt,240)) fail();
  if (!Number.isInteger(task.minutes) || task.minutes < 1 || task.minutes > 30 || !Array.isArray(task.steps) || task.steps.length < 1 || task.steps.length > 3 || task.steps.some(step => !safeText(step,220))) fail();
  const checkReward = reward => {
    if (!exactKeys(reward, ['id','label','description','demo']) || !Object.hasOwn(rewards,reward.id)) fail();
    const canonical = rewards[reward.id];
    if (reward.demo !== true || reward.label !== canonical.label || reward.description !== canonical.description) fail();
  };
  checkReward(value.reward);
  if (!Array.isArray(value.rewardOptions) || value.rewardOptions.length !== 3) fail();
  value.rewardOptions.forEach(checkReward);
  if (value.rewardOptions.map(reward => reward.id).join(',') !== 'coffee,art-pack,seed-packet') fail();
  return value;
}

// This is the same journal used by /journal, not a second task journal. Never
// repair malformed data by silently replacing it with a new empty collection.
export function parsePrivateJournal(raw) {
  if (raw === null) return {version:1, entries:[]};
  const fail = () => { throw Error('Your existing browser journal could not be read safely. Nothing will be overwritten. Open /journal and export your entries before repairing its data.'); };
  if (typeof raw !== 'string' || raw.length > 2200000) fail();
  let value;
  try { value = JSON.parse(raw); } catch { fail(); }
  if (!exactKeys(value, ['version','entries']) || value.version !== 1 || !Array.isArray(value.entries) || value.entries.length > 200) fail();
  const ids = new Set();
  for (const entry of value.entries) {
    if (!exactKeys(entry, ['id','title','body','createdAt','updatedAt']) || typeof entry.id !== 'string' || !entry.id.trim() || entry.id.length > 200 || /[\u0000-\u001f\u007f]/u.test(entry.id) || ids.has(entry.id)) fail();
    if (typeof entry.title !== 'string' || entry.title.length > 120 || typeof entry.body !== 'string' || entry.body.length > 10000 || !validDate(entry.createdAt) || !validDate(entry.updatedAt)) fail();
    ids.add(entry.id);
  }
  return value;
}

export function setupDailyQuest() {
  let quest = null, journal = {version:1, entries:[]}, storageBroken = false;
  const say = (id, message, state = '') => { const node = $(id); if (node) {node.textContent = message; node.dataset.state = state;} };
  const marker = () => `[helios-quest-complete:${quest.id}]`;
  const currentEntry = () => quest && journal.entries.find(entry => entry.id === quest.id);
  const isCompleted = entry => Boolean(entry && entry.body.split(/\r?\n/).includes(marker()));

  function sync() {
    const entry = currentEntry(), completed = !storageBroken && quest && isCompleted(entry), stale = quest && quest.day !== today();
    $('accept-quest').disabled = !quest || storageBroken || Boolean(entry) || stale;
    $('accept-quest').textContent = completed ? 'Completed today' : entry ? 'Accepted for today' : 'Accept today’s quest';
    $('journal-note').disabled = !entry || storageBroken || completed || stale;
    $('complete-quest').disabled = !entry || storageBroken || completed || stale || !$('journal-note').value.trim();
    $('reward-download').hidden = !completed;
    $('reward-lock').hidden = Boolean(completed);
    if (stale) say('quest-status', 'A new day has started in Chicago. Reload to get its one activity.');
    else if (completed && !storageBroken) say('journal-status', 'Completed and saved in your private browser journal. Your free sticker download is unlocked. Nothing was uploaded.', 'success');
    else if (entry && !storageBroken) say('journal-status', 'This quest is in your private journal. Add a reflection to finish it here.');
  }

  function loadJournal() {
    try { journal = parsePrivateJournal(localStorage.getItem(JOURNAL_KEY)); storageBroken = false; }
    catch (error) { storageBroken = true; say('journal-status', error.message || 'Browser storage is unavailable. Existing entries were kept.', 'error'); }
    sync();
  }

  function persist(change) {
    if (!quest || quest.day !== today()) throw Error('Reload to get today’s Chicago activity before saving.');
    // Re-read at click time so manual edits made in /journal are preserved. A
    // second comparison catches a concurrent tab write before this tab saves.
    const baseline = localStorage.getItem(JOURNAL_KEY), latest = parsePrivateJournal(baseline);
    const entries = change(latest.entries);
    const next = {version:1, entries};
    parsePrivateJournal(JSON.stringify(next));
    if (localStorage.getItem(JOURNAL_KEY) !== baseline) throw Error('Another tab changed your journal while saving. Your draft is still here; try again after checking /journal.');
    if (JSON.stringify(entries) !== JSON.stringify(latest.entries)) localStorage.setItem(JOURNAL_KEY, JSON.stringify(next));
    journal = next; storageBroken = false;
  }

  $('accept-quest').addEventListener('click', () => {
    if ($('accept-quest').disabled) return;
    try {
      persist(entries => {
        if (entries.some(entry => entry.id === quest.id)) return entries;
        if (entries.length >= 200) throw Error('Your journal already has 200 entries. Export a copy and remove an old entry in /journal before accepting another.');
        const instant = new Date().toISOString(), task = quest.todo;
        const body = [`Daily quest · ${quest.day}`, '', task.description, '', ...task.steps.map((step,index) => `${index + 1}. ${step}`), '', `Reflection prompt: ${task.journalPrompt}`, '', 'Accepted in this browser.'].join('\n');
        return [...entries, {id:quest.id, title:task.title, body, createdAt:instant, updatedAt:instant}];
      });
      sync();
      say('quest-status', 'Accepted: one activity added to your existing private journal.');
      $('journal-note').focus();
    } catch (error) { loadJournal(); say('journal-status', error.message || 'Could not save. Your existing journal was kept.', 'error'); }
  });

  $('journal-note').addEventListener('input', sync);
  $('completion-form').addEventListener('submit', event => {
    event.preventDefault();
    if ($('complete-quest').disabled) return;
    const note = $('journal-note').value.trim();
    if (!note || note.length > 10000) { say('journal-status', 'Write a nonblank reflection that fits in your 10,000-character journal entry.', 'error'); return; }
    try {
      persist(entries => {
        const entry = entries.find(item => item.id === quest.id);
        if (!entry) throw Error('Accept this quest before completing it.');
        if (isCompleted(entry)) return entries;
        const instant = new Date().toISOString();
        const body = `${entry.body}\n\n${marker()}\nCompleted ${instant}\n\nReflection:\n${note}`;
        if (body.length > 10000) throw Error('This reflection would exceed the journal’s 10,000-character limit. Shorten it; your existing entry has been kept.');
        return entries.map(item => item.id === quest.id ? {...item, body, updatedAt:instant} : item);
      });
      $('journal-note').value = ''; sync();
    } catch (error) { loadJournal(); say('journal-status', error.message || 'Completion could not be saved. Your draft is still here.', 'error'); }
  });

  window.addEventListener('storage', event => { if (event.key === JOURNAL_KEY || event.key === null) loadJournal(); });
  loadJournal();
  say('quest-status', 'Loading today’s one curated activity…');
  fetch('/api/daily-quest', {method:'GET', credentials:'omit', headers:{Accept:'application/json'}, signal:AbortSignal.timeout(10000)})
    .then(async response => {
      if (!response.ok) throw Error('Today’s activity API is unavailable. Reload to try again; no task has been added.');
      const raw = await response.text();
      if (raw.length > 16384) throw Error('The activity response was too large. No task has been added.');
      let data;
      try { data = JSON.parse(raw); } catch { throw Error('The activity API returned an unreadable response. No task has been added.'); }
      quest = validateBrowserQuest(data);
      $('quest-day').textContent = `${quest.day} · ${quest.timeZone}`;
      $('quest-title').textContent = quest.todo.title;
      $('quest-theme').textContent = quest.todo.theme;
      $('quest-duration').textContent = `${quest.todo.minutes} minutes`;
      $('quest-description').textContent = quest.todo.description;
      $('journal-prompt').textContent = quest.todo.journalPrompt;
      $('quest-steps').replaceChildren(...quest.todo.steps.map(step => {const item = document.createElement('li'); item.textContent = step; return item;}));
      say('quest-status', 'Curated by Helios and selected by the API for this Chicago date. One activity today; no reroll.');
      loadJournal();
    })
    .catch(error => { quest = null; sync(); say('quest-status', error.message || 'The activity could not load. Reload to try again.', 'error'); });
}

function setupLenses() {
  const stories = {
    news:'The headline is “11 GB recovered.” The useful question is what was actually measured, and what the evidence supports.',
    design:'The constraint became the design brief: make room, keep the work, then choose one small useful thing to do next.',
    improv:'The computer ran out of room for the grand design. Yes, and: now it has room for one very small adventure.',
  };
  const buttons = [...document.querySelectorAll('[data-lens]')].filter(node => node.tagName === 'BUTTON');
  function choose(lens) {
    if (!Object.hasOwn(stories,lens)) return;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.lens === lens));
    document.body.dataset.lens = lens;
    $('story-line').textContent = stories[lens];
  }
  for (const button of buttons) button.addEventListener('click', () => choose(button.dataset.lens));
  choose(buttons.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.lens || 'news');
}

function setupSwarm() {
  const button = $('load-swarm');
  button.addEventListener('click', () => {
    if (button.disabled) return;
    button.disabled = true;
    const frame = document.createElement('iframe');
    frame.src = './nanoswarm.html?embed=swarm'; frame.title = 'Nanoswarm: an optional interactive swarm'; frame.className = 'swarm-frame'; frame.allow = 'fullscreen';
    $('swarm-container').replaceChildren(frame);
  });
}

function setupNewsletter() {
  const form = $('newsletter-form'), email = $('newsletter-email'), consent = $('newsletter-consent'), submit = $('newsletter-submit'), status = $('newsletter-status');
  let busy = false;
  function sync() { submit.disabled = busy || !consent.checked; email.disabled = busy; consent.disabled = busy; }
  consent.addEventListener('change', sync);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !consent.checked) return;
    if (!email.value.trim() || !email.checkValidity()) { email.reportValidity(); status.textContent = 'Enter a valid email address.'; status.dataset.state = 'error'; return; }
    const body = {email:email.value.trim(), company:$('newsletter-company').value, source:'llamatools-daily-election-newsletter', consent:true};
    busy = true; sync(); status.textContent = 'Saving your email opt-in…'; status.dataset.state = '';
    try {
      const response = await fetch('/api/email/subscribe', {method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json'}, body:JSON.stringify(body), signal:AbortSignal.timeout(15000)});
      let data;
      try { data = await response.json(); } catch { throw Error('The subscription service returned an unreadable response.'); }
      if (!response.ok || data?.ok !== true) throw Error(typeof data?.error === 'string' ? data.error.slice(0,300) : 'The server did not confirm your subscription.');
      status.textContent = typeof data.message === 'string' && data.message.length <= 600 ? data.message : 'Your opt-in was saved. No daily email schedule has been confirmed.';
      status.dataset.state = 'success'; form.reset();
    } catch (error) { status.textContent = `Subscription not confirmed: ${error.message || 'Please try again.'}`; status.dataset.state = 'error'; }
    finally { busy = false; sync(); }
  });
  sync();
}

if (typeof document !== 'undefined' && $('quest-title')) {
  setupDailyQuest(); setupLenses(); setupSwarm(); setupNewsletter();
}
