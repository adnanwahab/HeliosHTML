# Four-project information architecture

Helios, Civic Synthesis, HappyBearLandia and Digital Pensieve should be complementary products. Keep their repositories independent and link their **experiences**, not copy competing sources of truth.

## Public navigation

| User goal | Public entry | Canonical owner |
| --- | --- | --- |
| Discover the whole system | [Helios ecosystem](/ecosystem) | HeliosHTML |
| Journal, research, propose | [Helios homepage](/) and [115 Acts](/heliosai_acts_orbit) | HeliosHTML |
| Deliberate and inspect recorded positions | [Civic Synthesis](https://civic-synthesis.fly.dev/) | adnanwahab/dear_congress |
| Run policy/city simulations | [HappyBearLandia world](https://happybearlandia.fly.dev/world) | adnanwahab/happybearlandia |
| Browse playable sims + engine snapshots | [SimTube](/simtube) | HappyBearLandia source; Helios hosted copy |
| Explore artworks and visualizations | [Digital Pensieve museum](https://digital-pensieve.fly.dev/) | adnanwahab/digital_pensieve |
| Examine code and commits | [GitHub visualizer](/github) | HeliosHTML, reading public GitHub REST data |
| Scroll all four apps, simulations and previews | [Iframe reel](/previews) | HeliosHTML |
| Scroll verified Netlify PR previews | [Deploy preview reel](/previews?mode=previews) | HeliosHTML |

## Canonical responsibility

**Helios — front door.** Idea capture, voluntary publication, evidence-first bill brochures, policy research, accessible discovery and contributor onboarding. Never imply demos are enacted law.

**Civic Synthesis — decision room.** Deliberation, amendments, recorded advisory positions, rationale, provenance and revision history. Synthetic votes must not count as actual public consent.

**HappyBearLandia — simulator engine.** Synthetic households, games, cities, worlds, deterministic experiments, reproducible seeds and playable simulation behavior.

**Digital Pensieve — museum.** Curated exhibits, 3D and data art, Braindance experiments, discoverability, stable links and metadata for standalone visualizations.

## Proposed integration schema (not yet implemented)

A future shared interface would expose proposal_id, revision_id, simulation_id, model_version, seed, assumptions, evidence_links, attribution, visibility, data_provenance, origin_url and timestamp. These are *proposed* fields, not existing APIs. Never transfer private journals, signed votes or identities without authorization.

## Experience categories

1. Civic policy, drafts, votes, revisions and public deliberation.
2. Games, cities, agents, physics and playable simulations.
3. Evidence, memory, journaling and provenance.
4. Art, museum exhibits, GPU studies and interactive data visualization.
5. Engineering tools, GitHub history, deploy previews and launch readiness.

Each exhibit should show its canonical owner, data provenance, known limitations, runnable link, sharing URL and whether it is fictional. A HappyBearLandia simulator may appear inside Digital Pensieve as an exhibit, while the underlying engine remains in HappyBearLandia.

## SimTube routing note

The canonical SimTube source lives at [happybearlandia/tools/simtube](https://github.com/adnanwahab/happybearlandia/tree/main/tools/simtube). The HBL Fly URL /tools/simtube/ returned HTTP 404 when checked December 8, 2026. Six static HTML/CSS/JS files were copied into Helios at /public/simtube/ so /simtube can work without changing HBL infrastructure. Sync changes intentionally; avoid permanently divergent implementations.

## Iframe reel behavior

The new reel uses native vertical CSS scroll snapping, with current and neighboring iframe pages loaded on demand. By default pointer events within frames are disabled so users can wheel/swipe through them. An explicit Interact button enables the selected page; Esc exits. Verified Netlify preview URLs are curated rather than guessed.

Third-party sites may forbid framing through security headers. Every card has a direct Open link. The gallery never claims to have checked real vote counts or legal status.

## Recommended follow-ups

- Maintain a reviewed cross-project experience registry.
- Repair HBL native /tools/simtube/ routing.
- Share revisioned proposal-to-scenario IDs between Civic Synthesis and HBL.
- Add an exhibit publishing contract to the Pensieve museum.
- Automate smoke tests for scroll, touch, keyboard, frame fallback and mobile.
- Eventually show active PR deploys from an authenticated, cached Netlify deployment feed instead of curating historical preview links.
