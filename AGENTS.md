# AGENTS.md: orientation for AI agents and new contributors

Read this first, then the documents it points to. Update section 5 whenever the state changes.

## 1. What this is

- A web platform that turns card artwork into a **cloisonné design**: a small set of smooth,
  non-crossing wires enclosing cells of one colour each, buildable on a 2.5 x 3.5 in blank.
- The hard problem is **interpretation** (which boundaries become wire), not tracing and not
  fixtures. The system proposes; the user decides. The editor is core, not an extra.
- Success means: a person with no CAD experience uploads card art, refines the pattern
  visually, and downloads a complete kit that builds a real card.
- V1 (`revDWD/pokecloisonne`, Python CLI) holds the bench-validated fixtures, the review and
  scoring code and the manufacturing documents. V2 reuses those; it replaces V1's front end.

## 2. Map

| You need | Go to |
|---|---|
| Modules, data flow, where each thing runs | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| The central data contract | [docs/DESIGN_GRAPH.md](docs/DESIGN_GRAPH.md) |
| Why the interpreter works the way it does, what it gets wrong | [docs/INTERPRETATION.md](docs/INTERPRETATION.md) |
| Screens, gestures, what the first editor must and must not do | [docs/UX.md](docs/UX.md) |
| Physical rules and their evidence level, kit contents | [docs/MANUFACTURING.md](docs/MANUFACTURING.md) |
| Cloudflare plan and runbook | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Decisions taken, and questions waiting for the owner | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Milestones | [docs/ROADMAP.md](docs/ROADMAP.md) |
| Raw research behind all of the above | [docs/research/](docs/research/) |

| Code | Where |
|---|---|
| Interpreter (Python) | `engine/pcengine/`: `interpret.py` (pipeline), `hierarchy.py` (merge tree), `arcs.py` (shared boundaries), `layout.py` (card layouts), `graph.py` (reading a design), `api.py` (HTTP), `cli.py` |
| Editor model (TypeScript, no DOM) | `web/src/core/graph.ts` |
| Editor UI | `web/src/main.ts`, `web/index.html`, `web/src/style.css` |
| Tests | `engine/tests/`, `web/src/core/*.test.ts` |

## 3. Rules that matter

1. **The design graph is the contract** between engine and editor. Change
   `docs/DESIGN_GRAPH.md`, the engine and `web/src/core/graph.ts` together, and bump `schema`.
2. **One wire rule, two implementations.** `engine/pcengine/graph.py` and
   `web/src/core/graph.ts` must agree on which walls are wire. Keep the TypeScript side small.
3. **Edits are data.** Every user action is an `Op` in an ordered log; state is a replay of
   the log. Never mutate the design to record an edit.
4. **Say what is validated.** Label every claim bench-tested, measured in software,
   calculated or assumed. Almost every physical limit is currently *assumed*
   (`docs/MANUFACTURING.md`). Do not show uncalibrated minutes or percentages as fact.
5. **Original test art only in the repository.** No franchise characters, card scans or
   third-party art in tests, demo data, docs or screenshots. Evaluate on real cards locally
   and describe the result in words.
6. **The engine is stateless**: bytes in, JSON out, nothing stored. Uploaded artwork is not
   kept anywhere unless the owner decides otherwise (`docs/DECISIONS.md`, Q1).
7. **V1's bench-frozen geometry stays frozen** when the fixtures are brought over: tray pocket
   64.0 x 89.0 mm with its three datum pads, `slot_clear = 0.25`. The `.scad` files remain the
   source of truth for fixtures.
8. **Look at the picture.** After any interpreter change, run it on real cards and look at the
   previews; test scores on synthetic art are necessary, not sufficient.

## 4. How work is organised

Work is led by one agent that delegates research and independent review to sub-agents. The
owner prefers sub-agent work to go to less expensive models where possible. Sub-agents get
non-overlapping file ownership. Anything that will be printed gets an independent review by
an agent that has not seen the work. Commit small, one concern per commit, and say in the
message whether the change was software-checked only.

## 5. Current state

- 2026-12-01: foundation session. Research done (six reports in `docs/research/`),
  architecture chosen, first vertical slice built: engine interpreter and web editor.
- Finding that drives the design: V1's interpreter was run on real card scans for the first
  time and failed on all of them (`docs/INTERPRETATION.md`, section 1).
- Not built: card rectification and crop confirmation, subject assistance, add / split wire,
  curve fitting to a bend radius, the V1 manufacturing pipeline behind the editor, kit zip,
  STL generation, deployment.
- Blocked on the owner: the questions in `docs/DECISIONS.md`. Higher-resolution card images
  are the most useful thing the owner can supply.
