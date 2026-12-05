# Style engine concept for Cloisonne Studio

Research only; no code changed. Written 2026-12-05.

Label key (AGENTS.md rule 4): **[src URL]** sourced from a web page read this session (web search
summaries, not full-page reads, so treat numbers as indicative); **[code]** read in this
repository; **[calc]** derived by arithmetic or geometry from stated numbers; **[recalled]** from
general knowledge, not re-verified this session; **[opinion]** my judgement.

## 0. Summary in five lines

1. A style is a **profile of numbers and switches** applied to the existing design, not a model.
   Almost everything the owner listed can be expressed as deterministic geometry that runs in the
   browser in well under a second [opinion, anchored on the 0.4 s engine timing in DECISIONS D13].
2. The existing styling pass (`STYLE_SMOOTH` in `outline.ts`) is the right seed: it is already one
   profile of four numbers. It should become profile number one, with a strength control.
3. Styles that **add** wire (background fields, border motifs, knotwork) are a different class
   from styles that **move** wire. They need generators and, under D15, must be expressed as ops.
4. Generative ML (img2img/ControlNet) conflicts with D13, D11's spirit and licence hygiene. Park it;
   offer an **import** path instead (the user brings a restyled outline).
5. Candidates ("AI proposes") can be produced without ML: preset x strength grid, scored by
   software-measured statistics, shown as before/after thumbnails. The user picks; nothing is applied
   until they do.

## 1. What the repository already has (read in code)

| Item | Where | Fact |
|---|---|---|
| Styling pass | `web/src/engine/outline.ts` `STYLE_SMOOTH = {sigma_mm 0.9, min_radius_mm 1.6, max_shift_mm 0.8, corner_deg 100}` | Experimental checkbox; op `set_style {on}` in `graph.ts`; default smoothing is sigma 0.35, radius 0.8, shift 0.3, corner 55 [code] |
| Smoother | `web/src/engine/smooth.ts` `smoothPath` | Per path: resample 0.1 mm, detect corners (turn over `corner_deg` between points 1 mm either side), pin corners, Gaussian-smooth between pins, relax until radius >= floor, clamp to `max_shift` of the input, simplify at 0.005 mm. Open paths keep end points exactly [code] |
| Skipped shapes | `outline.ts` | A closed island with length < 20 mm is **not** styled [code] |
| Crossing guard | `outline.ts` | After smoothing, walls that now cross are retreated to plain smoothing, then to the traced line [code] |
| Free strokes | `outline.ts` | Styled with the same profile, ends re-attached to walls [code] |
| Wire chains | `graph.ts` `chainWires` | Chains walls through junctions where exactly two wire ends meet, for cut length and reporting; **geometry is not joined** [code] |
| Detail | `outline.ts` `sizeTree`/`assignLevels` | Merge tree by cell size; the slider picks a level; wall is wire if `level > slider` [code] |
| Checks | `review.ts`, `checks.ts` | `min_radius_mm 0.8` (assumed), crossings, small/narrow cells; sharp folds explicitly never reported (D30) [code] |
| Label map | DESIGN_GRAPH | Does not follow smoothed walls exactly; hidden under wire [DESIGN_GRAPH.md] |

Known defects (ROADMAP C, plus what I found in the code):

| # | Defect | Source | Why it matters for styles |
|---|---|---|---|
| S-1 | Colour preview does not follow moved wires | ROADMAP C | Any style that moves wire more than ~0.3 mm makes the fill preview lie; a style preview is mostly a fill preview |
| S-2 | Small closed shapes skipped (perimeter < 20 mm) | ROADMAP C; code | Eyes, dots, petals keep pixel facets while the rest is smooth: visible inconsistency. Cause was shrinkage under heavy smoothing |
| S-3 | No strength control | ROADMAP C | One fixed point on a continuum; no way to find "just enough" |
| S-4 | No tangent-continuous joins | ROADMAP C | Walls are smoothed one at a time with junction ends pinned [code]; a wire that runs through a junction gets a kink at the junction, the opposite of what flowing styles (Art Nouveau, Japanese) want |
| S-5 | `max_shift_mm` is a hard fidelity clamp (0.8 mm) | code | Fine for cleanup, but a style that redraws (re-fit, simplify to arcs, symmetrise) needs permission to move far more; the clamp is a style parameter, not a constant |
| S-6 | Crossing retreat is per wall and silent | code | A wall that falls back looks unstyled next to its neighbours; the user is not told. A style engine should report "n walls kept as drawn" quietly, on request |
| S-7 | Junction points never move | code | Y-junctions cannot round into a smooth fillet; corner rounding at a junction is impossible, only along walls |
| S-8 | One global profile | code | Real styles vary by region (border vs subject vs background) |

## 2. Style research as applied to wire

Physical frame: flat aluminium wire 0.28 x 1.0 mm on edge, hand-formed, placed on a stamped line,
art window 47 x 36 mm, assumed limits: cell >= 3 mm2, cell width >= 1.1 mm, bend radius >= 0.8 mm,
sharp folds easy [MANUFACTURING.md, DECISIONS D30]. Line weight is **fixed** by the wire. That is
the single biggest constraint on style transfer: styles that rely on line-weight contrast
(cartoon, stained glass, Mucha-type outlines) cannot be expressed by weight here [calc/opinion].

### 2.1 Catalogue

Background and tradition notes first, then geometry. "Fit" is my judgement.

**Traditional Chinese cloisonne (jingtailan).**
- Signature: copper body, hand-bent wire cells, lotus-scroll and cloud (ruyi) motifs, ruyi-head
  borders at rims, background wire fields of cloud or scroll patterns filling empty space around
  the main subject; wire is prominent and forms a visible grid of the design [src
  https://urbanchinatravelogue.com/cloisonne-beijing-jingtailan-art/,
  https://www.chinese-showcase.com/blogs/china-intangible-cultural-heritage/what-is-chinese-cloisonne-history-craft-process-meaning,
  https://www.xiangliart.com/blog/understanding-cloisonne/ ; sources are retail/blog quality].
- Symmetrical, stylised Buddhist/Taoist motifs [src xiangliart above]. Whether wire gauge is
  uniform or uneven is disputed between collector sources [src kiln-ink.com/journal/chinese-cloisonne-collecting-guide
  vs the above].
- Geometry: dense, evenly distributed small cells (a "texture"), scroll spirals (near-constant
  curvature arcs ending in a curl), repeated tiles (ruyi head, scale/fish-scale arcs), borders of
  repeated motifs, strong bilateral or radial symmetry, curvature distribution wide: lots of
  medium arcs (R 1.5 to 6 mm at this scale) [opinion].
- Fill rationale: the usual reason given for wire in big fields is to avoid large unbroken enamel
  areas [recalled, unverified; and not necessarily relevant, because filling here is unspecified and
  "Filling is not modelled at all", MANUFACTURING.md].
- Fit with flat wire on 47 x 36 mm: **good for borders and background, poor for dense all-over scroll**:
  a scroll with 1.5 mm radius curls is at the assumed bend limit (0.8 mm) and every extra wire adds
  placing time. Under D28 there is no wire budget, so the software must not stop it, but it should
  show counts [opinion].

**Japanese (shippo, yusen / musen).**
- Yusen-shippo (wired) is the common form; wires, usually copper, brass, silver or gold, are fixed
  and cells filled; musen (wireless) drops permanent partitions, with accounts conflicting on
  mechanism (wire removed before firing vs etched after) [src
  https://www.nihonkogeikai.or.jp/en/variousworks, https://en.kogei-japonica.com/media/crafts/cloisonne/].
- Meiji work: finer wires, refined colour transitions, often single-colour backgrounds with detailed
  flowers/birds [src https://jacksonsantique.co.uk/..., https://antiquesarena.com/japanese-cloisonne/;
  collector sources, generalisations].
- Geometry: sparse wire, long graceful single curves, few cells, big smooth field cells, wires
  that **end** rather than close (a petal outline that fades), gradients in fill instead of more
  wire [opinion from the above].
- Fit: the **sparse-wire half fits well** (fewer, longer, smoother wires are easy and quick). The
  gradient/musen half is a fill-medium question the software cannot answer: wires here are permanent
  and cells have a flat colour in the editor. Treat "musen" as: walls between cells of nearly the same
  colour become no-wire (the editor already has `set_wall wire:false`, and the slider). Needs a colour
  plan to mean anything (Q2 in DECISIONS) [opinion].

**Art Nouveau.**
- Signature: the whiplash curve, a long asymmetrical curve that builds momentum and folds back on
  itself; plant tendrils, wave crests, flowing hair; asymmetry, flat colour; c. 1890-1910; Guimard
  (Metro), Mucha (posters, hair carries the line) [src
  https://studyguides.com/study-methods/overview/cmmsa1d2fiu6p01aa3yrr2r3k,
  https://artnouveau.club/the-organic-heartbeat-of-art-nouveau/ ; low-grade sources].
- Geometry: curvature varies **smoothly and monotonically** along a line (clothoid / Euler-spiral
  like), long tangent-continuous chains through junctions, S-curves with inflections, organic
  (non-circular) frames, few sharp corners, unequal cell sizes, asymmetric layout [opinion].
- Fit: **excellent for wire** (the whiplash is what a person does naturally with a wire), provided
  continuity through junctions is solved (defect S-4) and radius is floored. It is the style most
  helped by "wire chain as one path".

**Stained glass (lead came / copper foil).**
- Lines connect to others, not ending in space; every right or acute angle should have a line from
  its point; deep concave curves crack in cutting, sharp inward corners are impossible; check slivers
  and pieces after subtracting line width; minimum piece guidance varies from "pencil width" to
  ~20 to 22 mm; came about 1/16 in (about 1.6 mm) drawing allowance, foil about 1 mm [src
  https://en.wikipedia.org/wiki/Came, https://ezglasspattern.com/,
  https://makelineart.com/en/blog/stained-glass-pattern-design-guide,
  https://www.motherearthnews.com/diy/making-stained-glass-zmaz81mazraw/].
- Geometry: every cell closed, each cell **convex-ish** (solidity = area / convex-hull area near 1),
  straight or gently curved edges, heavy even line weight, lines run to the frame, medium cell size
  [src above + opinion].
- Fit: cutting constraints (no concave notches) are glass constraints; **they do not apply to
  filled wire cells** [calc: our cells are filled, not cut]. What carries over is the *look*:
  convex facets, closed cells, no dangling wires (the repo already flags "free wire"). Heavy line
  cannot be reproduced by wire weight (fixed 0.28 mm face). Because sharp folds are easy (D30), a
  **polygonal, straight-segment** stained-glass look is cheap to build, arguably cheaper than curves
  [opinion]. Do not import glass-cutting warnings; offer convexity as a *style preference* only.

**Minimalist.**
- Geometry: few cells (large `slider` level), long smooth lines, near-straight or single-arc edges,
  no filler, generous background, simplified silhouette [opinion].
- Fit: excellent; it is mostly "detail slider high + strong smoothing + arc snapping". Large flat
  cells raise the fill question again (Q-fill below).

**Cartoon / bold outline.**
- Geometry: closed silhouette, uniform round curves, rounded corners, few tiny cells, a heavy
  outline [opinion].
- Fit: heavy outline impossible by wire weight [calc]. Two emulations: (a) a narrow **band cell**
  (offset the silhouette inward by about 1.2 to 1.5 mm, which is above the assumed 1.1 mm minimum
  cell width) filled black, giving a bold line from two wires; (b) a doubled wire. (a) is
  cleaner; both are [opinion], need bench evidence before being offered by default.

**Further candidates I judge manufacturable**

| Style | Signature | Geometry | Fit |
|---|---|---|---|
| Art Deco | Symmetry, fans, chevrons, stepped forms, concentric arcs | Straight segments plus circular arcs only; mirror symmetry; equal-radius repeats | High: arcs and straight lines are the easiest hand-formed shapes; sharp folds are free (D30) [opinion] |
| Celtic knotwork | Interlaced bands over/under | A grid-based construction (Bain/Cromwell style) gives closed loops from a plan [recalled: G. Bain 1951, P. Cromwell 1993/2008]; band edges are *pairs* of parallel lines | Medium: over/under needs wire crossing, which this system forbids (crossings are a hard check). Only the *outline-of-a-band* version with gaps at crossings is buildable. Studio-later, not a transform |
| Islamic geometric | Star-and-polygon tilings, rotational symmetry | Straight edges, regular polygons, Girih-type tile sets [recalled] | High on wire (all sharp folds, all straight); a *generator*, not a restyle; cells are small regular polygons, area controls the pattern scale |
| Mosaic / tile | Many small near-equal convex cells separated by grout | Voronoi or grid cells, uniform area, straight edges, gaps | High: Voronoi / relaxed Voronoi inside a region is cheap; but wire count grows with 1/cell area [calc] |
| Folk art / paper-cut | Bold flat shapes, repeated floral motifs, symmetric, limited palette | Fewer large cells, rounded petals, stamped motif repeats | High: a library of motifs (original art only, rule 5) stamped on a symmetry axis |
| Low-poly / faceted | Triangular facets | Polygonal simplification of every wall | High [opinion]; trivial with Douglas-Peucker, which `arcs.ts` already has (`simplify`) |

### 2.2 What a style means geometrically: the measurable signature

Because styles are fuzzy, define each by **statistics a program can measure on any design** (cheap,
explainable, [opinion]):

| Metric | How | Separates |
|---|---|---|
| Curvature histogram per unit length (radius bins: < 0.8, 0.8-1.6, 1.6-4, 4-12, straight) | `pathMetrics` already computes `min_radius_mm`, `tight_mm`, corners [code]; extend to histogram | Minimalist (straight/long R) vs Chinese scroll (many 1.5-6) vs Deco (straight + fixed R) |
| Corner count per 100 mm | `corners` from `pathMetrics` [code] | Faceted/Deco/stained glass (many sharp) vs Nouveau (few) |
| Cell area distribution (median, spread) | `Design.cells` areas [code] | Mosaic (narrow spread) vs Nouveau (wide) |
| Cell solidity (area / convex hull) | cell polygon from label map | Stained glass (about 1) vs organic (low) |
| Tangent-continuity score at junctions | angle between chained wire tangents, `chainWires` [code] | Nouveau, Japanese (high) vs Cartoon (not important) |
| Symmetry score | reflect the design about an axis, measure overlap | Chinese, Deco, Islamic, folk |
| Wire count and total length | `chainWires` lengths [code] | Sparse (Japanese, minimalist) vs dense (Chinese, mosaic) |

These serve three jobs: (1) tell the user honestly what a style did ("wires 61 to 38, tight curls 9 to
2"), (2) rank candidates, (3) test the engine ("this profile moves the corner count below X").

## 3. A style as data

### 3.1 Sketch of a schema (`pokecloisonne-style/0.1`) [opinion]

```jsonc
{
  "format": "pokecloisonne-style/0.1",
  "id": "art-nouveau", "name": "Art Nouveau", "version": 1,
  "describes": "Long, flowing, tangent-continuous curves",   // maker language, shown in the picker
  "stage": {
    "wall": {                     // moves existing wire (class M)
      "smooth":   { "sigma_mm": 0.9, "min_radius_mm": 1.6, "max_shift_mm": 0.8, "strength": 1.0 },
      "corners":  { "policy": "keep" | "round" | "angular", "round_below_deg": 100, "snap_deg": null },
      "fit":      { "kind": "none" | "polyline" | "arcs" | "bezier" | "clothoid", "tol_mm": 0.1 },
      "continue": { "through_junctions": true, "max_turn_deg": 35 },   // tangent continuity of chains
      "small_shapes": { "style_islands_below_mm": 0, "snap_to": "circle" | "ellipse" | null }
    },
    "cells": {                    // policy on the design (class C)
      "default_level_mm": 0.63,   // starting slider value, sqrt of mm2; slider still free
      "prefer_convex": 0.0,       // 0..1: tie-break merges toward convex cells
      "min_cell_mm2": 3.0, "min_cell_width_mm": 1.1
    },
    "symmetry": { "mode": "none" | "mirror" | "radial", "axis_mm": null, "n": 1 },
    "generators": [               // adds wire (class G); each is an op group, see 4.2
      { "kind": "border",     "motif": "ruyi-head", "inset_mm": 2.0, "repeat_mm": 6.0 },
      { "kind": "background", "motif": "scale",     "cell_mm": 3.5, "only_in": "largest_cells" },
      { "kind": "band",       "offset_mm": 1.3 }    // bold outline as a cell
    ],
    "colour": { "quantise": 5, "palette": "none" | "<palette id>" }
  },
  "preview_hint": { "emphasis": "curvature" }
}
```

Keep this schema small at first. Everything is optional; a profile is just the subset that applies.
Strength is a single scalar (0..1) that interpolates every numeric field between "as drawn" and the
profile; that fixes S-3 without a new UI per style [opinion].

### 3.2 Deterministic geometry vs generative ML

| Transformation | Class | Cheap in browser? | Explainable? | Notes |
|---|---|---|---|---|
| Gaussian smoothing, radius floor, corner pinning | M | Yes (exists) | Yes | `smoothPath` [code] |
| Corner rounding to a fillet of radius r | M | Yes | Yes | Needs junction fillets (S-7) |
| Polyline simplification (Douglas-Peucker) | M | Yes | Yes | `arcs.ts simplify` [code] |
| Arc / biarc fitting | M | Yes | Yes | Fit circular arcs within tol, snap tangents; hand-formed wire follows arcs well [opinion] |
| Cubic Bezier fitting (Schneider 1990) | M | Yes | Mostly | Well-known algorithm [recalled]; output must be re-sampled to polylines anyway because the stored geometry is polyline `points` [code] |
| Clothoid / fair-curve fitting | M | Yes, harder | Medium | Gives "whiplash" curvature behaviour; research-grade, defer [opinion] |
| Tangent continuity through junctions | M | Yes | Yes | Fit a chain (`chainWires`) as one path with the junction as a soft constraint; defect S-4 |
| Symmetry enforcement | M/C | Yes | Yes | Mirror one half over the ink: **changes the artist's drawing**; offer only as an explicit candidate, never silently [opinion] |
| Merge/convexity preference | C | Yes | Yes | Tie-break in `sizeTree`; changes the slider's ordering, so it is a design-time choice [code to confirm] |
| Border / frame motifs | G | Yes | Yes | Repeated motif along an offset curve of the window; motif library of original art |
| Background filler (scales, scrolls, grid, Voronoi) | G | Yes | Yes | Fill big cells; adds wires |
| Band outline (bold line emulation) | G | Yes | Yes | Offset curve of silhouette; Clipper-style polygon offset (needs a small library or own code) [opinion] |
| Palette quantisation | colour | Yes | Yes | Only meaningful once Q2 (colour plan) is yes |
| img2img + ControlNet lineart restyle | ML | **No** (needs GPU, server or heavy WebGPU) | No | See 3.3 |
| Neural style transfer on fill | ML | No | No | Same |

### 3.3 Generative ML: why it does not belong in the first Studio

- The lineart ControlNet for SD 1.5 is published under CreativeML OpenRAIL-M on Hugging Face and works
  at 512 x 512 [src https://huggingface.co/ControlNet-1-1-preview/control_v11p_sd15_lineart]; the
  ControlNet reference code is Apache 2.0 while checkpoints carry their own licences [src
  https://www.promptquorum.com/power-local-llm/controlnet-review, aggregator; check against the official text].
  Search found nothing confirming practical WebGPU in-browser inference or checkpoint sizes; I did not
  verify either [unverified].
- D13 (nothing leaves the browser, no backend) rules out a hosted GPU. In-browser diffusion is, as far
  as I know, multi-gigabyte and slow on phones [recalled/opinion].
- Output is a raster picture. It has to go back through `ingest.ts` and `outline.ts` to become cells,
  so it only adds a new *source of outlines*, not a new kind of edit; the result is a new ink, not an
  op [opinion].
- Output quality is not guaranteed manufacturable (broken lines, double lines, unclosed shapes), and
  AGENTS.md rule 9 says the system does not compensate for poor input.
- The user's input outline may itself be third-party art (DECISIONS Q4); sending it to a model raises
  provenance questions the repository's rule 5 already shows concern about [opinion].
- **Recommendation:** treat ML restyling as an external step. The user may run any tool they like and
  upload the result as a new outline (this already works). The Studio style engine stays
  deterministic. Revisit when a small, permissively licensed on-device model exists and the owner asks.
  Parked, like D11's colour experiment.

## 4. Composition with the pipeline

### 4.1 Three insertion points

```
 ink  --(A: ink restyle)-->  ink'  -->  outline engine  -->  design (cells, walls, levels)
                                                         |
                                       (B: wall restyle) +--> walls'  -->  slider/ops/review
                                                         |
                                       (C: generators)   +--> add_stroke ops (ink, again via A->engine)
```

| Point | What it does | Pros | Cons | Verdict |
|---|---|---|---|---|
| **A. Before** (restyle the ink: morphological close/open, thicken, rounded-corner dilation, symmetrise) | Changes raster | Topology and cells follow automatically; label map stays right (fixes S-1 for free) | Raster ops are blunt: rounding a corner by erosion/dilation moves lines by a fixed radius, cannot do arcs or tangent continuity; pixel quantisation; loses the artist's line | Use only for cheap, blunt effects (close tiny gaps, drop specks); not for curve styles |
| **B. After** (restyle walls: current approach) | Moves polylines of existing walls | Exact; keeps the slider instant because walls are base walls; keeps topology; reversible (no ink changed); testable with crossing guard | Fill preview drifts (S-1); fidelity clamp; cells' area values stale; junctions fixed | **Primary home** for class M styles |
| **C. Generator** | Adds new wires/cells | Needed for border, background, band, symmetry | Changes topology, so under D15 must become ink | Class G; paint into the ink via ops (4.2) |

To fix S-1 under B: derive fill from the **wall geometry**, not from `label_map`. Options: (a) render
fills by polygon-from-wall-loops (cells are the faces of the planar wall graph); (b) re-rasterise the
label map by flood-filling a render of the *styled* walls at the working resolution and mapping
flood regions back to base cell ids by centroid [opinion; (b) is the smaller change]. This is
outside the style engine proper but blocks any strong style.

### 4.2 Is applying a style an op?

Yes, but two kinds, matching the two classes:

| Class | Op | Replay behaviour |
|---|---|---|
| M (move wire), C (cell policy) | `set_style { style: "art-nouveau", strength: 0.7 }` generalising today's `set_style {on}` [code] | Pure view over the same ink: replay derives walls, then restyles. Last one wins (as `styledOf` does now). Re-applying or changing strength is just a new op; undo works. |
| G (generate wire) | `apply_generator { kind, params, seed, region? }` | Deterministic expansion into `add_stroke`-like ink paint at replay time. Must be seeded and versioned so a project reopens to the same pattern. User edits made afterwards are ordinary ops. |

Interactions:

- **Edit then re-apply.** Class M: trivial, the style never touched the data. User ops that name a
  place (`set_wall`, `merge`, `set_color`) resolve against ink-derived geometry, and ink is unchanged,
  so they keep working [code/D15]. Class G: if the user edits a generated stroke then regenerates,
  names may unresolve (counted already as `unresolved`, D15). Provide **Bake**: convert a generator op
  group into plain `add_stroke` ops, detaching it from regeneration. Without bake, regenerate asks
  first (quiet confirm) because it discards generated-wire edits [opinion].
- **Ordering.** Today ops replay in order but `set_level` and `set_style` are order-independent views.
  Generators change ink, so ops before a generator that name places inside its region may resolve
  differently; document that generators should be applied early, and the editor should place them
  first in the log (a "style group") [opinion].
- **Detail slider.** Walls carry a `level` from the merge tree [code]. Style class M does not change
  levels, so the slider stays instant. Class C may change the **starting** level (`default_level_mm`)
  but the slider stays free, honouring "the detail slider is core" [memory: owner feedback]. Class G
  needs a rebuild of the merge tree (new ink) so costs an interpretation (about 0.4 s [DECISIONS D13]),
  acceptable on apply, not on every slider tick.
- **Wire chains.** Tangent continuity depends on which walls are wires, which depends on the slider.
  Fit at the *chain level at the current slider value*, not per base wall; recompute on slider
  release (debounced) or fit chains of all-wire walls (the finest level) and accept slight kinks at
  merged cells [opinion; trade-off to bench].

### 4.3 Manufacturability review

- Style never silences hard checks: crossings (hard) stay (`checks.ts findCrossings` [code]); radius
  floor stays a style parameter bounded below by the assumed 0.8 mm [code LIMITS]; cell size and width
  follow `LIMITS` [code]. Styles may *raise* floors, never lower.
- Sharp folds: a style may choose `corners: angular` or `round`; the review must treat both as normal
  (D30). Statistic "tight curls" counts rounded radii below the floor, not folds [code
  `pathMetrics` excludes corners from radius].
- Checks stay quiet until asked [memory: owner feedback]: style application reports a one-line,
  maker-language summary ("61 to 38 wires, longest wire 142 mm"), with detail in a review mode.
- Generators add wire counts and lengths: show them (counts and length are facts), but **no budget,
  tiers or score** (D28, D10).
- Evidence labelling: all style outputs are "software-checked only"; physical claims about difficulty
  are not made (rule 4).

## 5. Presenting styles and keeping the user in control

Principles drawn from the owner's feedback and D26 to D31 [memory/DECISIONS].

1. **Candidates, not results.** A "Restyle" panel shows N thumbnails (four to six) of the current
   design under different profiles, each as: styled pattern lines over the filled design (same render
   as the editor), a one-line maker-language description, three counts (wires, longest wire, tight
   curls).
2. **Before/after on the same canvas.** A hold-to-compare or split view; the original drawn line is
   ghosted in a light colour so the user sees how far each wire moved (a "max moved" figure in mm
   comes straight from the existing max-shift clamp [code]).
3. **Strength slider per style**, same control family as the detail slider, instant for class M.
4. **Only on accept.** Previews are computed without writing to the op log; Accept writes one op.
   Undo is one step. A style never changes the ink or the saved outline.
5. **Per-region lock.** The existing "protect a cell" idea (listed Not built, AGENTS.md) generalises:
   mark a wire, a cell, or a region as "keep as drawn" and the style skips it. Mandatory for any
   symmetry or generator style, because the artist has decided which boundaries matter (AGENTS.md section 1).
6. **No silent magic.** Symmetry, generators and the band outline are separate toggles *within* a
   style, off unless the style's preview shows them; each can be unticked after.
7. **Where a candidate comes from.** "AI proposes" without ML: preset x strength grid; discard those
   with crossings unresolved or counts outside the user's current numbers by a margin; rank by
   closeness of the measured statistics (section 2.2) to the style's target signature. Say plainly
   it is rule-based [rule 4].
8. **Maker language.** "Flowing lines", "Faceted", "Few, long wires", "Border and background pattern",
   not "clothoid fit" or "sigma" [memory: owner feedback]. Style names the owner listed are shown
   as the owner wrote them; descriptions say what it does to *this* wire.
9. **Originality.** Motif libraries are original geometry; no franchise or third-party motif
   (rule 5). Names such as "Japanese-inspired" should say "inspired".

Candidate names and what they do on the current wire system:

| Preset | Main levers | Honest caveat to show |
|---|---|---|
| Traditional | Smooth, mid detail, optional ruyi border, optional scale background | Dense; more wires |
| Japanese-inspired | High detail level (fewer cells), long chains, no background filler, no gradient | Gradient/musen needs a fill plan; not part of wire |
| Art Nouveau | Strong tangent-continuous smoothing, whiplash-leaning curves, no symmetry | Needs junction continuity (S-4) to look right |
| Stained glass | Polyline/straight edges, convex preference, every wire ends at a wire, no dangling | Line weight stays thin (wire is fixed) |
| Minimalist | Slider high, arcs, drop free strokes below a length | Large flat cells |
| Cartoon | Rounded corners, band-outline option | Bold line is an emulation; bench evidence needed |
| Geometric (Deco/Islamic) | Snap to straight and arcs, symmetry offered | Alters the drawing; ask |

## 6. Relation to the existing styling pass

- Rename today's checkbox into profile `smooth-strong` (the "Cloisonne-like" default); keep
  `set_style {on}` readable for old projects (`on:true` maps to that profile at strength 1) [code
  compatibility: `validOp` accepts only boolean today].
- Deliver, in this order, the fixes to ROADMAP C:
  1. Strength control: interpolate the four constants of `STYLE_SMOOTH` against the default
     smoothing; unit-test monotonic behaviour on the synthetic outlines already in `smooth.test.ts`.
  2. Fill follows wire (S-1), section 4.1.
  3. Islands (S-2): replace "skip below 20 mm perimeter" by "snap to circle/ellipse if close, else
     smooth with a *shrink-compensated* kernel" (smoothing shrinks a closed curve by about
     `sigma^2 x curvature` [calc: Gaussian smoothing of a closed curve of radius R moves points
     inward by roughly sigma^2 / (2R)]), so small shapes keep their size. Alternative: constrain area.
  4. Tangent-continuous joins (S-4): treat each chain from `chainWires` as one path; smooth the
     chain; split the result back to the walls at the junction point (junction point kept but its
     tangent now shared). Do this before adding new styles.
  5. Make `max_shift_mm` a profile field and record "max moved" (S-5, S-6).
- Verification must follow AGENTS rule 8: run on real outlines and **look**; the previous measure
  ("sharp folds 58 to 21", cells unchanged, no crossings [ROADMAP C]) is a software measure only.
  The owner's judgement on "what cloisonne-like should look like" is still the gate (ROADMAP C), so
  the first deliverable to the owner is a 6-image sheet of profiles on a few real outlines, not code.
- Note the metric the owner uses: "fewer edits from very close to ready" (AGENTS.md section 5).
  The style engine should be judged by that, not by novelty. A style the owner cannot undo in one tap
  fails the test.

## 7. Where Studio comes in

D18 and ROADMAP D: Studio = same code plus a **piece profile** (outline, size, border, wire size).
Style engine dependency on the card is small: the border/frame motif generators need the piece
outline (window shape) and the window inset; background generators need the region polygon
[opinion]. So define generators over a `region` polygon from day one (the card's 47 x 36 window is
one region) and Studio inherits them.

Studio-specific implications:

- **Pieces without a card** (pendants, ornaments, plaques): borders matter more (no frame wires from
  the card). A border generator is a Studio feature, not a card feature.
- **Tiling generators** (Islamic, mosaic, Deco) have no input outline: they *produce* ink from a
  region and a seed. That makes them a separate "Pattern mode" and a bigger step (a new entry
  workflow), not a style on an uploaded outline. Park until Studio exists.
- **Large pieces** make wire count real; D28 (no budget) was decided for the card and should be
  re-asked for Studio (question 4 below).

## 8. Recommended order

| Step | What | Class | Effort (calc/opinion) | Depends on | Evidence tag |
|---|---|---|---|---|---|
| S0 | Sheet for the owner: today's pass at 3 strengths on 3 real outlines, plus "polyline" and "arcs" variants, as images (no UI) | M | small | smooth.ts | software only |
| S1 | Strength control; profile data structure (`set_style {style, strength}`); old op compat; per-style presets Minimalist / Traditional (smooth) / Cartoon-rounded / Faceted | M | small to medium | S0 feedback | software; owner look |
| S2 | Fill follows wire (S-1) and island fix (S-2) | M | medium | none | software |
| S3 | Candidate gallery and before/after, strength slider, accept = one op | UX | medium | S1, S2 | owner |
| S4 | Chain-level fitting: tangent-continuous joins, arc and Bezier fit | M | medium to large | `chainWires` | software; looks matter |
| S5 | Cell policy: convexity tie-break, style default levels | C | medium | S1 | software |
| S6 | Generators on a region: border motifs, background filler, band outline; bake; seeded ops | G | large | piece profile (D) | needs owner bench trial before default |
| S7 | Symmetry as explicit candidate; geometric snapping (Deco) | M/C | medium | S4 | owner |
| S8 | Pattern mode (Islamic, mosaic, knot-outline): generates ink from a region | G | large | Studio | later |
| -- | ML restyle | ML | -- | -- | parked; import only |

## 9. Risks and open technical points

| Risk | Detail | Mitigation |
|---|---|---|
| Fidelity vs style | Strong styles move wire up to the clamp; the artist's decisions (AGENTS section 1) are "what boundaries matter", not exact shapes, but exact shape matters to the artist | Ghost the drawn line; report "max moved"; "keep as drawn" locks |
| Cell changes | Moving walls changes cell areas and can create slivers or merge tiny cells; the merge tree is built before styling [code] | Recompute areas from styled geometry before checks; or restrict moves so cells stay topologically identical (crossing guard does this partially) |
| Chain-level fit vs slider | Chains depend on the slider (`chainWires` reads edit state [code]) | Fit lazily per slider release; cache per chain |
| Generators and the stamp workflow | Many small cells = many stamped lines to place by hand; the workflow is bench-validated for hand placing [DECISIONS D26] but not for dense fields | Show wire count and total length; do not gate (D28) |
| Filler enamel cracking claim | Tradition-based rationale that large fields need wire; unknown for the owner's filler | Ask owner (Q-fill) before building "fill large cells" automation |
| Colour | Japanese/Nouveau looks depend on colour/gradient; the editor only has flat tints | Q2; styles stay wire-only until a colour plan exists |
| Source quality | Most style sources are retail/blog pages [src]; geometric characterisations are my opinion | Keep styles as editable data; the owner is the authority |

## Top recommendations

1. Make style a **data profile + strength**, starting by generalising `STYLE_SMOOTH` and `set_style`;
   keep M-class styles as a pure view over the ink so the detail slider stays instant (S1).
2. Fix the existing pass's defects before adding styles, in this order: fill follows wire, small
   closed shapes, chain-level tangent continuity (S2, S4). Without these, any strong style looks wrong.
3. Present styles as **previews of candidates** with before/after and a ghost of the drawn line;
   apply only on accept as one undoable op; add a "keep as drawn" lock (S3).
4. Separate "moves wire" (cheap, deterministic, now) from "adds wire" generators (ops with seed,
   region, bake; build with Studio's piece profile) (S6).
5. Do not add ML restyling to Studio; support importing an externally restyled outline; keep D13.
6. Treat polyline/faceted and arc-based styles as first-class: sharp folds are easy (D30), so they are
   the cheapest-to-build look; do not warn about folds in any style.
7. First deliverable to the owner is an image sheet of profiles on real outlines (S0): the owner's
   eye on "what cloisonne-like looks like" is the actual gate (ROADMAP C).

## Questions for the owner

1. Which of the listed styles do you actually want to build in? A shortlist of two or three
   (suggested: flowing/Art Nouveau-like, faceted/stained-glass-like, minimalist) would set the first profiles.
2. What fills the cells (resin, paint, enamel)? It decides whether wire in large empty fields
   (Chinese ground, scale patterns) is a physical need or just decoration, and whether gradient
   (Japanese) fills are possible. Is a colour plan (Q2) a yes?
3. Is changing the artist's drawing allowed for symmetry and geometric snapping, or should the engine
   only move wire within about 1 mm and never redraw?
4. Is a heavy outline (cartoon, stained glass) a look you want? If so, would a narrow filled band cell
   (about 1.3 mm) or a doubled wire be worth a bench trial?
5. For Studio pieces without a card, should there be a wire count or length warning, or does D28 (no
   budget) hold?
6. May we ship motif libraries (ruyi head, scales, scrolls) as original geometry drawn for the
   project, and who draws them?
7. Is sending outlines to any hosted service ever acceptable (this would reopen D13 for ML), or is
   "import a restyled outline" the permanent answer?
