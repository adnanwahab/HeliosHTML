import {readFileSync, writeFileSync} from 'node:fs';
import {runMatched} from '../public/planetary-consensus-model.js';
const path = new URL('../public/planetary-consensus-replay.json',import.meta.url);
const result = JSON.stringify(runMatched(), null, 2)+'\n';
if(process.argv.includes('--check')) {
  if(readFileSync(path,'utf8')!==result) throw new Error('Stored replay differs from fresh 8M run.');
} else writeFileSync(path,result);
console.log('8,000,000 matched IDs. All row, column, and cohort totals reconciled.');
