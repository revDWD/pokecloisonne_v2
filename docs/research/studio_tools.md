# Cloisonne Studio: inventory of freely available tools

Research only; nothing in the repository was changed except this file. Date: 2026-12-05.

## 0. How to read this

Evidence labels used on every claim:

- **[S]** sourced: a URL is given and the search result or page stated it.
- **[U]** unverified: from background knowledge, not confirmed this session. Check the primary source before relying on it.
- **[O]** opinion of the investigator.
- **[M]** measured by us. There are none in this document; no model was run.

Limits of this research: `huggingface.co` and `developers.cloudflare.com` could not be fetched
directly from this session (host not in the network allowlist). Facts below come from web-search
result summaries of those pages and from GitHub/web.dev pages. Model sizes and latencies are
mostly **not** sourced; where a size is given from memory it is marked [U]. Nobody should plan
a download budget from this file without opening each model's file listing.

Context from the repo: static site, nothing leaves the browser (D13); the TypeScript outline engine
is the product; colour interpretation is a side line that nothing may depend on (D11); Q5 (repo
licence, serving GPL OpenSCAD wasm) is open. Current runtime dependency: `fflate` only
(`web/package.json`). Any Studio model must therefore be an optional, lazily loaded extra.

## 1. Master table

Columns: code licence / weights licence; size; in-browser today; fit for Studio (H/M/L).

### 1.1 Segmentation

| Tool | Does for us | Code / weights licence | Size | In browser | Fit |
|---|---|---|---|---|---|
| SAM (ViT-B/L/H) | click/box to mask | Apache-2.0 / Apache-2.0 [U] | 375 MB to 2.5 GB [U] | Not practical (too large) | L |
| SlimSAM-50/77 | click to mask, tiny | Apache-2.0 (SlimSAM) / Apache-2.0 [U]; verify card | 637M to 5.5M params [S: HF post]; a third-party page lists SlimSAM-77 as a 14 MB INT8 build [S: xevion.dev/projects/websam, unverified there] | **Yes**: `Xenova/slimsam-77-uniform`, transformers.js 3.x, fp16 on WebGPU, `SamModel` + `AutoProcessor` [S: huggingface.co/spaces/Xenova/segment-anything-webgpu] ; WASM fallback | **H** |
| MobileSAM | click to mask, 5M-param encoder | Apache-2.0 / Apache-2.0 [S: search summary of ONNX repos] | about 40 MB [U] | Yes via onnxruntime-web (community ONNX exports exist, e.g. `nrl-ai/samexporter-onnx-models`) [S] | M |
| EfficientSAM (Ti/S) | click/box | Apache-2.0 / Apache-2.0 [S: huggingface.co/opencv/image_segmentation_efficientsam, samexporter listing] | Ti about 40 MB [U] | ONNX exists; browser use needs own wiring | M |
| EdgeSAM | on-device SAM | Licence not found this session | small [U] | No known browser port [U] | L |
| SAM 2 / 2.1 | click/box, video | Apache-2.0 code, checkpoints and demo [S: github.com/facebookresearch/segment-anything-2, ai.meta.com/blog/segment-anything-2] | Tiny about 150 MB [U] | Community ONNX/WebGPU ports exist; one write-up says the raw graph crashed the ORT optimizer on a transpose pass so a detour was needed [S: 11ty-site-b0m.pages.dev/software/webgpu-sam2]. One README quotes encoder times of 2-3 s (tiny) to 8-10 s (large) as rough ranges, not a benchmark [S: huggingface.co/SharpAI/sam2-hiera-tiny-onnx] | M |
| FastSAM | whole-image masks (YOLOv8-seg) | **AGPL-3.0** code (Ultralytics base) and weights; Ultralytics says fine-tuned models stay AGPL [S: roboflow.com/model/fastsam; ultralytics.com/legal/agpl-3-0-software-license] | 23-140 MB [U] | ONNX possible, licence blocks | **L (licence)** |
| MediaPipe Interactive Segmenter (MagicTouch) | click/scribble to mask | MediaPipe is Apache-2.0 [U]; model licence not confirmed | int8, input 768x768 [S]; file size not found | **Yes**: `@mediapipe/tasks-vision`, setImage once then segment per stroke; Google quotes 208 ms CPU / 581 ms GPU on a Pixel 10 [S: developers.google.com/edge/mediapipe/solutions/vision/interactive_segmenter] | M |

### 1.2 Grounding and detection

| Tool | Does for us | Code / weights | Size | In browser | Fit |
|---|---|---|---|---|---|
| GroundingDINO (original, tiny/base) | text prompt to boxes | Apache-2.0 [S: huggingface.co/IDEA-Research/grounding-dino-tiny] | tiny about 700 MB fp32 [U] | No reliable browser port [U]; heavy (BERT + Swin + deformable attention) | L |
| Grounding DINO 1.5 / 1.6 | better open-set detection | Repo is Apache-2.0 but Pro/Edge are used through a hosted API with a token [S: github.com/idea-research/grounding-dino-1.5-api] ; no downloadable weights found | n/a | **API only** (third-party service, breaks D13) | L |
| OWL-ViT / OWLv2 | text or image-query detection | Apache-2.0 [S: Roboflow comparison pages, secondary] | B/16 about 600 MB [U] | transformers.js has an OWL-ViT/OWLv2 pipeline (zero-shot-object-detection) [U]; slow | L-M |
| Florence-2 base / large (+ft) | captioning, OD, OCR, phrase grounding, **referring segmentation, region-to-segmentation** | MIT / MIT [S: huggingface.co/onnx-community/Florence-2-base-ft] | base 0.23B, large 0.77B params [U]; q4f16 ONNX uploaded [S] | **Yes**: `onnx-community/Florence-2-base-ft`, transformers.js v3, WebGPU demo `Xenova/florence2-webgpu`; the card calls support experimental [S] | **H** (base) |
| YOLO-World | open-vocab detection | Ultralytics-integrated builds are AGPL-3.0 [S: ultralytics.com/licensing, generic]; the original Tencent repo is GPL-3.0 [U] | 50-150 MB [U] | ONNX possible | **L (licence)** |

### 1.3 Depth, matting, background removal

| Tool | Does for us | Code / weights | Size | In browser | Fit |
|---|---|---|---|---|---|
| Depth Anything V2 Small | relative depth | Apache-2.0 code; **Small weights Apache-2.0** [S: github.com/DepthAnything/Depth-Anything-V2] | about 25M params; q8 about 28 MB [U] | Yes (`onnx-community/depth-anything-v2-small`, transformers.js) [U] | L-M (photos only) |
| Depth Anything V2 Base/Large/Giant | depth | **CC-BY-NC-4.0 weights** [S: same README] | 97M to 1.3B params [U] | possible | **L (licence)** |
| Depth Anything V1 | depth | Apache-2.0 [U] | small | yes | L |
| MiDaS | depth | MIT [U] | 80 MB-1.3 GB [U] | yes (ONNX) | L |
| BiRefNet | high-res salient object / dichotomous segmentation | MIT code and model card [S: huggingface.co/ZhengPeng7/BiRefNet; a fastforks mirror warns "research use", so check the file you use] | about 220M params (about 900 MB fp32), lite variants smaller [U] | WebGPU demos exist [U]; heavy | M |
| RMBG-1.4 | background removal | **bria-rmbg-1.4 custom licence, non-commercial** [U]; online cards for 2.0 say the same [S] | about 44M params, q8 about 44 MB [U] | Yes (`briaai/RMBG-1.4`, transformers.js) [U] | **L (licence)** |
| RMBG-2.0 | background removal | **Non-commercial weights** (card metadata `license: other`, name `bria-rmbg-2.0`; GitHub README says CC BY-NC 4.0; commercial use needs agreement with Bria; gated download) [S: huggingface.co/briaai/rmbg-2.0, github.com/Bria-AI/RMBG-2.0] | about 220M params [U] | WebGPU demo exists [U] | **L (licence)** |
| MODNet | portrait matting | Apache-2.0 code [U] | 26 MB [U] | yes, `Xenova/modnet` [U] | L (people only) |
| U2-Net / rembg | salient object | U2-Net Apache-2.0; rembg MIT [U] | u2netp 4.7 MB, u2net 176 MB [U] | ONNX in browser works [U] | M |

### 1.4 Edge and line-art extraction

| Tool | Does for us | Code / weights | Size | In browser | Fit |
|---|---|---|---|---|---|
| HED | soft edges | caffe model, licence unclear [U] | 56 MB [U] | ONNX possible | L |
| PiDiNet | edges, light | MIT [U]; verify | under 1 MB [U] | easy ONNX (tiny) | M |
| TEED | edges, 58K params | MIT [U]; verify | under 1 MB [U] | easy ONNX | M-H |
| DexiNed | edges | MIT [U]; verify | about 35 MB [U] | ONNX possible | M |
| Anime2Sketch | illustration to line art | Licence not found this session; **verify** (may be MIT) | about 220 MB [U] | not yet | L until licence read |
| Informative Drawings | photo to line drawing | A HF mirror of the preprocessor models says MIT [S: huggingface.co/OzzyGT/lineart]; original repo licence not read; **dataset/paper terms need checking** | 2 small nets, a few MB [U] | ONNX plausible | M |
| ControlNet annotators (`controlnet_aux`) lineart, lineart_anime, MLSD, HED, PiDiNet, TEED | one package bundling the above | package Apache-2.0 [S: github.com/huggingface/controlnet_aux]; **each annotator's weights keep their own licence** | 3-200 MB each [U] | Python only; models can be exported | M (as a source of weights) |
| "Learning to generate line drawings" (Li et al.) | photo to line art | = Informative Drawings family [U] | | | M |

### 1.5 Classical

| Tool | Does for us | Licence | Size | In browser | Fit |
|---|---|---|---|---|---|
| OpenCV / opencv.js | threshold, morphology, contours, watershed, k-means, GrabCut, distance transform, findContours, approxPolyDP, Canny | Apache-2.0 [U] | default wasm about 6 MB, 8.4 MB before module trimming, about 4.2 MB after, about 2 MB with only core+features2d (forum reports) [S: answers.opencv.org/question/229032, 209264, 181963; docs.opencv.org/4.x/d4/da1/tutorial_js_setup.html] | Yes (custom build via `--build_wasm`) | M |
| scikit-image ideas (SLIC, Felzenszwalb, watershed, quickshift) | superpixels, regions | BSD-3 [U] | n/a (Python) | port by hand to TS | **H** (small, our code) |
| k-means / median-cut palette quantisation | colour regions | n/a | few KB | pure TS | **H** |

### 1.6 Vectorisation and geometry

| Tool | Does for us | Licence | In browser | Fit |
|---|---|---|---|---|
| potrace and **all** JS/wasm ports (`potrace`, `oslllo-potrace`, `potrace-wasm`, `esm-potrace-wasm`) | bitmap to bezier outline | **GPL-2.0** [S: npmjs.com/package/potrace, github.com/stickerum/node-potrace, npmjs.com/package/potrace-wasm]; one listing calls esm-potrace-wasm LGPL, but its README says GPL-2 applies [S: unpkg.com/esm-potrace-wasm@0.4.1/README.md] | yes | **L (licence; Q5)** |
| ImageTracer.js | colour/mono raster to SVG | Unlicense [U] | pure JS | M (we already trace; low need) |
| VTracer (+ wasm) | colour raster to SVG, stacked or cutout | MIT [S: github.com/visioncortex/vtracer]; npm packages `@visioncortex/vtracer` (Node wasm, licence field not seen), `vectortracer`, `vtracer-webapp` (MIT OR Apache-2.0) [S: jsdelivr READMEs] | yes (wasm) | M-H for the colour experiment only |
| Paper.js | path booleans, offset-ish ops, curve fitting | MIT [U] | pure JS | M |
| Clipper2 (JS/wasm builds e.g. `clipper2-wasm`) | polygon booleans, **offsetting** | Boost Software Licence [U] | yes | **H** (offset for wire/cell clearance) |
| simplify-js | polyline simplification | BSD-2 [U] | pure JS (tiny) | M (repo already has `smooth.ts`) |
| bezier-js | bezier maths | MIT [U] | pure JS | M |
| fit-curve (Schneider) | spline fitting | MIT [U] | pure JS | M-H (curve fitting is the owner's stated next step) |

### 1.7 Generative / style (completeness; server or big GPU)

| Tool | Licence | Notes | In browser | Fit |
|---|---|---|---|---|
| FLUX.1 schnell | **Apache-2.0** [S: black-forest-labs HF card] | 12B params, multi-GB [U] | No | L (needs GPU server) |
| FLUX.1 dev | **non-commercial, and derivatives inherit it** [S: huggingface.co/black-forest-labs/FLUX.1-dev LICENSE] | | No | L (licence) |
| Stable Diffusion 1.5 + ControlNet lineart/scribble | CreativeML OpenRAIL-M [U] (not verified this session) | 2-4 GB [U] | web-sd style WebGPU demos exist [U], slow, memory hungry | L |
| SDXL + ControlNet | OpenRAIL++ [U] | 6+ GB [U] | not practical | L |
| Style-transfer nets | varies | | | L |

[O] None of these belong in the default path. A generated "cloisonné style" image is not a manufacturable
pattern: it has no guaranteed closed cells or wire clearances.

### 1.8 Small VLMs

| Tool | Licence | Notes | In browser | Fit |
|---|---|---|---|---|
| SmolVLM-256M / 500M | Apache-2.0 [S: HF model card, TechCrunch] | | **Yes**, WebGPU Space `HuggingFaceTB/SmolVLM-256M-Instruct-WebGPU` (transformers.js) [S] | M |
| Florence-2 captioning | MIT [S] | see 1.2 | Yes | H (same model as detection) |
| Moondream (1.9B / 2B) | Apache-2.0 [U]; not confirmed this session | | WebGPU ports unclear [U] | L-M |
| Qwen2-VL-2B | Apache-2.0 for 2B [U]; not confirmed | 2B params | heavy | L |

### 1.9 Runtimes and platform

| Item | Facts |
|---|---|
| transformers.js v3 (`@huggingface/transformers`) | WebGPU device + WASM fallback; demos above use 3.x [S]. Package renamed from `@xenova/transformers` [S]. |
| onnxruntime-web | WASM (+SIMD, threads) and WebGPU execution providers [U]; underlying engine of transformers.js. |
| MediaPipe Tasks (`@mediapipe/tasks-vision`) | Interactive segmenter above [S]. |
| TensorFlow.js | maintained but largely superseded for new model ports [O]. |
| WebGPU, desktop | Chrome/Edge 113; Firefox 141 on Windows, Firefox 145 on macOS Tahoe 26 ARM64; Safari 26 (macOS/iOS/iPadOS/visionOS 26). Linux, Android (Chrome 121+, Android 12+ and some GPUs) and Intel Macs still partial [S: web.dev/blog/webgpu-supported-major-browsers, Nov 2025]. No 2026-dated source found. |
| Model caching | Cache API is what transformers.js uses by default [U]; OPFS is an alternative for very large files [U]. Neither verified here. |
| Cloudflare static assets | **25 MiB per file**, 20,000 files (Free) / 100,000 (Paid) per Worker version [S: developers.cloudflare.com/changelog/2025-09-02-increased-static-asset-limits, workers/platform/limits; Pages also 25 MiB]. Models above 25 MiB must be split into shards, or hosted on R2/another origin, or fetched from the HF CDN. |

## 2. Shortlist (what I would actually use)

1. **Classical in TypeScript (k-means palette, region merge, SLIC/watershed ports, distance transform)**. [O] Zero download, zero licence risk, fits the existing engine style (`engine/raster.ts`). This is the baseline every candidate generator should start from; most "AI candidate" value for logos and flat art is here.
2. **Clipper2 (wasm or JS)**. Boost licence [U]. Needed for offset and boolean ops on cells and wires, independent of any model. Fits manufacturability checks.
3. **fit-curve and/or Paper.js simplify**. MIT [U]. The roadmap already lists curve fitting as the next step.
4. **SlimSAM-77 via transformers.js**. Smallest proven in-browser click-to-mask path [S]. Use as an *assistive* tool: user clicks a region, the mask becomes an ink region or a cell. [O] Quality on line art is uncertain: SAM-family models are trained on photos; test on outlines before promising anything.
5. **Florence-2 base (q4f16) via transformers.js/WebGPU**. MIT [S]. One model gives caption, detection and phrase-grounded regions, so it can suggest "the subject is the central object" for photographs. [O] Experimental in transformers.js per its card [S].
6. **TEED or PiDiNet exported to ONNX, via onnxruntime-web**. [U] Tiny edge nets (sub-MB) are the cheapest way to turn photos and shaded illustrations into line art. Check licences first. [O] Also the best candidate to replace "Informative Drawings" if its terms turn out restrictive.
7. **VTracer wasm (MIT)** for an optional colour-to-region path (feeds the existing colour side line, D11). Not on the critical path.
8. **Optional local helper** (section 4) for the models that do not fit a browser tab: SAM 2.1, BiRefNet, ControlNet.

Deliberately not on the list: FastSAM, YOLO-World, RMBG, BiRefNet-as-default, Depth Anything B/L, potrace.

## 3. Licence-risk section

Context: the repo currently has **no licence** (Q5). Any licence choice interacts with what is bundled.

| Risk | Items | Consequence |
|---|---|---|
| Non-commercial weights | RMBG-1.4/2.0 [S], Depth Anything V2 Base/Large/Giant [S], FLUX.1 dev [S]; Anime2Sketch/Informative Drawings/HED unclear | Cannot be bundled in a product the owner may sell or put on a commercial site. Even a free-to-use deployed site could count as commercial use if monetised [O]. Avoid. |
| AGPL | FastSAM, Ultralytics YOLO and YOLO-World builds [S] | Network-use clause; weights inherit the licence, including fine-tunes [S]. Avoid. |
| GPL | potrace and every JS/wasm port [S] | Copyleft on the distributed site code (the app would have to be GPL-compatible). Same family of problem as the OpenSCAD wasm in Q5, but potrace is **not needed**: the TS engine already builds its own outlines. Do not add it. |
| Gated downloads | RMBG-2.0 (form) [S]; FLUX.1 schnell page asks for contact info [S] | A gated model cannot be fetched anonymously by the user's browser and so cannot be a default. |
| Custom or mixed terms | BiRefNet mirrors with "research use" notes [S]; SD/SDXL OpenRAIL use-restrictions [U] | Read the exact file's licence, not the family's. |
| Dataset terms | Informative Drawings and Anime2Sketch trained on datasets with their own terms [U] | Code MIT does not settle it. |
| Safe | Apache-2.0 or MIT: SlimSAM, MobileSAM, EfficientSAM, SAM 2.x, Florence-2, SmolVLM, OWL-ViT, Depth Anything V2 Small, GroundingDINO original, FLUX schnell, VTracer, controlnet_aux (package) [S for each as noted above] | Still record each in a `THIRD_PARTY` file with model id and commit hash. [O] |

Repo rule 5 (original test art only) also applies to any model evaluation: no franchise art in tests.

## 4. What cannot run in the browser, and the honest alternative

| Cannot run (or only unusably) | Why | Alternative |
|---|---|---|
| SAM ViT-H, SAM 2.1 large, BiRefNet full, GroundingDINO, OWLv2 large, SDXL, FLUX | Hundreds of MB to many GB, multi-second to minutes encoders (SAM 2 ONNX READMEs quote 2-10 s encoder ranges, unbenchmarked [S]); tab memory limits | **Opt-in local helper**: a small program the user runs on their own machine (for example a Python script or a native binary) that listens on `127.0.0.1`, accepts the image from the page, returns masks or line art. Nothing goes to any third party; D13 is preserved in spirit because data stays on the user's computer, but it is **not** "nothing leaves the browser" in the literal sense, so label it plainly in the UI and keep it off by default. |
| Grounding DINO 1.5/1.6 | Hosted API only [S] | None that keeps D13; skip, use Florence-2 grounding instead. |
| Any gated model (RMBG-2.0) | Needs an account and acceptance [S] | Skip. |
| Browsers without WebGPU (Linux, older Android, Intel Mac Firefox) [S] | Partial support | WASM backend for the tiny models (SlimSAM, TEED); disable Florence-2 and say why. |

[O] The helper is a product decision: it adds a download and a trust step for a user who has "no CAD
experience". It should only be built if the in-browser tools prove inadequate on real outlines and photos.

### Loading weights and "nothing leaves the browser"

- Loading from the Hugging Face CDN means the browser makes a request to a third party. It transmits no user image data, but it does reveal the user's IP and that they use the feature, and it makes the app depend on someone else's availability and gating. [O] and logic; D13 says nothing leaves the browser, which strictly concerns user data, so this should be stated openly in the UI and in `docs/DECISIONS.md`.
- Self-hosting avoids that but must respect the **25 MiB per-file** static asset limit [S]. Shard large ONNX files (about 20 MiB chunks) and reassemble, or use R2 behind the same domain [O]. Total file count is not a concern (20,000 free) [S].
- First-load size is the real UX cost: SlimSAM about 14 MB (if the INT8 figure holds), Florence-2 base in q4f16 probably tens to over 100 MB [U]. Cache after first use and show progress.

## 5. Latency evidence

Sourced browser latency figures are scarce.

- MediaPipe MagicTouch: 208 ms CPU, 581 ms GPU per Google's page, on a Pixel 10 phone (not a browser measurement of ours) [S].
- SAM 2 ONNX encoder 2-10 s depending on size: README ranges, not a benchmark [S].
- No source found for SlimSAM or Florence-2 browser latency [S: searched, none]. **Needs measurement [M]** on the owner's actual hardware before any promise.
- Reference for our own engine: a real outline gave a clean 28-wire pattern in about 0.4-0.6 s in Chromium with no model (`docs/DECISIONS.md` D11/D13 text). Any model step will dominate this by 10-100x [O].

## 6. Fit with the product [O]

- Real inputs differ by class. **Clean outlines**: no model needed, the existing engine is the product. **Logos / flat SVG / PNG**: classical (k-means, regions, offset) wins. **Hand-drawn line art**: ink threshold plus gap closing, already built. **Illustrations**: edge net (TEED/PiDiNet) or colour regions, then candidate generation. **Photographs**: foreground segmentation (SlimSAM click, Florence-2 phrase), then edge net, then simplify; expect poor results and say so. Rule 9 (assume good input) argues for refusing hopeless photos rather than compensating.
- A model's output is only a **candidate ink mask**. Per rule 10 it is painted into the ink and the design derived again, so every model path ends in the existing pipeline. This keeps models swappable and removable.

## Top recommendations

1. Build the Studio candidate generator first from classical, zero-dependency steps (k-means palette, region merge, edge-preserving smoothing, superpixel ports) and measure it on original test art before adding any network.
2. Add Clipper2 (offset/boolean) and fit-curve now; they serve the roadmap regardless of AI.
3. Add exactly one segmentation model as a lazy, opt-in download: SlimSAM-77 through transformers.js; test it on outline art before shipping.
4. Evaluate Florence-2 base q4f16 as the single "describe/locate" model; measure WebGPU load time and memory on the owner's machines.
5. Evaluate TEED/PiDiNet to ONNX for photo/illustration to line art, after reading their licences.
6. Write a `THIRD_PARTY` register and a model allowlist; ban RMBG, Depth Anything B/L/G, FastSAM, YOLO-World, FLUX dev and every potrace port.
7. Do not build the local helper until in-browser quality is measured as insufficient.

## Questions for the owner

1. Is the app, or may it become, commercial (paid, ads, sold kits)? This decides whether non-commercial weights are tolerable (my advice: still avoid them).
2. Is a third-party request to the Hugging Face CDN acceptable for optional model downloads (no user data sent), or must weights be self-hosted on Cloudflare (needs sharding under 25 MiB)?
3. Is an opt-in local helper acceptable, given it means data leaves the browser tab (but not the machine)?
4. Which input classes matter most: logos, hand-drawn art, illustrations, photographs? This decides whether any model is needed at all.
5. What first-load download is acceptable to a first-time user (about 15 MB, 100 MB, more)?
6. Q5: what repository licence is intended? It decides whether LGPL/GPL components (potrace ports, OpenSCAD wasm) are acceptable.
7. Which target browsers and devices must the AI features work on (WebGPU gaps on Linux, older Android, Intel Mac)?

## Source URLs

- Cloudflare static asset limits: https://developers.cloudflare.com/changelog/2025-09-02-increased-static-asset-limits/ and https://developers.cloudflare.com/workers/platform/limits/
- WebGPU support: https://web.dev/blog/webgpu-supported-major-browsers
- SlimSAM / transformers.js SAM demo: https://huggingface.co/spaces/Xenova/segment-anything-webgpu ; https://huggingface.co/posts/Xenova/240458016943176 ; https://xevion.dev/projects/websam
- Florence-2: https://huggingface.co/onnx-community/Florence-2-base-ft ; https://huggingface.co/spaces/Xenova/florence2-webgpu
- Depth Anything V2 licences: https://github.com/DepthAnything/Depth-Anything-V2
- RMBG-2.0: https://huggingface.co/briaai/rmbg-2.0 ; https://github.com/Bria-AI/RMBG-2.0
- BiRefNet: https://huggingface.co/ZhengPeng7/BiRefNet
- FastSAM/Ultralytics: https://roboflow.com/model/fastsam ; https://www.ultralytics.com/legal/agpl-3-0-software-license
- Grounding DINO 1.5 API: https://github.com/idea-research/grounding-dino-1.5-api ; original: https://huggingface.co/IDEA-Research/grounding-dino-tiny
- SAM 2: https://github.com/facebookresearch/segment-anything-2 ; https://ai.meta.com/blog/segment-anything-2/ ; ONNX/WebGPU: https://huggingface.co/SharpAI/sam2-hiera-tiny-onnx ; https://11ty-site-b0m.pages.dev/software/webgpu-sam2
- MediaPipe: https://developers.google.com/edge/mediapipe/solutions/vision/interactive_segmenter
- SmolVLM: https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct ; https://huggingface.co/spaces/HuggingFaceTB/SmolVLM-256M-Instruct-WebGPU
- FLUX: https://huggingface.co/black-forest-labs/FLUX.1-dev/blob/main/LICENSE.md ; https://huggingface.co/black-forest-labs/FLUX.1-schnell
- potrace ports: https://www.npmjs.com/package/potrace ; https://www.npmjs.com/package/potrace-wasm ; https://unpkg.com/esm-potrace-wasm@0.4.1/README.md
- VTracer: https://github.com/visioncortex/vtracer
- opencv.js size reports: https://answers.opencv.org/question/229032/opencv_jswasm-is-too-large ; https://docs.opencv.org/4.x/d4/da1/tutorial_js_setup.html
- controlnet_aux / lineart: https://github.com/huggingface/controlnet_aux ; https://huggingface.co/OzzyGT/lineart
