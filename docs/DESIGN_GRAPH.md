# The design graph

**Current: `design-graph/0.3`, an in-memory object in the browser** (`web/src/core/graph.ts`,
type `Design`). It is derived from the ink and never stored. Differences from the 0.2 JSON
below (which the Python reference still writes): `label_map.labels` is an `Int32Array`, not a
PNG; there is no `source`, `options` or `merges`; `stroke_px` is added; the window is exactly
47.0 x 36.0 mm.

What is stored is the **project file** (`pokecloisonne-project/0.3`):

```jsonc
{ "format": "pokecloisonne-project/0.3", "name": "...",
  "ink": { "width": 940, "height": 720, "mm_per_px": 0.05, "runs": [1203, 4, 936, ...] },   // alternating white, ink
  "ops": [
    { "op": "set_level", "level": 1.73 },
    { "op": "set_wall", "at": [12.4, 8.1], "wire": false },     // the line nearest this point (within 1.5 mm)
    { "op": "reset_wall", "at": [12.4, 8.1] },
    { "op": "add_stroke", "points": [[3.0, 4.0], [5.5, 4.2]] },   // painted into the ink; closes gaps, splits cells
    { "op": "merge", "a": [10, 10], "b": [14, 10] },             // every wire between the two cells goes
    { "op": "set_color", "at": [10, 10], "color": "#d9482b" },
    { "op": "set_style", "on": true, "strength": 0.6 } ] }               // wire styling, 0 (off) .. 1; on:true alone means 0.6
```

An op whose place no longer matches anything is skipped and counted (`unresolved`).
The wire rule, levels, free strokes and `closed` below apply unchanged.

## Reference: the 0.2 JSON written by the Python engine

The contract between the engine and the editor. Coordinates are millimetres in the art
window, origin top-left, x right, y down.

```jsonc
{
  "schema": "design-graph/0.2",
  "kind": "outline",                      // or "colour" (experimental route)
  "window_mm": [47.27, 36.18],            // width is fixed by the card; height follows the crop
  "source": { "image_px": [324, 450], "art_box_px": [34, 56, 290, 241], "art_box": [0.105, 0.125, 0.895, 0.535], "layout": "classic", "px_per_mm": 5.42 },
  "options": { ... },                       // the InterpretOptions used, for reproducibility
  "cells": [                                // base cells: the finest regions the editor can reach
    { "id": 1, "color": "#e58a2f", "area_mm2": 41.2, "centroid": [8.1, 6.3] }
  ],
  "walls": [                                // one per pair of neighbouring base cells per shared stretch
    { "id": "w001", "a": 1, "b": 4, "level": 2.31, "closed": false, "free": false, "length_mm": 12.4,
      "points": [[10.2, 0.0], [10.4, 1.1], ...] }
  ],
  "merges": [ { "a": 3, "b": 9, "id": 61, "level": 0.12 } ],   // the full merge record, in order
  "default_level": 1.7321,                  // outline: sqrt(minimum fillable cell, 3 mm2)
  "max_level": 9.4,
  "label_map": { "width": 640, "height": 490, "mm_per_px": 0.07386, "png_base64": "..." },
  "warnings": [ { "code": "low_resolution", "px_per_mm": 5.4, "message": "..." } ]
}
```

Rules:

- **Wire rule.** A wall is wire when `overrides[wall.id]` says so, otherwise when
  `wall.level > level`. Cells joined across every non-wire wall form one colour cell.
- **Level**, outline route: a length in mm. At level L every cell smaller than L x L mm2 has
  been absorbed into the neighbour with the longest shared border, and every free stroke
  shorter than 3 L mm is gone. Colour route: `sqrt(Ward cost / pixels)`, an ordering only.
  Treat the distinct values as slider stops.
- **Free strokes** (`free: true`, `a == b`) are ink that encloses nothing: a mouth, a whisker.
  They never join or split cells. They are wires that do not stand unaided; the review must
  say so.
- **Cell colours** on the outline route are arbitrary tints that tell neighbours apart. An
  outline carries no colour.
- **Walls end at junctions** of the base partition. Two walls of the same wire meet at a point
  where exactly two wire ends coincide; the editor chains them (`chainWires`).
- **`closed`** is true only for an island (a loop with no junction on it). A loop that leaves
  and returns to the same junction is an open wall whose two ends coincide.
- **`source.art_box`** is in fractions of the uploaded picture; `art_box_px` refers to the
  picture as the engine saw it, which is downscaled above 4000 px.
- **Wall ids** are assigned in trace order and are stable only for one interpretation.
  Re-interpreting produces a new design; replaying old ops onto it needs geometric matching,
  which is not built.
- **`label_map`** holds the base cell id of every pixel (8-bit PNG). The editor recolours it
  through the cell groups to draw fills. It does not follow the smoothed walls exactly; the
  difference is hidden under the wire, and where there is no wire the two sides are the same
  colour.
- The art-window frame is not a wall. Frame wires come from the card, as in V1.

Project file (`pokecloisonne-project/0.1`): `{ "format", "design", "ops" }`. Ops:

```jsonc
{ "op": "set_level", "level": 2.31 }
{ "op": "set_wall", "wall": "w014", "wire": false }
{ "op": "reset_wall", "wall": "w014" }
```

Planned for 0.3: `add_wall` and `close_gap` ops carrying their own geometry, a `protected`
flag on cells, user-chosen cell colours, junction list, a process profile reference.
