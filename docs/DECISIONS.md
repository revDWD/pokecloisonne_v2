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

## Taken at the pivot (2026-12-01, owner's direction and what follows from it)

| # | Decision | Evidence |
|---|---|---|
| D11 | **Input is outline artwork.** Workflow: upload outline, review, edit, manufacturability review, kit. Colour interpretation is a research side line; nothing depends on it. Subject segmentation, click-to-segment models, hosted labelling and card lookup leave the roadmap | Owner's decision. Supported by: V1 and the colour experiment both fell short on real cards; a real high-resolution outline gave a clean 28-wire pattern in 0.6 s with no model (`INTERPRETATION.md`, A2) |
| D12 | An outline becomes **cells and walls**, not traced centre lines: cells are the enclosed areas, walls the shared boundaries, plus free strokes. Detail level is cell size | Same design graph and editor as before, so nothing was thrown away; avoids V1's skeleton spurs and kinks by construction; merge-by-size keeps eyes with the face. Unit-tested on original art |
| D13 | **Proposed, needs the owner's yes:** run the outline route, the review and the kit in the browser, in TypeScript, and deploy a static site with no API and no Container | The outline route is about 250 lines of thresholding, labelling and tracing. Most of V1's 4,000 lines of cleaning repair skeleton artefacts that D12 does not produce. Result: $0, nothing uploaded (V1's original rule holds again), no cold starts. Cost: a port, and V1's Python review becomes a specification instead of running code. This supersedes D5 and D8's Container if accepted |

D1 and D2 now describe the colour experiment only. D3, D4, D6, D7 (as content and rules to
carry over), D9 and D10 stand.

## Waiting for the owner

| # | Question | Why it matters | Default if unanswered |
|---|---|---|---|
| Q1 | D13: static site with everything in the browser, or keep a Python engine in a Container (about $5 to 9 a month, images are sent to it and not stored)? | Decides the next milestone's shape | Static, in the browser |
| Q2 | Should the kit include a colour plan? With outline input there are no sampled colours; it would be a numbered blank map the user can colour in the editor | Kit contents; a colour picker per cell in the editor | Numbered blank map only |
| Q3 | What is `transfer_jig.stl`? V1 has no part by that name (`transfer_stamp` is closest) | Kit file list | Ship `transfer_stamp` under V1's name and say so |
| Q4 | Who uses the site: the owner, a few friends, or the public? | Access vs open; what the upload notice says about third-party outlines | Owner only, behind Access |
| Q5 | Licence for this repository, and whether serving a GPL OpenSCAD wasm build from the site is acceptable | Blocks outside contributions and D6 | No licence; D6 stays planned |

Closed by the pivot: stateless upload of card photos (moot under D13), hosted vision models
(not needed), fetching higher-resolution card images (not needed; the user brings an outline).
