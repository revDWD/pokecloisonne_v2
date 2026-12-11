# From artwork to pattern

Since the 2026-12-01 pivot the input is an **outline drawing** (part A). Colour artwork
(part B) is an experiment kept for reference; it is where this project learned that
interpretation is not the product.

# Part A. Outlines (the primary route)

## A1. What it does

```
user's box round the illustration
resample to 640 px wide, grey, Otsu threshold -> ink
white areas = cells (specks under 0.2 mm2 belong to the line)
give every ink pixel to its nearest cell     -> a partition; walls run down the middle of the ink
trace exact shared boundaries                arcs.py
size hierarchy: smallest cell joins the neighbour with the longest shared border
ink far from every wall, thinned             -> free strokes
```

No model, no colour, about 0.6 s. Default detail hides only cells under 3 mm2.

## A2. What was observed (software only, judged by eye)

| Input | Result |
|---|---|
| One high-resolution outline of a classic dragon card (1588 x 2168 px, illustration about 1060 px wide), box dragged by hand | Clean. 56 cells at full detail (eye and claws present), 29 at the default; 28 wires, 391 mm after chaining. V1's hand-outline test of the same character gave 27 wires, 319 mm |
| Five colouring-page outlines, 200 x 259 px (illustration about 130 px wide) | Unusable. Lines do not close at that size, so areas leak into each other and outlines fall apart into free strokes. The engine warns |
| Three outlines at 1224 x 1584 px (illustration about 750 px wide), in the browser | Usable patterns in 0.4 to 0.6 s each: 34 to 60 wires, 32 to 51 cells at the default detail. Solid black eyes become cells. 23 to 35 gap suggestions each, many of them deliberate loose line ends, so "close them all" is not safe on busy drawings |
| One outline at 153 x 198 px | Refused at the crop step (selection 95 px wide) |
| V1's own tracer on the same five | Picks the wrong art box on most (text block, title bar); geometry poor for the same resolution reason |

## A2b. Smoothing and cleanup (2026-12)

Walls are smoothed by `web/src/engine/smooth.ts`: resample, low-pass, relax curves below
0.8 mm radius, keep turns sharper than 55 degrees as deliberate folds, never move a point more
than 0.3 mm from the traced line, never move a junction. If two smoothed walls cross, both
fall back to the plain traced line. Cleanup at the default detail: a cell narrower than
1.1 mm merges like a small cell; a free line that bows less than 0.5 mm or is under 4 mm
starts hidden because it would not stand. All thresholds are assumptions.

Same three outlines, same crops, default detail, before and after: 41 to 38 wires and 486 to
472 mm; 60 to 45 wires and 699 to 572 mm; 34 to 31 wires and 562 to 502 mm. Narrow-cell
warnings went from several per drawing to none. Known cost: a small mouth line can start
hidden and needs one tap to bring back.

## A2c. Wire styling: wirework, not tracing (2026-12-11)

**The aim.** A pattern should look as if an experienced maker chose every wire, not like a
smoothed tracing. The study is `docs/research/wire_style.md`. It ends in twelve measurable
principles, each marked built, measured or not built.

**Where it lives.** `web/src/engine/wire.ts`, called from `interpretOutline` when the style
strength is above 0. Strength is the op `set_style` with `strength` 0 to 1. The editor shows
it as the slider "Wire style: as drawn ... Wirework".

**What it does, per wall and free line:**
1. **Pre-smoothing.** The pass's own low-pass runs first, with a stronger sigma and minimum
   radius as strength rises. Small closed shapes, under 20 mm round, keep the light
   smoothing.
2. **Corners.** Corners are found as before: a turn over 55 degrees within 1 mm.
3. **Arc fitting.** Each stretch between corners is fitted greedily with constant-radius
   arcs, tangent-continuous. Each step takes the longest single arc that stays within the
   tolerance and leaves with roughly the line's tangent. If a two-arc biarc reaches much
   further, it takes that instead. Near-straight arcs become straight lines.
   - Tolerance: 0.08 to 0.30 mm against the smoothed line.
   - Tangent tolerance: 6 to 16 degrees.
4. **Fold or curve.** A run of arcs that turns 30 degrees or more within 0.6 to 1.4 mm,
   tighter than the minimum radius and much tighter than the line either side of it,
   becomes a sharp fold where its end tangents cross. A round hump stays round.
5. **Junctions.**
   - At each junction, the two ends that come closest to running straight through it
     (within 35 degrees) get one shared tangent.
   - Every other end, and an end on the window frame, is turned toward square by at most
     6 to 25 degrees.
   - An end within 40 degrees of the through line is a tangent Y and is left alone.
   - Junction positions never move.
6. **Small closed shapes.** A shape under 8 to 22 mm round becomes the ellipse with the same
   area, centroid and spread, if it is within 15 % of its size of one. A shape with one or
   two points becomes a teardrop or a lens if that fits at least as well. A small shape
   under 8 mm that is not elliptical, such as a triangle, is left as it is.
7. **Free ends.** A free end is fitted first, so it finishes on one long arc. A butting end
   meets its wall near square, on the wall where it now lies.
8. **Checks.** Every result is checked against the drawn (traced) line in both directions,
   within a hard limit of 0.35 to 0.8 mm by strength, and for self-crossing.
   - If a check fails, the fit is retried at half and a quarter of the tolerance, then
     the wire keeps its smoothed form.
   - Walls that cross fall back to plain smoothing, then to the traced line.
   - A styled free line that crosses anything goes back to its plain form.
9. **What styling never changes.** Whether a free line exists, and whether it shows at the
   default detail, is decided on today's plain smoothing. Styling never changes which
   lines exist, their levels, or the cells.
10. **Colour preview.** The preview (`label_map`) is redrawn from the walls as they now lie,
    with `relabel` in `outline.ts`. At strength 0 nothing changes: the output is
    byte-identical and the golden kit test passes.

**Measured in software,** on four original stand-in outlines (owl, koi, flower, dragon). The
owner's sample outlines were not available in that session. Same crop, default detail,
strengths 0 / 0.3 / 1.0. The table gives curvature sign changes per drawing (all wires) and
the mean kink through junctions:

| Drawing | Sign changes | Kink through junctions (deg) | Max distance from drawn line at 1.0 |
|---|---|---|---|
| Owl | 29 / 13 / 14 | 30 / 15 / 5 | 0.44 mm |
| Koi | 37 / 12 / 8 | 15 / 11 / 11 | 0.48 mm |
| Flower | 4 / 3 / 3 | 15 / 11 / 12 | 0.44 mm |
| Dragon | 6 / 8 / 8 | 11 / 7 / 7 | 0.45 mm |

On every drawing and at every strength: cells and walls unchanged, no crossings, and wire
count and total length within 3 %.

**Blind review.** A blind A/B/C review by a sub-agent that had not seen the work ranked
today's output last on all four drawings, with a large gap. Stylised (1.0) ranked first on
three and faithful (0.3) first on the koi. The gap between faithful and stylised was small
to moderate.

**What still looks un-wirelike:**
- Small curls at line ends are fitted by short arcs and can look squarish.
- A tight round hump, such as a scale top, can still come out pointed at 1.0.
- Sign changes did not fall on the dragon, whose lines were already clean.
- Even spacing of near-parallel wires (principle 10) is not built.
- Clothoids (curvature that changes along a curve, as in a whiplash or a decaying
  spiral) are not built: arcs only.
- Python copy not updated.

## A3. What still goes wrong, and what it needs

- **Gaps in a line** join two areas. Needs a "close gap" edit and a suggestion where two
  line ends face each other. This is the main editing need.
- **Low resolution.** Ask for 600 px or more across the illustration and refuse to pretend below 300.
- **Decorative lines** (speed lines, background foliage, hatching) are still wires unless the
  user removes them. An outline reduces the "which lines" question; it does not remove it.
  The slider and tap-to-remove are the answer; "remove everything outside this cell" would help.
- **Double lines and hollow lettering** make thin sliver cells. They merge by size, but the
  wire should run down the middle of the pair, not along one side.
- **Free strokes** attached to a wall at one end are partly swallowed by the wall's margin.
- **Wobble and physical limits**: no curve fitting to a bend radius, no land / gap check yet.
- **The crop is a free box.** No perspective correction; the picture is assumed upright.

Source of outlines: drawings found online are someone's work (the samples carry a site
watermark) of someone else's characters. The repository rule stands: no third-party art in
tests, demo data or docs. For a public site the owner should decide what the upload notice says.

# Part B. Colour artwork (experiment, not on the roadmap)

## B1. What V1 does on real cards

V1's interpreter had only ever seen synthetic flat-colour drawings with bold ink lines. On
2026-12-01 it was run for the first time on five real card scans supplied by the owner (one
324 x 450 px, four about 200 x 270 px; classic-era frames; watercolour-style and CG art,
two holofoil). Software only; judged by eye.

| Card art | V1 result |
|---|---|
| CG dragon on a fiery background | Illustration panel not found. 3 wires, none on the subject |
| Round pink creature, holofoil | 6 wires, 5 rated hard, little relation to the subject |
| Yellow mouse in a forest | Panel roughly found; 17 wires trace background blobs; the subject is one empty cell; a stray loop in the text box |
| Dark dragon, pale psychic creature | 21 to 25 wires following background texture |

Why: V1 assumes dark ink is wire. Most card art has thin or no ink, soft shading and painted
backgrounds, and at these resolutions no stroke is "bold". An independent audit also found
that a 3 degree rotation silently breaks V1's panel search (`research/v1_audit.md`).
This is a wrong premise, not a tuning problem.

## B2. The colour-hierarchy experiment

```
crop the illustration (layout template)      layout.py
resample to 640 px wide
flatten (mean shift + bilateral)             keeps colour steps, removes texture and holo sparkle
700 SLIC superpixels
greedy Ward merge on mean Lab colour         hierarchy.py; every merge recorded
cut at 60 cells, smooth shapes, absorb cells under 3 mm2  -> base cells
rebuild the merge tree on the base cells
trace exact shared boundaries                arcs.py; simplify 0.12 mm, corner-cut smoothing
give each wall the level at which its two cells merge
```

About 1.5 s per card natively. Colour is the evidence; ink is not required. On the same five
scans the default draft (about 20 cells) shows the subject's main colour areas on every card:
both wings, mouth and belly of the dragon, the mouse against the forest, the pale creature
against the dark field. That is a usable starting point where V1 had none. It is not yet a
good pattern.

## B3. What it gets wrong (observed)

- **Same-colour boundaries.** Orange dragon on orange fire: the body outline is partly
  missing because there is no colour step. This is the main failure.
- **Small features.** Eyes, claws and mouths vanish at 200 px input; the engine warns below
  8 px/mm. They also lose to the 3 mm2 minimum cell.
- **The background gets as much attention as the subject.** Nothing says the subject matters
  more, so background blobs take a share of the wire budget.
- **Wobble.** Walls follow superpixel edges. There is no curve fitting to a bend radius and
  no check of land or crossing after smoothing.
- **The crop is a fixed template** measured by eye, so slivers of the card frame appear as
  cells along the window edge. The picture is assumed upright and already cropped to the card.
- **Flat areas are over-split at maximum detail** (60 cells are always produced).

## B4. If this is ever picked up again

1. **Subject as evidence, user-confirmed.** A salient-object model (IS-Net general, tried
   locally) found the subject on two of five cards and missed on three, so it cannot be a
   gate. Plan: click-to-segment (a small SAM-family model in the browser, or a box drag),
   used as a hard boundary in the merge (`build_merge_tree(forbid=...)` exists for this) and
   as a weight that keeps detail inside the subject and merges the background early.
2. **Card rectification with user-confirmed corners** and a draggable art box, replacing the
   fixed template.
3. **More evidence terms in the merge cost**: gradient strength along the shared boundary,
   so a thin dark outline between two similar colours still counts.
4. **Geometry**: fit curves with a minimum radius, then gap / land / crossing repair. V1's
   passes in `simplify.py` are the starting point.
5. **Protected features**: tap a cell to keep it at every detail level (eyes).
6. **Better input**: ask for 600 px or more across the illustration. Whether to offer a
   "pick your card" lookup of higher-resolution images is an owner decision (`DECISIONS.md`, Q5).
7. **Optional model labelling** of numbered regions (eye, flame, background) to set
   importance. Hosted, so opt-in at most (Q4).

## B5. Measuring it

- Fill error against wire count: render the filled design, compare with the flattened art,
  plot against the number of wires. The knee is the target.
- Constraint violations at the default detail.
- **Edits to acceptable**: how many ops the owner needs before they would build it. The op
  log already records this; it is the number the product exists to drive down.

Sources and alternatives considered: `research/interpretation.md` (many items there are
unverified; licences of any model must be checked before it ships).
