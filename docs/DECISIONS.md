# Decisions

Dated 2026-12-01 unless noted. "Evidence" says what the decision rests on.

## Taken

| # | Decision | Evidence | Reverses V1? |
|---|---|---|---|
| D1 | Interpretation is colour-region hierarchy first; ink is at most one evidence term | V1 failed on all five real card scans; the hierarchy gave a recognisable draft on all five (`INTERPRETATION.md`) | Yes: V1 assumed ink is wire |
| D2 | The interpreter outputs a merge hierarchy with a level per wall, not one pattern | Makes the slider and every edit instant; all three research reports on interpretation, UX and audit asked for it independently | Yes: V1 bisected a difficulty score to one answer |
| D3 | Walls are exact shared boundaries traced on the pixel lattice | Walls cannot detach from junctions (unit-tested, including loops through a junction). Crossing of neighbouring walls after smoothing is not yet checked | Yes: V1 skeletonised a wall mask |
| D4 | Edits are an ordered op log replayed over the design | Undo, autosave, replay and metrics from one mechanism; V1's roadmap already called for it | No, completes it |
| D5 | Python remains the single authoritative engine behind a stateless HTTP contract; TypeScript holds only what must be instant | V1 audit: 4,000 working lines of cleaning and review, and V1 already has one rule that drifted between two modules | No |
| D6 | Fixtures are generated in the browser with openscad-wasm from V1's unchanged `.scad` files; Manifold for preview, CGAL for the download | Measured: 0.75 s / 31 s for the kit; 142 of 142 `verify.py` probes pass (`research/cad.md`). Not yet tried in a browser | Yes: V1 shelled out to native OpenSCAD |
| D7 | V1's review, scoring, documents and `.scad` files are brought over, not rewritten; how (vendored copy or dependency) is decided when `/api/pattern` is built | Audit: clean, layered, tests pass | No |
| D8 | Hosting: Workers Static Assets + a Worker for `/api`, engine in a Container. UI framework choice deferred until the multi-step flow is built (Svelte 5 is the UX report's recommendation) | Cloudflare documentation excerpts; one screen does not need a framework | n/a |
| D9 | Cells carry a colour; the editor's default view is the filled design | People judge a pattern by the filled picture; the colour falls out of segmentation for free | Partly: V1 chose "wires only" for the kit. Whether the kit includes a colour plan is Q3 |
| D10 | No difficulty score or minutes in the editor until builds have been timed; show counts and rule checks | Manufacturing review: every score is an uncalibrated heuristic, zero timed builds | Yes: V1 used a ceiling of 75 |

## Waiting for the owner

These are the owner's to decide. Work continues on everything that does not depend on them.

| # | Question | Why it matters | Default if unanswered |
|---|---|---|---|
| Q1 | V1's rule was "free and private, nothing uploaded". A hosted site receives the image. Is stateless processing (image sent, analysed, never stored) acceptable? | It decides between a Container and an in-browser engine | Yes, stateless, nothing stored, behind Access |
| Q2 | A Container needs the Workers Paid plan, about $5 a month plus a little usage. Acceptable? | Otherwise phase 1 waits for an in-browser engine spike | Stay on phase 0 (free) until answered |
| Q3 | Should the kit include a colour plan (numbered cells, sampled colours)? | Small to build; changes the kit contents | Include it, marked optional |
| Q4 | May a hosted vision model label regions (eye, flame, background) when the user opts in? | Likely the best fix for "what matters in this picture"; costs about a cent an image; sends the image to a third party | No hosted models |
| Q5 | May the site offer "pick your card" and fetch a higher-resolution image from a public card database? | Solves the 200 px problem; the artwork is third-party IP and terms are unverified | No; ask the user for a better picture |
| Q6 | What is `transfer_jig.stl`? V1 has no part by that name (`transfer_stamp` is closest) | Kit file list | Ship `transfer_stamp` under V1's name and say so |
| Q7 | Who uses the site: the owner, a few friends, or the public? | Access vs Turnstile, quotas, privacy note | Owner only, behind Access |
| Q8 | Licence for this repository, and whether serving a GPL OpenSCAD wasm build from the site is acceptable | Blocks outside contributions and D6 | No licence; D6 stays planned |
