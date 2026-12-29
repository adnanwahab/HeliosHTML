#!/usr/bin/env node
// Cron-friendly example: fetch one public curated todo, then keep its journal and
// demo reward in a private local JSON file. Repeated runs reuse the same daily file.
// No model calls, email sends, purchases, or journal uploads happen here.
import {lstat, mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chicagoDay, completeJournalRecord, createJournalRecord, DailyQuestError, validateJournalRecord, validateQuest} from '../src/daily-quest.js';

const MAX_RESPONSE_BYTES = 16384;

export async function fetchDailyQuest(apiUrl, {now = new Date(), fetchImpl = fetch} = {}) {
  const url = new URL(apiUrl);
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if (!['http:','https:'].includes(url.protocol) || url.protocol === 'http:' && !local || url.username || url.password || url.hash) throw new DailyQuestError('Use an HTTPS API URL, or HTTP on localhost, without credentials or a fragment.');
  const response = await fetchImpl(url, {headers:{Accept:'application/json'}, redirect:'error', signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new DailyQuestError(`Daily quest API returned HTTP ${response.status}.`);
  if (!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) throw new DailyQuestError('The API did not return JSON.');
  if (Number(response.headers.get('content-length')) > MAX_RESPONSE_BYTES) throw new DailyQuestError('Daily quest API response is too large.');
  if (!response.body) throw new DailyQuestError('Daily quest API returned an empty body.');
  const reader = response.body.getReader(), chunks = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) { await reader.cancel(); throw new DailyQuestError('Daily quest API response is too large.'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let data;
  try { data = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes)); }
  catch { throw new DailyQuestError('The API returned invalid JSON.'); }
  return validateQuest(data, {expectedDay:chicagoDay(now)});
}

export async function runDailyQuestBot({apiUrl = 'https://helioshtml.com/api/daily-quest', directory = resolve('.data/daily-quest'), now = new Date(), journalText, fetchImpl = fetch} = {}) {
  const day = chicagoDay(now), folder = resolve(directory), file = join(folder, `${day}.json`), lock = join(folder, `${day}.lock`);
  await mkdir(folder, {recursive:true, mode:0o700});
  try { await mkdir(lock, {mode:0o700}); }
  catch (error) {
    if (error.code === 'EEXIST') throw new DailyQuestError('Another run holds this day’s lock. If an earlier run crashed, remove the empty .lock directory before retrying.');
    throw error;
  }
  try {
    let record, created = false;
    const info = await lstat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    if (info) {
      if (!info.isFile() || info.isSymbolicLink() || info.size > 32768) throw new DailyQuestError('The existing daily record is not a regular, bounded JSON file.');
      let saved;
      try { saved = JSON.parse(await readFile(file, 'utf8')); }
      catch { throw new DailyQuestError('The existing daily record is invalid JSON; it was kept unchanged.'); }
      record = validateJournalRecord(saved, {expectedDay:day});
    } else {
      record = createJournalRecord(await fetchDailyQuest(apiUrl, {now, fetchImpl}), {now});
      created = true;
    }
    const original = JSON.stringify(record);
    if (journalText !== undefined) record = completeJournalRecord(record, journalText, {now});
    if (created) await writeFile(file, JSON.stringify(record, null, 2) + '\n', {flag:'wx', mode:0o600});
    else if (JSON.stringify(record) !== original) {
      const temporary = join(lock, 'record.json');
      await writeFile(temporary, JSON.stringify(record, null, 2) + '\n', {flag:'wx', mode:0o600});
      await rename(temporary, file);
    }
    return {file, created, completed:record.status === 'completed', record};
  } finally { await rm(lock, {recursive:true, force:true}); }
}

export async function main(args = process.argv.slice(2)) {
  if (args.includes('--help')) {
    console.log('Usage: node scripts/daily-quest.mjs [--api-url HTTPS_URL] [--directory LOCAL_DIR] [--journal-file NOTE.txt]\n\nFetches one curated todo per America/Chicago date into LOCAL_DIR/YYYY-MM-DD.json.\nReruns keep the same todo and do not fetch it again. --journal-file records a local\ncompletion and unlocks a demo badge; its contents are never sent to the API.\nNo email, orders, payments or gift fulfilment occur. Default directory: .data/daily-quest.');
    return;
  }
  const options = {}, seen = new Set();
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index], value = args[index + 1];
    if (!['--api-url','--directory','--journal-file'].includes(flag) || !value || value.startsWith('--') || seen.has(flag)) throw new DailyQuestError('Use --help for the supported options.');
    seen.add(flag);
    options[flag] = value;
  }
  let journalText;
  if (options['--journal-file']) {
    const path = resolve(options['--journal-file']), info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.size > 16384) throw new DailyQuestError('Journal input must be a regular text file of at most 16 KB.');
    journalText = await readFile(path, 'utf8');
  }
  const result = await runDailyQuestBot({apiUrl:options['--api-url'], directory:options['--directory'], journalText});
  console.log(JSON.stringify({file:result.file, day:result.record.day, created:result.created, status:result.record.status,
    todo:result.record.quest.todo.title, source:result.record.quest.source, rewardDemo:true}, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error instanceof DailyQuestError ? error.message : 'Daily quest bot failed; no journal was uploaded.'); process.exitCode = 1; });
}
