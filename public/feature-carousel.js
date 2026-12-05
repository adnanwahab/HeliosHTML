// Feature carousel: the homepage's featured pages, one live iframe at a time.
// ◀ ▶ buttons to the left and right of the frame switch which page renders; only the
// selected slide has an iframe, so the others cost nothing until chosen.
// Slides: Pour Decisions first (the spy romance comedy in double-date.html), then the
// pensieve and memory-replay pages (Where are my keys?, Retrace, Therapy for 8B, the
// golden lantern, Conversation Stage), then FlirtFlow, then the other Helios pages (Maple St
// chain reaction, Comlink: Lantern Park, Who Speaks), then the remaining demos exported from
// Claude artifacts as standalone pages in public/, then two Claude Design landing pages
// (Tabletwin, Nanoswarm) that run on dc-lite.js.
// Used by index.html (top of the homepage) and public/carousel.html (/carousel).
// To add a slide, append to SLIDES; paths are relative to this file. A slide may set
// `allow` (e.g. 'camera') to pass an extra permission to its iframe.

export const SLIDES = [
  {
    id: 'pour-decisions',
    eyebrow: 'HELIOS / PORT VEIL · SPY ROMANCE COMEDY',
    title: 'Pour Decisions.',
    body: 'A grandmother in Port Veil has invented the pensieve, and now everyone has one. Feed a cat and your dates’ pensieves forecast a happier evening with you, cast the deciding vote on what the spy services do about it, and talk four witnesses into pouring their memories into the public bowl to catch a thief.',
    page: './double-date.html',
    frameTitle: 'Pour Decisions: a spy romance comedy about the invention of the pensieve',
    hint: 'Fictional comedy · one good deed a day · a council every other morning · a memory heist to solve · progress saves in this browser.',
    accent: '#ff5a76', border: '#24474f', bg: 'linear-gradient(115deg,#0b1c20,#15333b)',
  },
  {
    id: 'pensieve-key-finder',
    eyebrow: 'HELIOS / PENSIEVE · KEY FINDER',
    title: 'Where are my keys?',
    body: 'Pretend everyone’s hippocampus keeps a near-perfect log you can query like a database. Pick a data source (neural, webcam or telepathy) and replay what really happened to the keys last night.',
    page: './pensieve-key-finder.html',
    frameTitle: 'Pensieve Key Finder: querying a memory log to find lost keys, in three.js',
    hint: 'Three.js flat · drag to orbit, scroll to zoom · the memory log is made up.',
    accent: '#ffcc4d', border: '#26343b', bg: 'linear-gradient(115deg,#0b1013,#162127)',
  },
  {
    id: 'retrace-replay',
    eyebrow: 'HELIOS / BRAINDANCE · RETRACE',
    title: 'When did you lose your keys, and why?',
    body: 'Retrace plays back a simulated one-minute recording in 3D while thoughts and sensations surface on the timeline, then walks through five cases and the questions every dispute asks, consent first.',
    page: './retrace-replay.html',
    frameTitle: 'Retrace: a braindance replay of simulated recordings, in three.js',
    hint: 'Three.js replay · simulated recordings · press play, drag to look around.',
    accent: '#ff9a7a', border: '#4a3530', bg: 'linear-gradient(115deg,#140f0d,#2a1d19)',
  },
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
    id: 'golden-lantern',
    eyebrow: 'HELIOS / FIVE SENSES · MYSTERY',
    title: 'Who took the golden lantern?',
    body: 'On the night of December 18 the plaza’s golden lantern vanished. Every day of the month was kept as a memory of what someone saw, heard, smelled, tasted and touched: replay the days, collect clues, then name the thief.',
    page: './missing-golden-lantern.html',
    frameTitle: 'The Missing Golden Lantern: a five-senses memory mystery in a 3D plaza',
    hint: 'Three.js plaza · drag to orbit · fictional plaza and suspects.',
    accent: '#e0a100', border: '#23364a', bg: 'linear-gradient(115deg,#0c1520,#14212f)',
  },
  {
    id: 'conversation-stage',
    eyebrow: 'HELIOS / RECORD · CONVERSATION STAGE',
    title: 'Every conversation, kept and understood.',
    body: 'Turn a recorded conversation into a 3D replay, or rehearse a talk in front of nine simulated listeners who label every moment.',
    page: './conversation-stage.html',
    frameTitle: 'Conversation Stage: conversations replayed in 3D, with nine simulated listeners',
    hint: 'Three.js stage · simulated listeners · speaks with your browser’s built-in voices here.',
    accent: '#ffd27a', border: '#24404a', bg: 'linear-gradient(115deg,#0c1519,#13232b)',
    allow: 'camera',
  },
  {
    id: 'flirtflow',
    eyebrow: 'HELIOS / FLIRTFLOW · CAMPAIGN 2030',
    title: 'More transparency from walled gardens.',
    body: 'Banned mid-conversation on one unverified report, with a boilerplate notice, two emails three seconds apart and an appeal that loops? FlirtFlow promises what actually happened, a named human reviewer, an appeal that works and a data pipeline you can see. Vote FlirtFlow for President 2030.',
    page: './flirtflow.html',
    frameTitle: 'FlirtFlow: a concept dating app campaigning for transparency in moderation',
    hint: 'A concept and a parody, not a real app · compare the two ban notices · your vote only counts in this browser.',
    accent: '#ff4f8b', border: '#343c84', bg: 'linear-gradient(115deg,#12163d,#1c2259)',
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
  {
    id: 'self-driving-world',
    eyebrow: 'HELIOS / CITIES · SELF DRIVING WORLD',
    title: 'Cities where the car drives itself.',
    body: 'A field guide in deck.gl: how the driverless map grows in rings, how remote people help with the hard cases, how cars behave when things go wrong, and what the crash data says so far.',
    page: './self-driving-world.html',
    frameTitle: 'Self Driving World: a deck.gl field guide to driverless cities',
    hint: 'deck.gl maps · geofences, telepresence, conflicts, traffic waves and crash data.',
    accent: '#4cc3ff', border: '#2d5a46', bg: 'linear-gradient(115deg,#111315,#0f2a1e)',
  },
  {
    id: 'universal-constructor',
    eyebrow: 'HELIOS / FABRICATION · UNIVERSAL CONSTRUCTOR',
    title: 'Drawing a 2-nanometer chip with light.',
    body: 'Ten steps, one loop: steps 1–9 repeat nearly 100 times to stack up to 80 layers, until the chip is a skyscraper of circuits. Click into the diagram, then use ← → or Play.',
    page: './universal-constructor.html',
    frameTitle: 'Universal Constructor: the ten steps of 2-nanometer chipmaking, animated',
    hint: 'Animated diagram · after “How We Build 2-Nanometer Microchips with Light” by EngineerMind.',
    accent: '#a98bff', border: '#4a4330', bg: 'linear-gradient(115deg,#1c1a12,#26231a)',
  },
  {
    id: 'bioreactor-motion',
    eyebrow: 'HELIOS / BIOREACTOR · MOTION TRANSFER',
    title: 'A person in a bioreactor, and a robot that moves like them.',
    body: 'Markers on the subject’s joints stream angles down the cable, and the robot replays them after a set delay, within its own joint limits. Click into the scene, then press 1–8 to change the action.',
    page: './bioreactor-motion-transfer.html',
    frameTitle: 'Bioreactor Motion Transfer: a robot replaying a person’s joint angles, in three.js',
    hint: 'Three.js scene · drag to orbit, scroll to zoom · 1–8 change the action.',
    accent: '#5fd8bd', border: '#1e3a34', bg: 'linear-gradient(115deg,#0a1110,#101a18)',
  },
  {
    id: 'midnight-chime',
    eyebrow: 'HELIOS / WOODLAND · CHAIN REACTION',
    title: 'Every collision plays a note.',
    body: 'The Midnight Chime Machine: dominoes, a seesaw, a punched-paper orchestrion, falling marbles and a gong add up to one song. Turn the sound on and run the machine.',
    page: './midnight-chime-machine.html',
    frameTitle: 'The Midnight Chime Machine: a musical chain-reaction contraption',
    hint: 'Sound on · Space pauses · drag or scroll to look around · tap any chime.',
    accent: '#f1e3b8', border: '#2c4a44', bg: 'linear-gradient(115deg,#061716,#0d2522)',
  },
  {
    id: 'photon-garden',
    eyebrow: 'HELIOS / LIGHT · PHOTON GARDEN',
    title: 'Draw walls, move the lamp, watch the light settle.',
    body: 'A 2D light tracer: draw walls in diffuse, mirror, glass and other materials, and watch them bounce, bend and soak up the lamp’s light.',
    page: './photon-garden.html',
    frameTitle: 'Photon Garden: a 2D light tracer you draw walls in',
    hint: 'Drag to draw a wall · drag the lamp · Shift-click a wall to erase · ⌘/Ctrl-Z undoes.',
    accent: '#ffcf7a', border: '#2a2d35', bg: 'linear-gradient(115deg,#07080a,#16181d)',
  },
  {
    id: 'watercolor-room',
    eyebrow: 'HELIOS / SHADERS · WATERCOLOR',
    title: 'A hotel room, in watercolor.',
    body: 'A real-time 3D room painted on the fly: soft bleeding washes, hand-drawn edges, granulating pigment and cold-press paper. Click into the room, then walk with WASD or the arrow keys.',
    page: './watercolor-hotel-room.html',
    frameTitle: 'Watercolor Hotel Room: a real-time 3D room rendered as a watercolor painting',
    hint: 'Three.js + custom shaders · drag to look · WASD / arrows to walk.',
    accent: '#8ea6ff', border: '#3a4560', bg: 'linear-gradient(115deg,#0e1420,#1a2333)',
  },
  {
    id: 'familiar-dust',
    eyebrow: 'HELIOS / MEMORY · PARTICLE GAME',
    title: 'The dust remembers people.',
    body: 'Sometimes it becomes one. Move with your mouse, a finger or WASD, and when the dust gathers into someone, drift over to them. Starts with four sample people; add your own.',
    page: './familiar-dust.html',
    frameTitle: 'Familiar Dust: a particle game where the dust gathers into people you know',
    hint: 'Canvas particles · the people you add are saved in this browser only.',
    accent: '#7df0c8', border: '#3d2a52', bg: 'linear-gradient(115deg,#160d22,#20132f)',
  },
  {
    id: 'dreamcaster',
    eyebrow: 'HELIOS / DREAMS · CARD GAME',
    title: 'You run his dreams.',
    body: 'Theo got dumped by Mara. Send him four dreams a night, then read what he did about it the next morning. You have one window of 7 to 10 years.',
    page: './dreamcaster.html',
    frameTitle: 'Dreamcaster: a card game about sending someone dreams',
    hint: 'Fictional characters · the leaderboard only works on claude.ai.',
    accent: '#ffd66b', border: '#3d378a', bg: 'linear-gradient(115deg,#16133a,#211d52)',
  },
  {
    id: 'errands-with-mom',
    eyebrow: 'HELIOS / HOMETOWN · ERRANDS GAME',
    title: '100 Errands With Mom.',
    body: 'Win back your girlfriend, one grocery run and mall trip at a time. Mom gets tired after three trips, so take her home to rest, and give your girlfriend one gift a day at her place.',
    page: './errands-with-mom.html',
    frameTitle: '100 Errands With Mom: a top-down errands game',
    hint: 'Arrow keys / WASD, or tap where to walk · walk into a door to go inside.',
    accent: '#ff8a5b', border: '#4a3758', bg: 'linear-gradient(115deg,#1a1022,#2a1838)',
  },
  {
    id: 'grand-designer',
    eyebrow: 'HELIOS / STORY TOOLS · GRAND DESIGNER',
    title: 'Move an unlock, and the story rewrites itself.',
    body: 'Move an unlock to a different day: prerequisites hold doors shut, and scenes change depending on what the player has already seen. Copy or import the schedule as JSON.',
    page: './grand-designer.html',
    frameTitle: 'Grand Designer: an unlock schedule that rewrites the story as you plan it',
    hint: 'Story-planning tool · starts from a sample story · edits are saved in this browser.',
    accent: '#f0b4a8', border: '#3a2f2c', bg: 'linear-gradient(115deg,#16110f,#211a18)',
  },
  {
    id: 'tabletwin',
    eyebrow: 'HELIOS / BOARD GAMES · TABLETWIN',
    title: 'Undo for cardboard.',
    body: 'Tabletwin watches your board game through an overhead webcam and mirrors every move in a live 3D twin. It flags rule slips, helps you rebuild a bumped board, and does the scoring math.',
    page: './tabletwin.html',
    frameTitle: 'Tabletwin: a landing page for a webcam twin of your board game, with undo',
    hint: 'Landing-page concept · Undo, Redo and Ghost layout drive the board demo · the waitlist buttons are not wired up.',
    accent: '#f08a3e', border: '#3d3428', bg: 'linear-gradient(115deg,#17140f,#231d16)',
  },
  {
    id: 'nanoswarm',
    eyebrow: 'HELIOS / MEDICINE · NANOSWARM',
    title: 'Medicine that finds its target.',
    body: 'Nanoscale carriers and microrobots take treatment straight to the cells that need it, so a smaller dose does more and the rest of the body is left alone.',
    page: './nanoswarm.html',
    frameTitle: 'Nanoswarm: a landing page with a live simulation of nanobots homing in on tumor cells',
    hint: 'Landing-page concept · WebGPU simulation, Canvas 2D where WebGPU is missing · click to move a target cell.',
    accent: '#5cc8ff', border: '#1d2a44', bg: 'linear-gradient(115deg,#080c16,#0f1830)',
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
.fc .fc-dots{display:flex;flex-wrap:wrap;gap:8px}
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
    f.allow = s.allow ? `fullscreen; ${s.allow}` : 'fullscreen';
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
