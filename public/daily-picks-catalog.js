// Stable IDs and public titles. A rotating group of four choices is shared by all
// visitors for the same UTC date, including historical result lookups.
export const CATALOG = Object.freeze({
  book: Object.freeze([
    ['left-hand-darkness','The Left Hand of Darkness','Ursula K. Le Guin'],
    ['the-dispossessed','The Dispossessed','Ursula K. Le Guin'],
    ['kindred','Kindred','Octavia E. Butler'],
    ['parable-of-the-sower','Parable of the Sower','Octavia E. Butler'],
    ['the-three-body-problem','The Three-Body Problem','Liu Cixin'],
    ['the-martian','The Martian','Andy Weir'],
    ['braiding-sweetgrass','Braiding Sweetgrass','Robin Wall Kimmerer'],
    ['the-hobbit','The Hobbit','J. R. R. Tolkien']
  ]),
  game: Object.freeze([
    ['outer-wilds','Outer Wilds','Mobius Digital'],
    ['baldurs-gate-3','Baldur’s Gate 3','Larian Studios'],
    ['disco-elysium','Disco Elysium','ZA/UM'],
    ['celeste','Celeste','Maddy Makes Games'],
    ['portal-2','Portal 2','Valve'],
    ['hades','Hades','Supergiant Games'],
    ['stardew-valley','Stardew Valley','ConcernedApe'],
    ['hollow-knight','Hollow Knight','Team Cherry']
  ])
});
const categories = ['book','game'];
export function dateKey(value = new Date()) { return new Date(value).toISOString().slice(0,10); }
export function previousDay(day) { return dateKey(new Date(day+'T00:00:00.000Z').getTime() - 86400000); }
export function choicesFor(category,day) {
  if (!categories.includes(category)) throw Error('Invalid category');
  const entries=CATALOG[category];
  const dayIndex=Math.floor(Date.parse(day+'T00:00:00.000Z')/86400000);
  const start=((dayIndex%entries.length)+entries.length)%entries.length;
  return Array.from({length:4},(_,i)=>{
    const [id,title,creator]=entries[(start+i)%entries.length];
    return {id,title,creator};
  });
}

// Presentation helpers share the ballot's exact UTC day and candidate order.
export const DISPLAY_TIME_ZONE = 'America/Chicago';
export function dailyPreview(value = new Date()) {
  const now = new Date(value), day = dateKey(now);
  return {day, closesAt: new Date(Date.parse(day+'T00:00:00.000Z')+86400000).toISOString(),
    categories: ['book','game'].map(category => ({category, choices: choicesFor(category,day)}))};
}
export function previewBoard(value = new Date()) {
  const preview = dailyPreview(value);
  return {...preview,timeZone:'UTC',writable:false,countsAvailable:false,
    categories: preview.categories.map(category => ({...category,myVote:null}))};
}
export function displayDay(value = new Date()) {
  return new Intl.DateTimeFormat('en-US',{timeZone:DISPLAY_TIME_ZONE,weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(value));
}
export function displayReset(value) {
  return new Intl.DateTimeFormat('en-US',{timeZone:DISPLAY_TIME_ZONE,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(value));
}
