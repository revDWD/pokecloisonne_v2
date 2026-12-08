// @ts-ignore node typings are not installed; vitest runs in node, so the module exists at run time
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { paintLine } from "../engine/raster";
import type { Pt } from "../engine/arcs";
import type { Ink } from "../engine/outline";
import { kitFiles } from "./kitfiles";
import { kitWireList, kitWires, reportText } from "./kit";
import { patternData, scadWires, stitch } from "./scad";
import { isWire, type Wall } from "./graph";
import { review } from "./review";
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

// Formerly a crash: stitch() in scad.ts threw "wire walls do not form one continuous chain" (kitWires and
// patternData both call it, so the whole kit failed). Six straight strokes that cross each other at card size
// (600 x 460 px = 47 x 36 mm), found by fuzzing, reproduced it: stitch re-joined the walls of a chain by where
// their ends lie, and at a junction of 3+ walls could take the wrong turn. It now follows chainWires' own joins.
const frame = (d: Uint8Array) => paintLine(d, W, H, [[5, 5], [595, 5], [595, 455], [5, 455], [5, 5]], 2);
function crossing(): Ink {
  const strokes: Pt[][] = [[[101, 176], [436, 247]], [[110, 84], [446, 271]], [[26, 318], [499, 37]], [[171, 238], [374, 131]], [[115, 431], [403, 188]], [[465, 263], [52, 425]]];
  const d = new Uint8Array(W * H);
  frame(d);
  for (const p of strokes) paintLine(d, W, H, p, 2);
  return { data: d, width: W, height: H, mm_per_px: MM };
}

/** Every art wall is in exactly one kit wire and one stitched polyline, and each multi-wall polyline joins
 *  its walls end to end (the shared point written once). */
function checkWires(ink: Ink) {
  const { design, state } = derive(ink, []);
  const art = design.walls.filter((w) => isWire(w, state)).map((w) => w.id).sort();
  const { wires, notes } = kitWireList(design, state);
  expect(notes).toEqual([]);                                   // chainWires' chains always run as one path
  expect(wires.flatMap((w) => w.walls).sort()).toEqual(art);
  const byId = new Map(design.walls.map((w) => [w.id, w]));
  const sw = scadWires(design, state);
  expect(sw.flatMap((w) => w.walls).sort()).toEqual(art);
  for (const w of sw) if (w.walls.length > 1)
    expect(w.points.length).toBe(w.walls.reduce((t, id) => t + byId.get(id)!.points.length, 0) - (w.walls.length - 1));
  expect(() => patternData(design, state, "x")).not.toThrow();
  return design;
}

describe("wires at junctions", () => {
  it("a card-sized drawing with several crossing strokes builds a kit", () => {
    const { design, state } = derive(crossing(), []);
    expect(() => kitWires(design, state)).not.toThrow();
    expect(() => patternData(design, state, "x")).not.toThrow();
    checkWires(crossing());
  });

  it("200 random card-sized drawings: no throw, every wall used exactly once", () => {
    let seed = 20261208;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pt = (): Pt => [20 + rnd() * 560, 20 + rnd() * 420];
    let junctions = 0;
    for (let n = 0; n < 200; n++) {
      const d = new Uint8Array(W * H);
      frame(d);
      const strokes = 2 + Math.floor(rnd() * 7);
      for (let k = 0; k < strokes; k++) {
        const t = rnd();
        if (t < 0.6) paintLine(d, W, H, [pt(), pt()], 2);                       // straight stroke
        else if (t < 0.8) paintLine(d, W, H, [pt(), pt(), pt()], 2);            // bent stroke
        else {                                                                    // circle or arc
          const [cx, cy] = pt(), r = 15 + rnd() * 120, a0 = rnd() * 360, span = rnd() < 0.5 ? 360 : 90 + rnd() * 240;
          ring(d, cx, cy, r, a0, a0 + span);
        }
      }
      const design = checkWires({ data: d, width: W, height: H, mm_per_px: MM });
      if (design.walls.length > 3) junctions++;
    }
    expect(junctions).toBeGreaterThan(150);                    // the fuzz really makes junctions
  }, 120000);

  it("walls the links do not join become separate wires, each used once, and the report says so", () => {
    const wall = (id: string, points: Pt[]): Wall => ({ id, a: 0, b: 1, level: 1, closed: false, free: false, length_mm: 1, points });
    const walls = [wall("a", [[0, 0], [1, 0]]), wall("b", [[1, 0], [2, 0]]), wall("c", [[1, 0], [1, 1]])];
    expect(stitch(walls).map((p) => p.walls)).toEqual([["a", "b"], ["c"]]);            // the straight pair runs through
    const pieces = stitch(walls, [["a:1", "c:0"], ["b:0", "c:0"]]);                     // inconsistent links: c:0 twice
    expect(pieces.flatMap((p) => p.walls).sort()).toEqual(["a", "b", "c"]);
    const { design, state } = derive(crossing(), []);
    const text = reportText("t", review(design, state), kitWires(design, state), [], ["A wire at (1.0, 2.0) mm in the art window does not run as one path"]);
    expect(text).toContain("WIRE NOTES\n  A wire at (1.0, 2.0) mm");
  });
});
