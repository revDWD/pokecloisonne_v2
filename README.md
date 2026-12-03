# PokeCloisonne V2

Fixture sources live in `cad/` (brought over from V1; this is now the one fixture system). The
browser builds them with OpenSCAD compiled to WebAssembly (`web/public/openscad/`, GPL, see its
`NOTICE.txt`). `cad/build/` is the offline build used by CI and for the prebuilt parts.

A tool for turning **outline artwork** into a real cloisonné card: upload a line drawing of a
card or character, mark the illustration, refine the wire pattern by eye, review how buildable
it is, and (planned) download a manufacturing kit for flat wire, a wooden blank and 3D-printed
fixtures. Target home: `pokecloisonne.abbydavid.com` on Cloudflare.

V1 ([revDWD/pokecloisonne](https://github.com/revDWD/pokecloisonne)) proved the bench process
and the fixtures. V2's first session showed that inferring a cloisonné design from painted card
art is ambiguous and unreliable. On 2026-12-01 the owner pivoted: **the outline artist has
already made the artistic decisions; the product is the editor and the manufacturability tools
around a good outline.** Interpreting colour artwork stays in the code as an experiment and is
not on the path to success.

## Source quality is a requirement

The tool assumes a clean, high-resolution outline and does not try to rescue a poor one.

| | |
|---|---|
| Preferred | SVG outline, or a PNG / JPEG with the illustration 600 px wide or more |
| Warned | 300 to 599 px across the selected illustration |
| Refused | under 300 px: lines run together and do not close |

## What works today (2026-12-01)

Everything runs in the browser. Nothing is uploaded and there is no backend.

| Piece | State |
|---|---|
| Outline -> pattern (`web/src/engine/`) | Works; about 0.4 to 0.6 s. Tested on original drawings; eyeballed on three real 1224 x 1584 px outlines in the browser (four with the Python reference) |
| Crop: any shape, fitted inside the art window (default), or locked to the window's shape, live card preview, resolution check. One scale factor for both axes, unit-tested | Works |
| Editing: tap a line on / off, draw a wire (close a gap, split a cell, free wire), merge two cells, colour a cell, detail slider, gap suggestions, undo / redo | Works |
| Whole-card view with the three frame wires; master pattern SVG download | Works |
| Manufacturability review (off by default, one button): small cell, narrow cell, short wire, free wire, wire that separates nothing | Works; every limit is an assumption from V1, not bench-tested |
| Export manufacturing kit (.zip), built for the stamp-and-place workflow the owner validated at the bench: previews (preview, numbered pattern, true-size template), manufacturing (assembly guide, print guide, build sheet, cut list, report, project file), stl | Works |
| 3D-printable parts in the kit: transfer stamp, frame mandrels, frame-only jig (to try), pin jig (optional) built in the browser for the pattern; registration tray and tolerance coupon prebuilt | Works in Chromium; all STLs watertight; a 67-wire pattern exports in about 48 s. Stamp and tray are bench-proven by the owner; the frame jig is untried |
| Build sheet: wire map, one true-size row per wire, post sizes for curves (supporting information), bench notes | Works |
| Project file, autosave, resume | Works |
| Cloisonné styling pass | Experimental checkbox |
| Bend-aware smoothing (wobble removed, deliberate corners and junctions kept), crossing check, tight-curve check | Works; software-checked, limits assumed |
| Cleanup at the default detail: slivers between close lines merge; nearly straight free wires start hidden | Works |
| Deployment | Deployed by the owner (2026-12); runbook in `docs/DEPLOYMENT.md` |
| `engine/` (Python) | Reference implementation of the outline route and the colour experiment. The web app does not use it |

Nothing in V2 has been bench-tested. V1's bench results are summarised in `docs/MANUFACTURING.md`.

## Run it

```bash
cd web && npm install && npm run dev
```

Open the printed URL. "Try the demo drawing" needs no file.

Tests and build:

```bash
cd web && npm test && npm run build
```

The Python reference (optional):

```bash
cd engine && pip install -e ".[api,dev]" && pytest -q
```

## Where to read next

Start with [AGENTS.md](AGENTS.md). Then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/DECISIONS.md](docs/DECISIONS.md) (including the questions waiting for the owner) and
[docs/ROADMAP.md](docs/ROADMAP.md).

No licence has been chosen yet; until one is, all rights are reserved by the owner.
