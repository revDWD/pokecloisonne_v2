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

### A. The manufacturing loop (workflow decided at the bench, 2026-12-03)

Workflow: pattern, edit, review, stamp onto the blank, form wires against the stamped pattern
and the build sheet, assemble on the card (D26). First things proven at the bench in V2: the
registration tray and stamping work; hand placement on the stamped blank beats jig transfer;
sharp folds are easy.

| Step | State |
|---|---|
| Fixtures built in the browser; prebuilt standard parts; print guide; build sheet with one wire numbering | Done |
| Kit reworked for stamp-and-place: no interior wire jig, frame-only jig to try, guide rewritten, post sizes on the build sheet | In progress (2026-12-03) |
| The owner builds a complete card with the new kit | Not done |
| Whether a frame-only jig helps, against forming the three loops on the mandrels and placing them on the stamped lines | Open: for the owner to try |
| Stamp quality on dense patterns (ridges at a 0.4 mm nozzle) | Open: the owner's stamps worked; not measured |

Shelved by decision: wire budget and tiers (D28); loop formers, pin-base hardware and
primitive-shape fixtures (D29); the all-wires transfer jig (D27).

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

**Built (2026-12-11).** The checkbox is now a strength slider, recorded as an op. It covers:
arc and line fitting with a minimum radius, decisive folds, one tangent through junctions,
butts turned toward square, ideal small closed shapes, deliberate free ends, a hard limit
against the drawn line, and the colour preview redrawn from the moved wires. Details and
numbers: `INTERPRETATION.md` A2c; the study behind it: `research/wire_style.md`.

Second pass (2026-12-11) on the 71-picture DCT test set, 213 machine-drawn outlines: fixed added
crossings, changed free lines, lopsided circles and folded petal tips. A blind review preferred
0.3 most often; 1.0 was best on some drawings and worst on more. Open: clusters of tiny cells,
flattened scallops and waves, angular wavy leaf edges.

Waiting for the owner's judgement on real outlines:
- the default strength (0.3 is the measured safe choice);
- folds against round humps;
- T against tangent-Y junctions.

Not built:
- even gaps between near-parallel wires;
- clothoid or spiral ends;
- the Python copy.

### D. Cloisonné Studio (general pieces, no card)

Superseded in detail by the 2026-12-05 proposal, `STUDIO_PROPOSAL.md` (not yet decided by the
owner). The paragraph below is the original sketch.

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
