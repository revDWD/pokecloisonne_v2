# User experience

Full design with wireframes: `research/ux.md`. This page is what was adopted.

## Flow

1. **Upload.** Check resolution immediately; say what a better picture would be.
2. **Confirm the illustration.** Four corner handles on the card, a draggable art box. (planned)
3. **Point at the subject.** One click or a box; accept, or tap to correct. (planned)
4. **Draft.** One slider, "Fewer wires / More detail", with wire count, length and cell count. (built)
5. **Edit.** On the same canvas. (first operations built)
6. **Review.** Blocking problems stop kit generation; hard ones only inform. (planned)
7. **Kit.** Per-part progress, then download. (planned)

Steps 4 to 6 are modes of one canvas, not separate pages.

## Editing model

- **The primary gesture is a tap on a line.** A solid line is wire: tap removes it and the
  two cells become one colour. A dashed line is a suggestion the current detail level left
  out: tap makes it wire. No drawing skill needed. (built)
- A tapped line is **pinned**: it keeps its state when the slider moves. (built)
- Views: filled (default, what the finished card would look like), wires only, original. (built)
- Undo / redo, Ctrl+Z; the slider coalesces into one history step. (built)
- Save and reopen a project file. The original picture is not stored in it. (built)
- Problems appear on the canvas (red) and as a short list, never as colour alone. (three checks built)

## Deliberately not in the first editor

Freehand drawing of new wires, vertex editing, lasso selection, a mask paint tool, accounts,
phone-first editing, a bench-time estimate in minutes. Each is either a trap for a non-expert
or needs calibration data that does not exist. "Add a wire" and "split a cell" are required by
the brief and come next, as constrained gestures (a stroke from wall to wall across one cell).

## Still to design properly

Touch targets and a loupe for dense areas, keyboard path through walls (walls are focusable
buttons today, in trace order), autosave to IndexedDB with an export reminder, the table view
of wires, colour-blind-safe overlays.

## What to measure

Ops and minutes from draft to a pattern the user would build (target: 10 ops, 5 minutes);
share of suggestions accepted; undo ratio. Kept locally unless the owner decides otherwise.
