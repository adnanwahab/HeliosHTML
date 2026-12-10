export const HORIZON = Object.freeze({start:2027, end:2036});
export const THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
export const DEFAULT_TRACKS = Object.freeze([
  {id:'evidence', title:'Evidence & public priorities', short:'Evidence map', kind:'research', start:2027, end:2028, color:'#7ceac0',
    description:'Map published evidence and the questions patients, researchers and communities want answered before choosing research priorities.',
    questions:['Which claims have credible, independently reviewed evidence?', 'Whose priorities are missing, and how should uncertainty be communicated?']},
  {id:'methods', title:'CRISPR methods & evaluation', short:'Methods & evaluation', kind:'research', start:2027, end:2030, color:'#78cbd9',
    description:'Plan high-level evaluation of published genome-editing methods, measurement quality and reproducibility. This track contains research questions rather than laboratory instructions.',
    questions:['What independent benchmarks would make a result convincing?', 'How can published findings be compared without overstating their generality?']},
  {id:'oversight', title:'Safety, ethics & oversight', short:'Safety & oversight', kind:'research', start:2028, end:2034, color:'#b9d48b',
    description:'Keep patient involvement, privacy, independent ethics review and long-term safety questions visible throughout the programme.',
    questions:['Who can challenge a decision or ask the programme to stop?', 'What monitoring, consent and accountability would appropriate oversight require?']},
  {id:'clinical', title:'Clinical evidence & care', short:'Evidence & care pathways', kind:'research', start:2030, end:2036, color:'#91b4ef',
    description:'Explore the evidence, regulatory assessment and care pathways a future medical application would need. The dates are discussion windows, not study starts, approval deadlines or predicted outcomes.',
    questions:['What evidence would clinicians, regulators and patients need before considering a use?', 'How would benefits, harms and uncertainty be explained and reviewed?']},
  {id:'access', title:'Access & long-term follow-up', short:'Access & follow-up', kind:'research', start:2032, end:2036, color:'#e6c58e',
    description:'Consider affordability, care capacity, equitable access and durable follow-up as part of the research agenda rather than an afterthought.',
    questions:['How would cost, capacity and access be evaluated transparently?', 'Which long-term questions would remain after an initial result?']},
  {id:'fiction', title:'Creature design & simulation', short:'Fantasy anatomy studio', kind:'fiction', start:2027, end:2036, color:'#c091f1',
    description:'Develop an original fictional flying creature through geometry, animation and visual storytelling. This art track is independent of the medical research questions.',
    questions:['How do paired wings, a carapace and a segmented tail communicate a creature’s character?', 'What can an impossible silhouette contribute to a science-fiction world?']},
].map(track => Object.freeze({...track, questions:Object.freeze(track.questions)})));

export function validateWindow(start, end) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < HORIZON.start || end > HORIZON.end || start > end) throw Error('Choose whole years from 2027 to 2036, with the end on or after the start.');
  return {start, end};
}
export function createPlan() { return {selectedYear:HORIZON.start, tracks:DEFAULT_TRACKS.map(track => ({...track, questions:[...track.questions]}))}; }
export function updateTrackWindow(plan, id, start, end) {
  validateWindow(start, end);
  if (!plan.tracks.some(track => track.id === id)) throw Error('Choose an existing planning track.');
  return {...plan, tracks:plan.tracks.map(track => track.id === id ? {...track, start, end} : track)};
}
export function tracksInYear(plan, year) {
  validateWindow(year, year);
  return plan.tracks.filter(track => track.start <= year && track.end >= year);
}
export function exportPlan(plan) {
  validateWindow(plan.selectedYear, plan.selectedYear);
  for (const track of plan.tracks) validateWindow(track.start, track.end);
  return {schemaVersion:1, title:'Longevity Clock — Zerg Biotech Research',
    horizon:{...HORIZON, interpretation:'Illustrative project planning only; no lifespan measurement or clinical deadline forecast.'},
    selectedYear:plan.selectedYear,
    creature:'Original fantasy artwork; independent of medical research planning.',
    tracks:plan.tracks.map(track => ({...track, questions:[...track.questions]}))};
}

const $ = id => document.getElementById(id);

function setupRoadmap() {
  let plan = createPlan(), selected = plan.tracks[0].id;
  const status = (message, error = false) => {$('plan-status').textContent = message; $('plan-status').dataset.state = error ? 'error' : 'success';};
  function renderClock() {
    const year = plan.selectedYear, position = year - HORIZON.start + 1, progress = position / 10;
    $('planning-year').value = String(year); $('planning-year-label').value = String(year);
    $('clock-year').textContent = String(year); $('clock-position').textContent = `YEAR ${String(position).padStart(2,'0')} OF 10`;
    $('clock-title').textContent = `Planning year ${year}, year ${position} of ten`;
    $('clock-progress').style.strokeDashoffset = String(2 * Math.PI * 106 * (1 - progress));
    $('clock-hand').setAttribute('transform', `rotate(${progress * 360} 140 140)`);
    const active = tracksInYear(plan, year), research = active.filter(track => track.kind === 'research').length, fiction = active.filter(track => track.kind === 'fiction').length;
    $('clock-status').textContent = `${research} research planning ${research === 1 ? 'track' : 'tracks'}${fiction ? ' + 1 fantasy design track' : ''} overlap ${year}.`;
    for (const node of document.querySelectorAll('#gantt-table [data-year]')) {
      const activeYear = Number(node.dataset.year) === year;
      node.classList.toggle(node.tagName === 'COL' ? 'selected-year' : 'current-year', activeYear);
    }
    for (const button of document.querySelectorAll('.track-bar')) button.classList.toggle('is-active', active.some(track => track.id === button.dataset.track));
  }
  function renderDetail() {
    const track = plan.tracks.find(item => item.id === selected);
    $('track-title').textContent = track.title;
    $('track-category').textContent = track.kind === 'fiction' ? 'FANTASY DESIGN / SELECTED TRACK' : 'RESEARCH PLANNING / SELECTED TRACK';
    $('track-description').textContent = track.description;
    $('track-questions').replaceChildren(...track.questions.map(question => {const item = document.createElement('li'); item.textContent = question; return item;}));
    $('track-start').value = String(track.start); $('track-end').value = String(track.end);
  }
  function renderTracks() {
    $('gantt-tracks').replaceChildren(...plan.tracks.map(track => {
      const row = document.createElement('tr'); row.dataset.track = track.id; row.className = track.kind === 'fiction' ? 'fiction-row' : '';
      const heading = document.createElement('th'); heading.scope = 'row'; heading.textContent = track.title;
      const category = document.createElement('small'); category.textContent = track.kind === 'fiction' ? 'Fantasy design / original artwork' : 'Illustrative research planning'; heading.append(category); row.append(heading);
      const empty = count => {if (count > 0) {const cell = document.createElement('td'); cell.colSpan = count; cell.setAttribute('aria-label', 'Outside this track’s planning window'); row.append(cell);}};
      empty(track.start - HORIZON.start);
      const cell = document.createElement('td'); cell.colSpan = track.end - track.start + 1;
      const button = document.createElement('button'); button.type = 'button'; button.className = 'track-bar'; button.dataset.track = track.id; button.style.setProperty('--track',track.color);
      button.setAttribute('aria-pressed', String(track.id === selected)); button.setAttribute('aria-label', `Select ${track.title}, ${track.start} to ${track.end}`); button.title = `${track.title} · ${track.start}–${track.end}`;
      const name = document.createElement('span'); name.textContent = track.short; const years = document.createElement('span'); years.className = 'bar-years'; years.textContent = `${track.start}–${track.end}`; button.append(name,years);
      button.addEventListener('click', () => {selected = track.id; renderTracks(); renderDetail(); status('Selected '+track.title+'.'); document.querySelector(`.track-bar[data-track="${track.id}"]`)?.focus({preventScroll:true});});
      cell.append(button); row.append(cell); empty(HORIZON.end - track.end); return row;
    }));
    renderClock();
  }
  const ticks = [];
  for (let index = 0; index < 50; index++) {
    const angle = index / 50 * Math.PI * 2, inner = index % 5 === 0 ? 113 : 118, line = document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1',String(140 + Math.sin(angle) * inner)); line.setAttribute('y1',String(140 - Math.cos(angle) * inner)); line.setAttribute('x2',String(140 + Math.sin(angle) * 122)); line.setAttribute('y2',String(140 - Math.cos(angle) * 122)); line.setAttribute('class','clock-tick'+(index % 5 === 0 ? ' major' : '')); ticks.push(line);
  }
  $('clock-ticks').replaceChildren(...ticks);
  $('planning-year').addEventListener('input', event => {plan = {...plan, selectedYear:Number(event.target.value)}; renderClock();});
  $('track-form').addEventListener('submit', event => {
    event.preventDefault();
    try {plan = updateTrackWindow(plan, selected, Number($('track-start').value), Number($('track-end').value)); renderTracks(); renderDetail(); status('Planning window updated. Export JSON to keep this version.');}
    catch (error) {status(error.message, true);}
  });
  $('reset-plan').addEventListener('click', () => {plan = createPlan(); selected = plan.tracks[0].id; renderTracks(); renderDetail(); status('Restored the original illustrative planning windows.');});
  $('export-plan').addEventListener('click', () => {
    const object = {...exportPlan(plan), exportedAt:new Date().toISOString()}, blob = new Blob([JSON.stringify(object,null,2)+'\n'], {type:'application/json'}), url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'helios-longevity-clock-2027-2036.json'; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); status('Downloaded your planning windows as JSON.');
  });
  renderTracks(); renderDetail();
}

function loadThree() {
  if (window.THREE?.WebGLRenderer) return Promise.resolve(window.THREE);
  return new Promise((resolve,reject) => {
    document.getElementById('longevity-three-library')?.remove();
    const script = document.createElement('script'); script.id = 'longevity-three-library'; script.src = THREE_CDN; script.async = true;
    const timer = setTimeout(() => {script.remove(); reject(Error('The 3D library did not finish loading.'));}, 14000);
    script.onload = () => {clearTimeout(timer); window.THREE?.WebGLRenderer ? resolve(window.THREE) : reject(Error('The 3D library was unavailable.'));};
    script.onerror = () => {clearTimeout(timer); reject(Error('The 3D library could not be reached.'));}; document.head.append(script);
  });
}

// All geometry below is generated here. There are no imported game meshes,
// textures, sequences, biological mechanisms or laboratory procedures.
export function createCreature(T) {
  const root = new T.Group(); root.name = 'M-01 original fantasy flying creature';
  const materials = {
    shell:new T.MeshStandardMaterial({color:0x703b9d, metalness:.32, roughness:.43}),
    plate:new T.MeshStandardMaterial({color:0x9b63be, metalness:.3, roughness:.38}),
    dark:new T.MeshStandardMaterial({color:0x30213f, metalness:.24, roughness:.55}),
    bone:new T.MeshStandardMaterial({color:0xc1c9a9, metalness:.08, roughness:.48}),
    glow:new T.MeshStandardMaterial({color:0x99ff65, emissive:0x72ed3a, emissiveIntensity:1.3, roughness:.3}),
    membrane:new T.MeshStandardMaterial({color:0x8b3cbd, emissive:0x2c0c3f, emissiveIntensity:.45, roughness:.7, metalness:.08, transparent:true, opacity:.83, side:T.DoubleSide}),
    vein:new T.MeshStandardMaterial({color:0x7bca91, emissive:0x274b30, emissiveIntensity:.7, roughness:.65}),
  };
  const sphere = new T.SphereGeometry(1,20,14);
  const orb = (parent, material, position, scale) => {const mesh = new T.Mesh(sphere,material); mesh.position.set(...position); mesh.scale.set(...scale); parent.add(mesh); return mesh;};
  const bone = (parent, from, to, radiusA = .07, radiusB = .035, material = materials.bone) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), direction = b.clone().sub(a), mesh = new T.Mesh(new T.CylinderGeometry(radiusB,radiusA,direction.length(),8),material);
    mesh.position.copy(a.add(b).multiplyScalar(.5)); mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()); parent.add(mesh); return mesh;
  };
  const tube = (parent, points, radius, material) => {const mesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point))),18,radius,6,false),material); parent.add(mesh); return mesh;};

  orb(root,materials.dark,[0,.35,0],[.57,.91,.57]);
  for (let index = 0; index < 5; index++) {
    const size = .60 - index * .047;
    orb(root,index % 2 ? materials.shell : materials.plate,[0,.85 - index * .27,.02],[size,.23,size*.96]);
    orb(root,materials.glow,[0,.83 - index * .25,.53 - index * .04],[.055,.067,.035]);
  }
  orb(root,materials.shell,[0,1.24,.55],[.49,.41,.60]);
  orb(root,materials.plate,[0,1.15,.96],[.31,.25,.36]);
  orb(root,materials.dark,[0,.97,1.05],[.32,.095,.30]);
  for (const side of [-1,1]) {
    const eye = orb(root,materials.glow,[side * .34,1.33,.94],[.12,.058,.09]); eye.rotation.z = side * -.22;
    tube(root,[[side*.28,1.53,.38],[side*.49,1.87,.13],[side*.69,2.17,-.25]],.085,materials.shell);
    bone(root,[side*.69,2.17,-.25],[side*.77,2.35,-.42],.075,0,materials.bone);
    bone(root,[side*.18,1.00,1.19],[side*.14,.72,1.26],.066,0,materials.bone);
    bone(root,[side*.31,1.05,1.05],[side*.39,.85,1.13],.05,0,materials.bone);
    orb(root,materials.dark,[side*.47,.57,.40],[.16,.17,.18]);
    bone(root,[side*.47,.57,.40],[side*.82,.16,.75],.13,.08,materials.shell);
    orb(root,materials.plate,[side*.82,.16,.75],[.12,.12,.12]);
    bone(root,[side*.82,.16,.75],[side*.72,-.27,1.13],.08,.035,materials.bone);
    bone(root,[side*.72,-.27,1.13],[side*.48,-.40,1.28],.055,0,materials.bone);
  }
  for (let index = 0; index < 5; index++) bone(root,[0,1.05 - index*.25,-.35],[0,1.23 - index*.27,-.80 + index*.04],.12,0,materials.plate);

  const wingOutline = [[0,0],[.8,.94],[2.10,1.62],[3.58,1.26],[3.12,.62],[3.02,-.04],[2.36,.15],[2.48,-.64],[1.67,-.38],[1.11,-.88],[.46,-.40]];
  const shape = new T.Shape(); wingOutline.forEach(([x,y],index) => index ? shape.lineTo(x,y) : shape.moveTo(x,y)); shape.closePath();
  const membrane = new T.ShapeGeometry(shape), positions = membrane.attributes.position;
  for (let index = 0; index < positions.count; index++) positions.setZ(index,-positions.getX(index)*.10 + Math.sin(positions.getY(index)*1.9)*.08);
  membrane.computeVertexNormals();
  const wings = [];
  for (const side of [-1,1]) {
    const wing = new T.Group(); wing.position.set(side*.38,1.00,-.12); wing.scale.x = side; root.add(wing); wings.push({group:wing,side});
    wing.add(new T.Mesh(membrane,materials.membrane));
    const outline3 = wingOutline.map(([x,y]) => [x,y,-x*.10 + .035]); outline3.push(outline3[0]); tube(wing,outline3,.035,materials.plate);
    for (const [x,y] of [wingOutline[2],wingOutline[3],wingOutline[5],wingOutline[7],wingOutline[9]]) {
      tube(wing,[[0,0,.06],[x*.48,y*.66,.02],[x,y,-x*.10+.04]],.043,materials.dark);
      tube(wing,[[.14,.07,.10],[x*.49,y*.66+.035,.065],[x*.93,y*.94,-x*.09+.09]],.012,materials.vein);
    }
    bone(wing,[2.10,1.62,-.17],[2.23,1.92,-.22],.07,0,materials.bone);
    bone(wing,[3.58,1.26,-.32],[3.84,1.32,-.42],.065,0,materials.bone);
    orb(wing,materials.glow,[.55,.40,.08],[.055,.07,.04]);
  }
  const tail = [], tailBase = new T.Group(); tailBase.position.set(0,-.40,-.27); root.add(tailBase);
  let parent = tailBase;
  for (let index = 0; index < 10; index++) {
    const segment = new T.Group(); segment.position.set(0,-.23,-.105); parent.add(segment); const size = .30 - index*.020;
    orb(segment,index % 2 ? materials.shell : materials.plate,[0,0,0],[size,.19,size*1.12]);
    if (index % 2 === 0) orb(segment,materials.glow,[0,.01,size*.95],[.027,.027,.028]);
    tail.push(segment); parent = segment;
  }
  bone(parent,[0,-.07,0],[0,-.40,.17],.12,0,materials.bone);
  return {root, animate(time) {
    root.position.y = .35 + Math.sin(time*1.7)*.075; root.rotation.z = Math.sin(time*.8)*.018;
    for (const wing of wings) {wing.group.rotation.z = wing.side*(.04 + Math.sin(time*3.8)*.23); wing.group.rotation.y = wing.side*(.12 + Math.cos(time*3.8)*.11);}
    tail.forEach((segment,index) => {segment.rotation.x = .12 + index*.017 + Math.sin(time*1.8-index*.47)*.025; segment.rotation.y = Math.sin(time*1.3-index*.35)*.065;});
  }};
}

function setupModel() {
  const stage = $('creature-stage'), fallback = $('creature-fallback'), motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let runtime = null, attempt = 0, visible = true;
  const controls = [...document.querySelectorAll('[data-view],#zoom-in,#zoom-out,#toggle-motion')];
  const setControls = enabled => controls.forEach(button => {button.disabled = !enabled;});
  const message = (text, state = '') => {$('model-status').textContent = text; $('model-status').dataset.state = state;};
  function showFallback(text) {document.body.dataset.sceneReady = 'fallback'; fallback.hidden = false; setControls(false); $('retry-model').hidden = false; message(text+' The illustrated creature, clock and editable roadmap remain available.','fallback');}
  async function start() {
    const currentAttempt = ++attempt;
    runtime?.dispose(); runtime = null; setControls(false); fallback.hidden = false; $('retry-model').hidden = true; document.body.dataset.sceneReady = 'loading'; message('Loading the interactive creature…');
    try {
      const T = await loadThree(); if (currentAttempt !== attempt) return;
      const renderer = new T.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.8)); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
      const scene = new T.Scene(), camera = new T.PerspectiveCamera(43,1,.1,80), target = new T.Vector3(0,.30,0);
      scene.fog = new T.FogExp2(0x0a171a,.025);
      scene.add(new T.HemisphereLight(0xbcebdc,0x211129,1.0));
      const key = new T.DirectionalLight(0xcaf5e0,2.0); key.position.set(4,7,6); scene.add(key);
      const purple = new T.PointLight(0xae64ff,2.3,22); purple.position.set(-4,3,1); scene.add(purple);
      const green = new T.PointLight(0x72ffb0,1.8,18); green.position.set(3,.8,3); scene.add(green);
      const creature = createCreature(T); scene.add(creature.root); creature.animate(0);
      const platform = new T.Mesh(new T.CylinderGeometry(3.1,3.35,.20,64),new T.MeshStandardMaterial({color:0x15262b,metalness:.72,roughness:.32})); platform.position.y = -2.15; scene.add(platform);
      for (const [radius,color,opacity] of [[3.12,0x6effbd,.9],[3.45,0x9166d0,.5],[3.75,0x72b69e,.28]]) {
        const ring = new T.Mesh(new T.TorusGeometry(radius,.018,5,96),new T.MeshBasicMaterial({color,transparent:true,opacity})); ring.rotation.x = Math.PI/2; ring.position.y = -2.04; scene.add(ring);
      }
      const grid = new T.GridHelper(20,40,0x378674,0x25483f); grid.position.y = -2.27; grid.material.transparent = true; grid.material.opacity = .24; scene.add(grid);
      const pointPositions = new Float32Array(180*3);
      for (let index = 0; index < 180; index++) {pointPositions[index*3] = Math.sin(index*17.31)*8; pointPositions[index*3+1] = Math.cos(index*3.21)*5; pointPositions[index*3+2] = Math.sin(index*7.73)*8-3;}
      const pointsGeometry = new T.BufferGeometry(); pointsGeometry.setAttribute('position',new T.BufferAttribute(pointPositions,3));
      const particles = new T.Points(pointsGeometry,new T.PointsMaterial({color:0xa9ddbb,size:.025,transparent:true,opacity:.46,depthWrite:false})); scene.add(particles);
      const canvas = renderer.domElement; canvas.setAttribute('aria-hidden','true'); stage.append(canvas);
      let disposed = false, lost = false, dirty = true, firstFrame = true, running = !motionPreference.matches, phase = 0, lastTime = 0;
      const orbit = {theta:.57, phi:1.19, radius:10.5}, pointers = new Map(); let pinch = 0, fittedRadius = 10.5;
      const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
      const updateMotionButton = () => {$('toggle-motion').textContent = running ? 'Pause flight' : 'Play flight'; $('toggle-motion').setAttribute('aria-pressed',String(!running));};
      const cameraPosition = () => {camera.position.set(target.x + orbit.radius*Math.sin(orbit.phi)*Math.sin(orbit.theta),target.y + orbit.radius*Math.cos(orbit.phi),target.z + orbit.radius*Math.sin(orbit.phi)*Math.cos(orbit.theta)); camera.lookAt(target);};
      const fitRadius = () => 10.5*Math.max(1,1.15/camera.aspect);
      const resize = () => {const width = stage.clientWidth, height = stage.clientHeight; if (!width || !height) return; camera.aspect = width/height; camera.updateProjectionMatrix(); renderer.setSize(width,height,false); const nextFit = fitRadius(); orbit.radius *= nextFit/fittedRadius; fittedRadius = nextFit; dirty = true;};
      const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(stage); resize();
      function frame(time = 0) {
        if (disposed || lost || !firstFrame && (!visible || document.hidden)) {lastTime = time; return;}
        const delta = lastTime ? Math.min((time-lastTime)/1000,.05) : 0; lastTime = time;
        if (running) {phase += delta; creature.animate(phase); particles.rotation.y = phase*.012; dirty = true;}
        if (!dirty) return;
        cameraPosition(); renderer.render(scene,camera); dirty = false;
        if (firstFrame) {firstFrame = false; document.body.dataset.sceneReady = 'webgl'; fallback.hidden = true; setControls(true); updateMotionButton(); message(running ? 'Interactive creature ready. Drag to orbit or choose a camera view.' : 'Interactive creature ready. Flight is paused for your motion preference; camera controls remain available.');}
      }
      const zoom = factor => {orbit.radius = clamp(orbit.radius*factor,6,23); dirty = true;};
      const customView = () => {for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed','false');};
      canvas.addEventListener('pointerdown', event => {if (event.pointerType === 'mouse' && event.button !== 0) return; canvas.setPointerCapture(event.pointerId); pointers.set(event.pointerId,{x:event.clientX,y:event.clientY}); if (pointers.size === 2) {const [a,b] = [...pointers.values()]; pinch = Math.hypot(a.x-b.x,a.y-b.y);} stage.focus({preventScroll:true});});
      canvas.addEventListener('pointermove', event => {
        if (!pointers.has(event.pointerId)) return; const previous = pointers.get(event.pointerId); pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
        if (pointers.size === 1) {orbit.theta -= (event.clientX-previous.x)*.008; orbit.phi = clamp(orbit.phi-(event.clientY-previous.y)*.006,.35,2.40); dirty = true; customView();}
        else if (pointers.size === 2) {const [a,b] = [...pointers.values()], distance = Math.hypot(a.x-b.x,a.y-b.y); if (pinch && distance) zoom(pinch/distance); pinch = distance;}
      });
      const releasePointer = event => {pointers.delete(event.pointerId); pinch = 0;}; canvas.addEventListener('pointerup',releasePointer); canvas.addEventListener('pointercancel',releasePointer); canvas.addEventListener('lostpointercapture',releasePointer);
      canvas.addEventListener('wheel',event => {event.preventDefault(); zoom(Math.exp(clamp(event.deltaY,-180,180)*.0015));},{passive:false});
      const onLost = event => {event.preventDefault(); if (disposed) return; lost = true; canvas.hidden = true; showFallback('The 3D graphics context was interrupted. Retry the viewer when you are ready.');};
      const onRestored = () => {if (!disposed) start();}; canvas.addEventListener('webglcontextlost',onLost); canvas.addEventListener('webglcontextrestored',onRestored);
      runtime = {
        zoom,
        setView(view) {orbit.theta = view === 'front' ? 0 : view === 'side' ? Math.PI/2 : .57; orbit.phi = view === 'side' ? 1.30 : 1.19; orbit.radius = fitRadius(); dirty = true; for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed',String(button.dataset.view === view));},
        setRunning(value) {running = value; lastTime = 0; dirty = true; updateMotionButton(); message(running ? 'Flight playing. Camera controls are available.' : 'Flight paused. Camera controls are still available.');},
        toggle() {this.setRunning(!running);},
        key(event) {
          if (['ArrowLeft','ArrowRight'].includes(event.key)) {orbit.theta += event.key === 'ArrowLeft' ? -.13 : .13; customView();}
          else if (['ArrowUp','ArrowDown'].includes(event.key)) {orbit.phi = clamp(orbit.phi + (event.key === 'ArrowUp' ? -.09 : .09),.35,2.40); customView();}
          else if (['+','='].includes(event.key)) zoom(.90);
          else if (['-','_'].includes(event.key)) zoom(1.10);
          else if (event.key === ' ') this.toggle();
          else return;
          event.preventDefault(); dirty = true;
        },
        dispose() {disposed = true; renderer.setAnimationLoop(null); resizeObserver.disconnect(); canvas.removeEventListener('webglcontextlost',onLost); canvas.removeEventListener('webglcontextrestored',onRestored); const geometries = new Set(), materials = new Set(); scene.traverse(object => {if (object.geometry) geometries.add(object.geometry); for (const material of Array.isArray(object.material) ? object.material : object.material ? [object.material] : []) materials.add(material);}); geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); renderer.dispose(); canvas.remove();},
      };
      frame(0); renderer.setAnimationLoop(frame);
    } catch (error) {if (currentAttempt === attempt) {runtime?.dispose(); runtime = null; showFallback('The interactive 3D viewer is unavailable in this browser or network.');}}
  }
  for (const button of document.querySelectorAll('[data-view]')) button.addEventListener('click',() => runtime?.setView(button.dataset.view));
  $('zoom-in').addEventListener('click',() => runtime?.zoom(.88)); $('zoom-out').addEventListener('click',() => runtime?.zoom(1.12)); $('toggle-motion').addEventListener('click',() => runtime?.toggle()); stage.addEventListener('keydown',event => runtime?.key(event)); $('retry-model').addEventListener('click',start);
  motionPreference.addEventListener?.('change',event => runtime?.setRunning(!event.matches));
  const observer = new IntersectionObserver(entries => {visible = entries[0].isIntersecting;},{rootMargin:'120px'}); observer.observe(stage);
  window.addEventListener('pagehide',() => {attempt++; runtime?.dispose(); runtime = null; fallback.hidden = false; document.body.dataset.sceneReady = 'fallback'; observer.disconnect();});
  window.addEventListener('pageshow',event => {if (event.persisted) {observer.observe(stage); start();}});
  start();
}

if (typeof document !== 'undefined' && $('gantt-tracks')) {setupRoadmap(); setupModel();}
