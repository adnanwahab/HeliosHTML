// One small, no-purchase activity per Chicago date. The public API never calls a
// paid model and never receives journals. "Curated" is deliberate provenance.
export const QUEST_TIME_ZONE = 'America/Chicago';
export const REWARD_OPTIONS = Object.freeze([
  Object.freeze({id:'coffee', label:'Coffee', description:'A pretend coffee stamp. This demo does not place an order or provide a voucher.', demo:true}),
  Object.freeze({id:'art-pack', label:'Art pack', description:'A pretend art-pack badge. No physical gift or download is promised.', demo:true}),
  Object.freeze({id:'seed-packet', label:'Seed packet', description:'A pretend seed-packet badge. No purchase, shipment or planting supplies are included.', demo:true}),
]);

const ACTIVITIES = [
  ['Map a pocket expedition', 'Cartography + imagination', 12,
    'Turn a familiar room or an accessible nearby route into a tiny expedition. Staying indoors works just as well.',
    ['Find three different textures without disturbing anything.', 'Sketch a little map and give each texture an imaginary place name.', 'Add one sentence about what your explorer noticed.'],
    'Which ordinary detail became surprising when you gave it a new name?'],
  ['Open a three-sound museum', 'Sound + curation', 10,
    'Make a miniature sound exhibition using noises you can hear or safely make yourself. No recording is needed.',
    ['Listen for or make three quiet sounds.', 'Give each sound a museum label.', 'Arrange them into a twenty-second imaginary tour.'],
    'What did your three sounds make you imagine?'],
  ['Write a museum label for a spoon', 'Observation + storytelling', 8,
    'Borrow an everyday object from your own surroundings and treat it like a rare museum discovery.',
    ['Notice three small details about the object.', 'Invent a surprising but clearly fictional origin story.', 'Write a sixty-word museum label and return the object.'],
    'Which real detail gave your imaginary story its best idea?'],
  ['Design a future seed packet', 'Botany + illustration', 15,
    'Invent a plant that would make a dull afternoon more interesting. Drawing on scrap paper is enough.',
    ['Choose a colour, a scent and an impossible talent for your plant.', 'Draw the front of its seed packet.', 'Write three playful growing instructions.'],
    'What would this imaginary plant change about your day?'],
  ['Broadcast tomorrow’s weather', 'Voice + science fiction', 9,
    'Perform a one-minute weather report from an invented world. A whispered version works too.',
    ['Name your imaginary world and its unusual weather.', 'Choose two quiet household sound effects.', 'Deliver your report with one very practical recommendation.'],
    'Which part of your report felt funniest or most vivid?'],
  ['Build a shadow skyline', 'Light + architecture', 12,
    'Use a safe lamp or daylight and objects you already own to imagine a city skyline. Keep lights away from eyes and hot surfaces.',
    ['Find three small objects that cast different shadows.', 'Arrange their shadows into a skyline.', 'Name one building and imagine what happens inside.'],
    'How did changing the light change your imaginary city?'],
  ['Find a kitchen constellation', 'Astronomy + arrangement', 7,
    'Make a temporary constellation from a few objects on a table. Use what is already available and put everything back afterwards.',
    ['Arrange five small objects as stars.', 'Trace an imaginary creature between them.', 'Tell its two-sentence constellation myth.'],
    'What shape appeared only after you started looking for one?'],
  ['Send a postcard to future you', 'Reflection + travel', 10,
    'Write a postcard from a fictional place to yourself one month from now. You do not need to send it anywhere.',
    ['Invent a place you would enjoy visiting.', 'Describe one sight and one sound in three sentences.', 'Add a kind question for your future self.'],
    'What would you like your future self to remember about today?'],
  ['Invent a five-minute festival', 'Design + celebration', 14,
    'Give one small everyday pleasure its own imaginary festival, complete with a ticket and a theme tune.',
    ['Pick something ordinary worth celebrating.', 'Draw a ticket with a festival name and one attraction.', 'Hum, tap or imagine a ten-second opening theme.'],
    'What small pleasure did your festival make easier to appreciate?'],
  ['Become a colour detective', 'Art + attention', 10,
    'Find a palette hidden in your surroundings, without buying or collecting anything.',
    ['Spot five shades of one colour.', 'Draw or describe them as a tiny palette.', 'Name the palette after an imaginary film.'],
    'Which shade had you overlooked before this little search?'],
  ['Interview an object oracle', 'Improv + writing', 11,
    'Let an ordinary object give very modest advice in a six-line fictional interview.',
    ['Choose an object and imagine its personality.', 'Write three questions and three short answers.', 'Perform your favourite exchange aloud or silently.'],
    'What made your object’s advice amusing or unexpectedly useful?'],
  ['Rehearse the world’s smallest heist', 'Movement + comedy', 6,
    'Mime an overdramatic mission to retrieve a spoon or another harmless nearby object. Stay within comfortable movement.',
    ['Invent one fictional obstacle between you and the object.', 'Rehearse a slow-motion approach.', 'End with a completely ordinary reason you needed it.'],
    'Where did the grand plan turn into a tiny comedy?'],
];

const dayFormatter = new Intl.DateTimeFormat('en-CA', {timeZone:QUEST_TIME_ZONE, year:'numeric', month:'2-digit', day:'2-digit'});
const timeFormatter = new Intl.DateTimeFormat('en-US', {timeZone:QUEST_TIME_ZONE, hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'});
const own = (object, keys) => object && Object.getPrototypeOf(object) === Object.prototype &&
  Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key));

export class DailyQuestError extends Error {}

export function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new DailyQuestError('Use a valid YYYY-MM-DD date.');
  const instant = new Date(`${day}T12:00:00.000Z`);
  if (!Number.isFinite(instant.getTime()) || instant.toISOString().slice(0, 10) !== day) throw new DailyQuestError('Use a valid calendar date.');
  return day;
}

export function chicagoDay(now = new Date()) {
  const instant = new Date(now);
  if (!Number.isFinite(instant.getTime())) throw new DailyQuestError('Invalid clock.');
  const parts = Object.fromEntries(dayFormatter.formatToParts(instant).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// Cap caching at five minutes and expire before local midnight, including on DST
// change days. Near midnight the fractional second is rounded down, never up.
export function cacheSeconds(now = new Date()) {
  const instant = new Date(now);
  chicagoDay(instant);
  const parts = Object.fromEntries(timeFormatter.formatToParts(instant).map(part => [part.type, Number(part.value)]));
  const remaining = (86400 - parts.hour * 3600 - parts.minute * 60 - parts.second) * 1000 - instant.getUTCMilliseconds();
  return Math.max(0, Math.min(300, Math.floor(remaining / 1000)));
}

export function generateQuest({now = new Date(), day = chicagoDay(now)} = {}) {
  validDay(day);
  const ordinal = Math.floor(Date.parse(`${day}T12:00:00.000Z`) / 86400000);
  const index = ((ordinal % ACTIVITIES.length) + ACTIVITIES.length) % ACTIVITIES.length;
  const [title, theme, minutes, description, steps, journalPrompt] = ACTIVITIES[index];
  const id = `daily-quest:${day}`;
  return {
    id, day, timeZone:QUEST_TIME_ZONE, source:'curated',
    todo:{id:`${id}:todo`, title, description, minutes, theme, steps:[...steps], journalPrompt},
    reward:{...REWARD_OPTIONS[((ordinal % 3) + 3) % 3]},
    rewardOptions:REWARD_OPTIONS.map(reward => ({...reward})),
  };
}

function plainText(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value !== value.trim() || value.length > max || /[<>\u0000-\u001f\u007f]/u.test(value)) {
    throw new DailyQuestError(`Invalid ${name}; expected bounded plain text.`);
  }
  return value;
}

function checkedReward(value) {
  if (!own(value, ['id','label','description','demo'])) throw new DailyQuestError('Invalid demo reward.');
  const canonical = REWARD_OPTIONS.find(reward => reward.id === value.id);
  if (!canonical || Object.keys(canonical).some(key => canonical[key] !== value[key])) throw new DailyQuestError('Only the fixed demo rewards are supported.');
  return {...canonical};
}

// API consumers validate before storing or rendering remote data. Unknown fields,
// extra tasks, HTML, executable text, and fabricated fulfilment offers are rejected.
export function validateQuest(value, {expectedDay} = {}) {
  if (!own(value, ['id','day','timeZone','source','todo','reward','rewardOptions'])) throw new DailyQuestError('Expected exactly one daily todo.');
  const day = validDay(value.day);
  if (expectedDay !== undefined && day !== validDay(expectedDay)) throw new DailyQuestError('The API returned a different Chicago date.');
  if (value.id !== `daily-quest:${day}` || value.timeZone !== QUEST_TIME_ZONE || value.source !== 'curated') throw new DailyQuestError('Invalid daily quest identity or provenance.');
  const todo = value.todo;
  if (!own(todo, ['id','title','description','minutes','theme','steps','journalPrompt']) || todo.id !== `${value.id}:todo`) throw new DailyQuestError('Expected one todo with a daily identity.');
  if (!Number.isInteger(todo.minutes) || todo.minutes < 1 || todo.minutes > 30) throw new DailyQuestError('Invalid activity duration.');
  if (!Array.isArray(todo.steps) || todo.steps.length < 1 || todo.steps.length > 3) throw new DailyQuestError('Use one to three steps for the same todo.');
  if (!Array.isArray(value.rewardOptions) || value.rewardOptions.length !== REWARD_OPTIONS.length) throw new DailyQuestError('Invalid demo reward choices.');
  const rewardOptions = value.rewardOptions.map(checkedReward);
  if (rewardOptions.some((reward, index) => reward.id !== REWARD_OPTIONS[index].id)) throw new DailyQuestError('Invalid demo reward choices.');
  return {
    id:value.id, day, timeZone:QUEST_TIME_ZONE, source:'curated',
    todo:{id:todo.id, title:plainText(todo.title, 'title', 100), description:plainText(todo.description, 'description', 500),
      minutes:todo.minutes, theme:plainText(todo.theme, 'theme', 60), steps:todo.steps.map(step => plainText(step, 'step', 220)),
      journalPrompt:plainText(todo.journalPrompt, 'journal prompt', 240)},
    reward:checkedReward(value.reward), rewardOptions,
  };
}

export function createJournalRecord(quest, {now = new Date()} = {}) {
  const checked = validateQuest(quest);
  return {version:1, day:checked.day, questId:checked.id, createdAt:new Date(now).toISOString(), quest:checked,
    status:'planned', journal:{text:'', completedAt:null}, reward:{...checked.reward, earned:false}};
}

export function completeJournalRecord(record, text, {now = new Date()} = {}) {
  const checked = validateJournalRecord(record);
  if (typeof text !== 'string' || !text.trim() || text.length > 4000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) throw new DailyQuestError('Write a journal entry of 1–4000 characters.');
  const entry = text.trim();
  if (checked.status === 'completed') {
    if (checked.journal.text !== entry) throw new DailyQuestError('This day already has a completed journal; its saved text was kept.');
    return checked;
  }
  return {...checked, status:'completed', journal:{text:entry, completedAt:new Date(now).toISOString()}, reward:{...checked.reward, earned:true}};
}

export function validateJournalRecord(value, {expectedDay} = {}) {
  if (!own(value, ['version','day','questId','createdAt','quest','status','journal','reward']) || value.version !== 1) throw new DailyQuestError('Invalid local quest record.');
  const quest = validateQuest(value.quest, {expectedDay});
  if (value.day !== quest.day || value.questId !== quest.id || !['planned','completed'].includes(value.status)) throw new DailyQuestError('Inconsistent local quest record.');
  const isInstant = input => typeof input === 'string' && Number.isFinite(Date.parse(input)) && new Date(input).toISOString() === input;
  if (!isInstant(value.createdAt) || !own(value.journal, ['text','completedAt']) || typeof value.journal.text !== 'string' || value.journal.text.length > 4000) throw new DailyQuestError('Invalid local journal.');
  const completed = value.status === 'completed';
  if (completed ? !value.journal.text.trim() || !isInstant(value.journal.completedAt) : value.journal.text !== '' || value.journal.completedAt !== null) throw new DailyQuestError('Invalid journal completion state.');
  if (!own(value.reward, ['id','label','description','demo','earned']) || value.reward.earned !== completed) throw new DailyQuestError('Invalid demo reward state.');
  const {earned, ...reward} = value.reward;
  checkedReward(reward);
  if (reward.id !== quest.reward.id) throw new DailyQuestError('Reward does not match this quest.');
  return {...value, quest, journal:{...value.journal}, reward:{...reward, earned}};
}


// Shared by Netlify and the explicitly packaged Fly/local server.
export function createDailyQuestHandler({now = () => new Date()} = {}) {
  return async request => {
    if (!['GET','HEAD'].includes(request.method)) return Response.json({error:'Use GET. Journals stay in your browser or local bot file.'}, {
      status:405, headers:{Allow:'GET, HEAD', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'},
    });
    const instant = now();
    const quest = generateQuest({now:instant});
    const headers = {
      'Content-Type':'application/json; charset=utf-8',
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control':`public, durable, max-age=${cacheSeconds(instant)}, must-revalidate`,
      'ETag':`"daily-quest-v1-${quest.day}"`,
    };
    if (request.headers.get('if-none-match') === headers.ETag) return new Response(null, {status:304, headers});
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(quest), {headers});
  };
}
