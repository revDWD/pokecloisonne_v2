> Raw report from a sub-agent, 2026-12-02. Source material for `docs/WORKFLOW_REVIEW.md`, which wins where they differ.

# Forming-fixture research for PokeCloisonne
Labels: [S url] sourced from a search snippet (page not fetched), [G] general knowledge, [O] opinion.

## Access limits (stated plainly)
- WebFetch failed (host not resolvable / not allowed) for micromark.com, www.ottofrei.com, paperzen.blogspot.com. Only WebSearch snippets were available. Nothing below comes from reading a full page.
- Searches returned no reliable data on: Wire Wizard hole pitch, WigJig peg dimensions, Thing-A-Ma-Jig/Beadalon, DIWire/Pensa format, edgewise springback of aluminium strip, any jig built for flat strip on edge. Those are marked UNVERIFIED.

## 1. Pin jigs
- Wire Wizard (Micro-Mark): 193-hole grid, $34.95, must be clamped in a vise/bench; kit has 20 each 3/32" (2.4 mm) and 1/8" (3.2 mm) steel pins plus plastic tubes 3/4", 15/32", 5/16" (19, 12, 8 mm). [S https://micromark.com/products/wire-wizard-wire-bending-and-wrapping-jig (snippet)] Hole pitch: not found. A similar plate sold at Otto Frei / Cousins UK is described as 18 rows of 3 mm holes and 17 rows of 2 mm holes with two rod sizes (staggered dual-size grid; may be the same design, unconfirmed). [S https://www.ottofrei.com/products/wire-wizard-wire-bending-jig ; https://www.cousinsuk.com/product/wire-bender-shaping-wizard]
- Reviews: only one brief positive Micro-Mark review (hobby gun repair). A buyer of the Micro-Mark Economical Strip and Wire Bending Jig reported the base cracked bending 1/8" wire. [S https://micromark.com/products/economical-strip-and-wire-bending-jig ; desertcart listing]. No pin-lifting / springback complaint data found.
- WigJig, Thing-A-Ma-Jig, Beadalon, jewellery pegboards: UNVERIFIED. [G] Jewellery jigs use ~1/8" (3 mm) steel pegs in a hole grid, designed for round wire 18-24 ga; wire is wrapped round pegs, so minimum feature = peg diameter (~3 mm), far larger than a 1 mm radius.
- 3D-printable jigs found (not opened): Printables "Bending jig" for electronic leads on 7.5/10/12.5/15/17.5 mm grid [S https://www.printables.com/model/739930-bending-jig]; Printables adjustable component bender [S https://www.printables.com/model/304439-adjustable-component-wire-bending-tool]; "Parametric Wire Bending Tool" [S https://stlfinder.com/model/parametric-wire-bending-tool-Q19sNoPJ/111237]; 2.54 mm-pitch lead bender [S https://stlfinder.com/model/lead-bender-wire-bending-jig-2-54-mm-pitch-q7fBo5Ky/3145829]; Core77 two-part printed bending jig [S https://www.core77.com/posts/144592/A-Design-Professors-Clever-3D-Printed-Two-Part-Wire-Bending-Jig]. Pegboard generators (Printables modular pegboard) exist. Peg type (metal vs printed) not determined.
- Flat strip on edge: Micro-Mark "Economical Strip and Wire Bending Jig" (4 pins) is marketed for strip and wire [S snippet above], but it is a hobby edge-bend/flat-bend tool, not evidence of cloisonné-scale use. No jig found targeting 0.28 x 1.0 mm strip. [G] Bending such strip in the card plane is bending about the thin 0.28 mm dimension (the easy way): outer-fibre strain ~ t/(2R) = 14% at R=1 mm, within soft Al ductility (~30%+ for annealed 1xxx) [G]; tall 1.0 mm edge can buckle/twist (lean over) so formers must support the full height [G].

## 2. How cloisonné makers work
- Traditional: draw or print design on paper; trace outline with fine silver wire using fine tweezers to get sharp bends [S https://www.ganoksin.com/article/gold-cloisonne-wire-on-fine-silver/ and search summary]; "bend and cut wires to the design with fine tweezers and tiny scissors", place on fired flux coat with Klyr-Fyre [S https://www.ganoksin.com/article/cloisonne-jewelry-with-24k-wires/]; adhesive only needed at wire ends touching base, don't flood; CMC is an alternative; dry then fire [S https://www.ganoksin.com/article/cloisonne-beads-of-fine-silver/]. Flat wire stock: fine silver 0.90/1.00 mm wide x 0.20 mm thick [S https://metalclay.co.uk/cloisonne-flat-wire-narrow-and-wide] (close to the user's 0.28 x 1.0).
- Modern resin "cold cloisonné" (Teri Haggerty): pliers, flush cutters, cyanoacrylate that wicks under wire; 18 ga aluminium wire, wood panel base; no pattern-forming jig mentioned [S https://www.artresin.com/pages/tutorials/how-to-make-cloisonne-art-with-resin].
- Not found in sources: gum tragacanth specifically, held-while-drying methods, "each wire needs a bend to stand" (the latter is [G]: a straight strip on edge topples, so pieces need a curve/kink/foot), typical piece lengths, mandrel/dowel use. Pattern-at-true-size under or beside work is [G]/standard and consistent with the tracing sources.

## 3. Decomposition / bend recipes
- DIWire (Pensa): takes .dxf/.svg, material selected, units set; wire end flush at head [S https://wikis.utexas.edu/x/pIHxBg ; https://sites.tufts.edu/bray/theshop/wire-bender]. [G] Machines internally reduce a path to feed length / bend angle / rotation, with springback overbend per material; arcs are approximated by many small feed+bend steps.
- Radius rule of thumb: mandrel ~1.5-3x wire diameter [S https://www.firgelliauto.com/blogs/mechanisms/wire-bending-machine, generic, unverified for Al]. 1100-O aluminium bends tight; minimum radius "by trial" [S aircraftspruce catalog, via search]. Springback for soft Al strip at R/t of 3.5-10 is small (a few degrees) [G, UNVERIFIED; must be measured on the real stock].
- Human "bend here" recipes: no source found. [O] A paper pattern with tick marks / arc-length markers is the natural human format.

## 4. Printed formers (FDM)
- Clearance ~0.15-0.2 mm per side snug, 0.3-0.4 mm removable/sliding; holes print small, ream or drill if precise; min wall ~1.5 mm recommended by some guides (0.4 mm nozzle can do 0.8 mm = 2 perimeters) [S https://wiki.cci.arts.ac.uk/books/digital-fabrication-lab/page/design-the-clearance-and-tolerance ; https://www.amf.uzh.ch/dam/jcr:fd1ee024-1a98-488b-89ec-ffd85befa786/Design-Guideline-FDM.pdf: min printed pin 3.0 mm, min hole 2.0 mm].
- [G] Forming force for 0.28 mm soft Al is a few newtons; a 3-4 mm PLA/PETG post 5-6 mm tall should hold without metal, but pins lift/tilt if only friction-fitted; steel pins add precision for sub-2 mm features that FDM cannot print. Anti-rotation: D-flat or two-pin footprint [G]. Height: 1.0 mm wire needs ~1.5-2 mm former lip above base plus a base chamfer so wire does not ride up [G/O]. Release: tapered (1-2 degree) sides, or split two-piece formers [G].
- Pin stock [G]: steel dowel pins and drill rod/blanks in 1.0, 1.5, 2.0, 3.0 mm are standard metric; piano wire in 1.0/1.5/2.0 common; brads thin and not round-accurate.

## 5. Placement aids elsewhere
- Quilling: coils sized with circle template boards (graduated wells); loose coil relaxed in board; teardrop = pinch one side, eye = pinch both [S https://makezine.com/craft/quilling-101 ; search summaries]. Work on cork board covered with wax paper or clear plastic, pattern under or over the board, pins used to hold shapes and dry-fit before gluing, kept pinned until dry [S https://www.ehow.com/how_5200756_use-quilling-board.html ; https://www.skillshare.com/blog/quilling-discover-the-art-of-paper-filigree/]. Quilling is "paper filigree", the closest craft.
- Stained glass, marquetry, filigree: not researched via sources; [G] pattern under or glued to work, pieces fitted against the pattern line.

## 6. Conclusions
Worth copying [O, based on the above]:
1. Quilling template-board idea: a sized well/former per shape type, with the part sized from the pattern, so repeats (eyes, claws) come out identical.
2. Dry-fit on the true-size, right-way-round pattern, then lift to the card (wire never mirrored; place on the glued card with the pattern beside it or under a transparent sheet).
3. Pins/pegs round which wire is bent, with the printed pattern sheet providing pin locations.

Proposed base [O]: 2.0 mm holes on 5.0 mm square pitch (or 4.0 mm), staggered optional; hole diameter sized for 2.0 mm steel dowel (print 2.1-2.2 mm or ream); pattern parts sit on 2 pins (two-pin footprint gives location and anti-rotation, locates by hole index plus a printed "A1"-style coordinate grid, with one corner chamfer for orientation). Base also carries a 47 x 36 mm outline etched on the surface so pin coordinates map to the card window 1:1. Base 6-8 mm thick, clamped or with rubber feet. Plate area ~ 70 x 60 mm.

Three part types most promising [O]:
1. Closed-shape formers (eye, teardrop, flame tip, crescent): a printed oval/teardrop core, 1.5-2 mm lip, two-pin footprint, wire wrapped once round then cut and lifted (split or tapered).
2. Pin placement sheet / pin-and-post template: printed-on-paper or thin-print guide giving pin holes for each compound curve (S-curves, claws), wire is threaded between steel pins at true size, with arc-length ticks.
3. Curve gauges / radius cheeks (e.g., 1, 1.5, 2, 3 mm radius quarter-posts) used with a sleeve for repeat arcs.

Main risks [O]: FDM cannot reliably print 1 mm radius cores (use steel 1.0/1.5 mm pins for those); springback varies per radius and needs measured overbend; edge-tall 1 mm strip twists/leans when released from the former; hand lifting off a former can deform small loops, which may make the transfer step the real difficulty (same problem as the current jig); the data on Wire Wizard pitch and user complaints is unverified, so buy or measure one first.
