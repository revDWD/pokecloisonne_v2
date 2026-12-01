# Independent product review (2026-12-01)

Reviewer: an outside reviewer acting as product designer and manufacturing engineer. I did not build any of this. I ran the app in Chromium (1320x1000 and 390x844), exported one kit without fixtures for a real 1224x1584 outline and one with fixtures for the built-in demo, and read every text file in both. Labels: **[observed]** I saw it; **[source: name]** from a named document or web page; **[opinion]** my judgement. No third-party artwork is reproduced here. The outline I used was a full card outline showing a large winged fire creature; I describe results in words only. Note: source files in `web/src` changed while I was reviewing (the kit folder layout changed to `previews/` and `manufacturing/`), so I re-exported and describe the later layout.

## 1. Verdict

The core loop is strong: a clean outline became a 26-wire pattern in 0.66 s, the detail slider and tap-a-line editing are quick to understand, and the fixtures are the right ones (the wire jig and mandrels are what you valued) **[observed]**. The demo kit built in 52 s with all nine STLs, and the guides are unusually honest about what is untested **[observed]**. What would stop a first build is not the app but the gap between "kit exported" and "a maker can follow it": there are no per-wire drawings, the wire numbers do not appear on the jig or in a loading-order list that matches the cut list, and the guide never says which pieces of hardware (steel pins, fill material, glue brand) to buy **[observed]**. Second, the tooling gate can fail silently when the fixtures box is off, so a maker can export a kit for a pattern whose jig would not print **[observed]**. Third, every limit that matters is still assumed, and nothing in the kit lets you feed back what you measured **[source: docs/MANUFACTURING.md]**.

## 2. Ranked top 10 (by impact on "upload outline -> build a real piece")

**1. Per-wire build sheet (manufacturing, export). Effort M, risk low.** One page per wire, or a single contact sheet: the wire number large, its true-size shape at 1:1 on the template, cut length plus bending allowance, tight-bend and short-leg callouts, which end butts what, and the load position. Why: at the bench you form one wire at a time and compare it to a drawing; today you compare against a 63x89 mm card drawing whose numbers are about 1.3 mm tall and sit on the lines **[observed: template_print.svg]**. Comparable: stained-glass pattern software numbers every piece for production runs **[source: Delphi's Glass Eye 2000 listing, delphiglass.com]**; paint-by-number tools print a numbered template plus a colour key **[source: madegooddesigns.com/tools/paint-by-numbers]**.

**2. One consistent wire order across cut list, drawing, guide and jig (manufacturing). Effort S-M, risk low.** Today the cut list is longest-first (W1..W26), the guide says form in number order, and then loads loops and free wires first (W7, W11, W5, W9...) and open wires after **[observed]**. Number wires in loading order, group the cut list by phase, and emboss the number beside each groove on the wire jig. Why: the maker will otherwise hunt for W7 among 26 near-identical pieces in a dish. The jig's only text is its pattern name **[observed: wire_set_jig.scad line 210 is the only text()]**.

**3. Tooling gate result always visible, and fixtures box off must not hide it (export, UX). Effort S, risk low.** With fixtures off, my real-outline kit's metadata said `"tooling_gate": {"ok": false, "min_land_mm": -0.13}`, but the guides and README said nothing, and the groove warnings were filed under "SOURCE NOTES" in `report.txt` **[observed]**. State the verdict on page one of the README and the assembly guide's "Look at these before you cut any wire".

**4. First-print pack: coupon plus registration tray plus a one-page "did my printer pass" (export, manufacturing). Effort S, risk low.** Offer "Start here: calibration prints" as its own download, independent of any pattern. Why: nothing from V2 has been printed and the first failure will be printer fit, not pattern. Comparable: LightBurn's Material Test generates a grid of settings so you find your numbers before the real job **[source: docs.lightburnsoftware.com Material Test]**.

**5. Build-feedback record that comes back with calibration numbers (export, manufacturing). Effort M, risk low.** See section 3. Today it is a paragraph at the end of the assembly guide **[observed]**.

**6. Block exporting zero or near-zero wires, and make the slider's minimum useful (UX). Effort S, risk low.** At "Fewer wires" the pattern had 0 wires; the kit exported anyway with an empty cut list ("art 0 mm, 3 pieces") **[observed]**.

**7. Review mode that groups rather than lists (UI). Effort M, risk low.** With review on, the whole pattern turned red with 18 items, each a 3-line sentence ("wall ... (-0.1 mm)", a negative wall width) and the button count changed from "5 to check" to "18 to check" **[observed]**. Group by kind with counts ("12 places grooves are too close"), step through them with next/previous, and never print negative widths. This respects your quiet-checks preference **[source: repository memory note on the owner's first-use feedback]**; it is already off by default.

**8. Honest effort preview before printing: how many wires are hard (UX, manufacturing). Effort M, risk medium.** Free wires, tweezers wires and tiny loops as one plain-language line ("7 wires will stand only on glue") shown near the Export button. Not minutes (D10 stands).

**9. Fixture build progress and expectation (UX). Effort S, risk low.** The 52 s build showed one sentence of text; fixture 1 of 4 sat for 34 s with no motion, and the "wire jig is the slow one" line stayed on while building parts 2 to 4 **[observed]**. Add a determinate bar by part, an honest "about a minute", and a "what's in the box" list as parts finish.

**10. Visual pass on the canvas (UI). Effort M, risk low.** See section 4: lighter wire stroke, fixed-width scale, card context in every view.

## 3. Manufacturing-engineer findings

**Is the kit sufficient to build from? No, not yet.** It is sufficient to print the fixtures and start forming wire; it is not sufficient to finish a card without the maker inventing steps **[opinion]**.

**Print guide walk-through [observed, demo kit].**
- Order is sensible: coupon, tray, same-for-every-card parts, pattern parts, then pin-check each groove. Stuck points: "try a short straight piece of your wire in the 4 mm groove and in the 15 mm groove" assumes the coupon has those grooves and says nothing about which printed notch count to record or how to pass the result forward; the "stop here" threshold is a V1 range, not a pass/fail rule on this printer.
- No bed size is stated. The frame mandrels plate measures 199 x 96 mm and the pin jig 84 x 109 mm **[observed from STL extents]**; a 180 mm bed cannot print the mandrels flat.
- Material advice is asserted: PETG for jig and tray because "white glue bonds to PETG poorly" **[source: docs in the guide, carried from V1; not bench-logged per VALIDATION_LOG]**. Slicer settings other than the nozzle were "carried over, not re-tested" **[source: print guide's own status box]**.
- "Each fixture is roughly 10 to 35 cm³" is a V1 estimate; no print time or filament weight, so the maker cannot plan a day.
- No check step for the mandrel dimensions or the jig's overall flatness; only "run a pin along every groove".

**Assembly guide walk-through [observed].**
- Materials list is missing: 1.5 mm steel pins (the pin jig has 1.6 mm holes; the guide says "or use the printed pins if your jig has them" but the kit only ships the holes version) **[observed + source: cad/parts.json lists the printed variant, not in the kit]**; the fill material and its tool; a wire source and temper (soft or hard changes spring-back); a burnisher; PVA brand; foam for the press block; flush cutters named but "calipers" not given a resolution; a printer for the template; a sealed-blank dry rack. Wire length is given (1127 mm) but not as stock pieces.
- Step 3-5 (frames): the table gives wire length and outside size but no drawing of which notch count identifies which block and no statement of mandrel orientation (flange down, wire on edge on flange). The mandrel comments say that; the guide does not.
- Step 7 "Form the wires in number order... W12 and the rest" elides 14 wires, and the loading list in step 8 uses a different order **[observed]**.
- Mirroring is stated in one sentence ("left and right swap"); nothing shows the maker which way is up, where the datum corner is on the printed template, or that the jig floor pattern is mirrored while the pin jig is not. The template drawing is front view with no datum marker and no mirrored version **[observed]**.
- No cure-time check, no pass/fail for the drop-out test count, no acceptance step after cure ("what a good card looks like"), no guidance on the fill step beyond "follow your fill material".
- Step 11 glue quantity (0.7 to 0.9 g) and every timing after the first press are explicitly untested **[source: assembly guide; docs/ROADMAP.md known gaps]**.

**Numbers that are unvalidated [source: docs/MANUFACTURING.md, gate.ts, review.ts].** Minimum cell 3 mm2, 1.1 mm width, 5 mm tweezers, 0.8 mm bend radius, hard land 0.30 mm and warning 0.45 mm, 2.6 mm pin spacing, pin rule angles, taper distance, the 45 to 60 minute wait, 0.17 mm film, the 50 per cent transfer rate (observed once, with the old flip process), the mandrel sizes, and the "inverted transfer" method itself. The assembly guide is built on the inverted method, which V1 never ran **[source: VALIDATION_LOG Round 2 "planned, not yet run"]**.

**A gap in the checks [observed].** The demo's two pupil rings are closed loops of 2.8 and 2.7 mm of wire, about 0.9 mm across. The review reports "0 curves tighter than 0.8 mm radius" while a circle of that length has a radius near 0.45 mm. They are flagged only as "needs tweezers" and "cell too small". Flat wire 1.0 mm tall cannot be bent into that. Suggest a rule: a closed loop under roughly 6 mm length is "cannot be formed", offer to remove or replace by a dot of paint.

**Wire numbering.** Usable as an index but not as a work aid: size 1.3 mm in a 67 mm sheet, overprinted on the wire lines, same colour for every state **[observed]**. Move numbers to a leader line outside the card area on a larger-scale drawing. Add the same numbers to the jig.

**Cut list order vs loading order.** They disagree (above). The cut list should list: frames, then loops, free, open, each in loading order, with a column for "cut to" (length plus allowance) and "formed length", and tick boxes.

**What a per-wire bending aid should show.** Actual-size outline of the wire with its centre line, the cut length with an extra allowance for butt shortening (the jig shortens butt ends by 0.25 mm **[source: scad.ts SCAD_DEFAULTS.butt_gap]**), bend points marked by distance from the start end, bend angle and radius per bend, which end is the datum end, the pin numbers to use on the pin jig (pins are currently only positions), and a mirrored toggle. Also a "tail" row for legs shorter than 1.5 mm.

**Missing QC.** After each print: measure the groove width at a printed test notch with a feeler (not only a pin); check the jig for warp with a straightedge; confirm the template is 100 per cent by the 50 mm bar (present); after loading the jig: count wires seated against the cut list; after press: photograph the jig before and after for the record.

**Recording build feedback.** Ship a fill-in sheet inside the kit (a printable one-page form and a JSON template), keyed by the kit's id and software version: printer, nozzle, filament, best coupon notch, loop caliper readings against the table, glue brand and mass, wait time, wires stuck in jig (by number), wires needing hand-setting, time per phase, photos. The "Open project" button could import the form so the numbers update the process profile (as D10 and "One process profile (planned)" intend).

## 4. Product-designer findings

**Hierarchy [observed].** The start page is one paragraph and three buttons on a blank beige page; the upload promise is stated well, but there is no picture of what you will get (no sample kit contents, no example result). After the editor appears, the whole start block (paragraph and the three buttons) remains at the top, pushing the canvas down; on a phone it is about 340 px of intro before the tools. The tool bar, undo/redo, view switch, slider, two checkboxes, five stats and two buttons are all at equal weight. The kit export is the highest-contrast button, correctly.

**Typography and colour [observed].** Warm beige and amber is fitting. System font at 13 px grey for notes, including the safety-critical note about assumptions. The wire stroke is 0.4 mm drawn at about 8 screen px, heavier than a real 0.28 mm wire, and pastel region colours are random and unrelated to any colour plan. The dashed gold line for "free wire" and the grey dashed line for "removed" look alike at a glance.

**Canvas.** The Pattern view shows only the 47x36 art window; "Whole card" shows frames but leaves 60 per cent of the card empty because the window sits at the top **[observed]**. Fine for fidelity, awkward for judging balance. Proposed direction **[opinion]**: treat the canvas as a workbench drawing, not a picture: paper-white or light card face, 0.28 mm-accurate hairline wires in a single brass colour with a subtle highlight, cells filled with a lighter wash of the chosen colour, the three frame wires always drawn faintly, a fixed millimetre ruler on two edges, and wire numbers appearing only when asked (to keep the quiet preference). Keep the existing amber as the single accent. Replace random cell colours with a small, named palette ("enamel colours") that the colour plan uses.

**Wording.** Mostly good maker language ("Tap lines", "Cells to fill"). Software-ish: "Cloisonné styling (experimental): rounder, more flowing wires" is unclear on what it will do; "Sharp folds 47" with no explanation; "Cells smaller than 0.4 mm2 are merged into their neighbour" reads as a limit, not as what the slider does; "Manufacturability review" is fine. Messages like "wall between them is thin (-0.1 mm)" should say "these grooves touch".

**Empty, loading and error states.** No loading state for the fixture engine beyond text; no failure message seen for non-Chromium browsers; the crop screen's "How it will sit on the card" preview is excellent **[observed]** and is the best piece of reassurance in the app. The crop quality text ("808 px wide. Good.") is clear.

**Mobile [observed].** Layout stacks cleanly, buttons are 44 px; the canvas is full width but the kit button is nearly two screens down, and phone editing with a finger on 0.4 mm lines was not tried by me. Sticky bottom bar with Undo and Export would help.

**Accessibility [opinion plus observed].** Review markers rely on colour and letters (letters help); wire states are distinguished by dash patterns only; the `range` slider has a label and a described-by note, and walls are focusable per UX.md. Not tested: screen reader, contrast numbers, reduced motion.

## 5. Things to NOT do now

- Do not build more automatic interpretation or colour-art features; D11 says so and I agree.
- Do not add a minutes-based effort score or difficulty rating (D10).
- Do not build a split jig, placement masks or the loop former (D22) before one full print.
- Do not add accounts, cloud project storage or a gallery; the static, private design is a strength.
- Do not build a general "Studio" mode (D18), or an auto-fix that moves wires, before the first card.
- Do not add always-on wire numbers or warnings on the canvas.
- Do not tune the styling pass further until you have judged one built card.

## 6. Recommended next three steps

1. **Close the paper loop (items 1, 2, 3, 6).** One wire order, per-wire sheet, tooling gate verdict always in the README, and block empty kits. About a week, all software-checked.
2. **Print the first-print pack and the demo (item 4).** Coupon, tray, then the demo jig and mandrels. Record the build with the feedback form (item 5). This is A7 in the roadmap and nothing else matters as much.
3. **Revise from what you measured.** Update the process numbers, the guide steps that failed, and then do the canvas visual pass and the grouped review (items 7 to 10).

## Comparable tools: what I took from each

Network search was available and worked. Findings are from search summaries, not hands-on use.

- **Glass Eye 2000 / stained-glass software**: numbered pieces for production runs; a cut list was not confirmed in the sources I found **[source: delphiglass.com listing and reviews]**.
- **Enamel pin makers**: every colour must be separated by metal and fully enclosed; line minimums around 0.2 to 0.3 mm; the factory sends a proof before the mould is cut **[source: wizardpins.helpscoutdocs.com, alchemymerch.com file prep]**. Borrow the "proof sheet" idea: one page that shows the pattern as the factory (you) will see it.
- **Image-to-cookie-cutter STL**: Made Good Designs' Image to STL shows narrow areas in red in the preview and tells you to enlarge or change the threshold **[source: madegooddesigns.com/tools/image-to-stl]**. Same pattern as G markers; keep it on request.
- **Paint-by-number generators**: smallest-region setting that merges tiny regions into the best neighbour, numbered template plus colour key **[source: madegooddesigns.com paint-by-numbers, artincontext.org]**. Your detail slider is the better version; add the colour key.
- **LightBurn**: preview with time estimate that users report is inaccurate **[source: LightBurn docs and forum threads]** (an argument for D10); Material Test grid (item 4).
- **PrusaSlicer**: repair report lives in an Info panel and users complain when it vanishes **[source: forum.prusa3d.com threads]**; keep the gate verdict persistent.
- **Shaper Studio**: "plan and review cuts before cutting" and an origin anchor for alignment **[source: shapertools.com Studio pages]**; my search did not find a design-checks feature. Borrow the idea of an alignment mark on the template (datum corner arrow).
- **Cricut Design Space, PrusaSlicer first-run wizard, lithophane generators**: searches did not return usable specifics; I make no claims about them.

## What I could not check

I did not test touch drawing on a real phone, Safari or Firefox, screen readers, or any print. I did not read the full `transfer_review.md`; I read its headings and summary. I drew the numbers 6 mm and 0.9 mm in section 3 from reasoning, not measurement **[opinion]**.
