# Fixture build (node)

Reproducible offline build of the OpenSCAD fixtures in `cad/`, using the same wasm OpenSCAD the web app ships.

    cd cad/build && npm ci
    node build.mjs --pattern <pattern_data.scad> --out <dir> [--parts a,b] [--backend cgal|manifold] [--prefix demo_]
    node build.mjs --out <dir> --parts registration_tray,... --manifest <file>      # also write a manifest
    node build.mjs --out <dir> --check-manifest web/public/fixtures/manifest.json   # fail if prebuilt files are stale

- Parts come from `../parts.json`; default (no `--parts`) is every part with `default: true`. `defines` are applied.
- One fresh wasm instance per part, built sequentially (CGAL peaks ~400 MB per instance; never run builds in parallel).
- Binary STL (`--export-format=binstl`). Non-zero exit and the OpenSCAD output on any failure.
- `--pattern` defaults to `../pattern_data.scad` (the placeholder). `--prefix` applies to pattern-dependent parts only
  (`verify.py` expects `demo_wire_set_jig.stl` etc.).
- Labels (`text()`) use Noto Sans, taken from the same pinned package (`dist/libraries/fonts.zip`).

## Pin

`openscad-playground` **2.4.0** (OpenSCAD 2025.03.25 snapshot, Manifold built in), exact version in `package.json`/`package-lock.json`.
`dist/wasm/openscad.wasm` sha256: `f72ce246c02c0e501990837102be383326b153fd761774ebfacce5c80c5ecf26`
(also recorded in `web/public/fixtures/manifest.json`).

## Backends

CGAL is the reference (watertight, passes `verify.py`, byte-reproducible: the manifest sha256 values are checked in CI).
Manifold is 10 to 50 times faster but its STL contains zero-area faces on the jig and stamp, so trimesh reports them
not watertight; use it for previews and smoke builds only.

## Prebuilt files

`web/public/fixtures/` holds the pattern-independent parts built with CGAL. Regenerate after any change to `cad/*.scad`, `parts.json` or the wasm pin:

    node build.mjs --out ../../web/public/fixtures --manifest ../../web/public/fixtures/manifest.json \
      --parts registration_tray,tolerance_coupon,press_block,glue_spreader,transfer_coupon

`bench_validated` is true only for `registration_tray` (pocket and datum pads validated on V1's bench).
Tests: `cad/tests/run.sh [cgal|manifold]`.
