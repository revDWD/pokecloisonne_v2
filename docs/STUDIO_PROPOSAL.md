# Cloisonné Studio: product vision and technical architecture proposal

2026-12-05. **Owner's response, same day (`DECISIONS.md` DCT1 to DCT7):** the platform becomes a
**separate product and deployment, "David's Cloisonne Tool"**, not a preset of PokeCloisonne;
the first piece is 12 x 12 in on copper; enamel and modern fills are both in scope; D11 is
reopened for the new product; D13 awaits a comparison of in-browser and server-side inference.
Sections 1, 3, 8 and 9 below are superseded where they say otherwise.

**Proposal only: nothing here is built, and no decision in `DECISIONS.md` is changed
by this document.** It synthesises six independent investigations, each written by a separate
agent without seeing the others:

| Report | Question |
|---|---|
| [research/studio_architecture.md](research/studio_architecture.md) | What generalises, what is card- or brand-specific, target architecture |
| [research/studio_generation.md](research/studio_generation.md) | How any artwork becomes candidate patterns |
| [research/studio_style.md](research/studio_style.md) | A style engine for manufacturable cloisonné |
| [research/studio_manufacturing.md](research/studio_manufacturing.md) | What generalising does to tooling, rules and evidence |
| [research/studio_tools.md](research/studio_tools.md) | Freely available models and libraries: licences, sizes, browser support |
| [research/studio_ux.md](research/studio_ux.md) | Screens, gestures, control and trust |

Evidence labels follow AGENTS.md rule 4. **Bench** = the owner's physical tests; **code** = read
in this repository; **measured** = software measurement recorded in the repo; **sourced** = a web
source cited in the research report (most licence and size facts came from search summaries and
model cards, not primary licence files: verify before shipping anything); **opinion** = judgement.

---

## 1. The answer in one page

**Should PokeCloisonne become Cloisonné Studio? Yes, but as the same product, made general by
data and not by rewriting it.** Make the trading card the first preset of a general platform,
reached through a few profiles. Do not fork the code or start a new codebase.

Why yes:

- **The code is already mostly general.** The engine works in millimetres on an ink mask whose
  scale is a field, not a constant. The card-specific model is one 29-line file (`core/card.ts`)
  and a few literal tables. The Pokémon-specific surface is almost entirely strings: the title,
  the project file extension, "Made with PokeCloisonne" and one comment in the Python
  `layout.py` (code). Estimated survival of the TypeScript: about 70 % unchanged, 25 %
  parameterised and 5 % rewritten, plus about 1,500 to 2,500 new lines (opinion, ±10 points;
  architecture report section 4).
- **What the bench validated is the workflow, not the card.** It validated an editor with
  human review, stamp-and-place assembly, registration, build sheets and guidance. None of
  these depends on Pokémon artwork.
- **The architecture already has the right seam for AI.** "The ink is the source of truth"
  (D15) means any generator that produces an ink mask feeds the existing engine, detail
  slider, editor, review and kit unchanged. AI can be added in front of the product without
  touching the parts that are validated.

Why carefully:

- **The evidence is narrow.** Everything physical was validated on one blank (63.5 x 88.9 mm
  wood), one wire (0.28 x 1.0 mm aluminium on edge), one workflow and one printer class. Of
  about 15 numeric limits, only the tray pocket, `slot_clear` and the measured wire and blank
  sizes have bench evidence; every limit in `review.ts` and `gate.ts` is assumed (code,
  manufacturing report section 3). A second size or shape multiplies the cases without adding
  evidence.
- **The roadmap says no new workflows before the first complete physical build (A7).** This
  proposal respects that. Its first build step is a refactor that changes no behaviour, and
  Studio features start after A7.
- **The colour experiment is a warning.** Automatic interpretation of real colour artwork gave
  "a usable starting point, not a good pattern" (`INTERPRETATION.md` B). Photographs will be
  harder. AI earns its place by giving **better starting points and better selections**, not
  by automating the pattern.

The vision in one sentence: **Studio hands the maker a few honest starting points, in a style
they chose, and then gets out of the way. The editor, the review and the kit, all already
validated, do the rest.**

---

## 2. What generalises immediately (reuse map)

| System | Today | In Studio | Change needed |
|---|---|---|---|
| Outline engine (`engine/ingest, outline, arcs, raster, gaps, smooth`) | Card window 47 x 36 mm | The engine for every input | `WINDOW_MM` becomes the piece's art region; test stroke width at other px/mm (code `outline.ts:10,28`) |
| Design graph, op log, replay, undo (`core/graph.ts`, `session.ts`) | `design-graph/0.3`, `pokecloisonne-project/0.3` | Same contract | `window_mm` becomes `region`; add `placement`, `piece`, `process`, `style` and `source` refs; keep a permanent reader for 0.3 files |
| Detail slider, tap-to-toggle, draw wire, merge, colour | Core features (owner) | Unchanged, on every candidate | None |
| Manufacturability review (`checks.ts`, `review.ts`) | Limits as literals, all assumed | Same checks reading a process profile | Limits move into the profile with evidence labels. Crossing and dangling-wire checks transfer unchanged (geometry) |
| Tooling gate (`gate.ts`) | Groove-land checks for the jig | Kept for frame jigs; a new stamp ridge-gap rule | Groove land no longer matters for interior art (D27). Stamp ridge gap is unmeasured |
| Fixtures (`cad/*.scad`, `web/src/cad/` worker) | Card-sized; parametric in `card_w/h/r` | The card preset stays frozen; other rectangles through a **separate** parameterised tray and stamp | Never edit the validated card geometry (rule 7). CI diffs the card output against today's build |
| Build sheet, guides, kit (`sheet.ts`, `guide.ts`, `kit.ts`, `scad.ts`) | Card text and three frame wires | The same documents, driven by profiles | Every "bench-tested" sentence is generated from the profile's evidence field (today hard-coded at `sheet.ts:271`) |
| Crop (`crop.ts`) | Window shape locked, or any shape | Aspect taken from the piece's region | Small |
| Python engine (`engine/pcengine`) | Reference implementation and colour experiment | Reference, golden outputs, place to prototype generators, optional local helper | Remove the brand-specific `layout.py` layout |

---

## 3. Assumptions to abstract: three profiles

Every card- or Pokémon-specific assumption maps to one of three versioned JSON profiles. **Every
number carries an evidence level and a `frozen` flag.** This is the "one process profile"
that `MANUFACTURING.md` already plans, extended to the piece and the style.

| Profile | Holds | Card preset (frozen where bench-validated) |
|---|---|---|
| **Piece** | outline (`rect{w,h,r}` first; later `circle`, `polygon`), art region (size plus optional clip polygon), border wires (0 to n, each with a role and an inset), registration scheme | 63.5 x 88.9, r 3.175; 47 x 36 window; outer, middle (3.861) and window frames; tray pocket 64.0 x 89.0 with three datum pads (bench, frozen) |
| **Process** | wire (material, thickness, height), limits (min cell, width, bend radius, tweezers, stamp ridge gap…), printer (nozzle, layer, bed), workflow (`stamp-and-place`, which selects a text bundle), fill (medium, default "unspecified, not validated") | aluminium 0.28 x 1.0 (measured); `slot_clear` 0.25 (bench, frozen); every review limit **assumed** |
| **Style** | detail default, wall transforms (smoothing, corners, curve fitting, continuity), cell policy, generators, palette | today's default plus the existing styling pass as profile number one |

Further abstractions: the art region must allow non-rectangular clips. The rectangle is
assumed in `gate.ts:80`, `review.ts:100`, `scad.ts:277`, `sheet.ts:187` and `card.ts` (code).
The project file stores an explicit `placement` (art mm to piece mm), so ops stay in art-space
millimetres and survive a change of piece size. Projects copy profiles by value as well as
by id, so an old project reopens with the numbers it was made with.

**Brand.** "PokeCloisonne" contains a franchise-derived word. For a public, general platform
that is a brand and IP exposure, and it conflicts in spirit with rule 5 (opinion, not legal
advice). Choose the Studio name before any public launch. Keep the current site for the card
preset until then.

---

## 4. Target architecture

```
profiles/     piece, process, style: versioned JSON, evidence per number          (new, data)
sources/      file -> triage -> candidate generators -> Candidate{ink, label, source}  (new)
                 classical (TypeScript, no download)  |  models (Worker, lazy, opt-in)
engine/       ink -> cells, walls, merge levels                                     (unchanged)
core/         ops, replay, checks, review, gate: read profiles, no CARD import      (parameterised)
style/        wall transforms (view over ink) and generators (emit ink)             (from smooth.ts)
manufacture/  pattern_data.scad, build sheet, guides, kit text bundles              (parameterised)
cad/          .scad + parts.json; card preset frozen; parameterised piece tooling   (extended)
ui/           piece -> art -> triage -> candidates -> editor -> review -> kit       (front half new)
```

### 4.1 Where AI plugs in (all three investigations agreed independently)

| Plug point | Output | Verdict |
|---|---|---|
| **A. Ink producer** | `Candidate{ink, label, params, source}`; the user picks one and it becomes the base ink | **Primary.** D15 untouched; the slider, edits, review and kit work unchanged |
| **B. Op suggester / region patch** | `ai_patch{region, ink_delta, source, label}`, or a batch of ordinary ops ("close these gaps") | **Secondary**, for refinement. One undo step. The *result* is stored, so a project reopens offline without the model and is unaffected when models change |
| C. Design-graph producer | Cells and walls directly | **No.** It breaks D3 and D15: walls would not be traced from ink, and ops could not name places reliably |

Contract (opinion): `Generator = (image, params, signal) => Promise<{ink, label, params}>`,
run in a Web Worker. A **candidate stack** keeps every base ink with its own op log, so
switching back costs nothing and no work is lost.

### 4.2 Where AI runs: keep D13

| Option | Picture leaves the browser? | Verdict |
|---|---|---|
| In-browser WASM/WebGPU with weights downloaded like today's 9.6 MB OpenSCAD wasm | No | **Use this.** Opt-in per model, size shown before download, cached. Self-host the weights on the site's own origin. Cloudflare static assets allow **25 MiB per file** (sourced), so larger models must be split into parts |
| Opt-in local helper (Python on the user's own machine) | Leaves the tab, not the machine | Only if in-browser quality proves insufficient after measurement. Never required |
| Hosted inference API | Yes | **Breaks D13.** Would need an explicit reversal. Not proposed |

WebGPU now ships in Chrome/Edge, Safari 26 and Firefox (Windows; macOS on Apple silicon);
Linux, Android and Intel Macs have gaps (sourced, web.dev, Nov 2025). Treat WebGPU as an
enhancement with a WASM fallback. Model features are desktop-first; classical candidates work
everywhere.

---

## 5. Candidate pattern generation

Principle: **every generator ends in an ink mask.** Lines map to ink by thresholding and
thinning. Regions (a label map) map to ink as their boundaries, stroked to the line width the
engine expects. After that, nothing downstream knows where the ink came from.

| Input | Route | Model? | What the maker still decides |
|---|---|---|---|
| Clean line art, PNG/JPEG | Today's route. **Skips the gallery entirely** | No | Lines to drop, gaps to close |
| Scanned or photographed hand drawing | One illumination-flattening step, then threshold. A warning, not a repair suite (D14) | No | Ink amount (live preview), crop, corners |
| Logo | Outline route, or "filled shape = cell, edge = wall", with k = number of colours | No | Which colours are cells; features below wire scale |
| Flat-colour illustration | Colour regions (k-means in Lab, clean-up of small components), boundaries become ink | No | Colour count, background |
| SVG | Rasterise as today (measured 0.016 mm accuracy, D16), plus a stroke-or-fill reading of the paths | No | Stroke vs fill (two-way toggle) |
| Photograph | **Never one-shot.** The maker selects the subject (click or box), the subject is stylised (colour regions or a line-art model), the background is collapsed to 1 to 3 cells or dropped | Yes for selection and line art | Subject, how much background, whether the likeness is acceptable |

**Candidates differ in kind, not by seed.** The axes are representation (lines vs shapes),
scope (subject only / scene / subject plus a few background cells) and strategy (colour, edge,
segmenter). **Detail is not an axis**: the slider already covers it, and every candidate keeps
its slider. Show 3 or 4 candidates, each with a filled preview, a plain label ("Colour shapes,
22 cells") and facts the engine computes. **No quality score** (rule 4, D10). Log locally which
candidate was chosen and how many edits it took to reach "ready". That gives the owner's
progress measure a number and, later, the only honest way to rank candidates.

**Model shortlist** (tools report; licences to be verified against primary files):

| Use | Tool | Licence (code / weights) | Browser |
|---|---|---|---|
| Classical candidates | Plain TypeScript on `raster.ts` (k-means, region merge, distance transform, superpixel ports) | ours | yes, no download |
| Geometry for checks and styles | Clipper2 (offsets, booleans), fit-curve / Paper.js simplify | Boost / MIT (unverified) | yes |
| Click-to-select | **SlimSAM-77** via transformers.js; MobileSAM / EfficientSAM as alternatives | Apache-2.0 (sourced) | yes, WebGPU or WASM; latency not yet measured |
| Photo or shaded art to line art | TEED / PiDiNet (tiny), Informative Drawings (about 17 MB) | code permissive; **training-data terms unclear** | yes (ONNX) |
| Describe and locate (later) | Florence-2 base, quantised | MIT (sourced) | yes, experimental |
| Depth layers (later) | Depth Anything V2 **Small only** | Apache-2.0; Base and larger are **non-commercial** | yes |

**Excluded:** RMBG-1.4/2.0 and Depth Anything V2 Base/Large (non-commercial weights); FastSAM,
YOLO-World and other Ultralytics models (AGPL); potrace and all its ports (GPL, and not
needed); Grounding DINO 1.5/1.6 (hosted API only); FLUX dev (non-commercial); diffusion or
ControlNet "redraw" (server and GPU, so it breaks D13). Keep a `THIRD_PARTY` register with the
model id and revision for every weight file shipped.

What the colour experiment predicts for photos (generation report section 6):

- Same-colour boundaries, lost small features and background clutter will all be worse.
- Fully automatic subject finding found the subject on 2 of 5 cards (measured, `INTERPRETATION.md`
  B4), so **selection is always confirmed by the maker**.
- The realistic win is a better starting silhouette, not automation.

---

## 6. The style engine

**A style is a profile of numbers and switches plus one strength value (0 to 1). It is
deterministic geometry in the browser, not a generative model.** The existing styling pass
(`STYLE_SMOOTH`, op `set_style {on}`) is already a profile of four numbers. It becomes profile
number one, and the op generalises to `set_style {style, strength}`.

Styles split into two classes, handled differently:

| Class | What it does | Where | Op | Slider |
|---|---|---|---|---|
| **M: moves wire** | Smoothing, corner policy (keep / round / angular), curve fitting (polyline, arcs, Béziers), tangent continuity through junctions, cell policy (convexity, starting detail) | After the engine, a view over the walls. The ink is untouched | `set_style {style, strength}`; undo and re-apply are free; user edits always survive | Stays instant |
| **G: adds wire** | Border motifs, background filler fields, a "bold outline" band, symmetry | Paints into the ink (D15) | One undoable op that **stores the painted result**, with params and seed kept for the record | Rebuilds the merge tree once on apply (about 0.4 s) |

The style report's "seeded expansion at replay" and the UX report's "store the result" disagree
about class G. **This proposal takes "store the result"**: it matches D15 (the ink is the
truth), reopens offline and survives version changes.

What each named style means for flat, fixed-width wire (fit from the style report; all
opinion, sourced where the report cites):

| Style | Wire signature | Fit | Class |
|---|---|---|---|
| Minimalist | Few long wires, large cells, long radii, arc snapping | Excellent | M |
| Art Nouveau | Whiplash curves, tangent-continuous chains, organic frames | Excellent: it is how wire wants to bend | M (frames G) |
| Japanese-inspired (*shippō*) | Sparse, long, graceful wire; colour does the work | Good for the sparse-wire half; gradient fills depend on the medium | M |
| Faceted / stained glass | Straight segments, near-convex cells, every cell closed, sharp corners | Good and cheap, because sharp folds are easy (D30). Heavy lead lines cannot be imitated by wire weight | M (band: G) |
| Cartoon / bold outline | Clean rounded curves; the heavy outline needs a narrow filled **band cell** about 1.3 mm wide | Curves good; the band needs a bench trial | M + G |
| Traditional Chinese (*jingtailan*) | Scroll and cloud motifs, ruyi borders, wire fields filling the background | Good for borders and background; poor for dense all-over scroll at 47 x 36 mm | G |
| Art Deco, Islamic geometric, mosaic, knotwork | Symmetry, snapped angles, repeat units | Later. These are pattern generators more than restyles | G |

Each style is described to the maker by **measured statistics**: curvature histogram, corner
count, cell solidity, symmetry, wire count. "61 to 38 wires, tight curls 9 to 2" is a fact;
"80 % Art Nouveau" would not be. Styles may raise review floors but never lower them, never
silence crossing checks, and **never treat sharp folds as defects** (D30).

**Fix the existing pass before adding styles** (style report section 6; code):

1. The fill preview does not follow moved wires.
2. Closed shapes under about 20 mm perimeter are skipped.
3. There is no tangent continuity at chain level: walls are smoothed one by one with their
   junction ends pinned.
4. There is a hard 0.8 mm shift clamp.
5. The crossing fallback is silent.
6. There is no strength control.

Any strong style looks wrong until the first three are fixed.

**ML restyling (diffusion or ControlNet img2img) is parked.** It needs a GPU server (so it
breaks D13), it carries licence and provenance risk, and it redraws the artist's line. The
honest alternative: let the maker import an outline they restyled elsewhere.

---

## 7. AI assists; the maker decides

The owner's instinct, that AI should propose candidate patterns and not make final ones, is
supported by every investigation and by this repository's own history (V1 and the colour
experiment).

| AI proposes (always as something to accept) | The maker decides (AI never does this on its own) |
|---|---|
| Triage: "this looks like a photo", with a recommended route and an override | Which piece, which input route, which candidate |
| 3 or 4 starting points that differ in kind | What the subject is (click or box, always confirmed) |
| Style previews at a few strengths, before and after | Which style and how strong; whether to apply it at all |
| "Redo this area": 3 options for a boxed region, everything outside frozen | Accepting or discarding each option |
| Gap closes and clean-ups as a batch of ordinary ops | Every line kept or removed: tap-to-toggle and the slider stay the core |
| Facts: wire count, length, cells, checks found (on request) | Whether the pattern is ready; whether a warning matters |

Hard rules for every AI feature (UX report section 3.3; opinion, drawn from D13, D26 to D31 and
the owner's feedback):

- No background "improve".
- Never touch protected cells ("Keep as is"), pinned lines, colours the maker set, or anything
  outside the stated region.
- Never add uninvited warnings; never warn about folds, budgets or tiers.
- Never present an uncalibrated score.
- Never upload.
- Never change the piece, wire or border rules.
- AI ops enter the log only when accepted; one Undo reverts each.
- A quiet provenance toggle shows each line's origin: drawn, suggested or yours.

---

## 8. Manufacturing implications

**Studio v1 scope:** flat **rectangular and rounded-rectangle** pieces that fit one printer
bed, with the **same wire**, a **wood or MDF** blank, the **wire layer only** (fill not
modelled) and the same **stamp-and-place** workflow. Other cases:

| Case | What Studio offers |
|---|---|
| Round or irregular pieces | Pattern and build sheet; tooling marked experimental. They need a new rotation datum (for example a D-flat) with no bench evidence |
| Other metals and gauges | Held until coupons and a fold test exist. "Sharp folds are easy" is bench evidence for 0.28 x 1.0 aluminium only |
| Resin fill | Mentioned as a note, never as a rule. No depth model exists |
| **Kiln enamel** | **A different product.** Firing at about 790 °C rules out aluminium wire and wood (sourced) |
| Large pieces | A paper pattern at 100 % first, tiled stamps later. A single tray fits blanks up to about 235 x 195 mm on a 250 x 210 bed (calculated, not built) |

Tooling:

- Leave `registration_tray.scad` and the card values alone.
- Add a separate parameterised tray and stamp. The `.scad` files already take `card_w/h/r`,
  and the worker passes `defines` (code).
- Diff the card output against today's build in CI.
- Pads and notches are fixed in millimetres, so small pieces will trip asserts. This has not
  been run.

Rules:

- Add a **stamp ridge-gap rule** and a **stamp coupon** (ridges at 0.8 to 3.0 mm spacing).
  Today's gate checks groove land, which no longer applies to interior art.
- Every validation sentence on the sheet and in the guide comes from the profile, so an
  unvalidated piece can never print "bench-tested".

The first non-card piece should be about **100 x 100 mm on MDF or wood, with only the size
changed**. A minimum bench plan (manufacturing report section 5):

- **Make:** five blanks measured; a new tray and stamp; a stamp coupon.
- **Measure:** registration repeatability over 5 stamps; the smallest readable ridge gap;
  tweezers threshold, folds and frame fit.
- **Go/no-go:** one complete piece built from generated files with no hand changes.

---

## 9. Roadmap: reuse first, AI last

Each phase is judged by the owner's question: does it reduce the work needed to build a real
piece? Each phase ends in something the owner can look at or build.

| Phase | Delivers | New AI? | Gate before it starts |
|---|---|---|---|
| **0. Decide** (now) | Owner answers section 10. Optional and cheap: the style report's **S0 image sheet**, today's styling pass at 3 strengths plus "faceted" and "arcs" variants on the owner's real outlines, as pictures only, with no UI | No | None |
| **1. Profiles** (refactor, no behaviour change) | Card, process and style profiles as data; `CARD`, `LIMITS`, `GATE` and `SCAD_DEFAULTS` read from them; evidence-driven validation sentences; design graph 0.4 `region`; `studio-project/1.0` with a permanent 0.3 reader. **Acceptance: byte-identical kit output for the card** | No | A7 done, or the owner approves an earlier refactor |
| **2. Second piece** | Piece picker (card, rectangle, custom size); separate parameterised tray and stamp; stamp coupon; ridge-gap rule; bench round on 100 x 100 mm | No | Phase 1 |
| **3. Candidates without models** | Triage; candidate strip and stack; generators for scan flattening, colour regions, logo fill and SVG stroke/fill; `ai_patch` op; local count of edits to ready. Line art keeps today's path | No (classical) | Phase 1 |
| **4. Style engine (moves wire)** | Fix the pass defects (fill follows wire, small loops, chain continuity); `set_style {style, strength}`; 3 or 4 profiles chosen from the S0 sheet; before/after previews; "Keep as is" | No | Phase 0 sheet judged by the owner |
| **5. First model** | Opt-in click-to-select (SlimSAM class), self-hosted weights, size shown, cached. Tested on original art and the owner's local images. Then a line-art model, if the licence checks out | Yes, one at a time | Phase 3 measured; licences verified |
| **6. Styles that add wire, other shapes** | Borders, background filler, band outline (each after a bench trial); round pieces with a new datum; Florence-2 and depth layers only if phase 5 shows a need; local helper only if in-browser quality is measured as insufficient | Maybe | Phase 2 bench evidence |
| Parked | Diffusion/ControlNet restyle, hosted inference, enamel, other metals, resin rules | | New evidence or an explicit decision |

Phases 3 and 4 do not depend on each other and could run in parallel with separate file
ownership. Phases 1 to 4 add **no model and no download**. They deliver most of the value for
logos, flat art, hand drawings and SVG, which the generation and tools reports both expect to
be the bulk of real use (opinion).

---

## 10. Decisions this needs from the owner

The investigations raised over forty questions. These are the ones that change the plan:

1. **Reopen D11?** Models return as optional producers of candidates. The outline route must
   keep working with every model absent. Click-to-select would be the first model.
2. **Downloads under D13.** Are opt-in model downloads of about 15 to 60 MB acceptable,
   self-hosted on the site's own origin (inbound only, no upload)? Is an optional local
   helper ever acceptable?
3. **D14 for photographs.** Does the resolution rule apply to the subject crop, with generated
   candidates labelled "generated, review carefully"? Or are photos out, as in "bring a
   cleaner drawing"?
4. **Inputs that matter first**: your own hand drawings, logos, flat illustrations or
   photographs? This sets the order of phases 3 and 5, and whether any model is needed at all.
5. **The second piece**: what would you actually build next (size, shape, blank source)? Is
   rectangles-only right for v1?
6. **Fill**: resin, paint, cold enamel, or eventually kiln enamel? This decides whether
   background wire fields (traditional Chinese) are a physical need or decoration, and whether
   enamel is a separate product.
7. **Styles**: which two or three to build first (suggested: Minimalist, Art Nouveau-like
   flowing, faceted stained glass)? Should style names carry tradition names or describe the
   wire look? May a style move the artist's line by more than about 1 mm (symmetry, snapping)?
8. **Commercial use and licence** (with Q5): this decides whether non-commercial weights are
   excluded outright (recommended either way) and how GPL OpenSCAD wasm is treated.
9. **Name**: keep "PokeCloisonne" for the card preset and choose a Studio name before any
   public launch?
10. **Timing**: phase 1 before A7 (it changes no behaviour, with byte-identical output as the
    test), or strictly after?

## 11. Risks

| Risk | Mitigation |
|---|---|
| Generalising multiplies unvalidated claims | Evidence per profile number; generated wording; coupons first; rectangles only |
| AI candidates add noise and slow the path that works | Line art skips the gallery; no scores; candidates only for "not an outline yet" |
| Model quality on outline or flat art is unknown (SAM is trained on photos) | Classical candidates first; each model measured on original art before it ships |
| Licence traps in weights | Allowlist plus `THIRD_PARTY` register; Apache/MIT only, verified from primary files |
| Browser and device gaps (WebGPU, memory on phones) | WASM fallback; models desktop-first; classical routes everywhere |
| Frozen card tooling drifts during the refactor | Card preset `frozen`; byte-identical kit test; separate files for new tooling |
| Scope creep before the physical build | Phases 1 to 4 add no new workflow for the card; A7 stays first |

## 12. What was not done

- No code was changed; nothing was measured in a browser; no model was downloaded or run.
- Licence and size facts come from search summaries and model cards (the session could not
  fetch huggingface.co or developers.cloudflare.com directly). Licences are unconfirmed for
  EdgeSAM, Anime2Sketch, PiDiNet, TEED, DexiNed, Moondream and Qwen2-VL.
- The six reports were written independently. Where they disagree, this document chooses and
  says so (section 6, class G storage).
