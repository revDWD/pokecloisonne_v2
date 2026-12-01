# Architecture

Status key: **built** (in this repository, tested), **measured** (spiked, numbers recorded),
**planned** (decided, not built), **open** (waiting on a decision or a spike).

## 0. Direction (2026-12-01 pivot)

Input is an **outline drawing**. The pipeline is

```
outline -> cells and walls -> editor -> manufacturability review -> kit -> zip
```

and nothing on that path needs machine learning or a server-side model. Interpreting colour
artwork remains in the engine as an experiment (`mode="colour"`); it shares the design graph
and the editor, so it costs nothing to keep and nothing may depend on it.

What the pivot changed in the architecture, and what it did not:

| Survives unchanged | Changed |
|---|---|
| The design graph as the contract; exact shared walls; edits as an op log; the editor core; fixtures in the browser via openscad-wasm; V1's fixtures, review rules and documents | The primary interpreter is `outline.py` (threshold, connected areas, boundary tracing): about 250 lines, 0.6 s. Subject segmentation, click-to-segment models, hosted labelling and "pick your card" are off the roadmap. The engine is now small enough to run in the browser, which would make the whole site static (D13) |

## 1. The shape

Decided 2026-12-01 (D13, confirmed by the owner): a static site. No API, no uploads.

```
Browser
  ingest ............... web/src/engine/ingest.ts     picture + box -> ink mask; quality gate      built
  outline engine ....... web/src/engine/outline.ts    ink -> cells, walls, free strokes, levels    built
  gap suggestions ...... web/src/engine/gaps.ts                                                    built
  edit model ........... web/src/core/graph.ts        ops by place, replay, wire chaining          built
  session .............. web/src/core/session.ts      ink + ops -> design; project file            built
  review ............... web/src/core/review.ts       manufacturability issues                     first checks built
  card ................. web/src/core/card.ts         frames, whole-card SVG                       built
  UI ................... web/src/main.ts                                                           built
  geometry ............. curve fitting, crossings                                                  planned
  CAD worker ........... openscad-wasm + V1 .scad                                                  measured, not integrated
  kit packager ......... documents + zip                                                           planned
engine/ (Python) ....... reference implementation and the colour experiment; not deployed
```

The engine runs on the main thread: about 0.4 s to interpret a 940 x 720 working image and a
few tens of milliseconds per edit. Move it to a Web Worker if that stops being true.

## 2. The six services in the product brief, and where they live

| Service | Responsibility | Lives in | State |
|---|---|---|---|
| Artwork Analysis | crop, quality gate, find the ink, the enclosed areas and free strokes | `web/src/engine/ingest.ts`, `outline.ts` | built |
| Pattern Generation | shared-boundary geometry, size hierarchy; later bend-radius fitting and constraint repair | `web/src/engine/arcs.ts`, `outline.ts`; planned `geometry` | partly built |
| Pattern Editing | ops, replay, undo, wire chaining | `web/src/core/graph.ts`, `session.ts`, `gaps.ts` | built: toggle, draw wire, close gap, merge, colour |
| Manufacturing Analysis | rules, scoring, hotspots | `web/src/core/review.ts`; V1 `review.py`, `scoring.py` as the specification for the rest | five checks built |
| CAD Generation | fixtures as STL | V1 `cad/*.scad` run by openscad-wasm in a browser worker | measured |
| Package Generation | reports, templates, zip | V1 `mfgreport.py`, `guide.py`, `package.py` for content; zip assembled in the browser | planned |

## 3. Decisions that shape everything

**The interpreter returns a family of patterns, not one.** For an outline, the cells are the
areas the ink encloses; the smallest cell is merged into the neighbour it shares the longest
border with, again and again, and every merge is recorded. Each wall gets the `level` (a size:
the square root of the absorbed cell's area in mm2) at which it disappears. The default level
hides only cells too small to fill. A wall is wire when its level is above the user's detail threshold, unless the
user has overridden that wall. The slider and every tap are therefore instant and need no
server. V1 returned one answer chosen by a difficulty score; fixing it meant re-running
everything.

**Walls are exact shared boundaries.** They are traced on the pixel-corner lattice, so the
wall between two cells is one polyline owned by both, and junctions are shared points.
Simplifying a wall with its ends fixed cannot detach it from its junctions. Two neighbouring
walls can still cross after smoothing; nothing checks that yet. V1 skeletonised a raster wall mask.

**The ink is the source of truth, and edits name places.** A project is the cropped ink mask
plus an ordered list of operations. Drawing a wire paints into the ink and the design is
derived again, so closing a gap, splitting a cell and adding a free wire are one mechanism,
identical to how the original lines are read. Because deriving again renumbers everything,
ops refer to millimetre positions (`set_wall` at a point, `merge` between two points), never
to ids. Undo, autosave, replay after
re-interpretation and the editor's usage metrics all come from this one list.

**One rule set, shipped as data.** Thresholds live in one process profile
(`MANUFACTURING.md`) read by every check. Before the pivot the plan was to keep V1's 4,000
lines of Python cleaning and review as the authoritative engine behind an API. Most of that
code exists to repair skeleton tracing (spurs, kinks, crossings), which exact shared walls do
not produce. What is still needed (curve fitting, land / gap / bend checks, scoring,
documents, `pattern_data.scad`) is vector geometry of modest size. D13 proposes writing it once,
in TypeScript, with V1's code as the specification and its outputs as test fixtures.

**Fixtures are generated in the browser.** Measured in node with the openscad-wasm build
(OpenSCAD 2025.03, 9.6 MB wasm): the five kit parts for V1's demo pattern take 0.75 s with the
Manifold backend and 31 s with CGAL; all 14 parts match V1's reference STLs in bounding box
and volume; V1's `cad/verify.py` passes 142 of 142 probes on the CGAL output with no `.scad`
changes. Manifold output failed a watertight check on 7 of 14 parts, so the plan is Manifold
for preview and CGAL for the download. Not yet run inside a browser or on a phone.
Details: `research/cad.md`.

**The engine sits behind a plain HTTP contract**, so where it runs is replaceable: local
`uvicorn` in development, a Cloudflare Container in production, and Pyodide in the visitor's
browser if a spike shows the download size is tolerable (not testable from the build
environment so far; `research/cloudflare.md`, `research/v1_audit.md`).

## 4. Data flow for one project

1. Choose a file; drag a box (locked to the art window's 47:36 shape) round the illustration.
   The selection's width in source pixels is checked: under 600 warns, under 300 is refused.
2. The selection is resampled to 940 x 720, thresholded to ink, and interpreted. In memory only.
3. The editor replays the op log over the design on every change and redraws.
4. Planned: "Review" chains wires, fits curves to the bend radius, runs the manufacturing
   checks and produces `pattern.json`, the report, SVG templates and `pattern_data.scad`.
5. Planned: the CAD worker renders STLs from `pattern_data.scad`; the packager zips the kit.

## 5. Repository layout

```
engine/        Python package pcengine, tests, pyproject.toml
web/           Vite + TypeScript editor; core/ has no DOM and is unit-tested
docs/          this documentation; research/ holds the raw sub-agent reports
.github/       CI: engine tests, web tests and build
```

Planned additions: `cad/` (V1's `.scad` files and `verify.py`, brought over unchanged),
`web/src/core/` modules for the outline port, geometry and review, `profiles/` for the process
profile.

## 6. Known weak points in what is built

- The UI is plain TypeScript in one file of about 350 lines. A component framework is
  deferred until the kit and review screens exist (`DECISIONS.md`, D8).
- A removed wire is hidden, not erased from the ink; there is no way yet to erase part of a line.
- Walls follow pixel boundaries smoothed by corner cutting: no bend-radius fitting, and two
  neighbouring walls can in principle cross after smoothing.
- SVG input is rasterised like any picture; its paths are not used directly.
- Gap suggestions over-report on drawings with many deliberate loose line ends.
- The Python reference has drifted in details (PNG label map, schema 0.2).
