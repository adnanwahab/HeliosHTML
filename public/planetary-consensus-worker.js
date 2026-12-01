import {runMatched} from './planetary-consensus-model.js';
self.onmessage = ({data}) => {
  if (data !== 'run') return;
  try {
    const start = performance.now();
    const pair = runMatched(count => self.postMessage({count}));
    self.postMessage({pair, elapsedMs: performance.now() - start});
  } catch {
    self.postMessage({error:'The live run failed. Load the verified replay instead.'});
  }
};
