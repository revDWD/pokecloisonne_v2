# DCT style investigation: Art Nouveau

Research and design only; nothing built, no repo code changed. Written 2026-12-05. Sibling reports: Minimalist, Japanese-inspired.

Label key: **[src URL]** read from a search result this session (summaries, not full pages; indicative); **[code]** read in this repo; **[recalled]** general knowledge, not re-checked; **[opinion]** my judgement; **[calc]** arithmetic. The owner's aim, as given: not smoothing, but genuinely different interpretations of the same image. Baseline: `docs/research/studio_style.md` rates Art Nouveau "excellent, class M" but treats it as a smoothing profile plus a frame generator. That is the narrow reading; this report widens it.

## 0. Summary

1. Art Nouveau is not one look. For a nature scene it splits into at least four interpretations that differ in **composition, line hierarchy and ornament**, not in curve smoothness: leaded window, poster with frame and halo, jewel with open cells, and botanical whiplash [opinion, grounded in section 1].
2. About half the work is **pure geometry on our graph** (flow fitting, tendrils, frames, band cells). The other half needs **scene understanding** (which region is subject, leaf, sky). Diffusion restyle is the one step that is hard to replace, but it is the least controllable [opinion].
3. Our fixed-width wire cannot make a heavy or tapering line. Three tools can: a **band cell** (two wires with a dark-filled strip between), a **double wire**, and **colour** [opinion; band cell idea from `studio_style.md` section 2.1].
4. A CPU prototype on an original procedural image can produce four candidate ink masks in a few minutes without any large model (section 5).

## 1. What Art Nouveau is, applied to a nature scene

Facts first; every "how it maps to wire" is opinion.

| Strand | What it is | Source | What it means for a wire pattern |
|---|---|---|---|
| Whiplash / curvilinear (Paris, Brussels, Nancy) | Long asymmetric curve whose curvature changes smoothly, folds back on itself; plant stems, tendrils, hair | studio_style.md cites low-grade guides; Guimard Metro ironwork and Mucha hair as the canonical examples [recalled] | Few long chains, tangent-continuous through junctions, S-curves, spiral ends |
| Botanical stylisation | Plants observed, then reduced to rhythmic outline: Grasset taught students to turn plant forms into ornament; his 1896 book was drawn largely by his students | [src https://publicdomainreview.org/collection/plants-and-their-application-to-ornament-1896/ (search summary)]. Haeckel's *Kunstformen der Natur* (1899 to 1904) was a quarry of radial and organic forms [recalled] | Leaf as one clean outline with a central vein; flower as a few petal arcs; repetition with variation |
| Mucha poster | Subject centred, a halo disc or arch behind the head, ornamental border with tendrils, flat colour areas, a thick dark contour that swells and thins, hair as flowing ornament | [recalled] | Concentric framing, thick contour (needs section 2 tricks), flat cells, border band |
| Tiffany glass | Windows and lamps made of many pieces with the lines as part of the design. Windows use lead came; many lamps use copper foil with solder, giving a thinner line [recalled]. Colour variation inside glass pieces does the shading. Grasset reportedly worked with Tiffany [src search summary on the Grasset result above; the link is a single general claim, not a specific piece] | Every cell closed, no dangling lines, cells follow form (leaf = a few cells), medium cell size, dark heavy lines in windows |
| Lalique and plique-à-jour | Backless enamel in openwork cells, translucent like stained glass; Lalique used stylised insects, seed pods, foliage, thistle and damselfly wings; V&A calls him Art Nouveau's most important jeweller; sources differ on the technique's origin | [src https://collections.vam.ac.uk/item/O144285, https://www.khalilicollections.org/collections/enamels-of-the-world/khalili-collection-enamels-of-the-world-corsage-ornament-fr919/ (search summaries)] | The closest historical relative of our product: **wire cells, nature motifs, light passing through**. Fine veined leaves and wings, openwork, asymmetric placement |
| Glasgow school | Mackintosh: tall narrow stems, stylised rose, restrained straight verticals mixed with a few curves, white and pale grounds | [recalled] | Vertical stems snapped near-straight, symmetric flower heads, a lot of empty ground |
| Vienna Secession | Geometric, squares and circles, strong grid, flat gold backgrounds (Klimt, Hoffmann) | [recalled] | Straight lines, arcs, repeat units; overlaps with the Deco and Islamic generators in studio_style.md |

### Three readings of one forest scene

Source: a birch and fern clearing with a stag at centre, a bird on a branch, sun through the canopy.

- **Tiffany-like leaded window.** The stag is cut into perhaps 15 to 25 cells (neck, flank, haunch, antler segments), each roughly convex; trunks are tall vertical strips split into stacked cells; canopy is a mosaic of leaf-sized cells of varied size; a plain border band frames the lot. Heavy dark lines carry the drawing. Almost every wire ends on another wire. [opinion]
- **Mucha-like poster.** The stag stays one large simple cell with a bold contour; behind its head a circular halo (concentric rings, petal ring, or sun); the rest is simplified to broad shapes; an ornamental frame with tendril corners, perhaps an arch top. The interest is in the border and halo as much as in the animal. [opinion]
- **Lalique-like jewel.** The stag is small and stylised, or replaced by leaf and insect motifs taken from the scene; ferns and birch leaves become fine-veined cells with light colours; large airy gaps; asymmetric balance; edge is a loose organic outline, not a rectangle. [opinion]

These three share a source and differ in what is kept, what is added, and where the lines sit. That is the owner's point.

## 2. Decomposition into operations

Class legend: **U** needs scene understanding (segmentation, detection, caption, VLM); **I** needs generative imagery; **G** generator (adds wire, paints into ink, stored result per D15); **M** pure geometry on the design graph (moves wire, a view). "Runs where": B = browser TypeScript, S = server or Python. [opinion unless noted]

| # | Operation | Class | Needs | Runs where | Notes |
|---|---|---|---|---|---|
| 1 | Subject / background split (saliency, SAM masks, or a click) | U | A promptable segmenter | S, or user click | Decides who gets the halo, the heavy contour, the busy ornament |
| 2 | Leaf / flower / insect / animal region labels | U | Detector or VLM tags per mask | S | Needed for veins (leaf), wing patterns, and botanical simplification |
| 3 | Line-art redraw of a photo or colour illustration | I (or classic) | Informative-Drawings-type net (MIT, ONNX) or XDoG edges | S or B | [src https://huggingface.co/rocca/informative-drawings-line-art-onnx, licence MIT per summary] |
| 4 | Diffusion + lineart ControlNet restyle ("Art Nouveau line art") | I | SD 1.5 plus ControlNet 1.1 lineart (CreativeML OpenRAIL-M per [src https://huggingface.co/ControlNet-1-1-preview/control_v11p_sd15_lineart/raw/main/README.md]) | S, GPU preferred | Redraws the artist's line, outputs need our quality gate (AGENTS rule 9). Use as a **proposal generator**, not the core |
| 5 | Chain flow fitting: join walls through junctions into chains, refit each chain with curvature varying smoothly (clothoid-like or minimum-variation splines), tangent continuity at through-junctions | M | `chainWires` [code], `smoothPath` [code] | B | Fixes defect S-4 from `studio_style.md`: today walls are smoothed one by one with junction ends pinned [code `smooth.ts`] |
| 6 | Curvature vocabulary: snap sections to a few primitives (constant arc, spiral-in curl, S with one inflection, near-straight stem) and penalise stray inflections | M | Segment each chain by curvature sign | B | Gives the "designed" look vs the "smoothed" look. Hand-formed wire follows arcs well [opinion] |
| 7 | Connector stems / tendrils: link isolated motifs (leaf, flower, bird perch) to the nearest chain with an S-curve that meets it tangentially, curl free ends | G | Nearest-chain search, tangent estimate | B | Pure geometry; the signature move that makes a scene feel one organism. Adds ink under D15 |
| 8 | Leaf vein generator: from a leaf mask, draw midrib on the medial axis plus 3 to 6 side veins at a fixed angle; optional lobes | G | Mask (U) or the engine's own closed cell | B | Lalique and Grasset leaves. Veins must keep cell width above the minimum |
| 9 | Ornamental frame: rectangle, arch, oval or organic outline; inner and outer wire; corner tendrils; repeat motif along edge | G | Parametric curves, symmetric by construction | B | The frame is the one place symmetry is safe [opinion]. studio_style.md already has "border" in class G |
| 10 | Halo / aureole behind the subject: circle or arch, concentric rings, radial petal ring | G | Subject centroid and extent (U or a click) | B | Mucha device |
| 11 | Background pattern inside large empty cells: radial lines, scale arcs, flowing whiplash field, sparse Grasset leaf repeat | G | Largest-cell detection | B | Studio "background filler" generalised; seed stored |
| 12 | Lead weight: band cells along selected edges | G | Offset curve at a fixed gap | B | See 2.1 |
| 13 | Cell policy: convexity bias, "all lines end on lines", medium cell size | M | Tie-break in merge tree [code `sizeTree`] | B | Tiffany look; studio_style.md notes it changes slider ordering |
| 14 | Symmetry: mirror about an axis for frame and flower heads only | M/G | Axis | B | Never silently over the artist's drawing (studio_style.md) |
| 15 | Tangent-score, curvature-comb and wire-count statistics for the maker | M | `pathMetrics` [code] extended | B | For ranking and honest before/after numbers |

What the code gives us for free [code]: `chainWires` already finds chains through two-end junctions; `smoothPath` pins corners and can accept a corner angle, so Art Nouveau (few corners) is a high `corner_deg`. What is missing: chain-level refit, junction moves (S-7), wire-end curls.

### 2.1 Evoking weight with fixed-width wire

Our wire is a flat strip on edge, 0.28 x 1.0 mm in the 47 x 36 mm product [AGENTS/MANUFACTURING via studio_style.md]. DCT's wire at 305 mm is **unknown** (question 1). Whatever it is, its face is constant.

- **Tiffany heavy lead**: a band cell, i.e. two parallel wires with a narrow strip between them, filled black or dark. Gap above the assumed minimum cell width (1.1 mm in the card product; scale for DCT is unknown). A window with all lines as bands is mechanically a lot more wire: every line becomes two [calc]. Offer it only on **selected** edges (subject contour, trunks, frame), not all lines.
- **Mucha swelling contour**: a band cell of **variable** width (offset distance follows a profile along the contour: thin at limbs, wider at shadow side). Width floor = minimum cell width. Plain geometry (polygon offset with varying distance) [opinion].
- **Double wire** (two wires touching, or a small gap with no fill): cheaper than a band, gives a visibly heavier line; needs a bench trial [opinion].
- **Colour**: a dark enamel/sand/resin stripe only works inside a cell; so weight always means a band cell. Alternatively, dark fill in small narrow cells beside wires (a "shadow edge") [opinion].
- **Do not** promise a thin line next to a thick one by wire weight; say so in the maker's words ("Heavy lines are built as a dark strip between two wires").

## 3. A candidate family for one source

Each candidate: pipeline, knobs in maker words, what the maker still decides. All outputs are **ink masks**; the maker edits them with the existing editor (slider, tap a line, draw wire, merge, colour). Nothing is auto-applied.

### A. "Leaded window" (Tiffany)
- Pipeline: edge map or segmentation of the source (op 1/3), merge tree by size with convexity bias (op 13); cell sizes moved toward a medium target; every dangling wire either extended to a neighbour or deleted ("lines end on lines", extending the existing free-wire review [code]); straight or gently curved edges (higher `corner_deg`, less smoothing; sharp folds are fine, D30); heavy band on subject and trunk edges (op 12); frame band (op 9, plain).
- Knobs: **Piece size**; **Lead weight** (none / medium / heavy, on subject only or everywhere); **Straight or flowing**; **Frame** (none / plain band).
- Maker decides: which pieces share a colour (glass-like variation is fill, not wire), which edges are heavy, where a line ends.

### B. "Poster" (Mucha)
- Pipeline: subject mask (op 1); background simplified hard (big merge level) and filled with a pattern (op 11); halo behind the subject (op 10); subject contour as variable band (op 12); ornamental frame with tendril corners (op 9); flowing hair/fur lines via flow fit on the subject (ops 5, 6).
- Knobs: **Halo** (none, disc, arch, rings); **Frame style** (rectangle, arch, oval); **Frame busyness**; **Contour weight**; **Background pattern**.
- Maker decides: what the subject is (click it), halo centre and radius, which tendrils to keep.

### C. "Jewel" (Lalique)
- Pipeline: segment leaves, wings, petals (ops 1, 2); each becomes a fine-veined cell group (op 8); stems link motifs (op 7); background left open or one big cell; organic outline (not a rectangle) with a thin wire border; small cells allowed in leaves only. Plique-à-jour itself needs a backless build; see section 4.
- Knobs: **Vein detail**; **Openness** (how much background is cleared); **Stem curl**; **Border** (none / thin / organic).
- Maker decides: which motif to promote, where translucent colours go.

### D. "Whiplash botanical" (Grasset, curvilinear)
- Pipeline: take the engine's wires; join into chains and refit with curvature vocabulary (ops 5, 6); tendrils connect motifs and curl at free ends (op 7); cells allowed to be unequal; few corners; asymmetric.
- Knobs: **Flow** (strength 0 to 1, continuous, like the existing styling pass but chain-level); **Tendrils** (none / some / many); **Curl tightness**.
- Maker decides: which tendrils stay. This is the cheapest candidate and the one best showing "not just smoothing" once tendrils exist.

### E. "Geometric" (Glasgow / Secession), optional
- Pipeline: snap stems to vertical, near-straight; flower heads symmetric about the stem; stepped or rounded-square frame; large calm cells.
- Knobs: **Rigidity**; **Frame** (grid, stepped, none); **Repeat**.
- Cheap, mostly shares code with the Minimalist and any later Deco generator. Include as a contrast candidate [opinion].

Ranking for "most different from the source": B and C. Cheapest to build: D, then A.

## 4. Manufacturability

All limits for DCT are **unknown**; those from the card product (min cell width 1.1 mm, bend radius 0.8 mm, min cell area 3 mm2) are *assumed* there and would scale differently here. Do not reuse them as DCT numbers (question 1).

- **Long continuous curved wires**: a whiplash chain on a 305 mm piece can run 200 to 600 mm [calc, a vine across the width]. Flat wire on edge bends in-plane easily and follows arcs well; sharp folds are easy (D30), so curl tightness matters less than length handling [opinion/D30]. Real limits: stock wire length (splice where?), kinks when handling a long piece, and keeping the line aligned on stamp-and-place. Mark chain splice points on the guide, not as warnings (owner prefers quiet checks).
- **Frames at 305 mm**: perimeter about 1.2 m [calc]; the owner already opened a "frame-only tool" for outer, inner and window borders (project note, 2026-12-03); an ornamental frame is the natural thing to build with it. Wire needs splices. A symmetric frame should be generated, then drawn, not extracted from the source.
- **Enamel vs sand/resin**: vitreous enamel needs firing; flat copper of 305 mm needs a kiln of that size, counter-enamel to avoid warping, and care that large cells do not craze [recalled; verify]. Sand/resin tolerates large cells and heavy dark bands more easily, but dark band cells need minimum width in either medium [opinion]. Plique-à-jour (backless) is a specialist technique and is **not** a drop-in: on a copper ground the back stays; emulate with translucent colours over a light or foil ground, label it "jewel look", do not promise light through [opinion; technique per the Khalili summary].
- **Stained-glass-like cells**: cutting constraints of glass do not apply to filled cells (studio_style.md); what matters is how many cells there are. Heavy-lead everywhere doubles wire count [calc]; make it per-edge.
- **Checks**: frames, tendrils and bands raise nothing on their own; crossings stay a hard check, tight-curve checks stay quiet until asked (memory: owner feedback on warnings), and a tendril that would cross a wire is dropped silently from the candidate and counted ("3 tendrils skipped").

## 5. Prototype plan (not run)

Goal: from one **original** nature image, produce 4 candidate ink masks side by side, loadable by the repo's engine.

- **Test image** (rule 5: original only): generate procedurally in Python (PIL/OpenCV): a clearing with 3 birch trunks, a fern, 2 leaf sprays, a simple stag silhouette from Béziers, a bird on a branch, a sun. Add a flat-colour version (for segmentation) and an outline version (for the engine). Keep the generator script and image in scratch; commit later only if the owner asks. 1 to 2 min to write the shapes; <1 s to draw.
- **Environment**: this machine has 4 cores and no OpenCV [checked this session]. Install `opencv-python-headless`, `numpy`, `scipy`, `scikit-image`, `shapely`, `pillow`. Optional: `onnxruntime` (+ the Informative-Drawings ONNX, MIT per the HF card) and MobileSAM or SAM ViT-B for masks (licences and weights to verify at install; I did not check SAM here).
- **Shared steps**: flat-colour image -> k-means or SLIC regions (scikit-image, ~1 s at 1600 px) -> label map; optional SAM masks (about 10 to 30 s per image on CPU [recalled, unverified]).
- **Candidate masks, 1600 x 1600 px (0.19 mm/px for a 305 mm square [calc])**:
  1. Leaded window: regions -> merge small -> approximate polygons, convexity bias -> draw 2 px lines; band cells on subject and trunks by offsetting (shapely buffer); plain border band. ~5 s.
  2. Poster: subject mask (the stag, by colour or a click) -> big merge on the rest -> halo circle with rings and radial petals behind the head -> variable-width contour (buffer with distance modulated by a smooth noise profile) -> arch frame with corner tendrils. ~5 s.
  3. Jewel: leaf regions -> medial axis (scikit-image `medial_axis`) -> midrib and side veins at 35 degrees -> stems by S-curve connectors -> organic border. ~5 s.
  4. Whiplash botanical: engine-style skeleton of outlines -> chain walls -> refit each chain with a curvature-limited smoother (spline with penalised curvature derivative) -> tendrils from free ends and between nearest chains. ~10 s.
- **Reading by the engine**: PNGs become ink via `ingest.ts`. Constraint found in code: `WINDOW_MM = [47, 36]` is a constant [code `outline.ts` line 10]; DCT needs the window size as a parameter. For the prototype, run the engine on the masks in node with a scaled `mm_per_px`, or use `engine/pcengine/outline.py` as the reference reader [AGENTS.md].
- **Output**: one contact sheet (4 ink masks + the design previews) plus a table of statistics: wire count, total wire length, chain count, corner count per 100 mm, curvature-sign changes per metre, tangent-score at junctions.
- **Run time expected**: about 30 s for all four without models; add ~1 min with SAM and Informative Drawings on 4 cores [opinion/recalled].
- **Diffusion check (separate, optional, later)**: SD 1.5 + lineart ControlNet on CPU takes several minutes per 512 px image [recalled]; useful only to judge how far the owner can go with a proposal that is redrawn, not to ship. Run only on a GPU server.
- **Success test**: show the four masks to the owner without labels; if they are read as four different pictures, not four smoothings, the family works.

## 6. Risks

- **Looks "decorated, not designed"**: generated tendrils and frames can look like clip art. Mitigation: tendrils attach tangentially and end in curls; a human removes any [opinion].
- **Over-claiming the style**: report statistics ("chains 41 to 17, tangent mismatch 24 to 6 degrees"), never "80 % Art Nouveau" (STUDIO_PROPOSAL section 6).
- **Licences**: ControlNet lineart checkpoint is OpenRAIL-M (source above), Informative-Drawings MIT (source above), SAM and Grasset/Mucha reference art not checked; original art only in the repo; the owner's own images stay out of third-party services unless allowed (question 6).
- **Fidelity**: poster and jewel candidates drop or rewrite parts of the source; the owner should see a "kept / dropped / added" overlay on request, not by default.

## Top recommendations

1. Build **chain-level flow refit plus tendrils** (ops 5 to 7) first. It is browser geometry, reuses `chainWires` and `smoothPath`, and is what makes Art Nouveau read as more than smoothing.
2. Add **band-cell "lead weight" on selected edges** (op 12) as a general tool; it serves Tiffany, Mucha and the cartoon style, and should get a bench trial before any default.
3. Ship **frame and halo generators** (ops 9, 10) as stored-result ops, tied to the frame-only tool for 305 mm.
4. Treat **scene understanding (SAM-class segmentation)** as the enabling step for poster and jewel candidates; diffusion restyle as an optional proposer, last.
5. Run the section 5 prototype on a procedural original image and show the owner four unlabeled masks.

## Questions for the owner

1. DCT wire: width, height, stock length, and minimum cell width and bend radius at 305 mm? (None of the card-product numbers are known to transfer.)
2. Is a band cell (dark strip between two wires) acceptable for heavy lines, and is a double wire worth a bench trial?
3. Fill medium for the flagship: vitreous enamel, sand or resin? (Decides plique-à-jour emulation and large dark cells.)
4. How big can an ornamental frame be as a share of the 305 mm piece, and may it be generated rather than drawn from the source?
5. Which of the four candidates (A to D) do you want first; is E (geometric) worth including?
6. May source images go to a server model for segmentation? Any images that must stay local?
