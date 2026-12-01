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

```
Browser
  Editor UI ............ web/src/main.ts                       built (upload, crop, edit)
  Editor core .......... web/src/core/graph.ts                 built
      design graph + ordered edit ops; instant, no server round trip
  Outline engine ....... port of outline.py in a Web Worker    proposed (D13)
  Review ............... geometry checks, scoring, documents   planned
  CAD worker ........... openscad-wasm + V1 .scad files        measured, not integrated
  Kit packager ......... zip in the browser                    planned
Engine (Python) ........ engine/pcengine                       built; reference implementation
  /api/interpret ....... outline (or colour) -> design graph   used by the editor today
```

Hosting: Cloudflare Workers Static Assets. If D13 is confirmed there is no API and no
Container at all. See `DEPLOYMENT.md`.

## 2. The six services in the product brief, and where they live

| Service | Responsibility | Lives in | State |
|---|---|---|---|
| Artwork Analysis | crop, find the ink, find the enclosed areas and free strokes | `engine/pcengine/outline.py` | built |
| Pattern Generation | shared-boundary geometry, size hierarchy; later bend-radius fitting and constraint repair | `engine/pcengine/arcs.py`, `outline.py`; planned `geometry` | partly built |
| Pattern Editing | ops, replay, undo, wire chaining, live checks | `web/src/core/graph.ts` | built for toggle and detail level; add / close gap next |
| Manufacturing Analysis | rules, scoring, hotspots | V1 `review.py`, `scoring.py`, `heatmap.py` as the specification | planned; now second priority after editing |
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

**Edits are an ordered list of operations** (`set_level`, `set_wall`, `reset_wall`; more to
come). The project file is the design plus the op list. Undo, autosave, replay after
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

1. Upload, then the user drags a box round the illustration.
2. The image and the box go to `/api/interpret` (today) or to a Web Worker (D13). Nothing is
   stored. The result is the design graph (about 50 to 100 kB of JSON).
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

- The UI is plain TypeScript in one file. It is fine for one screen. The multi-step flow in
  `UX.md` needs a component framework; the choice is deferred until then (`DECISIONS.md`, D8).
- `graph.py` and `graph.ts` duplicate the wire rule. Wire chaining exists only in TypeScript.
- The label map is limited to 255 base cells and travels as base64 PNG inside the JSON.
- No rate limiting, authentication or abuse handling on the API.
