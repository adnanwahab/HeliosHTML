(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const embed = new URLSearchParams(location.search).get('embed') === '1';
  if (embed) {
    document.body.classList.add('embed');
    document.querySelector('.embed-title').hidden = false;
  }
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const state = {published: [], pending: [], paused: motionPreference.matches, escalationApproved: false, recipient: null};
  // A restored form selection must never become a new publication or approval.
  $('share-journal').checked = false;
  $('share-pensieve').checked = false;
  $('escalation-approval').checked = false;
  $('confirm-escalation').disabled = true;
  const samples = {
    journal: {label: 'Journal excerpt', text: 'I want help making room for rest this week.', note: 'One deliberately selected excerpt; the rest of the journal stays outside this view.'},
    pensieve: {label: 'Pensieve moment', text: 'A quiet walk beside the water.', note: 'One fictional, selected memory artifact; no access to an unshared archive.'}
  };
  let updateGlass = () => {};
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const chosen = () => ['journal', 'pensieve'].filter(key => $('share-' + key).checked);

  function renderAccess() {
    const target = $('therapist-view');
    target.dataset.published = String(state.published.length > 0);
    $('publication-count').textContent = state.published.length + (state.published.length === 1 ? ' item' : ' items');
    $('revoke-share').disabled = state.published.length === 0;
    if (!state.published.length) {
      const empty = node('div', 'empty-view');
      const icon = node('span', null, '◇'); icon.setAttribute('aria-hidden', 'true');
      empty.append(icon, node('h4', null, 'Nothing shared.'), node('p', null, 'Your private journal and Pensieve stay outside this view until you review and publish chosen items.'));
      target.replaceChildren(empty);
    } else {
      const list = node('ul', 'published-list');
      state.published.forEach(key => {
        const sample = samples[key], item = node('li');
        item.dataset.scope = key;
        item.append(node('span', 'small-label', sample.label), node('p', null, '“' + sample.text + '”'), node('small', null, sample.note));
        list.append(item);
      });
      target.replaceChildren(list);
    }
    updateGlass();
  }

  $('preview-share').addEventListener('click', () => {
    state.pending = chosen();
    if (!state.pending.length) {
      $('share-status').textContent = 'Choose a journal excerpt or Pensieve moment to preview sharing.';
      return;
    }
    const items = state.pending.map(key => {
      const item = node('li'); item.dataset.scope = key;
      item.append(node('strong', null, samples[key].label), node('p', null, '“' + samples[key].text + '”'));
      return item;
    });
    $('share-items').replaceChildren(...items);
    $('share-dialog').showModal();
  });
  $('confirm-share').addEventListener('click', () => {
    state.published = [...state.pending];
    renderAccess();
    $('share-dialog').close('published');
    $('share-status').textContent = 'Demo published to the therapist view: ' + state.published.map(key => samples[key].label.toLowerCase()).join(' and ') + '. Nothing was sent outside this page.';
  });
  $('share-dialog').addEventListener('close', () => { state.pending = []; });
  for (const key of ['journal', 'pensieve']) {
    $('share-' + key).addEventListener('change', () => {
      $('share-status').textContent = state.published.length ? 'Selection changed. Review and publish again to update the therapist view; the current published selection has not changed.' : 'Selection is still private. Preview it before you publish.';
    });
  }
  $('revoke-share').addEventListener('click', () => {
    state.published = []; state.pending = [];
    $('share-journal').checked = false; $('share-pensieve').checked = false;
    renderAccess();
    $('share-status').textContent = 'Future demo access removed. Information already read cannot be made unseen.';
  });
  $('preview-escalation').addEventListener('click', () => {
    $('escalation-approval').checked = false;
    $('confirm-escalation').disabled = true;
    $('escalation-dialog').showModal();
  });
  $('escalation-approval').addEventListener('change', () => { $('confirm-escalation').disabled = !$('escalation-approval').checked; });
  $('escalation-recipient').addEventListener('change', () => {
    $('escalation-approval').checked = false;
    $('confirm-escalation').disabled = true;
  });
  $('confirm-escalation').addEventListener('click', () => {
    if (!$('escalation-approval').checked) return;
    state.escalationApproved = true;
    state.recipient = $('escalation-recipient').selectedOptions[0].textContent;
    $('escalation-dialog').close('approved');
    $('escalation-status').textContent = 'Demo pathway approved for ' + state.recipient.toLowerCase() + ': therapist review and the chosen summary only. No person or service has been contacted.';
  });
  function updateMotion() {
    $('motion-toggle').setAttribute('aria-pressed', String(state.paused));
    $('motion-toggle').textContent = state.paused ? 'Play scene' : 'Pause scene';
  }
  $('motion-toggle').addEventListener('click', () => { state.paused = !state.paused; updateMotion(); });
  motionPreference.addEventListener?.('change', event => { if (event.matches) {state.paused = true; updateMotion();} });
  updateMotion();
  Object.defineProperty(window, 'freeTherapyDemo', {value: Object.freeze({getState: () => ({published: [...state.published], pending: [...state.pending], paused: state.paused, escalationApproved: state.escalationApproved, recipient: state.recipient, caseload: 20, embed})}), configurable: false});

  if (!window.d3) {
    $('visual-fallback').hidden = false;
    return;
  }
  const d3 = window.d3;
  const scene = d3.select('#conversation-scene');
  const defs = scene.append('defs');
  const gradient = (id, colors, options = {}) => {
    const g = defs.append('linearGradient').attr('id', id).attr('x1', options.x1 || '0%').attr('y1', options.y1 || '0%').attr('x2', options.x2 || '100%').attr('y2', options.y2 || '100%');
    g.selectAll('stop').data(colors).join('stop').attr('offset', (_, i) => i / (colors.length - 1)).attr('stop-color', d => typeof d === 'string' ? d : d.color).attr('stop-opacity', d => typeof d === 'string' ? 1 : d.opacity);
    return g;
  };
  gradient('therapy-glass', [{color:'#bea0ea',opacity:.36},{color:'#88d5e6',opacity:.33},{color:'#a6dfb6',opacity:.30},{color:'#f6dc98',opacity:.30},{color:'#edb1a8',opacity:.34},{color:'#cb9ede',opacity:.36}]);
  gradient('therapy-edge', ['#c2b9f2','#8edbe5','#b5e7c3','#f3dca7','#e8aeb9','#c2b9f2']);
  gradient('therapy-floor', [{color:'#b1d0bf',opacity:.23},{color:'#7b95c3',opacity:.09},{color:'#1d3034',opacity:0}], {x1:'0%',y1:'50%',x2:'100%',y2:'50%'});
  const blur = defs.append('filter').attr('id','therapy-glow').attr('x','-60%').attr('y','-60%').attr('width','220%').attr('height','220%');
  blur.append('feGaussianBlur').attr('stdDeviation',13);
  const glassPath = 'M440,106 L634,135 L658,454 L429,487 Z';
  defs.append('clipPath').attr('id','therapy-glass-clip').append('path').attr('d',glassPath);
  scene.append('ellipse').attr('cx',540).attr('cy',528).attr('rx',448).attr('ry',52).attr('fill','url(#therapy-floor)');
  scene.append('ellipse').attr('cx',542).attr('cy',320).attr('rx',174).attr('ry',197).attr('fill','#a6d5cf').attr('opacity',.06).attr('filter','url(#therapy-glow)');
  scene.append('path').attr('d','M83,532 Q542,576 1003,532').attr('fill','none').attr('stroke','#75969a').attr('stroke-opacity',.20).attr('stroke-width',1);
  scene.append('path').attr('d','M120,540 Q542,584 966,540').attr('fill','none').attr('stroke','#75969a').attr('stroke-opacity',.08).attr('stroke-width',1);

  // D3 constructs both human figures; the mirrored posture faces the same glass.
  const people = [
    {side:'you',transform:'translate(0,35)',shirt:'#d8b097',shirtShade:'#b78275',skin:'#c78f70',hair:'#3b2e32'},
    {side:'therapist',transform:'translate(1080,35) scale(-1,1)',shirt:'#94b8a7',shirtShade:'#658d82',skin:'#d8b593',hair:'#4d4445'}
  ];
  scene.selectAll('.conversation-person').data(people).join('g').attr('class', 'conversation-person person').attr('data-person', d => d.side).attr('transform', d => d.transform).each(function(d) {
    const person = d3.select(this);
    person.append('path').attr('d','M112,297 Q88,348 101,413 Q108,449 164,452 L235,452 L235,427 L159,420 L148,315 Z').attr('fill','#2b4846').attr('stroke','#58716b').attr('stroke-width',2);
    person.append('path').attr('d','M127,446 L116,510 M218,446 L230,510').attr('fill','none').attr('stroke','#6d786b').attr('stroke-width',7).attr('stroke-linecap','round');
    person.append('path').attr('d','M167,391 Q192,405 219,427 L238,482 L272,492 Q277,502 262,508 L220,507 Q210,504 205,491 L174,449 L145,423 Z').attr('fill','#293c4a');
    person.append('path').attr('d','M202,393 Q229,405 252,433 L273,484 L304,491 Q312,502 298,507 L255,507 Q246,505 242,491 L212,451 L173,425 Z').attr('fill','#344b55');
    person.append('path').attr('d','M221,502 L264,502 L280,511 Q273,518 253,517 L218,514 Z').attr('fill','#16292e');
    person.append('path').attr('d','M254,503 L299,503 L313,513 Q308,519 284,517 L251,515 Z').attr('fill','#1a2e34');
    person.append('path').attr('d','M151,246 Q175,236 199,246 Q225,258 232,295 L239,371 Q236,406 203,415 L151,407 Q130,398 132,375 L130,293 Q130,260 151,246 Z').attr('fill',d.shirt);
    person.append('path').attr('d','M145,265 Q153,315 145,374 Q159,398 198,402').attr('fill','none').attr('stroke',d.shirtShade).attr('stroke-opacity',.7).attr('stroke-width',2);
    person.append('path').attr('d','M190,257 Q221,273 237,294 L285,310').attr('fill','none').attr('stroke',d.shirt).attr('stroke-width',34).attr('stroke-linecap','round');
    person.append('path').attr('d','M281,309 Q308,305 330,288 L353,274').attr('fill','none').attr('stroke',d.skin).attr('stroke-width',14).attr('stroke-linecap','round');
    person.append('ellipse').attr('cx',359).attr('cy',272).attr('rx',14).attr('ry',8).attr('transform','rotate(-15 359 272)').attr('fill',d.skin);
    person.append('path').attr('d','M145,300 Q142,342 168,376 L193,385').attr('fill','none').attr('stroke',d.shirtShade).attr('stroke-width',26).attr('stroke-linecap','round');
    person.append('path').attr('d','M191,385 L216,392').attr('fill','none').attr('stroke',d.skin).attr('stroke-width',13).attr('stroke-linecap','round');
    person.append('path').attr('d','M168,226 L168,250 Q180,262 191,248 L191,221 Z').attr('fill',d.skin);
    person.append('ellipse').attr('cx',180).attr('cy',194).attr('rx',35).attr('ry',43).attr('fill',d.skin);
    person.append('path').attr('d','M208,183 L221,200 Q223,205 210,210').attr('fill',d.skin);
    person.append('path').attr('d','M147,199 Q136,168 159,150 Q181,131 204,155 Q219,166 211,183 Q194,183 180,163 Q166,188 156,191 L157,222 Q142,218 147,199 Z').attr('fill',d.hair);
    person.append('ellipse').attr('cx',157).attr('cy',202).attr('rx',8).attr('ry',11).attr('fill',d.skin);
    person.append('path').attr('d','M155,200 Q161,195 161,204').attr('fill','none').attr('stroke','#9d715e').attr('stroke-width',1.4);
    person.append('circle').attr('cx',204).attr('cy',193).attr('r',2.1).attr('fill','#333d3c');
    person.append('path').attr('d','M207,217 Q213,219 216,215').attr('fill','none').attr('stroke','#86594e').attr('stroke-width',1.7).attr('stroke-linecap','round');
  });

  // Faint speech shapes and a physical, prismatic screen keep the image legible.
  const bubbles = scene.append('g').attr('aria-hidden','true');
  bubbles.append('path').attr('d','M276,128 Q266,116 282,111 L349,111 Q365,112 365,128 L365,151 Q365,163 350,164 L295,164 L279,179 L281,163 Q267,162 268,148 Z').attr('fill','#9294be').attr('fill-opacity',.12).attr('stroke','#b7acd9').attr('stroke-opacity',.23);
  bubbles.append('path').attr('d','M804,130 Q814,117 798,113 L735,113 Q719,114 719,130 L719,153 Q719,165 733,166 L785,166 L802,180 L799,165 Q813,164 812,150 Z').attr('fill','#a9c9ae').attr('fill-opacity',.10).attr('stroke','#b0d4b7').attr('stroke-opacity',.23);
  bubbles.selectAll('.speech-mark-left').data([294,312,330]).join('circle').attr('cx',d=>d).attr('cy',137).attr('r',3).attr('fill','#b9afd2').attr('opacity',.6);
  bubbles.selectAll('.speech-mark-right').data([750,768,786]).join('circle').attr('cx',d=>d).attr('cy',139).attr('r',3).attr('fill','#b8d8bd').attr('opacity',.6);
  scene.append('path').attr('d','M527,461 L523,532 M562,461 L573,532 M502,534 L595,534').attr('fill','none').attr('stroke','#829e9b').attr('stroke-opacity',.45).attr('stroke-width',5).attr('stroke-linecap','round');
  scene.append('path').attr('class','rainbow-glass').attr('d',glassPath).attr('fill','url(#therapy-glass)').attr('stroke','url(#therapy-edge)').attr('stroke-width',2.3);
  scene.append('path').attr('d','M448,118 L625,145 L647,446 L439,475 Z').attr('fill','none').attr('stroke','#edfbf0').attr('stroke-opacity',.14).attr('stroke-width',1);
  const glass = scene.append('g').attr('clip-path','url(#therapy-glass-clip)');
  glass.selectAll('.glass-facet').data([
    {d:'M410,93 L524,93 L670,273 L670,340 Z',c:'#c7a8e8'},
    {d:'M403,185 L475,154 L674,374 L673,456 Z',c:'#8bcbdc'},
    {d:'M407,306 L465,272 L626,493 L505,512 Z',c:'#cbe8b0'},
    {d:'M440,465 L650,166 L663,283 L503,498 Z',c:'#f4d5aa'}
  ]).join('path').attr('class','glass-facet').attr('d',d=>d.d).attr('fill',d=>d.c).attr('opacity',.10);
  glass.selectAll('.glass-line').data(d3.range(8)).join('path').attr('d',i=>`M${425+i*18},100 Q${465+i*17},274 ${431+i*28},493`).attr('fill','none').attr('stroke','url(#therapy-edge)').attr('stroke-opacity',.09).attr('stroke-width',1);
  glass.append('path').attr('d','M449,130 L458,258').attr('stroke','#f6fcf3').attr('stroke-opacity',.34).attr('stroke-width',3).attr('stroke-linecap','round');
  const sharedArtifacts = glass.append('g').attr('class','shared-artifacts');
  updateGlass = () => {
    const data=state.published.map((key,i)=>({key,y:245+i*75}));
    const entries=sharedArtifacts.selectAll('.shared-artifact').data(data,d=>d.key).join(enter=>{
      const g=enter.append('g').attr('class','shared-artifact');
      g.append('rect').attr('x',485).attr('y',-20).attr('width',105).attr('height',43).attr('rx',8).attr('fill','#d5eddf').attr('fill-opacity',.15).attr('stroke','#e5f1df').attr('stroke-opacity',.35);
      g.append('text').attr('x',500).attr('y',7).attr('font-size',22).attr('fill','#f1eadb');
      g.append('path').attr('d','M532,-2 L574,-2 M532,8 L566,8').attr('stroke','#f1eadb').attr('stroke-width',2).attr('stroke-opacity',.65);
      return g;
    }).attr('data-scope',d=>d.key).attr('transform',d=>`translate(0,${d.y})`);
    entries.select('text').text(d=>d.key==='journal'?'▤':'✧');
  };
  updateGlass();
  const speechPath=scene.append('path').attr('d','M222,245 C348,192 429,258 544,289 C656,321 737,211 858,245').attr('fill','none').attr('stroke','url(#therapy-edge)').attr('stroke-opacity',.18).attr('stroke-width',1.2);
  const length=speechPath.node().getTotalLength();
  const particles=scene.append('g').attr('aria-hidden','true').selectAll('.speech-particle').data(d3.range(28).map(i=>({phase:i/28,r:i%5===0?3.5:1.7+i%3*.45}))).join('circle').attr('class','speech-particle').attr('r',d=>d.r).attr('fill',d=>d3.interpolateRainbow((d.phase+.06)%1)).attr('opacity',.78);
  function positionParticles(time){particles.attr('cx',d=>speechPath.node().getPointAtLength(((d.phase+time*.032)%1)*length).x).attr('cy',d=>speechPath.node().getPointAtLength(((d.phase+time*.032)%1)*length).y).attr('opacity',d=>.30+.52*Math.sin(Math.PI*((d.phase+time*.032)%1)));}
  let timeline=0,last=null;
  positionParticles(0);
  const timer=d3.timer(elapsed=>{if(last===null)last=elapsed;const delta=Math.min(100,elapsed-last);last=elapsed;if(!state.paused){timeline+=delta/1000;positionParticles(timeline);}});
  window.addEventListener('pagehide',()=>timer.stop(),{once:true});

  // Twenty separate client relationships, not a simultaneous group session.
  const map=d3.select('#care-map');
  const clients=d3.range(20).map(i=>({id:i+1,x:418+(i%5)*99,y:51+Math.floor(i/5)*59}));
  const root={x:150,y:140};
  map.selectAll('.care-link').data(clients).join('path').attr('class','care-link').attr('d',d=>`M${root.x+35},${root.y} C300,${root.y} 295,${d.y} ${d.x-14},${d.y}`).attr('fill','none').attr('stroke',(_,i)=>d3.interpolateRgb('#527a71','#8b9aad')(i/19)).attr('stroke-opacity',.28).attr('stroke-width',1);
  map.append('circle').attr('cx',root.x).attr('cy',root.y).attr('r',46).attr('fill','#b5d9c3').attr('fill-opacity',.10).attr('stroke','#b4d7c3').attr('stroke-opacity',.45);
  map.append('circle').attr('cx',root.x).attr('cy',root.y-5).attr('r',14).attr('fill','#b4d7c3').attr('fill-opacity',.75);
  map.append('path').attr('d',`M${root.x-24},${root.y+24} Q${root.x-24},${root.y+7} ${root.x},${root.y+7} Q${root.x+24},${root.y+7} ${root.x+24},${root.y+24}`).attr('fill','#b4d7c3').attr('fill-opacity',.75);
  map.append('text').attr('x',root.x).attr('y',root.y+74).attr('text-anchor','middle').attr('fill','#c7decf').attr('font-size',14).attr('font-weight',500).text('One therapist');
  map.append('text').attr('x',root.x).attr('y',root.y+95).attr('text-anchor','middle').attr('fill','#7e9e92').attr('font-size',10).text('Individual care relationships');
  const clientNodes=map.selectAll('.care-client').data(clients,d=>d.id).join('g').attr('class','care-client').attr('data-client',d=>d.id).attr('transform',d=>`translate(${d.x},${d.y})`);
  clientNodes.append('circle').attr('r',17).attr('fill',(_,i)=>d3.interpolateRgb('#a6cdb8','#baaed4')(i/19)).attr('fill-opacity',.13).attr('stroke',(_,i)=>d3.interpolateRgb('#a6cdb8','#baaed4')(i/19)).attr('stroke-opacity',.6);
  clientNodes.append('circle').attr('cy',-4).attr('r',5).attr('fill',(_,i)=>d3.interpolateRgb('#bfdac5','#c7b9df')(i/19)).attr('fill-opacity',.85);
  clientNodes.append('path').attr('d','M-9,9 Q-9,0 0,0 Q9,0 9,9').attr('fill',(_,i)=>d3.interpolateRgb('#bfdac5','#c7b9df')(i/19)).attr('fill-opacity',.85);
  clientNodes.append('title').text(d=>'Individual client '+d.id+' of 20 in the proposed caseload');
})();
