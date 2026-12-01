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

### A. Printable tooling in the kit (highest value; evidence in `research/fixtures_v2.md`)

Today the kit contains no STL and no OpenSCAD. Measured in node, not in a browser: V1's
unchanged `.scad` files build from a V2 pattern through `web/src/core/scad.ts`
(wire jig, pin jig, frame mandrels, transfer stamp; watertight with CGAL in about 46 s for a
5-wire demo, about 1 s with Manifold but not watertight; V1's `verify.py` passes).

| Step | What |
|---|---|
| A1 | Pin placement for smooth curves (V1's rule finds 2 pins where its own demo had 15) |
| A2 | Review becomes a gate for tooling: no crossing, no grooves closer than the printable land |
| A3 | openscad-wasm in a Web Worker: `.scad` files and a font bundled, one part at a time, progress, cancel, errors shown |
| A4 | Pattern-independent parts prebuilt once: registration tray, tolerance coupon, press block, glue spreader |
| A5 | STLs and the assembly guide in the zip, labelled not bench-tested; GPL notice and source offer for the OpenSCAD build |
| A6 | CI builds the demo kit and runs V1's `verify.py` (needs the owner's agreement to copy V1's `cad/` here) |
| A7 | The owner prints one kit. Nothing before this is validated |

Risk: CGAL time and memory grow fast with point count (an earlier spike: 94 s at 2,500 points).
Real card patterns have not been built yet.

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

A1 to A5 (tooling in the kit), then B1 (SVG triage), then C made real, then D. A7 (a real
build) should happen as early as the owner is willing.

Standing, alongside: V1's bench validation round 2 (mandrels, inverted transfer, flush outer
loop) is still open and no software can close it.

Risks to watch:

- Outlines found online vary: thin grey lines, JPEG noise, gaps, double lines, watermarks.
  Collect twenty real ones locally before M2 and let them set the editing priorities.
- M3 rewrites rules that V1 has in Python. Generate fixtures from V1 for every rule ported.
- openscad-wasm has only been run in node; CGAL on a phone is untested.

Parked research (no dates): colour artwork interpretation (`INTERPRETATION.md`, part B).
