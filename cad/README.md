# Fixtures (OpenSCAD)

These files were copied unchanged from V1 (`revDWD/pokecloisonne`, `cad/`, commit 72dd1b4) on
2026-12 with the owner's approval. From here on **this directory is the one fixture system**;
V1 is a reference and is no longer the place to change fixtures.

- `*.scad`: one file per part; all parameters in `config.scad`; every part includes
  `pattern_data.scad`, which the web app writes (`web/src/core/scad.ts`).
  `pattern_data.scad` here is V1's placeholder so the files open in the OpenSCAD GUI.
- `parts.json`: the part list (which file, which variables, which parts depend on the pattern).
- `verify.py`: geometry checks on built STLs.

Frozen by bench validation (V1 round 1): registration tray pocket 64.0 x 89.0 mm with three
datum pads; `slot_clear = 0.25`. Do not change them without a bench reason.
Everything else is unvalidated until the owner prints it.
