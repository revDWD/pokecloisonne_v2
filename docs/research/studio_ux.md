# Cloisonne Studio: UI/UX implications (research only)

Date 2026-12-05. Investigator: UX. Nothing in the code was changed.

Labels (AGENTS.md rule 4): **[code]** read in this repository; **[source: URL]** from a web
page I searched (search summaries, not hands-on use); **[opinion]** my judgement. Mock-ups use
only invented subjects (a leaf, a fish, a lantern); no franchise art.

Read: AGENTS.md, UX.md (both feedback rounds), research/ux.md, PRODUCT_REVIEW.md, DECISIONS.md,
ROADMAP.md, `web/index.html`, `web/src/main.ts`, `core/graph.ts`, `core/session.ts`, and the
head of `core/crop.ts` / `engine/ingest.ts`.

---------------------------------------------------------------------
## 1. Today's flow, and what generalises

Flow [code, `index.html`]: `#start` (choose outline / demo / open project / resume) ->
`#crop` (drag a box, live "how it will sit on the card" preview, optional lock to 47 x 36 mm,
quality line, "Make the pattern") -> `#editor` (canvas + sidebar) -> kit zip. Review, tools
and views are modes of the one editor canvas, not pages [code, UX.md].

State model [code, `session.ts`, `graph.ts`]: a project is `{ink mask, ops[]}`. The design is
derived from ink + `add_stroke` ops; every other op names a place in mm. Seven ops exist:
`set_level`, `set_wall`, `reset_wall`, `add_stroke`, `merge`, `set_color`, `set_style`.

| Piece | Generalises unchanged | Needs a parameter | New for Studio |
|---|---|---|---|
| Start screen: file chooser, demo, open, resume | Open / resume / demo | Accepts more kinds; the sentence "start from a clean outline drawing" is wrong for Studio | Piece chooser; input triage |
| Crop box with quality line | Drag, move handle, any shape, evenly scaled, 600/300 px rule (D14) | The target is `CARD.window` (47 x 36 mm) and the card preview canvas is hard-wired (`main.ts` uses `CARD` in crop preview, card preview and views) -> a **piece profile** (shape, size mm, border wires, wire size) | Cutout/background removal as an alternative to a rectangle; "subject" selection |
| Pattern + detail slider | **Unchanged.** Slider is a cut of the merge hierarchy; stops come from `levelStops` | None | Slider stays per-candidate; a regional slider is optional later |
| Tap a line (wire <-> no wire), pinned | **Unchanged.** Ops name mm places | None | Provenance tint (section 3.4) |
| Draw wire, merge, colour, undo/redo, views (pattern / wires / original) | Unchanged | "Whole card" view becomes "Whole piece" | |
| Quiet review ("Manufacturability review (N to check)") | Unchanged; stays opt-in | Limits come from a process profile, not card constants | |
| Kit export and "Save editable project" | Pattern, template, cut list, build sheet | Fixtures are card-specific (ROADMAP D): Studio kits start with pattern/template/cut list; stamp tooling only for profiles that have it | "Candidate" metadata in the project file |
| Autosave / resume, project file | Unchanged mechanism | Project format bumps (`pokecloisonne-project/0.3` is checked strictly in `deserialize`) | Stores which candidate/style/AI inputs produced the base ink |

Read-out [opinion]: the editor core (slider, tap, ops, quiet review) is already
piece-agnostic. The card is baked into the crop screen, the previews and the kit. Studio is
mostly a new **front half** (choose piece, bring art, get a base ink) feeding the same back
half. That matches D18 and D15: whatever the AI does must end as ink + ops.

---------------------------------------------------------------------
## 2. The Studio flow

### 2.1 One idea

The AI's only job is to **hand the maker a base ink (a drawing of where wires could go) that
is closer to "ready" than a blank page**. After that the existing editor takes over. The
owner's metric (fewer edits from "very close" to "ready") is therefore the success measure for
every candidate and style; count edits per accepted candidate [opinion].

### 2.2 Steps

1. **Choose the piece.** Cards stay one tile among a few: "Trading card (2.5 x 3.5 in)",
   "Round pendant", "Rectangle / plaque", "Custom size". Each shows its outline to scale and
   what the kit will contain ("pattern and cut list only" vs "with stamping tools"), so the
   limits are honest before any work. Remembered per browser. Default selected = last used.
2. **Bring the art.** Drop a file or paste; SVG, PNG, JPEG, camera capture on tablet.
3. **Triage** (section 2.3). One plain sentence plus a recommended route, never a hard block
   except below the resolution refusal (D14).
4. **Frame it.** The existing crop screen, parameterised by piece; plus "Remove background"
   as an optional step only for photos/illustrations (section 2.6).
5. **Make patterns.** Line art: one pattern, instantly, as today (no AI, no gallery). Anything
   else: the **candidate gallery**.
6. **Pick, then edit.** Choosing a candidate drops into today's editor with a banner "Starting
   point: Candidate 3 (Bold shapes). You can come back to the others."
7. **Review and kit**, unchanged.

Rule [opinion]: **line art never sees the gallery.** The owner's bench loop works from clean
outlines (D11); the product must not get slower or noisier for the case that already works.
The gallery is the path for "not an outline yet".

### 2.3 Triage

Run in the browser on the loaded pixels in <1 s (cheap statistics: colour count after
quantising, share of near-white, edge/stroke width histogram, alpha, SVG element census). The
message is a *suggestion with an override*:

| Detected | Message | Route offered |
|---|---|---|
| Few dark strokes on near-white, closed shapes | "This looks like line art." | Straight to crop -> pattern (today) |
| SVG with strokes only | "Line drawing (SVG)." | Same; vector crop |
| Flat colours, <= ~12 colours, hard edges | "This looks like a logo or flat illustration." | Candidates built from colour regions |
| Soft shading, many colours, noise | "This looks like a photo or painting." | Warn: "photos need simplifying; expect more editing"; candidates with a Simplify preface |
| SVG that wraps a bitmap | "This SVG is a picture inside a wrapper." | Treated as a raster |
| Under 300 px selection | Refuse (D14) | |

Never auto-select a route silently: show the sentence and a "Not right? Treat it as: line art
/ flat colours / photo" menu [opinion]. A wrong guess on a cheap local heuristic is
inevitable, so the override is part of the design, not an afterthought.

### 2.4 The candidate gallery

Questions: how many, what each shows, how compared.

- **How many: 4, with a "Show 4 more" link.** Reasoning [opinion]: the owner asked not to
  overwhelm; the gallery's job is to choose a *direction*, not to browse. Firefly shows
  a small set of variations per prompt and Illustrator's Image Trace gives a short preset
  menu [source: https://helpx.adobe.com/illustrator/desktop/manage-objects/traces-mockups-symbols/image-trace-presets.html]
  (preset names include High/Low Fidelity Photo, 3 Colors, Sketched Art, Silhouettes,
  Line Art, per the Lynda summary I found: https://www.lynda.com/Illustrator-tutorials/Work-presets/664817/686136-4.html;
  I could not confirm per-preset settings). Four also fits a 2 x 2 grid at a readable size
  on a laptop. Candidates must be **different in kind**, not seeds of the same setting
  (otherwise the gallery wastes the maker's time).
- **What each tile shows:**
  1. The **filled preview** (cell colours, thin wire lines), the same rendering as "Pattern"
     view, at the target piece's shape. The maker judges the filled look (research/ux.md
     enamel-pin finding).
  2. A **ghost of the original** on hover/press-and-hold (the "Original" view already exists).
  3. **Wire count** and cell count, in the editor's existing words ("38 wires, 41 cells").
  4. A **one-line strategy in maker language**, not a score: "Keeps the outline of the
     fish and its fins; drops the scales." "Follows the strongest colour edges; keeps
     the small highlights." "Large shapes only: fewest wires."
  5. No "quality score", no minutes, no percentages (AGENTS.md rule 4: uncalibrated numbers
     are not shown as fact; D28: no wire budget/tiers).
- **How compared:** a side-by-side **two-up** (pick any two) with a draggable split divider
  over the original (vectorizer.ai-style, from research/ux.md [partly known]), plus a shared
  zoom. Compare = "which would I rather correct?" Not a ranking.
- **Quietness:** gallery tiles show *no* manufacturability markers. A single quiet line under
  the grid: "Checks run after you choose." (review mode stays opt-in.)
- **Detail slider on the gallery:** one slider above the grid ("Fewer wires / More detail"),
  moving all four tiles together via each candidate's hierarchy. It is the editor's slider
  brought forward; it keeps the owner's core control central. Tiles re-render in <200 ms
  (budget, section 5).
- **Order:** no "best first" ranking implying a score; fixed order by strategy name and
  remember last choice.

### 2.5 Style picker (the "style engine")

Position: **a step after choosing a candidate shape, not part of generating it** [opinion].
Reason: today's styling pass is an experimental checkbox that "doesn't follow the preview
yet" [code/ROADMAP C]; styles are best understood as *transforms of an already-chosen
pattern* (smoothing, corner rounding, wire flow), which is what `set_style` already is.

- Placement: a "Style" row in the editor sidebar beside the slider: tiles for *None* (default),
  Traditional, Flowing (Art Nouveau-ish), Angular (Stained glass), Minimal, Cartoon...
  Each tile is a small live preview **of the current pattern**, not stock art.
- **Strength control:** one slider "Subtle <-> Strong" (ROADMAP C asks for it).
- **Preview before commit:** hovering/pressing a tile previews it on the main canvas; commit on
  click. A "Compare to before" toggle (hold) shows the pre-style pattern.
- **Names:** style names must be maker words describing the *look of the wire* ("Flowing
  curves", "Straight and angular"), with the art-historical label as a subtitle at most.
  Avoid implying that the system knows an art tradition's rules: a style is a transform
  set, not authenticity [opinion].
- **Honesty (rule 4):** every style tile is labelled "Appearance only; not bench-tested"
  until the owner builds one. Sharp folds are never flagged (D30), so "Angular" styles need no
  "may be hard to form" warning.
- Count: ship 3-4 real styles, not 12. A style that cannot be shown to improve "fewer edits to
  ready" is clutter [opinion].

### 2.6 Selection aids: click-to-segment, prompts, background

**Click-to-segment** (positive/negative points). Where it is the right tool:
the crop step ("what is the subject?") and region regeneration (section 2.7). Vocabulary:
**tap = include, Alt/long-press/right-click = exclude**; the mask appears as a translucent
overlay with a count ("Selected: 1 area") and "Clear". Photoshop uses add/subtract with
Shift/Alt modifiers on Select Subject and Object Selection
[source: https://helpx.adobe.com/in/photoshop/desktop/make-selections/automatic-color-based-selections/detect-subject-using-select-subject.html];
Cricut Design Space has Select-and-Erase (click an area of similar colour, with tolerance in
Advanced options), Erase and Restore brushes and a one-click background remover
[source: https://help.cricut.com/hc/articles/360009556313,
https://cricut.com/blog/restore-brush-and-automatic-background-remover/]. research/ux.md
already reasoned that a quasi-mode (no add/remove radio) beats a mode switch [opinion/prior].

Important D-conflict: **D11 explicitly removed click-to-segment and subject segmentation from
the roadmap** and D13 forbids a backend. Studio reopens D11 for non-outline input only. A
tap-to-segment feature with a learned model is a new decision for the owner (question 1), and
must fit a client-side model (section 5). A model-free alternative is a colour-region
click ("select similar", tolerance slider), which is the Cricut pattern and costs no
download. Offer this first [opinion].

**Text prompts** ("keep the fox, drop the background"). Recommend **not in the first
Studio release** [opinion]. Reasons: needs a text-conditioned model (larger download, or a
server, which D13 forbids); makes the system's decision less inspectable; and the
gallery plus click-to-select covers the same intent with direct manipulation. If added later:
a prompt only **produces a selection (a mask the user sees and can fix with points)**, never
a pattern directly, so the thing it controls is always inspectable and undoable.

**Background removal** for photos/logos: a single "Remove background" button in the crop step,
showing the result as a mask with a Restore brush (Cricut/Photoshop pattern, same
sources), applied before pattern generation.

### 2.7 Region regeneration ("redo this area")

- Gesture: with a **"Redo area"** tool, drag a loose circle/rect (not a lasso - UX.md deferred
  lasso as a trap) over the region. Everything else is **frozen**.
- Result: 3 alternatives for that region only, shown as a small popover strip (tiles of the
  region) with wire count change ("+4 wires"). Choose one, or "Keep what I had".
- Boundary rule: regeneration may not move wires that cross the region boundary (they are
  pinned at the edge), so a region redo can never disturb the rest [opinion; reliably
  testable: diff outside region must be empty].
- Protected cells (section 2.8) inside the region stay; the tool says so ("2 protected
  cells were kept").
- It lands as a single batch op (section 3.1) and one Undo reverts it.

### 2.8 Protect a cell / region

Already on the roadmap as "protect a cell from the slider" (M2) [code, ROADMAP]. For Studio,
**Protect** means: "the slider and any redo/style/candidate-switch leave this alone". Model
[opinion]: a `protect {at: Pt}` op; effect = set_wall pins for its boundary walls, and a
`protected` flag the regeneration tools respect.
- Gesture: a "Protect" tool or a keyboard modifier on tap; shows as a small lock badge on the
  cell only while the Protect tool or the hover is active (quiet by default).
- A protected area is a *promise*, so the tool that would break it must say so instead:
  "Switching style will keep 3 protected areas as they are."
- Projects with protected areas are the ones to save before switching candidates (3.2).

---------------------------------------------------------------------
## 3. Control and trust

### 3.1 How AI results enter the op log

Constraint [code]: ink is the source of truth; ops are small and name places; state is a
replay. The question: is an AI result a new ink, or an op?

Recommended [opinion]:
- **A candidate is a new base ink** (like loading a different file into the same crop).
  It is *not* an op, because it replaces the thing ops are relative to. Stored in the project
  as `base: { source, candidate_id, strategy, params, ink }`. The op log restarts empty, or
  keeps user ops that still resolve (see 3.2).
- **Region redo, style change, "Close all gaps", "Remove background" are ops**:
  - `ai_patch { region: Pt[] (mm polygon), ink_delta (run-length of changed pixels),
    source: "model"|"rule", label, params }`. It *is* data (rule 3) and is replayable without
    rerunning the model, so reopening a project never needs the model (and works offline).
  - `set_style {on, style, strength}` extends the existing op (today `{on:boolean}`).
- **Determinism and reproducibility:** store the *result* (ink delta), not just the prompt/seed,
  because models change. Seed and settings are stored for the record, not for regenerating.
- **One undo:** the History class already coalesces slider drags into one step. An `ai_patch`
  is one op; Undo removes it. A candidate switch is "a new base", so the whole prior state is
  kept in a **candidate stack** (you can return to the previous candidate with its edits), not
  destroyed. Show as "Back to Candidate 2 (7 edits)".
- **Schema:** `validOp` must reject unknown ops (it does); bump project format to 0.4, note
  that an old app opening a new project says "made by a newer version" (it already rejects
  unknown ops with a readable error).
- **Never rewrite history silently:** an AI op never appears *after the fact* in the log; it
  appears when and only when the user accepts it.

### 3.2 Switching candidate or style after editing

The honest answer is that user edits name places in mm (D15), so **edits can be re-applied to
a different base ink**, but only some will resolve (`state.unresolved` already counts
failures) [code]. Rules [opinion]:

| Action | What happens to my edits |
|---|---|
| Switch **style** | All edits kept (style is a transform at the end of derive; `set_style` does not change topology). Protected areas untouched. |
| Move the slider | Unchanged: pinned lines keep state |
| Switch **candidate** | Dialog before it happens: "Candidate 3 will start fresh. Your 12 edits stay with Candidate 1; come back any time. [Start fresh] [Try to carry my edits over]". Default = start fresh. Carry-over reports "9 of 12 edits fit; 3 did not" and shows which on the canvas. |
| **Redo area** | Only inside the area; edits inside it are listed ("this replaces 3 of your edits here") and reversible |
| Undo | One step per AI action; cannot undo "partway" through a model run |

Rule: **never throw away work without a way back** [opinion]. The candidate stack is cheap
(ink + ops are small; project already stores run-length ink).

### 3.3 Where the AI must NOT act on its own

[opinion, drawing on D26-D31 and the owner's feedback]
1. Never change the pattern the maker is currently editing, in the background (no auto-
   "improve"). AI output arrives only as an offered candidate/patch with Accept.
2. Never auto-choose a candidate; never auto-pick triage routes without showing them.
3. Never alter protected areas, pinned lines (`set_wall`), colours the maker set, or
   anything outside a stated region.
4. Never add or show manufacturability warnings uninvited (quiet checks), and never create
   warnings about sharp folds (D30), wire budgets or tiers (D28), formers or pin hardware (D29).
5. Never decide manufacturability: only report against the declared profile limits; limits
   remain labelled "assumed" (rule 4).
6. Never upload anything (D13). Never fetch art; never "look up" a card.
7. Never write to the kit or send the kit without the maker pressing the kit button.
8. Never silently change the piece size, wire size or border rules.
9. Never present a count/score/time as if calibrated (rule 4).

### 3.4 Provenance ("this line came from the model / the original / you")

Three sources [opinion]: **Original** (came from the artwork's ink), **Suggested** (model or
rule produced it and the maker accepted it), **You** (drawn/edited by the maker).

- Quiet by default. A view toggle **"Show where lines came from"** (like Original view), not
  an always-on overlay: solid dark = original, dotted/teal = suggested, double-line or amber =
  you. Never colour alone (research/ux.md accessibility: shape plus colour).
- A line's tooltip/popover on hover or tap-and-hold: "From the picture", "Suggested by
  Smoothing (Candidate 3)", "Drawn by you". Also an `ai_patch` list in the history with its
  label ("Redo area: fish tail, +4 wires").
- Cheap to implement [opinion]: per-pixel provenance bitmap (2 bits) stored beside the ink
  (run-length again), set by the op that painted it.
- In the kit: `metadata.json` records candidate, style, strength and counts of lines by
  source (`generator` already there), not shown in the maker's face.

### 3.5 Avoiding overwhelm

[opinion, from owner's feedback + research/ux.md]
- One decision at a time: piece -> art -> (gallery) -> editor. No settings drawer in the
  gallery.
- One slider, four tiles, one-line text. No scores, no parameter names.
- Progressive disclosure: "More ways" for 4 more candidates; "Options" for style strength.
- Defaults that work: the first candidate is always usable; the editor looks exactly
  like today's.
- Stay quiet: no popups after choosing; the model result is announced once ("4 starting
  points ready") and not again.
- A visible "Skip AI: use the picture as it is" on non-line-art for makers who just want
  their own tracing.

---------------------------------------------------------------------
## 4. Practicalities

### 4.1 Model download, first run, offline

Facts [source: https://huggingface.co/Heliosoph/sam-onnx; https://aihub.qualcomm.com/mobile/models/mobilesam;
https://huggingface.co/Ballon999/microsam-vit-t-lm-onnx (search summaries, unverified against
the originals)]: a MobileSAM-class encoder is ~14-27 MB (fp16/fp32) and its decoder ~16-24 MB, so
about 40-60 MB total; original SAM ViT-B encoder is ~100-180 MB; SAM 2.1 Tiny-Large 145-878 MB.
I did not measure any in this repo. [opinion]: budget for a **<= 60 MB one-time download**;
anything over ~100 MB should be refused as a default.

Design:
- **No model on load.** The site stays as small as today. The AI features sit behind a
  button: "Get smart selection (about 40 MB, once)". Show the exact size, progress bar
  with MB done, Cancel, and "Everything stays in your browser" (D13).
- **Rule-based candidates need no model.** Colour quantisation, morphological variants,
  edge detection at different scales, and different merge cuts can produce a four-way gallery
  with no download [opinion]. Ship these first; the model is the optional upgrade for
  *selection*, not the engine of candidates.
- **Caching:** Cache API / OPFS; show "Smart selection: ready, 41 MB [Remove]" in a small
  settings line. Works offline after first download (the app is static; service worker needed,
  which DEPLOYMENT.md does not mention [opinion: check]).
- **First-run cost** message: "First time only: downloading and preparing, about 20 s on
  broadband." Then ~1-3 s encode per image, instant per click (SAM's design: the heavy
  encoder runs once per image, the decoder per click) [prior knowledge, unverified here].
- **Device guard:** feature-detect WebGPU/WASM threads, memory, and refuse gracefully:
  "Smart selection isn't available on this device; you can still use the colour-region tool."
- **Privacy statement** at the download button, not buried.

### 4.2 Desktop first vs tablet

Desktop first [opinion]: gallery comparison and fine editing want a large canvas; the owner
builds at a bench with a laptop. Tablet is supported for *review and light edit*: gallery
tiles are tap-large; pointer events; no hover-dependent features (press-and-hold for "show
original"); loupe for dense areas (UX.md "still to design"). Phone: gallery and choosing only.
Model features gated on memory.

### 4.3 Performance budgets [opinion unless noted]

| Action | Budget |
|---|---|
| Triage | < 1 s |
| Line-art pattern (today) | ~0.4-0.6 s [code/DECISIONS D13, INTERPRETATION] |
| Four rule-based candidates | <= 5 s total, shown **as they finish** (progressive tiles), cancellable |
| Slider drag on gallery | 60 fps on one tile, others update on release (<200 ms) |
| Click-to-segment click | < 300 ms after the one-time encode |
| Region redo | <= 3 s, with a progress state; the editor stays usable |
| Style preview | < 200 ms on hover |
| All of the above | in a Web Worker; main thread never blocks (the app already uses a worker for CAD) [code] |

### 4.4 Accessibility

Gallery tiles are real buttons in a labelled group; each has text (count + strategy) so
no tile is only a picture; keyboard: arrows move, Enter picks, C compares. Provenance
is shape-coded. `aria-live` for progress ("Candidate 2 of 4 ready"). Respect reduced motion
(no animated tile shuffles). Contrast and colour-blind-safe overlays per research/ux.md 4.2.
Text alternatives for the mask overlay ("Selected: 1 area, 18% of the picture").

### 4.5 Wording (maker language)

| Instead of | Say |
|---|---|
| "AI-generated candidates", "inference" | "Starting points" / "Ways to simplify this" |
| "Segmentation mask" | "Selected area" |
| "Regenerate region" | "Redo this area" |
| "Style transfer" | "Wire style" (Flowing, Angular...) |
| "Model", "weights" | "Smart selection (needs a one-time download)" |
| "Confidence 0.87" | (never shown) |
| "Export SVG/STL" | "Pattern", "cut list", "stamping tools", "kit" (owner's rule) |
| "Candidate N" internal ids | Named by strategy: "Bold shapes", "Fine detail", "Colour edges" |
| "Protected" | "Keep as is" |

---------------------------------------------------------------------
## 5. Wireframes (ASCII)

### 5.1 Choose the piece

```
 Cloisonne Studio                                         [Open project] [Resume]
 ---------------------------------------------------------------------------------
  What are you making?
  +-------------+  +-------------+  +-------------+  +-------------+
  |  ______     |  |    ___      |  |  _________  |  |   ?  x  ?   |
  | |      |    |  |  /     \    |  | |         | |  |  your size  |
  | |      |    |  | |       |   |  | |_________| |  |             |
  | |______|    |  |  \_____/    |  |             |  |             |
  | Trading card|  | Round       |  | Plaque      |  | Custom      |
  | 63.5 x 88.9 |  | pendant     |  |             |  |             |
  | Kit: pattern|  | Kit: pattern|  | Kit: pattern|  | Kit: pattern|
  | + stamping  |  | cut list    |  | cut list    |  | cut list    |
  +-------------+  +-------------+  +-------------+  +-------------+
          (selected)
  [ Next: bring your artwork ]
```

### 5.2 Bring the art, with triage

```
 Piece: Trading card [change]            Step 2 of 4   Artwork
 ---------------------------------------------------------------------------------
  +-----------------------------+   This looks like a PHOTO.
  |                             |   Photos need simplifying first; expect more
  |      [ your picture ]       |   editing than with an outline.
  |                             |   (1 800 x 1 200 px: big enough)
  +-----------------------------+
                                    Not right? Treat it as:
                                    ( ) Line art   ( ) Flat colours / logo   (o) Photo
  [ Use as is ]   [ Make starting points (4) ]          Nothing leaves your browser.
```

### 5.3 Candidate gallery

```
 Starting points for "fish.png"      Fewer wires |------o-------| More detail
 ---------------------------------------------------------------------------------
  +----------------------+  +----------------------+
  |  [filled preview 1]  |  |  [filled preview 2]  |
  |                      |  |                      |
  | Bold shapes          |  | Colour edges         |
  | 24 wires, 26 cells   |  | 41 wires, 44 cells   |
  | Large shapes only;   |  | Follows the strongest|
  | fewest wires.        |  | colour edges.        |
  | [Compare] [Use this] |  | [Compare] [Use this] |
  +----------------------+  +----------------------+
  +----------------------+  +----------------------+
  |  [filled preview 3]  |  |  [filled preview 4]  |
  | Outline first        |  | Fine detail          |
  | 33 wires, 35 cells   |  | 62 wires, 66 cells   |
  +----------------------+  +----------------------+
  Hold a tile to see the original.  [Show 4 more]  [Skip: use the picture as it is]
  Checks run after you choose.
```

### 5.4 Editor with starting point, style and provenance (today's editor plus)

```
 +--------------------------------------------+ +--------------------------------+
 |  Starting point: Bold shapes  [Others v]   | | [Whole piece]  Fewer |--o--| More|
 |                                            | | 31 wires . 33 cells . 0.4 mm2  |
 |            [ canvas: filled pattern ]      | | Tools: Tap lines|Draw|Merge|Col |
 |                                            | |       |Redo area|Keep as is      |
 |        (tap a line to switch it)           | | Wire style: [None][Flowing]    |
 |                                            | |   [Angular][Minimal]  Subtle-o-|
 |  [ ] Show where lines came from            | | Views: Pattern|Wires|Piece|Orig |
 +--------------------------------------------+ | [ Manufacturability review (3)]|
                                                | [ Make the kit ]  [Save project]|
                                                +--------------------------------+
```

### 5.5 Redo this area

```
  +----------------------------------+      Redo this area: tail
  |        . . . . . . .             |     +---------+ +---------+ +---------+
  |       .  fish canvas .           |     | option A| | option B| | option C|
  |      .  +----------+  .          |     |  -2 wires| | +4 wires| | +1 wire |
  |       . | tail box | .  <- drag  |     | Simpler  | | More fins| | Smoother|
  |        .+----------+.           |     +---------+ +---------+ +---------+
  |  Everything outside is kept.     |     2 "Keep as is" cells stay.
  +----------------------------------+     [ Keep what I had ]   [ Use option B ]
```

### 5.6 Smart selection (click to select) and download prompt

```
  Which part do you want?                       Smart selection needs a one-time
  +----------------------------------+          download (about 40 MB).
  |   [picture]   (+) fish body      |          It stays in your browser; nothing
  |   translucent mask on the fish   |          is uploaded.
  |   (-) background click           |          [ Download and continue ]  [ Not now ]
  +----------------------------------+          Or: [ Pick by colour (no download) ]
  Tap = include .  Alt-tap or long-press = leave out .  Selected: 1 area  [Clear]
```

---------------------------------------------------------------------
## 6. How comparable tools present AI suggestions: borrow / avoid

Sources are search summaries, not hands-on use.

| Tool | What I found | Borrow | Avoid |
|---|---|---|---|
| Photoshop Select Subject / Object Selection | One-click automatic subject selection, then Add/Subtract refinement with Shift/Alt [source: https://helpx.adobe.com/in/photoshop/desktop/make-selections/automatic-color-based-selections/detect-subject-using-select-subject.html] | Auto first guess + simple add/subtract; the result is a *selection*, editable | A hidden "Select subject" button the maker must discover |
| Segment Anything demos (positive/negative points, box) | My search did not return a demo page; prior knowledge in research/ux.md [searched earlier] | Positive/negative points as the whole vocabulary | Add/Remove radio mode switches |
| Illustrator Image Trace | A **preset menu** (High/Low Fidelity Photo, 3 Colors, Sketched Art, Line Art...) [source: https://helpx.adobe.com/illustrator/desktop/manage-objects/traces-mockups-symbols/image-trace-presets.html; names via https://www.lynda.com/Illustrator-tutorials/Work-presets/664817/686136-4.html] | Presets named by the kind of source art; "result is just shapes you can edit" | Panel with many technical sliders |
| Inkscape Trace Bitmap | Single scan (brightness cutoff, edge detection) vs multiple scans; a live preview in the dialog; "Update" button [source: https://inkscape.org/doc/tutorials/tracing/tutorial-tracing.html] | Live preview before commit | Hiding that the dialog needs trial and error; tiny previews; technical names |
| Cricut Design Space upload | Pick image type (Simple/Moderate/Complex), then Select-and-Erase with tolerance, Erase/Restore brushes, optional one-click background remover (subscription) [source: https://help.cricut.com/hc/articles/360009556313; https://cricut.com/blog/restore-brush-and-automatic-background-remover/] | Wizard asks the *kind* of image in plain words; click a region to remove it; Restore brush | Paywalled/opaque auto tool; irreversible "continue" |
| Adobe Firefly / Canva variations | Not confirmed by my searches (queries returned nothing usable) | [opinion] Small set of variations beside the original; "generate more" | Unlimited regeneration, prompt-first UX, results that hide differences |
| Procreate | Not confirmed by my searches | [opinion] Gestures first, quiet UI chrome, immediate undo | n/a |

Common lesson [opinion]: the best-liked patterns give a **reasonable first guess, show it
beside the original, and let the maker correct it by pointing**. The weakest are the ones
that show parameters.

---------------------------------------------------------------------
## Top recommendations

1. **Make the AI produce a base ink, never edit the maker's pattern.** Candidates are a new
   base (with a back-stack); region redo/style/background are single replayable ops storing
   the result (ink delta), so Undo is one step and projects open offline.
2. **Line art bypasses the gallery.** Studio's new front half (piece, triage, gallery) only
   appears for non-outline input; today's editor is unchanged.
3. **Gallery of 4 different-in-kind candidates**, filled preview + wire count + one-line
   strategy, one shared detail slider, two-up compare; no scores, no checks (quiet).
4. **Ship rule-based candidates before any model**; make learned "smart selection" an
   opt-in, size-disclosed (about 40-60 MB), cached download. Treat reopening D11 as an owner
   decision.
5. **Parameterise the piece** (profile: shape, size, border wires, process limits); the
   card is one preset; Studio kits state what they include honestly.
6. **Protect ("Keep as is") + candidate stack**: switching style keeps edits, switching
   candidate warns and offers carry-over with an honest count of what fit.
7. **Provenance as a quiet toggle** (shape-coded), plus a history of AI actions; recorded in
   kit metadata.

## Questions for the owner

1. D11 removed click-to-segment and subject segmentation. For non-outline art in Studio, do you
   want it reopened, with a one-time ~40-60 MB in-browser download, or start with colour-
   region selection only?
2. Is a photo ever a real input, or are photos and logos "get a cleaner drawing first"?
   (Determines how hard to invest in candidates for photos.)
3. Which pieces matter first besides the card (pendant, plaque, custom)? Do they need
   stamping tools, or is "pattern and cut list" enough?
4. Should style names carry tradition names (Art Nouveau, Japanese-inspired) or describe the
   wire look only? Any traditions you'd refuse to imply?
5. Is "Redo this area" more valuable to you than a gallery? (If bench time says the maker
   would rather fix one region than pick among four whole patterns, build it first.)
6. May the app store a few MB of cache (models, candidates) in the browser, and do you want
   a service worker for offline use?
7. Text prompts: is "keep the fox, drop the background" a must-have, or is click-to-select
   enough?
8. Provenance: do you want it as a view toggle only, or also in the kit's build sheet?
