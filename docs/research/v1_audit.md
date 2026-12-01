> Raw report from a research sub-agent, 2026-12-01. Source material for the documents in `docs/`, not reviewed line by line.
> Where it disagrees with `docs/DECISIONS.md`, the decision log wins. Items it marks unverified are unverified.

# PokeCloisonne V1 code audit for V2 (read-only audit, /home/user/pokecloisonne)

Environment: Python 3.13, numpy 2.5.3, opencv 5.1.0, scikit-image 0.26, scipy 1.18, shapely 2.2, svgpathtools 1.8, matplotlib 3.11. No OpenSCAD installed here (so `build` not run). Nothing in the repo was modified (tests wrote to temp dirs; checked by mtime). Outputs and scripts: `<scratch>/audit/` (time_stages.py, perturb.py, prof.py, *.log, demo_out/, trace_cactus/).

Evidence labels: MEASURED (I ran it), READ (from code), UNVERIFIED (from memory or docs, not checked).

---------------------------------------------------------------------------
## 1. Module map

Total package 11,569 LOC (cloisonne/ + tools/cmp.py). Core pipeline is ~6,000 LOC; ~2,700 is CAD/CLI/package/project/demo plumbing.

"Pixels" = touches opencv/skimage/scipy rasters. "API" = how close to bytes/arrays in, JSON-able out.

| module | LOC | purpose | 3rd-party imports | pixels? | I/O / subprocess / mpl | function-level API |
|---|---|---|---|---|---|---|
| model.py | 672 | dataclasses: CardSpec, WireSpec, PatternParams, RawGeometry, Pattern, Review; frame derivation | numpy (lazy) | no | none | Excellent. `to_dict/from_dict` on everything except RawGeometry |
| geom.py | 365 | polyline helpers, `Net` (noded network), gap stats, kinks, wire-end analysis | numpy, shapely | no | none | Good: arrays in, arrays/dicts out; `Net` is an object, not JSON |
| analysis.py | 418 | image decode, threshold, art-box detect, skeletonize to polylines (mm) | numpy, cv2, skimage | YES | `load_image(path|bytes|array)`; `save_png` writes | Bytes/array in, `RawGeometry` (numpy) out, no to_dict. Python per-pixel loops in `skeleton_polylines` |
| pattern.py | 999 | cleaning passes, chaining, pins, `generate_pattern`; `load_svg` | numpy, shapely, svgpathtools | no | `load_svg` reads path or bytes | Good, pure: RawGeometry + params to Pattern |
| simplify.py | 747 | region merge, gap resolution, tips, welding | numpy, shapely | no | none | Internal passes; pure |
| priority.py | 789 | keep/ignore regions, priority classes, figure/clutter detection | numpy, shapely, cv2 | mostly no; cv2 only to read a painted priority-mask image and strip border lines | none | Internal; pure |
| ids.py | 159 | stable wire ids by geometry match | numpy, shapely, svgpathtools | no | reads SVG | Pure |
| design.py | 290 | derived cell/wall/junction graph; `would_merge`, `euler` | numpy, shapely | no | none | Very clean, JSON both ways |
| review.py | 379 | `review_pattern` (measure) + `report_text`/`cut_list_text` (text) | numpy, shapely | no | none | `Pattern -> Review.to_dict()` clean; ~190 LOC of it is text rendering |
| scoring.py | 1101 | per-wire difficulty, transfer risk, 4 scores, hotspots, verdict, bench-time, calibration | numpy, shapely, cv2 (1 GaussianBlur for heat kernel) | trivially | reads `calibration.json` from package dir | Pure dict out, JSON-ready |
| heatmap.py | 433 | heatmap.png / difficulty.png | matplotlib, cv2 | renders | mpl, writes PNG to path | Writer only; replaceable by an SVG view |
| mfgreport.py / guide.py | 195 / 202 | markdown/text reports | stdlib | no | none | Pure text |
| render.py | 348 | `master_svg`, `template_svg`, `laser_svg` (return text); `write_preview` (matplotlib PNG, cv2 fallback) | cv2, matplotlib | renders | mpl `Agg`, writes PNG | SVG functions clean; PNG is path-only |
| cad.py | 669 | `pattern_scad` (text), OpenSCAD driver | stdlib (+winreg) | no | subprocess, filesystem, Windows registry | `pattern_scad(pattern)` is pure text; `build` is not portable |
| package.py / project.py | 325 / 329 | reports to disk, manifest, project.json, zip, Layout | stdlib | no | heavy file I/O | Disk-shaped; keep only the schema ideas |
| pipeline.py | 143 | stage functions + `run` | none | no | `run*` write files | `analyse`, `load_svg`, `generate_pattern`, `review` are pure |
| cli.py / doctor.py / demo.py / __init__ | 682 / 114 / 435 / 22 | CLI, setup check, built-in test drawing | cv2, shapely | demo draws | `open`/`xdg-open` subprocess, env, tempfile | Discard (CLI) |
| interpret/ (14 files) | ~1,830 | artwork to wall mask: route, panel, ink, subject, compose, regions, walls, features, budget, run, draw, cli_glue | numpy, cv2, skimage, **scipy** (not in requirements.txt; comes with skimage), rembg optional | YES, all of it | `subject.py` env var + optional model download | Image array in, `Interpretation` dataclass of numpy arrays out. Not JSON. `artwork_route()` is one big function (run.py:277) |

Layering is honest and matches ARCHITECTURE.md: nothing below cli prints or exits; library raises `CloisonneError`; stages keep no global state.

Key structural fact: the interpreter's output is a **raster wall mask**. It is skeletonised by `analysis.analyse_prepared` into polylines and then goes through `generate_pattern`. The interpreter's own region/label graph (labels2, adjacency, ranked merges) is thrown away, except `budget.rank_merges`, which exists only inside `artwork_route`. The design graph is later re-derived from the finished wires by `polygonize`.

---------------------------------------------------------------------------
## 2. Data contracts (all quoted from projects/demo)

Units: mm, origin card lower-left, Y up (SVG is Y down).

### pattern.json (21.6 KB, schema 1, kind `cloisonne-master-pattern`)
Top-level keys: `dropped, frame_defs, frame_ids, frames, kind, name, next_wire_id, notes, params, pins, priority, regions, schema, snapped, source, stats, warnings, wire_class, wire_ids, wire_region, wires, wires_scad`.
```
"wires":      [ [[48.97,80.9],[47.15,76.42]], ... ]     # 24 polylines
"wires_scad": [ [[48.88,80.67],[47.15,76.42]], ... ]    # same wires, butt-ends pulled 0.25 mm short
"wire_ids":   ["w001", ...]   "next_wire_id": 25   "frame_ids": ["f_outer","f_middle","f_window"]
"wire_class": ["detail","silhouette",...]  "wire_region": [-1,...]     # PARALLEL ARRAYS indexed by position
"dropped":    [{"kind":"spur","at":[26.48,75.35],"pts":[...],"why":"open spur 0.51 mm < 1.00 mm"}, ...]  # 30
"snapped":    [{"at":[..],"d":1.07,"to":"frame"}]
"priority":   {"classes":{"silhouette":{"drawn":109.69,"kept":109.69,"wires":8,...},...},"figure":[..],"weighted_kept_pct":94.9,...}
"params":     every threshold (tol 0.15, min_cell 3.0, min_gap 1.1, min_radius 0.8, kink_angle 60 ...) + card + wire
"stats":      {"drawn_len":331.6,"kept_len":272.0,"kept_pct":82.0,"merged_cells":3,"gap_fixes":1,...}
"notes"/"warnings": free-text sentences (no codes)
```
Frames: `[[0.14,0.14,63.22,88.62,3.035],[3.861,3.861,55.778,81.178,0],[8.25,44.9,47,36,0]]`, order fixed outer, middle, window.
`pattern.json` alone regenerates scad, SVG and reports (tested in test_cad.py).

### design.json (45 KB, `derived: true`)
```
cells:     {"id":"c003","area":55.1168,"art":true,"centroid":[48.34,46.96],"fillable":true,"frame_only":false,
            "keep_region":-1,"ignore_region":-1,"label":"","priority":"structure","polygon":[[ring],[hole]...]}
walls:     {"id":"x004","kind":"wire","pts":[[41.04,48.71],[42.16,44.9]],"length":3.9712,"sides":["c003","c005"],
            "wires":["w022"],"frames":[],"priority":"structure","dangling":false,"junctions":["j006","j004"]}
junctions: {"id":"j006","pt":[41.04,48.71],"degree":3,"kind":"junction","walls":["x004","x006","x009"]}
euler:     {"V":43,"E":50,"F":19,"C":11,"ok":true}      limits: {"min_cell":3.0,"min_cell_keep":1.2}
```
Demo: 18 cells, 50 walls (41 wire, 9 frame), 43 junctions (25 junction, 5 joint, 13 end).

### report.json (65 KB, kind `cloisonne-review`)
`cells` (area, art, at; **no ids**), `min_gap`, `min_gap_at`, `lands`, `kinks` [{at,radius,turn,wire:"1"}], `crossings`, `open_ends`, `totals`, `difficulty`, `wires[]` (cut list: `id` = list position, `no`, `wire_id`, kind, length, cut, bends, ends...), and `manufacturability` {schema, scores{assembly, complexity, fidelity, manufacturing}, verdict{decision:"GO WITH CARE",...}, hotspots[14], ranking, wires[] with per-wire factors/transfer_risk/min_land/rank}.
Note two id systems: review `wires[].id` is the list index, `wire_id` is the stable `w022`; `kinks[].wire` is the display number.

### project.json (schema 1)
Keys: `build, created, edits, files, frames, generator, history, input, kind, name, options, parameters, schema, summary, updated`. `edits: []` is reserved and unused. `files[]` = {role, path, sha256, bytes, description}. `history[]` = {n, at, command, tool, input, wires, verdict, built[], build_ok}. Paths relative.

### pattern_data.scad (OpenSCAD include; frozen interface)
```
pattern_name = "demo"; pat_card_w = 63.5; pat_card_h = 88.9;
frame_rects = [ [0.14,0.14,63.22,88.62,3.035], [3.861,3.861,55.778,81.178,0], [8.25,44.9,47,36,0] ];
wires = [ [[48.88,80.67],[47.15,76.42]], ... ];     // uses wires_scad
pins  = [ [28.34,75.84], [19.96,75.4], ... ];
```
This is a downstream export; V2 should keep `cad.pattern_scad` as a text emitter only.

### Is the design graph real?
**No, it is a derived view, and its ids are not stable.** Verified by experiment (audit scripts):
- Wire ids (`w001`) are stable: matched by geometry (overlap of at least half the shorter wire within 0.35 mm, never reused). Demo from-svg round trip kept 24 of 24.
- Cell ids `cNNN` are assigned by sorting faces on centroid, wall ids `xNNN` by midpoint, junction ids by position. Deleting one closed wire changed which ids point at which geometry: **only 13 of 17 cell ids and 39 of 49 wall ids kept the same geometry**.
- The design is rebuilt from `Pattern` each time (`build_design`, 0.015-0.023 s); nothing reads design.json back. `Design.from_dict` exists, `would_merge()` exists (area/fillable check only; does not actually merge).
- `Pattern` stores per-wire attributes (`wire_class`, `wire_region`, `wires_scad`) as parallel arrays by position. Deleting a wire means editing 5 arrays in lockstep (I had to do it by hand in the experiment).
- Edits today = hand-edit SVG, then `from-svg`, which **re-runs the whole cleaning/simplify pipeline** on the edited geometry. There is no "apply this exact edit, change nothing else" path. (Round trip of the unedited demo was a no-op: 24 wires, 0 merges, 0.07 s.)

### What an editor needs that is missing
1. Stable cell, wall, junction ids (content-addressed or minted and persisted, not positional).
2. Wall **evidence** (ink weight, colour delta, bold/thin/promoted class, texture-dropped flag). The interpreter computes these as rasters then discards them. `design.Wall` has only `priority` (class of the wire).
3. **Merge hierarchy** (region adjacency with merge order). Exists transiently as `budget.rank_merges` on label rasters; not persisted, not in vector space.
4. Per-cell colour: `label` is always `""`; no colour sampled. Owner decision was "wires only", but the editor and any "show me the art under the cell" feature need at least a sampled mean colour per cell for display and for the evidence of merges. Cheap to add at interpret time.
5. Per-wall provenance: which raw polylines / which cleaning pass produced it, what was dropped near it (`dropped[]` has positions only, not wall refs).
6. An ordered edit-op log with replay (`edits: []` placeholder only) and an "edits survive regeneration" rule (anchor ops on geometry/ids, not indices).
7. Structured warning codes (notes are sentences).
8. A way to apply an edit without re-running cleanup, plus a "validate only" mode.

---------------------------------------------------------------------------
## 3. Browser feasibility (Pyodide, Web Worker)

### Timings, native, 1260x900 card images (MEASURED, 4+ cores, warm)
Script: `audit/time_stages.py`. Full CLI `trace` on cactuscat: 3.76 s wall including process start and all file writes; `demo`: 2.77 s.

| stage | cactuscat | kettlebird | pixel or vector |
|---|---|---|---|
| import cloisonne + deps | 0.06 s (after python start) | | |
| classify route | 0.11 | 0.10 | pixel |
| `interpret()` only | 0.61 | 0.70 | pixel |
| `generate_pattern` (+ids) | 0.48 | 0.32 | vector |
| `review_pattern` (includes scoring) | 0.05 | 0.05 | vector |
| `build_design` | 0.023 | 0.015 | vector |
| `artwork_route` total (interpret + budget loop evaluating generate+review) | 1.32 | 0.99 | mixed |
| `master_svg` | under 0.001 | under 0.001 | text |
| `render_all` (matplotlib preview + SVGs) | 0.67 | 0.33 | mpl |
| `write_reports` (json + md + txt) | 0.95 | 0.84 | text |
| peak RSS | 276 MB | 299 MB | |

Re-review of a stored pattern.json (`Pattern.from_dict` then `review`): 0.077 s. cProfile of generate+review: 0.7 s, dominated by 25k shapely calls (buffer 1,048 calls, LineString creation 10.6k calls, `pass_gaps`, `find_conflicts`).

**WASM estimate at 2-4x**: upload to full pattern about 3-5 s; interpret alone 1.5-3 s; generate 1-2 s; review 0.2-0.4 s; single re-review after an edit 0.15-0.3 s. Plus a one-time cold start (UNVERIFIED, likely the dominant cost): loading Pyodide plus numpy, scipy, opencv, scikit-image, shapely, matplotlib. I could not fetch the Pyodide lock file from this sandbox (CDN blocked), so package sizes are not measured. Pyodide changelog (fetched from GitHub raw) confirms it has shipped opencv-python, shapely, scikit-image, scipy; matplotlib and numpy also exist in Pyodide. Version compatibility with opencv 5.x/skimage 0.26 as pinned by pip today is UNVERIFIED; Pyodide pins its own older versions. Tests were run on the newest wheels, so version drift is itself a risk.

### Obstacles, in order of severity
1. **Package set and download weight.** numpy+scipy+opencv+skimage+shapely(GEOS)+matplotlib in one Worker is large (tens of MB compressed, UNVERIFIED). Pyodide-in-Worker would be the heavy path; Cloudflare *Python Workers* (server-side) are a different, stricter environment and I could not confirm opencv/skimage availability there (UNVERIFIED; the V1 roadmap itself says "needs checking package by package").
2. **`svgpathtools`** is not a Pyodide built-in; pure Python, install via micropip, needs scipy and svgwrite. Only used for `load_svg`/`ids.read_svg_wire_ids`; replaceable with a ~60-line path parser, or avoid by never round-tripping through SVG in V2.
3. **scipy is an undeclared dependency** (`interpret/regions.py`: `ndimage`, `cKDTree`), only works because skimage pulls it in.
4. **matplotlib**: used only for `write_preview`, `heatmap`, `difficulty` PNGs; has cv2 fallbacks. In V2, replace with SVG/canvas in the browser; drop matplotlib entirely (removes the largest wheel and the thread-safety caveat).
5. **Filesystem assumptions**: `cad.ROOT/CAD_DIR` module constants, `scoring` reads `calibration.json` next to the module (works if wheel contents are mounted), `package`/`project`/`pipeline.run*` write directories. Avoid: call only the pure stage functions; they take bytes/arrays.
6. **subprocess / OpenSCAD / winreg**: only in `cad.build`, `cli` (xdg-open), `doctor`. Excluded from the browser engine by simply not importing; `cad.pattern_scad` is pure text and fine.
7. **Optional rembg/onnxruntime**: `subject.py` imports lazily and falls back; in browser it is simply absent (no onnxruntime Pyodide wheel that I know of; UNVERIFIED). A browser model would be onnxruntime-web in JS, producing a mask passed in as `mask_image` (already supported by `InterpretParams.mask_image`).
8. **Performance hot loops** (Python): `analysis.skeleton_polylines` pixel-walking with sets; `simplify.pass_gaps`/`find_conflicts` many small shapely calls; `skimage.skeletonize` runs 4 times in interpret/analysis. They scale with pixels and wire count; NOTE the architecture doc itself warns "skeleton pass is O(pixels) in memory and Python-loop time" and generate has "loop caps but no wall-clock limit". On the real 1500 px scans this is expected to be maybe 2-3x the numbers above. In a Worker a pathological image could freeze it for minutes, but the Worker can be terminated.
9. **Memory**: 300 MB native peak; WASM 32-bit heap caps near 2-4 GB; fine for 1260x900, margin shrinks for 4000 px phone photos (downscale in JS first).
10. **Threading/state**: no global state; single-threaded OK. `matplotlib.use('Agg')` global is the only global.
11. Terminal-shaped error text (`error: ... --art-box`) and sentence-only warnings; need a thin translation layer.

Verdict: running the package *unchanged* is technically plausible for the pure stages, but "unchanged" is the wrong goal. Treat Pyodide as a deployment target for a trimmed engine (no matplotlib, no cad, no cli, no package/project; svgpathtools optional) and spike it for one day before committing (see recommendation).

---------------------------------------------------------------------------
## 4. What can be ported to TypeScript for instant in-editor feedback

Pure-vector, no OpenCV, no per-pixel anything: `model`, `geom`, `ids`, `design`, `review`, `scoring` (+ a Gaussian blur for the heat grid only, avoidable or trivial), `simplify`, `pattern`, `priority` (except two small cv2 bits used for painted masks).

Shapely ops these rely on, by frequency: `buffer` (29), `line_interpolate_point` (27), `get_coordinates` (22), `substring` (21), `interpolate` (18), `unary_union` (15), STRtree (10), `intersection` (10), `distance` (8), `covers` (8), `polygonize` (7), `representative_point`, `nearest_points`, `linemerge`. These need a geometry kernel in TS. jsts (a GEOS port) covers all of them but is heavy; turf covers fewer; hand-written polyline helpers cover most of review/scoring.

| slice | what it gives the editor | Python LOC | est. TS LOC | difficulty |
|---|---|---|---|---|
| Edit ops (add/remove/split/merge wire or wall, move vertex, set importance) with id minting | the core of instant editing | does not exist (new) | 600-900 | medium, new design |
| Live validation (live "red marks"): crossings, min gap, min land, min radius/kink, cell area/fillable, open ends, min length | per-drag feedback | review.py core ~190 + geom ~365 | 700-1,000 | medium; needs segment-segment, polyline distance, polygonize for cells |
| Cell structure (planar faces, wall sides, would_merge) | cell highlighting, merge preview | design.py 290 | 400-500 | medium (polygonize replacement) |
| Per-wire score + local scoring | live difficulty bar | scoring.py 1,101 (of which ~400 are per-wire metrics) | 800-1,300 for per-wire and summary, hotspots optional | medium-high; calibration constants |
| Cleaning/simplify (gap resolution, merge small cells, tips) | auto-cleanup after an edit | simplify 747 + pattern 999 | 2,500+ | **high; do not port** |

Realistic TS port for "instant feedback" tier: **2,000-3,000 LOC** (ops, validation, cells, per-wire scoring) plus the geometry kernel (jsts or small custom). Cleaning passes stay Python.

**Divergence risk**: real and high if both implement the same rules. The thresholds are not the problem (they are in `PatternParams`, shareable as JSON); the problem is the *measurement semantics* (sampling step, which end counts as butt, "same-wire proximity", tolerance 0.35 mm, hotspot kernel). V1 itself documents a known inconsistency of this type (ROADMAP: `scoring.clearance_samples` ignores same-wire proximity while review includes it). Mitigations: (a) TS runs only a **small, explicitly named rule subset** (hard physical constraints: crossings, min cell area, min gap, min bend radius, open-end count) and labels them "quick check"; (b) the Python engine remains authoritative and returns the final review asynchronously; the UI replaces quick marks with authoritative ones and flags any disagreement; (c) golden-file tests: a JSON corpus of patterns with expected review output generated by Python, run against TS in CI (the demo's pattern.json/report.json and the 6 test arts give you a start); (d) ship rule parameters as data, not code constants.

---------------------------------------------------------------------------
## 5. Quality assessment (MEASURED)

### Tests (all pass)
| suite | result | time |
|---|---|---|
| test_frames | 7 passed | 2.1 s |
| test_priority | all passed | 23.1 s |
| test_review | 15 passed | 10.8 s |
| test_cad | 6 passed | 0.2 s |
| test_design | 3 passed | 2.7 s |
| test_ids | 2 passed | 4.5 s |
| test_project | 5 passed | 8.9 s |
| test_interpret | ALL INTERPRETER CHECKS PASSED | 57.1 s |
| demo (`cmp.py demo`) | 16 of 16 regression checks PASS | 2.8 s |

Total about 110 s. Plain scripts (no pytest), no CI, no licence. Tests do not exercise `cad.build` (no OpenSCAD here); `tests/regress.sh` baselines not run. Test count is modest (38 assertions-ish groups) for ~11k LOC; test_interpret is scored against ground truth from the same generator that made the art.

### Interpreter code quality and overfitting (READ + MEASURED)
Good: stages are separate modules with inspectable outputs (`interpretation.png`, `Interpretation.decisions` as human-readable log, `warnings`); budget loop is a clean bisection; explicit ground-truth scoring (IoU, precision/recall, eyes, caption) exists; honest limitations in the doc. Visual check of `interpretation.png` on the cactus card: subject boundary, eyes, ears, pot all traced well; whiskers/spines/stripes correctly classed as texture; caption and title scribbles ignored.

Weak:
- **Tuned to its own test art.** `tests/art/make_artwork.py` (603 lines, written for this project) paints four creatures with bold ink outlines, flat fills, thin texture strokes, "busy" pastel backgrounds and scribble captions; `test_interpret` thresholds (IoU >= 0.80, precision >= 0.75, recall >= 0.60) are calibrated on those six images. The repo's own AGENTS.md says it has **never run on a real card scan** (owner's scans were 200 px wide).
- ~120 float literals across interpret/ (colour_delta 14, texture_ratio 0.55, ink percentiles, `4 percentile + 28` thresholds). Dead code smell: `panel.py:dark_mask` ends with `... if False else ...`.
- Panel finder assumes an upright axis-aligned card (documented).

Robustness probe I ran (`audit/perturb.py`, cactus card, same pipeline, defaults):
| perturbation | wires | feats | warning | verdict |
|---|---|---|---|---|
| baseline | 24 | 2 | none | ok |
| noise sd 10, jpeg q20, blur 2 px, greyscale, lighting gradient | 24, 24, 30, 24, 28 | 2 | none | ok (gradient/blur add wires) |
| noise sd 25 | 17 | 1 | none | degraded silently (lost an eye) |
| 0.5x (450 px) | 23 | 2 | "image too small" | ok but warned |
| 300 px / 200 px | 18 / 10 | 0 / 0 | warned | eyes lost (matches owner's experience) |
| **rotated 3 degrees** | **8** | 0 | **none** | **panel detection failed; art box became whole card; silent** |
| **rotated 8 degrees** | **10** | 0 | none | same, silent |
| inverted contrast | 14 | 0 | none | wrong art box |

Takeaway: it works well inside its envelope and fails silently outside it (tiny rotation). For V2 this argues for (a) client-side deskew / user-set art box and crop UI, (b) every interpreter stage exposed for override (the doc already says "the editor is part of the core"), (c) a real-art test corpus before trusting any score. This also means **do not over-invest in making the interpreter run in the browser**; a user needs to correct its output anyway.

Other quality notes: `pattern.py`/`simplify.py`/`scoring.py` are long (750-1,100 LOC) with many passes but pure and well-documented; the physical-rule passes are the real, bench-validated asset (clean demo checks, frozen constants).

---------------------------------------------------------------------------
## 6. Recommendation

### Reuse / wrap / port / discard
| | items |
|---|---|
| **Reuse (as the authoritative engine)** | model, geom, pattern, simplify, priority, ids, design, review, scoring, calibration.json, mfgreport/guide (text), `cad.pattern_scad` + `cad/*.scad`/`parts.json`, interpret/ (as default interpreter) |
| **Wrap** | pipeline stage functions into a small stateless API with JSON in/out and structured warnings; analysis/interpret behind a function that takes encoded image bytes; OpenSCAD in a container or OpenSCAD-WASM |
| **Port to TS (small)** | edit ops, quick validation, cell/wall structure, per-wire quick scoring, SVG rendering from design+review JSON |
| **Discard** | cli.py, doctor.py, demo.py (move to dev tests), package.py/project.py disk code (keep the schemas), heatmap.py/render.py matplotlib PNGs (replace by browser SVG/canvas), matplotlib dependency, `make_card.*` |

### Recommendation: (c) hybrid, with Python as the single *authoritative* engine and a small TypeScript editor kernel. Not "Pyodide unchanged".

1. **Python engine is the one source of truth** for interpret, generate, authoritative review, export. Deploy as Cloudflare Container (or Pyodide Worker if a spike proves it). V1 already measured at about 1-1.5 s per upload on a laptop; that fits a request/response or queued job model without WASM heroics.
2. **TS editor kernel (2-3k LOC)** owns the *edit session*: design graph as source of truth, op log, id minting, quick validation. Every committed op batch is sent to the engine for authoritative review; the engine returns the review + any normalised geometry.
3. **Pyodide spike is cheap, do it, but as an option not the plan**: 1 day to measure cold-start size and time with the trimmed set (numpy, scipy, shapely, opencv, skimage; no matplotlib, no svgpathtools) on the pure stages. If cold start is under a few seconds and works on Safari/mobile, you can run the same Python for review in-browser and drop most of the TS port; that removes the divergence risk. If not, container it is.

### Challenge to the lead's hypothesis ("run V1 Python unchanged under Pyodide in a Web Worker")
Evidence says:
- Unchanged is not needed and not wanted: matplotlib, cad, cli, package/project, svgpathtools, undeclared scipy are all things to cut; and the interpreter's raster stages are the part most likely to need replacing or large-scale rework once real art is tried.
- CPU is not the problem (1.3 s native). **Package weight and cold start is the problem**, and I could not measure it here.
- Even if Pyodide works, per-drag feedback (tens of ms) is not achievable by calling `review_pattern` (50-90 ms native, 0.2-0.4 s WASM) plus `build_design` and shapely over a worker boundary on every mousemove. A fast path in the main thread still has to exist for hover/drag. So the hypothesis only removes the *authoritative* check duplication, not the need for a TS interaction layer.

### Strongest counter-argument to my recommendation
"A TS kernel will diverge from Python rules and you will maintain two engines forever; V1's own docs already show one rule drifting between review and scoring in one codebase. Better to run the Python in-browser (single engine, zero divergence), accept 0.3 s latency on commit (not on drag), and keep drag feedback to trivial geometric hints (snap, highlight) that need no rules." This is a good argument if Pyodide cold-start proves acceptable. My answer is: the quick-check subset is tiny (about 5 hard constraints), golden-file tests contain drift, and the Python engine stays authoritative, so divergence cannot silently ship a bad export; but if the spike is green, adopt the counter-argument and shrink the TS layer to ops + snap only.

### Option (b), full TS rewrite
Not recommended: about 6,000 LOC of the core pipeline with heavy GEOS dependence (buffer/polygonize/substring), no real-art corpus to regression-test against, and the validation value lives in tuned physical passes. Rewriting buys nothing the hybrid doesn't.

### Proposed V2 core data model
Design graph as the source of truth, plus an ordered op log. Derived outputs (wires, review, scad) are always recomputed.

```jsonc
Design {
  schema: 2, id, name, card: CardSpec, wire: WireSpec, params: PatternParams,
  nodes:  { "n12": {pt:[x,y]} },                                   // junctions, free ends
  walls:  { "x31": {a:"n12", b:"n19", pts:[[x,y]...],              // polyline between nodes; ids minted, never reused
                    class:"silhouette|feature|structure|detail|clutter",
                    evidence:{ink_w, ink_class:"bold|thin|promoted|colour_only", colour_delta, support:0..1},
                    origin:"auto|user", locked:false, merge_rank:17 /* order in hierarchy, optional */ } },
  frames: [ {id:"f_outer", role, rect} ... ],                      // derived by intent, as V1
  cells:  { "c7": {boundary:["x31","x4",...] , mean_colour:[L,a,b], label:"eye", importance:0..1, keep:false, ignore:false} }, // derived + user attributes, id persisted via a face-signature map
  ids:    { next_node, next_wall, next_cell },                     // monotonic counters
  evidence_raster_ref: "source/evidence.png" | null,               // optional
}
Ops (ordered, replayable, anchored to ids not indices)
  [{n, op:"add_wall", pts, snap:true}, {op:"remove_wall", id}, {op:"merge_cells", a, b}   /* = remove shared walls */,
   {op:"split_cell", cell, pts}, {op:"move_vertex", wall, i, to}, {op:"set_importance", target, value},
   {op:"set_label", cell, label}, {op:"set_keep"/"set_ignore", polygon}, {op:"set_params", patch}]
Review { schema:2, issues:[{code, severity, wall|cell|at, value, limit}], cells:[...], wires:[...], scores, verdict }
```
Ids: walls and nodes minted by counter and persisted; cells keep identity through a face signature (set of bounding wall ids with overlap fallback) so that an edit that splits or merges one cell leaves all others unchanged. Wires remain derived (chain walls to formable wires; wire ids matched by geometry as V1 `ids.py` does, or derived from first-wall id).

### Proposed engine API (Python, stateless, JSON-serialisable; each takes/returns plain dicts or bytes)
| function | in | out |
|---|---|---|
| `interpret_artwork(image_bytes, options)` | encoded image, `{art_box?, subject_mask_png?, fit, margin, detail, max_difficulty}` | `{design (schema 2 with evidence + merge ranks), diagnostics{decisions[], warnings[{code,..}], art_box, px_per_mm}, overlays{interpretation_png?}}` |
| `trace_outline(image_bytes, options)` | line-art bytes | same shape |
| `design_from_svg(svg_bytes)` | | `design` |
| `apply_ops(design, ops, regenerate=False)` | design + op list | `{design, issues[], touched{walls, cells}}` (no cleanup unless `regenerate`) |
| `normalise(design, scope?)` | design, optional region | design after V1 cleaning passes (gap fix, tips, welds) on the scope |
| `review(design)` | | `Review` JSON (as report.json plus coded issues) |
| `build_wires(design)` | | wires + pins + cut list + `wires_scad` |
| `export(design, targets)` | `["scad","svg_master","svg_template","cut_list","report_md","assembly_guide"]` | `{name: text}` |
| `suggest_merges(design, budget)` | | ranked merge candidates (from `budget.rank_merges`, in vector space) |
Pure functions of their inputs; no files, no paths, no env; CloisonneError turned into `{error:{code,message,hint}}`.

### Concrete first steps (ordered)
1. Spike (1 day): Pyodide with trimmed deps on the pure stages; record cold start, download size, review latency in Chrome/Safari/mobile.
2. Build the engine wrapper above in a new package without touching V1 (copy modules); add `Pattern <-> Design` conversion and persisted ids; fix positional parallel arrays.
3. Make the interpreter emit evidence and a merge hierarchy in vector form (labels, adjacency, ink weight, colour delta per wall) instead of discarding them.
4. Real-art corpus before any more tuning: 10-20 genuine card scans at 1500 px+ plus owner outlines, add deskew.
5. TS kernel with golden tests generated from Python (demo plus the six test arts).

### Items from this audit worth saving to project memory
- V1 design-graph cell/wall ids are positional, not stable (13/17 cells, 39/49 walls survived deleting one wire).
- Interpreter fails silently on a 3 degree rotation (panel detection).
- V1 stage timings (about 1.3 s upload-to-pattern native on 1260x900).
