const SVG_NS = 'http://www.w3.org/2000/svg';
export const AS_OF = '2026-12-09';
export const EVENT_GROUPS = [
  {year:'1995', x:160, y:930}, {year:'2019', x:440, y:760},
  {year:'2021', x:720, y:590}, {year:'2022', x:1000, y:420},
  {year:'2026', x:1250, y:260}, {year:'2027-12-10', x:1460, y:140, future:true},
];
export const EVENTS = [
  {id:'mega-man', year:'1995', kind:'memory', title:'Played Mega Man', x:20, y:1000, width:190, height:78, lines:['Played Mega Man'], description:'User-provided recollection: Played Mega Man (1995).'},
  {id:'white-space-dream', year:'1995', kind:'dream', title:'Dream: being crushed by a foot in a white space, like The Matrix', x:240, y:995, width:410, height:100, lines:['Dream: being crushed by a foot','in a white space, like The Matrix'], description:'A dream of being crushed by a foot in a white space, like The Matrix.'},
  {id:'met-rena', year:'2019', kind:'memory', title:'Met Rena', x:200, y:650, width:180, height:78, lines:['Met Rena'], description:'User-provided recollection: Met Rena (2019). No additional identity or relationship details are inferred.'},
  {id:'lsd', year:'2019', kind:'memory', title:'Did LSD', x:460, y:835, width:180, height:78, lines:['Did LSD'], description:'User-provided recollection: Did LSD (2019). No further details about the experience are added.'},
  {id:'lauren-story', year:'2019', kind:'account', title:'Lauren started observing story', x:50, y:790, width:310, height:88, lines:['Lauren started','observing story'], description:'User-provided story note: “Lauren started observing story” (2019).'},
  {id:'friends-best-buy', year:'2021', kind:'account', title:'Two friends came over · Best Buy', x:650, y:650, width:350, height:100, lines:['Two friends came over','· Best Buy'], description:'User-provided recollection, quoted in the user’s words: ‘2 secret agent friends came over "clinical psychologist", followed to Best Buy.’'},
  {id:'harry-potter', year:'2022', kind:'project', title:'Harry Potter', x:780, y:300, width:190, height:78, lines:['Harry Potter'], description:'User-provided project or story label: Harry Potter (2022). Its meaning is left as provided.'},
  {id:'biotech-scanpy', year:'2022', kind:'project', title:'Make biotech · Scanpy', x:1010, y:490, width:255, height:88, lines:['Make biotech','· Scanpy'], description:'User-provided project label: Make biotech · Scanpy (2022).'},
  {id:'helios', year:'2026', kind:'project', title:'Make Helios', x:1100, y:140, width:195, height:78, lines:['Make Helios'], description:'User-provided project label: Make Helios (2026).'},
  {id:'pool-party', year:'2026', kind:'memory', title:'Pool party', x:1350, y:320, width:180, height:78, lines:['Pool party'], description:'User-provided recollection: Pool party (2026).'},
  {id:'free-weed', year:'2026', kind:'project', title:'Free Weed', x:1110, y:355, width:180, height:78, lines:['Free Weed'], description:'User-provided project or story label: Free Weed (2026).'},
  {id:'met-lauren', year:'2027-12-10', kind:'future', title:'Met Lauren', x:1390, y:10, width:190, height:82, lines:['Met Lauren'], description:'Imagined future storyboard: Met Lauren (December 10, 2027), not recorded history.'},
  {id:'got-married', year:'2027-12-10', kind:'future', title:'Got married', x:1440, y:220, width:200, height:82, lines:['Got married'], description:'Imagined future storyboard: Got married (December 10, 2027), not presented as an actual marriage record.'},
];
const TYPES = {
  memory:{label:'Recollection', short:'RECOLLECTION', color:'#91f2cc', context:'A personal recollection in the user’s own story.'},
  account:{label:'Personal story note / quoted account', short:'PERSONAL ACCOUNT', color:'#d5c1ff', context:'A quoted personal account; the roles and intentions described are not established by this plot.'},
  project:{label:'Project / story label', short:'PROJECT / STORY', color:'#8bcfff', context:'A project or story label, kept in the user’s own words.'},
  dream:{label:'Dream', short:'DREAM', color:'#e4a5ff', context:'A described dream, kept separate from waking recollections.'},
  future:{label:'Future storyboard / imagined', short:'FUTURE / IMAGINED', color:'#ffc17d', context:'A story scene beyond the December 9, 2026 reference date.'},
};

function svgElement(tag, attributes = {}, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key,value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

export function setupEventTree() {
  const $ = id => document.getElementById(id), plot = $('event-plot'), list = $('event-list');
  if (!plot || !list) return;
  if (new URLSearchParams(location.search).has('embed')) document.body.classList.add('embed');
  let selectedId = 'helios', zoom = 1;
  const definitions = svgElement('defs'), gradient = svgElement('linearGradient',{id:'story-gradient',x1:'0%',y1:'100%',x2:'100%',y2:'0%'});
  gradient.append(svgElement('stop',{offset:'0%','stop-color':'#e4a5ff'}),svgElement('stop',{offset:'60%','stop-color':'#91f2cc'}),svgElement('stop',{offset:'100%','stop-color':'#8bcfff'}));
  definitions.append(gradient); plot.append(definitions);
  const spinePath = groups => `M${groups[0].x} ${groups[0].y}` + groups.slice(1).map((end,index) => {const start=groups[index], middle=(start.x+end.x)/2; return ` C${middle} ${start.y} ${middle} ${end.y} ${end.x} ${end.y}`;}).join('');
  const pastGroups=EVENT_GROUPS.filter(group=>!group.future);
  plot.append(svgElement('path',{class:'spine',d:spinePath(pastGroups)}));
  plot.append(svgElement('path',{class:'spine future-line',d:spinePath([pastGroups.at(-1),...EVENT_GROUPS.filter(group=>group.future)])}));

  for (const item of EVENTS) {
    const group = EVENT_GROUPS.find(group => group.year === item.year), type = TYPES[item.kind];
    const endX = item.x + item.width / 2, endY = item.y > group.y ? item.y : item.y + item.height;
    plot.append(svgElement('path',{class:`association${item.kind === 'future' ? ' future' : ''}`,style:`--event-color:${type.color}`,d:`M${group.x} ${group.y} Q${group.x} ${endY} ${endX} ${endY}`}));
  }
  for (const group of EVENT_GROUPS) {
    const marker = svgElement('g',{class:`year-marker${group.future ? ' future-year' : ''}`});
    marker.append(svgElement('circle',{cx:group.x,cy:group.y,r:9}),svgElement('text',{x:group.x,y:group.y - 22},group.year));
    plot.append(marker);
  }
  for (const item of EVENTS) {
    const node = svgElement('g',{class:`event-node kind-${item.kind}`,transform:`translate(${item.x} ${item.y})`,role:'button',tabindex:'0','data-event-id':item.id,'aria-pressed':'false','aria-label':`${item.year}: ${item.title}. ${TYPES[item.kind].label}. Show details.`});
    node.append(svgElement('rect',{width:item.width,height:item.height,rx:12}),svgElement('text',{class:'node-category',x:15,y:23},TYPES[item.kind].short));
    const label = svgElement('text',{class:'node-label',x:15,y:53});
    item.lines.forEach((line,index) => label.append(svgElement('tspan',{x:15,dy:index ? 23 : 0},line)));
    node.append(label); plot.append(node);
  }
  for (const group of EVENT_GROUPS) {
    const section = document.createElement('section'), heading = document.createElement('h3'), items = document.createElement('div');
    heading.textContent = group.year + (group.future ? ' · Future storyboard / imagined' : '');
    items.className = 'list-items'; section.append(heading,items);
    for (const item of EVENTS.filter(item => item.year === group.year)) {
      const button = document.createElement('button'), type = document.createElement('small'), title = document.createElement('span');
      button.type = 'button'; button.className = `list-event kind-${item.kind}`; button.dataset.eventId = item.id; button.setAttribute('aria-pressed','false');
      type.textContent = TYPES[item.kind].label; title.textContent = item.title; button.append(type,title); items.append(button);
    }
    list.append(section);
  }

  function select(id, announce = true) {
    const item = EVENTS.find(item => item.id === id);
    if (!item) return;
    selectedId = id;
    for (const node of document.querySelectorAll('[data-event-id]')) node.setAttribute('aria-pressed', String(node.dataset.eventId === id));
    $('selected-title').textContent = item.title;
    $('selected-date').textContent = item.year;
    if (item.kind === 'future') $('selected-date').dateTime = item.year; else $('selected-date').removeAttribute('datetime');
    $('selected-kind').textContent = TYPES[item.kind].label;
    $('selected-description').textContent = item.description;
    $('selected-context').textContent = TYPES[item.kind].context;
    document.querySelector('.inspector').dataset.kind = item.kind;
    if (announce) $('selection-status').textContent = `${item.year}: ${item.title}. ${TYPES[item.kind].label}. Details updated below the diagram.`;
  }
  function view(mode) {
    const readable = mode === 'list';
    $('plot-scroll').hidden = readable; list.hidden = !readable;
    $('show-diagram').setAttribute('aria-pressed',String(!readable)); $('show-list').setAttribute('aria-pressed',String(readable));
    document.querySelector('.zoom-controls').hidden = readable;
    $('plot-help').textContent = readable ? 'Choose a card to inspect its context. Entries remain in chronological groups; future scenes are explicitly imagined.' : 'Select any event. Tab moves between cards; Enter or Space opens its details. Zoomed diagrams can be scrolled. On a small screen, try Readable list.';
  }
  function setZoom(value) { zoom = Math.max(1,Math.min(3,Number(value.toFixed(2)))); document.documentElement.style.setProperty('--zoom',String(zoom)); $('zoom-out').disabled = zoom <= 1; $('zoom-in').disabled = zoom >= 3; }
  document.querySelector('.plot-layout').addEventListener('click',event => { const node = event.target.closest('[data-event-id]'); if (node) select(node.dataset.eventId); });
  plot.addEventListener('keydown',event => {
    const node = event.target.closest('[data-event-id]');
    if (!node) return;
    if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); select(node.dataset.eventId);}
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const index = EVENTS.findIndex(item => item.id === node.dataset.eventId), direction = event.key === 'ArrowRight' ? 1 : -1;
      const next = EVENTS[(index + direction + EVENTS.length) % EVENTS.length];
      select(next.id); plot.querySelector(`[data-event-id="${next.id}"]`).focus();
    }
  });
  $('show-diagram').addEventListener('click',() => view('diagram')); $('show-list').addEventListener('click',() => view('list'));
  $('zoom-in').addEventListener('click',() => setZoom(zoom + .5)); $('zoom-out').addEventListener('click',() => setZoom(zoom - .5));
  $('zoom-fit').addEventListener('click',() => {setZoom(1); $('plot-scroll').scrollTo({top:0,left:0,behavior:'instant'});});
  select(selectedId,false); setZoom(1);
}

if (typeof document !== 'undefined') setupEventTree();
