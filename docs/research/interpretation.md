> Raw report from a research sub-agent, 2026-12-01. Source material for the documents in `docs/`, not reviewed line by line.
> Where it disagrees with `docs/DECISIONS.md`, the decision log wins. Items it marks unverified are unverified.

# PokeCloisonne V2 - Artwork interpretation research

Method note: V1 docs + interpret module sizes read (1737 LOC, regions.py biggest). ~8 web searches run; search snippets only, primary licence pages NOT opened. Items marked [VERIFY] are unconfirmed. Knowledge beyond sources = general knowledge, flagged.

## V1 challenge (summary)
V1 = ink-first, rule-based, tested only on synthetic flat art. Real inputs (Sugimori watercolour, airbrushed bg, holo, CG, dark, low-res) mostly have NO ink lines; boundaries are colour/tone gradients. V1 emits a single answer (black walls on white) not a ranked wall hierarchy.

## 1. Card rectification / layout
- Quad detect: classical OpenCV (Canny/adaptive threshold -> contours -> approxPolyDP largest convex quad; or minAreaRect fallback) via opencv.js (Apache-2.0, ~8 MB wasm; custom builds smaller). Rounded corners: fit lines to 4 edges, intersect. Perspective: getPerspectiveTransform -> 630x880 px (10 px/mm). Learned alternative: tiny keypoint/segmentation net, not needed. Always offer 4 draggable corner handles (user fix > any algorithm).
- Art window: general knowledge - layouts are standardized per era/frame (Base/WotC 1996-2000 yellow border with art window at fixed offsets; e-Card; EX; Diamond&Pearl; BW; XY; SM; SWSH; SV differ, plus full-art/holo variants). After rectify to 63x88 mm, window is within ~1 mm of a per-era template. Recommended: small JSON table of templates (era -> art rect), user picks era (or auto-pick by matching template edge maps), then refine by snapping to the strongest rectangular frame lines near the template (V1's panel.py closed-rectangle search can be reused as REFINEMENT only, constrained to +-3 mm). Beats V1's blind search. Needs authoring/measurement of ~6-10 templates from reference scans. [VERIFY exact coordinates by measuring.]
- Holo glare: reduce via median/inpaint of specular (V channel high, S low) before colour work; for rainbow holo backgrounds treat bg as unreliable -> rely on subject mask + label. Low-res (200-450 px card wide => art window ~90-250 px wide): below ~3 px/mm; super-resolution (Real-ESRGAN class, ONNX available; ~17-67 MB; BSD-3) can help but invents detail; since final cells are >= ~3 mm^2 and window 47 mm, ~5 px/mm (235 px) is enough for cell-level decisions. Low-res is mostly OK for region-level approach, NOT for ink-line approach.
- Higher-res source: pokemontcg.io API returns images.small (e.g. https://images.pokemontcg.io/base1/4.png) and images.large (..._hires.png); free key raises limit (20k/day per snippet). The data repo is MIT per listing; card ARTWORK is Pokemon Co./Nintendo IP - search found no image licence/ToS [VERIFY at docs.pokemontcg.io and pokemon.com legal]. Recommendation: use as a "pick your card" convenience that hot-links/fetches client-side for the user's personal use; do not rehost/bundle images; don't store. Owner/legal decision for commercial product. Alt: TCGdex (open API, [VERIFY]).
- Card identification: user search by name+set number (cheap, reliable) is best; automatic = perceptual hash (dHash/pHash) of art against a downloaded index or embedding (CLIP/MobileNet ONNX) -> heavy index, defer. OCR of card number (tesseract.js, Apache-2.0) is feasible but fiddly at low res.

## 2. Subject segmentation (what works on illustration)
- rembg family (MIT code; weights separate): u2netp ~4.4-4.7 MB (fast ~1 s browser per one user), silueta ~44 MB, isnet-anime ~176 MB (~7 s), BiRefNet (large; browser port rembg-web lists it "not planned"; licence reportedly MIT [VERIFY]). BRIA RMBG-2.0 is non-commercial gated -> avoid; RMBG-1.4 licence [VERIFY] (believed non-commercial too).
- V1's own measured data: rembg(u2netp) IoU 0.52-0.97, inconsistent. Salient-object nets trained on photos; on painterly bg with a subject touching frame they fail unpredictably. isnet-anime best prior for flat-shaded anime, uncertain for Sugimori watercolour.
- SAM family in browser: Transformers.js runs SlimSAM (slimsam-77-uniform, ~5.5M params-ish per Xenova post; licence [VERIFY], derived from SAM Apache-2.0), MobileSAM ONNX (nnny/onnx-mobile-sam, MIT-tagged conv; MobileSAM repo Apache-2.0 [VERIFY]), EdgeSAM (BSD-3, ONNX web demo), SAM2 (Apache-2.0 [VERIFY]; WebSAM project says large weights 878 MB so default small). onnxruntime-web is MIT. Encoder runs once per image (1-5 s WebGPU/wasm), decoder is milliseconds -> click/box prompts for subject, "add/remove" points = ideal editor tool. SAM is class-agnostic so it handles stylized art far better than salient nets; the problem is only auto-prompting (use centre point + rembg mask as seed, or SAM automatic grid = slow).
- Verdict: in-browser MobileSAM/SlimSAM/EdgeSAM click-to-segment as primary interactive subject tool; u2netp/isnet-anime as auto first guess; never trust either alone.

## 3. Region proposal with hierarchy (core recommendation)
- Replace "ink partition + Lab splits" with a hierarchical segmentation: edge-preserving smoothing (bilateral/guided or mean-shift; L0 smoothing) -> superpixels (SLIC, ~300-800 on window) or watershed on gradient -> RAG with merge cost (CIEDE/OKLab mean difference, boundary strength, size, shape compactness) -> greedy merge (scikit-image rag_merge_hierarchical logic) recording the full dendrogram/UCM. Each boundary gets "merge level" = persistence = importance. Slider "detail" = cut dendrogram. This directly yields the "merge hierarchy + per-wall evidence" the editor needs, and cut by area/budget to 15-40 cells.
- Add constraints into merge cost: mask boundary of subject (don't merge across subject/bg), minimum cell area 3 mm^2 forced merge, eye/feature protect, mean-colour OKLab; bonus for edges aligned with detected strong ink/line map.
- Colour quantization (k-means in OKLab, median cut, paintbynumbers): use as palette/colour assignment AFTER regions (snap cell colours to <= ~12 enamel colours), and as an alternative region proposer (label map -> connected components). Alone it produces shading bands and noise in gradients.
- Abstraction/cartoonization (XDoG, flow-based DoG, Kyprianidis Kuwahara): good as pre-filter (Kuwahara/anisotropic gives painterly flatness) in JS/WebGL; not as decision maker.
- In browser: opencv.js has SLIC (ximgproc is not in default build [VERIFY]); easy to write SLIC/watershed in TS/WASM or Rust->wasm; Felzenszwalb trivial to port. Python backend option for prototype: scikit-image (BSD).

## 4. Closest solved problems
- paintbynumbersgenerator (drake7707, MIT per index [VERIFY]): k-means palette -> facets via flood fill -> remove small facets largest->smallest -> border tracing with segment sharing (neighbours share borders) -> Haar-wavelet border smoothing (endpoints retained) -> label placement. Borrow: facet-border data structure, small-facet removal ordering, shared-border smoothing. Its guarantees (shared borders, no overlap) match cloisonne needs; its weakness: colour-only logic.
- Stained glass: Mould "Stained glass rendering" (Mould, 2003/2014 NPAR-ish [VERIFY citation]) = segmentation + cell-size-limit + lead-line width; relevant constraint handling (min piece size). Not deeply researched.
- Enamel pin / cloisonne workflow (general knowledge): colour separation to flat vector, minimum line 0.2-0.3 mm raised metal, min gap ~0.5 mm, minimum cell area; designers delete small detail or fold into neighbour colour; important facial features are exaggerated. Use as rule source for "importance".
- Vector tracers: vtracer (MIT, Rust; wasm build exists; stacked/cutout, hierarchical clustering, spline fitting) and imagetracerjs (Unlicense/public domain; JS) = quantize + trace + path-simplify; potrace (GPL - avoid linking; wasm ports GPL), autotrace (GPL/LGPL). Vectorizer.ai approach is proprietary. Useful: vtracer's hierarchical-clustering with "layers" as comparable idea; but they do not enforce topology-shared arcs in all modes - do tracing yourself on a label map.
- Line-art models: informative-drawings (ONNX ~17 MB, ports on HF, licence unclear [VERIFY]), Anime2Sketch (PyTorch; licence [VERIFY]), lineart ControlNet annotators (large, Apache/MIT mixed). Output = soft "importance of edge" map, useful as EVIDENCE term for wall strength (feed into merge cost / wall score), not as wires. Trained on anime/photo: unpredictable on soft watercolour; test.

## 5. VLM / semantic parts
- General knowledge + pricing snippets: Claude image tokens ~ (w*h)/750, capped (long edge ~1568 px older, more on newest) [VERIFY on platform.claude.com/docs vision]. A 1000x1000 image ~1.3k tokens; with Haiku-class $1/M input => ~$0.0013 input; plus output (labels JSON ~500-1000 tokens at ~$5/M => ~$0.005). So ~ $0.005-0.02/image with Haiku-class; Sonnet-class roughly 3x. Prices [VERIFY current]. Cost is negligible vs. privacy/ops; main issue is image leaving device and API key proxy on Cloudflare Worker with rate limits.
- Reliable VLM tasks: name the Pokemon/subject, describe parts (eyes, flames, wing, belly), rank importance of parts, say "this is background". Unreliable: precise coordinates/boundaries (VLMs localise poorly; Claude is not a segmenter). Robust hybrid: overlay numbered region labels (Set-of-Mark style) on the classical segmentation and ask VLM to label each id (eye/part/background/texture), importance 0-3, and which neighbouring pairs should be merged. Classical geometry makes the curves. VLM output only modulates the importance and merge cost. Optional per-card cache by card id.
- Open alternatives in browser: CLIP/SigLIP zero-shot labelling per region crop (transformers.js, small) - weaker but private; Florence-2 / Moondream-class small VLMs in WebGPU for captioning/grounding [VERIFY maturity]. Treat VLM as optional "AI assist" button (owner decision on hosted).

## 6. Curve fitting / simplification
- Build planar subdivision from label map: extract shared arcs between junctions (as TopoJSON/mapshaper do), simplify each ARC once (not each polygon) so shared boundaries stay shared. Mapshaper (MPL-2.0, JS; supports Visvalingam, Douglas-Peucker, weighted Visvalingam; topology-preserving), topojson-simplify (ISC). Then fit each arc with Schneider piecewise cubic Bezier (fit-curve JS, paper.js simplify, potrace-like) with error tolerance ~0.15-0.2 mm; junction points fixed.
- Formability: enforce curvature limit (min bend radius) by iteratively relaxing (curve-shortening/Laplacian smoothing with fixed junctions) then validate; check non-crossing & min gap between nonadjacent arcs (offset/distance tests; Shapely/clipper-lib) and fix by moving or merging the cell. Short walls < 5 mm: flag, merge cells or accept tweezers-only. Smooth in arc space BEFORE area check so cells are measured on final geometry. Avoid V1 "blurred one-hot labels argmax" shortcut only if it can't guarantee the constraints - actually label blurring is a decent smoother (MS-style); keep as a pre-step but prefer arc smoothing with junction constraints (more controllable, exact topology).

## 7. Evaluation without hand reference
- Reconstruction fidelity: fill each cell with its mean colour (palette-snapped), compare to the source in perceptual space (LPIPS/SSIM on downscaled, OKLab deltaE) - plot error vs number of wires (rate-distortion curve) to see the "knee".
- Boundary evidence: fraction of wire length on strong edges (precision) and of strong long edges covered (recall), weighted by importance.
- Constraint satisfaction pass/fail counts (min cell, gap, bend, short wires, crossings).
- Saliency/subject: IoU of subject mask silhouette vs model mask; eye cell preserved (VLM/hand-listed feature checks).
- Stability: perturbation test (noise/rescale/JPEG) -> same hierarchy cut; Hungarian-matched cell overlap.
- Build a small benchmark: ~30 cards across eras with PUBLIC reference only as own scans; collect user edit logs from the editor (which walls users delete/add) as the real ground truth - best long-term metric ("edit distance to final design").
- Human A/B preference on rendered fills.

## Recommended V2 pipeline
Stage A (client, wasm): load image -> quad detect (opencv.js) + 4 handles -> warp 630x880 -> era template -> art window crop (refine to frame lines). Optional "pick your card" fetch of pokemontcg large image.
Stage B (client): glare mask + edge-preserving smoothing (bilateral/Kuwahara).
Stage C (client, WebGPU/wasm ONNX): subject: u2netp or isnet-anime auto mask + MobileSAM/EdgeSAM click refinement. Output soft subject mask.
Stage D (client): OKLab superpixels (SLIC) -> RAG -> hierarchical merge with subject-boundary, area, edge-evidence, colour terms -> dendrogram. Optional line-art ONNX as edge evidence.
Stage E (client, optional hosted): VLM labels on numbered regions -> importance + merge hints (opt-in, via Worker proxy).
Stage F (client TS/wasm): cut hierarchy for target 15-40 cells under area/budget; build shared-arc planar graph; arc simplify (Visvalingam) -> Bezier fit -> bend/gap/short-wire validation & repair; palette snap.
Stage G: export design graph (cells, walls with evidence/importance/merge-level, junctions) to the editor; V1 downstream pipeline unchanged. Python (V1) can stay as reference/oracle in CI.
Run where: all client except optional VLM; Cloudflare only hosts static files + the VLM proxy + (maybe) model files on R2 (CDN, cached). Models total ~5-60 MB lazily loaded.

## Prototype first (in order)
1. Hierarchical RAG merge on 10 real cards (Python, skimage) with dendrogram + cut-by-budget + overlay; compare to V1 side by side. (days, decides everything)
2. Shared-arc simplification + Bezier + constraint repair on that output.
3. Rectification + era templates (needs measurement).
4. SAM click subject in browser; then VLM label experiment (20 cards, Haiku-class, measure label agreement).

## Top risks
- Painterly gradients: no true boundaries -> hierarchy cut looks arbitrary; mitigate with subject mask, VLM importance, and editor.
- Subject/background similar colour or holo bg; low-res muddiness.
- Constraint repair loops (merging to satisfy gap rule changes topology); need robust geometry code.
- Model licences (RMBG non-commercial, line-art weights unclear) and Pokemon IP for images.
- Browser memory/time on phones; SAM encoder cost.
- No labelled data; evaluation subjective.

## Three disagreements with V1
1. Ink-first: V1 assumes lines are the evidence; real Pokemon art mostly lacks them. Make ink one evidence term in a colour/region hierarchy.
2. Single flat answer with a difficulty-bisection budget: V2 should output a full merge hierarchy with per-wall importance so the editor and slider do the budgeting, not a global score bisection.
3. Pixel-label blur+argmax smoothing and ad-hoc subject heuristics (border-connected bg, hand-tuned thresholds) instead of exact shared-arc topology + a real segmentation prior (SAM/click) and a layout template for the card; also dependence on Python/local rules rather than in-browser models.

## Sources
https://docs.pokemontcg.io ; https://images.pokemontcg.io/base1/4.png ; https://github.com/danielgatis/rembg ; https://huggingface.co/edgetools/u2netp ; https://bunn-io.github.io/rembg-web/guides/models.html ; https://huggingface.co/briaai/rmbg-2.0 ; https://huggingface.co/nnny/onnx-mobile-sam ; https://huggingface.co/posts/Xenova/240458016943176 ; https://xevion.dev/projects/websam ; https://gitee.com/tkhe/EdgeSAM ; https://github.com/drake7707/paintbynumbersgenerator ; https://huggingface.co/rocca/informative-drawings-line-art-onnx ; https://huggingface.co/Luoaho/image-to-line-drawing-onnx ; https://github.com/d-yak/anime2sketch ; https://platform.claude.com/docs/en/build-with-claude/vision ; https://blog.roboflow.com/image-token-cost-vlm/ ; https://cragl.cs.gmu.edu/posterchild/ ; https://github.com/mbostock/topojson-simplify ; https://github.com/mbloch/mapshaper ; https://github.com/visioncortex/vtracer
