# Artwork interpretation

## 1. What V1 does on real cards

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

## 2. What V2 does instead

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

## 3. What it gets wrong (observed)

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

## 4. Next steps, in order of expected value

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

## 5. Measuring progress without a reference outline

- Fill error against wire count: render the filled design, compare with the flattened art,
  plot against the number of wires. The knee is the target.
- Constraint violations at the default detail.
- **Edits to acceptable**: how many ops the owner needs before they would build it. The op
  log already records this; it is the number the product exists to drive down.

Sources and alternatives considered: `research/interpretation.md` (many items there are
unverified; licences of any model must be checked before it ships).
