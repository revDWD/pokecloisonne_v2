> Raw report from a research sub-agent, 2026-12-05. Source material, not reviewed line by line. Where it disagrees with `docs/DECISIONS.md`, the decision log wins.
> Evidence labels: **[sourced URL]** found on the web this session (search snippets and model cards, primary licence files mostly NOT opened, so verify before shipping); **[code]** read in this repository; **[doc]** stated in a repo document; **[opinion]** my judgement; **[unmeasured]** a prediction. **Nothing in this report was measured by me**: no OpenCV or model runtime was available in the sandbox and no models were downloaded.

# Studio: generating candidate patterns from arbitrary artwork

## 0. Summary of the proposal

- Every candidate generator must end in the same thing the engine already eats: an **ink mask** (`Ink`, input of `interpretOutline` [code `web/src/engine/outline.ts:42`]). After that, partition-by-nearest-cell, shared arcs, size merge tree, slider, smoothing, checks, editor, kit are unchanged (D12, D15 [doc]).
- Two ways in: **lines to ink** (edge or line-art maps, thresholded and thinned) and **regions to ink** (a label map; ink = its boundaries, stroked to the line width the engine expects). Region-based generators give cells directly and are the better match for "cells and walls"; line-based ones give what artists draw.
- AI proposes, the user disposes: the output of a model is only ever an ink layer plus metadata. The user sees 3 to 5 candidates as small previews, picks one, and edits with the existing tools (add/remove wire, merge, gap close).
- Cheapest first: Stage 1 needs **no model** (classical). Models are lazy-loaded add-ons from Stage 2. Highest-value model is a promptable segmenter (click subject) because it answers the question the colour experiment could not (B4 item 1 [doc]).
- Revisits: D11 (reopens segmentation models), D13 (model weights are a download; see section 4), D14 (photos and logos change what "good input" means; see section 1). All flagged in "Questions".

## 1. Per input kind

| Kind | Pipeline | What goes wrong | What the user must decide |
|---|---|---|---|
| Clean line art (PNG/JPEG, 600 px+) | Existing route: crop, Otsu, ink, cells [code/doc INTERPRETATION A1]. No model. | Gaps in lines join areas; decorative lines stay wires; double lines [doc A3] | Which lines to drop, close gaps (existing) |
| Scanned / photographed hand drawing | Add **illumination flattening** before threshold: divide by heavily blurred background (or adaptive threshold), then Otsu; optional deskew by user-dragged corners. | Shadows, paper texture, pencil that is lighter than ink, pen pressure variation, perspective [opinion]. D14 says do not compensate for noisy input: keep this to *one* flattening step and a warning, not a repair suite | Threshold slider (a live "ink amount" preview), crop and corners |
| Logo (raster) | Same as line art if outline; if filled shapes (solid glyphs), invert logic: **filled shape = cell, its edge = wall**. Run flat-colour region route (below) with k = number of distinct colours | Solid black glyphs become big ink blobs, not walls; text counters (holes in "A", "O") need to become cells, strokes of thin type are below wire width [opinion] | Which colours are cells vs wire; minimum feature size warning (existing mm thresholds) |
| Flat-colour illustration | **Regions route**: quantise/k-means in Lab (or colour-key flood fill), clean small components, boundaries become ink | Anti-aliased fringes make 1 px slivers; gradients break flat assumption; same-colour touching shapes with no colour step (B3 same-colour boundaries [doc]) | Colour count, which colours merge, background yes/no |
| SVG | Parse paths directly (research/svg.md [doc] said SVGs are currently rasterised: "native SVG path input not built" [doc AGENTS.md §5]). Two cases: **stroked paths** are already walls (rasterise strokes at wire width into ink); **filled shapes** are cells (rasterise fill-ids to a label image, boundaries to ink). Needs original colour/stroke info, not just a render | Mixed stroke+fill, clipping, gradients, text not converted to paths, hairline strokes (0 width), huge viewBox | Stroke vs fill interpretation (a 2-way toggle with preview) |
| Photograph | **Never one-shot.** Subject isolation (click or box) then stylisation (colour regions or edge map inside the subject) then heavy simplification. Background either dropped, or reduced to 1 to 3 cells. | Colour experiment failed here for the same reasons (section 6): texture, soft edges, no ink, small features lost, background wire budget. Photographs also have no natural "line" for the artist to have chosen | Subject (click), how much background, detail level, whether the likeness is acceptable |

[opinion] throughout the table except where marked. D14 note: a photo has no "outline" to be wrong about, so the 600 px rule should still apply to the *subject* crop, but "do not compensate" cannot mean "refuse"; the stylisation step is the product for this kind. This is an owner decision.

## 2. Approaches compared

### 2.1 Does it give cells or lines, and how it maps to ink

| Approach | Output | Maps to ink by | Notes |
|---|---|---|---|
| Otsu / adaptive threshold (existing and classical) | Binary ink | Direct | Works only when art has ink |
| Canny | 1 px edge lines, often broken | Dilate to wire width, then rely on gap suggestions [code gaps.ts] | Fragmented; threshold-sensitive; no closure guarantee |
| Bilateral / mean-shift / k-means quantise | Flattened colour image or labels | Labels to boundaries | Already used in V1/B2 [doc] |
| SLIC superpixels + Ward merge (the repo's B2) | Cells + merge tree | Boundaries to ink | Known results in section 6 |
| Felzenszwalb | Label map, scale-parameter controlled | Boundaries to ink | Irregular blobby shapes, many tiny regions [opinion] |
| Watershed (markers from user clicks or from distance transform) | Cells | Boundaries to ink | Good with user markers; the editor could supply them [opinion] |
| Potrace-style tracing | Vector outlines of a bilevel image | Not needed for ink; useful for **SVG output** and smoothing | Does not choose what to trace |
| HED, PiDiNet, TEED, DexiNed | Soft edge maps | Threshold + thin | Lines, not closed. TEED is 58K parameters vs PiDiNet 710K [sourced https://arxiv.org/pdf/2308.06468]. Weights licensed MIT on one model card but BIPED training data non-commercial, check [sourced https://huggingface.co/fastforks/teed] |
| Informative Drawings, Anime2Sketch (line-art style transfer) | Clean line drawing of a photo/illustration | Threshold (they already look like outlines) then existing route | Informative Drawings ONNX about 17.2 MB, MIT tag on a community repo [sourced https://huggingface.co/backnotprop/informative-drawings-image-to-opensketch-onnx]; Anime2Sketch MIT, only a 218 MB PyTorch file found, no ONNX [sourced https://huggingface.co/chinoll/anime2sketch/tree/main]. The "drawn" style suits our pipeline better than raw edges because it was trained to emit closed-ish artistic contours [opinion] |
| ControlNet line-art annotators | Same family as above | Same | Mostly wrap the models above; no new capability [opinion] |
| SAM-family automatic masks | Overlapping regions (cells with holes, nested) | Resolve overlaps into a partition (paint large first, small on top), boundaries to ink | Best real "cells" source. Overlap resolution is the work |
| SAM-family prompted (click/box) | One subject mask (3 multimask choices) | Subject mask boundary becomes outline ink; interior from another route | Matches B4-1 [doc] |
| Open-vocabulary detection (GroundingDINO, OWLv2, Florence-2 OD/grounding) | Boxes + labels | Box becomes a SAM prompt; label names the region (eye, wing) | Boxes alone are not cells. Use as *prompt generator* for SAM and as importance labels [opinion] |
| Depth (Depth Anything V2) | Relative depth map | Quantise into 2 to 4 layers, layer boundaries to ink | Useful for figure/ground and for "far = merge early" weights; edges are soft and blurry [opinion] |
| Background removal (BiRefNet, RMBG) | Subject alpha | Alpha edge becomes outline ink; interior via another route | Cheap, one-shot subject candidate |

### 2.2 Licences and sizes found (verify before shipping)

| Model | Licence found | Size / runtime found |
|---|---|---|
| SlimSAM-77 | Apache-2.0 on card is **not confirmed**; transformers.js model `Xenova/slimsam-77-uniform` exists | "14 MB INT8, CPU via WASM", third-party claim, unconfirmed [sourced https://xevion.dev/projects/websam]; model page https://huggingface.co/xenova/slimsam-77-uniform |
| MobileSAM | Apache-2.0 (general knowledge, not re-verified) | Encoder 26.6 MB + decoder 23.7 MB float, about 50 MB total [sourced https://aihub.qualcomm.com/models/mobilesam] |
| EdgeSAM | **Unknown; I recall an S-Lab licence (non-commercial-ish). Not found this session. Check.** | Not found |
| SAM 2 / 2.1 | Apache-2.0 per community ONNX cards [sourced https://huggingface.co/SharpAI/sam2-hiera-tiny-onnx/blob/main/README.md]; confirm in Meta repo | Encoder 110 MB (Tiny), 139 (Small), 278 (Base+), 853 (Large); decoder about 17 MB [sourced https://huggingface.co/voxide/voxide-models]. Encoder time card estimate 2 to 3 s Tiny (looks like a template estimate); one Apple Silicon WASM measurement about 2.7 s encoder [sourced https://huggingface.co/SharpAI/sam2-hiera-tiny-onnx/blob/main/README.md, snippet] |
| Original SAM-b | Apache-2.0 | 375 MB [sourced https://docs.ultralytics.com/models/mobile-sam] |
| Florence-2 | MIT on large ONNX card [sourced https://huggingface.co/onnx-community/Florence-2-large]; base card not confirmed | transformers.js WebGPU demo exists; sizes not found; needs transformers.js v3 [sourced https://huggingface.co/onnx-community/Florence-2-base] |
| Depth Anything V2 | **Small Apache-2.0; Base/Large/Giant CC-BY-NC-4.0** [sourced https://github.com/DepthAnything/Depth-Anything-V2]; 24.8M params small | `onnx-community/depth-anything-v2-small` works with transformers.js pipeline [sourced https://huggingface.co/onnx-community/depth-anything-v2-small]; file size not found |
| BiRefNet | MIT on a third-party package page, verify upstream [sourced search result, secondary] | not found |
| RMBG-1.4 / 2.0 | **CC BY-NC 4.0, commercial needs a Bria agreement** [sourced https://huggingface.co/briaai/rmbg-2.0] | not found |
| GroundingDINO, OWLv2 | Apache-2.0 (general knowledge, **not verified**) | Not searched; large (hundreds of MB) in my recollection [opinion] |
| HED | Original Caffe weights licence unclear [opinion]; not searched | about 56 MB in my recollection [opinion, unverified] |

Licence rule [opinion]: ship only Apache/MIT weights, and treat any non-commercial tag (RMBG, Depth Anything Base+, possibly EdgeSAM, BIPED-trained edge nets) as unusable unless the owner decides the site is non-commercial. The owner has not said whether Studio is commercial (Question 3).

## 3. Producing several distinct candidates, and ranking them

Candidates differ along **named, user-meaningful axes**, not random seeds [opinion]:

| Axis | Values | Mechanism |
|---|---|---|
| Representation | "Lines" (edge/line-art map) vs "Shapes" (colour regions / SAM masks) | Different generator, same ink output |
| Scope | Subject only vs full scene vs subject + 2 background cells | Subject mask applied before ink; background collapsed into 1 to 3 cells |
| Detail | Coarse / medium / fine | **Do not generate separate candidates.** The merge hierarchy and slider already do this (D15, [doc]); every candidate keeps its slider |
| Strategy | Colour-based, edge-based, segmenter-based, depth-layered | Generator choice |
| Interpretation of ambiguity | stroke vs fill (SVG), threshold up/down (scans), colour count (logos) | Parameter, shown as the label |

Present 3 to 5 as a grid of small filled previews (cells in flat colour, wires drawn) with a plain-language label ("Outline of the subject", "Colour shapes, 20 cells", "Layers by depth") and, per candidate, only **factual** numbers already computed by the engine: cell count at default detail, wire length in mm, count of review warnings (narrow cells, crossings, tight curves from `core/checks.ts`, `review.ts` [code]). No quality score.

Ranking without a calibrated score [opinion]:
1. Do not rank. Order by a fixed, explainable rule (fewest review warnings first, ties by cell count nearest the owner's usual) and say so, or just show a fixed order (representation first).
2. Never show percentages or "fit". AGENTS.md rule 4: uncalibrated numbers are not shown as fact.
3. The only calibrated number the project will have is **edits to ready** from the op log [doc B5]. Log which candidate was chosen, and its edit count; after 20+ real uses, the rule can be calibrated on data.
4. De-duplicate: if two candidates' ink masks overlap above some IoU (threshold unmeasured), drop one, so candidates are visibly different.

## 4. In-browser feasibility

| Item | Finding |
|---|---|
| Runtimes | transformers.js v3 supports WebGPU; `@xenova/transformers` v2 does not [sourced https://www.sitepoint.com/webgpu-vs-webasm-transformers-js/ snippet via search]. onnxruntime-web has WASM (CPU) and WebGPU entry points, WebGPU described as experimental in its docs [sourced https://onnxruntime.ai/docs/get-started/with-javascript/web.html] |
| WebGPU support | Safari officially supports WebGPU on iOS/macOS 26 [sourced https://web.dev/blog/webgpu-supported-major-browsers]; older iOS inconsistent; not in iOS WebViews [sourced https://developer.apple.com/forums/thread/781602]. Treat WebGPU as progressive enhancement, WASM as fallback |
| opencv.js | Apache-2.0 and about 8 MB wasm, custom builds smaller [sourced earlier repo report `docs/research/interpretation.md`, itself unverified]. I did not find a size or memory source this session. Needed functions (k-means, adaptive threshold, morphology, connected components) are simple enough that **plain TypeScript on the existing `raster.ts` may be enough**; check `raster.ts` first [code: has `thin`; 163 lines] before taking an 8 MB dependency [opinion] |
| Desktop latency | SAM2 Tiny: encoder few seconds, decoder 0.1 to 0.5 s per point [sourced model card snippet, looks templated; treat as unverified]. SlimSAM claims CPU-feasible [sourced, unconfirmed] |
| Mobile | Memory ceilings for iOS tabs not found this session. Expect 100+ MB encoders (SAM2) to be risky on phones [opinion]. **Gate by device**: offer model features only on desktop-class or when WebGPU is present; line-art and classical routes work everywhere |
| Download | Weights are fetched from a CDN. D13 says nothing leaves the browser: a download is inbound only, so it complies, but the host should be the project's own Cloudflare origin (cache, no third-party tracking, works offline after first load via Cache API) [opinion]. Show size before download, and make it opt-in per model |
| Server-only | Large SAM 2 (853 MB), Florence-2-large, GroundingDINO-large, BiRefNet full, any diffusion/ControlNet generation realistically cannot run in a phone browser and exceed a sensible download [opinion]. Plain statement: **a "photo to beautiful stylised pattern" feature at ControlNet-quality is server-side only**; the in-browser alternative is SlimSAM/MobileSAM-class + classical stylisation, with lower quality. Anything server-side breaks D13 |
| Privacy | In-browser models keep the image local; no change to rule 6 |

## 5. Proposed pipeline and staged plan

```
file -> kind picker (user confirms: line art / scan / logo / flat colour / SVG / photo)
     -> crop (existing, D14 quality gate on the *subject* crop)
     -> generators (kind-dependent, run in a Worker, each returns { ink, label, notes })
     -> candidate strip (3 to 5 previews, factual stats)
     -> user picks one -> existing: interpretOutline -> editor -> review -> kit
```

Contract [opinion]: `Generator = (image, params, signal) => Promise<{ ink: Ink; label: string; params: object; weights?: Float32Array }>`. `weights` is optional per-pixel importance (subject = high) for a later change of the merge cost (section 7 below, needs owner sign-off because D15's hierarchy is size-based [doc]).

### Stages (most value, least risk first)

| Stage | Build | Model? | Risk |
|---|---|---|---|
| 0 | Kind picker, candidate strip UI, candidate = ink mask + label, op log records `candidate` id. Existing outline route becomes candidate "As drawn" | no | low |
| 1 | Classical generators: scan flattening + threshold; colour-region route (k-means in Lab, small-component cleanup, boundaries to ink); logo fill-vs-outline; SVG native stroke/fill (needs SVG parsing, see `research/svg.md`) | no | low to medium; region route is the colour experiment's cousin, so expect mediocre photos but good flat art |
| 2 | Line-art model (Informative Drawings, about 17 MB if the size claim holds) for photos and shaded illustrations, produce "Lines" candidate; optional | small | medium: licence confirmation, quality unknown |
| 3 | Click/box subject segmentation (SlimSAM or MobileSAM, lazy-loaded, WASM fallback). Subject mask used to (a) crop, (b) drop or collapse background, (c) outline ink. Multimask output gives 3 choices of "how much is the subject" | yes, 15 to 50 MB | medium: latency on phones, licence check; this is where the colour experiment stalled |
| 4 | Automatic masks (SAM grid prompts) to produce a "Shapes" partition; overlap resolution; depth layers (Depth Anything V2 Small only) as extra candidate | yes | high: SAM automatic mode runs many decoder passes; tune for time budget |
| 5 | Open-vocabulary labels (Florence-2) to name regions and set importance (eye, wing); only if Stage 3 users ask for it | yes, large | high; probably server-side; revisits D13 |
| Never (in this plan) | Diffusion/ControlNet "redraw as line art" | server | breaks D13 |

### Evaluation protocol (original art only, rule 5) [opinion]
- **Test set**: 30 original images made by us (no franchise art, no scans): 6 clean line drawings, 6 hand drawings photographed under shadow, 5 logos (outline and solid), 6 flat-colour illustrations (one with same-colour touching shapes), 4 synthetic "photo-like" renders (smooth gradients, noise, texture), 3 SVGs. Include degenerate cases (thin type, near-gaps).
- **Per candidate record** (all automatic): ink coverage, cell count at default detail, wire count, total wire length mm, narrow-cell and crossing warnings, time per stage, peak memory, model download size.
- **Human measure**: for each image, a person (the owner) picks the best candidate and edits to "ready"; log op count and time. Compare per generator: **median edits to ready**, and **pick rate** (how often a generator's candidate is chosen). Baseline: the current outline route on line art (the owner's measure of progress is fewer edits from "very close" to "ready" [doc AGENTS.md §5]).
- **Acceptance bar proposed**: a generator is kept only if it is chosen at least as often as a random fixed slot **and** its median edits are no worse than hand-tracing in the existing editor. Both must be measured with the owner; no threshold has been calibrated.
- **Look at the picture** (rule 8): contact sheet of every candidate for the test set, reviewed by a person; scores on synthetic art are necessary not sufficient.
- **Latency/memory budget** on a mid-range phone and a laptop: record, then set limits.

## 6. Lessons from the repo's colour experiment (INTERPRETATION B) and what they predict for photos

| Finding in B [doc] | Prediction for photos [opinion/unmeasured] |
|---|---|
| Same-colour boundaries are missing (orange dragon on orange fire) | Photos have this everywhere (hair vs shadow, skin vs wall). Colour-only region routes will under-segment the subject. Subject segmentation (SAM, background removal) addresses boundary at the *silhouette*, not inside |
| Small features vanish (eyes, claws) | Eyes and mouths are small bright/dark details; they lose to the 3 mm2 minimum cell. Need "protect feature" (B4-5 [doc], not built) and importance weights |
| Background gets as much wire as the subject | Photographs have rich backgrounds: first-order problem. Subject mask plus collapsing background to few cells is the single biggest fix |
| Wobble | Segmentation masks (esp. SAM low-res masks, upsampled) are blobby at boundaries; smoothing (`smooth.ts` [code]) must run, and masks should be computed at the working resolution or refined with edges |
| Flat areas over-split at max detail | Photographic gradients will make this far worse; use fewer superpixels or a lower-frequency cut (bilateral first) |
| Salient-object model found the subject on 2 of 5 cards, missed 3 (B4-1 [doc]) | Fully-automatic subject finding will fail often; **always confirmed by user click/box**, with multimask choices. That is what SAM-family prompting buys over IS-Net |
| Low resolution (200 px) was the main failure on outlines (A2) | Photos from the web are often small; D14 applies even more strongly |
| Merge by colour distance (Ward) gives a sensible *default* draft of about 20 cells on all five cards [doc B2] | Candidate "Colour shapes" is credible as one of several candidates, not as the only answer. The experiment's verdict "usable starting point, not a good pattern" is the realistic ceiling for classical-only |
| What was never measured: edits to acceptable [doc B5] | Stage 0's logging is what finally produces that number |

Overall prediction [opinion]: photos will rarely be "ready" in few edits. The realistic win is *more candidates and a better starting silhouette*, not automation; the editor stays the product (AGENTS.md §1).

## 7. Risks and conflicts with standing decisions

- **D11**: reopens models. Mitigation: all optional, lazy, and the line-art route remains first-class.
- **D13**: no uploads preserved; model downloads are inbound. Self-host weights. No server compute.
- **D14**: "assume good input" conflicts with scan flattening and photo stylisation; the line should be "one documented preprocessing step per kind, never repair of a bad source".
- **D15**: the ink mask as source of truth stays valid (candidates produce ink). But the merge hierarchy is by *size*; importance-weighted merging (subject-first) changes it: needs a decision and a bump in how `level` is computed [code outline.ts / hierarchy]. Edits name millimetre places not ids, so candidates are swappable *before* editing, but **switching candidates after edits loses or misplaces edits**: define candidate choice as pre-edit and warn on switch.
- **Rule 5**: any evaluation must use original generated art. Models themselves were trained on third-party data; note in docs, not repo.
- **Scope creep** [opinion]: AGENTS.md says the next milestone is the owner's physical build and "do not start new workflows before it". Studio is a new workflow; schedule after that.

## Top recommendations

1. Make every generator return an ink mask plus label; add a candidate strip as a thin layer in front of the existing pipeline (Stage 0). No engine change.
2. Ship Stage 1 classical generators first (scan flattening, colour regions, logo fill, native SVG stroke/fill); they need no model and fit D13/D14 cleanly.
3. Make **click/box subject segmentation** (SlimSAM/MobileSAM class, lazy, opt-in) the first model feature; always user-confirmed; use multimask output as three scope choices.
4. Do not generate "detail levels" as candidates; keep the merge-tree slider. Vary representation, scope and strategy instead.
5. Show only engine-computed facts on candidates (cell count, wire length, review warnings); no quality score. Log candidate choice and edits-to-ready to calibrate later.
6. Limit weights to Apache/MIT with the licence file verified; avoid RMBG and Depth Anything Base or larger; check EdgeSAM and TEED/BIPED before use.
7. Treat photos as "assisted stylisation" with explicit user decisions; consider optional subject-weighted merging only after Stage 3 shows it is needed.

## Questions for the owner

1. Is Studio a separate mode, or does it replace the outline-only flow? (D11 explicitly took models off the roadmap; confirm reopening and whether the physical build milestone comes first.)
2. May weights be downloaded from the site's own origin (still no upload), in the 15 to 120 MB range, opt-in? (D13)
3. Will Studio be a commercial/public product? It decides whether CC BY-NC weights (RMBG, Depth Anything Base+) are off the table.
4. Which input kinds matter first: your own hand drawings, logos, or photographs? That sets Stage 1 versus Stage 3 order.
5. Should photos be allowed below the 600 px rule (D14) when the model is cleaning them up, or does D14 stand?
6. Do you accept a subject-weighted merge (a change to D15's size-only hierarchy), or must the hierarchy stay size-based?
7. Will you supply real test images (on your machine only) to rate candidates, so the evaluation has a human "ready" judgement?
