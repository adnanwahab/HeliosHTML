# Dyson Swarm + Pensieve 311 + Discovery Studio

**Status:** editorial policy drafts and local-first feature prototypes. No official votes, verified forecasts, user tracking, account syncing, or automatic publishing are implied.

## Pages and placement

- \`/heliosai_acts_orbit.html?bill=DSN-003\` — #3, Dyson Swarm Open Science Act, before Arcology.
- \`/public/dyson-sphere.html\` — iframe-free geodesic solar collector simulation. 20 icosahedral faces subdivided at frequency 6 yield 720 triangular tiles. Project links represent concepts, not simulated websites. Energy estimates use solar luminosity 3.828 × 10^26 W, synthetic 68% maximum area coverage and a user-adjusted hypothetical conversion efficiency. This ignores engineering feasibility, thermal management, orbital stability, launch costs, environmental effects, collision risks and material requirements.
- \`/heliosai_acts_orbit.html?bill=PNS-311\` — #4, Publish the Model of Pensieve Act.
- \`/public/pensieve-311-bill.html\` — private/restricted/public privacy boundary preview, not a real 311 submission.
- \`/public/discovery-studio.html\` — friend recommendations, two-mode YouTube discovery map, and a learning journal.
- \`/laws\` — original 100 HGA goals remain unchanged. Featured cards link the new Acts at #3 and #4; do **not** silently rewrite original HGA-003/004 or migrate public votes.

## YouTube Data API v3

1. Open a Google Cloud project and enable YouTube Data API v3.
2. Create an API key restricted by HTTP referrer to your Helios site and restricted to the YouTube Data API. For production, use an authenticated, rate-limited backend API instead of sending credentials from a browser.
3. In Discovery Studio, choose **Anime & Character Art** or **Math & Predictions**, set the search phrase, and press **Search live YouTube videos**. Search calls are made only in response to that button.
4. Without a key or after a failed API request, the galaxy contains explicitly marked YouTube **search prompts**, not invented video listings.
5. Results are still heuristic rankings, not an assertion of actual YouTube user preferences. The extension cannot import YouTube account watch history via the official Data API.

YouTube search: \`GET https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&q=...&maxResults=12&safeSearch=moderate&key=...\`. API costs/limits can change; consult Google Cloud quotas.

YouTube does not expose an arbitrary user's full watch history through YouTube Data API. Official caption downloads require permission to edit the caption track; do not claim that seeing a video title gives access to a complete transcript. For learning summaries, request user-entered notes, an authorized transcript, or a separately user-permitted transcription service.

## Chrome extension — explicit capture (Manifest V3)

Files are in \`public/chrome-learning-capture/\`.

1. Download or clone that directory. In Chrome open \`chrome://extensions\`, enable **Developer mode**, and use **Load unpacked**.
2. Open a single YouTube watch or Shorts page. Click the extension action and enter your notes if desired.
3. Click **Capture this page** — the extension records only the currently selected video's URL, page title, timestamp and typed notes to \`chrome.storage.local\`. It has no background tracking and requests only \`activeTab\` and \`storage\`.
4. Click **Export JSON**, open Discovery Studio → Learning Journal → Chrome extension JSON, and import.
5. Review the entries and add your own learnings; capture time is not proof of a fully watched video.

The JSON schema is \`{"source":"helios-yt-capture","version":1,"items":[{"id":"<11-char YouTube ID>","title":"...","url":"...","watchedAt":"ISO","notes":"..."}]}\`.

## RescueTime

The Discovery Studio import accepts a user-exported RescueTime activities CSV and extracts YouTube-related activity rows as **time context only**. It never interprets activity duration as evidence of knowledge gained, or uses it to publish private data. Live RescueTime API calls are intentionally **not connected** in this static prototype.

For a production RescueTime integration:

- Obtain end-user OAuth authorization for a multi-user app, or use a personal API key only in a trusted server-side job.
- Call read-only RescueTime Analytic Data API resources (e.g. \`GET /anapi/data\` or \`GET /anapi/daily_summary_feed\`) with an authorized Bearer token server-side.
- Return only purpose-limited aggregates to the frontend; restrict scopes, audit access, and support revoke/delete.
- Ask separate consent before combining browsing, journals, social interests, or recommendation features. Never commit API keys or access tokens.

See https://www.rescuetime.com/developers .

## Friend matching

Current friend profiles are deliberately **fictional**. The percentage shown is a transparent heuristic of explicitly entered shared interests + goals + meeting preference; it is not a probability that a real person will be compatible. The UI never searches real people or sends outreach on their behalf. A real service should require user opt-in, age-appropriate interaction boundaries, abuse reporting, block/mute, privacy controls, and mutual consent before introductions.

## Local journal and summaries

The learning journal stores explicitly saved video records, user-entered notes and imported time context in browser \`localStorage\`. Its \`summarize()\` function extracts up to three sentences from *user notes*, not unseen video content. Export JSON to take ownership; use **Clear local journal** to erase stored records. No uploaded journal data goes to the Helios server or to OpenAI in this build.

## Future integration boundaries

- **Backend recommendation API:** \`/api/discovery/youtube\` proxy with auth, rate limiting, quota budget, results caching, and secret key storage.
- **Learning assistant:** separate opt-in server endpoint accepting only explicitly selected notes/transcripts, identifying source videos and adding uncertainty flags; allow user correction/deletion.
- **Social recommendations:** consensual opt-in shared-interest matching, not scraped contacts or undisclosed watch history.
- **Notion:** use authorized page link/embedding for selected *published* summaries, never auto-export private journals.
