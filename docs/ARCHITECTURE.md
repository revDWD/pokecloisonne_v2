# Architecture

Status key: **built** (in this repository, tested), **measured** (spiked, numbers recorded),
**planned** (decided, not built), **open** (waiting on a decision or a spike).

## 1. The shape

```
Browser
  Editor UI ............ web/src/main.ts                       built (first slice)
  Editor core .......... web/src/core/graph.ts                 built
      design graph + ordered edit ops; instant, no server round trip
  CAD worker ........... openscad-wasm + V1 .scad files        measured, not integrated
  Kit packager ......... zip in the browser                    planned
        |  HTTPS, stateless JSON
Engine (Python)
  /api/interpret ....... artwork -> design graph               built
  /api/pattern ......... design + ops -> wires, review, docs   planned (wraps V1 code)
```

Hosting: Cloudflare Workers Static Assets for the site, a Worker for `/api/*`, the Python
engine in a Cloudflare Container. See `DEPLOYMENT.md`.

## 2. The six services in the product brief, and where they live

| Service | Responsibility | Lives in | State |
|---|---|---|---|
| Artwork Analysis | locate the illustration, flatten, segment, build the merge hierarchy | `engine/pcengine/interpret.py`, `hierarchy.py`, `layout.py` | built, early |
| Pattern Generation | shared-boundary geometry, wall levels; later bend-radius fitting and constraint repair | `engine/pcengine/arcs.py`; planned `geometry.py` | partly built |
| Pattern Editing | ops, replay, undo, wire chaining, live checks | `web/src/core/graph.ts` | built for toggle and detail level |
| Manufacturing Analysis | rules, scoring, hotspots, time | V1 `review.py`, `scoring.py`, `heatmap.py`; to be wrapped as `/api/pattern` | planned |
| CAD Generation | fixtures as STL | V1 `cad/*.scad` run by openscad-wasm in a browser worker | measured |
| Package Generation | reports, templates, zip | V1 `mfgreport.py`, `guide.py`, `package.py` for content; zip assembled in the browser | planned |

## 3. Decisions that shape everything

**The interpreter returns a family of patterns, not one.** It over-segments the illustration,
merges regions greedily and records every merge. Each wall gets the `level` at which it
disappears. A wall is wire when its level is above the user's detail threshold, unless the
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

**Python stays the one authoritative engine.** V1's cleaning passes, review and scoring are
about 4,000 lines that work; porting them invites two diverging rule sets. The TypeScript core
holds only what must be instant. Thresholds will ship as data (`MANUFACTURING.md`, process
profile) so both sides read the same numbers.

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

1. Upload. The browser sends the image to `/api/interpret`. Nothing is stored.
2. The engine crops the illustration (layout template today; user-confirmed corners planned),
   builds the hierarchy and returns the design graph (about 80 to 100 kB of JSON).
3. The editor replays the op log over the design on every change and redraws.
4. Planned: on "Review", the browser posts design + ops to `/api/pattern`, which chains wires,
   fits curves to the bend radius, runs V1's review and returns `pattern.json`, the report,
   SVG templates and `pattern_data.scad`.
5. Planned: the CAD worker renders STLs from `pattern_data.scad`; the packager zips the kit.

## 5. Repository layout

```
engine/        Python package pcengine, tests, pyproject.toml
web/           Vite + TypeScript editor; core/ has no DOM and is unit-tested
docs/          this documentation; research/ holds the raw sub-agent reports
.github/       CI: engine tests, web tests and build
```

Planned additions: `worker/` (the API Worker and container binding), `cad/` (V1's `.scad`
files and `verify.py`, brought over unchanged), `engine/pcengine/v1/` or a dependency on the
V1 package for review and documents (see `DECISIONS.md`, D7).

## 6. Known weak points in what is built

- The UI is plain TypeScript in one file. It is fine for one screen. The multi-step flow in
  `UX.md` needs a component framework; the choice is deferred until then (`DECISIONS.md`, D8).
- `graph.py` and `graph.ts` duplicate the wire rule. Wire chaining exists only in TypeScript.
- The label map is limited to 255 base cells and travels as base64 PNG inside the JSON.
- No rate limiting, authentication or abuse handling on the API.
