# Roadmap

Each milestone ends with something a person can try. Order is by what most reduces the
number of edits between the draft and a pattern worth building.

| # | Milestone | Delivers | Depends on |
|---|---|---|---|
| M0 | Foundation (done 2026-12-01) | Research, architecture, engine interpreter, editor slice, CI definition | |
| M1 | See it on the web | Phase 0 deploy behind Access; autosave to IndexedDB; real-card evaluation set kept locally with a script that renders all drafts side by side | owner runs or authorises the first deploy |
| M2 | Right picture, right subject | Corner handles and art box; click-to-segment subject used as merge evidence; background merged early; protected cells (eyes); edge-strength evidence | higher-resolution scans from the owner |
| M3 | Formable geometry | Curve fitting to the bend radius; gap, land and crossing repair; process profile as data; live checks in the editor read the same numbers | |
| M4 | Full editing | Add a wire, split a cell, merge by tapping two cells, simplify a region, one-tap fixes for flagged problems | M3 |
| M5 | Manufacturing package | `/api/pattern` wrapping V1 review and documents; openscad-wasm worker with V1 `.scad` and `verify.py` in CI; kit zip in the layout of the brief | Q3, Q6, Q8 |
| M6 | Hosted engine | Engine Container, upload on the live site | Q1, Q2 |
| M7 | Public | Turnstile, limits, privacy note, build-feedback form for calibration | Q7 |

Standing, alongside: V1's bench validation round 2 (mandrels, inverted transfer, flush outer
loop) is still open and no software can close it.

Spikes worth a day each: the engine under Pyodide in a browser (could remove the Container);
openscad-wasm CGAL on a phone; SAM-family click segmentation on card art.
