import { describe, expect, it } from "vitest";
import { CARD } from "./card";
import { assemblyGuide, printGuide, type GuideInput } from "./guide";
import type { KitWire } from "./kit";
import type { Review } from "./review";

const review = (over: Partial<Review> = {}): Review => ({ wires: 6, wire_mm: 100, cells: 5, free: 0, issues: [], flagged: new Set(), corners: 0, ...over });
const wire = (n: number, length_mm: number, kind: KitWire["kind"]): KitWire =>
  ({ n, length_mm, kind, at: [1, 1], walls: [], points: [[0, 0], [length_mm, 0]], closed: false, ends: kind === "loop" ? null : [{ to: "free" }, { to: "free" }], folds: 0, small_loop: null });

const fixtures = [
  { file: "tolerance_coupon.stl", what: "slot-clearance test print", prebuilt: true, included: true },
  { file: "registration_tray.stl", what: "datum-corner tray for fill / cure", prebuilt: true, included: true },
  { file: "press_block.stl", what: "block pressed on the blank's back", prebuilt: true, included: true },
  { file: "glue_spreader.stl", what: "notched spreader", prebuilt: true, included: false },
  { file: "wire_jig.stl", what: "groove fixture", prebuilt: false, included: true },
  { file: "frame_mandrels.stl", what: "frame blocks", prebuilt: false, included: true },
  { file: "pin_jig.stl", what: "bending board", prebuilt: false, included: false },
];

const base = (over: Partial<GuideInput> = {}): GuideInput => ({
  name: "Test card", date: "2026-12-01",
  wires: [wire(1, 40, "open"), wire(2, 24.4, "loop"), wire(3, 12, "open"), wire(4, 4.8, "open"), wire(5, 3.2, "open"), wire(6, 2.1, "open")],
  review: review(), fixtures, pins: 4, ...over,
});

const stepNumbers = (md: string) => md.split("\n").flatMap((l) => { const m = /^(\d+)\. /.exec(l); return m ? [+m[1]] : []; });
const section = (md: string, head: string) => { const i = md.indexOf(`## ${head}`); const j = md.indexOf("\n## ", i + 1); return md.slice(i, j < 0 ? undefined : j); };

describe("fixtures", () => {
  it("mentions every included file and no excluded one, in both guides", () => {
    for (const text of [assemblyGuide(base()), printGuide(base())]) {
      for (const f of fixtures) {
        if (f.included) expect(text).toContain(f.file);
        else expect(text).not.toContain(f.file);
      }
    }
  });
  it("prints the coupon first, then the tray, then the pattern parts", () => {
    const s = printGuide(base());
    const order = ["tolerance_coupon.stl", "registration_tray.stl", "wire_jig.stl"].map((f) => s.indexOf(f, s.indexOf("## Print order")));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(s).toContain("Prebuilt");
    expect(s).toContain("Made for this pattern");
  });
});

describe("pattern callouts", () => {
  it("counts wires and tweezers-only wires from the input", () => {
    const g = base(), md = assemblyGuide(g);
    expect(md).toContain("6 art wires");
    expect(md).toContain("3 wires are under 5 mm");
    expect(md).toContain("W4, W5, W6");
  });
  it("gives the frame lengths computed from the card", () => {
    const { w, h, r, wire: t, middle_inset: m, window: win } = CARD, o = t / 2, ro = r - o;
    const outer = 2 * (w - 2 * o - 2 * ro) + 2 * (h - 2 * o - 2 * ro) + 2 * Math.PI * ro;
    const md = assemblyGuide(base());
    expect(md).toContain(`${outer.toFixed(1)} mm`);
    expect(md).toContain(`${(2 * (w - 2 * m) + 2 * (h - 2 * m)).toFixed(1)} mm`);
    expect(md).toContain(`${(2 * win.w + 2 * win.h).toFixed(1)} mm`);
  });
  it("shows the free-wire paragraph only when there are free wires", () => {
    expect(assemblyGuide(base()).toLowerCase()).not.toContain("free wire");
    const g = base({ wires: [wire(1, 40, "open"), wire(2, 8, "free")] });
    expect(assemblyGuide(g)).toContain("1 free wire (W2)");
  });
  it("forms and loads in the same number order, with the logic said once", () => {
    const md = assemblyGuide(base());
    expect(section(md, "Form the art wires")).toContain("in number order");
    const load = section(md, "Load the wire jig");
    expect(load).toContain("in number order, W1 first to W6 last");
    expect(load).toContain("after the wire it ends against");
    expect(load).not.toMatch(/longest go in first|closed loops and free pieces/);     // no second ordering
    expect(md).toContain("build_sheet.html");
  });
  it("keeps detail-tool wires in the one order", () => {
    const g = base({ detail: [{ n: 5, tool: "round-nose pliers" }, { n: 6, tool: "round-nose pliers" }] });
    const md = assemblyGuide(g);
    const detailStep = md.split("\n").find((l) => /^\d+\. Form these wires on the detail tool/.test(l))!;
    expect(detailStep).toContain("W5"); expect(detailStep).toContain("W6");
    expect(detailStep).toContain("until their number comes up");
    expect(section(md, "Load the wire jig")).toContain("W1 first to W6 last");
  });
  it("lists review issues before cutting wire only when there are some", () => {
    expect(assemblyGuide(base())).not.toContain("before you cut any wire");
    const g = base({ review: review({ issues: [{ kind: "small_cell", at: [3, 4], walls: [], message: "Cell is only 2.0 mm2" }] }) });
    const md = assemblyGuide(g);
    expect(md).toContain("Look at these before you cut any wire");
    expect(md).toContain("Cell is only 2.0 mm2");
  });
});

describe("honesty and form", () => {
  it("has the About box and the first-trial statement near the top", () => {
    const md = assemblyGuide(base());
    expect(md.indexOf("About this guide")).toBeGreaterThan(0);
    expect(md.indexOf("About this guide")).toBeLessThan(md.indexOf("## "));
    expect(md).toContain("about half");
    expect(md).toContain("not tested");
    expect(md).toContain("0.7 to 0.9 g");
  });
  it("has no undefined or NaN, and numbers its steps consecutively", () => {
    const variants = [base(), base({ detail: [{ n: 6, tool: "t" }], pins: 1 }), base({ wires: [], fixtures: [] }), base({ pins: 0 })];
    for (const g of variants) for (const md of [assemblyGuide(g), printGuide(g)]) {
      expect(md).not.toMatch(/undefined|NaN/);
    }
    for (const g of variants) for (const md of [assemblyGuide(g), printGuide(g)]) {
      const ns = stepNumbers(md);
      expect(ns.length).toBeGreaterThan(0);
      expect(ns).toEqual(ns.map((_, i) => i + 1));
    }
  });
  it("names no franchise", () => {
    expect(assemblyGuide(base()) + printGuide(base())).not.toMatch(/pok[eé]/i);
  });
});
