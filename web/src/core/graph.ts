// The design graph and the editing model. No DOM in this file.
// Mirror of engine/pcengine/graph.py: keep the wire rule identical.

export interface Cell { id: number; color: string; area_mm2: number; centroid: [number, number] }
export interface Wall {
  id: string; a: number; b: number; level: number;
  closed: boolean; length_mm: number; points: [number, number][];
}
export interface Design {
  schema: string;
  window_mm: [number, number];
  source: { image_px: [number, number]; art_box_px: [number, number, number, number]; art_box: [number, number, number, number]; layout: string; px_per_mm: number };
  cells: Cell[];
  walls: Wall[];
  default_level: number;
  max_level: number;
  label_map: { width: number; height: number; mm_per_px: number; png_base64: string };
  warnings: { code: string; message: string }[];
}

/** An edit is data: it can be logged, replayed, undone and stored in the project file. */
export type Op =
  | { op: "set_level"; level: number }
  | { op: "set_wall"; wall: string; wire: boolean }
  | { op: "reset_wall"; wall: string };

/** Throws if a design or op list from a file is not usable. */
export function validate(design: Design, ops: unknown): asserts ops is Op[] {
  if (design?.schema !== "design-graph/0.1") throw new Error(`unsupported design schema ${design?.schema}`);
  if (!Array.isArray(design.cells) || !Array.isArray(design.walls) || !Array.isArray(ops)) throw new Error("incomplete project");
  const ids = new Set(design.cells.map((c) => c.id));
  for (const w of design.walls) if (!ids.has(w.a) || !ids.has(w.b)) throw new Error(`wall ${w.id} refers to an unknown cell`);
}

export interface EditState { level: number; overrides: Map<string, boolean> }

export function replay(design: Design, ops: readonly Op[]): EditState {
  const s: EditState = { level: design.default_level, overrides: new Map() };
  for (const o of ops) {
    if (o.op === "set_level") s.level = o.level;
    else if (o.op === "set_wall") s.overrides.set(o.wall, o.wire);
    else s.overrides.delete(o.wall);
  }
  return s;
}

export function isWire(w: Wall, s: EditState): boolean {
  return s.overrides.get(w.id) ?? w.level > s.level;
}

/** base cell id -> group id: cells joined across every wall that is not wire. */
export function cellGroups(design: Design, s: EditState): Map<number, number> {
  const rep = new Map<number, number>(design.cells.map((c) => [c.id, c.id]));
  const find = (i: number): number => {
    let r = i;
    while (rep.get(r)! !== r) r = rep.get(r)!;
    while (rep.get(i)! !== r) { const n = rep.get(i)!; rep.set(i, r); i = n; }
    return r;
  };
  for (const w of design.walls) if (!isWire(w, s)) rep.set(find(w.b), find(w.a));
  return new Map(design.cells.map((c) => [c.id, find(c.id)]));
}

export interface Group { id: number; area_mm2: number; rgb: [number, number, number] }

export function groupInfo(design: Design, groups: Map<number, number>): Map<number, Group> {
  const out = new Map<number, Group>();
  const sum = new Map<number, [number, number, number]>();
  for (const c of design.cells) {
    const g = groups.get(c.id)!;
    const rgb = [1, 3, 5].map((i) => parseInt(c.color.slice(i, i + 2), 16));
    const s = sum.get(g) ?? [0, 0, 0];
    const info = out.get(g) ?? { id: g, area_mm2: 0, rgb: [0, 0, 0] };
    for (let k = 0; k < 3; k++) s[k] += rgb[k] * c.area_mm2;
    info.area_mm2 += c.area_mm2;
    sum.set(g, s); out.set(g, info);
  }
  for (const [g, info] of out) {
    const s = sum.get(g)!;
    info.rgb = [s[0] / info.area_mm2, s[1] / info.area_mm2, s[2] / info.area_mm2];
  }
  return out;
}

/** Limits are ASSUMED values carried over from V1, not bench-validated. */
export const LIMITS = { min_cell_mm2: 3.0, tweezers_mm: 5.0 };

export interface Wire { walls: string[]; length_mm: number }

/** Chain wire walls into wires: at a junction where exactly two wire ends meet, the
 *  wire runs straight through; anywhere else (ends, T and Y junctions) wires stop. */
export function chainWires(design: Design, s: EditState): Wire[] {
  const walls = design.walls.filter((w) => isWire(w, s));
  const rep = new Map<string, string>(walls.map((w) => [w.id, w.id]));
  const find = (i: string): string => { while (rep.get(i)! !== i) i = rep.get(i)!; return i; };
  const ends = new Map<string, string[]>();
  for (const w of walls) {
    if (w.closed) continue;
    for (const p of [w.points[0], w.points[w.points.length - 1]]) {
      const k = p.join(",");
      ends.set(k, [...(ends.get(k) ?? []), w.id]);
    }
  }
  for (const ids of ends.values()) if (ids.length === 2) rep.set(find(ids[1]), find(ids[0]));
  const out = new Map<string, Wire>();
  for (const w of walls) {
    const r = find(w.id);
    const wire = out.get(r) ?? { walls: [], length_mm: 0 };
    wire.walls.push(w.id); wire.length_mm += w.length_mm;
    out.set(r, wire);
  }
  return [...out.values()];
}

export interface Stats {
  wires: number; wire_mm: number; cells: number;
  short_wires: string[];      // wall ids of wires shorter than the tweezers limit
  small_cells: number[];      // group ids below the minimum fillable area
  dangling: string[];         // wire walls with the same cell on both sides: they separate nothing
}

export function stats(design: Design, s: EditState): Stats {
  const groups = cellGroups(design, s);
  const info = groupInfo(design, groups);
  const walls = design.walls.filter((w) => isWire(w, s));
  const wires = chainWires(design, s);
  return {
    wires: wires.length,
    wire_mm: wires.reduce((t, w) => t + w.length_mm, 0),
    cells: info.size,
    short_wires: wires.filter((w) => w.length_mm < LIMITS.tweezers_mm).flatMap((w) => w.walls),
    small_cells: [...info.values()].filter((g) => g.area_mm2 < LIMITS.min_cell_mm2).map((g) => g.id),
    dangling: walls.filter((w) => groups.get(w.a) === groups.get(w.b)).map((w) => w.id),
  };
}

/** The distinct wall levels, ascending: the stops of the detail slider. */
export function levelStops(design: Design): number[] {
  return [0, ...new Set(design.walls.map((w) => w.level))].sort((a, b) => a - b);
}

export class History {
  ops: Op[] = [];
  private undone: Op[] = [];
  push(o: Op) {
    const last = this.ops[this.ops.length - 1];
    if (o.op === "set_level" && last?.op === "set_level") this.ops[this.ops.length - 1] = o; // slider drags coalesce
    else this.ops.push(o);
    this.undone = [];
  }
  undo() { const o = this.ops.pop(); if (o) this.undone.push(o); return !!o; }
  redo() { const o = this.undone.pop(); if (o) this.ops.push(o); return !!o; }
  reset(ops: Op[]) { this.ops = [...ops]; this.undone = []; }
  get canUndo() { return this.ops.length > 0; }
  get canRedo() { return this.undone.length > 0; }
}
