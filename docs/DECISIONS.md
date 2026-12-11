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
| D13 | **Static site; everything in the browser; no uploads, no image storage, no backend.** Confirmed by the owner 2026-12-01 | The outline route is small; ported to TypeScript and measured at about 0.4 s in Chromium. Supersedes D5 and the Container in D8 |
| D14 | **Minimum source quality is a requirement.** Preferred SVG or high-resolution PNG; the selected illustration must be 600 px wide (warning below, refusal under 300). The system does not compensate for poor input | Owner's decision. The five 200 px outlines failed for resolution alone; 1224 x 1584 px outlines of the same kind gave usable patterns |
| D15 | **The ink mask is the source of truth and edits name places, not ids.** Drawing a wire paints ink and the design is derived again | One mechanism for original lines, gap closing, cell splitting and free wires; undo and reopening are replays. Cost: an edit can fail to resolve after a later stroke (counted and shown) |

| D16 | SVG stays on the raster route for topology; no full vector ingestion. SVG gets triage and cleanup first, and vector-shaped wires only if real files show the need | Measured: mean 0.016 mm from the vector centre line already; vector-only cell building failed on touching curves and gaps (`research/svg.md`) |
| D17 | Fixtures come from V1's unchanged `.scad` files via `pattern_data.scad` written by `web/src/core/scad.ts`; CGAL for the download | Built in node from a V2 pattern, watertight, `verify.py` passes (`research/fixtures_v2.md`). Not yet in the app |
| D18 | A general "Cloisonné Studio" is the same code with a piece profile, after card tooling works | Owner's direction, 2026-12; only the window, frames and fixtures are card-specific |
| D19 | Title: "PokeCloisonne: Outline to Cloisonné Manufacturing Kit". It does not say "3D printable" until the kit contains printable tooling | Owner's request to state value; kept honest |

| D20 | V1's fixture sources live in `cad/` here and are the one fixture system; V1 is reference only | Owner, 2026-12 |
| D21 | **Revised 2026-12 after the owner exported a kit with no wire jig:** the wire jig and the other pattern fixtures are always made. The gate reports places where walls will be too thin or wires cross; it never withholds the jig | The wire jig is the most valuable output (owner). A jig with two grooves merged in a few places is still useful; a kit without a jig is not |
| D24 | The detail slider starts at 0.4 mm2 (was 3 mm2): start rich, dial down. A cell counts as no bigger than the circle that fits inside it, so slivers still merge early | Owner, 2026-12 |
| D25 | Kit folders: `previews/` (preview and pattern drawings), `manufacturing/` (guides, cut list, report, project file), `stl/`, plus README | Owner, 2026-12: fewer folders, obvious to a first-time user |
| D22 | Secondary detail tools start with one: a loop former for small closed loops, whose formed loop drops into the main jig. Split jigs, masks and sub-assemblies are deferred until the first build | `DETAIL_FIXTURES.md`; one transfer, one registration |
| D23 | Title says "3D-Printable" now that the kit contains printable fixtures | D19's condition is met |

| D26 | **The build workflow is stamp-and-place** (bench-tested by the owner, 2026-12-03): stamp the pattern on the blank, glue only the lines being worked, wait until tacky, form and place each wire on the stamped line, section by section. The stamped card is the construction reference | The owner's experiment; `WORKFLOW_REVIEW.md` section 8. Supersedes the jig-transfer workflow and D21 |
| D27 | No wire jig for interior artwork. A frame-only jig (outer border, inner border, window border) is generated to be tried | Owner, after printing three jigs |
| D28 | No wire budget, no structure / detail / colour tiers. The user simplifies with the editor and the slider; the default stays at 0.4 mm2 | Owner |
| D29 | No pattern-specific formers or pin hardware for now (this shelves D22's loop former) | Measurements did not support reusable shapes; owner |
| D30 | Sharp folds are a normal, easy operation and are never reported as a problem | Owner's bench experience |
| D31 | Post sizes for curves appear on the build sheet as supporting information only | Owner |
| D32 | The styling pass is a strength from 0 to 1, stored in the `set_style` op (`strength`). 0 is the default and is byte-identical to the plain smoothing. An old `on: true` means 0.6. Styling may change how a line is drawn, never which lines exist, their levels or the cells, and every wire stays within a hard limit of the drawn line | Agent, 2026-12-11, from the owner's brief for the wire styling round; the default strength waits on the owner |
| D33 | Styled wires are built from constant-radius arcs, straight lines and sharp folds, joined tangentially, because that is what pliers and round jaws make. Clothoids are deferred | Agent, 2026-12-11; `research/wire_style.md` section 4 (evidence is general knowledge, not bench-tested) |

D1 and D2 now describe the colour experiment only. D3, D4, D6, D7 (as content and rules to
carry over), D9 and D10 stand.

## David's Cloisonne Tool: a separate product (owner, 2026-12-05)

The owner's answers to `STUDIO_PROPOSAL.md` section 10. They apply to the new product only; **none
of them changes a PokeCloisonne decision above.** PokeCloisonne stays as it is: the specialised,
validated card product.

| # | Decision | Notes |
|---|---|---|
| DCT1 | **Separate product, separate deployment.** PokeCloisonne (pokecloisonne.abbydavid.com) is kept as is. A second project on its own subdomain, working name **David's Cloisonne Tool**, is the experimental platform. Technology, workflow, editor, review, build sheets, tooling generation and project concepts are reused wherever possible | Reverses the proposal's "same product" recommendation. Generalisation work must not destabilise the card workflow. Repository form (separate repo, shared-core monorepo, or fork with shared libraries) under evaluation: `research/dct_repo_strategy.md` |
| DCT2 | **D11 reopened for David's Cloisonne Tool:** model-assisted candidate generation is in scope. AI proposes; the human decides | D11 still holds for PokeCloisonne |
| DCT3 | D13 (nothing leaves the browser) and model downloads: **not decided.** The owner wants a practical comparison of in-browser and server-side inference first, and values capability over purity: revisit assumptions if the gain is large, avoid complexity if it is marginal | `research/dct_inference.md`, `research/dct_bench_segmentation.md`, `research/dct_bench_generation.md`; synthesis and recommendation in `DCT_PROPOSAL.md` section 3 |
| DCT4 | Input priority: 1 illustrations, 2 hand drawings, 3 SVG artwork, 4 logos, 5 photographs. Photographs stay in scope as a long-term objective, not a launch requirement | |
| DCT5 | First piece: about **12 x 12 in (305 x 305 mm), nature vignette (forest, wildlife, botanical), on copper.** Do not optimise around card dimensions | `research/dct_manufacturing.md`, `research/dct_scale.md` |
| DCT6 | **Fill media: both modern (coloured sand, resin, other modern fills) and traditional (vitreous enamel).** The architecture must not assume one filling method, even if early manufacturing assumptions differ | |
| DCT7 | Flagship styles, in order: **Minimalist, Japanese-inspired, Art Nouveau.** The goal is genuinely different artistic interpretations of the same source image, not smoothing | `research/dct_style_*.md` |

### Owner's decisions on the round-2 findings (2026-12-07)

| # | Decision | Notes |
|---|---|---|
| DCT8 | Repository: separate project, **`Davids-Cloisonne-Tool`** (created by the owner). PokeCloisonne is not restructured; ideas and code are borrowed where useful; any shared core waits until both mature | `research/dct_repo_strategy.md` |
| DCT9 | **No API-dependent architecture, no server inference, no cloud-hosted model workflow.** Browser-first. Keep investigating SlimSAM, PiDiNet and TEED. Keep the server seam in the architecture, but spend no implementation effort on it | `DCT_PROPOSAL.md` section 3 |
| DCT10 | The first milestone is **artistic**: can the tool generate compelling cloisonné interpretations? The 12 in tooling workflow is the long-term goal, not the current focus | |
| DCT11 | **No new styles for now.** Develop only what showed promise: Minimalist (silhouette; subject + horizon), Japanese-inspired (sparse off-centre; emblem; wave treatments), Art Nouveau (halo; poster; vein structures; organic framing). Three excellent styles over ten mediocre ones | `research/dct_style_*.md` |
| DCT12 | **First demonstration:** one canonical source image (heron, stork, crane, fox, woodland or marsh) that reliably becomes a Minimalist, a Japanese-inspired and an Art Nouveau interpretation, meaningfully different from each other | Next step: a gallery from one source image, judged on composition and manufacturability |
| DCT13 | Fill stays data-driven and medium-agnostic. The owner's current workflow: **gold wire and coloured sand / modern fills**; no kiln yet. Nothing may lock out enamel later | |

### Owner's verdict on the style gallery (2026-12-08)

| # | Decision | Notes |
|---|---|---|
| DCT14 | The three styles are **the right direction**. The artistic milestone (DCT10, DCT12) is met | `DCT_GALLERY.md` |
| DCT15 | The owner will **build two plates first**: Minimalist M3 (silhouette on a low horizon with a water band, the "two horizon wires" plate) and Japanese-inspired J3a (off-centre heron, red sun, reeds, flowing water). Work now moves to the `Davids-Cloisonne-Tool` repository: clean the subject outline, then full-size build packages for these two plates | Choice of J3a over J4a (also with a red sun) is read from "the japanese one with the red sun"; J3a was the one shown in the gallery's top row |

## Waiting for the owner

| # | Question | Why it matters | Default if unanswered |
|---|---|---|---|
| Q2 | Should the kit include a colour plan? The editor now lets the user colour cells | Kit contents | Yes: numbered map with the chosen colours |
| Q4 | Who uses the site: the owner, a few friends, or the public? | Access vs open; what the upload notice says about third-party outlines | Owner only, behind Access |
| Q5 | Licence for this repository, and whether serving a GPL OpenSCAD wasm build from the site is acceptable | Blocks outside contributions and D6 | No licence; D6 stays planned |

Closed: `transfer_jig.stl` in the kit list means V1's `transfer_stamp` (owner, 2026-12). Closed: static site or Container (static, D13). Closed by the pivot: stateless upload of card photos (moot under D13), hosted vision models
(not needed), fetching higher-resolution card images (not needed; the user brings an outline).
