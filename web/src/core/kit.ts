// Text and drawings for the manufacturing kit. Pure functions; the zip is assembled in main.ts.
import { CARD } from "./card";
import { chainWires, midpoint, type Design, type EditState, type Pt, type Wall } from "./graph";
import { LIMITS, type Review } from "./review";

export interface KitWire { n: number; length_mm: number; kind: "loop" | "open" | "free"; at: Pt; walls: string[] }

/** The art wires, numbered longest first. `at` is where the number is printed. */
export function kitWires(design: Design, s: EditState): KitWire[] {
  const byId = new Map<string, Wall>(design.walls.map((w) => [w.id, w]));
  return chainWires(design, s)
    .sort((a, b) => b.length_mm - a.length_mm)
    .map((w, i) => {
      const walls = w.walls.map((id) => byId.get(id)!), longest = walls.reduce((a, b) => (b.length_mm > a.length_mm ? b : a));
      // a chain is a loop if every junction it touches is used twice, i.e. it has no loose end
      const ends = new Map<string, number>();
      for (const wl of walls) if (!wl.closed) for (const p of [wl.points[0], wl.points[wl.points.length - 1]]) { const k = p[0].toFixed(3) + "," + p[1].toFixed(3); ends.set(k, (ends.get(k) ?? 0) + 1); }
      const loop = walls.every((wl) => wl.closed) || [...ends.values()].every((c) => c % 2 === 0);
      return { n: i + 1, length_mm: w.length_mm, kind: walls[0].free ? "free" as const : loop ? "loop" as const : "open" as const, at: midpoint(longest.points), walls: w.walls };
    });
}

const frameLengths = () => {
  const { w, h, r, wire, middle_inset: m, window: win } = CARD, o = wire / 2, ro = r - o;
  return [
    ["Outer frame", 2 * (w - 2 * o - 2 * ro) + 2 * (h - 2 * o - 2 * ro) + 2 * Math.PI * ro],
    ["Middle frame", 2 * (w - 2 * m) + 2 * (h - 2 * m)],
    ["Window frame", 2 * win.w + 2 * win.h],
  ] as [string, number][];
};

const pad = (s: string | number, n: number) => String(s).padStart(n);

export function cutList(name: string, wires: KitWire[]): string {
  const frames = frameLengths(), art = wires.reduce((t, w) => t + w.length_mm, 0), fr = frames.reduce((t, f) => t + f[1], 0);
  return [
    `CUT LIST - ${name}`,
    `Wire: flat, ${CARD.wire} mm thick, on edge. Lengths are along the wire centre-line in millimetres.`,
    `They are measured on the drawn pattern. Cut each piece a little long and trim to fit.`,
    ``,
    `FRAMES`,
    ...frames.map(([n, l]) => `  ${n.padEnd(14)} ${pad(l.toFixed(1), 7)} mm   closed loop`),
    ``,
    `ART WIRES (numbers match master_pattern.svg)`,
    ...wires.map((w) => `  W${String(w.n).padEnd(4)} ${pad(w.length_mm.toFixed(1), 7)} mm   ${w.kind === "loop" ? "closed loop" : w.kind === "free" ? "free wire (stands on nothing)" : "open, butts against other wires"}${w.length_mm < LIMITS.tweezers_mm ? "   tweezers" : ""}`),
    ``,
    `TOTAL  frames ${fr.toFixed(0)} mm + art ${art.toFixed(0)} mm = ${(fr + art).toFixed(0)} mm of wire, ${wires.length + 3} pieces`,
    ``,
  ].join("\n");
}

export function reportText(name: string, rv: Review, wires: KitWire[], notes: string[]): string {
  const count = (k: string) => rv.issues.filter((i) => i.kind === k).length;
  return [
    `MANUFACTURABILITY REPORT - ${name}`,
    ``,
    `Art wires ${rv.wires}, total ${rv.wire_mm.toFixed(0)} mm. Cells to fill ${rv.cells}. Free wires ${rv.free}.`,
    `Longest wire ${wires[0]?.length_mm.toFixed(0) ?? 0} mm, shortest ${wires[wires.length - 1]?.length_mm.toFixed(1) ?? 0} mm.`,
    ``,
    `CHECKS (every limit is an assumption carried over from V1; none has been bench-tested)`,
    `  Cells under ${LIMITS.min_cell_mm2} mm2 (may be too small to fill) ........ ${count("small_cell")}`,
    `  Cells under ${LIMITS.min_width_mm} mm wide (wires very close) ............ ${count("narrow_cell")}`,
    `  Wires under ${LIMITS.tweezers_mm} mm (tweezers) .......................... ${count("short_wire")}`,
    `  Free wires (enclose nothing, will not stand alone) ... ${count("free_wire")}`,
    `  Wires that separate nothing ........................... ${count("dangling")}`,
    `  Wires that cross ...................................... ${count("crossing")}`,
    `  Curves tighter than ${LIMITS.min_radius_mm} mm radius ...................... ${count("tight_bend")}`,
    `  Sharp folds (for information) ......................... ${rv.corners}`,
    ``,
    `NOT CHECKED IN THIS VERSION`,
    `  Land between grooves as printed, wires closer than the fill limit that do not form a cell,`,
    `  assembly effort and time. Look the pattern over before cutting wire.`,
    ``,
    ...(rv.issues.length ? [`DETAIL`, ...rv.issues.map((i) => `  at (${i.at[0].toFixed(1)}, ${i.at[1].toFixed(1)}) mm in the art window: ${i.message}`), ``] : []),
    ...(notes.length ? [`SOURCE NOTES`, ...notes.map((n) => `  ${n}`), ``] : []),
  ].join("\n");
}

export function kitReadme(name: string, date: string, stl: string[] = [], stlNote = ""): string {
  return [
    `${name} - cloisonne manufacturing kit`,
    `Made ${date} with PokeCloisonne.`,
    ``,
    `START HERE: manufacturing/print_guide.md, then manufacturing/assembly_guide.md`,
    ``,
    `patterns/master_pattern.svg       the card front in millimetres: blank, three frame wires, numbered art wires`,
    `patterns/template_print.svg       the same at true size with a 50 mm check bar: print at 100 %, measure the bar`,
    `previews/preview.png              the pattern with your colours`,
    `manufacturing/cut_list.txt        every wire with its length`,
    `manufacturing/report.txt          manufacturability checks and what was not checked`,
    `manufacturing/print_guide.md      what to print, in what order, with what settings`,
    `manufacturing/assembly_guide.md   how to build the card`,
    `manufacturing/pattern_data.scad   the pattern as the fixture files read it (for OpenSCAD users)`,
    ...(stl.length ? [`stl/                              3D-printable fixtures: ${stl.join(", ")}`] : [`stl/                              NOT INCLUDED in this export`]),
    `project/                          the editable project (open it in the app to keep working) and metadata`,
    ``,
    ...(stlNote ? [stlNote.trim(), ``] : []),
    `NOTHING IN THIS KIT HAS BEEN BENCH-TESTED from this version of the software. The registration tray`,
    `is the one part whose fit was proven on an earlier prototype. Print the tolerance coupon first.`,
    `Card: ${CARD.w} x ${CARD.h} mm blank, wire ${CARD.wire} mm, art window ${CARD.window.w} x ${CARD.window.h} mm.`,
    ``,
  ].join("\n");
}

/** Numbers and a scale bar to overlay on the card SVG (inserted before </svg>). */
export function annotations(wires: KitWire[], scaleBar: boolean): string {
  const { window: win, h } = CARD;
  const nums = wires.map((w) => `<text x="${(win.x + w.at[0]).toFixed(2)}" y="${(win.y + w.at[1]).toFixed(2)}">${w.n}</text>`).join("");
  const bar = scaleBar ? `<g stroke="#000" stroke-width="0.15" fill="none"><path d="M6.75 ${h - 2}h50M6.75 ${h - 3}v2M56.75 ${h - 3}v2"/></g><text x="31.75" y="${h - 2.6}" font-size="1.6" text-anchor="middle" fill="#000" font-family="sans-serif">50 mm: check with a ruler after printing</text>` : "";
  return `<g id="numbers" font-family="sans-serif" font-size="1.3" font-weight="700" fill="#1a3fb0" text-anchor="middle" dominant-baseline="central" stroke="#fff" stroke-width="0.35" paint-order="stroke">${nums}</g>${bar}`;
}
