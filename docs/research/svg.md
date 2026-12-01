> Raw report from a sub-agent, 2026-12. Source material; `docs/ROADMAP.md` and `docs/DECISIONS.md` win where they differ.

# SVG as a primary input for PokeCloisonne V2

Research and scratch spike. Nothing under /home/user/pokecloisonne_v2 was modified (engine sources were imported read-only through esbuild bundles).
Scratch work: <scratch>/svg/ (scripts and test SVGs listed at the end).

## 0. Bottom line

1. Precision is not the problem. On a stroke-based drawing the existing raster engine puts its walls on average 0.016 mm from the true vector centre line at 20 px/mm and 0.013 mm at 40 px/mm. Away from junctions the maximum is 0.044 mm at 20 px/mm and 0.037 mm at 40. At a wall's last 0.6 mm (junction ends) it reaches 0.12 mm at both resolutions, so more pixels do not help there. Resolution is not what limits accuracy.
2. The one place direct vector geometry measurably wins is sharp tips and corners. On a 5-point star (0.4 mm line) the raster wall stops about 0.33 mm short of each outer tip at 20 px/mm and about 0.29 mm at 40 px/mm. That is resolution-independent, so option A cannot fix it and option B can. It is the only measured accuracy gain, and it is small in physical terms.
3. The bigger wins from SVG input are not geometric. They are (a) knowing what kind of file this is and telling the maker, (b) cleaning the file before rasterising (text and watermarks, hidden layers, embedded rasters, missing width/height), and (c) the fact that the browser rasteriser already resolves everything a naive vector reader would get wrong (CSS, transforms, clip paths, white cover shapes, stroke widths, `<use>`).
4. Recommendation: do option A plus a DOM-level triage and clean-up now (a day or two). Build option B only if the owner's real files show one of the specific defects listed in section 5. Do not do option C (full vector arrangement). It re-implements what the raster path gives for free (gap tolerance equal to line width, painter's-order visibility) and I could not make it robust in a small spike (section 2C).

## 1. What do such SVGs contain?

### Network
Outbound web access works (npm registry, web search). Web search for typical colouring-page SVGs returned only spam mirrors and generic clipart pages, and I did not download copyrighted card art or spam-site files. So the file-kind analysis below is reasoned from how the tools emit SVG, plus the potrace documentation and a real potrace run (below), not from sampling real downloads. The first request to the owner is therefore for sample files (section 5).

### Reasoned from the tools
- **potrace (and the pure-Python `potracer` port I used, which implements the same algorithm):** SVG output is filled paths, `fill="black"` plus `fill-rule`, no stroke. All the ink is one or a few paths with many subpaths: the outer boundary of each connected ink region and one subpath per hole. Result: 8 subpaths for my 5-cell drawing. The paths are the outlines of the ink, not centre lines.
- **Inkscape Trace Bitmap:** the same thing. Filled paths, `style="fill:#000000;stroke:none"`, typically relative commands (`m ... c ... z m ...`), often a `transform="translate(...)"` on the group or layer, and `inkscape:`/`sodipodi:` attributes.
- **Illustrator Image Trace:** filled compound paths. Illustrator's native line work, if not expanded, is stroke-based and uses CSS classes in a `<style>` block (`.st0{fill:none;stroke:#000;stroke-miterlimit:10}`), with `<g id="Layer_1">` wrappers. A designer who clicked "Expand" gets fill-based.
- **Hand-drawn vector line art, icon-style drawings:** stroke-based, `fill="none"` and a `stroke-width`. Often with `stroke-linecap="round"`.
- Colouring-page SVGs sold or shared online are overwhelmingly fill-based traces of a raster original (my inference, not verified). So the owner's "very high-quality outline versions" are most likely (b), with all the consequences in 2D below.
- **Raster in a wrapper:** `<image href="data:image/png;base64,...">` inside an `<svg>`. Common when someone exports "as SVG" from a raster tool. Not vector; the quality is that of the embedded bitmap.
- Other junk: `<text>` watermarks or credits, hidden layers (`display:none`, `visibility:hidden`, `opacity:0`), duplicate paths (a path drawn twice), tiny specks, white-filled background or cover shapes, clip paths.
- Size handling: an SVG with a `viewBox` and no `width`/`height` is common. Chromium reports the natural size of my viewBox-only files as 196x150 and 193x150, i.e. the aspect ratio is right but the size is a default. The app already works around this with a regex on the viewBox. Firefox and Safari behave less predictably for such files in `drawImage`, so setting explicit `width`/`height` on a sanitised copy is safer.

### Cheap in-browser classifier (built and tested)
`classify.js` runs in the page. Steps: parse with `DOMParser` (`image/svg+xml`), strip `<script>`, `<foreignObject>` and `on*` attributes, import the DOM into a hidden off-screen host (needed so `getComputedStyle` resolves CSS classes and so `getTotalLength`/`getScreenCTM` work), normalise the root so root user space equals viewBox space, then walk geometry elements (`path line polyline polygon rect circle ellipse`), skipping `defs/clipPath/mask/symbol/marker/pattern`.

It records: counts per tag, number of `<image>` elements (embedded or linked), `<text>` count, transforms, clip/mask uses, hidden elements (own and inherited `display:none`, `visibility:hidden`, `opacity:0`), duplicate elements (same geometry and same CTM), tiny elements (under 0.3 % of the drawing width), white-filled elements, distinct fill colours, stroke widths (as a fraction of drawing width), and node count.
For fills it computes the evenodd area and perimeter and from them `2A/P`, the width of a line-shaped fill. That one number separates fill-based line art from fill-based solid shapes.

Decision rule (results on the test files):

| File | Verdict | Evidence |
|---|---|---|
| stroke.svg | stroke-based | 5 dark stroked elements, median stroke 1.06 % of width (= 0.5 mm in a 47 mm window) |
| fill_potrace.svg (real potrace output) | fill-based-lines | 1 dark filled path, `2A/P` = 1.07 % of width (= 0.50 mm, matches the true 0.5 mm line) |
| stroke_viewbox_group.svg (viewBox only, group scale 10, CSS class, hidden group, text) | stroke-based | 5 strokes, 2 hidden, 1 text, 2 transforms, css yes |
| stroke_offset_transform.svg (matrix(10 0 0 10 70 180), viewBox 60 170 490 380) | stroke-based | correct despite the offset origin |
| raster_wrapper.svg | raster-in-wrapper | 1 embedded image, no geometry |
| junk.svg | stroke-based | hidden 2, dup 1, tiny 1, whiteCover 1, text 1, clip 1; the clipPath rect is not counted as artwork |
| colour_art.svg | colour-artwork | 3 coloured fills, 1 stroke |
| mixed.svg | mixed | black filled frame plus a stroked line |

A relative-command check (`m 5,5 h 10 v 10 h -10 z m 2,2 ...` inside a `translate(3,4)` group) gave subpath starts (8,9) and (10,11) and net area 63.99 against 64 expected, so Inkscape-style relative `m` after `z`, evenodd holes and transforms are handled.

Cost: 60 to 160 ms for these tiny files. A finding that matters for real files: calling `getPointAtLength` repeatedly on one long multi-subpath path is very slow in Chromium (4.7 s for 8,600 points on the 8-subpath potrace path). Splitting the path into one temporary element per subpath brought the same file down to about 150 ms. For a big file (hundreds of thousands of nodes) do not flatten at all in the classifier; use the DOM counts plus a low-resolution render.

### What the app should say for each kind (maker's language, quiet until it matters)
The owner's feedback was to keep warnings quiet and to name things for the maker, not for the file format. So: no always-on badges. One calm line under the preview, and a message only when something will change the result.
- stroke-based or fill-based line art: say nothing beyond today's "Vector outline: resolution is not a concern." Optionally "Line art, clean." One line, no icon.
- fill-based solid shapes (thick black areas): the engine already hollows solid shapes into cells; a note "Solid black areas become their own pieces" is enough, and only if there are some.
- text found: "This file has lettering in it (a watermark or caption). It was left out." Offer to keep it.
- hidden layers, duplicates, specks: silent clean-up, no message.
- raster in a wrapper: "This SVG just holds a picture, so it is only as sharp as that picture (NNN px wide)." Then route into the existing pixel-width gate using the embedded image's own size.
- colour artwork: the existing "colour or shaded artwork" message, plus (phase 3 idea) the offer to use the boundaries between colours as wires.
- invalid or empty: "This SVG has no drawing in it that I can read. Export it as PNG and try that."

## 2. Options

### Measured engine cost for option A
`interpretOutline` run in node (single thread, Node 22), synthetic 9 x 7 wavy grid, 56 cells, 178 to 180 walls, plus 12 free strokes. Median of 4 runs after one warm-up.

| Working size | px/mm | interpretOutline | autosave JSON (run-length ink) | label map |
|---|---|---|---|---|
| 940 x 720 (today) | 20 | 177 ms (147 to 254) | 41 KB | 2.7 MB |
| 1410 x 1080 | 30 | 393 ms | 68 KB | 6.1 MB |
| 1880 x 1440 | 40 | 650 ms | 92 KB | 10.8 MB |

Every added stroke re-runs `interpretOutline` (session.ts `derive`), so a stroke edit costs 0.18 s today, 0.4 s at 30 px/mm and 0.65 s at 40 px/mm. The `deserialize` cap (`width * height <= 4e6`) allows all three. Phones will be slower than this machine. Real browsers add the canvas read-back and `inkFromRGBA`, not measured separately here.

### A. Keep rasterising, render vectors at a higher working resolution
- Gains: accuracy per measurements below is already enough at 20 px/mm. Higher resolution gives nothing measurable on mean error (0.016 to 0.013 mm) and nothing on the junction-end maximum (0.12 mm).
- Cost: 2x to 3.7x slower on every edit; 4x the memory; project files 2x to 2.2x bigger. All changes touch WORK in main.ts and `mm_per_px` assumptions in the tests.
- Risk: low technically, but it buys nothing. Not recommended as a general change. A narrower version is worth keeping in mind: choose the working resolution adaptively only for hairline art (see thin-line table: 1.2 px lines still gave 5 cells, so even that is not needed).

Thin-line check (stroke width swept, same drawing, `inkFromRGBA` as in the app, 5 cells expected):

| Stroke width | line px @20 | cells | mean err @20 | max err @20 | cells @40 | mean err @40 |
|---|---|---|---|---|---|---|
| 0.5 mm | 10 | 5 | 0.016 | 0.124 | 5 | 0.013 |
| 0.3 mm | 6 | 5 | 0.016 | 0.094 | 5 | 0.012 |
| 0.15 mm | 3 | 5 | 0.013 | 0.064 | 5 | 0.012 |
| 0.1 mm | 2 | 5 | 0.013 | 0.064 | 5 | 0.012 |
| 0.06 mm | 1.2 | 5 | 0.016 | 0.076 | 5 | 0.011 |

Hairlines are handled; the junction-end maximum even shrinks with line width.

Crop check: cropping to a quarter of the width (12 mm of 47) and comparing the current path (render whole SVG to a 2400 px canvas, then crop and resample) with drawing the SVG directly at the working size gave eye-ring errors of 0.006 and 0.008 mm. No real difference at that crop. The current approach under-samples only when the crop is below about 0.39 of the SVG width (fewer than 940 source pixels across the crop: 940 / 2400 = 0.39). Rendering the crop directly from the SVG fixes that in a few lines of main.ts (keep the decoded `img`, pass the source rectangle in natural units). Cheap insurance, not an accuracy win at normal crops.

Gap tolerance is a property of the raster path and worth keeping: wing ends stopped short of the body centre line (0.5 mm lines):

| Gap to centre line | Cells (5 = closed) | gaps.ts suggestion |
|---|---|---|
| 0 to 0.45 mm | 5 | none needed |
| 0.6 mm | 4 (leaked) | bridge of 0.50 mm |
| 1.0 mm | 4 | bridges of 0.80 and 0.98 mm |

The raster path closes any gap smaller than about the line width by itself and the existing gap suggestions handle the rest.

### B. Hybrid: raster for topology, vector for wall geometry
Idea: run today's pipeline unchanged to get cells, junctions and levels. For each traced wall, find the matching vector stretch and replace the wall's points: stroke-based, the path itself; fill-based, the midline between the two outline edges. Flattening uses `getTotalLength`/`getPointAtLength` with the CTM, so curves are exact in any transform.

What I measured:
- Flattening honours transforms. All three stroke files, including `viewBox`-only with a group `scale(10)` and the `matrix(10 0 0 10 70 180)` with offset viewBox, flatten to the same 705/676 points within 0.0000 mm of the reference flattening after undoing the known transform. (The reference is itself a flattening at 0.005 mm; chord error at the 0.19 mm step used here is under 0.001 mm on this drawing.)
- Stroke width read back from computed style in drawing-width units: 0.5 mm in all three files (0.48 for the offset file because its viewBox is 490 wide, not 470, which just shows mm depends on the crop).
- Raster wall error (distance of every engine wall point to the true centre line; stroke-based file, and the potrace fill-based file), px/mm 20 / 30 / 40:

| File | mean | p99 | max (all) | max away from junction ends |
|---|---|---|---|---|
| stroke @20 | 0.016 | 0.053 | 0.124 | 0.044 |
| stroke @30 | 0.014 | 0.049 | 0.110 | 0.042 |
| stroke @40 | 0.013 | 0.044 | 0.116 | 0.037 |
| fill (potrace) @20 | 0.016 | 0.052 | 0.121 | 0.050 |
| fill (potrace) @30 | 0.016 | 0.054 | 0.110 | 0.057 |
| fill (potrace) @40 | 0.014 | 0.051 | 0.118 | 0.037 |

  The free mouth stroke: mean 0.019/0.014/0.014 mm, max 0.029/0.022/0.022 mm. Reverse direction (true line to nearest wall): mean about 0.02 mm, max 0.13 mm at all resolutions, so nothing was dropped.
- Where it is not good enough, sharp tips. 5-point star, 0.4 mm miter line, polygon centre line as truth: outer tips cut 0.33 to 0.35 mm at 20 px/mm and 0.27 to 0.31 mm at 40 px/mm; inner corners off by 0.07 to 0.17 mm. I did not separate the lattice trace from `smoothPath`/Chaikin as the cause. Whatever the cause, resolution does not cure it.
- Fill-based midline potential: every flattened potrace outline point lies 0.250 mm (+/- 0.006 mm max) from the true centre line, so pairing the two edges of a fill-based stroke would recover the centre line to about 0.01 mm. I did not build the pairing (needs a medial axis at junctions and caps, where the two edges are not parallel).
- Gain: sharp corners, exact curve shape, 0.02 mm instead of 0.05 mm worst-case along a wall. Cost: matching code, about 300 to 600 lines plus tests. Risks: wall endpoints must stay on the junctions the raster found or walls will cross or leave gaps (re-run `findCrossings`, revert any wall that fails); walls the user drew by hand stay raster; fill-based needs a midline, which is the hard part; wall ids and `wallAt` hit tests are by location so they survive; the label map would no longer match the new wall geometry exactly (cell areas and `cellAt` stay raster-based, which is fine).

### C. Full vector ingestion (flatten, planar arrangement, faces as cells)
Libraries (bundle sizes measured with esbuild, minified, browser platform; "gz" is gzip):

| Library | Licence | Min / gz | What it does here |
|---|---|---|---|
| paper.js 0.17 | MIT | 356 KB / 126 KB (full build; paper-core is smaller, not measured) | Path/CompoundPath boolean ops, `path.getIntersections()`, `resolveCrossings()`; no polygonizer |
| @flatten-js/core 1.6 | MIT | 92 KB / 24 KB | Planar set, arrangement ops; geometry primitives |
| polygon-clipping 0.15 | MIT | 30 KB / 9.7 KB | Union/intersection/xor/difference of polygons; no line noding or face extraction |
| martinez-polygon-clipping 0.9 | MIT | 20 KB / 7 KB | Same family |
| jsts 2.12 | EDL-1.0 or EPL | 500 KB / 110 KB (dist min) | UnaryUnion noding, Polygonizer, buffer, snapping; the only one with a real noding + polygonize pipeline |
| js-angusj-clipper 1.3 (Clipper 6, wasm) | MIT (Clipper: BSL-1.0) | not measured; did not bundle for the browser in my test (needs `fs`) | Polygon offsetting and booleans |
| svg-path-properties 2.2 | ISC | 26 KB / 8 KB | Pure-JS path length/point-at-length; avoids the slow DOM calls |

Mini-spike with JSTS on the flattened centre lines of my five-cell drawing (node, union then Polygonizer):
- Touching exactly as drawn: 3 faces instead of 5. The wing ends were mathematically on the body path, but after flattening both curves they miss each other by a hair, so the union has 4 dangles and the wing does not split the body.
- Snap tolerance 0.02 mm: 4 interior faces, the right count of regions (outer, two body halves, two eyes), still 1 dangle. 0.15 mm: the same.
- Lines stopping 0.1 to 0.6 mm short (the case the raster path closes for free): no snap tolerance up to 0.15 mm closes it. At 0.4 mm and above `GeometrySnapper.snapToSelf` collapses the curve's own vertices and yields 167 to 182 faces, most of zero area.
- So you would write your own endpoint extension/snapping, tolerance relative to line width, with a user-visible fallback. Every tolerance you add is a way for two real, deliberately close lines to be merged.
- Fill-based files make faces easy (the holes of the ink polygon are the cells) but give no walls; you still need medial-axis walls between neighbouring holes at every junction. For stroke-based files faces come from buffering strokes, which is rasterising again in vector form.

Honest assessment of robustness on messy real SVGs: transforms, CSS, `<use>`, clip paths, z-order with white cover shapes, strokes with dashes, markers, `vector-effect`, self-overlapping tracing output, tens of thousands of nodes, and gaps. Each is a place the vector path can disagree with what the file looks like; the raster path agrees by construction because the browser is the reference. I would budget weeks, not days, and I would not expect it to be better than A on typical files. Not recommended.

### D. For fill-based SVGs, is there any real advantage over A?
- The ink is a closed, sealed shape; gaps in the line work are already closed or open exactly as in the picture. Rasterising it produces the same ink mask as rendering the original bitmap would, with no anti-aliasing noise from a scan, which is the one real benefit: crisp edges. The potrace edges sit 0.250 mm +/- 0.006 mm from the true centre line, so the raster of a fill-based file matches the stroke-based one (table above: mean 0.016 mm).
- Resolution independence matters only if the traced lines are finer than about 1.2 px at 20 px/mm (0.06 mm, about 0.13 % of a 47 mm width), which I showed still works.
- Sharp corners: the midline of two edges meeting at a spike is cut in the raster path just like the stroke-based case.
- So no meaningful advantage. The advantage of fill-based input is the file being a clean tracing at all.

## 3. Spike results (all re-runnable, see file list)
(i) Classifier: section 1 table. (ii) Flattening in page coordinates honouring transforms: section 2B, 0.0000 mm deviation across the three stroke files. (iii) Raster wall versus true centre line at 20 and 40 px/mm: section 2B table.

## 4. Interaction with the rest of the app

- **Crop.** Today `box` is a fraction of the picture canvas, and one scale for both axes (`placement`). For SVG the crop is the same fractions mapped through the viewBox, so crop in user units is: `x = vb.x + box[0] * vb.w`, etc. Keep the same single scale to the 940 x 720 window. Phase 1 should keep the decoded image around (today it is revoked) and draw the crop straight from the SVG to the working canvas, so small crops stay sharp. For B only: clip flattened polylines to the crop rectangle with a segment clipper (Liang-Barsky) before the same transform. Nothing in crop.ts has to change.
- **Edit model.** The ink mask is the source of truth and every edit is a painted stroke followed by a re-derivation. Option A keeps that untouched. Option B adds a derived layer: walls whose geometry could be replaced by the vector stretch, recomputed after every edit; walls touched by an edit (new strokes, merged cells) stay raster. Rule: replace only if all raster wall points are within about 0.15 mm of the vector path (otherwise it is a different line), keep the raster wall endpoints, and revert on `findCrossings`. Edits name places in mm, not ids (`Op` in graph.ts), which still resolves against replaced walls.
- **Project files.** Today `ink` as run lengths: 10 to 20 KB for a simple drawing, 41 to 92 KB for a dense one. Option A needs no change. If you want re-crop or re-render later, store the cleaned SVG text, gzipped with `fflate` (already a dependency) and base64 in the project JSON. A real traced file of a few hundred KB to several MB would make the localStorage autosave (about 5 MB limit; the app already warns when autosave fails) fragile, so autosave only the ink and keep the SVG in the saved file only. Option B would additionally store, per wall, which vector path and stretch replaced it (derived, so it can be recomputed instead of stored).
- **Cleanup of SVG-specific junk.** Do it on the DOM before rasterising; the classifier already finds all of these:
  - delete `<text>` (watermarks and credits), `<image>` when other vector art exists, `<script>`, `<foreignObject>`, event attributes;
  - delete elements that are hidden (own or inherited);
  - delete exact duplicate elements, and elements under about 0.3 % of the drawing width;
  - leave white-filled cover shapes alone: the browser paints them in order, which is the correct result; deleting them would reveal what they hid;
  - set explicit `width`/`height` and the viewBox on the sanitised copy before `new Image()`, which fixes the cross-browser size problem;
  - force a white background under the art (already done by `fillRect`);
  - re-serialise with `XMLSerializer`, load through a blob URL (an `<img>` never runs script or loads external resources).

## 5. Recommendation, in phases

**Phase 1 (small, 1 to 2 days): triage and clean-up, still rasterising at 940 x 720.** Add the classifier and DOM clean-up above, the one-line kind message, "raster in a wrapper" routed through the pixel-width gate with the embedded image's size, and draw SVG crops straight from the SVG at working resolution. Expected quality gain: fewer wrong ink marks on messy files (watermarks, hidden layers, wrong sizes); no change on clean files, because accuracy is already about 0.016 mm mean. Evidence that justifies stopping here: the owner's files all classify as clean line art and the pattern overlays match them visually.

**Phase 2 (optional, about a week): option B for stroke-based and for fill-based, as a replacement of wall geometry only.** Justify it by showing, on 2 to 3 real files, one or more of: (a) sharp tips, spikes or claws visibly shortened or rounded (the measured 0.3 mm cut); (b) mean wall-to-vector distance above 0.05 mm, or more than 0.2 mm away from junctions; (c) small curls or fine bends smoothed away; (d) the owner wants a crisp vector export of the wires and can see the difference. Expected gain: about 0.3 mm at sharp tips and 0.02 to 0.05 mm elsewhere. To check before building: overlay `getPointAtLength` flattening on the engine's walls for the owner's files and measure; that is a one-hour test using the code in this folder.

**Phase 3 (only if the files turn out to be colour artwork):** use the boundaries between flat-colour regions as walls (cells come directly from the regions). This is a different feature from outline ingestion and it is where vector input would clearly beat raster, because the regions are exact in the file.

**Not recommended:** a general increase of the working resolution (2 to 3.7x slower per edit for no measurable accuracy gain) and full planar-arrangement ingestion (option C).

**What to ask the owner for:** two or three of the SVG files, one of each kind if they have it (a clean stroke-based one, one that came from a trace, and the worst one); the card or Pokemon each is from and the crop they would use; and whether the lines need sharp points kept (claws, flames, spikes), because that is the only case where the numbers favour going further. Also ask where each file came from (tool or site), so the classifier's guess can be checked against how it was made.

## 6. Files in the scratch folder
All under <scratch>/svg/
- files/stroke.svg, fill_potrace.svg (real potrace tracing of stroke.svg), stroke_viewbox_group.svg, stroke_offset_transform.svg, raster_wrapper.svg, junk.svg, colour_art.svg, mixed.svg, star_corners.svg
- classify.js (classifier + flattener, page code), spike.cjs (runs classifier, flattening, renders rasters), verify_flatten.cjs, classify_more.cjs, rel_test.cjs
- measure.ts, thin_measure.ts, crop_measure.ts, gap_measure.ts, corner_measure.ts, size.ts (bundled with the repo's esbuild; they import the engine read-only)
- c_spike.mjs (JSTS arrangement spike), fill_edge.cjs (potrace edge accuracy), trace.py and render_big.cjs (make the fill-based file; potracer installed in pylib/)
- out/ (rasters, measure.json, flat.json, truth.json)
