# Helios public bill design list (Dec 9, 2026)

Source of truth: `public/helios-published-bills.json`. This is the **approved public display list**, not a database of enacted legislation.

- 100 potential design spaces; only #1–#18 currently appear as full-screen panels.
- **17 editorial draft ideas** in positions #1–#18, with #15 intentionally empty.
- Slots appear in user-approved order: Free Weed (#1), Neuralink 311 Pensieve (#2), UBI (#3), Longevity (#4), corporate 311 (#5), relationship app (#6), Rainbow Brain (#7), nitrous safety (#8), arcology (#9), therapy (#10), Dr. Katz discussion (#11), courtroom of the future (#12), Dynamicland (#13), autonomous vehicles (#14), open (#15), space camps (#16), psychohistory (#17), SimTube (#18).
- #18 links to the playable SimTube prototype at `/simtube`; simulations are interactive demonstrations, not automatically validated forecasts.
- #2 now shows a four-component Pensieve Toolkit: consent-first 311 lab, illustrative 3D connectome, the [Digital Pensieve Museum](https://digital-pensieve.fly.dev/), and Daily Quest Club at `/public/daily-quest.html`. The museum opens in an opt-in iframe dialog on wider screens, with a direct link when embedding is blocked or on small screens. Daily Quest Club offers one daily task, browser-local journal entries, and a free digital art download; café and garden reward concepts do not establish fulfillment partners. These examples do not expose private journals or claim neural memory decoding.
- The Daily Quest Club carousel entry is explicitly labeled **Slide 100** at `/carousel#fake-news-grand-design-improv`. It follows the existing 65 entries without inventing or publishing slides 66–99; the carousel position counter remains distinct from its requested label.
- #11 is a community-suggested political leadership discussion, not an endorsement or a claim of candidacy.
- #7's orchestration themes are speculative subjects for examination, not factual claims.
- The Neuralink and dating proposals do **not** imply third-party API or product access; outside integrations require authorization and privacy review.
- Older HGA-001–HGA-100 research scenarios remain separate and backward-compatible.
- Lunar City Design Challenge (#104) remains a game prototype at `/lunar-city-design-challenge`, not a published bill.

## Canonical visitor routes

`/laws?bill=N` (N=1–18), `/votes`, `/heliosai_acts_orbit`, and legacy HTML entry points → `/public/helios-published-laws.html`.

`/published-bills.json` → `/public/helios-published-bills.json`.

`/lunar-city-design-challenge` → `/public/lunar-city-design-challenge.html`.

Generic `/api/catalog` and `/api/laws` remain legacy R&D APIs; they may return the historical HGA collection rather than this public list. Do not update legacy persisted votes when reordering the editorial display.

## Full-screen page contract

- Each proposal uses its own minimum one-viewport-height screen, including open slots.
- Every adjacent screen is separated by an exact **1px dotted pink border**.
- Deep links select the corresponding screen and scroll to it on load, while scrolling updates `?bill=N`.
- Readers can use the **ALL 18** jump dialog, next links, keyboard navigation, and external demo links.
- Browser-local response notes are private and use a new `helios.published.v2.reading.*` key namespace to avoid confusing old per-number notes after reordering.
- All content is explicitly described as editorial, not enacted or a public vote.

## Publishing protocol

1. Require explicit user approval before editing numbered public slots.
2. Keep #15 and slots #19–#100 unpublished until an authorized new list is provided.
3. Keep editorial drafts, open slots and prototype games distinct.
4. Don't call device-local reading notes public votes.
5. Run `node --test test/helios-published-bills.test.js` and `npm run build` before merging.
