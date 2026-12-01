# Detail fixtures: evaluation of the owner's concept

Labels: **[B]** bench-tested, **[C]** calculated from the sources, **[A]** assumed, needs a bench check.
Nothing here has been built. `cad/detail_formers.scad` is **UNTESTED and unrendered**.

## Verdict in four lines

- The concept is sound for one class of feature: small closed loops. A peg to wrap round is cheaper and more accurate than freehand tweezers work [A].
- The formed loop then drops into its groove in the **existing** main jig. No second jig, no second press.
- Placement masks, sub-units and a split jig are speculative. Do not build them yet.
- Build one coupon first (section 5). Change nothing else until the full-card build has run.

## 1. Which features benefit

What the main jig does well: it positions wire accurately once the wire is bent [B]. What it does not do is bend wire. The problems are in forming, in holding free pieces, and in groove spacing.

| Class | Limit in the main jig | Benefit from a detail tool |
|---|---|---|
| (a) small closed loops (eye, small cell) | Freehand rings under about 8 mm are hard to bend and hard to close [A]. A free ring stands by itself in its groove [V1 README]. | **Yes: loop former.** The island inside a 2 mm ring groove is 1.5 mm, which is printable, so the jig is not the problem [C]. |
| (b) tight open shapes (claw, flame tip, V, hook) | Hand bends have 0.5 to 1 mm radius, which rides up the groove corner (transfer_review section 4.2) [C]. | Possible: a pin board at 1:1. The existing `pin_jig` already does this for the whole card; a small one gives better access [A]. |
| (c) clusters closer than the printable land | Groove 0.53 mm plus a land of at least 0.3 mm means centre lines at least 0.83 mm apart. Closer cannot be printed [B for 0.3, C for the sum]. | Only by leaving wires out of the jig. Speculative. |
| (d) free wires that will not stand | A single straight wire under 5 mm is tweezers-only [B]. | Little. It still sits in a groove fine; handling is the problem, and a tool does not remove it. |
| (e) long gentle curves | None | None. Keep them in the main jig. |

A caution from the demo pattern [C]: 11 of 27 wires are under 5 mm, but nearly all are straight pieces of one longer line, split by the 0.25 mm length stops. Short length alone is **not** a reason for a detail tool. They sit in the main jig without trouble.

**Selection criteria (all computable from the pattern; thresholds are starting guesses [A]):**

| Measure | Route to a loop former | Block |
|---|---|---|
| Closed, perimeter at most 25 mm (about an 8 mm circle) | yes | |
| Closed, perimeter 25 to 60 mm | optional, owner's choice | |
| Narrowest inner width (centre-line width minus 0.28) | | under 1.0 mm: peg will not print dependably [C: two 0.45 mm extrusions] |
| Open wire, turn above 60 degrees at radius under 1.5 mm | candidate for a pin board | |
| Centre-line spacing between two wires under 0.83 mm | cluster: cannot coexist in one jig | |

Typical card [C, from the demo and the V1 test cards]: 3 to 6 small closed loops, 2 to 5 tight hooks, 0 to 2 clusters. That is 5 to 12 features, most of them loops.

## 2. Candidate tools

**(i) Loop formers. Survives my analysis. Build this.** A plate 1.6 mm thick with one peg per loop. The peg is the loop's centre line moved inward by 0.14 mm, 1.5 mm tall. Pegs are numbered by engraving, as the frame mandrels use notches. The wire is cut to the loop's perimeter, held with tweezers against the peg standing on the plate, wrapped round and closed, then slid off the top [A]. Printability: the plate and pegs print flat with no supports. A peg narrower than 1.0 mm is two perimeters wide and may snap or fail; the file warns, and a drill shank or pin is the fallback [A]. The risk is the joint. A 3 mm ring has a 9 mm wire, and cutting both ends to a butt joint at that size is hard [A]. Try a deliberate small overlap trimmed flush, or accept a 0.1 mm seam that glue closes [A].
Onto the card: **drop the formed loop into its groove in the main jig before the press.** This adds no step and no fixture. Registration comes from the jig's datum corner, which is already proven [B for groove accuracy].

**(ii) Detail bending board.** A small pin board for hooks and flame tips, with pins at the inside of each bend. `pin_jig` with holes mode already exists, so this is a smaller copy of an existing part. Value is moderate and uncertain [A]. Defer until loops work.

**(iii) Split jig.** The main jig with some grooves left out, plus a second jig sharing the datum corner for a second press. Honest view: **speculative and expensive.** The first press already transfers only about 50% [B]. A second press must clear frames already glued on the blank (the existing "clear" mode), and each press adds datum error. It would be worth it only for clusters, and clusters are rare.

**(iv) Placement mask.** A thin plate that drops over the card against the datum pads, with windows showing where each detail goes, for tweezers placement after the main transfer. The trouble is that a window large enough for tweezers lets the wire wander about 0.25 mm, which gives up the accuracy the groove gives [C]. A window that guides the wire fully is a groove with a loose island, which transfer_review section 5 already rejected. **Speculative.** Printing a plain paper or film overlay to eyeball placement is cheaper [A].

**(v) Pre-assembled sub-units.** Glue several detail wires to each other on a release surface, then move them as one. This is the only way to handle a true cluster. Very speculative: it needs a release surface that does not bond to the glue, and a unit that survives handling [A]. Do not build.

## 3. Where it fits

**Order of operations [A]:**
1. Form frames on the mandrels as today.
2. Form detail loops on the loop former (new step, parallel to step 1).
3. Drop frames, art wires and detail loops into the main jig.
4. Spread the glue, flip and press, then cure, as today. Glue open time is only 4 to 6 minutes at a 6 mil film (transfer_review) [S], so the detail loops must already be in the jig and **not** be added while the glue is open.

Later tweezers placement (iv) would be after the cure, using a dab of glue per piece. That is a second wet step on a finished card. Avoid it.

**Registration:** every fixture uses the blank's datum corner (front-view left long edge and bottom short edge). Loop formers have no registration of their own. The jig groove does that job.

**Assembly guide must say:** which loops come from the former plate and their numbers; cut length per loop; how to close the joint; "slide off the top, do not pull sideways"; "drop in with the same tweezers you use for the other wires".

**Cut list and numbered pattern:** add a column "made on: main jig / detail tool D3". On the numbered pattern, mark such wires with a small "D3" next to the number, drawn only in the printed kit and in review mode. The former plate carries the same number engraved beside each peg.

**Editor and review:** a single quiet line in review: "3 features will be made on detail tools". It is **not** a warning icon and **not** drawn over the artwork by default. The owner has already said warning icons on the pattern distract from the art, so this follows that.

## 4. Effect on the manufacturability gate

| Condition | Single jig today | With detail routing |
|---|---|---|
| Small closed loop whose freehand bend is too hard | passes the gate but is hard to make | made on a loop former; allowed |
| Two grooves with a land under 0.3 mm | blocking | allowed only if the detail wire is formed apart and glued in a later step (iii, iv, v). **Leave blocking until one of those is proven.** |
| Cell too small to hold a groove island | blocking | loops of 1.0 mm inner width or more can be formed on a peg; allowed if the peg prints |
| Crossing wires | blocking | **still blocking.** Wire stands on edge and cannot pass through other wire. |
| Cell too small to fill with colour | blocking | **still blocking.** A cell narrower than the glue and enamel can enter cannot be filled however it is made. Suggested floor: 1.0 mm inner width [A]. |

Rule: a detail tool can fix how a wire is made. It cannot fix a wire that cannot exist on the card.

## 5. Recommendation

**Build first:** the loop former only, as a coupon. Defer the pin board, split jig, mask and sub-units. The first step toward the pin board is to see whether the loops need it at all.

**First experiment (under an hour to print, about 20 to 30 minutes [A]):**
print `detail_formers.scad` with `auto_from_wires = true` on the demo pattern (it picks the closed wires under 12 mm). Better still, add six hand-written loops to a test pattern: circles of 2, 3 and 4 mm, a 4 x 1.5 mm slot, a 6 x 3.5 mm almond, an 8 x 5 mm eye.

Measure:
1. Peg widths against the file (calipers). Which pegs failed or broke?
2. Seconds to form and close each loop, against the same shape freehand.
3. Outside size of each finished loop against the printed value (centre line plus 0.28 mm). The gap is springback.
4. Seam gap at the joint.
5. Does each loop drop into the matching groove of a tolerance or transfer coupon and stand?

**Pass:** at least five of six loops close in under 3 minutes each, are within 0.15 mm of predicted size, and stand in their grooves.

**Data the exporter must add to `pattern_data.scad`** (existing files keep working, `detail_loops` defaults to empty):

```
detail_loops = [ [id, [[x,y],...]], ... ];   // closed centre lines, card mm, front view
// later, only if needed:
// detail_open = [ [id, [[x,y],...]], ... ];   // open shapes for a pin board
// detail_tool = [ [id, "D3"], ... ];          // which tool; for the cut list and numbering
```
`id` is the wire number already used in the cut list.

## 6. Risks and the case against

- **The strongest argument against doing it now:** the first full V2 build has not happened. The main jig transfers about 50% on a first press [B] and the Rev 2 inverted process is untried. Any change to the exporter, gate or editor for detail routing is work on a second fixture class before the first is proven.
- The benefit rests on one assumption: that hand-forming small loops is actually a problem on this wire. The bench has not shown it [A]. The coupon tests exactly that and costs under an hour.
- Joint closure at 3 mm may be the true limit, not shape. A peg does not solve it.
- Every extra step adds time per card. If a card needs six loops, that is six more hand operations.
- Springback may make loops 0.1 to 0.3 mm too large for their grooves [A].

**Recommendation in one line:** print the loop-former coupon now; add exporter fields, gate rules and editor text only after it passes and after the main jig has run once.
