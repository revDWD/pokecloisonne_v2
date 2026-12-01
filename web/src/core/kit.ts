// Text and drawings for the manufacturing kit. Pure functions; the zip is assembled in main.ts.
import { CARD } from "./card";
import { chainWires, midpoint, type Design, type EditState, type Pt, type Wall } from "./graph";
import { pathMetrics } from "../engine/smooth";
import { stitch } from "./scad";
import { LIMITS, smallLoop, type Review, type SmallLoop } from "./review";

/** What one end of a wire meets. `through`: it ends against the side of a wire (a stem on a through-wire);
 *  otherwise it only touches the end of another wire. */
export type EndMeets = { to: "frame" } | { to: "wire"; n: number; through: boolean } | { to: "free" };

export interface KitWire {
  n: number;                        // 1 = loaded into the jig first (see the loading rule below)
  length_mm: number;
  kind: "loop" | "open" | "free";
  at: Pt;                           // where the number is printed on the master pattern
  walls: string[];
  points: Pt[];                     // one continuous path, art-window mm; a closed loop repeats its first point
  closed: boolean;
  ends: [EndMeets, EndMeets] | null;   // start and end of `points`; null for a closed loop
  folds: number;                    // sharp folds (pathMetrics corners)
  small_loop: SmallLoop | null;     // a closed loop too small to bend freehand (information only)
}

/** How close an end must be to something to count as meeting it. */
export const MEET_MM = 0.15;

const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
const pathDist = (p: Pt, pts: Pt[]) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(p, pts[i - 1], pts[i])); return d; };

/** The art wires, numbered in LOADING order (W1 goes into the jig first). This is the one order used
 *  everywhere: cut list, build sheet, guide, drawings. The rule is V1's (cloisonne/geom.py analyse_wires):
 *   1. a wire that ends against the side of another wire (a stem on a through-wire) goes in after it,
 *      so the wire it butts against is already in place: level 0 = nothing to wait for, level 1 = ends
 *      against level 0, and so on;
 *   2. within a level, closed loops first (they stand on their own), then open wires;
 *   3. within that, longest first (long boundary wires before small interior ones).
 *  Two wires that end against each other in a cycle cannot both go first: the longer one does. */
export function kitWires(design: Design, s: EditState): KitWire[] {
  const byId = new Map<string, Wall>(design.walls.map((w) => [w.id, w]));
  const [WW, WH] = design.window_mm;
  const chains = chainWires(design, s).map((c) => {
    const walls = c.walls.map((id) => byId.get(id)!), st = stitch(walls);
    const longest = walls.reduce((a, b) => (b.length_mm > a.length_mm ? b : a));
    // a chain is a loop if every junction it touches is used twice, i.e. it has no loose end
    const ends = new Map<string, number>();
    for (const wl of walls) if (!wl.closed) for (const p of [wl.points[0], wl.points[wl.points.length - 1]]) { const k = p[0].toFixed(3) + "," + p[1].toFixed(3); ends.set(k, (ends.get(k) ?? 0) + 1); }
    const loop = walls.every((wl) => wl.closed) || [...ends.values()].every((x) => x % 2 === 0);
    return { c, st, kind: walls[0].free ? "free" as const : loop ? "loop" as const : "open" as const, at: midpoint(longest.points) };
  });
  const N = chains.length;
  // what each end of each open chain meets: raw (index-based) first, numbers after the order is known
  type Raw = { to: "frame" } | { to: "wire"; j: number; through: boolean } | { to: "free" };
  const raw: ([Raw, Raw] | null)[] = chains.map((ch, i) => {
    if (ch.st.closed) return null;
    const pts = ch.st.points;
    const meet = (p: Pt): Raw => {
      if (p[0] <= MEET_MM || p[1] <= MEET_MM || p[0] >= WW - MEET_MM || p[1] >= WH - MEET_MM) return { to: "frame" };
      let best: { j: number; through: boolean; d: number } | null = null;
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        const o = chains[j].st, d = pathDist(p, o.points);
        if (d > MEET_MM) continue;
        const through = o.closed || (Math.hypot(p[0] - o.points[0][0], p[1] - o.points[0][1]) > MEET_MM && Math.hypot(p[0] - o.points[o.points.length - 1][0], p[1] - o.points[o.points.length - 1][1]) > MEET_MM);
        if (!best || (through && !best.through) || (through === best.through && d < best.d)) best = { j, through, d };
      }
      return best ? { to: "wire", j: best.j, through: best.through } : { to: "free" };
    };
    return [meet(pts[0]), meet(pts[pts.length - 1])];
  });
  // loading levels: Kahn layering over "ends against the side of"; a cycle is broken at its longest wire
  const deps = raw.map((r) => new Set((r ?? []).flatMap((e) => (e.to === "wire" && e.through ? [e.j] : []))));
  const reach = (from: number, remaining: Set<number>) => {          // can `from` get back to itself through unplaced wires?
    const seen = new Set<number>(), stack = [...deps[from]].filter((j) => remaining.has(j));
    while (stack.length) { const j = stack.pop()!; if (j === from) return true; if (seen.has(j)) continue; seen.add(j); for (const k of deps[j]) if (remaining.has(k)) stack.push(k); }
    return false;
  };
  const level = new Array<number>(N).fill(0), remaining = new Set<number>(chains.keys());
  for (let lv = 1; remaining.size; lv++) {
    let ready = [...remaining].filter((i) => [...deps[i]].every((j) => !remaining.has(j)));
    if (!ready.length) {
      const cyc = [...remaining].filter((i) => reach(i, remaining));
      ready = [(cyc.length ? cyc : [...remaining]).reduce((a, b) => (chains[b].c.length_mm > chains[a].c.length_mm ? b : a))];
    }
    for (const i of ready) { level[i] = lv; remaining.delete(i); }
  }
  const order = chains.map((_, i) => i).sort((a, b) =>
    level[a] - level[b] || Number(chains[b].st.closed) - Number(chains[a].st.closed) || chains[b].c.length_mm - chains[a].c.length_mm || a - b);
  const num = new Map<number, number>(order.map((i, k) => [i, k + 1]));
  return order.map((i) => {
    const ch = chains[i], r = raw[i];
    const to = (e: Raw): EndMeets => (e.to === "wire" ? { to: "wire", n: num.get(e.j)!, through: e.through } : e);
    return {
      n: num.get(i)!, length_mm: ch.c.length_mm, kind: ch.kind, at: ch.at, walls: ch.c.walls,
      points: ch.st.points, closed: ch.st.closed, ends: r ? [to(r[0]), to(r[1])] as [EndMeets, EndMeets] : null,
      folds: pathMetrics(ch.st.points, ch.st.closed, { min_radius_mm: LIMITS.min_radius_mm }).corners,
      small_loop: smallLoop(ch.st.points, ch.st.closed),
    };
  });
}

/** The three frame loops: name and centre-line length. Also the source for the build sheet. */
export const frameLengths = () => {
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
    `ART WIRES, in the order you load them into the jig (W1 first). The numbers are the same on`,
    `master_pattern.svg, template_print.svg, build_sheet.html and in the guides.`,
    ...wires.map((w) => `  W${String(w.n).padEnd(4)} ${pad(w.length_mm.toFixed(1), 7)} mm   ${w.kind === "loop" ? "closed loop" : w.kind === "free" ? "free wire (stands on nothing)" : "open, butts against other wires"}${w.length_mm < LIMITS.tweezers_mm ? "   tweezers" : ""}${w.small_loop ? "   small loop" : ""}`),
    ``,
    `TOTAL  frames ${fr.toFixed(0)} mm + art ${art.toFixed(0)} mm = ${(fr + art).toFixed(0)} mm of wire, ${wires.length + 3} pieces`,
    ``,
  ].join("\n");
}

export function reportText(name: string, rv: Review, wires: KitWire[], notes: string[]): string {
  const count = (k: string) => rv.issues.filter((i) => i.kind === k).length;
  const lens = wires.map((w) => w.length_mm);
  return [
    `MANUFACTURABILITY REPORT - ${name}`,
    ``,
    `Art wires ${rv.wires}, total ${rv.wire_mm.toFixed(0)} mm. Cells to fill ${rv.cells}. Free wires ${rv.free}.`,
    `Longest wire ${lens.length ? Math.max(...lens).toFixed(0) : 0} mm, shortest ${lens.length ? Math.min(...lens).toFixed(1) : 0} mm.`,
    ``,
    `CHECKS (every limit is an assumption carried over from V1; none has been bench-tested)`,
    `  Cells under ${LIMITS.min_cell_mm2} mm2 (may be too small to fill) ........ ${count("small_cell")}`,
    `  Cells under ${LIMITS.min_width_mm} mm wide (wires very close) ............ ${count("narrow_cell")}`,
    `  Wires under ${LIMITS.tweezers_mm} mm (tweezers) .......................... ${count("short_wire")}`,
    `  Free wires (enclose nothing, will not stand alone) ... ${count("free_wire")}`,
    `  Wires that separate nothing ........................... ${count("dangling")}`,
    `  Wires that cross ...................................... ${count("crossing")}`,
    `  Curves tighter than ${LIMITS.min_radius_mm} mm radius ...................... ${count("tight_bend")}`,
    `  Small loops, too small to bend freehand (for information only) ... ${count("small_loop")}`,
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
    `START HERE: manufacturing/print_guide.md (what to print) and manufacturing/build_sheet.html (print it at 100 %`,
    `and keep it at the bench: every wire drawn alone at true size, in the order you load them), then`,
    `manufacturing/assembly_guide.md.`,
    ``,
    `previews/preview.png              the pattern with your colours`,
    `previews/master_pattern.svg       the card front in millimetres: blank, three frame wires, numbered art wires`,
    `previews/template_print.svg       the same at true size with a 50 mm check bar: print at 100 %, measure the bar`,
    `manufacturing/build_sheet.html    the bench sheet: wire map, one true-size drawing per wire, notes. Open it and print at 100 %`,
    `manufacturing/cut_list.txt        every wire with its length, in loading order`,
    `manufacturing/report.txt          manufacturability checks and what was not checked`,
    `manufacturing/print_guide.md      what to print, in what order, with what settings`,
    `manufacturing/assembly_guide.md   how to build the card`,
    `manufacturing/pattern_data.scad   the pattern as the fixture files read it (for OpenSCAD users)`,
    ...(stl.length ? [`stl/                              3D-printable fixtures: ${stl.join(", ")}`] : [`stl/                              NOT INCLUDED in this export`]),
    `manufacturing/*.pokecloisonne.json  the editable project: open it in the app to keep working`,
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
