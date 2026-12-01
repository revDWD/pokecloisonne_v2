> Raw report from a sub-agent, 2026-12. Source material; `docs/ROADMAP.md` and `docs/DECISIONS.md` win where they differ.

# V2 manufacturing kit: STL fixtures, first piece built and run (2026-12-01)

Ran = executed in this sandbox. Inferred = read from code, not executed.

## 1. The pattern_data.scad contract (read from V1 cloisonne/cad.py, cad/*.scad)
| variable | shape / units | used by |
|---|---|---|
| pattern_name | string, label text and echo | wire_set_jig (underside label); echoes |
| pat_card_w, pat_card_h | mm, must equal config.scad card_w/card_h (63.5 x 88.9); asserted by check_pattern() | every pattern part (jig, stamp, mandrels, pin_jig) |
| frame_rects | [[x,y,w,h,corner_r] x N] CENTRE-LINE rectangles, order [outer, middle, window] | wire_set_jig (grooves; is_perimeter() by geometry, not index), frame_mandrels (one block per rect), transfer_stamp (ridges), pin_jig (engraved guide) |
| wires | list of polylines [[x,y],..], mm, front view. Closed loops repeat the first point. Butted ends already shortened by butt_gap 0.25 | wire_set_jig, transfer_stamp, pin_jig (pattern_2d), kink_reliefs() |
| pins | [[x,y],..] pin centres | pin_jig only |

Coordinates: V1 is Y UP from the card's lower-left; V2 art is Y down from the window's top-left. card_x = 8.25 + x*sx, card_y = 88.9 - (8.0 + y*sy). Window rect Y-up is [8.25, 44.9, 47, 36], which equals V1's demo.
Not in the file (so not needed): per-wire ids or classes, closed flag (closedness is detected by first==last point in kink code), bend data. V1's wire_class/priority data stays in pattern.json and no .scad reads it. Internal V1 rules: points >= 0.3 mm apart (geom.MIN_SPACING, a spec), 1200 point budget (warning only), 2 dp for wires, 3 dp for frames.
Parts that need the pattern: wire_set_jig (+_front, _clear), frame_mandrels (frames only), transfer_stamp, pin_jig (+_printed_pins). The other 7 parts never include pattern_data.scad.

## 2. Implementation (web/src/core/scad.ts, scad.test.ts)
`patternDataScad(design, state, name)` plus exported `patternData`, `scadWires`, `stitch`, `findPins`, `SCAD_DEFAULTS`.
- chainWires -> each chain's walls stitched into one polyline (path or cycle; join point written once; closed loops repeat first point; throws if a chain is not contiguous).
- Butt rule (derived, V1's 0.25 mm): an open end that shares its point with another wire-wall end, or lies within 0.3 mm of the window edge, is shortened 0.25 mm. Assumption: V2 T-stems end exactly at a split node of the through wire.
- Point thinning to >= 0.3 mm (V1 spec), 2 dp rounding.
- Pins: port of V1 find_pins (turn > 35 deg at a vertex, pin on inside of bend, 2.6 mm apart, max 60, inside card).
- Frames from CARD: outer [0.14,0.14,63.22,88.62,3.035], middle [3.861,3.861,55.778,81.178,0], window [8.25,44.9,47,36,0]; test asserts the string equals V1's demo line.
Tests (8, all pass; tsc clean): variables present, frame equality with V1, Y-flip of a known point and all points inside the window, wire count == chainWires count, each chain continuous with every wall covered once and loops closed, no NaN/Infinity, spacing >= 0.3, name sanitising. One test writes scratch files when SCAD_OUT is set.

## 3. Feasibility run (ran): openscad-playground 2.4.0 wasm (OpenSCAD 2025.03.25), node, V1 .scad files UNMODIFIED
Pattern: V2 demoInk, default level: 5 wires / 290 points / 2 pins. Variant "all" (state.level = -Infinity: every wall a wire): 11 wires / 328 points / 4 pins.
Both patterns built with rc 0, no warnings, for wire_set_jig, pin_jig, pin_jig_printed_pins, frame_mandrels, transfer_stamp, registration_tray (+ wire_set_jig_front, _clear, registration_tray_tall for verify). No OpenSCAD errors, no assert failures.
Default pattern, seconds (Manifold / CGAL), binary STL size, bbox mm, watertight (trimesh, ran):
| part | Manifold | CGAL | KB (CGAL) | bbox | watertight CGAL / Manifold |
|---|---|---|---|---|---|
| wire_set_jig | 0.59 | 30.3 | 619 | 74.4 x 99.4 x 8.65 | yes / NO |
| pin_jig | 0.13 | 3.8 | 273 | 83.5 x 108.9 x 4.0 | yes / yes |
| pin_jig_printed_pins | 0.21 | 4.9 | 286 | 83.5 x 108.9 x 6.49 | yes / yes |
| frame_mandrels | 0.05 | 2.4 | 82 | 199.16 x 96.34 x 4.6 (3 bodies) | yes / yes |
| transfer_stamp | 0.23 | 7.7 | 294 | 80.9 x 94.3 x 4.2 | yes / NO |
| registration_tray | 0.12 | 3.2 | 104 | 78.4 x 103.4 x 4.4 | yes / yes |
Four-part pattern kit: 0.99 s Manifold, 46.2 s CGAL. "all" variant: jig 0.51 / 28.8 s, stamp 0.18 / 8.1, pin 0.15 / 4.4; same watertight pattern (Manifold fails the jig and stamp). Module init 0.03-0.06 s per instance.
cad/verify.py (V1, unmodified, run with CLOISONNE_STL_DIR and the V2 pattern file as argument, CGAL STLs): "RESULT: ALL OK" for the default pattern (all checks incl. groove width 0.53, mirroring, datum pads, band notches, front/clear jig variants, tall tray) and "ALL OK (1 variant checks SKIPPED)" for the "all" pattern (front variant not built). Manifold STLs: 4 FAILURES, all the watertight check on the jig family and stamp, same as the earlier spike. Note verify.py checks only that the pattern is carved where the pattern says; it cannot judge whether the pattern is good.
Not run: native OpenSCAD 2021.01 (not installed), a browser, a phone, Web Worker, V1 reference-STL comparison for this pattern, tolerance_coupon/press_block/glue_spreader/transfer_coupon/carrier/glue parts.

## 4. Data gaps found
1. pins: V1 places pins at single vertices turning > 35 deg. V2's smooth, densely sampled curves rarely turn that much at one vertex, so the demo gets 2 pins for 5 wires (V1 demo: 15). The port runs but the rule is wrong for V2 geometry: needs a rule on cumulative turn / bend radius over about pin_d (V2 has pathMetrics with radius). Pins only affect pin_jig.
2. kink reliefs: 0 relieved (17 "not relieved" with all walls). Same cause; not an error.
3. wire classes, priority, bend data: not read by any .scad, nothing to supply.
4. butt/frame touch: derived rule above; unverified on drawings where a wire meets the window frame (V2 walls may not end on the frame at all; check once real art is traced).
5. point budget: V2 demo is 290-328 points, far below 1200. Real art is unknown; V2 has no max_points control. Spike numbers (earlier doc): Manifold jig 2.6 s at 2490 points, CGAL 94 s and about 380 MB.
6. min land / spacing: V2's review has min_width 1.1 mm (V1 min_gap) and a crossing check; the jig has no assert for groove walls thinner than min_wall between wires, so near-parallel wires closer than ~1 mm would give a jig with sub-0.45 mm land silently. The V2 review must be a hard gate for STL export (or warn).
7. free wires (the mouth stroke) are ordinary wires to the .scad; a free wire in a V1 jig has nothing locating it (V1 rule 4: will not stand). Only a warning item.
8. card size and frame inputs are CARD constants; changing them needs config.scad edits (assert catches mismatch).

## 5. Ordered remaining work before STLs enter the kit
1. Fix pin placement for smooth curves (gap 1); decide kit scope (pin_jig optional).
2. Make the review a gate for export (gap 6), and check real art that touches the window frame and T junctions (gap 4); add a test with a wire ending on the window edge and a T.
3. Decide the engine: CGAL for the final (watertight, verify.py-proof) and Manifold only as preview; Manifold cannot be the final STL (jig, stamp not watertight; slicers usually repair, but the gate fails). Or fix with .scad eps changes / mesh repair, and re-test.
4. Worker: bundle openscad.wasm (9.6 MB, 2.9 MB gzip), all 10 .scad files (about 60 KB as text) written into the wasm FS per run, one fresh instance per part (callMain is single use), fonts.conf plus NotoSans-Regular.ttf (about 0.5 MB) or labels are silently dropped, pass wasmBinary/locateFile, binary STL via --export-format=binstl, parse assert/ERROR lines from the log into the UI. Needs a worker file and a Vite asset entry; none exists.
5. Progress and cancel: callMain is blocking inside the worker, no progress events; progress is per part, cancel = terminate the worker and recreate it. CGAL jig 30 s at 5 wires, up to minutes (and about 380 MB) at 2500 points: on phones run Manifold preview and offer CGAL as an explicit step, or offload to a server container.
6. Pre-build the pattern-independent parts at deploy: registration_tray (+tall), tolerance_coupon, press_block, glue_spreader, transfer_coupon, carrier (7 of 14). Ship them as static STLs, including the bench-frozen tray; saves roughly 3 s CGAL each and removes user-side risk.
7. Licence: OpenSCAD is GPL-2.0-or-later. Shipping the wasm is distribution: ship it as a separate file loaded only by a worker (no bundling into app JS), include licence text and an offer of the exact source (link plus a mirrored tarball), name the version. Output STLs are not covered. Not legal advice. V1 repo has no licence chosen yet; the .scad files become public if served.
8. CI: a node job (this harness) that builds the demo with pinned wasm hash, runs trimesh watertight + bbox checks on CGAL output, and runs V1 cad/verify.py against it (needs python, trimesh, numpy and a checkout or vendored copy of verify.py; V1 is read-only so vendoring needs the owner's agreement). Add the scad.test.ts text as a golden against V1's demo line.
9. Kit integration: add the STLs to the zip in main.ts, a "Generate fixtures" step separate from the instant kit, a note that fixtures are software-checked, not bench-tested (AGENTS rule 2), and a version string for the engine in the kit README.

Files: scratch <scratch>/fixtures/ (run.mjs, mesh.py, pattern_data.scad, pattern_all.scad, stl/, logs run_*.log, mesh.log).
