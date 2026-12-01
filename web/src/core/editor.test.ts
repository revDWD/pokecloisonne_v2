import { describe, expect, it } from "vitest";
import { simplify, chaikin, traceArcs, type Pt } from "../engine/arcs";
import { suggestGaps } from "../engine/gaps";
import { interpretOutline, type Ink } from "../engine/outline";
import { paintLine } from "../engine/raster";
import { cellAt, cellGroups, chainWires, History, isWire, levelStops, replay, type Op } from "./graph";
import { review } from "./review";
import { derive, deserialize, serialize } from "./session";

// original test drawing: a body with two eyes and a belly, a wing whose outline has a gap,
// and a mouth line that encloses nothing. 600 x 460 px = 47 x 36 mm.
const W = 600, H = 460, MM = 47 / W;
function ring(d: Uint8Array, cx: number, cy: number, r: number, from = 0, to = 360) {
  const pts: Pt[] = [];
  for (let a = from; a <= to; a += 2) pts.push([cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]);
  paintLine(d, W, H, pts, 2);
}
function drawing(): Ink {
  const d = new Uint8Array(W * H);
  ring(d, 250, 240, 150);                    // body
  ring(d, 250, 300, 70);                     // belly
  ring(d, 200, 170, 24); ring(d, 300, 170, 24);   // eyes, about 11 mm2 each
  ring(d, 500, 120, 60, 12, 348);            // wing: open on the right by 24 degrees (about 2 mm)
  paintLine(d, W, H, [[215, 215], [285, 215]], 2);   // mouth
  return { data: d, width: W, height: H, mm_per_px: MM };
}

describe("arcs", () => {
  it("keeps loops through a junction attached, and never flattens a loop", () => {
    const lab = new Int32Array(400).fill(1);
    for (let y = 5; y < 10; y++) for (let x = 5; x < 10; x++) lab[y * 20 + x] = 2;
    for (let y = 10; y < 15; y++) for (let x = 10; x < 15; x++) lab[y * 20 + x] = 3;
    const inner = traceArcs(lab, 20, 20).filter((a) => a.a !== 0);
    expect(inner.length).toBe(2);
    for (const a of inner) {
      expect(a.island).toBe(false);
      const s = chaikin(simplify(a.pts, 0.3), 2, a.island);
      expect(s[0]).toEqual([10, 10]); expect(s[s.length - 1]).toEqual([10, 10]);
      expect(simplify(a.pts, 50).length).toBeGreaterThanOrEqual(4);
    }
    const border = traceArcs(lab, 20, 20).filter((a) => a.a === 0);
    expect(border.reduce((t, a) => t + a.pts.length - 1, 0)).toBe(80);
  });
});

describe("outline engine", () => {
  const ink = drawing(), d = interpretOutline(ink);
  it("finds the enclosed areas and the free stroke", () => {
    // the wing leaks into the background through its gap: background, body, belly, two eyes
    expect(d.cells.length).toBe(5);
    const areas = d.cells.map((c) => c.area_mm2).sort((a, b) => a - b);
    expect(areas[0]).toBeGreaterThan(8); expect(areas[1]).toBeLessThan(14);
    const free = d.walls.filter((w) => w.free);
    expect(free.length).toBe(2);                                  // the mouth, and the open wing outline
    expect(free.every((w) => w.a === w.b)).toBe(true);
  });
  it("turns a solid black shape into a cell of its own", () => {
    const d2 = Uint8Array.from(ink.data);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 250) ** 2 + (y - 120) ** 2 < 20 * 20) d2[y * W + x] = 1;   // a filled dot on the body
    const r = interpretOutline({ ...ink, data: d2 });
    expect(r.cells.length).toBe(6);
    const dot = r.cells.find((c) => c.color === "#2b2b2b")!;
    expect(dot.area_mm2).toBeGreaterThan(5); expect(dot.area_mm2).toBeLessThan(9);
  });
  it("merges an eye into the face, not the background, as detail drops", () => {
    const s = replay(d, [{ op: "set_level", level: 4 }]);         // hides cells under 16 mm2
    const g = cellGroups(d, s);
    const eye = cellAt(d, [200 * MM, 170 * MM]), body = cellAt(d, [250 * MM, 120 * MM]), bg = cellAt(d, [20 * MM, 20 * MM]);
    expect(g.get(eye)).toBe(g.get(body));
    expect(g.get(body)).not.toBe(g.get(bg));
  });
  it("suggests the gap, and drawing across it makes the wing a cell", () => {
    const gaps = suggestGaps(ink);
    expect(gaps.length).toBe(1);
    expect(gaps[0].length_mm).toBeGreaterThan(1.2); expect(gaps[0].length_mm).toBeLessThan(2.6);
    const ops: Op[] = [{ op: "add_stroke", points: [gaps[0].from, gaps[0].to] }];
    const after = derive(ink, ops);
    expect(after.design.cells.length).toBe(6);
    expect(suggestGaps(after.ink).length).toBe(0);
    // a line that stops short of another line is bridged straight ahead
    const tee = new Uint8Array(W * H);
    paintLine(tee, W, H, [[100, 100], [100, 400]], 2); paintLine(tee, W, H, [[300, 250], [118, 250]], 2);
    const g2 = suggestGaps({ data: tee, width: W, height: H, mm_per_px: MM });
    expect(g2.filter((g) => g.length_mm < 2.5 && Math.abs(g.to[0] - 100 * MM) < 0.6).length).toBe(1);
    expect(derive(ink, []).design.cells.length).toBe(5);          // undo is just a shorter op list
  });
});

describe("editing", () => {
  const ink = drawing();
  it("pins by place, merges cells, paints, and survives a later stroke", () => {
    const { design } = derive(ink, []);
    const onBelly: Pt = [250 * MM, 230 * MM];                      // top of the belly ring
    let ops: Op[] = [{ op: "set_wall", at: onBelly, wire: false }];
    let { design: d1, state } = derive(ink, ops);
    const belly = cellAt(d1, [250 * MM, 300 * MM]), body = cellAt(d1, [250 * MM, 120 * MM]);
    expect(cellGroups(d1, state).get(belly)).toBe(cellGroups(d1, state).get(body));
    ops = [...ops, { op: "add_stroke", points: [[540 * MM, 90 * MM], [560 * MM, 150 * MM]] }, { op: "set_level", level: 0 }];
    ({ design: d1, state } = derive(ink, ops));
    expect(state.unresolved).toBe(0);                             // the pin still finds its line after re-deriving
    expect(d1.walls.filter((w) => !isWire(w, state) && !w.free).length).toBe(1);
    const m: Op[] = [{ op: "merge", a: [200 * MM, 170 * MM], b: [250 * MM, 120 * MM] }, { op: "set_color", at: [250 * MM, 120 * MM], color: "#ff0000" }];
    const r = derive(ink, m), g = cellGroups(r.design, r.state);
    expect(g.get(cellAt(r.design, [200 * MM, 170 * MM]))).toBe(g.get(cellAt(r.design, [250 * MM, 120 * MM])));
    expect(r.state.colors.size).toBe(2);                          // body and the merged eye
    expect(design.cells.length).toBe(5);
  });
  it("chains a ring into one wire and reviews the pattern", () => {
    const { design, state } = derive(ink, []);
    const wires = chainWires(design, state);
    expect(wires.filter((w) => w.length_mm > 60).length).toBe(1);  // the body outline is one wire
    const rv = review(design, state);
    expect(rv.cells).toBe(5); expect(rv.free).toBe(2);
    expect(rv.issues.filter((i) => i.kind === "free_wire").length).toBe(2);
    expect(rv.issues.some((i) => i.kind === "small_cell")).toBe(false);
    const tiny = review(design, replay(design, [{ op: "set_level", level: 0 }]));
    expect(tiny.issues.filter((i) => i.kind === "small_cell").length).toBe(0);     // eyes are 11 mm2: fine
  });
  it("flags a sliver between two close wires", () => {
    const d = new Uint8Array(W * H);
    ring(d, 300, 230, 150);
    paintLine(d, W, H, [[150, 200], [450, 200]], 2); paintLine(d, W, H, [[150, 212], [450, 212]], 2);   // 0.6 mm apart
    const one: Ink = { data: d, width: W, height: H, mm_per_px: MM };
    const { design, state } = derive(one, [{ op: "set_level", level: 0 }]);
    expect(review(design, state).issues.some((i) => i.kind === "narrow_cell")).toBe(true);
  });
  it("round-trips a project file and keeps history honest", () => {
    const ops: Op[] = [{ op: "set_level", level: 2 }];
    const p = deserialize(serialize({ format: "pokecloisonne-project/0.3", name: "t", ink, ops }));
    expect(p.ink.data).toEqual(ink.data); expect(p.ops).toEqual(ops);
    expect(() => deserialize('{"format":"x"}')).toThrow();
    const h = new History();
    h.push({ op: "set_level", level: 1 }); h.push({ op: "set_level", level: 2 }); h.push({ op: "merge", a: [1, 1], b: [2, 2] });
    expect(h.ops.length).toBe(2);
    h.undo(); expect(h.canRedo).toBe(true); h.reset([]); expect(h.canRedo).toBe(false);
    expect(levelStops(derive(ink, []).design)[0]).toBe(0);
  });
});
