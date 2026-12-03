# Manufacturing

Full inventory (about 90 rules with code locations): `research/manufacturing.md`.

## Process modelled

Flat aluminium wire 0.28 x 1.0 mm on edge, glued to a purchased wooden blank 2.5 x 3.5 in
(63.5 x 88.9 mm, about 3 mm thick), three nested frame wires derived from the card, art
window about 47.3 x 36.3 mm, fixtures printed on an FDM printer with a 0.4 mm nozzle.

## Evidence levels: be honest about them

| Evidence | What |
|---|---|
| **Bench-validated in V2 (owner, 2026-12)** | The registration tray aligns; the tolerance coupon's dimensions hold; stamping the pattern onto the blank works; placing wires by hand on the stamped blank, gluing section by section and waiting for tack, is easier than jig transfer; sharp folds form easily |
| **Tried and rejected in V2** | The all-wires mirrored transfer jig at 45 to 70 wires: unreadable, mirrored, too dense to print cleanly |
| **Bench-validated (V1 round 1)** | Registration tray pocket 64.0 x 89.0 mm with three datum pads; `slot_clear` 0.25 mm (groove 0.53 mm); the wire jig forms and positions wire accurately |
| **Measured with calipers** | Wire 0.28 x 1.0 mm; blank size; middle frame inset 3.861 mm |
| **Observed once** | About 50 % of wires transferred on first press with the old flip process |
| **Assumed** | Minimum cell 3 mm2; minimum land 0.45 mm (V1's own research calls 0.9 reliable and 0.45 fragile); wires under 5 mm are tweezers-only; minimum gap 1.1 mm; minimum bend radius 0.8 mm |
| **Uncalibrated heuristics** | Difficulty score, the ceiling of 75, bench minutes, transfer risk. No timed build exists |
| **Not validated** | Rev 2.1 mandrels, inverted transfer, flush outer loop. Filling is not modelled at all |

Consequences for the product: show counts and hard-rule pass / fail live; show effort as a
three-step label with a relative heat overlay; do not show minutes or percentages as fact.
Tag every number in the kit as rule or estimate. Replace the "difficulty 75" ceiling with an
explicit budget (wires, wire length, smallest cell) until builds have been timed.

## One process profile (planned)

V1 has drifted constants (two time formulas, glue mass, frame inset in `config.scad` against
the Python value, press block size). V2 will hold every number in one `process_profile.json`
with value, evidence level and a frozen flag, read by the engine, the editor's live checks,
the reports and the `.scad` parameters. One supported profile at launch.

## Kit contents

| Kit file (brief) | Source in V1 | Note |
|---|---|---|
| `previews/preview.png`, `difficulty.png`, `heatmap.png` | `render.py`, `heatmap.py` | exists |
| `patterns/master_pattern.svg`, `template_print.svg` | `render.py` (`svg/`) | folder renamed |
| `manufacturing/report.txt`, `cut_list.txt`, `manufacturing_report.md`, `assembly_guide.md` | `review.py`, `mfgreport.py`, `guide.py` | exists |
| `stl/registration_tray.stl` | `registration_tray` | bench-validated, pattern-independent: prebuild once |
| `stl/wire_jig.stl` | `wire_set_jig` | renamed |
| `stl/frame_mandrels.stl`, `pin_jig.stl` | same names | mandrels unvalidated |
| `stl/transfer_jig.stl` | `transfer_stamp` | confirmed by the owner, 2026-12 |
| `project/configuration.json`, `metadata.json` | `project.json` | split in two |

Recommended additions: `press_block` and `glue_spreader` (the assembly guide needs them),
`tolerance_coupon` as a first print for a new printer, `pattern.json` so the site can reopen
a kit, and an optional colour plan (numbered cells with sampled colours). V1's "wires only"
was a scope choice; V2's cells already carry a colour.

## Checks built in the editor

`web/src/core/review.ts`, limits in `LIMITS` (all assumed): cell under 3 mm2; cell under
1.1 mm at its widest (wires too close); wire under 5 mm; free wire (stands on nothing); wire
with the same cell on both sides. Not built: bend radius, kinks, crossings, land between
wires as printed, effort score.

## Checks by where they can run

Instant in the editor: crossings, wire length, bends and kinks, gap and land against
neighbours, small cells, cut lengths. On review (engine): V1's cleaning passes, fidelity,
hotspots. Not yet anywhere: printability of the jig as built (V1's QA found printed lands
under 0.30 mm where the report said 0.53).

## Calibration

A link or QR code in each kit to a short form: phase times, which wires stayed in the jig,
frame fit, printer and glue. Twenty to thirty builds would turn the heuristics into estimates.
