// Manufacturability review of the current pattern. Every limit here is in LIMITS with its
// evidence level; nothing is bench-validated yet (docs/MANUFACTURING.md).
import { chamfer, paintLine } from "../engine/raster";
import { sagitta, STAND_SAGITTA_MM } from "../engine/outline";
import { pathMetrics, type PathMetrics } from "../engine/smooth";
import { findCrossings } from "./checks";
import { cellGroups, chainWires, groupInfo, isWire, midpoint, type Design, type EditState, type Pt } from "./graph";

export const LIMITS = {
  min_cell_mm2: 3.0,     // ASSUMED (V1): a smaller cell cannot be filled
  min_width_mm: 1.1,     // ASSUMED (V1 min gap): wires closer than this leave no room to fill
  tweezers_mm: 5.0,      // ASSUMED (V1): a shorter wire is placed with tweezers
  min_radius_mm: 0.8,    // ASSUMED (V1): a smooth bend tighter than this is hard to form; a sharp fold is fine
  tight_mm: 0.6,         // length of too-tight bend in one wall before it is worth mentioning
};

export type IssueKind = "small_cell" | "narrow_cell" | "short_wire" | "free_wire" | "dangling" | "tight_bend" | "crossing" | "tooling";
export interface Issue { kind: IssueKind; at: Pt; walls: string[]; message: string }

export interface Review {
  wires: number; wire_mm: number; cells: number; free: number;
  issues: Issue[];
  flagged: Set<string>;           // wall ids to draw as problems
  corners: number;                // deliberate sharp folds across all wires
}

const mid = midpoint;
const metricsMemo = new WeakMap<object, PathMetrics>();
const metrics = (w: { points: Pt[]; closed: boolean }) => {
  let m = metricsMemo.get(w);
  if (!m) { m = pathMetrics(w.points, w.closed, { min_radius_mm: LIMITS.min_radius_mm }); metricsMemo.set(w, m); }
  return m;
};

export function review(design: Design, s: EditState): Review {
  const groups = cellGroups(design, s), info = groupInfo(design, groups, s);
  const walls = design.walls.filter((w) => isWire(w, s));
  const byId = new Map(design.walls.map((w) => [w.id, w]));
  const wires = chainWires(design, s);
  const issues: Issue[] = [];

  // widest point of every cell: distance to the nearest wire or to the window frame
  const { width: W, height: H, mm_per_px: mm, labels } = design.label_map;
  const mask = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) mask[x] = mask[(H - 1) * W + x] = 1;
  for (let y = 0; y < H; y++) mask[y * W] = mask[y * W + W - 1] = 1;
  for (const w of walls) paintLine(mask, W, H, w.points.map(([x, y]): Pt => [x / mm, y / mm]), 0.5);
  const d = chamfer(mask, W, H), widest = new Map<number, number>();
  for (let i = 0; i < d.length; i++) {
    const g = groups.get(labels[i]);
    if (g !== undefined && d[i] > (widest.get(g) ?? 0)) widest.set(g, d[i]);
  }
  for (const g of info.values()) {
    const width = 2 * (widest.get(g.id) ?? 0) * mm;
    if (g.area_mm2 < LIMITS.min_cell_mm2)
      issues.push({ kind: "small_cell", at: g.at, walls: [], message: `Cell of ${g.area_mm2.toFixed(1)} mm² may be too small to fill` });
    else if (width < LIMITS.min_width_mm)
      issues.push({ kind: "narrow_cell", at: g.at, walls: [], message: `Cell only ${width.toFixed(1)} mm wide: the wires either side are very close` });
  }
  for (const w of wires) {
    const first = byId.get(w.walls[0])!;
    if (first.free)
      issues.push({ kind: "free_wire", at: mid(first.points), walls: w.walls, message: sagitta(first.points) >= STAND_SAGITTA_MM ? `Free wire, ${w.length_mm.toFixed(0)} mm: curved enough to stand, but it encloses nothing` : `Free wire, ${w.length_mm.toFixed(0)} mm: nearly straight, so it will not stand on its own` });
    else if (w.length_mm < LIMITS.tweezers_mm)
      issues.push({ kind: "short_wire", at: mid(first.points), walls: w.walls, message: `Wire of ${w.length_mm.toFixed(1)} mm needs tweezers` });
  }
  for (const c of findCrossings(walls))
    issues.push({ kind: "crossing", at: c.at, walls: [c.a, c.b], message: "Two wires cross here. Wire on edge cannot cross: remove one, or redraw" });
  for (const w of walls) {
    const m = metrics(w);
    if (m.tight_mm >= LIMITS.tight_mm)
      issues.push({ kind: "tight_bend", at: mid(w.points), walls: [w.id], message: `Tight curve: ${m.tight_mm.toFixed(1)} mm of this wire bends tighter than ${LIMITS.min_radius_mm} mm radius (down to ${m.min_radius_mm.toFixed(1)} mm)` });
  }
  for (const w of walls)
    if (!w.free && groups.get(w.a) === groups.get(w.b))
      issues.push({ kind: "dangling", at: mid(w.points), walls: [w.id], message: "This wire separates nothing: the cells on both sides are joined elsewhere" });

  return {
    wires: wires.length, wire_mm: wires.reduce((t, w) => t + w.length_mm, 0), cells: info.size,
    free: walls.filter((w) => w.free).length, issues,
    flagged: new Set(issues.flatMap((i) => (i.kind === "free_wire" ? [] : i.walls))),
    corners: walls.reduce((t, w) => t + metrics(w).corners, 0),
  };
}
