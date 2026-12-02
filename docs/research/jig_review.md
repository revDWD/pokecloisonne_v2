> Raw report from a sub-agent, 2026-12-02. Source material for `docs/WORKFLOW_REVIEW.md`, which wins where they differ.

# Jig review: should the process stay "pattern -> exact wire jig -> transfer"?

Reviewer's stance: manufacturing engineer and bench jeweller. Research and analysis only; nothing in either repo was changed.
Evidence labels: **[photo]** seen in the three photos (16, 17, 18.jpg), **[bench]** from V1's bench record, **[repo]** from V2 documents or CAD source, **[calc]** calculated here, **[general]** general knowledge (not checked against a source in this session), **[opinion]** my judgement.

## 0. Verdict in six lines

1. The jig as printed is not the right primary tool for 45 to 70 wires. At that density the printed object cannot show the wire path, cannot be read as a picture, and the "all wires at once" step has no realistic chance of working without hand rework on every card [photo, calc].
2. "Exact geometry capture" is the right idea for the frames and for roughly 10 to 15 long, smooth, structural wires, and the wrong tool for the small ones. Its accuracy is paid for where it cannot be printed and wasted where the wire cannot be hand-formed that accurately [calc, opinion].
3. The owner's instinct is correct: the bottleneck is the human, not the geometry. But a large part of the pain comes from the pattern (cell sizes of 0.4 mm2, 60 wires), and that would hurt manual placement too. Fix the wire budget first, then the process [opinion].
4. Recommended direction: pattern drawn on the card (right-reading), frames on the mandrels (keep), formers for the tight closed loops, tweezers placement with dipped-edge glue, and the existing jig kept only as an optional tool for the structural wires [opinion].
5. The jig also quietly fails at its own design intent at this density. The glue-keep-off floor relief vanishes wherever two wires are closer than about 4 mm, so most cells become flat-topped plateaus [calc, photo].
6. The cheapest deciding experiment needs no new printing: the owner already owns three jigs. Same 12 wires, built two ways, timed (section 5).

---

## 1. What the photos show

### 1.0 How I looked, and the scale

I cropped and enlarged the art window of each photo (2x to 6x). Scale: the jig's outer width is 64.0 + 0.4 + 2 x 5.0 = 74.4 mm by `config.scad` / `wire_set_jig.scad` [repo], and it spans about 1315 px in photo 16, so about 17.7 px per mm, or 0.057 mm per pixel [calc, 10 percent uncertainty because of phone perspective]. The art window (47.3 x 36.3 mm) therefore spans about 840 px.

What the three photos are [photo]:
- All three jigs are white, single colour, shot in raking light, with only shadow to show relief.
- 16 and 17 are sparser patterns with a recognisable subject (a head, an eye, a limb). 18 is much denser and I cannot tell what it depicts.
- The art window sits in the top third. The lower two-thirds is a smooth plateau with diagonal top-layer hatching and nothing on it except the stepped frame ledges around it.
- The L fence (taller, with pads) is at the right and bottom edges, thumb gaps and a finger notch are cut in the opposite walls. These large features are crisp and clean in all three.

### 1.1 What printed at what size [photo, calc]

| Feature | What I can see | Size in the photos |
|---|---|---|
| Raised "ribbon" along each wire path | Continuous in smooth runs, wobbly and lumpy in short or busy runs | about 1.5 to 1.7 mm wide (25 to 28 px) |
| The groove itself | Not resolved as an open channel. I see a pale hairline along the ribbon centre, often dashed or broken, about 0.2 to 0.3 mm wide | the design is 0.53 mm |
| Open floor between two parallel ribbons | Visible as a thin pale channel down to about 0.5 to 0.7 mm; below that the ribbons touch | about 0.5 mm |
| Smallest closed loop that still reads as a loop | An eye ring, about 2 x 1.7 mm outside | about 2 mm |
| Pupils, tiny cells, junction detail | Read as blobs or lumps, no recognisable loop | under about 1 mm: lost |
| 0.15 mm layer lines and top-layer infill hatching | Clearly visible on flat areas | 0.15 mm |

Two points need stating honestly. First, I cannot verify groove width, depth or continuity from these photos. The "dashed hairline" could be a real broken groove (gap-fill and thin-wall artefacts) or only highlight, and only a feeler gauge or a test wire will tell. V1's own QA found printed lands under 0.30 mm where the report said 0.53 [repo, MANUFACTURING.md], so a real defect is plausible. Second, the ribbon is about half of the 2.93 mm the config predicts for an isolated groove (0.53 + 2 x 1.2 mm curbs) [calc from config.scad]. Either the exporter or slicer is not printing the curbs as designed, or my reading of what is "ribbon" is off. One caliper reading across an isolated ribbon would settle it.

### 1.2 Findings under the owner's five headings

Tags: (a) FDM resolution, (b) pattern too detailed for any tooling of this kind, (c) intrinsic to a mirrored groove jig at any density.

#### Visibility

| Finding | Tag | Basis |
|---|---|---|
| The thing the eye reads is the raised ribbon, not the path the wire takes. The path is a hairline inside the ribbon. | (a)/(c) | photo |
| In dense areas (photo 18 centre, 17 lower left, 16 centre right) ribbons fuse into broad plateaus with hatched tops. Cells inside them cannot be told from walls. | (a)+(b) | photo |
| Small isolated lumps and "pimples" (head of 17, centre of 18, right edge of 16) sit where two grooves came within about 1 mm. These are lands printed as pillars or blobs, plus ooze. | (a)+(b) | photo |
| White plastic under a silver wire is low contrast. The loaded jig will be a pale line on a pale floor. | (a) | photo, opinion |
| No wire numbers on the jig. The numbers exist only on the build sheet. | (c) | photo, repo |
| For round cells of equal area, the printable land is: 0.4 mm2 -> 0.18 mm (merged, impossible); 1.0 mm2 -> 0.60 mm (fragile); 1.6 mm2 -> 0.90 mm (two walls, reliable); 3 mm2 -> 1.42 mm. Land = centre-to-centre width minus the 0.53 mm groove. | (b) | calc; thresholds 0.45 fragile, 0.9 reliable are V1's own [repo] |
| A 0.4 mm2 cell has an inner open width of about 0.43 mm (equivalent circle 0.71 mm minus 0.28 mm wire). That is not a fillable cell for powder or paint, and probably not for resin either. | (b) | calc; fill limits [general, opinion] |

Even a perfect printer would not rescue a 0.4 mm2 cell: the land does not exist. This is (b), not (a).

#### Orientation

| Finding | Tag | Basis |
|---|---|---|
| The pattern in the floor is mirrored (X flip about the card centre). Pads and the datum arrow are on the right and bottom walls, while the card's datum edges are left and bottom. Three reading orders exist in one build: front-view template, mirrored jig, then the whole stack turned over. | (c) | repo (`mirror_card`, guide.ts steps), photo (pads at right) |
| A mirrored picture is unreadable as artwork. The owner cannot check "is that the eye?" by looking. | (c) | photo, owner's report |
| The mirror only exists because the card goes face down on the jig. It has nothing to do with forming. Flat ribbon wire has two identical faces, so a wire formed right-reading and then turned over is exactly the mirror image. Forming does not need a mirrored reference. | (c) | calc/geometry, general |
| Numbers cannot be engraved on the jig face readably without also mirroring them. | (c) | opinion |

#### Access

| Finding | Tag | Basis |
|---|---|---|
| Fine tweezer jaws need roughly 0.2 mm each side of a 0.28 mm wire, so about 0.7 mm clear beside a wire being placed. Where an existing wire is closer than about 1 mm centre-to-centre, the second wire has to be gripped by its top 0.25 mm, which stands proud of the curbs. Loading order is therefore load-bearing. | (b) | calc; tweezer dimensions [general] |
| Wires under 5 mm are tweezers-only (V1 rule). With 45 to 70 wires "many only a few millimetres long" the maker handles dozens of pieces the size of a grain of rice. | (b) | repo |
| A tiny straight free piece stands only because of its groove. A piece 3 mm long and 0.28 mm thick has aspect ratio about 11 and will not stand in glue on its own. So the groove matters most for the pieces that are hardest to load. | (b)/(c) | calc, opinion |
| Stringing and fuzz (lower-left of the fence in 16, specks in 17) can lodge in a 0.53 mm groove. A hair of 0.1 mm stops a 0.28 mm wire seating. The guide already says to pin-clean every groove, which means about 500 mm of groove. | (a) | photo, repo |
| The jig is a closed trench. Once the card is pressed on, you cannot see, reach or correct anything. | (c) | repo |

#### Transfer

| Finding | Tag | Basis |
|---|---|---|
| Nothing about transfer can be seen in photos. V1: about half of about 27 wires transferred on the first press, accurate where they did; the inverted process is untried. | - | bench |
| All-at-once success is a product of per-wire probabilities. If each wire transfers with probability p: 60 wires at p = 0.98 gives P(all) = 0.30; at 0.95, 0.046; at 0.90, 0.002; at 0.50, essentially 0. Expected misses per card: 1.2, 3, 6, 30. Hand rework will be needed on nearly every card at this wire count. | (c) | calc |
| That rework (guide: "put a dot of glue on the blank where it belongs and set it by hand, using its neighbours as guides") is manual placement already. It is the worst version of it: blind, in glue that has begun to set, with no pattern on the card. | (c) | repo (guide.ts) |
| The glue-keep-off floor relief lowers the floor 0.6 mm only where the gap between two curbs is at least 1.2 mm (narrower relief is filled back in). With curbs of 1.2 mm each side, relief exists only where two wires are about 4.1 mm or more apart (0.53 + 2 x 1.2 + 1.2). At typical cell widths of 2 to 3 mm in this pattern, almost all cells become flat plateaus a quarter of a millimetre below the card face, which is where the 0.17 mm glue film can touch plastic. The transfer review says a film over about 0.2 mm touches the curbs. | (b)/(a) | calc from `config.scad` / `wire_set_jig.scad`; photo (large smooth hatched plateaus) |
| Short pieces: weight is tiny and groove friction does not scale with length the way glue bond does. I would expect the lowest pickup on short pieces. | (b) | opinion; not measured |

#### Assembly

| Finding | Tag | Basis |
|---|---|---|
| Fit into a 0.53 mm groove raises the forming accuracy demand: clearance is 0.25 mm in total, so each wire must match its path to about plus or minus 0.12 mm along its whole length or it will not seat. The guide says "re-form that wire until it drops". Springback alone is 0.1 to 0.3 mm. Manual placement tolerates plus or minus 0.3 mm because the wire can be nudged. | (c) | calc, repo (DETAIL_FIXTURES says springback 0.1 to 0.3 mm [assumed]) |
| All wires must be formed before gluing, because the glue clock (contact within 90 s) starts once the blank is spread. No incremental progress; an error shows only after the glue sets. | (c) | repo |
| Three jigs hold 45 to 70 wires each, each with a different mirrored pattern. A build sheet with 60 tick boxes is the only link between the hairline and the meaning. | (b) | repo, photo |
| Rough bench time per card if all goes well [opinion, no timed build exists]: forming 60 wires at 2 to 3 min is 2 to 3 h; loading 0.5 to 1 h; glue, flip, cure about 0.5 h of work plus 1 h waiting; rework 0.5 to 1.5 h. About 4 to 6.5 hours of work, before anyone has filled a cell. | (b) | opinion |

#### Summary of the three buckets

- **(a) FDM resolution only.** Grooves unresolved as channels, dashed lines, stringing and pimples where lands are under about 1 mm, white-on-white low contrast. A darker filament, a slower first pass and a feeler check would improve these. They do not change the verdict.
- **(b) Pattern too detailed for any tooling.** Cells of 0.4 to 1.5 mm2 have no printable land and no fillable interior. Wires of a few millimetres cannot be formed or held reliably by tweezers in any workflow. Relief floor disappears. This would also break stamp ridges, stencils and placement guides.
- **(c) Intrinsic to the mirrored groove jig.** Mirrored reading; no view of the work after pressing; all-at-once yield is multiplicative; all wires must be ready before glue; forming accuracy demand set by the groove clearance rather than by what the eye can see.

---

## 2. What the jig is supposed to do: separate jobs

| Job | How well the printed jig does it | What does it better |
|---|---|---|
| **1. Shape template for forming** | Poor. The shape is a hairline in a ribbon, mirrored, and you only learn if the wire fits by dropping it in, at the cost of its strict plus or minus 0.12 mm fit. | A true-size, right-reading sheet with numbers, laid beside the work; for overlay checks, the same print on transparent film laid over the wire. For tight loops, a former or peg. [opinion] |
| **2. Holding formed wires until needed** | Adequate while loading, but only because loading is the only thing you can do. | A numbered compartment tray, or a strip of low-tack tape in order. Zero cost. [opinion] |
| **3. Positioning wires relative to each other and to the card** | The jig's best job. V1 bench: shapes and positions accurate [bench]. A groove plus the datum fence gives a position independent of the maker's skill. | For frames: mandrels plus the validated registration tray (V1: most valuable with the jig [owner's report]). For the rest: a printed pattern on the card, plus magnification, gives about 0.1 to 0.2 mm by eye [general, opinion], which is as good as springback allows. |
| **4. Transferring all wires at once** | Weak and unproven: about 50 percent once on 27 wires; multiplicative at 60 [bench, calc]. | Individual placement, wire by wire, where each piece is in sight. For a few long wires, the jig can still do it. |
| **5. Checking a formed wire** | Slow, strict and binary: "does it drop in". It does catch bad frames and long curves. | Overlay of film printed with the pattern: lay it on the placed wires and look at the offset at each wire top. About 0.1 mm resolution on the print; parallax from the 1 mm wire height is the same for every wire. [calc, opinion] |

**Is exact geometry capture the wrong abstraction, or the right abstraction applied to too many wires?**
Mostly the second, with a caveat. Precision budget [calc]: printed groove position plus or minus 0.1 to 0.2 mm; groove clearance plus or minus 0.12 mm; hand-formed shape error plus or minus 0.15 to 0.3 mm. The jig therefore guarantees about plus or minus 0.3 mm, which a human with a drawing and a loupe also achieves. For the 3 frames and 10 to 15 long, smooth, structural wires the jig adds something (uniform height, uniform verticality, no skill) and the cost of the dense-printing problems does not apply, because those wires are far apart. For the 30 to 50 small wires the jig demands precision that the printer cannot print and the hand cannot form, and the output is unreadable to the maker. The caveat: what the maker needs is not geometry but instructions. The owner's phrase "enabling a human to efficiently build the piece" is the right abstraction: what is wire 23, what shape is it, which wires does it end against, in what order? Exact capture of geometry is a means; per-wire understanding is the end.

---

## 3. Workflows compared

All times are [opinion] for a pattern of about 60 wires, no timed build exists (MANUFACTURING.md). The frames (three mandrel loops, about 15 to 25 min) are the same in every row and not counted.

| | A. Today: all wires, mirrored jig, flip transfer | B. Formers + manual placement on a card that carries the pattern | C. Hybrid: jig for frames and 8 to 15 structural wires, formers and hand placement for details | D. Right-reading guide on the card, wires dropped in from above |
|---|---|---|---|---|
| Active bench time | 4 to 6.5 h (forming 2 to 3, load 0.5 to 1, press and cure work 0.5, rework 0.5 to 1.5) | 3.5 to 5.5 h (forming 1.5 to 2.5 with formers, placing 1.5 to 3 at 1.5 to 3 min per wire) | 3.5 to 5 h (jig part about 1 h for 12 wires; details as in B for the rest) | Not workable as described (see below). If limited to a few wires, 0.5 h saved at most |
| Skill needed | Low for loading, high for forming accuracy (re-form until it drops) | Medium to high: tweezers, glue control, reading a drawing | Medium | Low, if it worked |
| Error recovery | Poor. Errors found after the glue sets. Rework is blind. | Good. Each wire is placed, seen, and fixed before the glue grabs (minutes), or lifted and replaced | Good for details, as B; structural wires as A but there are few | Poor: guide in wet glue, wires bonded to slot walls |
| Registration accuracy | Best on paper (about plus or minus 0.3 mm), not verified at density | About plus or minus 0.2 to 0.4 mm by eye on a printed line; frames still by mandrel | As A for structure, as B for details | As A in principle |
| Printed parts per card | Wire jig (about 2 h), mandrels, tray, press block, spreader; stamp and pin jig optional. Pattern specific: jig, mandrels | Mandrels (same each card), registration tray, press not needed. Stock formers reused across all patterns. Zero pattern-specific prints except the frame mandrels | Small sparse jig (faster print, prints cleanly), mandrels, formers | Plate per pattern, plus the problems below |
| First-time maker's experience | Hard to read the jig, forming to strict fit, all-or-nothing glue moment, unknown yield, hand rework in a blind state | Can see the whole picture and the next wire; slow but incremental and forgiving | Mixed: two processes to learn | Would be the nicest if it worked |

### Notes on each

**A, today.** Described in section 1. Its structural issue is that a high-density pattern turns it into a yield problem with no visibility.

**B, forming fixtures + manual placement, as traditional cloisonné is done.** What I know of traditional practice [general knowledge, not checked in this session]: the design is drawn on the metal base; flat ribbon wire (typically soft fine silver, gold or copper, often about 1 mm tall by 0.1 to 0.3 mm thick) is bent with tweezers and small pliers against the drawing, usually working from the longest outline inward; each piece is trimmed, set on edge on the surface with a small amount of adhesive (a gum such as tragacanth or a modern equivalent, applied by brush or by dipping the edge); pieces are held by tweezers or a fine point until the adhesive grips; the work is then fired so the wires fuse or are held by the enamel. Fine detail is simplified or painted rather than wired. The learning curve is in forming and placing, which is exactly where this product wants to help.

**C, hybrid.** The hybrid wins on the argument that structure and detail have different needs: structure wants repeatable position, detail wants flexibility. Practical problems: two processes, and the structural jig is still mirrored and still needs the face-down press and turn-over. With only 12 wires at p = 0.95 P(all) is 0.54 (calc), and the misses are long wires that a human can place by hand easily. A better variant of C: do not transfer the structural wires at all. Use a right-reading structural jig as a forming/checking tool only (place the wire in it to check it), then place by hand.

**D, right-reading placement guide on the card.** I do not think this works for cloisonné patterns [calc, opinion], for three reasons:
1. Closed cells are islands. A plate with slots for every wire has a floating island inside every closed loop, held to the rest by nothing. This is the stencil island problem that the V1 transfer review already rejected [repo, transfer_review section 5]. Bridges across the slot cannot work because the wire is 1.0 mm tall and drops in from above.
2. Glue release. The guide sits on the wet glue, glue squeezes into every slot, and the wire sees 2 x 1.0 mm of slot wall for 0.28 mm of bond. The bond-area to wall-area ratio is about 0.14, worse than the jig's 0.19, which transfer_review already judged too low [repo, calc].
3. The hand cannot reach. A guide that is thick enough to fix the wire leaves no room for tweezers to drop and release a piece in a slot 0.53 mm wide.
D-lite (a few straight edges or corner stops for the frame region only) can work for a handful of long straight wires but gains little over a ruler. I would not build it.

### My own additions

**E. Dip-and-place, no glue on the card.** Spread a thin film of glue on a glass or film sheet with the existing notched glue spreader, dip the bottom 0.1 to 0.2 mm of each wire in it, place it. This removes the whole-card glue clock (no 90 second deadline), keeps glue out of cell floors (transfer_review notes dried glue becomes the cell floor), and puts glue only where there is wire. It goes with B. [general, opinion]. The grab strength of dipped PVA on a 0.28 mm edge is not known to me: PVA takes minutes to gel, so a leaning free wire is the real risk. A tacky PVA or a gel cyanoacrylate are the candidates [general]. Cyanoacrylate bonds tweezers and fingers and its brittleness on the fill is unknown. Test both.

**F. Wire budget and detail tiers in the software.** Three tiers: structure (jig or hand, long, smooth), detail (hand, formers, 1.5 mm2 and up), and paint (no wire: cells under about 1.5 mm2 or wires under about 5 mm become a painted dot or line in the fill colour). This fixes (b), which no workflow can fix. The owner raised the default detail on purpose; I would keep the slider but make the build tell the owner the cost: "62 wires, 14 under 5 mm, 9 cells under 1.5 mm2 cannot be printed or filled". [opinion]

**G. Use the empty two-thirds of the jig.** In workflow A or C the lower 70 percent of the jig is a free plateau [photo]. The blank covers it when pressed, but while loading it is visible and unused. Engrave a right-reading 2x enlarged map with wire numbers there (depth 0.3 to 0.4 mm, below the blank face). It costs nothing and answers "which wire is this". [opinion]

**H. Stock formers and shape analysis.** Pattern -> shape analysis -> a name for each small wire (eye, almond, teardrop, flame, crescent, claw). A small bag of stock formers (about 10: circles of 2, 3, 4 mm, ovals, almond, teardrop, crescent, flame) is printed once and reused across all patterns, so a new pattern needs zero pattern-specific former prints. The build sheet then says "W17: almond 6 x 3.5, former F4" instead of an unreadable drawing. This restores meaning, which is the owner's "artistic intent cannot be read" complaint. It does not cover open organic runs or very small loops (see physics below). [opinion]

### Wire Wizard-style pin boards: honest assessment

- The pin-board idea (a grid of holes, steel pins, sleeves; the maker sees and reaches everything) is good for round wire, where hobby jigs of this type are typically used with pegs a few millimetres across [general]. Flat ribbon on edge differs: it bends easily in the plane of the card (EI about 126 N mm2 against 1610 N mm2 the other way [repo, transfer_review]), but it needs a floor under it to stay on edge, and the inner edge of a 1 mm tall ribbon ripples at small radii. V2 assumes a minimum bend radius of 0.8 mm [repo, assumed]. That is about a 1.6 mm peg diameter minus nothing; a 2 to 3 mm loop is at or beyond the physical limit of the material whatever the former is [calc, general].
- A fixed grid gives only approximate shapes. The existing `pin_jig.scad` already places pins at pattern-specific positions and prints a front-view engraved guide [repo]. A grid helps reuse; pattern-specific holes help accuracy. The existing board is the right shape of tool already; it has not been tested [repo].
- Per-pattern printed formers (the existing `detail_formers.scad` concept) are unrendered and untested [repo, DETAIL_FIXTURES.md]. Stock formers (H) are cheaper.

---

## 4. Manual placement: knowing where, and keeping it standing

### 4.1 Pattern-on-card options

| Option | Resolution and legibility | Registration | Problems | Verdict |
|---|---|---|---|---|
| **Ink stamp** from the existing `transfer_stamp` (mirrored ridges, 0.6 mm wide, 0.8 mm tall) | The result on the card is a right-reading line drawing, the most readable object of the whole set. But ridges are 0.6 mm and V1 calls under 0.9 mm fragile; at wire spacing under about 1.0 to 1.2 mm ridges merge into ink blobs. | Datum fence: about plus or minus 0.3 mm | Another print with the same density limit; ink spreads; 0.6 mm line is twice the wire thickness and will show beside the wire | Good for frames and the structural lines. Poor for dense detail. |
| **Laser or inkjet print on paper, glued to the blank** | 0.1 to 0.2 mm lines at 600 dpi or better [general]; the best resolution available. Lines of 0.2 mm or less hide under a 0.28 mm wire. | Pre-cut paper placed by the tray: cut size, printer scale (0.1 to 0.5 percent: 0.05 to 0.25 mm over the 47 mm window) [general] and placement together about plus or minus 0.3 mm [calc] | Paper cockles and stretches under wet PVA (water-based glue on paper) [general]; wire edges are placed on paper, not on the sealed blank, so the bond is wire-to-paper | Best. Use film or self-adhesive stock if the paper cockles. |
| **Water-slide decal or printable decal film** | As paper, thinner and dimensionally stable once transferred; the pattern is printed mirrored in software, the maker never sees the mirror [general] | Same | Decal sheet and a clear coat; extra steps | Strong candidate, to test. |
| **Pencil through a printed stencil** | 0.5 mm slots are the same density limit as the jig; islands in every closed loop; graphite is a 0.3 mm line at best and smears | Datum fence | Stencil has the island problem; same printing limit | Weak. |
| **Shallow printed locating template** (low walls on the card) | Same limits as the jig; same blobs | Datum fence | It is the jig again, without the benefit of a reading surface | Weak. |
| **Overlay film for checking only** (pattern printed on transparency, laid on the placed wires) | 0.1 mm lines | Datum corner | Needs a second print; shows wire tops, not feet | Use as the check step (section 3, job 5). |

### 4.2 What the fill medium implies

The fill is untested in either repo ("Filling is not modelled at all" [repo]). So the choice here is a hypothesis, not a finding.
- **Opaque fill** (enamel-look paints, polymer clay, opaque epoxy, powders) hides whatever is under it. A pencil mark, an ink line or a black print is acceptable. The only constraint is that line edges do not peek out beside the wire.
- **Translucent fill** (clear tinted resin) shows everything under the cell. Printed lines must be 0.2 mm or finer and neutral, ideally hidden by the wire. The opportunity is that the kit already assigns a colour to each cell, so the print itself can be the colour underlay (a stained-glass effect) [opinion]. Traditional translucent enamels are laid over a metal foil to give brilliance [general]; a metallic or foil-faced stock under translucent resin is worth a test. A white paper floor under translucent resin will look washed out [opinion].

### 4.3 Keeping a wire standing while the glue grabs

All [general, opinion] unless marked.
1. **Build outward from structure.** Frames first, then long dividers, then the small pieces that butt into neighbours. A piece that ends against walls on both ends is held by them. The existing wire numbering and its "wires that end against others come after" rule are already the right order [repo].
2. **A glue that grabs.** Tacky PVA or a gel adhesive rather than thin PVA. PVA open time is 4 to 6 minutes at 6 mil [repo, sourced in transfer_review]; for dip-and-place this is irrelevant because glue is on the wire.
3. **Hold, then release.** Hold with tweezers 10 to 30 seconds. That is the per-wire cost that makes placing 60 wires take 1.5 to 3 hours. A toothpick or a printed wedge can prop a leaning piece while you place the next.
4. **Do not try to stand a free tiny piece.** A free wire of 3 mm will lean. These pieces are the first to remove (tier F).
5. **Check with the film, then leave.** Lay the overlay film, correct, lift.

---

## 5. Recommendation

**Direction.** Shift the philosophy, but not all the way to "no jig".

1. **Make B the default track:** printed right-reading pattern on the card (paper, film or decal, start with paper), mandrel frames (keep, they are the validated tool), stock formers for the 5 to 12 small closed loops, tweezers placement in structure-outward order, dip-and-place glue, film overlay check. Zero pattern-specific prints except the frame mandrels and a stamp if wanted.
2. **Keep the wire jig as an optional structural tool (C), not the primary tool.** If the owner wants it: make a sparse jig for only the 10 to 15 longest wires and the frames, which will print cleanly and be legible, and use it as a check or a transfer tool as the first experiment suggests.
3. **Cap the wire budget in the software** (tier F): cells under about 1.5 mm2 and free wires under about 5 mm become paint or are dropped, with a plain statement of the cost. This helps every workflow and is the first-order fix.
4. **If the jig is kept for anything:** engrave a right-reading 2x numbered map in the empty lower area (G), use a dark filament, and add a check that finds merged lands before printing.

**Strongest counter-argument.** The jig is one of only two validated tools (the tray is the other), V1's owner called it among the most valuable, and what it gives that a human cannot is uniform height and verticality: a hand-placed 0.28 mm wire in wet glue leans, and 60 leaning wires make a poor surface for a fill. Traditional cloisonné took years of skill; this product's target is a first-time maker. On that view the failure is the pattern density the owner asked for, not the jig, and at the 27-wire density where V1 tested, the jig worked. If so, reverting to a wire budget of about 25 to 35 and keeping the jig is the lower-risk path, and manual placement would only make a bad pattern slower. I think that argument is partly right (it is why I put the wire budget first) but it does not rescue the all-at-once transfer: the multiplicative yield at 30 wires (p = 0.95 gives 0.21; p = 0.98 gives 0.55) still means hand rework on most cards [calc], and rework without a pattern on the card is the weakest part of today's guide.

### The one cheapest experiment

Needs **no new printing**. The owner already has three printed jigs. If a clean coupon is preferred, a window-only jig of about 55 x 45 mm prints in roughly 45 to 60 minutes [opinion], but that is not necessary.

**Setup.** Pick the middle-density jig (17). Choose 12 wires: 6 structural (15 mm or longer) and 6 detail (3 to 8 mm, including 2 closed loops). Print the pattern at 100 percent on paper (right-reading) and on transparency, 5 minutes. Seal two blanks.

**Arm A.** Form the 12 wires, load them into their grooves in jig 17, run the existing glue, flip and press process on blank 1.

**Arm B.** Form the same 12 wires from the same stock against the right-reading sheet. Stick the paper print on blank 2 at the datum corner. Place the wires with dipped-edge glue, structure first. Lay the film over, correct.

**Measure** (stopwatch and a phone photo):
1. Forming time per wire, split long and short; number of re-forms (A: how many failed to drop into the groove the first time).
2. Load or place time per wire, split long and short.
3. Yield: A, wires on the card after the first press, split long and short; B, wires standing within 10 degrees after the glue sets.
4. Rework time after the first pass.
5. Position error: lay the film over each finished card, read the offset at 5 points per card with a loupe or photo (target plus or minus 0.3 mm).
6. A legibility check: hand the jig and the paper to another person and time how long it takes them to find "wire 7".
7. Photograph jig 17's groove with a coin or ruler beside it and probe three grooves with a 0.5 mm feeler to settle section 1.1.

**Decision rule** [opinion]: B (or C) wins if its total time per wire is within 1.3 times A's, mean position error is 0.4 mm or better, and at least 10 of 12 wires stand. Keep A as the primary tool only if its first-press yield on the 6 detail wires is 90 percent or better and its total time is lower. Expect the split result: A good on the 6 structural wires, B good on the 6 detail wires. That outcome means C.

---

## 6. Limits of this review

- No wire, glue or bench was available to me. All bench times and yields are my estimates, not measurements.
- I looked at photos only. I could not measure groove depth or width, only the visible relief, and I may have misread dashed hairlines.
- Traditional cloisonné and pin-jig statements are general knowledge and were not looked up in this session.
- The owner's patterns are not in the repo (original test art only). Wire count and cell-size claims about the owner's densest pattern come from the brief (45 to 70 wires, cells down to 0.4 mm2), not from a measured file.
