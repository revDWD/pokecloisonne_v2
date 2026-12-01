import { describe, expect, it } from "vitest";
import { demoInk } from "../demo";
import { CARD } from "./card";
import { chainWires } from "./graph";
import { patternData, patternDataScad, scadWires, SCAD_DEFAULTS } from "./scad";
import { derive } from "./session";

const { design, state } = derive(demoInk(), []);
const text = patternDataScad(design, state, "demo");
const num = (re: RegExp) => { const m = re.exec(text); if (!m) throw new Error("missing " + re); return m; };

describe("pattern_data.scad", () => {
  it("has every variable V1's fixtures read", () => {
    for (const v of ["pattern_name", "pat_card_w", "pat_card_h", "frame_rects", "wires", "pins"]) expect(text).toMatch(new RegExp(`(^|; )${v} =`, "m"));
    expect(text).toContain('pattern_name = "demo";');
    expect(text).toContain("pat_card_w = 63.5; pat_card_h = 88.9;");
  });

  it("frames equal V1's demo values for the default card", () => {
    expect(num(/^frame_rects = (.*);$/m)[1]).toBe("[ [0.14,0.14,63.22,88.62,3.035], [3.861,3.861,55.778,81.178,0], [8.25,44.9,47,36,0] ]");
  });

  it("converts Y-down window coordinates to Y-up card coordinates", () => {
    const d = patternData(design, state, "demo");
    // pick a wire-bearing wall that is not shortened: closed loops keep every point
    const loop = scadWires(design, state).find((w) => w.closed)!;
    const p = loop.points[0], sx = CARD.window.w / design.window_mm[0], sy = CARD.window.h / design.window_mm[1];
    const want: [number, number] = [Math.round((CARD.window.x + p[0] * sx) * 100) / 100, Math.round((CARD.h - (CARD.window.y + p[1] * sy)) * 100) / 100];
    expect(d.wires.some((w) => w.some((q) => Math.abs(q[0] - want[0]) < 0.011 && Math.abs(q[1] - want[1]) < 0.011))).toBe(true);
    // the window's top-left corner (0,0) is card (8.25, 88.9 - 8.0)
    expect(CARD.window.x).toBe(8.25);
    expect(CARD.h - CARD.window.y).toBeCloseTo(80.9, 6);
    // every art point lies inside the window rectangle (frames[2]) plus rounding
    const [wx, wy, ww, wh] = d.frames[2];
    for (const w of d.wires) for (const [x, y] of w) { expect(x).toBeGreaterThanOrEqual(wx - 0.01); expect(x).toBeLessThanOrEqual(wx + ww + 0.01); expect(y).toBeGreaterThanOrEqual(wy - 0.01); expect(y).toBeLessThanOrEqual(wy + wh + 0.01); }
  });

  it("writes one polyline per chained wire", () => {
    const n = chainWires(design, state).length;
    expect(scadWires(design, state).length).toBe(n);
    const body = /^wires = \[\n([\s\S]*?)\n\];$/m.exec(text)![1];
    expect(body.split("\n").length).toBe(patternData(design, state, "demo").wires.length);
    expect(patternData(design, state, "demo").wires.length).toBe(n);
  });

  it("every chained polyline is continuous and covers every wall exactly", () => {
    const byId = new Map(design.walls.map((w) => [w.id, w]));
    for (const sw of scadWires(design, state)) {
      // each wall's points appear, in order or reversed, as a contiguous run of the polyline
      let at = 0;
      const flat = sw.points.map((p) => p.join(","));
      const pieces = sw.walls.map((id) => byId.get(id)!.points.map((p) => p.join(",")));
      let covered = 0;
      for (const run of pieces) {
        const fwd = flat.join("|").includes(run.join("|")), rev = flat.join("|").includes([...run].reverse().join("|"));
        expect(fwd || rev || sw.closed).toBe(true);
        covered += run.length - 1;
      }
      at += covered;
      expect(sw.points.length - 1).toBeGreaterThanOrEqual(1);
      expect(sw.points.length - 1).toBe(covered);               // joins counted once
      for (let i = 1; i < sw.points.length; i++) expect(sw.points[i]).not.toEqual(sw.points[i - 1]);
      if (sw.closed) expect(sw.points[0]).toEqual(sw.points[sw.points.length - 1]);
      expect(at).toBeGreaterThan(0);
    }
  });

  it("has no NaN, keeps point spacing, and bounds pins", () => {
    expect(text).not.toMatch(/NaN|Infinity|undefined/);
    const d = patternData(design, state, "demo");
    for (const w of d.wires) for (let i = 1; i < w.length - 1; i++) expect(Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])).toBeGreaterThanOrEqual(SCAD_DEFAULTS.min_spacing - 0.011);
    expect(d.pins.length).toBeLessThanOrEqual(SCAD_DEFAULTS.max_pins);
  });

  it("sanitises the name", () => {
    expect(patternDataScad(design, state, 'a"b/c')).toContain('pattern_name = "abc";');
  });

  it("writes the demo pattern for the CAD feasibility run", async () => {
    const dir: string | undefined = (globalThis as any).process?.env?.SCAD_OUT;   // no @types/node in this project
    if (!dir) return;
    const { mkdirSync, writeFileSync } = await import(/* @vite-ignore */ "node:" + "fs");
    mkdirSync(dir, { recursive: true });
    writeFileSync(dir + "/pattern_data.scad", text);
    const d = patternData(design, state, "demo");
    const all = { ...state, level: -Infinity };      // every wall a wire: free stroke, T junctions, small pupils
    writeFileSync(dir + "/pattern_all.scad", patternDataScad(design, all, "demoall"));
    writeFileSync(dir + "/pattern_all_stats.json", JSON.stringify({ wires: patternData(design, all, "x").wires.length, points: patternData(design, all, "x").points, pins: patternData(design, all, "x").pins.length, chain: chainWires(design, all).length }));
    writeFileSync(dir + "/pattern_stats.json", JSON.stringify({ wires: d.wires.length, points: d.points, pins: d.pins.length, chain: chainWires(design, state).length, walls: design.walls.length }));
  });
});
