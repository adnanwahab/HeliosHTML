// Helios culture ballots: real community choices, not civic votes or unique-person estimates.
export const DAILY_PICKS_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS daily_pick_votes(day TEXT NOT NULL, category TEXT NOT NULL CHECK(category IN ('book','game')), actor TEXT NOT NULL, choice TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(day,category,actor))",
  "CREATE INDEX IF NOT EXISTS daily_pick_tallies ON daily_pick_votes(day,category,choice)"
];

import {dateKey,previousDay,choicesFor} from '../public/daily-picks-catalog.js';
export {dateKey,previousDay,choicesFor} from '../public/daily-picks-catalog.js';
const categories = ['book','game'];

function results(rows, day, category, own=null) {
  const choices=choicesFor(category,day).map(c=>({...c,votes:0}));
  const map=new Map(choices.map(c=>[c.id,c]));
  for(const row of rows) if(row.day===day && row.category===category && map.has(row.choice)) map.get(row.choice).votes=Number(row.n);
  const total=choices.reduce((n,c)=>n+c.votes,0);
  const high=Math.max(0,...choices.map(c=>c.votes));
  const leaders=high ? choices.filter(c=>c.votes===high).map(c=>c.id):[];
  return {category,day,choices,total,myVote:own,winners:leaders,tie:leaders.length>1};
}

export function dailyPickStore(db,Problem,{now=()=>new Date()}={}) {
  const fail=(status,message)=>{throw new Problem(status,message);};
  async function board(actor=null) {
    const day=dateKey(now()),yesterday=previousDay(day);
    const [counts,myVotes]=await Promise.all([
      db.query('SELECT day,category,choice,COUNT(*) AS n FROM daily_pick_votes WHERE day=$1 OR day=$2 GROUP BY day,category,choice',[day,yesterday]),
      actor?db.query('SELECT category,choice FROM daily_pick_votes WHERE day=$1 AND actor=$2',[day,actor]):Promise.resolve({rows:[]})
    ]);
    const mine=new Map(myVotes.rows.map(r=>[r.category,r.choice]));
    return {day,timeZone:'UTC',closesAt:new Date(Date.parse(day+'T00:00:00.000Z')+86400000).toISOString(),
      votingScope:'Browser-session advisory votes are not verified unique people.',
      categories:categories.map(category=>({...results(counts.rows,day,category,mine.get(category)||null),previous:results(counts.rows,yesterday,category)}))};
  }
  async function voteIn(q,input,actor) {
    if (!input || typeof input!=='object'||Array.isArray(input) ||
        Object.keys(input).some(k=>!['day','category','choice'].includes(k)) ||
        typeof input.day!=='string'||typeof input.category!=='string' ||
        (input.choice!==null && typeof input.choice!=='string')) fail(400,'Choose today’s category and a listed title.');
    const day=dateKey(now());
    if (input.day!==day) fail(409,'The UTC ballot has rolled over. Refresh to see today’s choices.');
    if(!categories.includes(input.category)) fail(400,'Only Book and Game ballots are open.');
    const ids=new Set(choicesFor(input.category,day).map(c=>c.id));
    if(input.choice!==null&&!ids.has(input.choice)) fail(400,'Choose a title on today’s ballot.');
    if(input.choice===null) await q.query('DELETE FROM daily_pick_votes WHERE day=$1 AND category=$2 AND actor=$3',[day,input.category,actor]);
    else await q.query('INSERT INTO daily_pick_votes(day,category,actor,choice,updated_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT(day,category,actor) DO UPDATE SET choice=EXCLUDED.choice,updated_at=EXCLUDED.updated_at',
      [day,input.category,actor,input.choice,new Date(now()).toISOString()]);
    return {day,category:input.category,choice:input.choice,stored:true};
  }
  return {board,voteIn};
}
