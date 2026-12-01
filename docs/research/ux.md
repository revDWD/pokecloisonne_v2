> Raw report from a research sub-agent, 2026-12-01. Source material for the documents in `docs/`, not reviewed line by line.
> Where it disagrees with `docs/DECISIONS.md`, the decision log wins. Items it marks unverified are unverified.

# PokeCloisonne V2 - UX design (research and design only)

Evidence labels: [searched] = confirmed by web search this session; [known] = my prior knowledge of the tool, not re-verified; [inferred] = design judgement.
Web search was thin (Glass Eye 2000 docs, Adobe/Cricut/vectorizer.ai pages, remove.bg were not retrievable in detail). Treat the comparables section as pattern-mining, not a product audit.

Project constraints that bind the design (AGENTS.md, DESIGN_DIRECTION s10): one card image is the only input; wires only (no colour plan to ship); captions dropped; difficulty ceiling 75; free and private, nothing uploaded, no hosted models (optional local rembg). "Do not build the website until owner asks" - this is a design only. Note the tension: the brief says a hosted site, the owner decisions say nothing uploaded. The design below resolves it by making the browser the primary runtime for editing and review, and treats server work (interpretation, OpenSCAD) as a swappable backend (see s7, s10).

---------------------------------------------------------------------
## 0. The one idea

The user is not drawing wires. They are answering one question repeatedly: "for this line in the art, should it be wire, a colour change, or nothing?" Every screen and gesture is a way to answer that question about a wall, cheaply, with instant feedback on what it costs to build.

Three states per wall (the "wall verdict"):
- WIRE (solid line) - physical wire stands here.
- COLOUR ONLY (the two cells merge; the colour boundary is dropped from the pattern; if the colours differ, the resin pour is one blend/one colour - shown as a merged fill).
- GONE (wall removed AND the user declares the detail unimportant; same geometry as colour-only but the cell takes the dominant colour; kept distinct only for the "ignore" memory so regeneration does not bring it back).

In the graph, COLOUR ONLY and GONE are both "wall removed -> cells merged"; the difference is the fill colour policy (keep minority colour as a painted accent vs. dominant colour wins). Because the owner dropped the colour plan, for MVP collapse them into two verdicts: WIRE / NO WIRE, with the preview fill showing the merged colour. Keep the third as a later affordance.

---------------------------------------------------------------------
## 1. Comparable tools: patterns to borrow and avoid

| Tool class | Pattern worth borrowing | Avoid |
|---|---|---|
| Paint-by-numbers generators [searched] | One "Detail" control (1-10) that sets how small an area can be before merging into a neighbour; "smallest region" and "smoothing" as separate advanced knobs; pre-blur option. Mimi Panda lets you merge two adjacent segments in an editor to kill fiddly bits [searched]. | Making the slider the ONLY control: global detail cannot say "keep the eye, lose the mane". Regenerating on every slider move destroys edits (see s3.7). |
| Stained-glass software, Glass Eye 2000 [searched, shallow] / Rapid Resizer [known] | Lines snap together at junctions automatically; piece numbering; costing/inventory as live feedback; a "flaw finder" that flags pieces too small/sharp to cut [searched: feature matrix mentions flaw finder and straightening]. This is exactly our manufacturability review: flag, locate, fix. | Desktop CAD idiom: tool palette with 30 tools, arcs/Bezier handles. A hobbyist with no vector experience bounces. Also: they model lines not regions, so deleting a line leaves orphans; our graph model does better. |
| Enamel pin / cloisonné pin design [known] | The vendor workflow is "send art, get a proof with numbered colour fills and metal lines" - the user judges the FILLED look, not the lines. The filled preview is the primary view. | Fixed palettes of Pantone chips. Not our job (no colour plan). |
| Cricut Design Space upload wizard / image trace [known] | Stepwise wizard (Simple / Moderate / Complex image type), then "select and erase" the background by clicking regions, and a preview before commit. Click-a-region-to-delete is the most learnable edit in consumer software. | Hiding the cut/draw difference; irreversible "continue" steps. |
| vectorizer.ai / Adobe Image Trace [partly known] | Side-by-side original vs result with a draggable split divider; presets plus an expandable advanced panel; result is "just shapes" you can then edit. Adobe's trace panel exposes Paths / Corners / Noise sliders [known]. | Exposing 8 sliders with technical names. Offer 1 slider + 2 named presets; hide the rest. |
| Click-to-segment UIs (SAM demos, remove.bg touch-up) [searched: SAM demos use positive/negative clicks, left/right click, box, "add mask / remove area" modes, incremental corrections] | Positive and negative clicks as the whole vocabulary; each click re-solves locally and instantly; results shown as a translucent mask; remove.bg-style Erase/Restore brushes [known] with a brush-size slider. Maps to our KEEP / IGNORE brushes. | Needing a mode switch before every click (SAM demos' Add/Remove radio). Prefer a quasi-mode: tap = default action, long-press / right-click / modifier = opposite. |
| Colouring-app "tap to fill" [known] | Tap a region, it responds immediately; regions are big targets; the whole thing works with a finger. | Pixel flood-fill leaks across gaps - irrelevant here because our regions are exact. |
| Map editors editing shared boundaries (OpenStreetMap iD, topological editors, QGIS topology tools) [known] | Shared edges are edited once and both neighbours update; vertices snap to junctions; drag a vertex and connected edges follow; validation panel with "issues" you click to zoom; one-click fixes ("connect these nodes", "remove this duplicate"). iD's issues panel is the best model for our review panel. | Vertex-level editing as the primary gesture; too fiddly for non-experts and breaks planarity easily. |
| Game-style "wall toggles" (Slitherlink, Hashi digital versions) [inferred] | Tapping an edge cycles states with a visible tri-state; near-edge hit areas are generous. Good prior art for tap-wall-to-cycle. | n/a |

---------------------------------------------------------------------
## 2. End-to-end flow, screen by screen

Navigation: a persistent 7-step progress rail (Upload, Window, Subject, Draft, Edit, Review, Kit). Steps 1-3 are "setup"; 4-6 are one workspace (Draft/Edit/Review are modes of the same canvas, not separate pages - see s3). Back is always allowed; going back keeps edits and warns only if the change invalidates them (e.g. re-cropping the window).

### Screen 1 - Upload
- Purpose: get one card image and set expectations.
- Sees: a big drop zone / "Take or choose a photo"; a 3-line tips panel (flat on a table, whole card in frame, daylight, no glare; scan at 300 dpi if possible); sample cards (original art only, per repo rule) to try the tool without uploading anything; "Open a saved project file".
- Actions: choose file (or camera on phone), open project.
- System computes (instant, in browser): decode image, EXIF rotate, resolution check, blur estimate (variance of Laplacian), glare/clipping estimate, card-detected-or-not.
- Failure/empty: too small (the demo notes: art panel must be about 600 px wide; message "The art area is only 210 px wide. We need about 600. Try a larger scan." with a "continue anyway (rough)" link); blurry; photo taken at an angle (offer perspective fix in screen 2); HEIC unsupported -> convert in browser or instruct; file > size limit; not an image. Privacy line: "Your image stays in this browser" (if true for the chosen architecture; else state plainly what is uploaded).

### Screen 2 - Confirm the art window
- Purpose: tell the system exactly which part of the picture becomes the 47 x 36 mm art window. Wrong crop poisons everything downstream, so it is a hard gate.
- Sees: the photo with an auto-detected window rectangle (proposed by the interpreter's panel finder), four corner handles plus drag-move, a locked 47:36 aspect ratio (lock icon toggle for "free"), a faint card outline for context, and a mini live preview of the crop at physical scale ("this is 47 mm wide - about the width of a ... ") plus an on-screen ruler showing the window relative to the 2.5 x 3.5 in blank.
- If the photo is skewed: 4-corner perspective handles around the whole card ("Straighten the card") before the window step.
- Actions: Looks right / Adjust / Use whole image instead; rotate 90.
- System: card quadrilateral detection and homography (browser or server); panel detection; suggested rectangle snapped to the frame's inner border.
- Failure: no panel found -> default centred rectangle with a banner "We couldn't find the art box - drag it into place"; art has no border (full-bleed) -> offer "fit subject" in step 3.

### Screen 3 - Confirm the subject
- Purpose: separate subject from background, because that decides the silhouette wire and what the background reduces to. This is the SAM/remove.bg moment.
- Sees: the cropped art with the proposed subject mask as a translucent tint plus outline ("Is this the thing the card is about?"); two big buttons beneath: "Yes, that's it" and "Fix it".
- Fix mode: a brush with two tools, "Add to subject" (green) and "Remove from subject" (red), brush size slider, plus tap-a-region shortcuts (tap a coloured patch to flip it subject/background). Also "no single subject - treat the whole picture as scene" (landscape, full-art cards).
- Also here (collapsed "Also ignore these"): detected texture/caption/noise areas, each a tappable chip with thumbnail ("Texture: fur", "Caption text", "Speckles") defaulting to ignored.
- System: figure/ground (stage 1 + 3 of the pipeline), texture detection; re-solve locally after each stroke in <300 ms for small brush edits.
- Failure: subject close to background colour (known weak spot) -> the tint covers too much/too little; the UI says "Low contrast here - please paint over the subject"; busy painted backgrounds -> offer "Simplify background to 1-2 colours" toggle.

### Screen 4 - Draft pattern (first look at the result)
- Purpose: the "wow, it did something" moment, and set the global complexity before touching details.
- Sees: filled preview (merged cell colours bounded by black wire lines) on the left or full width; original in a split-reveal; ONE slider "Fewer wires <-> More detail" with three labelled detents (Simple ~15, Balanced ~25, Detailed ~40 wires) and, always visible, the live scoreboard: wire count, estimated bench hours, difficulty gauge vs the ceiling of 75, and "issues: N".
- Actions: drag slider; "Looks good, let me fix details" -> editor (same canvas, tools unlocked); Re-pick subject.
- System: precomputed merge hierarchy (stage 2) means the slider only chooses a cut level (stage 4) -> must be instant (no recompute of images, just pick a threshold in a sorted merge list and re-render). Review (rules) re-run on the new cut, also instant (it is a pure function over walls).
- Failure: result has >60 wires even at lowest setting -> "This art is very busy. Try the Simple setting, a cropped detail, or ignoring the background."; 0-few cells -> "Almost nothing survived; the art may be too low-contrast. Try Detail up or fix the subject."; interpretation takes seconds -> skeleton + progress ("Finding outlines... Merging regions... Checking buildability") with a cancel.

### Screen 5 - Edit (same canvas, tools active)
Main workspace; see s3 for the interaction model. Described here as a screen:
- Purpose: fix everywhere the proposal is wrong.
- Sees: canvas; left toolbar (Select/Tap, Keep, Ignore, Add wire, Split, Simplify - 6 icons max); right "Checks" panel; bottom bar with undo/redo, history, view toggles, score.
- Actions: s3.
- System: every operation is a small pure function on the design graph returning a new graph plus review deltas; target latency < 50 ms for any single op at 40 wires.
- Failure: an operation is impossible (would cross a wire, create a sliver) -> the gesture is refused with a non-modal explanation and a shake animation, never a silent no-op ("A wire here would cross wire 7. Delete wire 7 or draw around it.").

### Screen 6 - Manufacturability review
- Purpose: a deliberate pause before generating files: "Will this actually be buildable by you?"
- It is a MODE of the canvas (heatmap view) plus a summary sheet, not a different app.
- Sees: difficulty score (0-100 with the 75 ceiling marked), hours estimate (range, not a point), issue list grouped (Blocking / Hard / Worth knowing), the heatmap overlay, and a "What makes it hard" top-3 breakdown (e.g. "9 wires under 8 mm", "2 tight bends", "40% of time is the dragon's mane").
- Actions: "Fix automatically" per issue and "Fix all safe issues" (safe = reversible and doesn't delete a KEEP-marked feature), jump-to-issue, accept-with-warning toggles for non-blocking items.
- Gate: blocking issues (crossing wires, cell < 3 mm2, groove land < 0.45 mm) prevent Kit generation; "Hard" issues just inform. Difficulty > 75 -> amber banner "Above your ceiling of 75" with one-tap "Simplify to target" (see s3.6), not a block.
- System: the same review module as the CLI (one set of rules); manufacturing report data already exists as JSON.

### Screen 7 - Kit generation and download
- Purpose: produce the zip and teach what to do with it.
- Sees: checklist of kit contents (printable template, cut list, assembly guide, difficulty report/heatmap, STL fixtures) each with a status line; fast items finish at once, STLs show a determinate-ish progress bar per part ("wire-set jig 2 of 5 - OpenSCAD usually 20-60 s per part") and an honest total estimate; a "You can leave this page; we will keep working" note only if server-side; otherwise "Keep this tab open".
- Actions: Download all (zip), download individual files, print template at true size (with a calibration square: "this box must measure 25 mm"), "Back to edit" (kit marked stale on any later edit), Save project file.
- System: package.py; OpenSCAD runs sequentially; cad/verify.py watertight checks. Print the validated/unvalidated labelling: "Bench-tested fixtures" vs "Software-checked only" so we never overclaim (AGENTS rule 2).
- Failure: one part fails -> the rest still ship, failed part has "Retry" and the zip lists it as missing; OpenSCAD unavailable/timeouts -> offer "download pattern data + template now; STLs when ready".

---------------------------------------------------------------------
## 3. Editing interaction model

### 3.1 Design principles
1. Direct manipulation of the thing they can see: walls and cells, never vertices or Bezier handles.
2. One primary gesture (tap), a few secondary ones, no modal tool dance for common cases.
3. Always reversible, always shows the cost delta.
4. The system proposes, the user vetoes: ghost suggestions, not blank canvas.
5. Physics is enforced, not merely reported: the editor cannot produce crossing wires. Un-buildable-but-legal states (small cell, tweezers wire) are allowed and flagged.

### 3.2 Primary gesture: tap a wall
Wall hit target is generous (>= 12 px each side desktop, >= 24 px touch), shown on hover/long-hover.
Tap a wall cycles/chooses via a small popover with three big buttons, because cycling blindly is confusing:
- WIRE (keep as wire)
- MERGE (remove wire, join the two cells - "just a colour change / fold into neighbour")
- plus a small "Details" link (importance: Must keep / Normal / Don't care).
Quick path: a tap on an existing solid wire removes it immediately (merge) with a toast "Merged 2 cells. Undo". A tap on a ghost (suggested, not-yet-wire) wall promotes it to wire. So the two common actions need zero popovers; the popover appears on long-press/right-click for the full menu. This resolves "tap toggles" vs discoverability: default tap = flip, because the visual (solid vs dashed ghost) states what will happen.

Consequence rules:
- Removing a wall merges its two cells; fill becomes the area-weighted colour (shown immediately). If merging yields one cell touching the frame only, fine.
- Removing the wall that is the only connection of a dangling wire end: system also removes the orphan chain (a wire not enclosing anything) and says so in the toast.
- Promoting a ghost wall: it splits a cell; if it creates a cell < 3 mm2 it still goes in but is flagged red immediately with one-tap fix "undo" or "also merge sliver".

### 3.3 Other operations and their gestures (6 tools, quasi-modal)

| User intent | Gesture | Under the hood (op) |
|---|---|---|
| Delete wire | tap solid wire (default); or select + Delete key | delete_wall(s) |
| Add wire back / accept suggestion | tap ghost wall | add_wall(from ghost) |
| Merge regions | tap wire between them (= delete). Also: drag from one cell into the neighbouring cell ("drag across the border") merges them; multi-merge by painting a stroke over several cells ("scribble to merge"). | merge_cells(a,b,...) |
| Split a region | Split tool: drag a line across a cell from edge to edge; endpoints snap to existing walls/junctions; a straight-by-default stroke is smoothed to a gentle curve (min radius enforced). Stroke that doesn't reach the boundary extends to the nearest wall with a preview. | add_wall(polyline) |
| Add a feature that is not in the proposal (e.g. an eye the system missed) | Add wire tool: draw a closed small loop or stroke; the closed loop becomes a new cell if it lies inside one cell (island). Islands inside a cell are allowed (they are closed wires). | add_wall / add_island |
| Preserve a feature | Keep brush (heart/lock icon): paint over it or lasso; cells/walls in the area get importance=must_keep, shown with a lock badge; they survive slider changes and "simplify". | set_importance(area, keep) |
| Ignore a feature | Ignore brush (eraser icon): paint or lasso; walls with low evidence inside are removed and mark ignore so regeneration won't bring them back. Same as "remove texture here". | set_importance(area, ignore) + delete_walls |
| Simplify geometry | Tap a wire -> "Smooth" / "Straighten"; or Simplify tool on a lasso area / or the global "Simplify" button; also affects tight bends: "Relax bend" fix. Never needs handles. | simplify_wall(id, tol) |
| Review concerns | Click a hotspot badge -> popover with problem + fixes (s3.6). | n/a |

Quasi-modes: hold Alt/two-finger-tap to invert (tap on a wire = restore instead of delete etc.). Esc/two-finger tap cancels a stroke. The toolbar is 6 icons with tooltips and also a "?" overlay of gestures; first-time coach marks show tap-a-wire only (the other tools are introduced after the first edit).

### 3.4 Ghost walls (suggestions)
The merge hierarchy contains walls that were cut by the current detail level. Show the top-N most valuable cut walls (importance x evidence, subject to physical feasibility) faintly as dashed lines in the wire view, labelled by value ("adds an outline of the beak, +1 wire, +20 min"). Tap = accept. They respond to the slider. Rules: max ~10 ghosts on screen at once (strongest first) to avoid visual noise; a "Show more suggestions" toggle; ghosts that would violate a hard physical rule are never shown (not even disabled). Ghosts replace the need for the user to draw in most cases; the Add-wire pen is the fallback.

### 3.5 Views
Three layers, user-toggled with a segmented control plus an opacity slider for the original:
1. FILLED (default): flat merged colours of each cell with black wire lines over them - what the card will look like. Cell colour is sampled; show a fill cell number on hover/press for build planning (not a colour plan deliverable).
2. WIRE: white/neutral cells, wires coloured by wire id; ghosts visible; heatmap-ready. Better for deciding topology.
3. ORIGINAL: the photo at 0-100% opacity under the pattern. Peek (press-and-hold a button / hold spacebar) shows original fully for quick comparison; a split-slider compare mode as in vectorizer.ai [known].
Plus overlays: Heatmap (difficulty), Issues (badges), Cell sizes (tint cells < 3 mm2 and 3-6 mm2), Importance (keep/ignore areas).
Zoom/pan: pinch/scroll wheel; at physical scale a tiny wire line is 0.28 mm; the display must render the wire at a legible screen thickness and not true scale by default, with a "true size" toggle.

### 3.6 Manufacturability inline
- Hotspots: pulsing small badges at the problem location (not whole-wire recolouring only), with shape+colour+icon coding (s4.2). Types: crossing (blocking), cell too small (blocking), land too thin (blocking), short wire < 5 mm (tweezers), tight bend, long unsupported straight (does not stand unaided).
- Running scoreboard in the bottom bar always visible: Wires 24 | Difficulty 58/75 [bar with tick at 75] | ~6 h 30 | Issues 2 (1 blocking). Numbers animate on each edit, with a +/- delta chip ("-0.8 h") for ~2 s, which teaches cause and effect.
- Issue popover with one-tap fixes ("Fix" always previews first, a ghosted before/after, then Apply; Apply is undoable):
  - Tiny cell -> "Merge into neighbour" (picks the neighbour with most similar colour / shared longest wall).
  - Short wire -> "Remove" or "Join to neighbouring wire" or "Lengthen into a loop".
  - Tight bend -> "Smooth bend" (radius up, geometry shift bounded).
  - Land too thin -> "Move wires apart" (local nudge) or "Merge cells".
  - Crossing (only possible from imports) -> "Split at crossing into T-junctions" or "Delete the weaker wire".
  - Difficulty over target -> "Simplify to target": greedy removal of lowest (importance per bench-minute) walls that are not KEEP, previewed as a list of N walls highlighted, with a "this removes: ..." summary.
- Rule: auto-fixes never remove KEEP-marked items without asking.
- Estimated bench time is shown as a range with a "Calibrate" link (the model is uncalibrated; label it "estimate, not measured", per the validation rule).

### 3.7 Undo/redo, history, autosave, regeneration safety
- Every action is an op record (matches ROADMAP: operations as data, e.g. {"op":"merge_cells","a":4,"b":7}) appended to an ordered list; undo/redo moves a cursor; unlimited depth (ops are tiny); Ctrl/Cmd-Z, Shift-Z, and on-screen buttons (also shake/two-finger-tap-undo on touch is risky; use buttons).
- History panel: a readable list ("Merged cells 4 + 7", "Added wire w031", "Kept: eye region"), tap an entry to scrub the canvas to that point (preview), "Restore here" truncates or forks. Replayable because it is ops + the stored RawGeometry/seed.
- Batch: a drag stroke over many cells = ONE history entry.
- Autosave: after every op (debounced 500 ms) to local storage (IndexedDB); a "Saved just now" status; crash recovery on reload with "Restore your last session?".
- Regeneration safety: edits are stored as ops anchored to stable IDs (cells/walls survive regeneration, per design.json goals). Changing the detail slider AFTER edits: the slider adjusts only the un-edited portion; every wall the user touched (and all KEEP/IGNORE areas) is pinned. A chip says "12 edits are pinned. Reset slider region / Unpin all". If an op's target ID disappears after re-interpretation (e.g. subject changed) it becomes a "stale edit" in a list, not silently dropped.
- Changing subject mask or window invalidates the graph: warn "This restarts the draft; your 12 edits will be kept as suggestions where they still fit" (best-effort replay by geometric match, with a report).

### 3.8 ASCII wireframes

Desktop editor (>= 1024 px):

```
+--------------------------------------------------------------------------------------------+
| PokeCloisonne   [1 Upload]-[2 Window]-[3 Subject]-[4 Draft]-[5 Edit*]-[6 Review]-[7 Kit]   |
|                                           Project: Lighthouse   Saved just now  [Save file]|
+------+---------------------------------------------------------------+---------------------+
| TOOLS|  View: (Filled)(Wire)(Heat)   Original [-----o---] 30%  [Peek]  |  CHECKS             |
|      |                                                               |  Score 58/75  OK    |
| [ ]  |   +-------------------------------------------------------+   |  ~6h 30m (est.)    |
| Tap  |   |  . . . .  ___                      \  |  /             |   |  ------------------ |
|      |   |        (  cloud )   <- ghost (dashed)  ( sun )          |   |  BLOCKING (1)       |
| Keep |   |   ______\__/____                    /  |  \             |   |  (!) Cell < 3 mm2   |
| (<3) |   |  |    /\     /\   <- hotspot [!]                        |   |      [Merge cell]   |
|      |   |  |   /  \___/  \      lighthouse                        |   |  HARD (3)           |
| Ign. |   |  |  | [] || [] |                                       |   |  (~) Short wire w12 |
| (x)  |   |  |  |____||____|   (filled colour cells)               |   |      [Remove][Join] |
|      |   |  ~~~~~~~~~~~~~~~~~~~~~ waves ~~~~~~~~~~~~~~~~~~~~~~~    |   |  (~) Tight bend w7  |
| Add  |   +-------------------------------------------------------+   |      [Smooth]       |
| wire |                                                               |  SUGGESTIONS (6)    |
|      |                                                               |  + door outline     |
| Split|   Detail:  Fewer ---------o------------------- More          |    +1 wire +12 min  |
|      |            Simple   Balanced   Detailed     (12 edits pinned) |  [Fix all safe]     |
| Smooth|                                                              |  [Simplify to 75]   |
+------+---------------------------------------------------------------+---------------------+
| Wires 24 | Cells 17 | Difficulty [#####-----|] 58 (limit 75) | Issues 4 | (Undo)(Redo)(History)|
+--------------------------------------------------------------------------------------------+
```

Phone portrait editor (<= 600 px):

```
+---------------------------+
| < Edit    Score 58/75  ... |
+---------------------------+
| [Filled][Wire][Heat][Orig]|
|                           |
|     (canvas, pinch/pan)   |
|         [!]   . . .       |
|                           |
|  Tap a wire to remove it. |   <- coach line, then hidden
+---------------------------+
| Detail  Fewer --o-- More  |
+---------------------------+
| (Tap)(Keep)(Ign)(Add)(Cut)|  <- bottom toolbar, 48px targets
| [Undo][Redo]  4 issues ^  |  <- swipe up: Checks sheet
+---------------------------+
```

Wall popover (long-press / right-click):

```
        +--------------------------+
        | Wall w014  (strong, 41mm)|
        | (o) Keep as wire         |
        | ( ) Merge cells          |
        |   Importance: Must|Norm|Don't care
        | [Smooth] [Straighten]    |
        +--------------------------+
```

---------------------------------------------------------------------
## 4. Touch vs desktop; accessibility

### 4.1 Touch/mobile
- Phone is primarily a capture + review device; full editing works on tablets and desktop. Be honest: a 47 x 36 mm window with 24 wires on a 6" phone is editable only with zoom. Design the phone editor for tap-wall, merge, keep/ignore and the Checks sheet; drawing precise Split strokes is allowed but secondary.
- Targets >= 44-48 px; wall hit-testing via a pre-built spatial index with expanded stroke width; when several walls are within finger radius, a "magnifier" loupe popup appears offset from the finger (standard iOS pattern) and the wall closest to the loupe centre is chosen on release.
- Gestures: one finger = tool action; two fingers = pan/zoom always (never conflict); no hover-dependent features (hover tooltips have tap equivalents); no right-click-only features (long press equivalent); undo as button.
- Pointer Events everywhere (pen, touch, mouse unified); disable browser pull-to-refresh and double-tap zoom on the canvas (touch-action: none).
- Camera capture: use native file input with capture to get the OS camera; guide overlay is optional (card frame guide is only possible with getUserMedia; skip for MVP).
- Desktop adds: hover highlights, keyboard shortcuts (T/K/I/A/S, Delete, Cmd-Z, Space = peek, +/- zoom, Tab cycles through issues), and a wider Checks panel.

### 4.2 Accessibility (colour is central)
- Never colour alone: every overlay state has a distinct shape/icon/pattern and a text label. Wire states: solid vs dashed vs dotted; issue badges use shape (circle, triangle, diamond, square) + glyph (!, ~, x) not just red/amber/blue.
- Heatmap: use a perceptually uniform, colour-blind-safe sequential ramp (e.g. viridis or a luminance-monotonic blue-to-yellow), not red-green; add a numeric legend and a "show as contours/hatching" option; an in-panel list gives the same information as text.
- Cell fills ARE the artwork colours, so they cannot be recoloured. Provide for colour-blind users: (a) cell numbers and outlines on demand; (b) a "simulate colour-vision deficiency" preview is not needed, but a high-contrast mode that draws wires with white halo + black core so they read over any fill; (c) wire overlays use a halo so they stay visible over red, green or dark fills; (d) hover/press on a cell shows its sampled colour name and hex.
- The wire/ghost/keep/ignore overlays pick from a palette validated against deuteranopia/protanopia/tritanopia (test with a CVD simulator in design review), and are paired with pattern fills (hatch = ignore, dot = keep).
- Keyboard: every canvas operation reachable without a pointer: Tab/arrow keys to move a focus ring across walls and cells (ordered by position), Enter to open the popover, shortcuts for the verbs, issue list is a real list with buttons; screen-reader text: the Checks panel and history are plain DOM with aria-live announcements ("Merged cells 4 and 7. Wires 23, difficulty 55"). The canvas has an equivalent "Wires" table view listing walls with length, state, issue (also useful for everyone).
- Respect prefers-reduced-motion (no pulsing hotspots, no animated score deltas), prefers-color-scheme (dark UI with a neutral mid-grey canvas background so cell colours are judged fairly - note that canvas surround affects colour perception; offer a neutral grey), text >= 16 px, contrast >= 4.5:1 for UI text, zoom to 200% without loss.
- Cognitive accessibility: plain words ("Merge" not "Collapse region"; "Wire" not "path"), jargon glossary on tap (land, groove, cell).

---------------------------------------------------------------------
## 5. Performance expectations

| Operation | Target | Notes |
|---|---|---|
| Tap/hover feedback, toggle wall, merge, undo/redo | < 50 ms (instant) | Pure functions on a small graph (<= ~300 walls); no network |
| Detail slider drag | 60 fps re-render; review recompute < 30 ms | Merge hierarchy precomputed; slider picks a cut |
| Split/add wire (snapping, planarity checks, review of local region) | < 150 ms | Local re-validation only (incremental), full re-review on commit |
| Brush edits on subject mask | < 300 ms per stroke | Needs a fast local segmentation or a precomputed superpixel graph; brush picks superpixels, not pixels |
| Image decode + crop + preview | < 1 s | Browser |
| Window/panel detection | 1-3 s | Interpreter stage; skeleton shown |
| Full interpretation (stages 1-5) | 3-20 s | Show staged progress with labels; cancellable; image downscaled to ~1000-1500 px |
| Heatmap/difficulty render | < 200 ms | From report JSON in browser, not server PNGs (ROADMAP note: editor wants data) |
| Kit: templates, cut list, guide, SVG/PDF | 1-5 s | |
| STL generation (OpenSCAD) | 20-60 s per part, minutes total, sequential | Determinate-ish progress by part count, per-part time estimate from past runs, partial availability (download parts as they finish), cancel, and resumability |
Rule: anything that can be a pure function of the design graph runs in the browser; heavy image/CAD stages are jobs with progress, cancel and retry. Never block the editor on a job: edit while STLs are stale-flagged.

---------------------------------------------------------------------
## 6. Persistence: local-first versus accounts

Recommendation: local-first, no accounts for MVP and likely for v1 (aligns with owner decision "free and private, nothing uploaded").
- Working state: IndexedDB (project record = project.json equivalent: parameters, ops list, the source image blob, interpreter outputs so edits replay). Autosave per op. Multiple projects listed on the home screen with a thumbnail.
- Durability warning: browser storage can be evicted (Safari ITP evicts after ~7 days of no interaction for non-installed sites [known]; private mode wipes). Request navigator.storage.persist(); show "Stored only on this device" badge; prompt "Save project file" after the first edit and before Kit download; nudge periodically.
- Export/import: a single `.pcproj` file (zip: project.json with ops, source image, interpreter outputs, thumbnail; the same structure as projects/NAME/ in DESIGN_DIRECTION s8 so the CLI and the web app are interchangeable - CLI can open it, web can open CLI projects). Versioned schema + migration. Drag the file into the Upload screen or "Open project".
- Cross-device: send yourself the file. Optionally later: File System Access API where available for "save to this file" autosave; cloud sync.
- Accounts: add later only if (a) hosted job processing needs quotas/abuse control, (b) sharing/gallery/commenting is wanted, (c) users lose files and complain. Then use passwordless email magic-link or OAuth, and keep accounts as a sync layer ON TOP of the same project file format - never the only copy.
- Privacy copy must state the truth per architecture: if server interpretation is used, the image is uploaded and (say how long) retained.

---------------------------------------------------------------------
## 7. Front-end stack and canvas technology

Constraints: solo maintainer; Python/OpenCV/shapely reference pipeline already exists; owner wants free, private, no hosted models; ~15-60 wires and ~20-80 cells, so tiny scene; need exact vector geometry, hit testing by wall, crisp zoom, print/SVG export, accessible DOM.

Recommendation: **Plain SVG (inline, rendered by the framework) + Pointer Events, with a thin custom interaction layer; Canvas 2D only for the raster layers (photo underlay, heatmap) as a sibling `<canvas>` or `<image>`.** Framework: **Svelte (SvelteKit in SPA/static mode) or Preact+signals; TypeScript.** I'd pick Svelte 5 + TypeScript + Vite (static output; little boilerplate; reactive stores map well to an op-log state; small bundle); React is fine if the maintainer already knows it - decide on familiarity, not features.

Justification:
- Scene size is tiny: SVG handles thousands of elements; per-element hit testing, CSS hover/focus states, ARIA labels, keyboard focus and `<title>` come free; this is the single best accessibility result.
- Walls are paths: native stroke-width hit areas (a transparent wider "hit" path per wall) give generous touch targets cheaply; `vector-effect: non-scaling-stroke` keeps wires legible when zoomed.
- Cells are paths with `fill`: the filled preview is native; pointer events on fills give tap-a-cell merge/keep.
- Export is trivial: the pattern IS an SVG (master_pattern.svg already is the product), same serializer path as the CLI output; screenshot/print are free.
- Pan/zoom = viewBox transform (or a `<g>` transform); use pointer capture; a ~100-line helper beats a library.
- Geometry algorithms are not rendering problems: use shapely-equivalents in TS: **polygon-clipping**, **martinez**, **turf** subsets, **flatten-js**, **paper.js's path booleans only if needed**, **clipper-lib/js-angusj-clipper** for offset (min land/gap checks). Keep the authoritative rules in ONE implementation: either (a) run the existing Python review in the browser via **Pyodide** (heavy: numpy+shapely+cv2 wasm sizes are large, shapely may not be available; risky), (b) port the review/simplify operations to TypeScript with the Python as a test oracle (golden-file tests over the same inputs; contributes ~1-2 weeks but gives instant editing), or (c) call a local/hosted Python API for each op (latency 100-500 ms; not instant, needs network). Recommendation: (b) for edit-time validation (small, pure geometry: planarity, min land, min cell area, short wire, bend radius), keep Python authoritative for interpretation and CAD, and check parity in CI. Until then, (c) with optimistic UI is the stopgap.
- Image analysis in browser: OpenCV.js (~8-10 MB wasm; lazy-loaded) or onnxruntime-web with a small segmentation model if/when needed; but owner said "no hosted models; optional local rembg", so MVP = server/local Python does interpretation, browser does editing. Consider a Python "interpret" endpoint that can also run on the owner's machine (`localhost`), which is how a free/private service can exist: the web app talks to a local helper OR to a hosted container. Hosting is the owner's call (Cloudflare Containers evaluated in ROADMAP) - the front end should depend only on a small job API: POST image -> job id; GET job -> progress + result JSON; POST pattern -> kit job.

Why not the alternatives:
- Canvas 2D (Konva/Fabric): more perf headroom than we need; no DOM accessibility; hit testing on thin curves needs custom work (Konva has hit graphs, okay, but wide hit strokes and keyboard focus are manual). Use only for raster layers.
- WebGL/PixiJS: overkill; a speed answer to a question we do not have; worse for crisp vector text/lines and a11y; larger maintenance burden.
- Paper.js: excellent boolean ops, hit testing, path offset-ish helpers, and its own scene graph on Canvas. Reasonable alternative if we want its geometry (path.getNearestLocation, boolean ops, flatten, smooth). Cost: second source of truth (its scene vs our graph), imperative API, not reactive; a good fit if the maintainer prefers imperative drawing code. Can be used headless for geometry only.
- tldraw: whiteboard framework with its own document model, shapes and UI; excellent undo/selection but its model (free shapes, arrows) fights a planar graph; licence/watermark considerations for production use [known: tldraw SDK has a licence requirement for commercial use]; heavy. Avoid.
- Konva/Fabric: object-per-shape canvases oriented to free-form drawing; same mismatch.
- Web Components / vanilla: viable for tiny apps, but reactive state across 3 panels + history is easier in Svelte.

State architecture: a single immutable DesignGraph + ops log (matches ROADMAP rules: operations are data, stable IDs, validation returned with each op); derived stores for review, score, hours; history = array of ops + cursor; serialization = project.json. Test the op reducer headlessly (no DOM) with golden fixtures from the Python implementation.

Build/hosting: static site (any CDN), PWA/service worker for offline editing after first load (nice with local-first), Web Worker for geometry/validation to keep the UI thread free, wasm only if needed later.

---------------------------------------------------------------------
## 8. Challenging assumptions: traps, MVP, metrics

### 8.1 Requested features that are traps for the first release
1. **Free vertex/Bezier editing and "simplify geometry" as a hands-on tool.** Users with no CAD experience will break formability. Offer smooth/straighten as one-tap fixes only.
2. **A split-by-stroke tool with full snapping/curve fitting.** It is the hardest op (planarity, snapping to junctions, min radius, sliver prevention). Substitute for MVP: Ghost walls (accept suggested splits) + "Add wire" limited to straight polyline between two points on existing walls. Free-hand split later.
3. **Lasso keep/ignore with arbitrary shapes.** The 80% case works with tapping cells ("keep this cell/its walls", "ignore this region") - cell-based selection needs no lasso. Brush later. (A brush over superpixels is a good v1.5.)
4. **Live global regeneration after edits.** Trap: either destroys edits or confuses. MVP: slider is only available BEFORE editing and thereafter only affects un-pinned parts with an explicit "pinned" chip; or simply lock the slider to a "Start over at this level" button once edits exist.
5. **Three-state wire/colour/gone verdict.** Because colour plan is dropped, two states (wire / no wire) suffice; a third state is a UI burden with no downstream consumer.
6. **A subject-mask paint editor (screen 3) in MVP.** Real risk: it duplicates the whole editor for another layer. MVP: subject confirm = yes/no + "tap background regions to mark as background" using the same tap-cell model; or the choice of 2-3 alternative proposals (SAM-like candidates) as thumbnails to pick from ("which of these outlines is right?"). Choosing between proposals is much cheaper than painting.
7. **Accurate bench-time estimate.** It is uncalibrated (VALIDATION_LOG open). Show a range, label it an estimate, and use relative language ("about like the lighthouse demo") until measured. A fabricated precision is a trust risk.
8. **True-physical-scale WYSIWYG, colour-accurate fill preview.** Photo colour is unreliable; resin colours differ. Label "colours approximate".
9. **Phone-first editing.** Phone = upload/review/download; full editing tablet/desktop in MVP.
10. **Accounts, sharing galleries, community patterns.** Out of scope; the file export covers sharing.
11. **In-browser STL generation.** OpenSCAD wasm exists [known] but adds risk (2021.01 compatibility is a rule); keep a job.
12. **Complete painterly/photo input quality.** Known weak (docs). Do not promise it; set expectation on Screen 1 and show a quality estimate; funnel to "this works best with flat-colour art with outlines".

### 8.2 MVP editor: smallest operation set that makes a wrong draft fixable
Because the draft is wrong in only a few ways: (a) a wall is wire but should not be, (b) a wall should be wire but is not, (c) a feature is lost or noisy, (d) the whole is too busy/hard.
MVP operations (5, all tap-level, all expressible as graph ops):
1. **Tap a wire -> remove it** (merge cells). [fixes a]
2. **Tap a ghost -> accept as wire.** [fixes b; ghosts come from the merge hierarchy, so no drawing needed]
3. **Keep / Ignore a cell or wall by tap** (long-press menu). [fixes c; pinned across regeneration]
4. **Detail slider** (before editing, and "pin-aware" afterwards or reset-on-use). [fixes d]
5. **One-tap fixes for blocking issues + "Simplify to target"** (each is a composition of ops 1-3 plus smooth). [fixes d and manufacturability]
Plus non-negotiables: undo/redo, autosave, view toggle (filled/wire/original), score+issues panel, project file export/import.
Deferred: free-draw add wire, split stroke, lasso/brush, vertex tools, history scrubbing UI (keep the log, defer the panel), perspective correction UI (can require a straight photo for MVP and just tell the user).
Pre-MVP precondition: the interpreter must return the merge hierarchy and ghost candidates with evidence/importance; without those (only a final pattern), the MVP editor collapses to delete-only, which fixes half of the errors.

Lowest-risk build order: read-only viewer of design.json (filled/wire/heatmap) -> delete + undo + score -> ghosts accept -> keep/ignore pinning -> fixes -> slider -> add-wire straight -> split.

### 8.3 What to measure
Instrumentation must be local-first and opt-in (privacy decision: nothing uploaded). Log to the project file; offer "Send anonymised stats / this project to the maintainer" explicitly. For the owner's own testing: keep the log automatically.
- **Edits-to-acceptable (the core metric from DESIGN_DIRECTION s6):** number of ops, and wall-clock time, from first draft to "Generate Kit"; split by op type (delete/accept/keep/ignore/other). Target: median <= 10 ops and <= 5 minutes for flat-colour art; investigate any project > 30 ops.
- **Undo ratio:** undos / ops (high means tools surprise people) and "revert-to-draft" rate.
- **Acceptance rate of suggestions:** ghosts accepted / shown; auto-fix applied / shown; "Simplify to target" outcomes (does the user then undo?).
- **Slider behaviour:** final detail setting vs the system default; how often it is moved after edits (pinning confusion).
- **First-draft quality:** boundary precision/recall of draft versus the final accepted pattern (an automatic proxy using the final pattern as ground truth: this is free supervision - collect (art, draft, final) triples locally to train/evaluate the interpreter; reference pairs from the repo's original art too).
- **Funnel completion:** upload -> window confirmed -> subject confirmed -> kit downloaded; drop-off screen. Window/subject correction rate tells which interpreter stage is weakest.
- **Manufacturability calibration (the real truth):** user-reported actual build hours and success versus predicted score/hours; per-wire "I could not form this" flags. Without this, the difficulty score is unfalsifiable. Add a post-build "How did it go?" form linking to the project file.
- **Usability checks:** 5 first-time hobbyists, think-aloud, task "make this card buildable"; success = completes without help; time-to-first-edit; whether they discover tap-to-remove without coaching.
- **Performance:** op latency p95 (<50 ms), interpretation time, kit time per part.

---------------------------------------------------------------------
## 9. Open questions for the owner
1. Hosted vs local-helper architecture: "nothing uploaded" (s10 decision) vs a hosted site at pokecloisonne.abbydavid.com. If hosted, is uploading the card photo to a container acceptable with a stated retention policy?
2. Do cells need colour semantics beyond display (e.g. two colours merged -> blended)? If not, drop the third verdict.
3. Is the owner the first user (hobbyist with bench validation) - if so prioritise desktop/tablet editor and the edit-log for measuring edits-to-acceptable over a phone-polished flow.
4. Will the interpreter expose the merge hierarchy and ghost candidates in JSON (design.json today is a derived view)? The editor depends on it.

## 10. Sources consulted [searched]
- Glass Eye 2000 overview and review pages: delphiglass.com listing; omidsaffari.com review; glass-eye-2000.pages.dev; alternativeto.net (low-quality sources, shallow).
- Paint-by-numbers generators: madegooddesigns.com/tools/paint-by-numbers, vectorizer.io FAQ, mimi-panda.com segment merging, magichour.ai.
- SAM-style click UIs: Hugging Face Spaces for MobileSAM, EdgeSAM, EfficientSAM, Segment Anything WebGPU; voxel51 click segmentation docs.
- Vector shape merge tools: Linearity Curve, Carveco, Kittl, Figma shape builder pages.
- Internal: docs/DESIGN_DIRECTION.md (s4,5,6,8,10), docs/ROADMAP.md (Pattern editing), AGENTS.md, projects/demo/previews/preview.png.
