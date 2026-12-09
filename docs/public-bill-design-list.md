# Helios public bill design list (Dec 9, 2026)

Source of truth: `public/helios-published-bills.json`. This is the **approved public display list**, not a database of enacted legislation.

- 100 potential design spaces; **22 numbered panels** appear at #1–#21 and #100. Positions #22–#99 remain unpublished.
- **21 editorial draft ideas**, with #15 intentionally empty.
- Slots appear in user-approved order: Free Weed (#1), Neuralink 311 Pensieve (#2), UBI (#3), Longevity (#4), corporate 311 (#5), relationship app (#6), Rainbow Brain (#7), nitrous safety (#8), arcology (#9), therapy (#10), Dr. Katz discussion (#11), courtroom of the future (#12), Dynamicland (#13), autonomous vehicles (#14), open (#15), space camps (#16), psychohistory (#17), SimTube (#18), biotech reactors and 10× medical research funding (#19), Longevity Clock and fictional Zerg biotech research (#20), StarCraft in Real Life (#21), and “Fake news or grand design or improv comedy?” (#100).
- #1 includes the user-requested personal note, “My yoga teachers said, ‘Smoke weed every day.’” The same attributed note appears on `/public/free-weed-bill.html`.
- #18 links to the playable SimTube prototype at `/simtube`; simulations are interactive demonstrations, not automatically validated forecasts.
- #2 now shows a four-component Pensieve Toolkit: consent-first 311 lab, illustrative 3D connectome, the [Digital Pensieve Museum](https://digital-pensieve.fly.dev/), and Daily Quest Club at `/public/daily-quest.html`. The museum opens in an opt-in iframe dialog on wider screens, with a direct link when embedding is blocked or on small screens. Daily Quest Club offers one daily task, browser-local journal entries, and a free digital art download; café and garden reward concepts do not establish fulfillment partners. These examples do not expose private journals or claim neural memory decoding.
- On December 9, 2026, the user explicitly authorized adding #19, #20, #21, and #100 to the index’s public bill list. #19 proposes biotech reactor hubs in every city and a 10× public biotech and medical research funding target; it opens the Sims-style `/public/bioreactor-neighborhood.html` simulation. The original `/public/happybearlandia-bioreactors.html` concept remains available in the feature carousel. #4 retains its separate, existing proposal to triple public health and medical research funding. Neither multiplier is an enacted budget or a delivered result.
- #20 is titled “Longevity Clock · Zerg Biotech Research” and links to `/public/longevity-clock.html`. The interactive clock, 2027–2036 Gantt planning window, and fictional Zerg-inspired Mutalisk model illustrate a research program. Dates are planning assumptions, not predictions of clinical treatments, biological creature engineering, or lifespan extension.
- #21 is titled “StarCraft in Real Life” and links to `/lunar-city-design-challenge`. Its panel embeds the existing Lunar City Design Challenge 2D game and includes a full-screen link. This is a fan-inspired lunar colony and civic-simulation concept, not an official StarCraft game or a demonstration of real-world StarCraft technology. The embedded game retains its separate concept #104 identity.
- #100 is titled exactly “Fake news or grand design or improv comedy?” and links to `/public/daily-quest.html`. Its Daily Quest Club carousel entry is also explicitly labeled **Slide 100** at `/carousel#fake-news-grand-design-improv`. The carousel entry follows the existing 65 entries without creating filler entries; its position counter remains distinct from the requested label and the public bill number.
- #11 is a community-suggested political leadership discussion, not an endorsement or a claim of candidacy.
- #7's orchestration themes are speculative subjects for examination, not factual claims.
- The Neuralink and dating proposals do **not** imply third-party API or product access; outside integrations require authorization and privacy review.
- Older HGA-001–HGA-100 research scenarios remain separate and backward-compatible.
- Lunar City Design Challenge (#104) remains a separate game prototype at `/lunar-city-design-challenge`; public Bill #21 features that prototype without renumbering it.

## Canonical visitor routes

`/?bill=N`, `/laws?bill=N` (N=1–21 or 100), `/votes`, `/heliosai_acts_orbit`, and legacy HTML entry points → `/public/helios-published-laws.html`.

`/published-bills.json` → `/public/helios-published-bills.json`.

`/lunar-city-design-challenge` → `/public/lunar-city-design-challenge.html`.

Generic `/api/catalog` and `/api/laws` remain legacy R&D APIs; they may return the historical HGA collection rather than this public list. Do not update legacy persisted votes when reordering the editorial display.

## Full-screen page contract

- Each proposal uses its own minimum one-viewport-height screen, including open slots.
- Every adjacent screen is separated by an exact **1px dotted pink border**.
- Deep links select the corresponding screen and scroll to it on load, while scrolling updates `?bill=N`.
- Readers can use the **ALL 22** jump dialog, next links, keyboard navigation, and external demo links. Navigation follows published slot order, including #19 → #20 → #21 → #100.
- Browser-local response notes are private and use a new `helios.published.v2.reading.*` key namespace to avoid confusing old per-number notes after reordering.
- All content is explicitly described as editorial, not enacted or a public vote.

## Alternate index view

`/?view=alternate` opens the site-wide page directory. The index's **Alternate view** link preserves the selected bill so **Slide view** can return to it. This view covers all shipped Helios HTML demos and pages, the distinct workspace routes, and each public bill panel. It currently contains 180 entries across two 10×10 grid pages. Search, category, and page selection are shareable URL parameters; Fit grid and Readable keep ten columns and ten rows on mobile, with scrolling available for larger tiles.

`scripts/build-page-directory.mjs` generates `dist/public/helios-page-directory.json` at the end of the static build. It deduplicates canonical route aliases and includes only published HTML files and explicitly served workspace views. Raw shells, extension-only popup UI, shadowed archive routes, APIs, private files, and assets are excluded. Empty cells on the last grid page are decorative, not links to invented pages. Cards open the original page without mounting a hundred live graphics demos.

## Publishing protocol

1. Require explicit user approval before editing numbered public slots.
2. Keep #15 open and slots #22–#99 unpublished until an authorized new list is provided. The December 9, 2026 request explicitly authorizes #19, #20, #21, and #100.
3. Keep editorial drafts, open slots and prototype games distinct.
4. Don't call device-local reading notes public votes.
5. Run `node --test test/helios-published-bills.test.js` and `npm run build` before merging.
