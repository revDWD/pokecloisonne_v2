# Manufacturing workflow review (2026-12-02)

Written after the owner printed three V2 wire jigs and used them at the bench. This is a
review of the workflow, not of the software. **Nothing in it has been implemented** except
where it says so; it ends with an experiment and a decision for the owner.

Evidence: the owner's three photos and bench observations; measurements on the three real
patterns (`research/primitives.md`); a photo review (`research/jig_review.md`); research on
pin jigs, cloisonné practice and quilling (`research/forming_research.md`, thin: search
snippets only). Each line is marked **seen**, **measured**, **calculated**, **reported**
(owner, or V1's bench record), **sourced** or **opinion**.

## 1. What the printed jigs show

| | Finding | Basis |
|---|---|---|
| Visibility | The picture cannot be read from the jig; the busiest jig is unreadable. Grooves appear as hairlines inside wide ribbons, not as open channels | seen |
| Orientation | The jig is mirrored because the card is pressed onto it face down. Forming never needs a mirrored reference: flat wire is the same from both sides | seen, geometry |
| Access | Wires a few millimetres long sit in grooves between raised curbs; tweezers have little room, and features under about 1 mm did not print | seen |
| Transfer | Every wire must release in one press. With 60 wires, even 95 % success per wire gives a 5 % chance that all transfer; V1 measured about 50 % per wire | calculated, reported |
| Assembly | Wires that do not transfer are placed by hand onto a card that carries no pattern, so the fallback is the hardest version of the job | from the guide |

Three different causes are mixed together:

1. **The pattern is too detailed for any tooling of this kind.** A 0.4 mm2 cell leaves about
   0.18 mm of wall between its grooves; a reliable 0.9 mm wall needs a cell of about 1.6 mm2
   (calculated). The slider default was moved to 0.4 mm2 at the owner's request; that roughly
   doubled the wire count (67 against V1's 27). This part is fixable by a wire budget.
2. **FDM resolution.** A 0.53 mm groove at a 0.4 mm nozzle is at the limit even when the
   pattern is sparse (seen; one caliper and feeler-gauge check would confirm it).
3. **The concept itself.** Mirrored, unreadable, all-or-nothing transfer, and a groove that
   demands about +/- 0.12 mm forming accuracy where a hand placing against a drawing manages
   about +/- 0.3 mm (calculated, opinion). These remain at any density.

## 2. Is exact geometry capture the wrong abstraction?

Partly. The jig does five jobs at once: shape template, holder, positioner, transfer tool,
and check gauge. It is good at positioning a small number of long, smooth wires (reported:
V1). It is poor as a shape template (mirrored, hidden) and poor at transfer for many small
pieces. **The abstraction is right for the structural wires and wrong for the details.**
On the three real patterns, 6 to 20 structural wires carry 48 to 81 % of the wire length
(measured).

## 3. Can wires be decomposed into reusable primitives?

Measured on the three patterns, at three detail levels:

- **Named shapes do not cover the wires.** By length, 73 to 92 % of open wire is a compound
  curve that is none of arc, hook, S-curve, claw or flame. The named shapes are mostly short
  stubs.
- **Wires do not repeat.** On one pattern all 23 of the simplest wires were distinct at
  0.25 mm. A custom former per shape would mean about one former per wire: as much printing
  as the groove jig.
- **Individual bends do fit standard round posts.** A 12-size post set covers 90 to 98 % of
  curved length within 15 % of radius (72 to 82 % within 10 %).
- **Closed loops are the one place custom formers pay off**, and they are few (1 to 13 per
  card); at the current default most are under 1.2 mm inside and too small to print a former for.
- **Bend count is the real cost:** 150 to 220 bends per card at the current default, 100 to
  140 at 3 mm2.

So the Wire Wizard idea holds in one form and not in another. **Shape-creation on visible,
right-reading tools: yes. A generated kit of teardrop, flame and claw formers: not supported
by these patterns**, except for loops. A universal pin base with standard posts is a
plausible bending aid, but traditional cloisonné makers bend with tweezers against a drawn
design and place by hand, with no forming jig (sourced, snippets), and paper quilling, the
closest craft to strip on edge, works on a true-size unmirrored pattern (sourced). The base is
an aid to try, not a foundation to build the product on yet.

## 4. Workflows compared

Bench hours are estimates; no timed build exists.

| | Workflow | Verdict |
|---|---|---|
| A | Today: all wires in one mirrored jig, one transfer | Works at about 27 wires (reported), fails at 45 to 70 (seen) |
| B | Pattern on the card (printed paper or decal under the fill, or stamped), wires formed against the true-size build sheet, placed with tweezers, glue on the wire not the card; frames from the mandrels | Closest to how the craft is done; errors are fixed one wire at a time; needs opaque fill or a pattern that can stay |
| C | Hybrid: a sparse jig for frames and structural wires only, details by hand as in B | Keeps what V1 proved; likely best if the experiment splits |
| D | A right-reading guide that sits on the card | Rejected: closed cells become loose islands in the guide, glue bonds wires to it, tweezers cannot reach |

## 5. Recommendation

1. **Separate forming from placing.** Form every wire right way up against paper (the build
   sheet already draws each wire at true size); place onto a card that carries the pattern.
2. **Keep the frame mandrels and the registration tray** (reported valuable; tray validated).
3. **Make the wire jig a structural-only tool** (frames plus the 6 to 20 main wires), optional.
4. **Add a wire budget with three tiers:** structure (jig or hand), detail (hand, formers
   for loops), and colour-only (a boundary kept as a colour change with no wire). The slider
   stays, with a mark where patterns stop being buildable (about 1.6 mm2 cells), and starts there.
5. **Loop formers** for closed loops large enough to print, as already evaluated in
   `DETAIL_FIXTURES.md`.
6. **Post sizes on the build sheet** ("bend round a 3 mm post") as a cheap test of the
   pin-base idea before generating any pattern-specific pin hardware.

Strongest counter-argument: the jig is the only wire tool with any bench validation, it gives
even height and upright wires, and the failure seen here may be mostly density. At 27 wires it
worked. That is why the experiment below compares like with like.

## 6. The experiment (no new printing)

On one existing jig and one blank each: take the same 12 wires, six structural and six of
3 to 8 mm.

- **Arm A:** form into the jig, glue, flip-transfer.
- **Arm B:** print `previews/template_print.svg` at 100 %, stick it to a blank, form each wire
  against its build-sheet row, place with tweezers.

Record per wire: minutes to form and place; whether it transferred (A) or stood (B); position
error against the drawing; and how long it takes to find "wire 7". Also measure one groove
with calipers and a feeler gauge.

Decision: if B is within 1.3 times A's time per wire, with wires standing and within about
0.4 mm, adopt B with C's structural jig as an option. If A clearly wins on the structural six
and loses on the detail six, adopt C.

## 7. What would be built after a decision (not started)

A card pattern sheet sized for gluing to the blank; tiers and a buildable mark in the editor;
a structural-only jig; post sizes and tier on each build-sheet row; loop formers; the guide
rewritten for the chosen workflow.

Done alongside this review, UI only: the whole-card preview now stays visible in the editor,
with Tap lines beside the detail slider (owner's request).

## 8. Outcome: the owner ran the experiment (2026-12-03)

**Bench result (owner):** placing wires by hand onto a stamped blank was clearly easier than
using the transfer wire jig. The workflow that worked:

1. Stamp the pattern onto the blank with the registration tray and the transfer stamp.
2. Apply glue only to the lines being worked.
3. Let the glue become tacky.
4. Form each wire and place it directly on the stamped pattern.
5. Continue section by section.

The artwork and the wire positions are in view the whole time. Also from the bench: **sharp
folds are completely achievable and often easier than compound curves.**

Decisions (the owner's):

| Section 5 item | Decision |
|---|---|
| 1 Separate forming from placing; the stamped card is the construction reference | Agreed |
| 2 Keep the registration tray and the stamping workflow | Agreed: among the strongest tools |
| 3 Structural-only wire jig | Partly: no jig for interior artwork at all. Investigate a frame-only tool for the outer border, inner border and window border |
| 4 Wire budget and tiers | **Not to be implemented.** Simplification belongs to the editor and the detail slider |
| 5 Loop formers | **Not now.** No new fixture system without strong evidence |
| 6 Post sizes on the build sheet | Accepted as supporting information only |
| Slider default | Stays at 0.4 mm2: the answer to detail is a better way to build, not less detail |

The workflow is now: pattern, edit, review, **stamp onto the blank, form wires against the
stamped pattern and the build sheet, assemble on the card.**
