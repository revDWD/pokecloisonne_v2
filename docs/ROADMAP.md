# Roadmap

Revised 2026-12-01 for the outline pivot. Order of importance, by the owner: the editor first,
manufacturability tools second, the kit third. Automatic interpretation of colour artwork is
not on this list.

| # | Milestone | Delivers | Depends on |
|---|---|---|---|
| M0 | Foundation (done) | Research, design graph, editor slice, CI definition | |
| M0.5 | Pivot (done) | Outline route, crop step, wire chaining, revised architecture | |
| M1 | On the web | Outline route ported to a Web Worker with the Python output as test fixtures; static deploy behind Access; autosave; resolution gate | Q1; the owner runs or authorises the first deploy |
| M2 | An editor that can fix an outline | Close a gap, add a wire, split a cell (one gesture: a stroke from line to line); merge by tapping two cells; protect a cell; clear a region; whole-card view with the three frame wires; pinch zoom and a loupe | |
| M3 | Formable and checkable | Curve fitting to the bend radius; land, gap, bend, crossing and free-stroke checks from one process profile; problems on the canvas with one-tap fixes; relative effort overlay (no minutes) | |
| M4 | The kit | `pattern_data.scad`; openscad-wasm worker with V1's `.scad` and `verify.py` in CI; templates, cut list, assembly guide, reports; zip in the layout of the brief | Q2, Q3, Q5 |
| M5 | Others can use it | Upload notice, limits, build-feedback form for calibration, help text for finding and preparing outlines | Q4 |

Standing, alongside: V1's bench validation round 2 (mandrels, inverted transfer, flush outer
loop) is still open and no software can close it.

Risks to watch:

- Outlines found online vary: thin grey lines, JPEG noise, gaps, double lines, watermarks.
  Collect twenty real ones locally before M2 and let them set the editing priorities.
- M3 rewrites rules that V1 has in Python. Generate fixtures from V1 for every rule ported.
- openscad-wasm has only been run in node; CGAL on a phone is untested.

Parked research (no dates): colour artwork interpretation (`INTERPRETATION.md`, part B).
