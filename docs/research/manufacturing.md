> Raw report from a research sub-agent, 2026-12-01. Source material for the documents in `docs/`, not reviewed line by line.
> Where it disagrees with `docs/DECISIONS.md`, the decision log wins. Items it marks unverified are unverified.

# PokeCloisonne V2: Manufacturing Engineering findings

Source: read-only review of /home/user/pokecloisonne (V1, state "paused 2026-11-30, Rev 3"). Evidence levels used below:
**B** bench-validated (docs/VALIDATION_LOG.md round 1), **M** measured by the owner with calipers on the prototype / blank (not a process result), **C** calculated or reasoned in a review document, never tested, **A** assumed (engineering judgment or FDM rule of thumb, sometimes sourced from web research tagged [J]).
"Software-measured" is NOT evidence; every number the software produces about a pattern is geometry, not physical proof.

## 0. Headline findings

1. Only a handful of numbers are bench-validated: pocket 64.0 x 89.0 mm, the 3 datum pads, `slot_clear` 0.25 (groove 0.53), and "wire shapes/positions accurate in the groove jig". Everything about transfer (glue, inversion, relief, curbs, time, yield) is reasoned only. The single yield data point (about 50 % on 21 wires, Rev 1 flip transfer, no times) is the only calibration datum for any score.
2. The "physics constraints" in AGENTS.md rule 4 (land 0.45 mm, cell 3 mm2, wire under 5 mm tweezers-only, straight wire does not stand) are rules of thumb, not measurements. Land 0.45 = one 0.4-nozzle perimeter; the sourced research says 0.9 mm (2 perimeters) is reliable and 0.45-0.5 is "absolute, fragile".
3. Report checks are computed on the 2D pattern, not on the generated jig. QA Rev 2 found STL lands under 0.30 mm and unprintable islands where the report said "minimum land 0.53" (kink reliefs merge grooves; `kink_min_leg` was added since, but the island/neck check was only recommended). V2 must validate the same geometry that gets printed, or say it does not.
4. Duplicate / drifting constants: review.py has its own hard-coded difficulty class (easy < 4 / moderate < 9) and time formula (0.5/wire + 0.25/bend + 0.5/kink + 0.5/short + L/60) separate from scoring.py + calibration.json (0-100 bands 20/40/60; setup 10 min, frames 3 min, tweezers 1 min, rework). report.txt therefore carries two difficulty vocabularies and two time estimates. guide.py and transfer_review 7.1 still say 0.9-1.2 g glue while the spreader (notch_a 1.3 x 0.3) and QA review point to 0.7-0.9 g. config.scad `middle_frame_inset` 3.175 vs model.py 3.861 ("reference only"). press_block is 61.5 x 86.9 x 10 in parts.json, 61 x 86 in transfer_review. V2 needs one rules file to kill this class of drift.

## 1. Manufacturing rules inventory (candidate V2 `manufacturing_rules.json`)

Columns: rule | value | where in V1 | evidence.

### 1.1 Materials and blank (inputs, not rules)

| Rule | Value | Where | Evid. |
|---|---|---|---|
| Wire thickness (seen from front) | 0.28 mm | model.DEFAULT_WIRE_T, WireSpec.thickness, config.scad wire_t | M (calipers) |
| Wire height on edge | 1.0 mm | config.scad wire_h | M; every vendor listing says 1 mm |
| Wire material | soft flat aluminium | VALIDATION_LOG equipment | B (what was used) |
| Wire thickness market range | 0.3-0.5 mm; 0.28 is the owner's roll | research s1 | listings |
| Blank | 63.5 x 88.9 x ~3 mm, corner r 3.175, wood | model.DEFAULT_CARD, DEFAULT_CARD_R, config blank_t | M nominal; cut size varies between blanks (B observation) |
| Blank size tolerance handled | pocket allows +0.5 mm X, +0.1 mm Y oversize; undersize never matters | config free_clear_x/y | B |
| Blank sealing | PVA 1:1 with water, dry 1 h, 320 grit; paper-slide flatness test | guide.py steps 1-2, transfer_review 4.7 | C |

### 1.2 Frame rules

| Rule | Value | Where | Evid. |
|---|---|---|---|
| Outer loop: outer face flush with blank edge, centre-line inset wire_t/2, r = card_r - wire_t/2 | inset 0.14, r 3.035 | model.derive_frames | M (prototype follows perimeter); flush fit on real blanks unvalidated |
| Middle loop centre-line inset from edge | 3.861 mm (0.152 in), square corners | model.DEFAULT_MIDDLE_INSET | M, ambiguous: centre-line vs outer face (open question in PROJECT_CONTEXT) |
| Art window | 47 x 36 mm, centred X, top 8 mm below card top (x 8.25, y 44.9) | model.DEFAULT_WINDOW* | M-ish |
| Frame-to-frame centre distance | >= slot_w + min_land = 0.98 mm | model.frame_issues | A (derived) |
| Frame must not overhang blank | face inset >= -0.005 | frame_issues | geometry |
| Load order | window, middle, art, outer last | review.LOAD_ORDER | C |
| Frame cut length / butt joints | cut 2-3 mm long, trim; joints window top mid, middle bottom 1/4, outer bottom 3/4 | review.frame_loop_table | A |
| Mandrel = inside of loop (rect - wire_t, r - wire_t/2) | outer 62.94 x 88.34 | model.frame_inside | C; **Rev 2.1 mandrels unvalidated** (Rev 1 ones were too small) |

### 1.3 Pattern generation / simplification (PatternParams, model.py; simplify.py; geom.py)

| Rule | Default | Evid. |
|---|---|---|
| min_len (drop open pieces shorter) | 3.0 mm | A |
| min_cell (cell cannot be filled below) | 3.0 mm2 | A |
| min_cell_keep (inside keep regions) | 1.2 mm2 | A (eye loops < ~2.5 mm are hand-set, QA P1-2) |
| min_gap (parallel wires closer collapse) | 1.1 mm centre to centre (~ slot 0.53 + land 0.45 + margin); junction exclusion 1.5 x min_gap | A |
| parallel_frac | 0.6 | A |
| snap | 0.6 mm | A |
| frame_snap | auto, fallback 1.4 mm | A |
| tol (RDP) | 0.15 mm (0.05 for hand-edited SVG) | A |
| MIN_SPACING between points | 0.3 mm (geom.py) | A |
| SELF_SEP (same wire measured as two wires beyond) | 2.5 mm along wire (geom.py) | A, added after QA P1-3 |
| through_angle | 35 deg | A |
| max_points | 1200 | A (CAD budget) |
| tip_width / TIP_ANGLE / notch_depth | 1.0 mm / 50 deg / 0.8 mm | A |
| border_dup, margin | 1.5, 0.8 mm | A |
| detail_level factors 1..5 | 1.8/1.35/1.0/0.8/0.6 (priority.LEVEL_FACTOR) | A (UI knob) |
| class weights silhouette/feature/structure/detail | 4/3/2/1 | A |
| Artwork resolution | >= 12 px/mm (window >= 600 px); warns < 8 px/mm | A; synthetic art only |

### 1.4 Wire physics / forming

| Rule | Value | Evid. |
|---|---|---|
| Crossings = 0 (ends may butt; 0.3 mm end tolerance) | 0 | geometric hard rule |
| min_radius (tighter = kink) | 0.8 mm | A |
| kink_angle (single-vertex turn always kink) | 60 deg | A |
| pin_angle (bend counted / pin placed) | 35 deg | A |
| pin_d / pin_spacing (min 2.6, clamped) / max_pins | 2.0 mm / 2.6 / 60 | A, pin jig unvalidated |
| SHORT_LEG_MM (cannot be held in pliers) | 1.5 mm | A |
| TWEEZERS_MM (largest dimension) | 5 mm; small < 12; fingers < 40 | A |
| straight_dev (straight = bow below) | 0.3 mm; marginal if dev < max(0.6, 0.03 L) | A (leaning of straight wire consistent with Rev 1) |
| Cut allowance per butting end | wire_t/2 + 0.1 = 0.24 mm | A |
| butt_gap in pattern_data.scad | 0.25 mm | A |

### 1.5 Jig printability (WireSpec + cad/config.scad)

| Rule | Value | Evid. |
|---|---|---|
| slot_clear | 0.25 mm -> groove 0.53 | **B** (coupon, 0.20-0.30 best); printer/material/nozzle specific |
| min_land | 0.45 mm | A (research: 0.9 reliable, 0.45-0.5 fragile) |
| groove depth / wire_proud | 0.75 / 0.25 (5 layers @0.15); 0.40 proud for contact glue | C; assumes PVA on PETG; QA P1-1: glue ridges 0.3-0.5 vs 0.25 proud |
| curb_w / floor_relief_d | 1.2 / 0.60 mm | C |
| kink relief: > 30 deg, dia slot_w+0.5, both legs >= 1.5, loop >= 4.0, land >= 0.45 | | C; island/neck check missing |
| nozzle / layer / min_wall | 0.4 / 0.15 / 0.86 | B setup; min_wall A |
| Pocket 64.0 x 89.0; pads at 0.2/0.8 height and 0.5 width, pad_len 8 | | **B, frozen** |
| pad_proj 0.4, undercut 1.2, edge_glue_gap 0.4, thumb 16, finger 22, band notch 5 x 1.2 at +-14 | | C |
| Bed limit | 250 x 210 | A (printer-specific; make configurable) |
| Print settings | PETG jig/tray, PLA coupon/mandrels; 0.15 layer, 3 perimeters, Classic, external-first, 7 top layers, ironing off | B (owner printed so) + research [J] |

### 1.6 Process parameters (guide.py, transfer_review)
All C (none bench tested): PVA 0.9-1.2 g (stale; QA says 0.7-0.9), film 0.13-0.17 mm, spread 30 s, contact < 90 s, press 1 kg 5 s, flip < 20 s, tap 10-20, weight 0.5 kg, cure 45-60 min then overnight. Yield: reasoned >90 % for inverted transfer; **observed ~50 % for flip transfer (Rev 1)**.

### 1.7 Review thresholds / verdict

| Rule | Value | Where | Evid. |
|---|---|---|---|
| FIX FIRST | any crossing; any groove overlap (land <= 0); severe (>= 65) printability hotspot; transfer >= 70; manufacturing < 55 | scoring.verdict | crossings/overlaps geometric; rest A |
| GO WITH CARE | thin lands, wire difficulty >= 60, transfer >= 45, manufacturing < 70, hotspot >= 40 | scoring.verdict | A |
| Hotspots | floor 15, high 40, severe 65, radius 4 mm, severity = 100 sat(load, 5) | scoring | A |
| Interpreter ceiling | assembly 75 | interpret/run.py | A (owner decision; owner's patterns scored 42, 47) |
| Bands | good A>=85/B>=70/C>=55/D>=40; bad A<20/B<35/C<50/D<65; wire 20/40/60 | scoring.band | A |

Recommendation: encode 1.2-1.5 and 1.7 as `manufacturing_rules.json` entries {id, value or formula, unit, severity hard|soft|advisory, consumers[interpreter, editor, report, cad], incremental: bool, evidence, source, validated_on, frozen}. Interpreter, TS live validator and report all read it. Reports print the evidence chip beside each threshold.

## 2. Scoring: how it works and how far to trust it

Everything is `scoring.analyse()`: measured geometry -> fixed-weight heuristics. No score has been compared with bench results (calibration.json: "UNCALIBRATED: every number here is a guess").

| Output | Construction | Trust |
|---|---|---|
| Per-wire facts: length, cut, bends, kinks, shortest leg, extent, lean, min land, closed/open | exact geometry | High (thresholds behind "kink/short/leans" are assumed) |
| Crossings, groove overlap, frame nesting | exact vs hard physical rule | High |
| Thin land, sub-min-gap run | geometry vs assumed limit; blind to kink-relief islands | Medium |
| Transfer risk 0-100 per wire (lean, short, free end, grip, seat; independent-risk combination; weights 0.75/0.175/1/0.8/0.5) | invented formula | Low. Only datum: 50 % stayed behind in Rev 1 flip transfer, a different process. Not a probability |
| Fabrication difficulty per wire (10 weighted factors) | invented weights | Low-medium as ranking, none as absolute |
| Manufacturing score (100 - penalties: printability 45, formability 25, transfer 30) | sums | Low-medium; useful for before/after comparison |
| Fidelity | kept length weighted by priority class | Depends on interpreter bookkeeping; measures line kept, not look |
| Complexity (counts of wires/mm/bends/joints/cells, saturating) | counts | Honest as a count measure |
| Assembly = 0.40 complexity + 0.35 forming + 0.25 transfer | weights guessed | Low; drives the artwork budget (ceiling 75) |
| Bench time (range 0.8x..1.5x; 12 constants) | no timed build exists | Very low; the range is not a confidence interval; excludes cure and filling |
| Hotspots | greedy clustering of 0.25 mm samples | Medium for where, low for how bad |
| Verdict | rules above | FIX FIRST on crossings/overlaps reliable; rest advice |

Safe as a live gauge for non-experts: (a) hard-rule pass/fail with pins on the canvas (crossings, overlap, wire < min length, cell < min area, gap < min gap, thin land, frame clearance); (b) counts (wires, art mm, bends, kinks, tweezers-only, cells); (c) a coarse 3-level effort label (Light / Moderate / Heavy) from broad bands of the assembly score, plus the five hardest wires highlighted; (d) a relative heat overlay on a fixed scale (heatmap.py already does this so edits compare); (e) deltas per edit ("-2 kinks, effort Moderate to Light"). Not as live gauges: minutes to the minute, transfer "risk %", decimals, A-E grades as quality, any green "GO" without a caveat.

Uncertainty: two visual classes ("rule" solid; "estimate" dashed, ranges not points); evidence chip on every number (bench-tested / measured / calculated / assumed); `rules_version` and `calibration_version` in metadata.json and "calibrated on N builds" (0 today); wording "No blocking problems found / Proceed with care / Fix first"; time shown as a broad range with "first card typically takes longer".

Calibration data per build: minutes by phase (frames, art wires, loading, glue-press-wait, lift and hand-set, fill); wires that stayed in the jig (by id) and whether their tops had glue; wires re-formed; wires hand-set; frame loop fit (outer flush/overhang/inboard per edge; caliper readings); print success per STL; printer, material, nozzle, coupon result; glue type, blank type and sealing; photos of jig after lift and of wire layer; 1-5 difficulty per wire group.
Collection on the site: a build ID per kit (project id + kit version + rules_version) printed as a QR/link on assembly_guide and template_print; 2-minute mobile form where the wire grid is drawn from the stored pattern (tap wires that stayed behind); phase timer buttons; optional photo upload; partial saves; one reminder after N days. Store the derived pattern (geometry numbers only, not the art, honouring V1 "private") with each response. Fit logistic per-wire transfer failure on lean/short/closed/length/kinks, and linear minutes on bends/wires/mm. Target 20-30 builds before changing weights; publish ranks and ranges only until then. Return value to the builder: their time vs the estimate.

## 3. Incremental versus full review

V1 `review_pattern` builds a planar net (Net.renode), faces (shapely), STRtree queries, 0.25 mm sampling, hotspot clustering: seconds for 24-60 wires. Almost every per-wire rule is local.

| Check | Locality | Instant? |
|---|---|---|
| Crossing | edited wire vs spatial-hash neighbours | Yes |
| Length < min_len; length, closed, extent, tweezers-only | one wire | Yes |
| Radius / kink / bends / turn / short leg | one wire | Yes |
| Straight lean | one wire | Yes |
| Min gap, groove overlap, thin land | wire vs neighbours within 3 mm (CLEAR_REACH); keep junction exclusion and 2.5 mm self-sep | Yes |
| Frame clearance, containment in window | wire bbox vs frames | Yes |
| Cut length, butted ends, loading order | wire plus partners; topological sort on < 100 nodes | Yes |
| Point budget, totals | sums | Yes |
| Per-wire difficulty and transfer (cheap, low-trust) | one wire plus neighbour land | Yes |
| Aggregates: complexity, assembly, manufacturing | means/sums of per-wire values | Yes after per-wire update |
| Tiny cell, cell count | needs faces; re-polygonise locally in a bbox of the edit | Possible; full pass as fallback |
| Hotspots | greedy global | Debounce 200-500 ms, or local within 8 mm |
| Fidelity, kept %, dropped list | needs interpreter bookkeeping | Full |
| Simplify passes (gap trim, merge cells, spur removal, tip opening, snapping) | global | Full (server) |
| Jig printability on real CAD (islands, relief merging, min solid) | OpenSCAD geometry | Server only; add a 2D buffered-groove-union check (island < 1 mm2, neck < 0.45) to make it checkable locally |
| STL build and verify.py | OpenSCAD | Full, background job |
| Image interpretation | OpenCV | Once; editor then works on vectors |

Implementation: tag each rule `incremental: true|false`; incremental ones are `check(wire, neighbourhood)`. A TS port of about ten geometric rules is far cheaper than porting shapely; the Python engine stays authoritative and the final report comes from it. Use shared golden test files so both implementations agree; the UI marks results "preliminary" until the server confirms.

## 4. V1 to V2 kit mapping

### 4.1 Files

| V2 kit path | V1 equivalent | Status |
|---|---|---|
| previews/preview.png, difficulty.png, heatmap.png | previews/ same names | exist |
| patterns/master_pattern.svg, template_print.svg | svg/ same names | exist, folder `svg/` renamed |
| manufacturing/report.txt | reports/report.txt | exists, V1 folder is reports/ |
| manufacturing/manufacturing_report.md | reports/manufacturing_report.md | exists, folder differs |
| manufacturing/cut_list.txt, assembly_guide.md | manufacturing/ same | exist |
| project/configuration.json | project.json (parameters, input, frames) + calibration.json | partial: V1 project.json mixes inputs, history, file index |
| project/metadata.json | project.json (identity, history, files + sha256) | partial; split inputs (configuration) from provenance (rules_version, software version, hashes) |
| not listed | reports/pattern.json (re-import source), design.json, report.json, manufacturing/pattern_data.scad, svg/laser_blank.svg, source art, interpretation.png | Add pattern.json (and design.json) under project/ so the kit reopens in the site; pattern_data.scad optional (local OpenSCAD); drop laser_blank.svg; omit source art by default (IP/privacy) |

### 4.2 STLs

| V2 name | V1 part | Status |
|---|---|---|
| registration_tray.stl | registration_tray | same name; **bench-validated**; static, pattern independent; freeze |
| wire_jig.stl | wire_set_jig (`<name>_wire_set_jig.stl`) | misnamed; the jig forms AND transfers. Use one name in files and docs |
| frame_mandrels.stl | frame_mandrels | same; unvalidated since Rev 2.1 |
| pin_jig.stl | pin_jig (+ pin_jig_printed_pins) | exists; V1 group optional; two variants |
| transfer_jig.stl | none | **no V1 part with this name.** Transfer happens in wire_set_jig. Nearest: transfer_stamp (marks guides, not transfer), wire_set_jig_front (fallback un-mirrored, tape carrier), wire_set_jig_clear (two-press), transfer_coupon (experiment). Drop from default kit or define as the fallback path (front jig + carrier + tall tray) |

### 4.3 V1 parts missing from the V2 list

| Part | Why | Recommendation |
|---|---|---|
| press_block (61.5 x 86.9 x 10, foam face) | assembly_guide steps 9-12 need it | **Required**, static file |
| glue_spreader (notch 1.3 x 0.3 / 0.8 x 0.4) | meters the film | **Required**, static |
| tolerance_coupon | verifies slot_clear on the user's printer | **Ship first** (calibration pack) |
| transfer_coupon (print 2) | glue/press trials on scrap blanks; QA review wanted it mandatory | Optional but recommended before first card |
| carrier, registration_tray_tall, wire_set_jig_front, wire_set_jig_clear | fallback transfer / two-press | Advanced/fallback, unvalidated |
| transfer_stamp | guide marks | Optional, low value |

Kit tiers: Core (wire_jig, frame_mandrels, registration_tray, press_block, glue_spreader); Calibration (tolerance_coupon, transfer_coupon); Optional (pin_jig, stamp); Fallback (front jig, carrier, tall tray, clear jig).

### 4.4 First-time calibration print
Yes. Order: (1) tolerance_coupon (~20 min), pass criterion "0.28 mm wire drops in freely and stands"; user records best slot (0.20-0.30), which sets slot_clear; (2) registration_tray, check blank fit; (3) mandrels, press_block, spreader, transfer_coupon on scrap blanks; (4) then the pattern-specific wire_jig, the long print. Reason: slot_clear was validated on one printer and material. On the site, make the calibration pack downloadable before upload; kit generation reads the entered value; until entered, label "default groove clearance 0.25, not yet checked on your printer". Do not block generation.

### 4.5 Settings to expose in configuration.json (defaults)
- printer: bed (250 x 210), nozzle 0.4, layer 0.15, material PETG/PLA, measured slot_clear 0.25, min_wall derived from nozzle
- wire: thickness 0.28, height 1.0 (derives groove 0.53, depth 0.75, proud 0.25, curb, cut allowance)
- blank: width 63.5, height 88.9, corner 3.175, thickness 3; pocket play (default validated 64.0 x 89.0); outer_inset 0 (flush), middle_inset 3.861, window 47 x 36 top 8
- glue: PVA default or contact (sets wire_proud 0.25 vs 0.40 and guide text)
- process: inverted (default) vs fallback; outer loop in press or by hand; pins steel/printed; difficulty or wire budget
- advanced overrides of min_land, min_gap, min_cell, min_len, min_radius with an "unvalidated" warning
- units, language
Print a "re-run the coupon" notice whenever printer, nozzle or material changes.

## 5. Open physical risks and honest wording

| Risk | State | Product behaviour |
|---|---|---|
| Transfer yield | Rev 1 flip: ~50 % of wires (21-wire pattern). Inverted transfer, relief, metered glue reasoned only; QA found ridges taller than wire proud | "Expect to set some wires by hand. Our only measured result is about half transferring on the first press of an earlier process; the current process is untested." No promised number. Recommend transfer coupon |
| Rev 2.1 mandrels | corrected to perimeter / 0.152 in; untested | Label unvalidated; print outside dimensions in cut list for caliper check; ask for feedback |
| Flush outer loop on real blanks | blank sizes vary | Guide tells user to test-lay; expose outer_inset |
| Printed groove accuracy | slot_clear validated on one printer; kink islands and lands < 0.45 not checked in STL | State validated setup (Prusa, 0.4, PETG, 0.15); run coupon; warn for other printers |
| Difficulty and time | uncalibrated | Ranges, relative language, calibrated-on-N |
| Glue, blank, wire variation | PVA sizing, flatness, temper | Preparation steps; no repeatability claim |
| Interpreter on real art | never run on a real card scan; six synthetic images | Resolution and confidence warnings; editor is the safety net |
| Filling | cell fill not modelled; min_cell 3 mm2 assumed | Kit stops at the wire layer; say so |
| IP | third-party character art | Do not ship source art by default; upload policy |

## 6. Challenging assumptions

### 6.1 One process or a profile?
At launch, one supported process is correct: the evidence is single-owner, single printer, single wire, single blank. But V1 scatters process constants across model.py, WireSpec, PatternParams, scoring.py, cad/config.scad and calibration.json. Minimum: one `process_profile` object that everything reads:
```
wire:{thickness,height}  blank:{w,h,corner_r,thickness}
printer:{nozzle,layer_h,bed,slot_clear,material}
frames:{outer_inset,middle_inset,window}   glue:{type}
limits:{min_land,min_gap,min_cell,min_len,min_radius,kink_angle,tweezers_mm,short_leg}
fill:{kind:"none"}   profile_id, validated: bool
```
Express derived values as formulas (groove = wire + slot_clear; depth = height - proud; min_gap = slot_w + min_land + margin; min_land from nozzle perimeter count; kink relief diameter) rather than literals. Ship one profile ("Standard card, 0.28 x 1.0 aluminium on wood, 0.4 nozzle") and expose wire thickness, blank size, nozzle and slot_clear; rest under Advanced. This keeps the door open to other card sizes (V1 already has --card-w/h/r), 0.3/0.4/0.5 wire, other nozzles. Do not model: fill physics, other jig architectures, laser, copper/kiln (different process; the glue-transfer step would need rethinking).

### 6.2 Colour plan
Yes, as an optional, clearly unvalidated add-on: `patterns/colour_plan.svg` (numbered cells plus palette legend) and a small CSV. Reasons: a wire pattern with no colour guidance is half a product for a non-expert; the design graph has cell fill fields and the upload already carries colour; filled cells in the editor help users judge the design (DESIGN_DIRECTION s4); cost is near zero. V1's "wires only" was a scope decision, not a physical constraint, so V2's spec should reverse it explicitly. Keep it off the validation path (no effect on scores), label "suggested from your artwork", do not promise matching to sand/enamel/resin, flag cells under min_cell as "fill carefully or merge".

### 6.3 Other challenges
- A difficulty ceiling of 75 drives interpretation but has no evidence behind it; offer an understandable budget (max wires, max art mm, min cell) until calibration exists.
- first_press_yield 0.5 is observed for the old process and applied to the new one; the report should say which.
- Make the transfer coupon prominent (QA wanted it mandatory).
- Mark frozen bench values (pocket 64.0 x 89.0, 3 pads, slot_clear 0.25) "do not edit" in rules and UI.
- Settle the middle-inset ambiguity (centre-line vs outer face) with one caliper reading before treating 3.861 as a rule.
- Everything the interpreter enforces (min_cell, min_gap, tip) has only been seen on synthetic art; real card scans may expose new rules.
