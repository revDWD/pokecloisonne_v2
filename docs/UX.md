# User experience

Full design with wireframes: `research/ux.md`. This page is what was adopted.

## Flow

1. **Upload an outline.** Check resolution immediately; say what a better picture would be.
2. **Mark the illustration.** Drag a box locked to the art window's shape; the selection's
   pixel width is shown and judged as you drag. (built; no perspective correction)
3. ~~Point at the subject.~~ Dropped with the pivot: an outline needs no subject detection.
4. **Pattern.** One slider, "Fewer wires / More detail", with wire count, length and cell count. (built)
5. **Edit.** On the same canvas. (first operations built)
6. **Review.** Blocking problems stop kit generation; hard ones only inform. (planned)
7. **Kit.** Per-part progress, then download. (planned)

Steps 4 to 6 are modes of one canvas, not separate pages.

## Editing model

- **The primary gesture is a tap on a line.** A solid line is wire: tap removes it and the
  two cells become one colour. A dashed line is a suggestion the current detail level left
  out: tap makes it wire. No drawing skill needed. (built)
- A tapped line is **pinned**: it keeps its state when the slider moves. (built)
- Tools: tap lines, draw wire, merge cells, colour. (built)
- Green dots mark likely gaps; one tap closes one, or close them all. (built; over-reports on busy drawings)
- Views: pattern (filled), wires only, whole card with frame wires, original. (built)
- Undo / redo, Ctrl+Z; the slider coalesces into one history step. (built)
- Save and reopen a project file; autosave and resume in the same browser. The original picture is not stored. (built)
- Problems appear on the canvas as lettered markers (S small, N narrow, F free) and red wires, and as a list. (five checks built)

## Deliberately not in the first editor

Freehand drawing of new wires, vertex editing, lasso selection, a mask paint tool, accounts,
phone-first editing, a bench-time estimate in minutes. Each is either a trap for a non-expert
or needs calibration data that does not exist. "Add a wire", "split a cell" and "close a gap" come next and are the same constrained
gesture: a stroke from one line to another across one cell. With outline input these matter
more than anything automatic.

## Still to design properly

Touch targets and a loupe for dense areas, keyboard path through walls (walls are focusable
buttons today, in trace order), autosave to IndexedDB with an export reminder, the table view
of wires, colour-blind-safe overlays.

## What to measure

Ops and minutes from draft to a pattern the user would build (target: 10 ops, 5 minutes);
share of suggestions accepted; undo ratio. Kept locally unless the owner decides otherwise.
