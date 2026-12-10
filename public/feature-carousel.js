// Feature carousel: the homepage's featured pages, one live iframe at a time.
// ◀ ▶ buttons to the left and right of the frame switch which page renders; only the
// selected slide has an iframe, so the others cost nothing until chosen.
// Slides: Pour Decisions first (the spy romance comedy in double-date.html), then every
// pensieve and memory page (Where are my keys?, Retrace, Therapy for 8B, the golden lantern,
// Conversation Stage, Pensieve Journal, Pensieve Studio, 8 Billion Pensieves, Hollowmere,
// World Commons), then FlirtFlow and Same Deck, then the Maple St chain reaction, Comlink:
// Lantern Park and Who Speaks, then the civic and social demos, the other demos and the toys
// and light pieces, all exported from Claude artifacts as standalone pages in public/ (a few
// in their own folder with data files), then the Claude Design pages, which run on
// dc-lite.js: Tabletwin, Nanoswarm, the 311 Security Level Triangle, and the December 1
// landing pages (Forkworld through Four nodes, plus Pensieve Studio above), whose 3D figures
// are drawn by lp3d.js.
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
    id: 'pensieve-journal',
    eyebrow: 'HELIOS / PENSIEVE · JOURNAL',
    title: 'Pour today into the basin.',
    body: 'Write a few lines about your day and pour them into a 3D pensieve, where they sink and circle as rings of words. Click a ring to draw that memory back out.',
    page: './pensieve-journal.html',
    frameTitle: 'Pensieve Journal: journal entries poured into a 3D basin of memories',
    hint: 'WebGL basin · drag to turn it · Ctrl+Enter pours · entries stay in this browser.',
    accent: '#b8c8ff', border: '#26304f', bg: 'linear-gradient(115deg,#030716,#0e1631)',
  },
  {
    id: 'pensieve-studio',
    eyebrow: 'HELIOS / PENSIEVE · STUDIO',
    title: 'Edit a shared dream like a film.',
    body: 'Every co-op dream session goes on a timeline. Pull a moment out of the basin, trim it, lay it beside your partner’s version of the same moment, and replay the cut together before it goes up for a vote.',
    page: './pensieve-studio.html',
    frameTitle: 'Pensieve Studio: a landing page for cutting shared dream sessions on a timeline',
    hint: 'Landing-page concept · memories rise from the 3D basin onto two players’ tracks, and where the clips don’t line up, the versions differ.',
    accent: '#ff8a65', border: '#1f3a44', bg: 'linear-gradient(115deg,#0a161b,#122830)',
  },
  {
    id: 'eight-billion-pensieves',
    eyebrow: 'HELIOS / PENSIEVE · 8 BILLION',
    title: 'A pensieve in orbit for everyone on Earth.',
    body: 'Eight billion memory satellites circle the planet, one for each person, and together they project one shared vision. Watch them read, then project your own words or an image.',
    page: './eight-billion-pensieves/index.html',
    frameTitle: '8 Billion Pensieves: a memory satellite for every person on Earth, and the vision they share',
    hint: 'Population from GeoNames and Natural Earth, scaled to 8 billion · the memories are invented examples.',
    accent: '#ffb25e', border: '#272d47', bg: 'linear-gradient(115deg,#05060c,#11152b)',
  },
  {
    id: 'hollowmere',
    eyebrow: 'HELIOS / PENSIEVE · HOLLOWMERE',
    title: 'Everyone remembers you. You remember no one.',
    body: 'Wake in a lakeside village where everyone knows you and you can’t recall your own name. Gather memories, set them in order in the pensieve, and find the one that was never yours.',
    page: './hollowmere.html',
    frameTitle: 'Hollowmere: a village adventure about gathering memories and ordering them in a pensieve',
    hint: 'Fictional village · sound on · WASD, arrows or tap to walk · Space or E to talk.',
    accent: '#ffd66b', border: '#2b3275', bg: 'linear-gradient(115deg,#0a0e3a,#151b55)',
  },
  {
    id: 'world-commons-constitution',
    eyebrow: 'HELIOS / PENSIEVE · WORLD COMMONS',
    title: '100 bills, and 8,000 minds thinking them over.',
    body: 'A constitution for the world: 100 bills crawl around the globe as one worm, while a pensieve beside it holds 8,000 glowing dots, each about a million people, thinking about them.',
    page: './world-commons-constitution.html',
    frameTitle: 'World Commons Constitution: 100 bills on a globe and a pensieve of 8,000 thinkers',
    hint: 'WebGL 2 globe, or a plain list without it · bill text drafted for this prototype · thought traffic is simulated.',
    accent: '#2fd35b', border: '#2b3d33', bg: 'linear-gradient(115deg,#0c0d0e,#12211a)',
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
    id: 'same-deck',
    eyebrow: 'HELIOS / WORK · ALL-HANDS',
    title: 'One all-hands. Two rooms.',
    body: 'The same ten slides play to a room of engineers and a room of executives, and each room hears something different. Step through the deck and watch the miscommunication meter.',
    page: './same-deck-different-planet.html',
    frameTitle: 'Same Deck, Different Planet: one all-hands deck, heard by engineers and by executives',
    hint: '3D rooms · drag to look, scroll or pinch to zoom · Try your own slide only appears on claude.ai.',
    accent: '#ff5c47', border: '#2d3654', bg: 'linear-gradient(115deg,#14161a,#1c2335)',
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
    id: 'bluestem-commons',
    eyebrow: 'HELIOS / NEIGHBORHOOD · HOA',
    title: 'Private journals, shared constitution.',
    body: 'At Bluestem Commons, residents’ private journals inform the neighborhood constitution and the board’s dashboard, and each resident picks which needs leave their device. Play 13 weeks of journals, patches and votes.',
    page: './bluestem-commons.html',
    frameTitle: 'Bluestem Commons HOA: private journals that shape a neighborhood constitution and dashboard',
    hint: 'Fictional Texas HOA with sample data · Journal, Constitution and Dashboard tabs.',
    accent: '#a9b6ff', border: '#34489e', bg: 'linear-gradient(115deg,#141a3d,#1f2c6e)',
  },
  {
    id: 'prime-radiant',
    eyebrow: 'HELIOS / FORECASTING · PRIME RADIANT',
    title: '2,000 futures of one country.',
    body: 'A toy world run 2,000 times from what the Radiant knows today. Observe a year and the world moves one step, the Radiant scores last year’s call and every future runs again. Or unleash the Mule.',
    page: './prime-radiant.html',
    frameTitle: 'Prime Radiant Visualizer: 2,000 simulated futures of one country',
    hint: 'Simulated country, not real data · drag to turn, scroll to zoom · click a line to follow one future.',
    accent: '#ff5a47', border: '#43302c', bg: 'linear-gradient(115deg,#121212,#261a18)',
  },
  {
    id: 'rumor-mill',
    eyebrow: 'HELIOS / MEDIA · RUMOR MILL',
    title: 'Five days, three headlines.',
    body: 'Run a paper in Pebbleton: pick the tricks for each headline and watch the story spread from your subscribers to their friends, while six fact-checkers take notes.',
    page: './rumor-mill.html',
    frameTitle: 'The Rumor Mill: a fake news simulator set in a made-up town',
    hint: 'Everyone in Pebbleton is made up; the tricks are real · tap a trick to add it to a headline.',
    accent: '#f2b705', border: '#5a2a22', bg: 'linear-gradient(115deg,#141210,#2b1a14)',
  },
  {
    id: 'party-of-100',
    eyebrow: 'HELIOS / GAMES · PARTY OF 100',
    title: 'A board game where 100 players move at once.',
    body: 'Everyone rolls at the same time: a turn is a 10-second window, not a queue of 99 people. Race for four stars, dodge ghost spaces that rob the richest player nearby, and play crowd minigames up to 1 vs 99.',
    page: './party-of-100.html',
    frameTitle: 'Party of 100: a board game where all 100 players take their turn at once',
    hint: 'You are the white piece with the pink ring; the other 99 are bots · 5, 10 or 15 rounds.',
    accent: '#ffc21a', border: '#4b3b1d', bg: 'linear-gradient(115deg,#1f1a10,#302515)',
  },
  {
    id: 'helios-morpheus-accord',
    eyebrow: 'HELIOS / DIPLOMACY · THE ACCORD',
    title: 'Two AIs share one channel. You’re in the middle.',
    body: 'Broker an accord between Helios and Morpheus. Every tagged line is a skill check: roll a d20, add your bonus and meet the DC, and the percentage on each option is the real chance.',
    page: './helios-morpheus-accord.html',
    frameTitle: 'Helios and Morpheus Accord: a dice-driven negotiation between two AIs',
    hint: 'Fan demo after the AIs of Deus Ex (2000) · all dialogue is original · not affiliated with the game’s makers.',
    accent: '#ecebe6', border: '#3a3a3c', bg: 'linear-gradient(115deg,#141414,#202024)',
  },
  {
    id: 'cambrian-conversation',
    eyebrow: 'HELIOS / IDEAS · CAMBRIAN CONVERSATION',
    title: 'One dot a day, and ideas evolve.',
    body: 'Add a dot for whatever you noticed today. Days chain into one spine, and ideas that echo each other branch into new phyla.',
    page: './cambrian-conversation.html',
    frameTitle: 'Cambrian Conversation: daily notes that chain into a spine and branch into phyla',
    hint: 'Your dots stay in this browser here · the shared graph and Read today with Claude need claude.ai.',
    accent: '#86f3dc', border: '#1e4a4a', bg: 'linear-gradient(115deg,#03161d,#0c2a30)',
  },
  {
    id: 'send-a-thought',
    eyebrow: 'HELIOS / GLOBE · SEND A THOUGHT',
    title: 'Write it, and send it anywhere on Earth.',
    body: 'Write a thought, pick any city and watch it fly there across the globe. Tap the globe to pick a city, or type any town.',
    page: './send-a-thought/index.html',
    frameTitle: 'Send a Thought: a thought flying across a globe to any city you pick',
    hint: 'City data from GeoNames (CC BY 4.0), map from Natural Earth · your thoughts stay on this device.',
    accent: '#e04cff', border: '#3b2a4c', bg: 'linear-gradient(115deg,#0d0b11,#1e142a)',
  },
  {
    id: 'trains-of-thought',
    eyebrow: 'HELIOS / VOICES · TRAINS OF THOUGHT',
    title: 'A hundred people thinking out loud.',
    body: 'Each thread twists two voices together, the one that wonders and the one that answers back, and every thread runs into the same brain.',
    page: './trains-of-thought.html',
    frameTitle: 'Trains of Thought: a hundred people’s inner voices threaded into one brain',
    hint: 'Hover over anyone to listen in · click to follow their thread.',
    accent: '#ff7a5c', border: '#27446f', bg: 'linear-gradient(115deg,#0d1d3b,#172f57)',
  },
  {
    id: 'rainbow-brain-frames',
    eyebrow: 'HELIOS / MESSAGES · RAINBOW BRAIN',
    title: 'Every message is a puzzle piece.',
    body: 'Since 1995 the Rainbow Brain has sent messages, and each one is a puzzle piece for someone’s frame. Run the years forward and watch the frames fill in.',
    page: './rainbow-brain-frames.html',
    frameTitle: 'Rainbow Brain: messages since 1995 that fill in people’s puzzle frames',
    hint: 'Names are examples · starts in January 1995 · play at ½× to 4×.',
    accent: '#a99bff', border: '#2f2a47', bg: 'linear-gradient(115deg,#0b0a12,#17142a)',
  },
  {
    id: 'dota-patch-ballot',
    eyebrow: 'HELIOS / GAMES · PATCH BALLOT',
    title: 'Vote on the next patch.',
    body: 'Every Dota 2 hero change Valve has shipped since 7.06d, sorted into buffs and nerfs, with a ballot on what should ship next and every next step a hero’s numbers could take.',
    page: './dota-patch-ballot/index.html',
    frameTitle: 'Dota Patch Ballot: Dota 2 patch history, a ballot for the next patch, and possible changes',
    hint: 'Fan-made, not affiliated with Valve · lines are sorted by their wording, so a few are misread · votes stay in this browser.',
    accent: '#eb6263', border: '#2a313b', bg: 'linear-gradient(115deg,#0e1115,#1c222a)',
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
    id: 'lanternwick-time-loom',
    eyebrow: 'HELIOS / TIME · LANTERNWICK',
    title: 'A storm hits at 17:30, and only you know.',
    body: 'Festival day in Lanternwick, Year 412. With Chronos you can slow time, see where everyone is heading, rewind the day and jump a hundred years ahead. Change what eight townspeople do today, then see what the town becomes.',
    page: './lanternwick-time-loom.html',
    frameTitle: 'Lanternwick Time Loom: a festival day you can slow down, rewind and fast-forward a century',
    hint: 'WASD / arrows to walk · E to talk · hold Shift to slow time, F to foresee, R to rewind · T jumps 100 years.',
    accent: '#ffd166', border: '#27423b', bg: 'linear-gradient(115deg,#071a19,#1b2422)',
  },
  {
    id: 'undermind',
    eyebrow: 'HELIOS / PUZZLES · THE UNDERMIND',
    title: 'A brain with six worlds inside.',
    body: 'Pick a glowing region of the brain, warp in and solve its puzzle to bring back a shard. Bring back all six.',
    page: './undermind.html',
    frameTitle: 'The Undermind: six puzzle worlds inside a glowing brain',
    hint: 'Six short puzzles · shards are saved in this browser · Reset starts over.',
    accent: '#fff3c4', border: '#1d4046', bg: 'linear-gradient(115deg,#03181b,#0b2a30)',
  },
  {
    id: 'iris',
    eyebrow: 'HELIOS / CHARACTERS · IRIS',
    title: 'Sees everything. Sure of nothing.',
    body: 'Iris is a rainbow eye that wonders aloud about everything it sees. Reassure it and its certainty jumps, until the next doubt; poke it and watch it flinch.',
    page: './iris-eye.html',
    frameTitle: 'Iris the All-Wondering Eye: a rainbow eye with a certainty meter',
    hint: 'Click the eye or Poke · Reassure Iris raises its certainty, for a moment.',
    accent: '#ffe066', border: '#2b2e5c', bg: 'linear-gradient(115deg,#0b0d22,#171a3e)',
  },
  {
    id: 'spellstorm',
    eyebrow: 'HELIOS / MAGIC · SPELLSTORM',
    title: 'Twelve schools of magic, all at once.',
    body: 'One archmage and twelve schools of magic. Unleash them all at once, or tap a rune to cast one alone.',
    page: './spellstorm.html',
    frameTitle: 'Spellstorm: an archmage casting twelve schools of magic',
    hint: 'Space unleashes all · S slow-mo · L labels · M sound.',
    accent: '#3dffc8', border: '#263a76', bg: 'linear-gradient(115deg,#070b18,#0b1226)',
  },
  {
    id: 'pachinko-lab',
    eyebrow: 'HELIOS / PHYSICS · PACHINKO LAB',
    title: '171 nails and a 1-in-99 jackpot.',
    body: 'A working pachinko machine with steel balls under real physics. Set the handle, watch where the balls go, and read the data counter and slump graph to see where the handle pays.',
    page: './pachinko-lab.html',
    frameTitle: 'Pachinko Lab: a simulated pachinko machine with real physics and a data counter',
    hint: 'A simulation with no money involved · set the handle strength · run at 1×, 5× or 60×.',
    accent: '#ff6a2b', border: '#3f2d22', bg: 'linear-gradient(115deg,#1d1916,#2b201a)',
  },
  {
    id: 'conspiracy-plot-map',
    eyebrow: 'HELIOS / HISTORY · THE HIDDEN HAND',
    title: 'Sixteen real conspiracies, wired like a faction map.',
    body: 'From the Ides of March to Dieselgate: pick a case, then pick anyone on the map to see who they were and what they did.',
    page: './conspiracy-plot-map.html',
    frameTitle: 'Conspiracy Plot Map: sixteen historical conspiracies drawn as a faction map',
    hint: 'From published histories, court records and declassified files · drag to rearrange · ← → change cases.',
    accent: '#e3a83f', border: '#3d3020', bg: 'linear-gradient(115deg,#0b0a08,#1a1610)',
  },
  {
    id: 'light-table-year',
    eyebrow: 'HELIOS / TIME · LIGHT TABLE',
    title: 'A year, one sheet per month.',
    body: 'A wandering knowledge worker’s 2026 on twelve onion-skin sheets pegged in register, so every repeat lands in the same spot through the stack. Stack them, overlay them, or spread them on the wall.',
    page: './light-table-year.html',
    frameTitle: 'Year on the Light Table: a year of routines on twelve stacked onion-skin sheets',
    hint: 'Sample year · drag the disc to turn it, scroll to lift a month, click a day for its agenda · 1–4 switch views.',
    accent: '#e8ecf0', border: '#2c3138', bg: 'linear-gradient(115deg,#111316,#1d2126)',
  },
  {
    id: 'source-within',
    eyebrow: 'HELIOS / LIGHT · THE SOURCE WITHIN',
    title: 'Look deep into yourself.',
    body: 'A slow piece of light after a line from Marcus Aurelius, by way of @StoicEnigmas, about a source of strength that keeps rising if you keep looking.',
    page: './source-within.html',
    frameTitle: 'The Source Within: a light piece after a line from Marcus Aurelius',
    hint: 'WebGPU, or WebGL 2 where it is missing · pause, speed and orbit controls.',
    accent: '#ffb07a', border: '#33305a', bg: 'linear-gradient(115deg,#0d0c1c,#1c1a36)',
  },
  {
    id: 'rainbow-brush',
    eyebrow: 'HELIOS / ART · RAINBOW BRUSH',
    title: 'It paints on its own.',
    body: 'The Rainbow Brush paints a picture by itself, stroke by stroke. Tap a frame for a new picture, or drag across one to paint along.',
    page: './rainbow-brush.html',
    frameTitle: 'The Rainbow Brush: a brush that paints pictures by itself',
    hint: 'Pause and speed controls · right-click or long-press a picture to save it.',
    accent: '#ffe04a', border: '#4c2b1d', bg: 'linear-gradient(115deg,#2a1510,#3b1e15)',
  },
  {
    id: 'pov-hoop-studio',
    eyebrow: 'HELIOS / LIGHT · POV HOOP',
    title: 'Light painting with a spinning hoop.',
    body: 'An LED hoop spins through a long exposure in 3D, and its patterns hang in the air as trails of light. Pick a move, from an antispin flower to a vortex, set the hoop’s pattern and palette, or press Surprise me.',
    page: './pov-hoop-studio.html',
    frameTitle: 'POV Hoop Studio: long-exposure light painting with a spinning LED hoop, in 3D',
    hint: 'Drag to orbit, scroll to zoom · Space plays or pauses · C clears · R randomises · F full screen.',
    accent: '#38e8ff', border: '#262833', bg: 'linear-gradient(115deg,#07070a,#101117)',
  },
  {
    id: 'poi-pattern-studio',
    eyebrow: 'HELIOS / LIGHT · POI STUDIO',
    title: 'Design pixel patterns for LED poi.',
    body: 'Draw a pattern one slice of the spin at a time, string patterns into a sequence of moves, and preview the trails they paint in the air.',
    page: './poi-pattern-studio.html',
    frameTitle: 'Poi Pattern Studio: a pixel pattern designer for LED poi',
    hint: 'Starts from a demo show · T toggles tracer vision · save or open a project as JSON.',
    accent: '#2ad4ff', border: '#2b2742', bg: 'linear-gradient(115deg,#0c0b12,#18152b)',
  },
  {
    id: 'ricochet-spheres',
    eyebrow: 'HELIOS / CSS 3D · RICOCHET',
    title: 'A hundred live pages, in ten spheres.',
    body: 'Ten spheres of ten live iframes, each placed by a single CSS matrix3d(). Eight particles ricochet between them, with the geometry drawn on top: flight midpoints, parallelograms and impact normals.',
    page: './ricochet-spheres.html',
    frameTitle: 'Ricochet spheres: a hundred iframes in ten spheres, with particles ricocheting between them',
    hint: 'CSS 3D transforms · switch between spheres and a helix · toggle each construction overlay.',
    accent: '#e0873a', border: '#3a3026', bg: 'linear-gradient(115deg,#0d1c24,#13242e)',
  },
  {
    id: 'katonah-body-openings',
    eyebrow: 'HELIOS / BODY · KATONAH YOGA',
    title: 'Open the wrists, open the lungs.',
    body: 'Katonah Yoga treats the body as a house and borrows Chinese medicine’s map of organs and channels. Each of 13 openings sits on a channel that runs inward to an organ: open one at a time, or practice the whole house from the feet up.',
    page: './katonah-body-openings.html',
    frameTitle: 'Katonah body openings: thirteen openings on the body’s channels, after Katonah Yoga',
    hint: 'An illustrated map, not medical advice · Practice all goes from the feet up · Reset closes them.',
    accent: '#8fd3e8', border: '#1f3443', bg: 'linear-gradient(115deg,#060b11,#0e1a24)',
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
  {
    id: 'security-level-triangle',
    eyebrow: 'HELIOS / OPEN DATA · SECURITY LEVELS',
    title: 'Who gets to see the data?',
    body: 'Three handling levels for 311 service-request records: red for onsite, gloved analysis of the most sensitive, yellow for onsite analysis, and green for anonymized records anyone can use.',
    page: './security-level-triangle.html',
    frameTitle: '311 Security Level Triangle: three handling levels for 311 service-request data',
    hint: 'A Claude Design board running on dc-lite.js · click a stripe or a level to select it.',
    accent: '#ffc83d', border: '#2a2f38', bg: 'linear-gradient(115deg,#0f1115,#1a1d24)',
  },
  {
    id: 'forkworld',
    eyebrow: 'HELIOS / SIMULATION · FORKWORLD',
    title: 'Fork a world, not just a repo.',
    body: 'Version control for simulations, where every commit is a runnable world. Branch a city, change one rule, run both timelines side by side, and open a pull request that shows what changed in the world.',
    page: './forkworld.html',
    frameTitle: 'Forkworld: a landing page for version control of simulated worlds',
    hint: 'Landing-page concept · each cube in the 3D figure is a commit; the pink branch changes one traffic rule, then merges back.',
    accent: '#ff2e7e', border: '#1d3a46', bg: 'linear-gradient(115deg,#06171f,#0b2732)',
  },
  {
    id: 'recipitivity',
    eyebrow: 'HELIOS / PRACTICE · RECIPITIVITY',
    title: 'Practice receiving well, and giving back.',
    body: 'Daily training for both halves of a good exchange: receptivity, letting what someone offers actually land, and reciprocity, returning it in kind. Ten-minute paired drills, with a meter of who gave and who received.',
    page: './recipitivity.html',
    frameTitle: 'Recipitivity: a landing page for paired drills in receiving and giving back',
    hint: 'Landing-page concept · in the 3D figure an offer crosses, lands and comes back, and the beam levels when the exchange is mutual.',
    accent: '#f2542d', border: '#24306a', bg: 'linear-gradient(115deg,#0a0f2a,#111b4a)',
  },
  {
    id: 'talk-to-helios',
    eyebrow: 'HELIOS / CIVIC GAME · TALK TO HELIOS',
    title: 'Argue with Helios, and change a law.',
    body: 'A conversation game with the AI that drafts the city’s laws. Talk it through one of its 100 bills: every reply branches the dialogue, and the ending you reach comes back as a pull request against the law.',
    page: './talk-to-helios.html',
    frameTitle: 'Talk to Helios: a landing page for a conversation game that ends in a pull request against a law',
    hint: 'Landing-page concept · each pill in the 3D figure is a line of dialogue, and the dark path is one playthrough.',
    accent: '#ffc93c', border: '#4a3410', bg: 'linear-gradient(115deg,#1d1204,#2e1d08)',
  },
  {
    id: 'happybearlandia-bioreactors',
    eyebrow: 'HELIOS / HAPPYBEARLANDIA · BIOREACTORS',
    title: 'Place a bioreactor, and feed it a neighborhood.',
    body: 'A SimCity-style mode for HappyBearLandia /world. Zone a tile, drop a bioreactor, and route the water, sugar feedstock, nitrogen, air and power it needs from the streets around it.',
    page: './happybearlandia-bioreactors.html',
    frameTitle: 'HappyBearLandia bioreactors: a landing page for a city-building mode that places bioreactors',
    hint: 'Landing-page concept · supplies run along the roads of the 3D district into each reactor.',
    accent: '#f2a900', border: '#2f4220', bg: 'linear-gradient(115deg,#0f1a0a,#1b2c12)',
  },
  {
    id: 'mirrorworld',
    eyebrow: 'HELIOS / NOTES · MIRRORWORLD',
    title: 'A notebook shaped like the world.',
    body: 'Pin your notes to the places they’re about. Every street, building and room gets a page with backlinks and daily notes, and the mirror below the city fills in as you write.',
    page: './mirrorworld.html',
    frameTitle: 'Mirrorworld: a landing page for a notebook that pins notes to places',
    hint: 'Landing-page concept · places above the line, their notes below; each mention in today’s note lights a backlink.',
    accent: '#8c95ff', border: '#2a2f45', bg: 'linear-gradient(115deg,#0f1115,#171b2e)',
  },
  {
    id: 'hundredfold',
    eyebrow: 'HELIOS / IDEAS · HUNDREDFOLD',
    title: 'One list in, a hundred ideas out.',
    body: 'Hundredfold crosses every idea on a list with every other one and keeps the crossings worth building: here, the first hundred grown from one list, from simulators and memory to civic games, cities, biotech and the law.',
    page: './hundredfold.html',
    frameTitle: 'Hundredfold: a landing page that crosses a list of ideas into a hundred new ones',
    hint: 'Landing-page concept · one 3D pillar per idea, height by how much it would unlock · Pick one for today lights another.',
    accent: '#f2c14e', border: '#1f4a3a', bg: 'linear-gradient(115deg,#0a2a1f,#0f3b2c)',
  },
  {
    id: 'firmament',
    eyebrow: 'HELIOS / ECONOMY · FIRMAMENT',
    title: 'Every registered company, simulated.',
    body: 'Firmament turns each company in the open corporate registers into a small agent with a sector, a size, suppliers and customers, then steps the economy forward so you can watch a port closure or a rate rise spread.',
    page: './firmament.html',
    frameTitle: 'Firmament: a landing page for simulating every registered company as an agent',
    hint: 'Landing-page concept · each point is a company, clustered by sector, and the ring is a shock spreading through one of them.',
    accent: '#ff5b4d', border: '#262b38', bg: 'linear-gradient(115deg,#07090d,#121722)',
  },
  {
    id: 'holdfast',
    eyebrow: 'HELIOS / CHECK-IN · HOLDFAST',
    title: 'Hold on to the why. Let go of the how.',
    body: 'A kelp holdfast grips the rock while the fronds above it go wherever the water goes. Holdfast is a two-minute daily check-in on that idea: name the one thing you won’t give up on, then loosen your grip on the plan.',
    page: './holdfast.html',
    frameTitle: 'Holdfast: a landing page for a two-minute daily check-in modeled on kelp',
    hint: 'Landing-page concept · the 3D kelp bends with the current and stays attached at the holdfast.',
    accent: '#d9a63a', border: '#1d4a52', bg: 'linear-gradient(115deg,#04232b,#06303a)',
  },
  {
    id: 'last-chapter',
    eyebrow: 'HELIOS / READING · LAST CHAPTER',
    title: 'Finish the English degree you started.',
    body: 'A plan for coming back to an unfinished English major: the requirements you have left become a shelf of books, the reading is split into evenings, and the capstone essay moves one page at a time.',
    page: './last-chapter.html',
    frameTitle: 'Last Chapter: a landing page for finishing an English degree one evening at a time',
    hint: 'Landing-page concept · solid spines are finished requirements, outlines are what’s left, and the open book is tonight’s reading.',
    accent: '#ff6b7f', border: '#4a1d26', bg: 'linear-gradient(115deg,#1a0a0e,#2a0f16)',
  },
  {
    id: 'portmanteau-arcology',
    eyebrow: 'HELIOS / CITIES · PORTMANTEAU ARCOLOGY',
    title: 'A city where every floor is two things at once.',
    body: 'An arcology already blends architecture and ecology; this tower keeps going. Each level fuses two uses that usually sit miles apart: the farm is a pharmacy, the library is a lab, and the daycare shares a floor with the grandparents.',
    page: './portmanteau-arcology.html',
    frameTitle: 'Portmanteau Arcology: a landing page for a tower where every floor blends two uses',
    hint: 'Landing-page concept · seven blended floors around one vertical street, and the 3D tower turns so you see both halves.',
    accent: '#e2774f', border: '#4a2a1d', bg: 'linear-gradient(115deg,#1a0d08,#2c160d)',
  },
  {
    id: 'brief-legal',
    eyebrow: 'HELIOS / LAW · BRIEF',
    title: 'From filing to decision in one day.',
    body: 'Brief runs the slow parts of a legal matter side by side instead of one after another: claims arrive as structured data, both sides answer at once, evidence is exchanged at intake, and the decision-maker gets a cited record the same day.',
    page: './brief-legal.html',
    frameTitle: 'Brief: a landing page for taking a legal matter from filing to decision in one day',
    hint: 'Landing-page concept · scroll, or wait, and seven stages laid end to end collapse into one day.',
    accent: '#ff6a4d', border: '#3a3632', bg: 'linear-gradient(115deg,#111111,#1f1b18)',
  },
  {
    id: 'four-nodes',
    eyebrow: 'HELIOS / NETWORK STATE · FOUR NODES',
    title: 'Four cities, one network state.',
    body: 'HappyBearLandia and Helios start with four physical nodes: Washington, Houston, New York and San Francisco. Each runs the same weekly loop of journal, simulate, vote and ship, and adds what its city already does best.',
    page: './four-nodes.html',
    frameTitle: 'Four nodes: a landing page for a network state with nodes in four US cities',
    hint: 'Landing-page concept · the dots are the lower 48, the four peaks are the nodes, and yellow arcs carry plans between them.',
    accent: '#ffe600', border: '#3a3a1d', bg: 'linear-gradient(115deg,#111111,#1c1c10)',
  },
  {
    id: 'fake-news-grand-design-improv',
    number: 100,
    eyebrow: 'HELIOS / SLIDE 100 · DAILY QUEST CLUB',
    title: 'Fake news or grand design or improv comedy?',
    body: 'Make today a little stranger: one playful daily quest, a private journal entry, and a free digital art pack. Choose the story’s mood, try the task, and keep the memory.',
    page: './daily-quest.html',
    frameTitle: 'Daily Quest Club: one daily task, a private journal, and a free digital art pack',
    hint: 'Slide 100 · a daily API example · journal entries stay in this browser · café and garden rewards are examples.',
    accent: '#d9ff68', border: '#645087', bg: 'linear-gradient(115deg,#18102b,#30203e)',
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
    $('.fc-count').textContent = `${s.number ? `Slide ${s.number} · ` : ''}${i + 1} / ${SLIDES.length}`;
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
