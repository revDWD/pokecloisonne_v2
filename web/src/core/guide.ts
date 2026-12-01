// The two documents that tell the maker how to use the printed fixtures: what to print, and how to
// build the card. Plain Markdown, plain steps. Every quantity is either computed from the input or
// carried over from V1 with its source named next to the constant. Nothing here has been bench-tested
// in V2; the "About this guide" box says which parts V1's bench log does support.
import { CARD } from "./card";
import type { KitWire } from "./kit";
import { LIMITS, type Review } from "./review";

export interface GuideInput {
  name: string; date: string;
  wires: KitWire[];                 // from kitWires()
  review: Review;
  fixtures: { file: string; what: string; prebuilt: boolean; included: boolean }[];   // which STL files are in this kit
  pins: number;                     // forming pins on the pin jig
  detail?: { n: number; tool: string }[];   // wires to be formed on a secondary detail tool (may be empty or absent)
}

// ---- Constants. Source in brackets: V1 = /pokecloisonne, V2 = this repo. ----
// Print settings: V1 README.md section 5. The V1 validation log records the printer (Prusa, 0.4 mm nozzle)
// and which parts fitted, but not these slicer settings individually.
const NOZZLE_MM = 0.4;           // V1 README s5 / VALIDATION_LOG "Equipment"
const LAYER_MM = 0.15;           // V1 README s5: groove depth 0.75 mm is exactly 5 layers
const FIRST_LAYER_MM = 0.2;      // V1 README s5
const PERIMETERS = 3;            // V1 README s5
const TOP_LAYERS = 7;            // V1 README s5: "7 or more"
const INFILL_PCT = 20;           // V1 README s5
// Tolerance coupon: V1 README s2 and VALIDATION_LOG round 1.
const COUPON_SETS = 6;           // six groove sets, 1 to 6 notches
const COUPON_FIRST_MM = 0.1;     // narrowest set is wire thickness + 0.10 mm
const COUPON_LAST_MM = 0.6;      // widest set is wire thickness + 0.60 mm
const CLEAR_BEST: [number, number] = [0.2, 0.3];   // VALIDATION_LOG: 0.20 to 0.30 worked best
const CLEAR_USED_MM = 0.25;      // VALIDATION_LOG: 0.25 chosen (groove 0.53 mm)
// Wire handling: V1 guide.py and README s7.
const WIRE_HEIGHT_MM = 1.0;      // V1 README / VALIDATION_LOG "Equipment": 0.28 thick x 1.0 tall
const SHORT_LEG_MM = 1.5;        // V1 guide.py (scoring.SHORT_LEG_MM): legs shorter cannot be held in pliers
// Blank preparation: V1 guide.py steps 1 and 2.
const SEAL_DRY_H = 1;            // PVA thinned 1:1 with water, dry flat at least 1 hour
const SAND_STROKES = "three or four";
const SAND_GRIT = 320;
// Glue and press: V1 guide.py steps 6 to 14, README s7.
// Glue mass: guide.py says 0.9 to 1.2 g, but qa_review_rev2.md P1-1 found that inconsistent with the spreader
// (ridge too tall) and recommends 0.7 to 0.9 g (as in transfer_review.md 7.1 after correction). We use the
// spreader-consistent figure and say it is unvalidated.
const GLUE_G: [number, number] = [0.7, 0.9];
const FILM_MM = 0.17;            // parts.json glue_spreader: meters a 0.17 mm film; README s7 "edge A, about 0.17 mm"
const SPREAD_S = 30;             // guide.py step 7: "Target 30 seconds"
const CONTACT_S = 90;            // guide.py step 8: contact by 90 seconds
const HAND_KG = 1;               // guide.py step 9: about 1 kg of hand force
const HAND_S = 5;                //                  for 5 seconds
const FLIP_S = 20;               // guide.py step 10: turn over within 20 seconds of contact
const TAPS: [number, number] = [10, 20];   // guide.py step 11
const WEIGHT_KG = 0.5;           // guide.py step 12
const WAIT_MIN: [number, number] = [45, 60];   // guide.py step 12; README s7: find your time on the transfer coupon
const REWAIT_MIN = 30;           // guide.py step 14: put the jig back on for 30 minutes
const FOAM_MM = 2;               // guide.py step 6: press block with its 2 mm foam face
const BANDS = 2;                 // guide.py step 6: two rubber bands
const TRANSFER_FRACTION = "about half";   // VALIDATION_LOG round 1: ~50 % transferred on the first press (old flip process)

const f1 = (x: number) => x.toFixed(1);
const f2 = (x: number) => x.toFixed(2);
const W = (n: number) => `W${n}`;
const wlist = (ns: number[]) => ns.map(W).join(", ");

/** The three frame loops: formed centre-line length and outside size. Same geometry as kit.ts's cut list. */
export function frameDims() {
  const { w, h, r, wire, middle_inset: m, window: win } = CARD, o = wire / 2, ro = r - o;
  return [
    { name: "Outer frame", notches: 1, length: 2 * (w - 2 * o - 2 * ro) + 2 * (h - 2 * o - 2 * ro) + 2 * Math.PI * ro, outside: [w, h] as [number, number] },
    { name: "Middle frame", notches: 2, length: 2 * (w - 2 * m) + 2 * (h - 2 * m), outside: [w - 2 * m + wire, h - 2 * m + wire] as [number, number] },
    { name: "Window frame", notches: 3, length: 2 * win.w + 2 * win.h, outside: [win.w + wire, win.h + wire] as [number, number] },
  ];
}

type Part = "tolerance" | "xcoupon" | "tray" | "press" | "spreader" | "wirejig" | "mandrel" | "pin" | "stamp" | "other";
const partOf = (fx: { file: string; what: string }): Part => {
  const s = (fx.file + " " + fx.what).toLowerCase();
  if (/tolerance/.test(s)) return "tolerance";
  if (/transfer.?coupon|glue-transfer/.test(s)) return "xcoupon";
  if (/transfer.?jig|stamp/.test(s)) return "stamp";
  if (/pin/.test(s)) return "pin";
  if (/mandrel/.test(s)) return "mandrel";
  if (/wire.?(set.?)?jig/.test(s)) return "wirejig";
  if (/tray/.test(s)) return "tray";
  if (/press/.test(s)) return "press";
  if (/spreader/.test(s)) return "spreader";
  return "other";
};
const PRINT_RANK: Record<Part, number> = { tolerance: 0, tray: 1, press: 2, spreader: 3, xcoupon: 4, wirejig: 5, mandrel: 6, pin: 7, stamp: 8, other: 9 };

const included = (g: GuideInput) => g.fixtures.filter((f) => f.included);
const findPart = (g: GuideInput, p: Part) => included(g).find((f) => partOf(f) === p);
const code = (s: string) => "`" + s + "`";

/** Markdown: what to print, in what order, with what settings. */
export function printGuide(g: GuideInput): string {
  const fx = included(g).slice().sort((a, b) => PRINT_RANK[partOf(a)] - PRINT_RANK[partOf(b)]);
  const o: string[] = [`# Printing guide: ${g.name}`, `Made ${g.date}.`, ""];
  o.push("This lists what to print for this card, in what order, and with what settings. You do not need any CAD software: every file is ready to print as it is.", "");
  o.push("> **Status.** The settings below come from the first version of this project (V1), whose bench log records a printer with a " +
    `${NOZZLE_MM} mm nozzle and that the registration tray, the ${CLEAR_USED_MM} mm slot clearance and the wire jig worked. The individual slicer settings were carried over, not re-tested here.`, "");
  o.push("## Files in this kit", "");
  o.push("| File | What it is for | Kind |", "|---|---|---|");
  for (const f of fx) o.push(`| ${code(f.file)} | ${f.what} | ${f.prebuilt ? "Prebuilt: the same for every pattern" : "Made for this pattern"} |`);
  if (!fx.length) o.push("| (none) | | |");
  o.push("");
  o.push("## Printer settings", "");
  o.push("Use these for every file unless a note says otherwise.", "");
  o.push("| Setting | Value |", "|---|---|");
  o.push(`| Nozzle | ${NOZZLE_MM} mm |`);
  o.push(`| Layer height | ${LAYER_MM} mm (the groove depth is a whole number of these layers), first layer ${FIRST_LAYER_MM} mm |`);
  o.push("| Material | PETG for the wire jig and the registration tray (white glue bonds to PETG poorly, so the jig lets go). PLA is fine for the coupon, the frame mandrels and the pin jig |");
  o.push(`| Walls and top | ${PERIMETERS} perimeters, ${TOP_LAYERS} or more solid top layers (the grooves are cut into the top layers), external perimeters first, thin-wall detection on, classic perimeter generator |`);
  o.push(`| Infill | ${INFILL_PCT} % grid or gyroid |`);
  o.push("| Ironing | Off (it drags plastic into narrow grooves) |");
  o.push("| Supports | None |");
  o.push("| Orientation | As exported, flat on the bed, grooves and pockets facing up. Do not rotate |");
  o.push("| Seam | Rear or aligned |", "");
  const hasPress = findPart(g, "press") || findPart(g, "spreader");
  if (hasPress) o.push("V1 gives no separate material for the press block or the glue spreader. Use the same settings as the jig.", "");
  o.push("## Print order", "");
  let n = 0;
  const step = (s: string) => o.push(`${++n}. ${s}`);
  const tol = findPart(g, "tolerance");
  if (tol) {
    step(`**Print the tolerance coupon first** (${code(tol.file)}). Slots this narrow print slightly narrower than drawn, and it differs between printers and filaments, so do not skip this.`);
    o.push(`   - It has ${COUPON_SETS} sets of grooves, marked by 1 to ${COUPON_SETS} notches on the edge. Each set is wider than your wire by ${COUPON_FIRST_MM} mm (1 notch) up to ${COUPON_LAST_MM} mm (${COUPON_SETS} notches), in equal steps.`);
    o.push("   - For each set, try a short straight piece of your wire in the 4 mm groove and in the 15 mm groove.");
    o.push("   - The best set is the narrowest one where the wire drops in with light pressure from tweezers, stands upright on its own, and lifts out without lifting the coupon.");
    o.push(`   - In V1 the best sets were the ones ${CLEAR_BEST[0].toFixed(2)} to ${CLEAR_BEST[1].toFixed(2)} mm wider than the wire, and the parts in this kit use ${CLEAR_USED_MM.toFixed(2)} mm. If your best set is clearly outside that range, your printer differs from V1's: stop here, because the jig in this kit will fit loosely or too tightly.`);
  } else {
    step("**Check the groove fit before printing the jig.** The tolerance coupon is not in this kit. Slots print slightly narrower than drawn and it differs between printers, so print the wire jig and test a short piece of your wire in several grooves before making a card.");
  }
  const tray = findPart(g, "tray");
  if (tray) step(`**Print the registration tray** (${code(tray.file)}). Push a real blank into it: it should seat with very little play and come out easily. This is the part V1 validated on several blanks.`);
  const others = fx.filter((f) => ["press", "spreader", "xcoupon"].includes(partOf(f)));
  if (others.length) {
    step(`**Print the parts that are the same for every card:** ${others.map((f) => code(f.file)).join(", ")}.`);
    if (findPart(g, "xcoupon")) o.push("   - The glue-transfer coupon is for trial presses on scrap blanks before your first real card. Print two.");
  }
  const mine = fx.filter((f) => !f.prebuilt && ["wirejig", "mandrel", "pin", "stamp", "other"].includes(partOf(f)));
  const mineAll = fx.filter((f) => ["wirejig", "mandrel", "pin", "stamp", "other"].includes(partOf(f)));
  const list = mineAll.length ? mineAll : mine;
  if (list.length) {
    step("**Print the parts made for this pattern:**");
    for (const f of list) {
      const p = partOf(f);
      const note = p === "wirejig" ? "the main part: it shapes and holds every wire, and the finished card is made from it. The pattern in its floor is mirrored; that is correct"
        : p === "mandrel" ? "three blocks the frame wires are wrapped round"
          : p === "pin" ? `a board for bending wire over ${g.pins} pin${g.pins === 1 ? "" : "s"}`
            : p === "stamp" ? "optional: it only marks where wire goes, it does not place it" : f.what;
      o.push(`   - ${code(f.file)}: ${note}.`);
    }
    o.push("   - Once printed, clear any stringing out of the grooves with a pin before first use.");
  }
  step("**Check each print before you use it.** Run a pin along every groove; it should not catch. Fit a piece of wire in a groove; it should drop to the bottom without force.");
  o.push("");
  o.push(`Each fixture is roughly 10 to 35 cm³ of plastic (V1 estimate). If you change nozzle or material, print the coupon again.`, "");
  return o.join("\n");
}

/** Markdown: the build, step by step. */
export function assemblyGuide(g: GuideInput): string {
  const { wires, review } = g;
  const tweezers = wires.filter((w) => w.length_mm < LIMITS.tweezers_mm);
  const free = wires.filter((w) => w.kind === "free");
  const detail = (g.detail ?? []).filter((d, i, a) => wires.some((w) => w.n === d.n) && a.findIndex((e) => e.n === d.n) === i);
  const detailSet = new Set(detail.map((d) => d.n));
  const main = wires.filter((w) => !detailSet.has(w.n));
  const frames = frameDims();
  const artMm = wires.reduce((t, w) => t + w.length_mm, 0);
  const has = (p: Part) => !!findPart(g, p);
  const fileOf = (p: Part) => { const f = findPart(g, p); return f ? ` (${code(f.file)})` : ""; };
  const missing = (p: Part, what: string) => (has(p) ? "" : ` (not in this kit: ${what})`);

  const o: string[] = [`# Assembly guide: ${g.name}`, `Made ${g.date}.`, ""];
  o.push("> **About this guide.** Parts of it are backed by bench work and parts are not. Please read this before you start.");
  o.push(">");
  o.push(`> - **Tested on a bench in V1:** the registration tray fit, the ${CLEAR_USED_MM.toFixed(2)} mm slot clearance in the grooves, and the jig forming wire and positioning it accurately.`);
  o.push(`> - **Observed once:** in V1's only trial, ${TRANSFER_FRACTION} of the wires moved from the jig to the card on the first press (with an older flip-over method). The rest were set by hand without trouble. **Expect to set some wires by hand.**`);
  o.push("> - **Not tested in this version:** everything else. That includes the transfer procedure, the glue amount and all the timings, the frame mandrel sizes, and filling the cells. Treat every quantity below as a starting point, and write down what happens.");
  o.push("");
  o.push("## This card at a glance", "");
  o.push(`- ${wires.length} art wire${wires.length === 1 ? "" : "s"}, ${f1(artMm)} mm in total, and 3 frame loops. Numbers W1 to W${wires.length} are printed on ${code("patterns/master_pattern.svg")} and ${code("previews/preview.png")}, longest first. Lengths are in ${code("manufacturing/cut_list.txt")}.`);
  o.push(`- ${tweezers.length} wire${tweezers.length === 1 ? " is" : "s are"} under ${LIMITS.tweezers_mm} mm and can only be handled with tweezers${tweezers.length ? ": " + wlist(tweezers.map((w) => w.n)) : ""}.`);
  if (free.length) o.push(`- ${free.length} free wire${free.length === 1 ? "" : "s"} (${wlist(free.map((w) => w.n))}): they enclose nothing and do not touch another wire, so only the groove and the glue hold them. Load them with tweezers, check them first when you lift the jig, and expect to set some by hand with a dot of glue.`);
  if (detail.length) o.push(`- ${detail.length} wire${detail.length === 1 ? " is" : "s are"} formed on a detail tool instead of the main bending method: ${detail.map((d) => `${W(d.n)} (${d.tool})`).join(", ")}.`);
  o.push("");
  if (review.issues.length) {
    o.push("## Look at these before you cut any wire", "");
    o.push("The checks on the pattern found the following. Decide whether to change the pattern or accept each one.", "");
    const cap = 8;
    for (const i of review.issues.slice(0, cap)) o.push(`- At (${f1(i.at[0])}, ${f1(i.at[1])}) mm in the art window: ${i.message}.`);
    if (review.issues.length > cap) o.push(`- and ${review.issues.length - cap} more in ${code("manufacturing/report.txt")}.`);
    o.push("");
  }
  o.push("## What you need", "");
  o.push(`- Flat aluminium wire, ${CARD.wire} mm thick and about ${WIRE_HEIGHT_MM.toFixed(1)} mm tall, enough for ${f1(artMm + frames.reduce((t, f) => t + f.length, 0))} mm plus spare (the cut list gives each piece)`);
  o.push(`- Wooden blanks, ${CARD.w} x ${CARD.h} mm. Several, because some will be used up on trial presses`);
  o.push("- Wire cutters, small pliers, fine tweezers, calipers, a ruler");
  o.push("- Isopropyl alcohol and a cloth");
  o.push(`- White (PVA) glue, water to thin some of it, ${SAND_GRIT} grit sandpaper, a strip of copy paper, a sheet of card, a screwdriver, a timer, ${BANDS} rubber bands, a ${WEIGHT_KG} kg weight`);
  o.push(`- The wire jig${fileOf("wirejig")}${missing("wirejig", "needed")}`);
  o.push(`- The frame mandrels${fileOf("mandrel")}${missing("mandrel", "you will need blocks to wrap the three frame loops round")}`);
  o.push(`- A press block with a ${FOAM_MM} mm foam face${fileOf("press")}${missing("press", "you need a flat block that fits inside the blank outline")}`);
  o.push(`- The notched glue spreader${fileOf("spreader")}${missing("spreader", "you need a notched spreader that leaves a thin even film")}`);
  o.push(`- The registration tray${fileOf("tray")}${missing("tray", "needed for filling and curing")}`);
  if (has("pin")) o.push(`- The pin jig${fileOf("pin")} with its ${g.pins} pin${g.pins === 1 ? "" : "s"}`);
  if (has("stamp")) o.push(`- Optional: the pattern stamp${fileOf("stamp")}, which marks guide lines on the blank`);
  o.push(`- All printed files in this kit: ${included(g).map((f) => code(f.file)).join(", ") || "none"}. The printing guide says how to print them.`);
  o.push("- Never use superglue (cyanoacrylate) in the jig. It runs down the grooves and bonds the wire, the blank and the jig together.", "");

  let n = 0;
  const step = (s: string) => o.push(`${++n}. ${s}`);

  o.push("## Prepare the blanks (once per batch)", "");
  step(`Seal both faces of each blank with PVA thinned 1:1 with water. Wipe off the excess and dry it flat for at least ${SEAL_DRY_H} hour. Then sand the face with ${SAND_STROKES} strokes of ${SAND_GRIT} grit.`);
  step("Put each blank face-up on a flat surface and try to slide a strip of copy paper under it. If the paper slides under anywhere, the blank is warped: set it aside.");
  o.push("");

  o.push("## Form the frame loops", "");
  step(`Wipe the wire with a cloth wet with isopropyl alcohol. Cut three pieces, a little long, for the frames.${missing("mandrel", "you will need blocks of the right size")}`);
  o.push("   | Frame | Mandrel notches | Wire length | Outside size of the finished loop |", "   |---|---|---|---|");
  for (const f of frames) o.push(`   | ${f.name} | ${f.notches} | ${f1(f.length)} mm | ${f2(f.outside[0])} x ${f2(f.outside[1])} mm |`);
  step("Start each wire at the notch in the middle of a long side of its block. Wrap it round the block on edge, pressing it into each corner, and cut it where it meets the start so the two ends butt. The soft wire springs back a little: if the corners come out open, press them in again. Slide the loop off upwards.");
  step("Measure each loop with calipers against the outside size in the table. A loop that is clearly too small will not seat in the jig. The frame sizes in this kit have not yet been checked on real loops, so tell us what you measure.");
  o.push("");

  o.push("## Form the art wires", "");
  step("Cut the art wires from the cut list, a little long, and trim each to fit the template at true size (print " + code("patterns/template_print.svg") + " at 100 % and check the 50 mm bar with a ruler). Keep the wires wiped clean.");
  const formList = main.map((w) => `${W(w.n)}`);
  step(`Form the wires in number order, longest first: ${formList.length ? (formList.length > 12 ? `${formList.slice(0, 12).join(", ")} and the rest` : formList.join(", ")) : "none"}. Form the tweezers-only wires last and keep them in a dish so they do not get lost.`);
  o.push(`   - A straight wire is held upright only by the walls of its groove and may lean. Bent wires and closed loops stand up on their own.`);
  o.push(`   - A leg shorter than ${SHORT_LEG_MM} mm cannot be held in pliers: bend it over a pin${has("pin") ? " or on the pin jig" : ""}.`);
  if (has("pin")) {
    step(`Using the pin jig: place the ${g.pins} steel pin${g.pins === 1 ? "" : "s"} in their holes (or use the printed pins if your jig has them). Hold one end of the wire against the first pin, bend it round the next pin, and continue along the engraved line. Lift it off and compare it with the line. The pin jig shapes the bends but cannot hold the wire in position; the wire jig does that. The amount the wire springs back varies, so form it slightly past the line and check it.`);
  }
  if (detail.length) {
    step(`Form these wires on the detail tool instead: ${detail.map((d) => `${W(d.n)} (${d.tool}, ${f1(wires.find((w) => w.n === d.n)!.length_mm)} mm)`).join("; ")}. Check each against the template. Set them aside in a dish: they are loaded into the jig last, in number order, after the other art wires.`);
  }
  o.push("");

  o.push("## Load the wire jig", "");
  const loops = main.filter((w) => w.kind === "loop"), frees = main.filter((w) => w.kind === "free"), open = main.filter((w) => w.kind === "open");
  const fmtW = (w: KitWire) => `${W(w.n)}, ${f1(w.length_mm)} mm${w.length_mm < LIMITS.tweezers_mm ? ", tweezers" : ""}`;
  step("Load the jig in the order below. The pattern in the jig is mirrored, so left and right swap when you look into it. Every wire must drop to the bottom of its groove and lift out again with tweezers with no resistance.");
  o.push(`   - First the window frame, then the middle frame. The outer frame goes in last.`);
  o.push(`   - Then the wires that need nothing else in place: closed loops and free pieces.${loops.length + frees.length ? "" : " (There are none on this card.)"}`);
  for (const w of [...loops, ...frees]) o.push(`     - ${fmtW(w)} (${w.kind === "loop" ? "closed loop" : "free"})`);
  o.push("   - Then the open wires, which run between other wires. The longest go in first, because shorter wires butt against them:");
  for (const w of open) o.push(`     - ${fmtW(w)}`);
  if (detail.length) o.push("   - Then the wires you formed on the detail tool, in number order, with tweezers.");
  o.push("   - Last, the outer frame. Check that it lies down all the way round with its joint closed. Lay it on the blank you are about to use: it must not hang over the wood on the edges away from the datum corner. If it does, use another blank, or leave the outer frame out and set it by hand after the press.");
  step("Drop-out test: hold a sheet of card over the loaded jig, turn it over, tap twice, and turn it back. Every wire that did not fall onto the card is being gripped by its groove. Re-form that wire until it drops, then reload it.");
  o.push("");

  o.push("## Glue, press and turn over", "");
  step(`Lay out: the blank, the glue, the notched spreader, the press block with its ${FOAM_MM} mm foam face, ${BANDS} rubber bands and the ${WEIGHT_KG} kg weight. Start a timer.`);
  step(`Put ${GLUE_G[0]} to ${GLUE_G[1]} g of PVA on the blank face and draw it out diagonally with the notched spreader to an even film (the spreader is made for a film of about ${FILM_MM} mm), right to the edges, in about ${SPREAD_S} seconds. Wipe any glue off the four edge faces of the blank with a fingertip: glue there sticks the blank to the jig. **This quantity is not tested.** An independent check of V1 found its first figure (0.9 to 1.2 g) too high for the spreader, so this lower figure is used. Judge it on the trial presses and write down what you used.`);
  step(`Stand the blank against the two long-edge pads, slide it to the short-edge pad, and hinge it down onto the wire. **Make contact within ${CONTACT_S} seconds of spreading.**`);
  step(`Put the press block on the back of the blank, foam side down. Press with about ${HAND_KG} kg of hand force for ${HAND_S} seconds.`);
  step(`Slip the ${BANDS} rubber bands round the block and the jig at the band notches. Keep your thumbs in the thumb gaps so the blank stays against its pads, and **turn the whole stack over** onto the press block, within ${FLIP_S} seconds of contact.`);
  step(`Tap the back of the jig ${TAPS[0]} to ${TAPS[1]} times with a screwdriver handle, moving over the whole area, so that loose wires drop onto the glue.`);
  step(`Put the ${WEIGHT_KG} kg weight on the back of the jig. Leave it for ${WAIT_MIN[0]} to ${WAIT_MIN[1]} minutes. The right time depends on your glue: the glue-transfer trial presses are the place to find it.`);
  o.push("");

  o.push("## Lift the jig and check the wires", "");
  step("Take off the weight and the bands. Hold the blank down through the two finger notches and lift the jig straight up.");
  step(`While the glue is still soft, look at every wire. Stand any that lean upright with tweezers. For a wire still in the jig, put a dot of glue on the blank where it belongs and set it by hand, using its neighbours as guides, or put the jig back on for ${REWAIT_MIN} minutes. Set the wires you were warned about first${tweezers.length ? `: the tweezers-only wires (${wlist(tweezers.map((w) => w.n))})` : ""}${free.length ? `${tweezers.length ? " and" : ":"} the free wires (${wlist(free.map((w) => w.n))})` : ""}.`);
  step("Write down which wires stayed in the jig and whether their top edges had glue on them. Clean tops mean they never touched glue: use more film, a flatter blank, and more tapping. Glue on the tops means the bond was too weak at the lift (wait longer), or the groove gripped the wire (re-form it).");
  step("Leave the card face-up overnight to cure.");
  o.push("");

  o.push("## Fill the cells", "");
  step(`Scrape any dried glue off the edge faces of the blank, then seat the blank face-up in the registration tray${missing("tray", "or support the blank flat")}.`);
  const small = review.issues.filter((i) => i.kind === "small_cell").length;
  step(`Fill each cell with the colour shown on ${code("previews/preview.png")}. Filling has not been tested at all, so follow the instructions for your fill material and work on a spare card first.${small ? ` The review found ${small} small cell${small === 1 ? "" : "s"} (under ${LIMITS.min_cell_mm2} mm²) that will be fiddly to fill.` : ""}`);
  o.push("");
  o.push("## After the build", "");
  o.push("Note how long each phase took, which wires needed setting by hand, and whether the loops fitted. These notes are what will make this guide trustworthy.", "");
  return o.join("\n");
}
