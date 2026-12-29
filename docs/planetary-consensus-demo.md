# Planetary Consensus: 60-second clause-lab demo

The app entry point is [the C04 clause lab](../public/planetary-consensus-lab.html#C04), linked from Consensus World. The [source essay](https://www.adnanwahab.com/blog/planetary-consensus) has matching clause anchors. It is a fixed, synthetic editorial example, not public polling, a legal approval, or evidence that the example amounts are correct.

- **0–10 seconds:** Read the five-clause essay. Select C02 to show an actual question that needs human review and has no synthetic tally.
- **10–25 seconds:** Open the objection list and choose C04. The original pilot has a cost estimate but no binding ceiling. Open proposed v2 to show the illustrative cap, pause trigger, and independent review.
- **25–42 seconds:** Apply v2 and run. The worker evaluates each of the same eight million IDs, with the same seed and day. Only the author-set Funding / cost assumption changes. If live is unavailable, use the explicitly labeled published replay, from a verified run.
- **42–60 seconds:** Switch between v1 and v2, show the exact transition matrix, then point out the 3,865,698 synthetic voters still not saying yes. The plot samples 60,000 IDs; it is not the tally. None of the counts represent real consent.

Rebuild or verify the full recorded run:

```sh
node scripts/replay-planetary-consensus.mjs --check
node --test tests/planetary-consensus.test.js
```

Each tally and the matrix total exactly 8,000,000. Exact clause copy and the two revision fingerprints are pinned in the same demo so results cannot be silently repurposed for another essay. Do not use the general Consensus World weakest-axis aggregates as literal objections; neutral assumptions can still produce weakest-axis counts. In this scenario there is only one modeled mechanism.
