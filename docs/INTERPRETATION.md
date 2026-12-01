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
