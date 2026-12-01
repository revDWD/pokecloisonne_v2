import { describe, expect, it } from "vitest";
import { cellGroups, History, validate, isWire, levelStops, replay, stats, type Design } from "./graph";

// three cells in a row: 1 | 2 | 3 ; the 1|2 wall is weak, the 2|3 wall strong
const design = {
  schema: "design-graph/0.2", kind: "outline", window_mm: [30, 10], default_level: 1, max_level: 5,
  cells: [
    { id: 1, color: "#ff0000", area_mm2: 100, centroid: [5, 5] },
    { id: 2, color: "#0000ff", area_mm2: 100, centroid: [15, 5] },
    { id: 3, color: "#00ff00", area_mm2: 2, centroid: [25, 5] },
  ],
  walls: [
    { id: "w001", a: 1, b: 2, level: 0.5, closed: false, length_mm: 10, points: [[10, 0], [10, 10]] },
    { id: "w002", a: 2, b: 3, level: 5, closed: false, length_mm: 4, points: [[20, 0], [20, 4]] },
  ],
} as unknown as Design;

describe("design graph", () => {
  it("applies the level, then overrides", () => {
    const s = replay(design, []);
    expect(design.walls.map((w) => isWire(w, s))).toEqual([false, true]);
    const g = cellGroups(design, s);
    expect(g.get(1)).toBe(g.get(2));
    expect(g.get(3)).not.toBe(g.get(2));
    const s2 = replay(design, [{ op: "set_wall", wall: "w001", wire: true }, { op: "set_level", level: 9 }]);
    expect(design.walls.map((w) => isWire(w, s2))).toEqual([true, false]);   // override survives the slider
  });
  it("reports assumed-limit problems", () => {
    const st = stats(design, replay(design, []));
    expect(st).toMatchObject({ wires: 1, cells: 2, wire_mm: 4, short_wires: ["w002"], small_cells: [3], free: 0 });
    const d = { ...design, walls: [...design.walls, { id: "f", a: 2, b: 2, level: 9, free: true, closed: false, length_mm: 8, points: [[12, 2], [18, 2]] }] } as unknown as Design;
    expect(stats(d, replay(d, []))).toMatchObject({ free: 1, dangling: [] });   // a free stroke is not an error
  });
  it("chains walls through two-way junctions into one wire", () => {
    const d = { ...design, walls: [
      { id: "a", a: 1, b: 2, level: 9, closed: false, length_mm: 3, points: [[0, 0], [3, 0]] },
      { id: "b", a: 1, b: 2, level: 9, closed: false, length_mm: 4, points: [[3, 0], [7, 0]] },
      { id: "c", a: 2, b: 3, level: 0.1, closed: false, length_mm: 2, points: [[3, 0], [3, 2]] },
    ] } as unknown as Design;
    expect(stats(d, replay(d, [])).wires).toBe(1);                       // c is off: a+b is one 7 mm wire
    const all = stats(d, replay(d, [{ op: "set_level", level: 0 }]));
    expect(all.wires).toBe(2);                                           // T junction: a+b runs through, c butts
    expect(all.short_wires).toEqual(["c"]);
    expect(all.short_count).toBe(1);
  });
  it("has one slider stop per level and undo/redo with coalesced slider drags", () => {
    expect(levelStops(design)).toEqual([0, 0.5, 5]);
    const h = new History();
    h.push({ op: "set_level", level: 1 }); h.push({ op: "set_level", level: 2 });
    h.push({ op: "set_wall", wall: "w002", wire: false });
    expect(h.ops.length).toBe(2);
    h.undo(); expect(replay(design, h.ops).overrides.size).toBe(0);
    h.redo(); expect(replay(design, h.ops).overrides.get("w002")).toBe(false);
    h.undo(); h.reset([]); expect(h.canRedo).toBe(false);          // loading a project drops redo state
    expect(() => validate(design, undefined)).toThrow();
    expect(() => validate({ ...design, walls: [{ ...design.walls[0], b: 99 }] } as Design, [])).toThrow();
    expect(() => validate(design, [])).not.toThrow();
  });
});
