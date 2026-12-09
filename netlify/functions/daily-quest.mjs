import {cacheSeconds, generateQuest} from '../../src/daily-quest.js';

// The exact route is separate from the existing database-backed API. This small
// public example has no integration credentials and does not accept journals.
export const config = {path:'/api/daily-quest'};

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

export default createDailyQuestHandler();
