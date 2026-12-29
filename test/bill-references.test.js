import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url), 'utf8'));
const {slots} = read('helios-published-bills.json');
const references = read('bill-references.json');

test('every named bill has its own sources and the open slot stays empty', () => {
  for (const {number, title} of slots) {
    const entry = references[number];
    if (!title) assert.equal(entry, undefined);
    else assert.equal(entry?.title, title, 'Check references for Bill ' + number);
  }
});

test('each reading list contains distinct, complete scholarly citations', () => {
  for (const [id, {title, papers}] of Object.entries(references)) {
    assert.ok(title && papers.length >= 3, 'Check coverage for Bill ' + id);
    const urls = new Set();
    for (const paper of papers) {
      for (const key of ['title','authors','venue','note']) assert.ok(paper[key]?.trim(), id + ' ' + key);
      assert.ok(Number.isInteger(paper.year) && paper.year >= 1900 && paper.year <= new Date().getFullYear());
      const url = new URL(paper.url);
      assert.equal(url.protocol, 'https:');
      if (url.hostname === 'doi.org') assert.match(url.pathname, /^\/10\.\d{4,9}\/\S+$/);
      urls.add(url.href.toLowerCase());
    }
    assert.equal(urls.size, papers.length, 'Duplicate paper on Bill ' + id);
  }
});
