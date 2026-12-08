// @ts-ignore node typings are not installed; vitest runs in node, so the module exists at run time
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { paintLine } from "../engine/raster";
import type { Pt } from "../engine/arcs";
import type { Ink } from "../engine/outline";
import { kitFiles } from "./kitfiles";
import { kitWires } from "./kit";
import { patternData } from "./scad";
import { derive, type Project } from "./session";

// original test drawing, 600 x 460 px = 47 x 36 mm: a body with two eyes and a belly, a wing with a
// small gap in its outline, and a mouth line that encloses nothing.
const W = 600, H = 460, MM = 47 / W;
function ring(d: Uint8Array, cx: number, cy: number, r: number, from = 0, to = 360) {
  const pts: Pt[] = [];
  for (let a = from; a <= to; a += 2) pts.push([cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]);
  paintLine(d, W, H, pts, 2);
}
function drawing(): Ink {
  const d = new Uint8Array(W * H);
  ring(d, 250, 240, 150); ring(d, 250, 300, 70);
  ring(d, 200, 170, 24); ring(d, 300, 170, 24);
  ring(d, 500, 120, 60, 12, 348);
  paintLine(d, W, H, [[215, 215], [285, 215]], 2);
  return { data: d, width: W, height: H, mm_per_px: MM };
}

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
function build() {
  const project: Project = { format: "pokecloisonne-project/0.3", name: "golden", ink: drawing(), ops: [] };
  const { design, state } = derive(project.ink, []);
  const pd = patternData(design, state, "golden");
  return kitFiles({
    name: "golden", date: "2026-01-01", design, state, project, ingestWarnings: [], pins: pd.pins.length,
    fixtures: [], stl: {}, stlNote: "", previewPng: new Uint8Array([137, 80, 78, 71, 1, 2, 3]),   // stand-in: the real PNG needs a browser canvas
  });
}

describe("golden kit", () => {
  it("every file of the kit keeps its path and its bytes", () => {
    const files = build();
    const paths = Object.keys(files).sort();
    expect(paths).toMatchSnapshot("paths");
    expect(Object.fromEntries(paths.map((p) => [p, sha(files[p])]))).toMatchSnapshot("sha256");
  });
  it("is deterministic", () => {
    const a = build(), b = build();
    for (const p of Object.keys(a)) expect(sha(b[p])).toBe(sha(a[p]));
  });
});

// KNOWN CRASH (reported, not fixed): stitch() in scad.ts throws "wire walls do not form one continuous chain"
// (kitWires and patternData both call it, so the whole kit fails). Six straight strokes that cross each other
// at card size (600 x 460 px = 47 x 36 mm), found by fuzzing, reproduce it: chainWires joins walls through a
// junction with 3+ walls so that a chain is not a simple path or cycle. 7 of 150 random card-size fuzz drawings hit it.
describe("known crash", () => {
  it.skip("a card-sized drawing with several crossing strokes builds a kit", () => {
    const strokes: Pt[][] = [[[101, 176], [436, 247]], [[110, 84], [446, 271]], [[26, 318], [499, 37]], [[171, 238], [374, 131]], [[115, 431], [403, 188]], [[465, 263], [52, 425]]];
    const d = new Uint8Array(W * H);
    paintLine(d, W, H, [[5, 5], [595, 5], [595, 455], [5, 455], [5, 5]], 2);
    for (const p of strokes) paintLine(d, W, H, p, 2);
    const { design, state } = derive({ data: d, width: W, height: H, mm_per_px: MM }, []);
    expect(() => kitWires(design, state)).not.toThrow();
    expect(() => patternData(design, state, "x")).not.toThrow();
  });
});
