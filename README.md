# PokeCloisonne V2

A cloisonné **design assistant**: upload a picture of a trading card, get a draft wire
pattern, refine it by eye, and (planned) download a manufacturing kit for building the card
with flat wire, a wooden blank and 3D-printed fixtures. Target home:
`pokecloisonne.abbydavid.com` on Cloudflare.

V1 ([revDWD/pokecloisonne](https://github.com/revDWD/pokecloisonne)) proved the bench process
and the fixtures. It also showed where the real problem is: deciding **which boundaries become
wire**. V2 is built around that decision and around letting a person overrule it.

## What works today (2026-12-01)

| Piece | State |
|---|---|
| `engine/` artwork -> design graph (cells, walls, merge hierarchy) | Works. Software-tested on original synthetic art; eyeballed on five low-resolution real card scans |
| `web/` editor: detail slider, tap a line to toggle wire, undo/redo, filled / wires / original views, save and reopen a project file | Works in Chromium against the local engine |
| Manufacturability checks | Three live checks only (short wire, small cell, wire that separates nothing) |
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
cd engine && python -m pcengine interpret card.jpg -o design.json --preview preview.png
```

Tests: `cd engine && pytest -q` and `cd web && npm test && npm run build`.

## Where to read next

Start with [AGENTS.md](AGENTS.md). Then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/DECISIONS.md](docs/DECISIONS.md) (including the questions waiting for the owner) and
[docs/ROADMAP.md](docs/ROADMAP.md).

No licence has been chosen yet; until one is, all rights are reserved by the owner.
