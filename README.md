# PokeCloisonne V2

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

## What works today (2026-12-01)

| Piece | State |
|---|---|
| `engine/` outline drawing -> design graph (cells, walls, free strokes, size hierarchy) | Works. Tested on original synthetic art; eyeballed on one high-resolution real outline (a clean 28-wire pattern in 0.6 s) and five 200 px ones (too small: lines do not close) |
| `web/` upload, drag a box round the illustration, detail slider, tap a line to toggle wire, undo/redo, views, project file | Works in Chromium against the local engine |
| Manufacturability checks | Three live checks only (short wire, small cell, wire that separates nothing) |
| Colour artwork route (`--mode colour`) | Experimental; a rough draft at best |
| Kit generation (templates, reports, STLs, zip) | **Not built.** Plan and measured feasibility in `docs/` |
| Deployment | **Not deployed.** Plan in `docs/DEPLOYMENT.md` |

Nothing in V2 has been bench-tested. V1's bench results are summarised in `docs/MANUFACTURING.md`.

## Run it

```bash
cd engine && pip install -e ".[api,dev]" && uvicorn pcengine.api:app --port 8000
```

```bash
cd web && npm install && npm run dev
```

Open the printed URL. "Try the demo drawing" works without the engine.

Command line, without the web app:

```bash
cd engine && python -m pcengine interpret outline.png --art-box 0.16,0.18,0.83,0.51 -o design.json --preview preview.png
```

Tests: `cd engine && pytest -q` and `cd web && npm test && npm run build`.

## Where to read next

Start with [AGENTS.md](AGENTS.md). Then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/DECISIONS.md](docs/DECISIONS.md) (including the questions waiting for the owner) and
[docs/ROADMAP.md](docs/ROADMAP.md).

No licence has been chosen yet; until one is, all rights are reserved by the owner.
