# The design graph (`design-graph/0.1`)

The contract between the engine and the editor. Coordinates are millimetres in the art
window, origin top-left, x right, y down.

```jsonc
{
  "schema": "design-graph/0.1",
  "window_mm": [47.27, 36.18],            // width is fixed by the card; height follows the crop
  "source": { "image_px": [324, 450], "art_box_px": [34, 56, 290, 241], "art_box": [0.105, 0.125, 0.895, 0.535], "layout": "classic", "px_per_mm": 5.42 },
  "options": { ... },                       // the InterpretOptions used, for reproducibility
  "cells": [                                // base cells: the finest regions the editor can reach
    { "id": 1, "color": "#e58a2f", "area_mm2": 41.2, "centroid": [8.1, 6.3] }
  ],
  "walls": [                                // one per pair of neighbouring base cells per shared stretch
    { "id": "w001", "a": 1, "b": 4, "level": 2.31, "closed": false, "length_mm": 12.4,
      "points": [[10.2, 0.0], [10.4, 1.1], ...] }
  ],
  "merges": [ { "a": 3, "b": 9, "id": 61, "level": 0.12 } ],   // the full merge record, in order
  "default_level": 1.87,                    // suggested starting detail (about 20 cells)
  "max_level": 9.4,
  "label_map": { "width": 640, "height": 490, "mm_per_px": 0.07386, "png_base64": "..." },
  "warnings": [ { "code": "low_resolution", "px_per_mm": 5.4, "message": "..." } ]
}
```

Rules:

- **Wire rule.** A wall is wire when `overrides[wall.id]` says so, otherwise when
  `wall.level > level`. Cells joined across every non-wire wall form one colour cell.
- **Level** is `sqrt(Ward cost / pixels)`: a Lab colour distance scaled by region size. It is
  an ordering, not a physical quantity. Treat the distinct values as slider stops.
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

Planned for 0.2: per-wall evidence terms (colour step, edge strength, subject boundary),
cell labels and a `protected` flag, `add_wall` / `split_cell` ops with their own geometry,
junction list, a process profile reference.
