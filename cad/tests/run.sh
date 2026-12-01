#!/usr/bin/env bash
# Builds the four pattern-dependent core parts from the demo pattern, plus the registration tray, then runs
# cad/verify.py on them.  Usage: cad/tests/run.sh [cgal|manifold]   (default manifold = fast; CI uses it)
# Needs: node 22, `npm ci` in cad/build, python with numpy + trimesh.   Output: $OUT (default cad/tests/_out, gitignored)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
backend="${1:-manifold}"
out="${OUT:-$here/_out}"
rm -rf "$out"; mkdir -p "$out"
node "$here/../build/build.mjs" --pattern "$here/pattern_data.scad" --out "$out" --prefix demo_ --backend "$backend" \
  --parts registration_tray,wire_set_jig,frame_mandrels,transfer_stamp,pin_jig
CLOISONNE_STL_DIR="$out" python3 -I "$here/../verify.py" demo "$here/pattern_data.scad"
