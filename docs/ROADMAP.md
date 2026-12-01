# Roadmap

Revised 2026-12-01 for the outline pivot. Order of importance, by the owner: the editor first,
manufacturability tools second, the kit third. Automatic interpretation of colour artwork is
not on this list.

| # | Milestone | Delivers | Depends on |
|---|---|---|---|
| M0 | Foundation (done) | Research, design graph, editor slice, CI definition | |
| M0.5 | Pivot (done) | Outline route, crop step, wire chaining, revised architecture | |
| M1 | In the browser (done, except the deploy) | Outline engine in TypeScript; quality gate; autosave; project file. **Remaining: the first static deploy behind Access** | the owner runs or authorises the deploy |
| M2 | An editor that can fix an outline (mostly done) | Done: remove / restore a wire, draw a wire (close gap, split cell, free wire), gap suggestions, merge cells, colour cells, whole-card view with frame wires, warnings on the canvas, pattern SVG. **Remaining:** erase part of a line, clear everything in a region, protect a cell from the slider, zoom and loupe, touch testing on a tablet, native SVG path input | twenty real outlines to set priorities |
| M2.5 | First-use refinements (done) | Crop geometry and card preview, quiet review mode, kit export (pattern stage), clearer save | |
| M3 | Formable and checkable (in progress). Done: bend-aware smoothing, crossing and tight-curve checks, sliver and free-wire cleanup. Measured on three real outlines at the default detail: wires 41 to 38, 60 to 45, 34 to 31; wire length down 3 to 18 %. Remaining: | Curve fitting to the bend radius; crossing and land checks; bends and kinks per wire; one process profile as data; one-tap fixes; relative effort overlay (no minutes) | |
| M4 | The kit, completed | Zip with pattern, template, preview, cut list and report exists. To add: `pattern_data.scad`; openscad-wasm worker with V1's `.scad` and `verify.py` in CI; print template, cut list, assembly guide, reports, colour plan; zip in the layout of the brief | Q2, Q3, Q5 |
| M5 | Others can use it | Upload notice, help for finding and preparing outlines, build-feedback form for calibration | Q4 |

Standing, alongside: V1's bench validation round 2 (mandrels, inverted transfer, flush outer
loop) is still open and no software can close it.

Risks to watch:

- Outlines found online vary: thin grey lines, JPEG noise, gaps, double lines, watermarks.
  Collect twenty real ones locally before M2 and let them set the editing priorities.
- M3 rewrites rules that V1 has in Python. Generate fixtures from V1 for every rule ported.
- openscad-wasm has only been run in node; CGAL on a phone is untested.

Parked research (no dates): colour artwork interpretation (`INTERPRETATION.md`, part B).
