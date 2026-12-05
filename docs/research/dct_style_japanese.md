# DCT style investigation 2: Japanese-inspired

Research and design only; no code changed. Written 2026-12-05.

Label key: **[src URL]** read in a web search result this session (summaries, not full pages);
**[code]** read in this repository; **[recalled]** general knowledge, not re-verified;
**[calc]** arithmetic; **[opinion]** my judgement. Baseline: `studio_style.md` section 2.1 reduced
this style to "high detail slider, long chains, no gradient". That is a smoothing preset. This
report treats the style as a set of composition and drawing decisions.

## 0. Summary

1. "Japanese-inspired" is not one look. At least four traditions pull in different directions:
   dense fine-wire pictorial work (Yasuyuki), wireless painterly work (Sosuke), woodblock contour
   with flat colour (ukiyo-e), decorative stylisation on a plain ground (rinpa), and brush economy
   (sumi-e). They are decisions about *what to leave out and where to put things*, not a curve type.
2. Most of what makes the look is **upstream of the wire**: scene understanding (what is the
   subject), composition (off-centre, cropped, empty ground), and *omission*. Smoothing contributes
   little [opinion].
3. Four candidates for one source are feasible (section 4). Two are pure design-graph operations
   plus a subject mask; two need either a line-art model or a motif generator.
4. Gradients (musen, bokashi) cannot be wire. They are a fill-medium question. In enamel they can be
   approximated; in sand or resin only by a few stepped bands (section 5).
5. Label the style "Japanese-inspired" and describe each candidate by its design principle. Do not
   reproduce a named artist's composition or any real crest; motifs are original geometry.

## 1. What the style is, applied to nature scenes

### 1.1 Traditions (and what each contributes)

| Tradition | Design principle usable here | Source |
|---|---|---|
| Yusen-shippo, Namikawa Yasuyuki (1845-1927) | Wire used for detailed pictures and patterns; large flawless single-colour fields, including black ground | Described as a master of wire work, large areas of flawless opaque enamel in one colour [src https://en.wikipedia.org/wiki/Namikawa_Yasuyuki, https://collections.lacma.org/object/208608]; black grounds [recalled] |
| Musen-shippo, Namikawa Sosuke | Wire outlines removed before the final stage, giving blended colour like painting; Sosuke developed it from earlier limited-wire work | [src https://collections.vam.ac.uk/item/O1267064, https://en.wikipedia.org/wiki/Namikawa_S%C5%8Dsuke]; accounts of the mechanism conflict (see `studio_style.md`) |
| Meiji birds-and-flowers subjects | Detailed flora and fauna on plain ground; reed-and-goose is a documented subject (a Sosuke "reeds and geese" dish exists in the Kyoto museum) | [src https://artsandculture.google.com/asset/KwHS6T_q0s386Q] |
| Ukiyo-e | Bold continuous contour, flat colour areas, bokashi gradation for sky and water, stylised water (waves as repeating curls), rain as parallel strokes, clouds as bands with scalloped edges | bokashi: [src https://projects.mcah.columbia.edu/jaanus/node/5065, https://en.wikipedia.com/wiki/Bokashi_(printing)]; motif forms [recalled] |
| Rinpa | Decorative stylisation of plants into near-pattern shapes, gold or empty ground, pooled colour (tarashikomi: wet colour dropped into a still-wet area) | [recalled]; no source read this session |
| Sumi-e | Economy of stroke, asymmetry, ma (deliberate empty space), the subject suggested by a few lines | [recalled] |
| Kamon | Geometric emblems, circle-bound, symmetric, built from few arcs | [recalled]; use as inspiration for a *generator*, never copy real crests |

Respect note [opinion]: these are living craft and art traditions. The engine should name its
candidates by principle ("Dense wire", "Contour and pattern", "Sparse and open"), keep artist
names in the explanatory text only, and avoid stock devices (red sun, torii, wave-over-Fuji
silhouettes, "Japanese" lettering) unless the maker supplies them.

### 1.2 One scene, three readings: heron in reeds

Source: a grey heron standing in shallow water, reeds behind, a few ripples.

| | A. Yusen-like (dense) | B. Ukiyo-e-like (contour + pattern) | C. Rinpa-like (decorative, empty ground) |
|---|---|---|---|
| Ground | One flat dark or solid field around the subject | Water filled with a repeating wave motif, sky a flat band | Almost all one colour; no horizon |
| Heron | Feather groups drawn as many small cells; leg and beak sharp | One bold closed contour, few interior lines (wing, eye) | Simplified silhouette, a few decorative feather curls |
| Reeds | Each blade drawn, with leaf veins | Blades as long parallel contours, grouped | Three or four stems, curved into a rhythm, off-centre |
| Wire count | High (hundreds) | Medium, concentrated in water pattern | Low |
| Where the work is | Detail and fine curves | The motif generator | Composition and omission |
| Colour carrying the look | Many small tones, one big field | Flat areas, band gradation | Ground colour and a few accents |

## 2. Decomposition into operations

Classes: **S** needs scene understanding, **G** needs generative imagery, **P** pattern generator,
**D** pure geometry on the design graph / ink [all opinion unless marked].

| # | Operation | Class | Notes |
|---|---|---|---|
| 1 | Subject mask (heron vs reeds vs water vs sky) | S | Promptable segmentation (SAM-family) plus a detector or VLM naming regions; runs once per source |
| 2 | Importance map per region (hero, supporting, ground) | S | From the mask plus a VLM question "what is the focal subject?"; maker can repaint it |
| 3 | Region-specific detail level | D | Today one global slider [code `levelStops`, `assignLevels`]. Needs a per-region level: the same merge tree, different threshold per region. Feasible: levels are per wall, so a wall's level is compared with the threshold of the region it lies in |
| 4 | Omission: drop walls and free strokes below a salience score | D | Reuses `set_wall wire:false`; salience = length, importance, contrast. Pure data |
| 5 | Long continuous curves (chain through junctions, tangent-continuous) | D | Needs the S-4 fix from `studio_style.md`: smoothing is per wall with junction ends pinned [code] |
| 6 | Curve vocabulary: fit arcs and clothoid-like spirals instead of polylines | D | Wire is fixed-width, so "tapered brush" cannot be drawn, but a long gently varying curvature *reads* as brush-like [opinion] |
| 7 | Asymmetric composition: shift, rescale, crop the subject on the 47 x 36 mm window (or the 305 mm flagship) | D | A transform of the ink plus crop; the existing crop step [code `crop.ts`] covers the crop half; the "place subject on a third" rule needs the mask |
| 8 | Negative space: clear a region of all wire, hold one colour | D | One merge op over a region mask; result is a large cell. Check the large-cell filling rule (open question in `studio_style.md`) |
| 9 | Line-art restyle via diffusion + ControlNet, then read by our engine | G | Outputs a new ink mask; heavy; redraws the artist's line (see sibling "AI proposes" framing) |
| 10 | Contour extraction for bold single outline | D / S | Subject mask boundary offset becomes one closed wire; interior suppressed by op 4 |
| 11 | Wave motif generator (seigaiha-like scallops or curling swells) | P | Fills a region mask with repeating arcs, clipped at the region edge; paints into the ink |
| 12 | Cloud-band generator (stylised scalloped bands) | P | Same engine as 11, different tile |
| 13 | Rain / parallel stroke field | P | Parallel curved strokes, spacing set by maker; mostly free strokes (see 6.2) |
| 14 | Circle-bound emblem frame | P | An optional ring plus arcs, geometry only |
| 15 | Line-weight suggestion | D / P | See 2.1 |
| 16 | Gradient suggestion for fill | S + plan | See section 5; produces a colour plan, not wire |

### 2.1 Suggesting line weight with fixed-width wire [opinion]

Brush and woodblock outlines vary in weight; wire cannot. Options, ranked by plausibility:
1. **Density, not width.** More wires closer together reads as darker or heavier (hatch fields,
   feather lines). Free strokes that stand alone are limited by the stand-up rule (sagitta 0.5 mm)
   [code `STAND_SAGITTA_MM`], so density is better done with closed thin cells.
2. **Double wire.** Two parallel wires 1.1 mm or more apart with an enamel-filled band between make
   a bold contour (the "band cell" in `STUDIO_PROPOSAL.md` section 6). Needs a bench trial; do not
   claim it works.
3. **Colour.** A dark-filled narrow band cell looks like a heavy outline regardless of wire.
4. **Wire ends.** A contour that stops while the cell colour continues suggests a lifted brush
   [opinion]; the engine already allows wires that end (free strokes).

## 3. Reading the ink: what the engine does with each output

All candidates end as an **ink mask** (the source of truth, rule 10) plus ops. Class D operations
run on the derived design in the browser; S and G results are delivered as a new ink mask or a
region mask; P results paint into the ink as one undoable op that stores the result (the
proposal's "store the result" rule for class G).

## 4. Candidate family for one source (heron in reeds)

Each candidate has knobs in maker words and says what the maker still decides.

### J1. "Fine and full" (yusen-like, dense) [pipeline: S + D]
- Pipeline: line-art extraction (classical edges, or a line-art model if the source is a
  photograph); subject mask; ground cell merged to one large flat cell; subject detail slider
  *lower* than default (more cells); chains smoothed with corner preservation.
- Knobs: "Detail of the bird" (slider), "Ground: plain / pattern-free", "How crisp the corners",
  "Leave out tiny specks".
- Maker decides: which cells are too small to fill (the editor already warns); colour per cell.
- Cost: highest wire count; see section 6.

### J2. "Bold contour and pattern" (ukiyo-e-like) [pipeline: S + D + P]
- Pipeline: subject mask -> one closed bold contour; interior reduced to a few key lines by
  salience; water region filled by wave motif generator; sky as a flat band, optionally banded to
  suggest bokashi.
- Knobs: "How much inside the bird", "Wave size", "Wave style: scallop / curl", "Sky bands: 0 to 3".
- Maker decides: wave region boundary, whether the band outline is double wire, colours.

### J3. "Sparse and open" (rinpa / sumi-e-like) [pipeline: S + D]
- Pipeline: importance map; omit everything under the salience threshold; move and crop the
  subject off-centre (rule of thirds, one margin larger); stems chained into long curves; ground
  one colour.
- Knobs: "How much to leave out", "Where the subject sits" (drag), "Empty space amount",
  "Long curves vs. true to source".
- Maker decides: what must stay (protect marks), the ground colour.
- Wire count: lowest. This is also the safest first candidate to build, and the same pipeline as
  the Minimalist sibling. Distinguish it by composition and rhythm, not by wire count alone.

### J4. "Mon-frame" (kamon-like emblem) [pipeline: S + P + D]
- Pipeline: subject silhouette placed inside a circle or a rounded-square frame; a few
  generated arcs; strict symmetry optional.
- Knobs: "Frame: ring / double ring / none", "Silhouette simplicity", "Symmetry on/off".
- Maker decides: the frame size; whether to alter the subject for symmetry (asks first, as
  `studio_style.md` question 3).
- Fit: good for logos and small cards; weak for the 305 mm vignette unless used as a corner mark.

### J5 (optional, stretch). "Restyled by model" [pipeline: G]
- Diffusion + ControlNet re-draws the scene as ink-wash or woodblock-like line art; our engine
  reads the output. High variance, licence and provenance need a decision; see section 7.

## 5. Gradients and fill media [opinion unless stated]

- **Wire cannot grade.** Musen reached blended colour by removing wire [src
  https://collections.vam.ac.uk/item/O1267064]. In this product walls are permanent; the closest
  op is a *no-wire wall between near-equal colours* (`set_wall wire:false`) [code].
- **Vitreous enamel**: adjacent colours can be fired to blend at a boundary; a two-colour cell
  could carry a gradient if the maker paints it. The editor has flat tints only [code]; a
  gradient needs a colour plan feature (Q2 in `DECISIONS.md`).
- **Sand / resin**: grades poorly. Approximate with 3 or 4 stepped bands, each a cell. The engine
  can suggest this: split a sky cell into N horizontal bands separated by a *low-key* wire, or
  shade by distinct sand batches. This adds wire; offer as "stepped sky (N bands)", not as
  "gradient".
- The system should output a **gradient hint** (direction, endpoints, two colours) as an
  annotation on a cell, not a rendered gradient, until the owner confirms a medium.

## 6. Manufacturability

### 6.1 Dense vs sparse
- Dense (J1) maximises hours and small-cell risk: every cell must meet the assumed minimum area
  (3 mm2) and width (1.1 mm) [code `outline.ts`]. At the flagship 305 x 305 mm, 3 mm2 is a tiny
  cell [calc: that is 0.003 percent of the area], so dense work is physically possible but long.
  Hand-time is unmeasured; do not quote hours.
- Sparse (J3) moves the burden to **large cells**: large single-colour fields need the owner's
  answer on whether big enamel or resin cells need support (open question in `studio_style.md`).

### 6.2 Motif generators and wire counts [calc, opinion]
- A seigaiha-like scalloped field with arc radius R in a region of area A has about
  A / (pi R^2 / 2) arcs, roughly 0.64 A / R^2 [calc, my approximation]. Example: a 100 x 60 mm
  water band, R = 5 mm gives roughly 240 arcs; R = 10 mm gives about 60. Arc wires interlock at
  the same points, so chains are 5 to 15 arcs long, not 240 separate wires.
- Two constraints bite: scallop cells have a width shrinking toward their tips; the minimum cell
  width 1.1 mm [code] means R below about 3 mm fails. The generator must clip scallop count by
  that rule, using the existing review.
- Rain strokes: free strokes that must stand (sagitta >= 0.5 mm) [code]; long gently curved
  strokes pass, short straight ones do not. Prefer closed thin cells.
- Cloud bands: few large scalloped edges, low wire count, big cells.

### 6.3 Enamel vs sand/resin [opinion]
- Enamel: fine cells are possible, black ground is viable, fill gradients possible.
- Sand/resin: sparse designs with large cells are the natural fit; dense J1 gives many tiny
  sand pockets and is slower to fill.

## 7. Prototype plan (not run)

Test image: original, generated procedurally or drawn by the owner: a heron-like bird
silhouette with reeds and ripples (rule 5: no third-party art). Put at
`/tmp/claude-0/s/847422254891/scratchpad/dct/style_japanese/` first.

Steps (CPU, Python):
1. Ink extraction: OpenCV adaptive threshold and thinning (`skimage.morphology.skeletonize`);
   output 1-bit ink mask at 0.05 mm/px.
2. Subject mask: either MobileSAM / SAM-family with a box prompt (CPU about 1 to 5 s per image
   at 1024 px [recalled]) or, for the first pass, a hand-painted mask. Detector for "bird" via
   a small YOLO or OWL-ViT type model [recalled]; VLM captioning optional.
3. Importance map = hero mask blurred plus edge strength.
4. Candidate J1: ink as-is, subject at detail level 0.4 mm2 (the editor default
   `DEFAULT_CELL_MM2`) [code], ground merged.
5. Candidate J3: salience filter (path length x importance), remove free strokes below a length,
   re-place the subject off-centre by an affine transform, long-curve smoothing via the repo's
   `smoothPath` run offline in node.
6. Candidate J2: subject outline = mask contour offset; wave motif = parametric scallop tiling
   clipped to the water mask (numpy + `cv2.arcLength`/`polylines`); paint at wire width.
7. Candidate J4: circle + subject silhouette + two arcs.
8. Output: four ink PNGs and a contact sheet; load each in the repo's engine under node
   (`interpretOutline`) to report wire count, total length, small-cell warnings per candidate
   [code].

Libraries: numpy, opencv-python, scikit-image, shapely, onnxruntime (for SAM/detector ONNX),
Pillow. Models: MobileSAM or SAM2-tiny, a small detector. Expected run time on this 4-core
machine: under 30 s per image excluding model download; models about 40 to 150 MB [recalled].
No GPU needed unless J5 is attempted; diffusion on CPU is minutes per image [recalled] and out
of scope for the first experiment.

Success measure (matches the owner's "fewer edits from very close to ready"): wire count and
small-cell count per candidate, and a look at the previews (rule 8).

## 8. Risks

| Risk | Mitigation |
|---|---|
| Pastiche, appropriation | Name by principle; original motifs only; no real crests |
| Segmentation fails on thin reeds | Maker repaints the mask; reeds also found by line extraction, not mask |
| Motif generator makes cells below minimum | Clip by review rules before painting |
| Gradient claims without medium | Annotation only until Q2 answered |
| Compositional move changes the artist's drawing | Always a candidate, never automatic; "as drawn" candidate kept first |

## Top recommendations

1. Build the **composition and omission** layer first (importance map, per-region detail, salience
   omission, off-centre placement). It makes J3 and J1 genuinely different from each other and
   from smoothing; it is shared with the Minimalist investigation.
2. Add **per-region detail thresholds** and the **tangent-continuous chains** fix; both are
   deterministic and browser-friendly.
3. Make **one motif generator** (scallop wave) as a class-G op that stores its result; test it
   against the minimum-cell rule before anything else.
4. Treat gradients as a **colour-plan annotation**, not wire. Offer "stepped bands" for sand
   and resin.
5. Defer diffusion restyle (J5) until after the CPU prototype shows what the classical
   candidates cannot do.

## Questions for the owner

1. Which medium is the flagship: vitreous enamel (gradients and black ground possible) or sand
   and resin (sparse and stepped)?
2. Are large single-colour cells acceptable at 305 mm, and is there a maximum cell size?
3. May the engine move or crop the subject (off-centre placement), or only ever mark a
   suggestion?
4. Is a double-wire or filled band outline worth a bench trial for the bold contour?
5. Should motifs (wave, cloud, rain) be original geometry drawn for DCT, and who draws the
   first set?
6. Does the maker want candidate names to mention the artistic tradition (Yasuyuki, ukiyo-e) or
   only plain design principles?
7. Is a server-side segmentation or diffusion model acceptable for the first prototype?
