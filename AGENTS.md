# AGENTS.md: orientation for AI agents and new contributors

Read this first, then the documents it points to. Update section 5 whenever the state changes.

## 1. What this is

- A web platform that turns **outline artwork** into a cloisonné design and a manufacturing
  kit: smooth, non-crossing wires enclosing cells, buildable on a 2.5 x 3.5 in blank.
- Workflow: upload outline -> review -> edit -> manufacturability review -> kit -> zip.
- **The editor and the manufacturability tools are the product.** The outline artist has
  already decided which boundaries matter; the software does not try to out-guess them.
- Automatic interpretation of colour artwork is a research side line (`--mode colour`). Do not
  spend roadmap time on it and do not make anything depend on it (`docs/DECISIONS.md`, D11).
- Success means: a person with no CAD experience uploads an outline, refines the pattern
  visually, and downloads a complete kit that builds a real card.
- V1 (`revDWD/pokecloisonne`, Python CLI) holds the bench-validated fixtures, the review and
  scoring code and the manufacturing documents. V2 reuses those.

## 2. Map

| You need | Go to |
|---|---|
| Modules, data flow, where each thing runs | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| The central data contract | [docs/DESIGN_GRAPH.md](docs/DESIGN_GRAPH.md) |
| How an outline becomes a pattern, what goes wrong, the colour experiment | [docs/INTERPRETATION.md](docs/INTERPRETATION.md) |
| Screens, gestures, what the first editor must and must not do | [docs/UX.md](docs/UX.md) |
| Physical rules and their evidence level, kit contents | [docs/MANUFACTURING.md](docs/MANUFACTURING.md) |
| Cloudflare plan and runbook | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Decisions taken, and questions waiting for the owner | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Proposal for Cloisonné Studio (general platform, AI candidates, style engine) | [docs/STUDIO_PROPOSAL.md](docs/STUDIO_PROPOSAL.md) |
| David's Cloisonne Tool: measured findings and proposed architecture (round 2) | [docs/DCT_PROPOSAL.md](docs/DCT_PROPOSAL.md) |
| DCT style gallery, round 3: one heron in three styles, results and next steps | [docs/DCT_GALLERY.md](docs/DCT_GALLERY.md) |
| Milestones | [docs/ROADMAP.md](docs/ROADMAP.md) |
| Raw research behind all of the above | [docs/research/](docs/research/) |

| Code | Where |
|---|---|
| Outline engine (TypeScript, no DOM) | `web/src/engine/`: `ingest.ts` (picture -> ink, quality gate), `outline.ts` (ink -> design graph), `smooth.ts` (bend-aware smoothing), `wire.ts` (wire styling pass), `wirestats.ts` (wire quality measures), `arcs.ts`, `raster.ts`, `gaps.ts` |
| Review, card geometry, crop geometry, kit contents, project file | `web/src/core/review.ts`, `card.ts`, `crop.ts`, `kit.ts`, `session.ts` |
| Python reference and colour experiment (not used by the web app) | `engine/pcengine/`: `outline.py` (the primary route), `interpret.py` (entry point and the colour experiment), `hierarchy.py` (merge tree), `arcs.py` (shared boundaries), `layout.py` (card layouts), `graph.py` (reading a design), `api.py` (HTTP), `cli.py` |
| Editor model (TypeScript, no DOM) | `web/src/core/graph.ts` |
| Editor UI | `web/src/main.ts`, `web/index.html`, `web/src/style.css` |
| Tests | `engine/tests/`, `web/src/core/*.test.ts` |

## 3. Rules that matter

1. **The design graph is the contract** between engine and editor. Change
   `docs/DESIGN_GRAPH.md`, the engine and `web/src/core/graph.ts` together, and bump `schema`.
2. **The TypeScript engine is the product; the Python one is a reference.** They share the
   algorithm, not a test suite. If you change the outline algorithm, change `web/src/engine/`
   first and say in the commit whether the Python copy was updated.
3. **Edits are data.** Every user action is an `Op` in an ordered log; state is a replay of
   the log. Never mutate the design to record an edit.
4. **Say what is validated.** Label every claim bench-tested, measured in software,
   calculated or assumed. Almost every physical limit is currently *assumed*
   (`docs/MANUFACTURING.md`). Do not show uncalibrated minutes or percentages as fact.
5. **Original test art only in the repository.** No franchise characters, card scans or
   third-party art in tests, demo data, docs or screenshots. Evaluate on real cards locally
   and describe the result in words.
6. **Nothing leaves the browser.** No uploads, no image storage, no backend services. Do not
   add a server dependency to the outline workflow.
9. **Assume good input.** Minimum source quality is a requirement (`README.md`). Warn or
   refuse; do not add code that compensates for low-resolution or noisy outlines.
10. **The ink is the source of truth.** A project is the cropped ink mask plus the op list.
    Edits that change topology paint into the ink and the design is derived again; edits
    name places in millimetres, never ids.
7. **V1's bench-frozen geometry stays frozen** in `cad/`: tray pocket
   64.0 x 89.0 mm with its three datum pads, `slot_clear = 0.25`. The `.scad` files remain the
   source of truth for fixtures.
8. **Look at the picture.** After any interpreter change, run it on real outlines and look at the
   previews; test scores on synthetic art are necessary, not sufficient.

## 4. How work is organised

Work is led by one agent that delegates research and independent review to sub-agents. The
owner prefers sub-agent work to go to less expensive models where possible. Sub-agents get
non-overlapping file ownership. Anything that will be printed gets an independent review by
an agent that has not seen the work. Commit small, one concern per commit, and say in the
message whether the change was software-checked only.

## 5. Current state

- 2026-12-01, session 1: research (six reports in `docs/research/`), colour-hierarchy
  interpreter, first editor. V1's interpreter failed on every real card scan.
- 2026-12-01, pivot: the owner made outline artwork the input. Added the outline route
  (`engine/pcengine/outline.py`), a crop step in the editor, wire chaining through junctions.
  Architecture and roadmap revised (`docs/DECISIONS.md` D11 to D13, `docs/ROADMAP.md`).
- 2026-12-01, session 3: the owner confirmed the static, in-browser approach and made source
  quality a requirement. The outline route was ported to TypeScript; the editor gained draw
  wire, merge, colour, gap suggestions, on-canvas warnings, the whole-card view, autosave and
  the pattern SVG download. The web app no longer calls any API.
- Not built: curve fitting and crossing checks, erase part of a line, protect a cell, zoom
  and loupe, native SVG path input (SVGs are rasterised), the kit (STL, documents, zip),
  deployment.
- 2026-12, first real use: the owner deployed the site and used it. Verdict: the workflow is
  right; what remains is refinement. Changes made from that feedback are in `docs/UX.md`
  ("From first use"). Patterns still need cleanup and manufacturability tuning before the
  owner would generate fixtures from them: curve fitting and simplification are next.
- 2026-12, second round: custom crop is the default; bend-aware smoothing
  (`web/src/engine/smooth.ts`), crossing and tight-curve checks (`web/src/core/checks.ts`,
  `review.ts`) and default cleanup are in. `findPinches` exists but is not used yet.
  The owner's measure of progress is fewer edits from "very close" to "ready".
- 2026-12, direction: the owner wants a manufacturing platform. Roadmap sections A to D in
  `docs/ROADMAP.md` (tooling in the kit, SVG, styling pass, general Studio mode). The kit still
  contains no STL; `web/src/core/scad.ts` writes V1's `pattern_data.scad` and was proven in
  node only. The styling pass is an experimental checkbox.
- 2026-12, manufacturing loop: `cad/` holds the fixtures (from V1); `web/src/cad/` builds them in
  a Web Worker; `web/src/core/gate.ts` decides whether they may be built; `scad.ts` writes
  `pattern_data.scad` and places pins; `guide.ts` writes the print and assembly guides;
  `cad/build/` is the offline build and CI check. The next milestone is the owner's physical
  build; do not start new workflows before it.
- 2026-12-03, bench decision: the build workflow is **stamp-and-place** (D26 to D31,
  `docs/WORKFLOW_REVIEW.md`). No interior wire jig, no wire budget or tiers, no generated
  formers. Sharp folds are easy and never a warning. Do not reintroduce any of these without
  new bench evidence from the owner.
- 2026-12-05, Studio investigation: six independent reports (`docs/research/studio_*.md`) and a
  synthesis, `docs/STUDIO_PROPOSAL.md`. Proposal only: no decision changed, nothing built. It
  waits on the owner's answers in its section 10 (reopening D11, model downloads, scope).
- 2026-12-05, owner's answers (`docs/DECISIONS.md` DCT1 to DCT7): the general platform is a
  separate product, "David's Cloisonne Tool", on its own subdomain. PokeCloisonne stays as it is;
  do not generalise the card app. Second round done: ten reports (`docs/research/dct_*.md`, five of
  them measured on original generated test art kept outside the repo) and `docs/DCT_PROPOSAL.md`.
  Waiting on its section 9.
- 2026-12-07, owner's answers (`docs/DECISIONS.md` DCT8 to DCT13): separate repo
  `Davids-Cloisonne-Tool`; browser only, no server inference; first milestone is artistic: a
  gallery showing one source image as Minimalist, Japanese-inspired and Art Nouveau
  interpretations.
- 2026-12-07, gallery round done (`docs/DCT_GALLERY.md`). It holds twelve plates of one heron, four per
  style, plus reliability runs on a painted heron and a fox. Images and the scratch programmes are
  kept outside the repo. The three styles are clearly different, as an independent reviewer
  confirmed. The weak link is the shared subject outline: ragged tips, wandering interior lines, and
  a broken fox.
- 2026-12-08, owner's verdict (`docs/DECISIONS.md` DCT14, DCT15): direction approved; the owner will
  build Minimalist M3 and Japanese-inspired J3a. DCT work continues in `revDWD/Davids-Cloisonne-Tool`;
  nothing in this repository changes for it.
- 2026-12-08, golden kit test (`web/src/core/kitfiles.test.ts`, DCT phase 0): `kitFiles()` assembles the zip contents purely; a snapshot of every file's path and SHA-256 fails if any kit byte changes (the preview PNG is a fixed stand-in; STL not covered). Known crash reproduced in a skipped test: crossing strokes make `stitch()` throw.
- 2026-12-11, wire styling round (`docs/research/wire_style.md`, `docs/INTERPRETATION.md` A2c, D32, D33):
  - `web/src/engine/wire.ts` redraws wires as arcs, lines and folds, with one tangent through
    junctions, ideal small shapes and a hard limit against the drawn line.
  - The styling checkbox is now a strength slider stored in `set_style`. Strength 0 is
    unchanged.
  - Measured on original stand-in outlines; a blind review preferred the styled versions.
  - Second pass on the 71-picture DCT test set (213 machine-drawn outlines, kept outside the
    repo): found and fixed added crossings, changed free lines, lopsided circles and folded
    petal tips. Never changes cells or adds a crossing on that set. Open: clusters of tiny
    cells, flattened scallops (A2c).
  - Waiting on the owner's judgement on real outlines.
  - Python copy not updated.
- Waiting on the owner: `docs/DECISIONS.md` Q-list. Wanted from the owner: sample SVG files; agreement to copy V1's `cad/` here.
