# Studio: manufacturing implications of generalising

Research only, 2026-12-05. No code changed. Labels used on every claim (AGENTS.md rule 4):
**[B]** bench-tested by the owner, **[M]** measured, **[C]** calculated by me from code or
numbers quoted, **[R file:line or file]** read in repository, **[S url]** sourced, **[A]** assumed,
**[O]** my opinion.

## 0. Bottom line

- The validated process is narrow: one blank (63.5 x 88.9 x 3 mm wood), one wire (aluminium
  0.28 x 1.0 on edge), one glue-and-place workflow, one printer class. Only **tray, stamping,
  stamp-and-place, build sheets and "sharp folds are easy" are bench-validated** [B,
  `docs/MANUFACTURING.md`, `WORKFLOW_REVIEW.md` s8]. Everything physical about fill, other
  substrates, other metals and other sizes is unvalidated.
- A first Studio release that is honest: **flat rectangular (or rounded-rectangle) pieces of any
  size that fit one printer bed, same wire, same wood/MDF-like substrate, wire layer only (fill
  not modelled), same stamp-and-place workflow.** Everything else is "pattern + build sheet
  only, tooling not offered" until it has a bench round.
- The code is mostly parameterisable already (cad/ takes card size from `config.scad`; the web
  side hard-codes `CARD`). The real blockers are not code but **evidence**: about 15 limits are
  assumed, and each one scales differently with size, wire and fill (section 3).
- Hard stops that Studio must not paper over: **kiln enamel is incompatible with aluminium wire
  and wood** (section 1); **cold-fill (resin) depth is unmodelled** in the repo already [R
  `research/manufacturing.md:227`].

## 1. Pieces, substrates, wire, fill

### 1.1 What changes by material (sourced where I could; much is craft knowledge not in the repo)

| Axis | Card today | Variation | What changes | Evidence |
|---|---|---|---|---|
| Piece | 63.5 x 88.9 rect, r 3.175 | coaster, plaque, tile, lid: rect/round; pendant/ornament: small, irregular | Tooling pocket, datum scheme, stamp size; at pendant scale wire cell limits dominate | [C] section 2 |
| Substrate | wood 3 mm | MDF, acrylic, metal blank | Glue choice and tack time; stamp ink adhesion; edge flushness; metal blanks are required for kiln work | glue/ink on non-wood: [A]; wood/MDF only [B] on wood |
| Wire metal | aluminium | copper, brass, fine silver | Stiffness and fold behaviour (sharp-fold claim only [B] for aluminium); cost; kiln compatibility | harder wires fold differently [A] |
| Wire size | 0.28 x 1.0 | other gauges | `wire_t`, `wire_h`, `slot_clear` re-calibrated on tolerance coupon [R `cad/config.scad` slot_clear note]; min land/gap/cell all change | [A] |
| Fill | none modelled | UV/epoxy resin, coloured cement, vitreous enamel | Cell fill depth vs wire height; min cell; sanding; heat | below |

### 1.2 Fill media (what I found)

- **Vitreous enamel needs a kiln.** Fine-silver wire on a copper base is fired around
  1450 F (~790 C); the wire-on-copper eutectic starts near 1434 F, so the firing window is tight,
  and counter-enamel on the back is suggested for the last firing [S
  https://www.ganoksin.com/article/eutectic-process-artistic-effect, S
  https://www.ganoksin.com/article/cloisonne-jewelry-with-24k-wires/]. Typically 8 to 10
  applications and firings to bring enamel near the wire top [S
  https://www.ganoksin.com/article/large-cloisonne-wall-pieces-copper/ via search summary; I did
  not open the page, treat as unverified]. Aluminium melts at about 660 C [A, general
  knowledge], below that firing temperature, and wood burns. **Consequence: enamel means a
  different product** (copper/steel base, fine silver or copper wire, solder-or-fire-set wire,
  counter-enamel, kiln, very different tool chain). It invalidates the glue-and-place workflow
  step "glue", the wire-height (kiln wire is usually shorter, number not sourced [A]), the
  aluminium assumption, and the substrate. Not a Studio v1 option; if ever wanted, a separate
  profile family with a "needs bench round 0" flag.
- **Cold cloisonne with resin** is the one fill that matches the card (wood panel, aluminium
  wire, cyanoacrylate wicked under the wire in the ArtResin tutorial [S
  https://www.artresin.com/pages/tutorials/how-to-make-cloisonne-art-with-resin]; already cited
  in `docs/research/forming_research.md:19`). Resin vendors say their product self-levels to
  about 1/8 in (~3 mm) and recommend 1/8 in layers [S
  https://www.artresin.com/blogs/faq/how-thick-can-i-apply-artresin]; sanding should not remove
  more than half the wire thickness because wire is softer than resin [S
  https://www.artresin.com/blogs/artresin/how-to-make-cloisonne-art-with-resin, via search
  summary]. With a 1.0 mm tall wire **[M]** the cell is far shallower than the self-levelling
  thickness: expect meniscus/doming and overflow control to be the problem, and the sanding
  budget is about 0.5 mm of 1.0 mm [C from the vendor rule]. No source gave a cell-depth rule.
  **No cell depth, dome or overflow rule exists in the repo [R `research/manufacturing.md:227`:
  "cell fill not modelled"]; do not invent one.**
- **Coloured cement / sand** (the V1 mention in `research/manufacturing.md:244`): a different
  filler with a different minimum cell and levelling (scraping, the tray's `proud_grip` was
  designed for scraping [R `cad/registration_tray.scad` header]). No evidence. [A]
- **Fill changes which minimum cell is meaningful.** `LIMITS.min_cell_mm2 = 3.0` and
  `min_width_mm = 1.1` are labelled ASSUMED [R `review.ts:9-10`] and are about fillability; a
  viscous cement and a thin UV resin will have different limits. They are per-fill, not
  per-piece.

### 1.3 Realistic first Studio scope

| Scope | Verdict | Why |
|---|---|---|
| Rectangular/rounded-rect flat pieces, wood or MDF, same wire, wire layer only | **Ship** (after the validation plan, section 5) | Stamp-and-place, tray and build sheet already work [B] on one size; tooling scales mechanically |
| Round or irregular outlines | **Ship pattern + build sheet; tooling "experimental"** | Needs a new rotation datum (2.3) that has no bench evidence |
| Acrylic / metal substrates | **Hold** | Stamp ink and glue adhesion untested [A]; metal blank only worthwhile with kiln |
| Other wire metals/gauges | **Hold, then expose as "advanced" with coupon** | Fold ease, groove clearance and min-land all re-calibrate |
| Resin/UV fill | **Hold**; offer as a note, never a rule | No depth model |
| Kiln enamel | **Out of scope** | Incompatible with aluminium and wood (1.2) |
| Tiny pendants (<~30 mm) | **Allow pattern, warn** | Frame wires, post sizes, tweezers limit (5 mm) dominate; each limit is [A] |

What would invalidate validated rules if generalised carelessly:

1. Changing the **tray pocket** or `slot_clear` for the card [rule 7 of AGENTS.md]. Don't:
   Studio must define the card as one frozen profile.
2. Assuming "sharp folds are easy" [B for 0.28 x 1.0 aluminium only] for harder or thicker wire
   or taller wire. Gate it by profile.
3. Carrying the build-sheet claim "stamping and placing section by section has been
   bench-tested" (`sheet.ts:271`) onto a piece or wire that has not.
4. Reusing the card's frame geometry (outer flush with blank edge, 3.861 mm middle frame, 47 x
   36 window) as defaults for other shapes.

## 2. Tooling generalisation

### 2.1 What `cad/` allows today [R `cad/config.scad`, `registration_tray.scad`, `transfer_stamp.scad`, `parts.json`]

- Rectangle size is parametric: `card_w, card_h, card_r, blank_t` (config.scad:15-18). Tray cell
  size = `dx1 + pad_proj + 2*rim` with rim = 2.5 + 3.0 + 1.5 = 7 [C, registration_tray.scad]:
  card gives 64.0 + 0.4 + 14 = 78.4 x 103.4 mm outer.
- **The validated pocket is not a function of the blank**: it is `card + free_clear` with
  `free_clear_x = 0.5`, `free_clear_y = 0.1`, which the file explains as "the physically validated
  pocket 64.0 x 89.0, originally printed as 63 x 88 + 1.0" (config.scad:20-30). The 0.5/0.1
  asymmetry is a history artefact, not a design rule [R, O]. For another size the play must be
  re-chosen: **assumed** that 0.2 to 0.3 mm each side works for a measured blank; no evidence.
- Pad positions are fractions of the layout box (`pad_y = lay_h*[0.2,0.8]`, `pad_x = lay_w*0.5`),
  `pad_len = 8`, with `check_datum()` asserting pads >= `card_r + 3` from corners and thumb gaps
  not overlapping the finger notch (config.scad:344-350) [R]. Works for rectangles above roughly
  35 mm on the short side [C: pad 8 + 2*(3.175+3) = 20 mm minimum edge, plus thumb gaps 16 mm
  need more; I did not run it]. Notches (`finger_w = 22`, `thumb_w = 16`, band notches at
  `lay_h/2 +- 14`) are fixed millimetres, so small pieces break asserts and large ones look
  under-provided but still function.
- Pattern coupling: `pattern_data.scad` carries `pat_card_w/h`, asserted equal to config
  (`check_pattern`) and `frame_rects` [outer, middle, window] [R scad.ts:1-12]. The pattern
  generator and stamp assume **rectangular frames**; `is_perimeter` tests four-sided proximity to
  the card edge [R config.scad:253]. A non-rectangular outer wire has no representation in the
  contract. A schema bump (rule 1) would be needed.
- `bed_w = 250, bed_h = 210` assert limits (config.scad: printer section). Tray `gang` of 3x2 is
  the stated max on that bed.
- Parts that never need the pattern: tray, coupon, press block, glue spreader, carrier. Parts
  that do: stamp, wire jig, mandrels, pin jig [R `parts.json`, `fixtures_v2.md:18`]. Studio must
  decide per part (below). Several of those (pin jig, mandrels, wire jig, formers) are already
  shelved or interior-art-excluded by D27/D29.

### 2.2 Can the tray and stamp be parameterised from a piece outline without touching the card?

Yes for rectangles, with care; the card stays frozen by making it the one profile whose values
come from the frozen set rather than computed.

| Item | Approach | Risk |
|---|---|---|
| Frozen card | Profile "card_2.5x3.5" pins `card_w=63.5, card_h=88.9, free_clear 0.5/0.1, pad_y/pad_x as now`; verify by building the STL and diffing against current output (V1 `verify.py` probes exist, 142/142 per D6) [R `DECISIONS.md` D6] | None if diffed |
| Rectangles | Pass `-D` overrides (parts.json already has a `defines` field) for size; recompute `lay_w/h`, pads, `free_clear` | `free_clear` and pad positions are not validated at other sizes [A] |
| Polygons/rounded shapes | New module: pocket = `offset(delta=clearance)` of outline; three "contact pads" (two on one straight edge, one elsewhere), mirrored for stamp | New geometry; separate part name; not "the validated tray" |
| Round blanks | Needs a rotation datum: a flat/D-cut edge or a notch with a key pad; otherwise rotation is free and the stamp cannot register [C, geometric: 3-2-1 needs two points on a straight edge] | Pad contact on a circle is point contact; blank corner/edge quality matters [O] |
| Stamp | Plate = outline offset + fence; ridges as now | Stamp quality (2.4) |

Recommendation: do **not** touch `registration_tray.scad` for the card. Add a new scad file
(`registration_tray_param.scad`, same helpers) and keep the card's file as the golden reference.
(Plan only; I changed nothing.)

### 2.3 Printer bed and big pieces

- Typical beds: Bambu A1/P1S 256 x 256 [S https://www.3dmag.com/3d-printers-comparison/prusa-vs-bambu-lab-mk4s-vs-p1s/ and the A1 spec
  sheet via search], Prusa MK4 250 x 210 [same]. The repo asserts 250 x 210 [R], which is a
  conservative common denominator.
- Single-piece tray outer = blank + 0.5 + 2*7 [C]: fits 250 x 210 for blanks up to about 235 x
  195 mm; the stamp is blank + fence (5.4) + 2 tabs 6 = blank + 17.4 [C from `transfer_stamp.scad`
  echo "80.9 x 94.3": 63.5+17.4 = 80.9; 88.9+5.4 = 94.3], so the stamp limit is about 232 x 204
  [C]. Warping and print time grow quickly well before that [A].
- Tiling: not designed. Options: (a) a stamp per quadrant, registered by the same datum scheme
  and with an overlap alignment mark; (b) a single large registration tray with a split
  stamp; (c) bigger pieces use a printed paper pattern at 100 % (the build sheet already prints
  at 100 %) instead of a stamp. [O] (c) is cheapest and needs no new tooling; stamping evidence
  holds for one stamp per piece only [B].
- Multi-part registration error accumulates: the card places the pattern from the datum edges and
  lets size error show at the top and right [R config.scad:131-140]. On a 200 mm piece the same
  blank tolerance gives a larger absolute offset; the margin visible at the free edges must be
  designed [A].

### 2.4 Stamp quality at density

Stamp ridges are `ridge_w = 0.6`, `ridge_h = 0.8` on a 0.4 nozzle [R transfer_stamp.scad]: one
ridge is about 1.5 extrusion widths [C]. The owner's stamps worked on a dense card but "stamp
quality on dense patterns (ridges at a 0.4 mm nozzle)" is explicitly open, "not measured"
[R `ROADMAP.md` A]. The gate uses a **groove** land criterion (0.30 hard, 0.45 warn) [R gate.ts];
that is for the wire jig the stamp-and-place workflow no longer uses for interior art. **The
stamp has no equivalent gate**: two ridges 0.6 wide at centre spacing under about 1.0 mm leave
a gap under 0.4 mm, about one extrusion width [C], which probably fills in when inked [A].
Larger pieces with the same artwork scaled do not change this; smaller pieces with the same
artwork do. Studio needs a stamp-ridge gap rule (assumed first, then measured on a coupon).

## 3. Rules: transfer, scale, or need evidence

Legend: **T** transfers unchanged; **S** scales with a named parameter; **N** needs new bench
evidence (per piece, wire, or fill).

| Rule (source) | Today | Class | Parameter / reason |
|---|---|---|---|
| Wire thickness/height 0.28 x 1.0 (`card.ts`, config) | [M] | profile input | caliper-measured per wire stock |
| `slot_clear = 0.25` (config) | [B] V1 round 1 | S | per wire thickness and printer; recalibrate with coupon [R config note] |
| Groove width 0.53 (`gate.ts`, `scad.ts` `groove_w`) | derived | S | `wire_t + slot_clear`. Hard-coded in two TS places [R `gate.ts:14`, `scad.ts:23`] |
| Hard land 0.30, warn 0.45, reliable 0.9 (`gate.ts`) | [A] from V1 QA | S/N | scales with nozzle (2 perimeters = 0.86); needs coupon per printer. Only relevant when a groove jig exists, which interior art no longer needs (D27) |
| Min cell 3.0 mm2 (`review.ts`) | [A] | N | fill-dependent |
| Min cell width 1.1 mm (`review.ts`) | [A] | N | fill and wire dependent |
| Tweezers under 5 mm (`review.ts`) | [A] | S | wire stiffness, wire height, maker's hands; gauge-dependent |
| Min bend radius 0.8 (`review.ts`) | [A] | N | wire metal, thickness, height |
| Small loop 1.6 mm / ~5 mm perimeter (`review.ts`) | [A], derived from 0.8 radius | S | 2 x min radius |
| Sharp folds never flagged (D30) | [B] aluminium 0.28 x 1.0 | N for other metals | do not carry over to copper, brass, silver |
| Tight bend length 0.6 (`review.ts`) | [A] | S | |
| Crossing is impossible, wire stands on edge (`checks.ts`, `gate.ts`) | geometry | **T** | holds for any wire on edge |
| Free wire stands only if curved (`review.ts` + `STAND_SAGITTA_MM`) | [A] | S | wire height |
| Dangling / same cell both sides (`review.ts`) | logic | **T** | |
| Butt gap 0.25 (`scad.ts`) | V1 default | S | wire thickness, glue |
| Pin rules (`scad.ts` pin_d etc.) | [A], shelved (D29) | drop | not in stamp-and-place |
| `max_points = 1200`, `warn_points = 2000` (`gate.ts`) | [A] from CGAL timing | S | piece area and detail; engine limit not physics |
| Frame wires: outer flush with edge, middle at 3.861, window (`card.ts`) | [M] on prototype | N | design choice; piece-specific |
| Registration pad >= `card_r + 3`, finger_w 22 etc. | design | S | piece size/shape |
| Stamp ridge 0.6 x 0.8 | [B] worked on card | N for density | unmeasured |
| Glue: tack wait, film thickness 0.17 mm (`parts.json` glue_spreader) | glue unvalidated | N | substrate and wire dependent |
| Fill rules | none | N | |

Observation: of ~15 numeric limits, **only 3 are bench-evidenced** (slot clearance, tray
pocket, wire/blank measurements), and none of the review limits are. Generalising multiplies
the cases without adding evidence, so **every Studio profile value needs an evidence field**,
and UI wording must follow it (rule 4).

### 3.1 Proposed process profile (`process_profile.json`)

Design: one JSON per profile, every leaf `{value, evidence, frozen}`. `evidence` is one of
`bench | measured | calculated | sourced | assumed`. `frozen` true means Studio refuses to
edit or recompute it (AGENTS.md rule 7). Derived values are formulas, not literals
(`research/manufacturing.md:241` already recommends this). `validated` at the profile level is
true only if every value that a *blocking* rule uses is bench or measured.

```json
{
  "schema": 1,
  "id": "card_2.5x3.5_al_wood",
  "name": "Standard card, 0.28 x 1.0 aluminium on wood, 0.4 nozzle",
  "validated": "partial",
  "piece": {
    "shape": {"value": "rounded_rect", "evidence": "measured", "frozen": true},
    "w_mm": {"value": 63.5, "evidence": "measured", "frozen": true},
    "h_mm": {"value": 88.9, "evidence": "measured", "frozen": true},
    "corner_r_mm": {"value": 3.175, "evidence": "measured", "frozen": true},
    "thickness_mm": {"value": 3.0, "evidence": "measured", "frozen": false},
    "substrate": {"value": "wood", "evidence": "bench", "frozen": true},
    "frames": {"value": [
      {"kind": "outer", "inset_mm": 0},
      {"kind": "middle", "inset_mm": 3.861},
      {"kind": "window", "x": 8.25, "y": 8.0, "w": 47.0, "h": 36.0}],
      "evidence": "measured", "frozen": false}
  },
  "wire": {
    "metal": {"value": "aluminium", "evidence": "bench", "frozen": true},
    "thickness_mm": {"value": 0.28, "evidence": "measured", "frozen": true},
    "height_mm": {"value": 1.0, "evidence": "measured", "frozen": true},
    "sharp_folds_easy": {"value": true, "evidence": "bench", "frozen": true},
    "min_bend_radius_mm": {"value": 0.8, "evidence": "assumed", "frozen": false},
    "tweezers_below_mm": {"value": 5.0, "evidence": "assumed", "frozen": false}
  },
  "printer": {
    "nozzle_mm": {"value": 0.4, "evidence": "measured", "frozen": false},
    "layer_mm": {"value": 0.15, "evidence": "bench", "frozen": false},
    "bed_mm": {"value": [250, 210], "evidence": "assumed", "frozen": false}
  },
  "tooling": {
    "pocket_mm": {"value": [64.0, 89.0], "evidence": "bench", "frozen": true},
    "free_clear_mm": {"value": [0.5, 0.1], "evidence": "bench", "frozen": true},
    "datum_pads": {"value": "3-2-1 corner, config.scad s4", "evidence": "bench", "frozen": true},
    "slot_clear_mm": {"value": 0.25, "evidence": "bench", "frozen": true},
    "stamp_ridge_mm": {"value": [0.6, 0.8], "evidence": "bench", "frozen": false},
    "stamp_min_ridge_gap_mm": {"value": null, "evidence": "assumed", "frozen": false}
  },
  "rules": {
    "min_cell_mm2": {"value": 3.0, "evidence": "assumed", "frozen": false},
    "min_cell_width_mm": {"value": 1.1, "evidence": "assumed", "frozen": false},
    "groove_land_hard_mm": {"value": 0.30, "evidence": "assumed", "frozen": false},
    "groove_land_warn_mm": {"value": 0.45, "evidence": "assumed", "frozen": false},
    "butt_gap_mm": {"value": 0.25, "evidence": "assumed", "frozen": false}
  },
  "fill": {"kind": {"value": "none", "evidence": "assumed", "frozen": false}},
  "workflow": {"value": "stamp_and_place", "evidence": "bench", "frozen": true}
}
```

Example non-card profile A (rectangular, same process, bigger): "Coaster 100 x 100 mm, 4 mm
MDF, same wire".

```json
{ "id": "coaster_100_mdf_al", "validated": "no",
  "piece": {"shape": "rounded_rect", "w_mm": {"value": 100, "evidence": "assumed"}, "h_mm": {"value": 100, "evidence": "assumed"},
            "corner_r_mm": {"value": 5, "evidence": "assumed"}, "thickness_mm": {"value": 4, "evidence": "assumed"},
            "substrate": {"value": "mdf", "evidence": "assumed"},
            "frames": [{"kind": "outer", "inset_mm": 0}, {"kind": "window", "inset_mm": 8, "evidence": "assumed"}]},
  "wire": {"inherit": "card_2.5x3.5_al_wood"},
  "tooling": {"free_clear_mm": {"value": [0.3, 0.3], "evidence": "assumed"},
              "pocket_mm": {"value": "derived: piece + free_clear", "evidence": "calculated"},
              "datum_pads": {"value": "3-2-1 corner, pads at 20 % / 80 %", "evidence": "assumed"}},
  "fill": {"kind": {"value": "none"}} }
```

Example B (round, needs new geometry): "Ornament 60 mm disc, 3 mm wood, D-flat datum".

```json
{ "id": "ornament_60_round_al", "validated": "no",
  "piece": {"shape": "disc_with_flat", "diameter_mm": {"value": 60, "evidence": "assumed"},
            "flat_chord_mm": {"value": 30, "evidence": "assumed"}, "thickness_mm": {"value": 3, "evidence": "assumed"}},
  "wire": {"inherit": "card_2.5x3.5_al_wood"},
  "tooling": {"datum_pads": {"value": "2 on flat chord, 1 on opposite arc", "evidence": "assumed"},
              "requires_new_geometry": true},
  "fill": {"kind": {"value": "none"}} }
```

Rules for the profile: a profile with any `assumed` value used by a *blocking* check shows
"unvalidated profile" on gate output and on every printed sheet; the card profile shows the
current wording. The profile also keys the hint "what the bench round must measure" (section 5).

## 4. Build sheet, guides and kit: what is card-specific

| File | Card-specific content | Per piece/process |
|---|---|---|
| `card.ts` `CARD` | w, h, r, wire, middle_inset, window 47 x 36 at (8.25, 8) [R card.ts:5-9] | becomes the profile; `cardSvg` draws three hard-coded frame rects [R card.ts:21-24] |
| `kit.ts:48-355` | "Card: 63.5 x 88.9 ... art window"; uses `CARD`; text "HOW THE CARD IS BUILT" (kit.ts:325); `template_print.svg` | piece name, outline path, frame list; remove "card" words |
| `guide.ts:53, 178-217` | frames order (window, middle, outer), "Wooden blanks, 63.5 x 88.9", "outer frame sits on the edge of the blank and has no stamped line", glue/tack steps | steps come from the profile's frame list and workflow; the outer-frame-no-stamp rule is `stamp_perimeter=false` [R transfer_stamp.scad:19] and depends on wire flush with edge: **if outer inset is not 0, the outer line must be stamped** |
| `sheet.ts:187-271` | `MAP_SCALE = 3` (a 47 x 36 window x 3 = 141 x 108 mm fits one page; 150 mm art does not), `MAP_MARGIN`, "Wire: flat, 0.28, 1.0 mm tall", "bench-tested" sentence at `sheet.ts:271` | map scale from piece size (auto, multi-page for large), wire text from profile, validation sentence from `evidence`; for an unvalidated profile it must say so |
| `scad.ts` | `pat_card_w/h`, frame order [outer, middle, window], Y-up conversion, window mm | schema bump: outline + frames list; rule 1 |
| `gate.ts` | window rectangle `[0,0,W,H]` frame; `GATE` constants | frame polylines from profile; constants from profile `rules` |
| `review.ts` | whole `LIMITS` | from profile; messages that name numbers cite evidence level |
| Kit zip | `stl/registration_tray.stl` prebuilt once [R MANUFACTURING.md] | per-piece tray/stamp; no prebuild for custom sizes (2 to 30 s CGAL for the stamp-sized parts [R fixtures_v2.md:41]) |
| README / text | "card", "outline for a card" | piece naming |

Structure that stays: patterns -> previews -> manufacturing (report, cut list, guide, sheet) ->
stl, as D25; build sheet page 1 map, then wire rows; one wire numbering; post sizes as
supporting info (D31). The fill steps are absent today; if a fill is ever added they belong in
the guide only with the evidence label, and the kit must keep "filling not modelled" visible
[R MANUFACTURING.md]. Process-dependent ordering (D26) is stamp, glue, tack, place; a second
workflow (kiln) would be a different guide family.

## 5. Minimum bench-validation plan for the first non-card piece

Pick **one** piece: a rectangular piece around 100 x 100 mm, 4 mm MDF or the same wood family
(change one thing at a time: the size, not metal or fill) [O]. Same wire, same glue, same
printer. Owner already knows the workflow.

**Print (before touching the piece):**

1. `tolerance_coupon` at the new nozzle only if the printer changes (slot_clear only matters if
   a groove jig is in the kit) [R coupon].
2. Piece blank cut or bought: measure 5 blanks (w, h, thickness, corner radius) with calipers.
3. New registration tray for that size (parameterised).
4. New transfer stamp with the actual pattern **plus a stamp coupon**: a 30 x 30 mm tile of
   parallel ridges at centre spacing 0.8, 1.0, 1.2, 1.5, 2.0, 3.0 mm and a handful of curves at
   radius 2, 5, 10 mm, same ridge 0.6 x 0.8.
5. Optional: a plain paper pattern at 100 % for the same piece (the fallback tiling route).

**Measure (owner, with calipers/loupe):**

| What | How | Decision it feeds |
|---|---|---|
| Blank fits tray; play at free edges | feeler gauge or calipers at four points, 5 blanks | `free_clear` for that size; confirm 0.2 to 0.3 assumption |
| Datum repeatability | stamp 5 blanks, measure distance from datum edges to a reference stamped mark on each | registration repeatability; does error stay under a stated limit (suggest 0.3 mm [A]) |
| Stamp print quality | photograph coupon ink; record smallest spacing where lines remain separate | `stamp_min_ridge_gap_mm` |
| Stamp coverage | 5 stamps: % of line length readable [observed, as the V1 transfer "about 50%" figure was once recorded] | whether the stamp suffices at this size or paper is needed |
| Rule tests | place 10 wires of lengths 3, 5, 8 mm, 15 mm; record who needed tweezers; 5 folds at tight angles; record any wire that springs back | tweezers_mm, min radius, sharp fold claim carries over (same wire) |
| Frame fit | measure each frame loop against the stamped line and edge, per edge | outer frame inset, flush rule |
| Glue | note tack time (stopwatch), squeeze-out | tack wait wording on the sheet |
| Whole-piece build time | one stopwatch per phase | not a rule; keep as calibration only [R MANUFACTURING.md calibration] |

**Go/no-go:** Studio may ship for rectangular pieces when (a) registration repeatability is
within the stated limit on 5 stamps, (b) stamp coupon yields a ridge gap number, (c) a complete
piece is built using only generated files and nothing is changed by hand, and (d) the
profile's rules show their evidence level in the UI and sheet. Non-rectangular and fill do not
gate this release.

**What stays unvalidated and must say so:** fill, glue brand/amount, cure, tack time, other
substrates, other wire metals, any size not built. The existing sentence on the build sheet
(`sheet.ts:271`) should be generated from the profile.

## Top recommendations

1. **Define "card" as a frozen profile; make Studio the same code with a profile** (D18). Add
   `process_profile.json` with value/evidence/frozen leaves and make `CARD`, `GATE`,
   `LIMITS`, `SCAD_DEFAULTS` all read from it (one source for `groove_w`, which is duplicated now).
2. **Studio v1 scope: rectangular/rounded-rect pieces, same wire, wood/MDF, wire layer only,
   stamp-and-place.** Offer pattern + build sheet for other shapes; do not offer other metals,
   resin depth or enamel as supported.
3. **Do not edit `registration_tray.scad` or the card values.** Add a parameterised tray/stamp
   file and diff the card output against the current build in CI.
4. **State clearly that kiln enamel is a different product** (aluminium and wood cannot be
   fired) and keep it out of the roadmap until a customer needs it.
5. **Large pieces: paper pattern at 100 % first, tiled stamp second**; add bed-fit asserts per
   profile (single tray to ~235 x 195, stamp ~232 x 204 on 250 x 210).
6. **Add a stamp ridge-gap rule and a stamp coupon.** The gate currently checks groove land,
   which is irrelevant to the interior stamp-and-place path.
7. **Generate every validation sentence from the profile evidence field**, so an unvalidated
   piece cannot print "bench-tested".

## Questions for the owner

1. First piece to try: what size and substrate would you actually make (coasters, plaques,
   pendants)? Can I assume rectangular first?
2. Fill: do you plan resin only, or do you want enamel eventually? (Enamel means copper or
   steel base and a kiln; it is a separate product.)
3. Is there a second wire (copper, brass) you want, and would you bench-test sharp folds on it
   before it ships?
4. Which printer and bed will users have: 250 x 210, or 256 x 256? Should the tooling ever
   exceed one bed?
5. For large pieces, would you accept a paper pattern instead of a stamp?
6. Is the `free_clear` 0.5/0.1 asymmetry intended, or just V1 history that a new profile may
   make symmetric?
7. Are round pieces needed? If so, would a flat (D-cut) on the blank be acceptable as the
   rotation datum?
