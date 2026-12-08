# Helios public bill design list (Dec 8, 2026)

Source of truth: `public/helios-published-bills.json`. This is the **approved public display list**, not a database of enacted legislation.

- 100 design spaces; only #1–#15 currently allowed in the public list.
- #10 and #13 intentionally empty; 13 submitted ideas.
- #9 is a political leadership idea, not enacted law or confirmation of a candidacy.
- Older HGA-001–HGA-100 research scenarios remain in the repository for backward-compatible simulation, **not in the public display list**.
- Lunar City Design Challenge (#104) is a playable game prototype at `/lunar-city-design-challenge`, **not a published bill**.

## Canonical visitor routes

`/laws`, `/votes`, `/heliosai_acts_orbit`, direct legacy HTML entry points → `/public/helios-published-laws.html`.

`/published-bills.json` → `/public/helios-published-bills.json`.

`/lunar-city-design-challenge` → `/public/lunar-city-design-challenge.html`.

Generic `/api/catalog` and `/api/laws` remain legacy R&D APIs. They may still return the separate historical HGA catalog, **not the published Helios list**. A future API migration should isolate a versioned published list instead of breaking the old research engine.

## Publishing protocol

1. Explicit approval before editing the numbered public slots.
2. Never fill the two blank positions or publish #16–#100 implicitly.
3. Keep editorial drafts, blank slots, and prototype games distinct.
4. Don't call private device notes public votes or claim enacted status.
5. Run `node --test test/helios-published-bills.test.js` and `npm run build` before merging.
