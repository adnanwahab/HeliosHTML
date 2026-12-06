# GitHub visualizer (`/github`)

`public/github.html` draws a GitHub repository as a living map. Every file sits on the outer ring, grouped by folder and colored by type; folders branch inward to the owner's avatar in the middle. Files the recent commits touched glow. The side panel lists the last 100 commits and pull requests.

- **Default repo:** `adnanwahab/HeliosHTML`. `/github?repo=owner/name`, or the box in the header, shows any public repository. GitHub links and clone URLs work too.
- **Replay:** plays the loaded commits in order. The author's avatar flies to each commit's files, which flash green (added), amber (changed), blue (renamed) or red (removed). Files a commit added are not on the map before it. The slider, ← and → and Space work too.
- **Highlight:** hover or focus a commit or a merged pull request to light up its files. You can also pick a file type in the legend or type in **Find a file**. Click a dot for its card and a link to it on GitHub; Esc clears everything.
- **Zoom:** scroll or pinch, drag to pan, and double-click or press 0 to reset.

## How it gets its data

The page calls GitHub's public REST API from the visitor's browser. There is no function, token or secret, and nothing to configure on Netlify, Fly or GitHub Pages.

| Request | Why |
| --- | --- |
| `GET /repos/{repo}` | Name, description, stars, forks, default branch, owner avatar |
| `GET /repos/{repo}/commits?per_page=100` | The last 100 commits; the newest one names the current tree |
| `GET /repos/{repo}/git/trees/{tree}?recursive=1` | Every file and folder, with sizes |
| `GET /repos/{repo}/pulls?state=all&per_page=100` | The last 100 pull requests and their merge commits |
| `GET /repos/{repo}/commits/{sha}` | The files one commit changed, once per commit |

GitHub allows **60 requests an hour per IP address** without sign-in, so the page spends them carefully:

- **First visit:** about 19 requests. That's the four above plus the details of the 15 newest commits. **Load older commits** fetches 15 more at a time.
- **Reload within 4 minutes:** no requests at all. Everything is cached in `localStorage` under `ghviz:v1:<repo>:…`.
- **Later visits:** commit details are cached for good, since a commit never changes. The tree is fetched again only if the newest commit changed it, the pull requests after 10 minutes and the repo details after 30.
- **Staying open:** every 5 minutes, while the tab is visible, one request checks for new commits. New ones are fetched and played in. **Check now** does the same at once.
- **Running low:** with 15 requests left, checks slow to every 15 minutes. With 3 left, they wait for GitHub's reset. If the budget runs out, the page keeps showing what it saved and says when requests come back.

The footer shows the remaining budget, read from GitHub's `X-RateLimit-*` headers. Requests carry only an `Accept` header, so they are simple CORS requests with no preflight. Commit author emails are never stored.

## Limits

- Private repositories need sign-in, so they show as not found.
- Commits and pull requests stop at the most recent 100 of each. A commit's detail lists at most 300 files; the panel marks those commits `300 files+`. GitHub truncates very large trees, and the header says so when it does.
- "Live" means within 5 minutes. For instant updates, a later step could add a GitHub push webhook: a Netlify function that checks the `X-Hub-Signature-256` HMAC against a `GITHUB_WEBHOOK_SECRET` and saves each push to Netlify Blobs, with the page reading from there. That design needs no third-party realtime service.

## Tests

`test/fixtures/github-api.js` holds invented API responses with real GitHub shapes: 125 files, 20 commits and 25 pull requests. The browser tests (`test/browser/github.e2e.js`) and the PR screenshot run (`github-desktop.png` and `github-mobile.png` in the run's artifact) replay them. They never call GitHub, so they spend no budget, and the picture doesn't change with the live repository. `test/github-visualizer.test.js` runs the page's pure helpers directly: layout, replay, file types, request pacing and what gets stored.
