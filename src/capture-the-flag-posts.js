import {randomUUID} from 'node:crypto';

export const CAPTURE_POST_TABLES = ['capture_the_flag_posts'];
export const CAPTURE_POST_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS capture_the_flag_posts(
    id TEXT PRIMARY KEY,
    actor TEXT NOT NULL,
    title TEXT NOT NULL CHECK(char_length(title) BETWEEN 1 AND 160),
    body TEXT NOT NULL CHECK(char_length(body) BETWEEN 1 AND 16000),
    created_at TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS capture_the_flag_posts_newest ON capture_the_flag_posts(created_at DESC,id DESC)',
];

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const summary = (row, actor) => ({id: row.id, title: row.title, body: row.body, createdAt: row.created_at, canDelete: Boolean(actor && row.actor === actor)});

export function capturePostStore(db, Problem) {
  const fail = (status, message) => { throw new Problem(status, message); };
  function content(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['title', 'body'].includes(key))) {
      fail(400, 'Provide only a title and plain-text body.');
    }
    for (const [key, max] of [['title', 160], ['body', 16000]]) {
      if (typeof input[key] !== 'string' || !input[key].trim() || input[key].length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(input[key]) || (key === 'title' && /[\r\n\t]/.test(input[key]))) {
        fail(400, `A plain-text ${key} is required (maximum ${max} characters).`);
      }
    }
    return {title: input.title.normalize('NFC').trim(), body: input.body.normalize('NFC').trim()};
  }
  function cursorValue(value) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string' || value.length > 200 || !/^[A-Za-z0-9_-]+$/.test(value)) fail(400, 'Invalid post cursor.');
    try {
      const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
      if (!Array.isArray(parsed) || parsed.length !== 2 || typeof parsed[0] !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(parsed[0]) || !Number.isFinite(Date.parse(parsed[0])) || !uuid.test(parsed[1])) throw Error('cursor');
      return parsed;
    } catch { fail(400, 'Invalid post cursor.'); }
  }
  async function postQuota(q, sessionId) {
    const key = 'capture-post-session:' + sessionId, now = Date.now();
    await q.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['limit:' + key]);
    const prior = (await q.query('SELECT count,reset_at FROM limits WHERE key=$1', [key])).rows[0];
    if (prior && prior.reset_at > now) {
      if (prior.count >= 10) fail(429, 'You can publish up to 10 blog posts per hour from this browser. Try again later.');
      await q.query('UPDATE limits SET count=count+1 WHERE key=$1', [key]);
    } else {
      await q.query('INSERT INTO limits(key,count,reset_at) VALUES($1,1,$2) ON CONFLICT(key) DO UPDATE SET count=1,reset_at=EXCLUDED.reset_at', [key, now + 3600000]);
    }
  }
  return {
    async list(actor, cursor) {
      const after = cursorValue(cursor);
      const rows = (await db.query(
        `SELECT id,actor,title,body,created_at FROM capture_the_flag_posts ${after ? 'WHERE (created_at,id)<($1,$2)' : ''} ORDER BY created_at DESC,id DESC LIMIT 51`, after || [],
      )).rows;
      const page = rows.slice(0, 50), last = page.at(-1);
      return {posts: page.map(row => summary(row, actor)), nextCursor: rows.length > 50 ? Buffer.from(JSON.stringify([last.created_at, last.id])).toString('base64url') : null};
    },
    async get(id, actor) {
      const row = (await db.query('SELECT id,actor,title,body,created_at FROM capture_the_flag_posts WHERE id=$1', [id])).rows[0];
      return row ? summary(row, actor) : null;
    },
    async createIn(q, input, actor, sessionId) {
      const post = content(input);
      await postQuota(q, sessionId);
      const id = randomUUID();
      await q.query('INSERT INTO capture_the_flag_posts(id,actor,title,body,created_at) VALUES($1,$2,$3,$4,$5)', [id, actor, post.title, post.body, new Date().toISOString()]);
      // Receipts retain only an identifier, so deleting a post also removes its
      // text instead of retaining another copy in the generic retry store.
      return {id};
    },
    async deleteIn(q, id, input, actor) {
      if (!uuid.test(id)) fail(404, 'Blog post not found.');
      if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length) fail(400, 'The delete request must be an empty object.');
      const row = (await q.query('SELECT actor FROM capture_the_flag_posts WHERE id=$1 FOR UPDATE', [id])).rows[0];
      if (!row) fail(404, 'Blog post not found.');
      if (row.actor !== actor) fail(403, 'Only the author can delete this blog post.');
      await q.query('DELETE FROM capture_the_flag_posts WHERE id=$1', [id]);
      return {id, deleted: true};
    },
  };
}
