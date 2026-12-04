// Feature carousel: the homepage's featured pages, one live iframe at a time.
// ◀ ▶ buttons to the left and right of the frame switch which page renders; only the
// selected slide has an iframe, so the others cost nothing until chosen.
// Slides: Therapy for 8B, Maple St chain reaction, Comlink: Lantern Park,
// Who Speaks for Everyone (3D + charts) and Who Speaks, in Words.
// Used by index.html (top of the homepage) and public/carousel.html (/carousel).
// To add a slide, append to SLIDES; paths are relative to this file.

export const SLIDES = [
  {
    id: 'therapy-8b',
    eyebrow: 'HELIOS / OPEN MIND · THERAPY FOR 8B',
    title: 'Therapy for all 8 billion of us.',
    body: 'An opt-in care network: journal a few lines a day, earn care credits, and choose how much your therapist sees, from nothing at all up to stepping into your Pensieve together.',
    page: './therapy-for-8-billion.html',
    frameTitle: 'Therapy for 8 billion: an opt-in care network brochure',
    hint: 'Concept brochure · opt-in, private by default · WHO workforce figures, illustrative goal curve.',
    accent: '#f4b860', border: '#7a6a3f', bg: 'linear-gradient(115deg,#1b2238,#1d2a27)',
  },
  {
    id: 'subway-chain',
    eyebrow: 'HELIOS / MAPLE ST · CHAIN REACTION',
    title: 'Marble to train in five moves.',
    body: 'A Rube Goldberg machine on a subway platform: a marble, fourteen fare cards, a seesaw, a bucket and a signal lever bring the next train in. Click into the scene, then use ← → to step through it.',
    page: './subway-chain-reaction.html',
    frameTitle: 'Maple St chain reaction: a 3D Rube Goldberg machine in a subway station',
    hint: 'Three.js scene · drag to look around · step through the machine, or Run all.',
    accent: '#f2c230', border: '#2f7a64', bg: 'linear-gradient(115deg,#173a31,#1d2a27)',
  },
  {
    id: 'comlink-park',
    eyebrow: 'HELIOS / LANTERN PARK · SOCIAL GAME',
    title: 'Comlink: Lantern Park.',
    body: 'Walk a night park, talk to five fictional strangers and follow your handler’s comlink advice: get the number, then ask for the date. Click into the park, then use WASD or tap to walk.',
    page: './comlink-park.html',
    frameTitle: 'Comlink: Lantern Park, a three.js social game with a handler in your ear',
    hint: 'Three.js scene · fictional characters · E or tap someone to talk, 1–3 to answer.',
    accent: '#7dffb0', border: '#3a4562', bg: 'linear-gradient(115deg,#1a1f3a,#1d2438)',
  },
  {
    id: 'who-speaks',
    eyebrow: 'HELIOS / REPRESENTATIVES · WHO SPEAKS',
    title: 'Who speaks for 3,000 people?',
    body: 'Helios sends each decision to the smallest group that can answer it faithfully: a focus group, a citizen jury with expert testimony, delegates and digital twins, or everyone. Pick a stakes level and watch who gets asked.',
    page: './who-speaks-for-everyone.html',
    frameTitle: 'Who Speaks for Everyone: representatives in a simulated town of 3,000, in three.js and d3',
    hint: 'Three.js + d3 · simulated town, regions, opinions and the proposal are made up · drag to turn the town.',
    accent: '#ff5a36', border: '#3d5560', bg: 'linear-gradient(115deg,#0d1316,#16262b)',
  },
  {
    id: 'who-speaks-words',
    eyebrow: 'HELIOS / REPRESENTATIVES · THE RECORD',
    title: 'Who speaks, in words.',
    body: 'The same town as a clerk’s record: journals, the focus group transcript, expert testimony, juror remarks, your digital twin’s draft vote and the charter ballot.',
    page: './who-speaks-in-words.html',
    frameTitle: 'Who Speaks, in Words: the town record for each stakes level',
    hint: 'Simulated town: names, journals, testimony and the proposal are made up.',
    accent: '#5fd3bf', border: '#3d5560', bg: 'linear-gradient(115deg,#14201f,#1d2a27)',
  },
];

const CSS = `
.fc{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px 20px;border:1px solid var(--fc-border);border-radius:16px;background:var(--fc-bg);padding:clamp(16px,3vw,24px);margin:0 0 16px;color:#eef3ef;transition:background .3s,border-color .3s}
.fc .fc-eyebrow{margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.14em;color:var(--fc-accent)}
.fc h2{font-size:clamp(23px,4vw,35px);letter-spacing:-.04em;margin:0 0 8px;line-height:1.1}
.fc .fc-body{margin:0;color:#b9c7c1}
.fc .fc-open{display:inline-flex;align-items:center;padding:10px 16px;border:1px solid #ffffff3a;border-radius:10px;color:inherit;font-weight:700;text-decoration:none;white-space:nowrap}
.fc .fc-open:hover{border-color:#fff9}
.fc .fc-stage{grid-column:1/-1;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;height:clamp(420px,56vw,560px)}
.fc .fc-frame{height:100%;border-radius:12px;overflow:hidden;background:radial-gradient(circle at 50% 40%,#24302c,#0b0d0c)}
.fc .fc-frame iframe{display:block;width:100%;height:100%;border:0}
.fc .fc-arrow{width:48px;height:48px;border:1px solid #ffffff40;border-radius:50%;background:#0b0d0cd0;color:#fff;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center;backdrop-filter:blur(6px)}
.fc .fc-arrow:hover{background:#000;border-color:var(--fc-accent)}
.fc .fc-arrow:focus-visible{outline:3px solid var(--fc-accent);outline-offset:2px}
.fc .fc-foot{grid-column:1/-1;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.fc .fc-dots{display:flex;gap:8px}
.fc .fc-dot{width:10px;height:10px;padding:0;border:0;border-radius:50%;background:#ffffff40;cursor:pointer}
.fc .fc-dot[aria-current=true]{background:var(--fc-accent);width:26px;border-radius:5px}
.fc .fc-count{font-size:13px;color:#b9c7c1;font-variant-numeric:tabular-nums}
.fc .fc-hint{margin:0;font-size:13px;color:#b9c7c1}
.fc.fc-full{margin:0;height:100%;grid-template-rows:auto minmax(0,1fr) auto;border-radius:0;border-width:0}
.fc.fc-full .fc-stage{height:100%}
@media(max-width:600px){.fc{grid-template-columns:minmax(0,1fr)}.fc .fc-open{justify-self:start}.fc .fc-stage{gap:6px}.fc .fc-arrow{width:34px;height:34px;font-size:15px}}
`;

// Mount the carousel into `root`. Options:
//   full: fill the parent's height (the /carousel page).
//   globalKeys: ← → anywhere on the page switch slides (on the homepage only
//     while focus is inside the carousel, so page shortcuts are untouched).
//   hash: keep the slide id in location.hash so /carousel#subway-chain links work.
export function mountCarousel(root, {full = false, globalKeys = false, hash = false} = {}) {
  if (!document.getElementById('fc-style')) {
    const style = document.createElement('style');
    style.id = 'fc-style';
    style.textContent = CSS;
    document.head.append(style);
  }
  root.classList.add('fc');
  if (full) root.classList.add('fc-full');
  root.setAttribute('aria-roledescription', 'carousel');
  root.innerHTML = `
    <div><p class="fc-eyebrow"></p><h2 id="fc-title"></h2><p class="fc-body"></p></div>
    <a class="fc-open" target="_blank" rel="noopener noreferrer">Open full screen ↗</a>
    <div class="fc-stage">
      <button type="button" class="fc-arrow fc-prev" aria-label="Previous">◀</button>
      <div class="fc-frame"></div>
      <button type="button" class="fc-arrow fc-next" aria-label="Next">▶</button>
    </div>
    <div class="fc-foot"><div class="fc-dots" role="group" aria-label="Choose a slide"></div><span class="fc-count"></span><p class="fc-hint"></p></div>`;
  root.setAttribute('aria-labelledby', 'fc-title');
  const $ = sel => root.querySelector(sel);
  const stage = $('.fc-frame');
  const dots = SLIDES.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fc-dot';
    b.setAttribute('aria-label', s.title);
    b.addEventListener('click', () => show(i));
    $('.fc-dots').append(b);
    return b;
  });

  let index = -1;
  function show(i) {
    i = (i + SLIDES.length) % SLIDES.length;
    if (i === index) return;
    index = i;
    const s = SLIDES[i];
    const page = new URL(s.page, import.meta.url);
    root.style.setProperty('--fc-accent', s.accent);
    root.style.setProperty('--fc-border', s.border);
    root.style.setProperty('--fc-bg', s.bg);
    root.dataset.slide = s.id;
    $('.fc-eyebrow').textContent = s.eyebrow;
    $('#fc-title').textContent = s.title;
    $('.fc-body').textContent = s.body;
    $('.fc-hint').textContent = s.hint;
    $('.fc-open').href = page.pathname;
    $('.fc-count').textContent = `${i + 1} / ${SLIDES.length}`;
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
    // Only the selected slide has an iframe; the previous one is removed.
    stage.querySelector('iframe')?.remove();
    const f = document.createElement('iframe');
    f.src = page.pathname + '?embed';
    f.title = s.frameTitle;
    f.allow = 'fullscreen';
    stage.append(f);
    if (hash && location.hash.slice(1) !== s.id) history.replaceState(null, '', '#' + s.id);
  }

  $('.fc-prev').addEventListener('click', () => show(index - 1));
  $('.fc-next').addEventListener('click', () => show(index + 1));
  const onKey = e => {
    if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (!globalKeys && !root.contains(document.activeElement)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
  };
  (globalKeys ? document : root).addEventListener('keydown', onKey);

  const fromHash = () => SLIDES.findIndex(s => s.id === location.hash.slice(1));
  if (hash) addEventListener('hashchange', () => { const i = fromHash(); if (i > -1) show(i); });
  show(hash && fromHash() > -1 ? fromHash() : 0);
  return {show, get index() { return index; }};
}
