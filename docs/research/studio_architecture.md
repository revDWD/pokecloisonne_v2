# Cloisonne Studio: product and technical architecture

Investigator report 2026-12-05. Research only; no code changed. Evidence labels:
**[code f:l]** read in the repository at that file and line; **[doc]** stated in a repo document;
**[calc]** arithmetic on numbers from the code; **[est]** my estimate, method stated;
**[opinion]** my judgement; **[recalled]** from my own knowledge, not checked in this session.
Nothing here is bench-validated unless it says "bench" and cites the owner's record in
`docs/MANUFACTURING.md`.

## 0. Summary

- The code is much less card-specific than the product text. The Pokémon-specific surface is
  almost only strings (title, headings, file extension, one layout comment). The card-specific
  surface is one 29-line constants file plus about 30 call sites, and the `.scad` fixtures.
  Everything in `web/src/engine/` and most of `web/src/core/` already works in millimetres on an
  ink mask whose scale is a field (`mm_per_px`), not a constant.
- The real obstacle to a general Studio is not software: it is that every physical claim is
  evidence from one rectangular 63.5 x 88.9 mm blank. A second piece shape has no bench
  evidence for tray, stamp, frames or registration.
- AI candidates fit the current architecture best as **producers of ink masks and of op batches**,
  never of design graphs (which would break D15 and D3). Browser inference (WASM/WebGPU) can keep
  D13 intact; a hosted model API cannot.
- Recommendation: same repository, same app, PokeCloisonne becomes the first *preset*
  ("Trading card, 2.5 x 3.5 in") of Studio. Do a behaviour-neutral refactor first, gated by the
  owner, and nothing that adds a workflow before A7.

## 1. Module inventory and classification

Classes: **(a)** general now; **(b)** general with parameterisation; **(c)** card-specific;
**(d)** Pokémon/brand-specific (strings only unless noted). Line counts are `wc -l`
[measured]; non-test lines unless noted. Totals: `web/src/engine` 996, `web/src/core` 2096,
`web/src/cad` 200, `main.ts` 544, `index.html` 117, `cad/*.scad` 1541, `engine/pcengine` 804;
tests 1279 lines in web [measured].

### 1.1 `web/src/engine/` (996 lines)

| File (lines) | Class | Evidence and what is coupled |
|---|---|---|
| `raster.ts` (163), `arcs.ts` (101), `smooth.ts` (370), `gaps.ts` (77) | (a) | No reference to card or window. Work in px and mm via `ink.mm_per_px` [code gaps.ts:10]. |
| `outline.ts` (242) | (a), one (b) constant | `WINDOW_MM = [47, 36]` at outline.ts:10 is the only card number; used only by ingest.ts:4,42 and main.ts:18,23. `interpretOutline` takes the size from `ink` (outline.ts:43) and emits `window_mm: [w*mm, h*mm]` (outline.ts:150), so it is already size-agnostic. Process constants `MIN_CELL_MM2`, `MIN_WIDTH_MM`, `STAND_SAGITTA_MM` (outline.ts:11-14) are process-specific numbers and belong in a process profile (b). `STYLE_SMOOTH` (outline.ts:40) is a style profile (b). |
| `ingest.ts` (43) | (b) | Resamples to a window; `mm_per_px: WINDOW_MM[0] / width` (ingest.ts:42). Quality thresholds 600/300 px (ingest.ts:6) are for outline art (D14). Otsu + "two-level, no colour" test (ingest.ts:20-39) is an outline-only front end; photos and colour art are rejected with a warning by design [code ingest.ts:36]. |

### 1.2 `web/src/core/` (2096 lines)

| File (lines) | Class | Evidence |
|---|---|---|
| `graph.ts` (243) | (a) | Op log, replay, wire rule, chaining. `Design.window_mm` (graph.ts:13) is a rectangle size; the only geometric assumption about the region. Ops are mm (graph.ts:24-34). |
| `checks.ts` (254) | (a) | Crossings, pinches on `Line[]`; no card terms. |
| `crop.ts` (49) | (a) | Takes `aspect` as a parameter; the 47:36 lock lives in main.ts:23,49. |
| `session.ts` (55) | (b) | Project file: ink as run lengths + ops; `mm_per_px` accepted 0.005..5 (session.ts:46), so already scale-generic. Format string `pokecloisonne-project/0.3` hard-coded (session.ts:7,43) (d). |
| `review.ts` (148) | (b) | `LIMITS` (review.ts:10-18) are process numbers, all assumed [doc MANUFACTURING.md]. Widest-point check uses "the window frame" as a rectangle (review.ts:100). Duplicates `outline.ts` constants (min cell 3.0 at both outline.ts:11 and review.ts:11) [code]. |
| `card.ts` (29) | (c) | The whole piece model: `CARD = {w:63.5, h:88.9, r:3.175, wire:0.28, middle_inset:3.861, window:{x:8.25,y:8,w:47,h:36}}` (card.ts:5-10) and `cardSvg` (card.ts:13-29) which hard-codes three frames (card.ts:20-22) and a card-colour fill. Imported by 7 files [code grep]. |
| `scad.ts` (312) | (b) | ~220 lines generic (stitch, scadWires, findPins 48-240). Card coupling: `patternData` (258-292: frames list at 262-266, `toCard` at 261), header text `pat_card_w/h` (301), "Y down from the card's top-left" (10). `findPins(…, card: [w,h])` already takes size as an argument (134). `SCAD_DEFAULTS` (15) is a process/fixture profile. |
| `gate.ts` (132) | (b) | `GATE` limits (15-25) are assumed process numbers. Window is the rectangle `[0,0,W,H]` (gate.ts:80); `snapEnd` assumes rectangular edges (32-38). Code `wire_off_card` (27) names the card. |
| `kit.ts` (359) | (b)/(c) | Generic: `kitWires`, `curveRuns`, `postSizes` (46-245). Card: `frameLengths` (246-255, three named frames), cut list header (261), README (319-352) with "HOW THE CARD IS BUILT", "BENCH STATUS", `Card: … mm blank` (348) (c)(d). "Made with PokeCloisonne" (323) (d). |
| `guide.ts` (241) | (c)/(b) | Print/assembly guide text is written for one workflow on one blank: `frameDims` (52-59), "This card at a glance" (164), blanks (179), tray/stamp steps (202-239). Print constants (23-38) are printer/process numbers from V1 (b). Most of the text is workflow, which D26 says is bench-proven for the card. |
| `sheet.ts` (274) | (a)/(b) | Per-wire 1:1 drawings and label placement are generic (23-180). The 3x map uses `design.window_mm` (187). Frame rows and caption text are card terms (216-271). Build sheets are bench-validated [doc]; the generic part is the part that matters. |

### 1.3 `web/src/cad/`, `main.ts`, `index.html`, `cad/`

| Item | Class | Evidence |
|---|---|---|
| `cad/index.ts` (99), `worker.ts` (81), `types.ts` (20) | (a) | A generic "pattern_data text + parts table + defines -> STL" runner. `defines` per part already exists (cad/index.ts:81; parts.json `defines`). Part list `PATTERN_PARTS`/`KIT_PREBUILT` is the stamp-and-place kit (cad/index.ts:24-36), (c). |
| `main.ts` (544) | (b)/(c) | One file, UI plus pipeline glue. 25+ lines name `CARD` (main.ts:1,22-23,64-73,229-240,338-364,447-449,514-516). Crop step is built round the window shape: lock label "card window's shape (47 x 36)" (index.html:32), preview of the card (main.ts:64-73). Autosave key `pokecloisonne:project/0.3` (main.ts:24). |
| `index.html` (117) | (d)/(c) | `<title>PokeCloisonne: …` (index.html:6), `<h1>PokeCloisonne</h1>` (11), card wording (16, 27, 30, 32, 51-53, 97). Brand surface, no art. |
| `cad/config.scad` (409) | (b) with a frozen core | `card_w/h/r = 63.5/88.9/3.175` (13-15). Validated pocket 64.0 x 89.0 via `free_clear_x/y` (18-20, 305-306). Pads: `pad_y = lay_h*0.2/0.8`, `pad_x = lay_w*0.5` (fractions of size), rule `>= card_r + 3 from corners` asserted (308-310). Rectangle-with-corner-radius only (`rounded_rect_2d`, 150ff). Mismatch assert between `pat_card_*` and `card_*` (403). |
| `registration_tray.scad` (116), `transfer_stamp.scad` (58), `tolerance_coupon.scad` (98) | (b) in form, frozen in value | Parametric in `card_w/h/r` and the pad rules. Tray is bench-validated *for the 64.0 x 89.0 pocket only* [doc]. |
| `frame_mandrels.scad` (93) | (b) | One block per `frame_rect` (line 1, 90); `is_perimeter` special case (config.scad 259-261). Rectangles only. Not bench-validated (mandrels unvalidated [doc MANUFACTURING.md]). |
| `wire_set_jig.scad` (221), `pin_jig.scad` (40), `carrier.scad` (58), `press_block.scad` (61), `glue_spreader.scad` (83), `transfer_coupon.scad` (172), `detail_formers.scad` (93) | (c) and mostly shelved | Only `wire_set_jig` as frame-only jig and `pin_jig` remain in the kit (cad/index.ts:24-29); the rest are "not used" (cad/index.ts:31-32). Hard-wired nub positions in card fractions (wire_set_jig.scad:71). |
| `cad/build/`, `verify.py`, `tests/` | (a) | Offline CGAL build and 142-probe check, CI manifest of sha256 for prebuilt parts [doc cad/build/README.md]. |

### 1.4 `engine/pcengine/` (804 lines, Python)

| File | Class | Evidence |
|---|---|---|
| `outline.py` (222), `arcs.py` (115), `graph.py` (34) | (a) reference | The algorithm the TS engine ports. Not used by the web app [doc AGENTS.md]. |
| `interpret.py` (166), `hierarchy.py` (117) | (a) | Colour-hierarchy experiment: the only code in the repo that makes cells from colour. Python only; no TS port. |
| `layout.py` (24) | (d) | `"classic"`: "1999-2002 Wizards-era Pokemon-style frame" fractions measured by eye (layout.py:8-9); `WINDOW_MM = (47.0, 36.0)` duplicates the TS constant (layout.py:12). The only franchise reference in code. Candidate for deletion. |
| `api.py` (51), `cli.py` (69) | (b) | HTTP and CLI wrappers; D13 made `api.py` unused. |

### 1.5 Answer to "grep for hard-coded things"

[code grep, this session] `63.5`, `88.9`, `3.175`: only `card.ts:6`, `scad.ts:5` (comment), `config.scad:13-15`,
`pattern_data.scad`, guide/kit texts via `CARD`. `47`/`36`: `outline.ts:10`, `demo.ts:19`,
`layout.py:12`, `cad/pattern_data.scad`, UI text (`index.html:32`, `main.ts:22`). `64.0`/`89.0`:
`config.scad` comments and `free_clear_*`. "Poke": product name in 9 places plus
`layout.py:7`; no character names, no art. Rule 5 is honoured in code [code].

## 2. Assumptions to abstract, and what replaces them

| Assumption (where) | Replacement |
|---|---|
| Piece is a 2.5 x 3.5 in rounded rectangle (card.ts:6, config.scad:13-15) | **Piece profile** `outline`: `rect{w,h,r}` first; later `polygon`, `circle`, `ellipse` |
| Art region is a rectangle `window_mm` (graph.ts:13, gate.ts:80, review.ts:100, scad.ts:277) | `region`: bounding size plus optional clip polygon in mm, in the piece profile |
| Exactly three frame wires: outer flush with edge, middle at 3.861, window (card.ts:20-22, scad.ts:262-266, kit.ts:246-255, guide.ts:52-59) | Piece profile `borders: [{role, shape, offset_from, wire?}]`, 0..n, any role names; card preset lists the three |
| Wire 0.28 x 1.0 flat aluminium (card.ts:7, guide.ts:39) | **Process profile** `wire{thickness, height, material}` |
| Assumed limits: cell 3 mm2, width 1.1, land 0.30/0.45, bend 0.8, tweezers 5 mm (outline.ts:11-14, review.ts:10-18, gate.ts:15-25) | Process profile `limits{value, evidence, frozen}` each; one file [doc MANUFACTURING.md already plans this] |
| Printer/nozzle/layer/perimeters (guide.ts:23-38, config.scad printer block) | Process profile `printer{nozzle, layer, bed}` |
| Fill medium: not modelled (MANUFACTURING.md) | Process profile `fill{medium, min_cell, notes}` default "unspecified", evidence "not validated" |
| Tray pocket 64.0 x 89.0, pads at 0.2/0.8/0.5 fractions, `>= card_r+3` (config.scad:305-310) | `registration{scheme:"3-2-1 rect", clearance, pads}` per piece; the card preset **pins** the validated numbers (frozen) |
| Workflow text: stamp, tray, glue, tacky (guide.ts, kit.ts:325-345) | Process profile `workflow: "stamp-and-place"` selects a text bundle; the bundle names the evidence level per step |
| Detail default 0.4 mm2, slider (outline.ts:12) | **Style profile** `detail{default, min, max}` |
| Styling pass `STYLE_SMOOTH`, `set_style` op (outline.ts:40, graph.ts:34) | Style profile `smoothing{preset or numbers}`; op stays |
| Cell tints, card background `#e9dcc3`, frame stroke `#8a6508` (card.ts:21-26) | Style profile `palette`, `substrate_colour` |
| Crop locked to 47:36 (main.ts:23,49) | Aspect comes from `region`; "any shape" crop already exists (crop.ts) |
| File ext `.pokecloisonne.json`, format `pokecloisonne-project/0.3` (session.ts:7, main.ts:458) | `studio-project/1.0`, extension tied to product name (see section 5) |
| Original-art-only rule (AGENTS.md rule 5) | Unchanged; applies to presets, sample patterns and screenshots |

Profile contents, as data (illustrative, not final):

```jsonc
// piece profile
{ "id": "card-2.5x3.5", "outline": {"kind":"rect","w":63.5,"h":88.9,"r":3.175},
  "region": {"x":8.25,"y":8.0,"w":47,"h":36},
  "borders": [ {"role":"outer","inset":0.14,"corner":"follow"},
               {"role":"middle","inset":3.861},
               {"role":"window","rect":"region"} ],
  "registration": {"scheme":"datum-3-2-1","pocket":[64.0,89.0],"frozen":true,"evidence":"bench"} }
// process profile
{ "id":"alu-flat-0.28x1.0-fdm0.4", "wire":{"thickness":0.28,"height":1.0},
  "limits": { "min_cell_mm2": {"v":3.0,"evidence":"assumed"}, "slot_clear": {"v":0.25,"evidence":"bench","frozen":true} },
  "printer":{"nozzle":0.4,"layer":0.15}, "workflow":"stamp-and-place", "fill":{"medium":"unspecified"} }
// style profile
{ "id":"default", "detail":{"default":0.4}, "smoothing":"standard", "palette":{} }
```

## 3. Target architecture

### 3.1 Layering (opinion, built on the structure that exists)

```
profiles/            piece, process, style: JSON + evidence levels (data, versioned)
sources/             picture/SVG -> candidate ink masks         (new: classical + AI producers)
engine/              ink -> design graph                        (unchanged; takes region size)
core/                ops, replay, checks, review, gate           (reads profiles, no CARD import)
manufacture/         pattern_data, kit text, sheets, guides      (profile-driven; workflow bundles)
cad/                 .scad + parts.json; pieces select by defines
ui/                  shell + steps: source -> candidates -> edit -> review -> kit
```

Today `core/` mixes piece geometry, process limits and kit text; the split above moves
`CARD` and the three literals tables (`LIMITS`, `GATE`, `SCAD_DEFAULTS`) into `profiles/`
and passes a `Context {piece, process, style}` explicitly. Cheapest first step: make
`card.ts` export `CARD_PRESET` and have functions take a `piece` argument that defaults to it
(about 30 call sites) [est].

### 3.2 Data model and schema

| Artefact | Now | Studio |
|---|---|---|
| Design graph | `design-graph/0.3`, in memory, `window_mm` (graph.ts:13) | `0.4`: `window_mm` becomes `region:{size_mm, clip?}`; everything else unchanged. In-memory only, so no migration beyond code |
| Project file | `pokecloisonne-project/0.3`: `{name, ink, ops}` | `studio-project/1.0`: `{name, piece_ref, process_ref, style_ref, placement, source, ink, ops}`. `ink` and `ops` identical in meaning (D15 stands). Reader accepts 0.3 and fills the card preset |
| `placement` | implicit: crop.ts `placement()` and `sx/sy` in `cardSvg` (card.ts:15) | explicit `{scale, dx, dy}` mapping art space to piece mm; ops stay in art-space mm, so changing piece size does not invalidate ops [opinion] |
| `source` | not stored (nothing leaves the browser) | provenance only: `{kind:"upload"|"candidate", generator, version, params, seed}`; never the picture (D13) |
| Profiles | constants in code | JSON, embedded in the bundle, copied into the project file by value plus id (so an old project reopens with the numbers it was made with) |

Ink size: working size is `WORK = [940, 720]` = 20 px/mm for 47 x 36 (main.ts:22). The
project reader caps `width*height` at 4e6 (session.ts:46), so at 20 px/mm a region up to
about 100 x 100 mm [calc: sqrt(4e6)/20 = 100 mm per side for a square, so about 100 x 100 mm at 20 px/mm].
Pieces larger than that need a lower px/mm; thresholds in the engine are mostly mm
(outline.ts:44) but stroke width is px-derived (outline.ts:28) [code], so it needs a test at
another scale [opinion].

### 3.3 Where AI candidate generators plug in

The pipeline already has the right seam: **ink mask in, everything else derived** (D15).
`gaps.ts` is already a suggestion engine that returns places, not geometry [code gaps.ts].
Three possible plug points, in order of preference:

| Plug point | Output | Fit with decisions | Verdict |
|---|---|---|---|
| **A. Ink producer** | `Candidate{ink, source, note}` | Perfect: D15 untouched; ink then passes the existing quality/cell derivation; the user picks one and edits as today | **Primary** |
| **B. Op suggester** | `Op[]` with provenance (e.g. "close this gap", "merge these cells", "drop this free stroke") | Good: ops name places in mm (D15); accepted per op or per batch; one Undo; same replay | **Secondary, for refinement** |
| C. Design-graph producer | cells and walls directly | Breaks D3/D15 (walls would not be traced from ink; ops could not name places reliably; ids unstable) | **Do not** |

Candidate generator kinds, by input type [opinion; none tested here]:

| Input | Producer | Runs where |
|---|---|---|
| Clean outline PNG/JPEG/hand-drawn scan | Existing `ingest.ts` (no AI). Optional classical clean-up (illumination flattening) | browser, today |
| SVG | Rasterise (D16, measured 0.016 mm from true centre line) | browser, today |
| Logo / flat colour illustration | Colour-region boundary extraction: the Python `hierarchy.py` idea ported to TS as a candidate that emits ink at region borders. Needs no model [doc INTERPRETATION.md: colour route fell short on real *card scans*; logos are a different, easier case, untested] | browser (port) |
| Illustration or photo | Edge/line-art model, or segmentation then contour. Several candidates at different abstraction levels | browser (ONNX/WebGPU) or local helper |
| Any | "Simplify to N regions" is *not* a generator: the detail slider already does this on the cell tree and is the core feature [doc, owner] | existing |

Candidate UX (consistent with owner feedback): up to 3-4 thumbnails of candidate ink in a
strip; nothing auto-selected beyond a default; each candidate opens in the same editor; the
detail slider acts on whichever is chosen; checks stay off until asked [owner feedback].
Metric: "fewer edits from very close to ready" is measurable from the op log alone
(`ops.length` after accepting a candidate until export) with no telemetry, so D13 holds
[opinion]; the owner can compare candidates by hand-counted edits.

### 3.4 Running AI and D13

| Option | Images leave browser? | Breaks D13 / rule 6? | Notes |
|---|---|---|---|
| In-browser WASM/WebGPU inference (e.g. ONNX Runtime Web or similar) with weights as static files | No | **No**, provided weights are fetched like the 9.6 MB openscad wasm is today (cad/index.ts:2-3) | Weights download is not an upload. Size and phone support unknown; the same caveat as CGAL on a phone ("untested" [doc ARCHITECTURE.md]). Need a worker, lazy load, explicit consent to download. Static-asset per-file limits and weight licences need checking [recalled: Cloudflare Workers static assets have a per-file size cap; verify] |
| Opt-in local helper (the Python `pcengine` plus models on the user's machine, app talks to `localhost`) | No, stays on the machine | **Bends rule 6** ("no server dependency in the outline workflow") only if required; acceptable if strictly optional and the app works without it | Needs an install; browsers restrict HTTPS-to-localhost in some cases [recalled; verify]. Best for heavy models and for research |
| Hosted model API (any cloud inference) | **Yes** | **Breaks D13** (uploads) and rule 6 | If ever wanted, needs an explicit owner reversal of D13, a consent screen per use, and a statement that the picture leaves the device. I recommend against it (opinion) |

Also revisited, flagged: **D11** (colour interpretation and segmentation models taken off the
roadmap): this proposal puts AI *back* as an optional front end, which the owner has now
reopened; the compatible reading of D11's "nothing may depend on it" is that the outline route
works with the generators absent. **D14 / rule 9** ("do not compensate for poor input"):
a photo-to-line-art producer is a deliberate exception for inputs that are not outlines; keep
D14 by running the quality gate on the *produced ink* (stroke width, closed cells, resolution of
the working raster) and by labelling candidates "generated, review carefully", not by repairing
a bad outline.

### 3.5 The Python engine

Keep as reference and research harness (rule 2 stands). Roles in Studio: (1) golden outputs for
TS regression; (2) place to prototype candidate generators against the owner's local images
before porting to ONNX/TS; (3) optional local helper. Delete `layout.py` "classic"
(brand-specific, unused by the web app) [opinion]. Do not deploy; do not add Pyodide (not tested
[doc]).

### 3.6 Fixtures and what stays frozen

- Frozen, unchanged: tray pocket 64.0 x 89.0, three datum pads, `slot_clear = 0.25`
  (AGENTS.md rule 7; config.scad:13-20, 305-306). They become the `card-2.5x3.5` preset's pinned
  values (`frozen:true, evidence:"bench"`).
- New piece sizes are **new fixtures with no bench evidence**. The `.scad` files are already
  parametric in `card_w/h/r` and the pad rules (config.scad:305-310), and `parts.json` + the
  worker already pass `defines` (cad/index.ts:81), so a rectangular piece of another size can be
  built by define override. It must be labelled "assumed, unvalidated" in kit text and the
  tray shipped with the coupon first (V1 tolerance coupon logic).
- Prebuilt parts in `web/public/fixtures/` are card-sized and hashed in CI
  [doc cad/build/README.md]; Studio pieces need in-browser build (CGAL measured 31 s for
  the card kit, 0.75 s Manifold [doc ARCHITECTURE.md]) or a per-profile prebuilt set.
- Non-rectangular pieces (round pendant, shield) need a new registration scheme: the current
  scheme is two pads on a long straight edge and one on a short one (config.scad:304-310) and
  mandrels are rectangles (frame_mandrels.scad:1-31). Scope this out of the first Studio
  (opinion). Also note D29: pattern-specific formers are shelved, so arbitrary border shapes
  must be hand-bent against the stamped line unless the owner brings evidence.
- D26-D31 hold across presets: the profile selects the stamp-and-place workflow; no interior
  jig, wire budget or tiers is reintroduced by any proposal here, and sharp folds stay unflagged.

### 3.7 Branding and repository

Options: (1) **same repo, Studio shell, PokeCloisonne as a preset** (recommended);
(2) new repo for Studio, copy code; (3) monorepo packages (`engine`, `core`, `cad`, `app`).
Opinion: (1) now, with internal module boundaries per 3.1; split into packages only when a
second app (CLI, helper) needs the engine. A copy (2) would fork bench-validated outputs
(`scad.ts`, `sheet.ts`, `guide.ts`) and lose the 1279 test lines [measured] as one source of truth.
Name: "PokeCloisonne" embeds a franchise-derived word. For a public general platform that is an
IP/brand exposure and conflicts in spirit with rule 5 [opinion; not legal advice]. Suggest the
owner choose the Studio name before any public launch; keep the current domain
(`web/wrangler.jsonc:7`) for the card preset until then. Keep the `pokecloisonne-project/0.3`
reader permanently so existing projects open.

## 4. How much of the code survives [est]

Method: classify each file's lines by the tables above, counting card-coupled lines
(CARD references, three-frame logic, card text) as "parameterise" and whole files whose purpose is
the card model as "rewrite". Accuracy: about +/- 10 percentage points.

| Bucket | Lines (non-test) | Share of 3,836 TS lines in `web/src` | What |
|---|---|---|---|
| Survives unchanged | ~2,700 | ~70 % | all of `engine/` except 2 constants; `graph.ts`, `checks.ts`, `crop.ts`; generic parts of `scad.ts`, `sheet.ts`, `kit.ts`; `cad/` runner; ~330 lines of `main.ts` |
| Survives with parameterisation | ~950 | ~25 % | `session.ts`, `review.ts`, `gate.ts`, rest of `scad.ts`/`kit.ts`/`sheet.ts`; all of `guide.ts` text; card-coupled `main.ts` lines; `outline.ts`/`ingest.ts` constants |
| Must be rewritten | ~150-250 | ~5 % | `card.ts` (replaced by a piece renderer driven by borders), the crop/preview UI around the card shape, `main.ts` structure if split |
| New | ~1,500-2,500 | n/a | profile loader and schema, candidate pipeline and strip UI, AI runtime wrapper, migration, tests |
| `cad/*.scad` (1,541) | ~600 survive as-is for the card preset (config, tray, stamp, coupon, mandrels); shelved parts ~700 not in the kit | | new fixtures for other pieces: new geometry, frozen values untouched |
| `engine/pcengine` (804) | all kept as reference; `layout.py` (24) deleted | | |
| Tests (1,279) | ~85 % reusable; `guide.test.ts` and `scad.test.ts` import `CARD` and need a preset argument | | |

The "new" range is the largest uncertainty; the AI runtime wrapper dominates it and depends on
model choice [opinion].

## 5. Risks and sequencing

### 5.1 Must be true before Studio starts

1. **A7 done**: the owner builds a complete card with the stamp-and-place kit (ROADMAP A7;
   AGENTS.md "do not start new workflows before it"). Studio changes no workflow *if* the
   first step is a behaviour-neutral refactor; I still recommend the owner approves that
   explicitly, because it touches the files that produce kit text (opinion).
2. Owner answers on: piece scope (rectangles only first?), audience (Q4), licence (Q5), and
   model licences if AI weights are shipped.
3. A second, real piece the owner wants to build, with its blank size. Without one the profile
   abstraction is speculative (opinion).
4. Process profile consolidation (MANUFACTURING.md "One process profile (planned)") because
   duplicated constants already exist (outline.ts:11 vs review.ts:11).

### 5.2 Risks

| Risk | Label | Mitigation |
|---|---|---|
| Premature abstraction from a single physical data point | opinion | Ship only `rect` pieces; profiles are data; add shapes when a second blank is built |
| Unvalidated fixtures for new sizes look as trustworthy as the validated tray | doc/opinion | Evidence tag per fixture in the kit; coupon first; `frozen`/`bench` flags in the profile |
| AI candidates add noise, raising edits rather than lowering them | opinion | Measure by op count per accepted candidate; keep AI off by default and clearly labelled |
| Browser model size/speed on phones and tablets | not tested | Lazy load, consent, fall back to classical front end |
| D13/D14/D11 drift via a hosted model "just for photos" | decision | Treat any hosted inference as an explicit owner decision |
| Brand/IP exposure of "Poke" in a public general product | opinion | Rename decision before public launch; keep rule 5 |
| Window assumed rectangular in 5 places (gate.ts:80, review.ts:100, scad.ts:277, sheet.ts:187, card.ts) | code | Introduce `region` with clip before any non-rect piece |
| Owner feedback: quiet checks, maker language, slider is core | owner | Keep these as non-negotiable UI constraints in the Studio shell |

### 5.3 Suggested order

| Step | After | Content | New behaviour? |
|---|---|---|---|
| S0 | now | Write profile schemas; keep as docs only | no |
| S1 | owner OK | Extract `CARD`, `LIMITS`, `GATE`, `SCAD_DEFAULTS` into a card preset; functions take a context; tests green and kit output byte-identical to today's | no (refactor) |
| A7 | | Owner's physical build | |
| S2 | A7 | `studio-project/1.0` with migration; piece/process/style selectors; rect pieces with `borders` | piece sizes |
| S3 | S2 | Candidate strip with classical producers (logo/flat-colour port of the colour route) | yes |
| S4 | S3 | In-browser AI producer; op-suggest for gaps and merges | yes |
| S5 | evidence | Non-rect pieces and new registration | yes, needs bench |

## Top recommendations

1. Treat Studio as the same repo and app; make PokeCloisonne the first preset (piece + process + style profiles as versioned JSON with an evidence level per number).
2. First step, once the owner agrees: a behaviour-neutral refactor that moves `CARD`, `LIMITS`, `GATE`, `SCAD_DEFAULTS` into a card preset and passes a context; require byte-identical kit output.
3. Introduce `region` (size plus optional clip) in design graph 0.4 and an explicit `placement` in the project file; keep `ink` plus `ops` unchanged (D15).
4. AI as ink-mask and op-batch producers only; never as design-graph producers; candidates shown as a strip, never auto-applied.
5. Run AI in the browser with lazily loaded static weights; a local helper only as an optional extra; no hosted inference without an explicit D13 reversal.
6. Freeze the validated tray values in the card preset; new piece sizes ship with an "unvalidated" label and the coupon first; rectangles only until a second blank is physically built.
7. Decide the product name before any public launch; delete `engine/pcengine/layout.py`'s brand-specific layout.

## Questions for the owner

1. Which real second piece (size, shape, blank source) do you want to build first? Rectangles only?
2. Do you accept a behaviour-neutral refactor (S1) before A7, or wait until after?
3. Is photo and colour-illustration input worth reopening D11 for, and is "generated, review carefully" an acceptable label under D14?
4. Is an optional local helper acceptable, or must the product stay a pure static site?
5. Will you accept shipping AI model weights as static downloads (size, licence), and what size is tolerable on a phone?
6. Keep the "PokeCloisonne" name and domain for Studio, or choose a new name?
7. Are the three frame wires part of every piece, or optional per piece?
