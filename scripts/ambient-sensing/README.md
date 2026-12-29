# Ambient Sensing

Bill 38 opens the full lab at /public/ambient-sensing.html and embeds its compact view with the query parameter `?embed=1`. The diagram uses a Three.js orthographic scene projected onto canvas. D3 renders the impulse response. No microphone, account, or network data source is required.

The static bundle is checked in so the page also works with a plain file server. From the repository root after installing dependencies, use the following commands to rebuild the lab and run the reflection tests.

```sh
bunx esbuild scripts/ambient-sensing/main.js --bundle --minify --legal-comments=inline --outfile=public/ambient-sensing/lab.js
node --test test/ambient-sensing.test.mjs
```

The app uses the repository version of Three.js, plus the D3 7.9.0 browser bundle. The pinned browser bundle, local fonts, licenses, and styles live under public/ambient-sensing. The HTML entry point lives beside that directory.
