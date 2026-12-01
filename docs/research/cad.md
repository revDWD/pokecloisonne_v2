> Raw report from a research sub-agent, 2026-12-01. Source material for the documents in `docs/`, not reviewed line by line.
> Where it disagrees with `docs/DECISIONS.md`, the decision log wins. Items it marks unverified are unverified.

# V2 CAD generation: findings (spike run 2026-12-01)

Spike dir: <scratch>/spike-cad/ (wasm/run.mjs = node harness, wasm/cmp.py = trimesh compare, wasm/mf.mjs = manifold-3d groove spike). /home/user/pokecloisonne was only read.

## 1. What V1 does (relevant facts)
- 14 parts in cad/parts.json; each = one .scad + optional `defines`; pattern parts include `pattern_data.scad` (3 KB for demo: frame_rects, wires, pins).
- Source uses only: linear_extrude, offset, hull, polygon, text (4 files: labels), projection(1), surface(2), assert (23), list comprehension / let / each. No minkowski, no imports, no libraries. All 2D booleans then extrude, as AGENTS rule 7 says.
- Reference STLs: ASCII, from native 2021.01, 9.1 MB total for 14 parts.
- ARCHITECTURE.md quotes "a 2500-point jig takes ~5 min" natively (CGAL).
- Native openscad is NOT installed in this sandbox, so there is no native-vs-wasm timing; comparison is against the committed reference STLs.

## 2. Option A spike: openscad-wasm (node, headless, Manifold and CGAL)
Packages on npm (checked 2026-12-01):
| package | version | OpenSCAD inside | licence | size |
|---|---|---|---|---|
| openscad-wasm | 0.0.4 (2025-07) | 2025.07.18, `--backend=manifold` available | GPL-2.0 | wasm base64-inlined in 13.9 MB .js |
| openscad-wasm-prebuilt | 1.2.0 (2025-01) | 2025.01.19, Manifold available | GPL-2.0-or-later | 11 MB .js |
| openscad-playground | 2.4.0 (2025-12) | 2025.03.25 (git ce5039f8a), Manifold | GPL-2.0-or-later | wasm 9.6 MB raw, 2.9 MB gzip; plus fonts.zip, libs |
I ran the playground build (separate .wasm file, best for serving) for all 14 parts, and spot-checked the other two (version string, Manifold flag, STL export; openscad-wasm 3MF export crashes, binary STL via `--export-format=binstl` works and is ~4x smaller than ASCII).
Wasm gotcha: in node the emscripten loader tries `fetch(path)`; pass `wasmBinary` instead. Text needs fonts: write fonts.conf + NotoSans-Regular.ttf into /fonts and set FONTCONFIG_PATH/FONTCONFIG_FILE via preRun; without them `text()` silently emits nothing (warning only).

### Timing (demo pattern, 142 points; node 22, one thread, this sandbox CPU)
| part | CGAL s | Manifold s |
|---|---|---|
| registration_tray | 3.62 | 0.16 |
| wire_set_jig | 15.27 | 0.30 |
| frame_mandrels | 2.86 | 0.04 |
| pin_jig | 3.80 | 0.12 |
| transfer_stamp | 5.27 | 0.13 |
| **5-part V2 kit subtotal** | **30.8** | **0.75** |
| all 14 parts | 99 s | 2.8 s (incl. node start) |
Module init ~0.05 s per fresh instance (one instance per part, as needed: instance cannot be reused cleanly after callMain).

Larger synthetic patterns (wavy strands, no crossing; node run.mjs with PAT=):
| points | wire_set_jig Manifold | pin_jig M | transfer_stamp M | wire_set_jig CGAL |
|---|---|---|---|---|
| 500 | 0.79 s | 0.30 | 0.27 | n/a |
| 1000 | 1.12 s | 0.51 | 0.55 | 41 s |
| 2490 | 2.56 s | 1.33 | 1.11 | 94 s (12.6 MB ASCII STL) |
STL size at 2490 points: 10.8 MB ASCII for the jig (binary would be about a quarter). CGAL wasm peak RSS about 380 MB at p2500, which is a risk on phones.

### Fidelity against projects/demo/stls (trimesh)
- Bounding boxes: identical for all 14 parts (max difference 0.000 mm) with both backends.
- Volume: 8 parts identical to 3 decimals; text-bearing parts differ 0.01 to 0.17 % without fonts (missing label), and with Noto Sans loaded wire_set_jig is within -0.002 %, glue_spreader +0.013 %, transfer_coupon 0.000 %. Residual is just the label font; no font was bundled with V1 either (native uses the OS default), so labels are not byte-reproducible anyway.
- Watertight: CGAL wasm output: 14/14 watertight and winding-consistent. Manifold backend: 7/14 watertight by trimesh (tolerance_coupon, wire_set_jig and its variants, transfer_stamp, transfer_coupon fail). Cause: 14 to 33 non-manifold edges (4 or 6 faces per edge) and ~20 zero-area triangles at the 0.01 mm eps overlaps (z 2.39/2.40) and float32-rounded vertices (e.g. 15.689999997615814). Volume is correct; trimesh merge/degenerate-removal/fill_holes did not fix it. Slicers usually repair this silently, but it fails a "watertight" gate.
- cad/verify.py (run unmodified via CLOISONNE_STL_DIR against the wasm outputs): CGAL-wasm: 142 `[ok]`, 0 FAIL. Manifold: same 142 probe `[ok]`, but 6 FAIL on the watertight check only. Reference STLs: 142 ok, 0 FAIL. So every point probe (groove depth/width, mirroring, datum pads, undercut, perimeter loop, stamp ridges) passes on wasm output, including the bench-frozen tray/slot_clear geometry.
- Version differences: 2021.01 vs 2025.03/07: no source change needed. All 14 files, including asserts, list comprehension, `each`, `let`, ran with rc 0 and no warnings except text/font and my wrapper's `pattern_name` echo on non-pattern parts. Known risk areas that did not bite here: 2021.01 default is CGAL, newer snapshots changed the STL writer precision, `text()` font metrics, and `--backend=manifold` is still labelled experimental/"new" in these builds.
- Reference STL sizes: V1 is 9.1 MB for 14 parts; wasm ASCII output is 1.1 to 1.4x larger (different triangulation/precision), so binstl is the right default (about 0.12 MB for the coupon vs 0.54 MB).

### Licence (not legal advice)
- OpenSCAD is GPL-2.0-or-later; the wasm builds are GPL and shipping the .wasm to a browser is distribution. Obligation: offer corresponding source (link to the exact openscad / playground build and build recipe, preferably mirror a source tarball on our site) and keep licence texts. It is an aggregate with our site: the web app JS that merely loads the wasm and exchanges files is generally treated as separate programs, but loading it in the same JS bundle is the grey area; keep it in a separate Web Worker/file with its own licence notice and the app talking to it via postMessage.
- Our own .scad files are input to the program, not linked into it. The GPL does not apply to output (STLs), and the OpenSCAD FAQ states models are the author's. So the fixtures can stay under any licence (the V1 repo has none chosen yet). If the .scad files are served to the browser they are visible; that is a business matter, not a licence trigger.
- Playground UI (monaco, mui, model-viewer) is not needed; use only `openscad.wasm` + `openscad.js` from that package. BOSL2 etc. libraries are not used by V1.
- Running the same wasm server-side (Worker or container) is not distribution, so the GPL source-offer duty is lighter (AGPL not involved: OpenSCAD is GPL, not AGPL).

## 3. Option B: native OpenSCAD in a Cloudflare Container
Documented facts (Cloudflare docs, fetched via docs search): instance types lite 1/16 vCPU 256 MiB, basic 1/4 vCPU 1 GiB, standard-1 1/2 vCPU 4 GiB, standard-2 1 vCPU 6 GiB, standard-3 2 vCPU 8 GiB, standard-4 4 vCPU 12 GiB 20 GB disk; custom types need at least 1 vCPU and 3 GiB per vCPU. Billing per 10 ms active: Workers Paid $5/mo includes 25 GiB-h, 375 vCPU-min, 200 GB-h; extra $0.0000025/GiB-s, $0.000020/vCPU-s, $0.00000007/GB-s. Worker size limit is now 64 MiB uncompressed (changelog 2026-09-04); static assets 25 MiB per file; Worker CPU time 5 min max; Worker memory 128 MB.
- Rough cost (calculation, not measured): a standard-2 (1 vCPU, 6 GiB) running a 60 s CGAL job costs about 60 x $0.00002 + 360 GiB-s x $0.0000025 = $0.0012 + $0.0009, about 0.2 cents per kit before the free allowance. Cheap, but cold start (image pull, native openscad 2021.01 Docker image), a queue/status API, R2 for results, per-job isolation, and the "OpenSCAD executes code, sandbox it" duties from ARCHITECTURE.md section 6 become our problem.
- Benefit: exact V1 toolchain (native 2021.01, same STL bytes modulo facet order), long jobs without a visitor's tab open, Python verify.py can run in the same container.
- Not spiked: no Docker/Cloudflare account in the sandbox; the cost above is arithmetic from published rates.

## 4. Option C: JS/WASM kernel (manifold-3d, JSCAD, replicad)
- manifold-3d 3.5.5 (Apache-2.0), wasm 543 KB (205 KB gzip): spike mf.mjs unions per-segment hulls of circles (the stroke_polyline_2d idea) into a CrossSection, extrudes, subtracts from a plate: 142 pts 0.03 s, 1000 pts 0.14 s, 2490 pts 0.32 s, always a valid 2-manifold (genus 0) by construction. Faster than OpenSCAD+Manifold and no watertight problem.
- Port size: wire_set_jig.scad is 221 lines on top of config.scad's 409 lines (helper modules: rounded_rect_2d, stroke_polyline_2d, frame_rect_stroke_2d, kink_relief_2d with a distance-based filter, chamfered_slab, undercut_pocket_cut and lead_in_cut with hull sweeps, datum pad and gap modules, band notches, spring finger, text). About 1100 lines of OpenSCAD in 12 files. manifold-3d has CrossSection offset (delta/round/miter), hull, extrude with scale, boolean ops, so it covers every primitive; missing: text (needs opentype.js), `assert` semantics, and OpenSCAD's offset(delta) corner behaviour and `$fn` arc discretisation, which affect the bench-validated 0.01 mm features. Estimate: 1 to 2 weeks for a first port plus a week to re-prove against the references; every V1 change thereafter must be double-implemented unless V1 is retired.
- JSCAD (@jscad/modeling 2.13, MIT): slower booleans and weaker 2D offset robustness; replicad 1.2.1 (MIT, OpenCascade, about 10 MB+ wasm) gives B-rep/STEP but is slow to load and heavy for this job. opencascade.js is LGPL-2.1 and unmaintained since 2023.
- What would be lost: `.scad` as the source of truth that the owner bench-validated and edits (AGENTS rules 1, 6, 7), the frozen tray geometry as literal text, and verify.py parity unless re-run against the new output (it can be: it only reads STLs).

## 5. Option D: Python CAD under Pyodide
- cadquery/build123d need OCP (OpenCascade bindings), no Pyodide wheel; trimesh + shapely extrude would work in Pyodide only for shapely (shapely has a Pyodide package; the GEOS buffer/union is fine for 2D offsets), but 3D boolean needs manifold3d (pip wheel, has no Pyodide build I could verify) or Blender/OpenSCAD. Net: it replaces OpenSCAD with a port (same cost as C) plus a 10+ MB Pyodide download. Not recommended. Not tested (would need the Pyodide CDN which is blocked here).

## 6. Browser preview, packaging, CI
- Preview: three.js STLLoader (10.8 KB source, three already installed in spike) plus OrbitControls; for binary STL of the p2500 jig (about 2.7 MB) parse time is milliseconds. For manifold-3d output you can skip STL entirely and hand triVerts/vertProperties to a BufferGeometry. Use ASCII only for debug.
- Zip: fflate (browser build 91 KB unminified, streaming zip with STORE or DEFLATE) is enough; JSZip (860 KB node_modules) works but larger. Use binary STL (about 4x smaller than ASCII) so a whole kit is a few MB.
- CI geometry checks: verify.py is Python/trimesh and reads only STLs plus pattern_data.scad: keep it as is. CI job: node harness (this run.mjs) builds the demo project with the pinned openscad.wasm (CGAL backend) and compares to the committed reference STLs (bbox, volume within 0.1 %, watertight) and then runs `CLOISONNE_STL_DIR=... verify.py demo`. That job passed 142/142 here. Pin the wasm hash so the CAD engine version is part of the recipe.

## 7. Mapping V1 parts.json to the V2 kit
V2 kit file -> V1 source (my reading; confirm names with the V2 spec)
- registration_tray.stl <- part `registration_tray` (registration_tray.scad, not pattern dependent, frozen 64.0 x 89.0 pocket)
- wire_jig.stl <- part `wire_set_jig` (flip-transfer groove fixture; mirrored pattern). Fallbacks `wire_set_jig_front`, `wire_set_jig_clear` are optional, default:false.
- frame_mandrels.stl <- part `frame_mandrels`
- pin_jig.stl <- part `pin_jig` (steel pin holes); `pin_jig_printed_pins` as the printed-pin variant if wanted
- transfer_jig.stl <- ambiguous: V1 has no part named transfer_jig. Closest are `transfer_stamp` (marks the pattern on the blank, pattern dependent, group optional) and `wire_set_jig` (which itself does the flip transfer). If V2's "transfer_jig" means the stamp, map to `transfer_stamp`; confirm with the product owner.
- Parts not in the 5-file kit but "core" in V1: press_block, glue_spreader, tolerance_coupon (fixed, non-pattern: ship precomputed static STLs from R2/static assets instead of generating them per user).
- Only 4 of the 5 (wire_set_jig, frame_mandrels, pin_jig, transfer_stamp) depend on the pattern; registration_tray and the other static parts can be pre-built once at deploy time, saving work and avoiding any user-visible risk to the frozen geometry.

## 8. Recommendation
Use A with a split: ship openscad-wasm (playground 2025.03.25 build, pinned by hash, GPL source offered) as the generator, run in a Web Worker in the visitor's browser, with:
1. Preview: Manifold backend (0.75 s for the kit at demo size, 2.6 s for a 2500-point jig), with a visible "preview" label since output is not guaranteed watertight.
2. Final download: CGAL backend, binary STL, run in the same worker (about 31 s demo-size kit; about 41 s for the wire jig alone at 1000 points; larger patterns longer), or, when slow/low-memory, fallback to a queue job.
3. Pre-build the static (non-pattern) parts once.
4. Server-side authority and CI: the same wasm in node (or native openscad in a Cloudflare Container) rebuilds the demo project and runs verify.py on every release.
Keep the V1 .scad files as the single source of truth, unchanged (no edits were needed). Do not port to manifold-3d now; revisit if the CGAL final build proves too slow on real cards.

## 9. Strongest counter-argument
CGAL-in-wasm final builds scale badly (41 s at 1000 points, 94 s at 2490 points, 380 MB RSS) and run on a visitor's phone, while Manifold gives non-watertight STLs; a native container is more predictable and keeps the validated 2021.01 behaviour, and its cost per kit is a fraction of a cent. If real cards routinely reach about 2000 points, browser-only generation is not good enough and Option B (or the manifold-3d port, Option C, which handled 2490 points in 0.3 s and is manifold by construction) wins.

## 10. Risks
- Manifold output not watertight (measured). Do not ship it as the final STL until fixed (try newer OpenSCAD/Manifold, snap eps overlaps in the .scad, or run mesh repair in worker).
- CGAL wasm time and memory on large patterns and mobile; need a progress UI and a cancel; instance is not reusable after callMain, create a fresh one per part.
- wasm engine is a 2025 development snapshot (2025.03.25), not 2021.01: pin it, regression-test against reference STLs in CI, keep the 14-part reference set.
- Fonts: label text needs a bundled font (Noto Sans 200 KB); STL differs slightly from V1 labels.
- GPL compliance: source offer for exact wasm, separate Worker file, notice page.
- Cloudflare: openscad.wasm 9.6 MB fits the 25 MiB static asset limit; serve with brotli (gzip is 2.9 MB). Running it inside a Worker (128 MB memory) was not tested and CGAL at 380 MB would not fit.
- Freezing: anything in wire_set_jig.scad assert() can abort a user's generation; surface assert errors from the wasm log to the UI.
- Could not test: native 2021.01 (not installed), Pyodide (CDN blocked), Cloudflare Containers (no account/Docker). cdn.jsdelivr.net was not needed; npm registry worked for all packages.

## Addendum
CGAL p2490 wire_set_jig finished in 94.4 s (the earlier estimate of "still running" was wrong); native 2021.01 quoted by V1 at about 5 min for similar size, so wasm CGAL was not slower than the V1 claim.
