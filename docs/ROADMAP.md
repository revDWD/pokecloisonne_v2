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

## Product direction (owner, 2026-12): from card tool to manufacturing platform

Every item is judged by one question: does it reduce the work needed to build a real piece?

### A. Close the manufacturing loop (the owner's first priority, 2026-12)

Milestone: upload outline, edit, export full kit, print fixtures, build a real piece.

| Step | State |
|---|---|
| A1 Forming pins placed by bend geometry | Done (software): 11 pins on the demo where V1's rule gave 2 |
| A2 Tooling gate | Done (software). Since the owner's first export it reports but never withholds the jig (D21) |
| A3 Fixtures built in the browser (CGAL, Web Worker, progress, cancel) | Done; verified in Chromium on the production build |
| A4 Pattern-independent parts prebuilt, with manifest | Done; registration tray identical to V1's reference (volume within 0.002 mm3) |
| A5 STLs, print guide and assembly guide in the zip; GPL notice | Done |
| A6 CI builds the demo fixtures, runs `verify.py`, fails if prebuilt parts go stale | Written; not yet run on GitHub |
| A6b Build sheet, one wire order (loading order), small-loop note | Done (software), from `PRODUCT_REVIEW.md` items 1 and 2. No numbers on the jig (owner: too crowded) |
| **A7 The owner prints a kit and builds a card** | **Not done. Nothing above is validated until this happens** |
| A8 Detail formers for small closed loops (`docs/DETAIL_FIXTURES.md`) | Designed; `cad/detail_formers.scad` is untested and unrendered; first step is a 30-minute coupon print |

Measured: full kit for the demo in 42 s; for a real outline (26 wires, 738 points) in 66 s; for
another at the richer default detail (67 wires, 1,081 points) in 103 s. Nine STLs, all
watertight. That last pattern has 4 places where grooves merge; they are reported.

Known gaps before A7: the wall between grooves near a shallow joint tapers to nothing (allowed,
reported); V1's pin holes are 1.6 mm against 2.0 mm printed pins (unchecked); the guide's glue
quantity and every step after the first press are untested; no build has been tried on a phone.

### B. SVG as a preferred input (evidence in `research/svg.md`)

Measured: the raster engine already places wires a mean 0.016 mm from the true vector centre
line, for both stroke-based and traced (fill-based) SVGs, and a higher working resolution adds
nothing. Building cells directly from vector paths was tried and is fragile (exact-touch
curves fail to split cells; real gaps are not healed). So SVG paths are not needed for
precision. What SVG does offer is cleanliness and one real geometric gain: sharp tips, which
the raster route shortens by about 0.3 mm.

| Step | What |
|---|---|
| B1 | SVG triage on load: say what kind of file it is (line drawing, traced drawing, picture wrapped in an SVG, colour art); drop text, hidden layers, duplicates and specks; crop straight from the vector |
| B2 | Only if the owner's files show shortened tips or lost curls: keep cells from the raster, take each wire's shape from the vector path |
| B3 | Not planned: full vector ingestion |

Needed from the owner: two or three of the SVG files, including the worst one.

### C. Cloisonné styling pass

Shipped as an experimental checkbox. It is stronger smoothing with corners up to a right angle
rounded. Measured on two real outlines: sharp folds 58 to 21 and 21 to 13, cells unchanged, no
crossings. Known defects: the colour preview does not follow the moved wires; small closed
shapes are deliberately left alone. To become a real feature it needs: a strength control, the
preview redrawn from the wires, tangent-continuous joins where one wire runs through a
junction, and the owner's judgement on what "cloisonné-like" should look like on real pieces.

### D. Cloisonné Studio (general pieces, no card)

The engine, editor, review and kit text do not depend on the card except through three places:
the 47 x 36 mm window, the three frame wires, and the fixtures. Plan: a **piece profile**
(outline shape and size in millimetres, border wire or none, wire size) chosen at the start;
the card is one profile. Studio is then a second entry page on the same code. Fixtures are the
hard part: V1's tray and mandrels are card-specific, so Studio kits start with pattern,
template, cut list and wire jig only. Do this after A, so the tooling path is proven on the
card first.

### Suggested order

Owner's order (2026-12): tooling, gating, the first physical build (A7), then the styling
pass, then SVG triage if needed, then Studio. No new workflows until A7 has happened.

Standing, alongside: V1's bench validation round 2 (mandrels, inverted transfer, flush outer
loop) is still open and no software can close it.

Risks to watch:

- Outlines found online vary: thin grey lines, JPEG noise, gaps, double lines, watermarks.
  Collect twenty real ones locally before M2 and let them set the editing priorities.
- M3 rewrites rules that V1 has in Python. Generate fixtures from V1 for every rule ported.
- openscad-wasm has only been run in node; CGAL on a phone is untested.

Parked research (no dates): colour artwork interpretation (`INTERPRETATION.md`, part B).
