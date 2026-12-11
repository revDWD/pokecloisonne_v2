import { describe, expect, it } from "vitest";
import type { Pt } from "./arcs";
import {
  arcTo, biarc, decisive, deviation, endAngle, fitArcs, idealEllipse, idealLens, idealTeardrop, junctionTangents,
  resample, sampleSegs, segAt, selfCrosses, styleWire, wireStyle, type Seg,
} from "./wire";
import { unevenness, signChanges, junctionStats } from "./wirestats";

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const near = (a: Pt, b: Pt, tol = 1e-6) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const polyArea = (p: Pt[]) => { let a = 0; for (let i = 0; i + 1 < p.length; i++) a += p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1]; return a / 2; };
const ring = (f: (t: number) => Pt, n = 400): Pt[] => { const r: Pt[] = []; for (let i = 0; i < n; i++) r.push(f((2 * Math.PI * i) / n)); r.push(r[0]); return r; };
/** Total turning (radians) between consecutive segments of a polyline, summed by sign changes ignored. */
const maxTurnAt = (p: Pt[]) => {
  let m = 0;
  for (let i = 1; i + 1 < p.length; i++) {
    const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
    m = Math.max(m, Math.abs(wrap(b - a)));
  }
  return m;
};

describe("arc primitives", () => {
  it("an arc from a point and a tangent ends exactly where asked, turning twice the chord angle", () => {
    const s = arcTo([0, 0], 0, [3, 1])!;
    expect(near(segAt(s, s.len), [3, 1], 1e-9)).toBe(true);
    expect(endAngle(s)).toBeCloseTo(2 * Math.atan2(1, 3), 9);
    expect(arcTo([0, 0], 0, [-1, 0.01])).toBeNull();               // would turn almost all the way round
  });
  it("a biarc joins two points and tangents with one tangent where its arcs meet", () => {
    const b = biarc([0, 0], 0, [5, 2], Math.PI / 3)!;
    expect(b).toHaveLength(2);
    expect(near(segAt(b[0], b[0].len), [b[1].x, b[1].y], 1e-9)).toBe(true);
    expect(wrap(endAngle(b[0]) - b[1].th)).toBeCloseTo(0, 9);
    expect(near(segAt(b[1], b[1].len), [5, 2], 1e-9)).toBe(true);
    expect(wrap(endAngle(b[1]) - Math.PI / 3)).toBeCloseTo(0, 6);
  });
});

describe("fitArcs", () => {
  it("draws a noisy arc as one or two arcs that stay on the true circle", () => {
    const r = rng(3), pts: Pt[] = [];
    for (let i = 0; i <= 300; i++) { const a = (i / 300) * 2; pts.push([5 * Math.cos(a) + (r() - 0.5) * 0.06, 5 * Math.sin(a) + (r() - 0.5) * 0.06]); }
    const P = resample(pts, 0.1);
    const segs = fitArcs(P, Math.atan2(P[8][1] - P[0][1], P[8][0] - P[0][0]), undefined, 0.15, 12);
    expect(segs.length).toBeLessThanOrEqual(2);
    for (const q of sampleSegs(segs)) expect(Math.abs(Math.hypot(q[0], q[1]) - 5)).toBeLessThan(0.15);
    expect(near(sampleSegs(segs).at(-1)!, P.at(-1)!, 1e-9)).toBe(true);
  });
  it("is tangent-continuous: no turn between segments, and the prescribed end tangent is met", () => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 200; i++) { const x = i * 0.1; pts.push([x, Math.sin(x / 3)]); }
    const P = resample(pts, 0.1), thE = Math.atan2(Math.cos(20 / 3) / 3, 1);
    const segs = fitArcs(P, Math.atan2(1 / 3, 1), thE, 0.08, 8);
    for (let i = 1; i < segs.length; i++) expect(Math.abs(wrap(endAngle(segs[i - 1]) - segs[i].th))).toBeLessThan(0.025);
    expect(Math.abs(wrap(endAngle(segs.at(-1)!) - thE))).toBeLessThan(1e-6);
  });
  it("draws a wobbly straight stroke as a line: no curvature sign changes left", () => {
    const pts: Pt[] = [];
    for (let i = 0; i <= 300; i++) pts.push([i * 0.1, 0.06 * Math.sin(i * 0.1 * 1.7)]);
    expect(signChanges(pts, false)).toBeGreaterThan(3);
    const P = resample(pts, 0.1), out = sampleSegs(fitArcs(P, 0, undefined, 0.12, 10));
    expect(signChanges(out, false)).toBe(0);
    expect(deviation(out, pts)).toBeLessThan(0.13);
  });
});

describe("decisive", () => {
  const legsWithRound = (r: number): Seg[] => {
    // a right-angle bend: straight, a quarter circle of radius r, straight
    const a: Seg = { x: 0, y: 0, th: 0, k: 0, len: 5 };
    const b: Seg = { x: 5, y: 0, th: 0, k: 1 / r, len: (Math.PI / 2) * r };
    const e = segAt(b, b.len);
    return [a, b, { x: e[0], y: e[1], th: Math.PI / 2, k: 0, len: 5 }];
  };
  it("leaves a rounded end (a petal tip, a scale top) round: it turns too far to be a fold", () => {
    const a: Seg = { x: 0, y: 0, th: 0, k: 0, len: 5 };
    const b: Seg = { x: 5, y: 0, th: 0, k: 1 / 0.4, len: ((2 * Math.PI) / 3) * 0.4 };   // 120 degrees at radius 0.4 mm
    const e = segAt(b, b.len);
    const out = decisive([a, b, { x: e[0], y: e[1], th: (2 * Math.PI) / 3, k: 0, len: 5 }], 1.4, 1.3, 2);
    expect(out.some((s) => s.k !== 0)).toBe(true);
  });
  it("turns a tight, rounded corner into a fold at the corner", () => {
    const out = decisive(legsWithRound(0.4), 1.4, 1.3, 0.4);
    expect(out.every((s) => s.k === 0)).toBe(true);
    const pts = sampleSegs(out);
    expect(pts.some((p) => near(p, [5.4, 0], 1e-6))).toBe(true);      // where the two legs meet
    expect(maxTurnAt(pts)).toBeCloseTo(Math.PI / 2, 6);
  });
  it("leaves a curve alone when it is not much tighter than its neighbours or too long to be a fold", () => {
    expect(decisive(legsWithRound(3), 1.4, 1.3, 0.4).some((s) => s.k !== 0)).toBe(true);
    const hump: Seg[] = [{ x: 0, y: 0, th: -Math.PI / 2, k: 1 / 0.8, len: 0.8 * Math.PI / 2 }];
    const e = segAt(hump[0], hump[0].len);
    hump.push({ x: e[0], y: e[1], th: 0, k: 1 / 0.8, len: 0.8 * Math.PI / 2 });
    expect(decisive(hump, 1.4, 1.3, 0.4).some((s) => s.k !== 0)).toBe(true);
  });
});

describe("ideal small shapes", () => {
  it("an ellipse keeps the shape's area and centre", () => {
    const r = rng(5), pts = ring((t) => [10 + 2 * Math.cos(t) + (r() - 0.5) * 0.08, 4 + 1.2 * Math.sin(t) + (r() - 0.5) * 0.08]);
    const e = idealEllipse(pts);
    expect(Math.abs(polyArea(e) - polyArea(pts)) / Math.abs(polyArea(pts))).toBeLessThan(0.01);
    const cx = e.slice(0, -1).reduce((s, p) => s + p[0], 0) / (e.length - 1), cy = e.slice(0, -1).reduce((s, p) => s + p[1], 0) / (e.length - 1);
    expect(Math.hypot(cx - 10, cy - 4)).toBeLessThan(0.02);
    expect(deviation(e, ring((t) => [10 + 2 * Math.cos(t), 4 + 1.2 * Math.sin(t)]))).toBeLessThan(0.06);
    expect(Math.sign(polyArea(e))).toBe(Math.sign(polyArea(pts)));      // same direction round
  });
  it("a lens goes through both points of a leaf", () => {
    // a leaf: two arcs between (0,0) and (6,0)
    const up = sampleSegs([arcTo([0, 0], -0.6, [6, 0])!]), down = sampleSegs([arcTo([6, 0], Math.PI - 0.6, [0, 0])!]);
    const leaf = resample([...up, ...down.slice(1)], 0.1);
    const tip2 = leaf.findIndex((p) => near(p, [6, 0], 0.06));
    const lens = idealLens(leaf, 0, tip2)!;
    expect(lens.some((p) => near(p, [0, 0], 1e-6))).toBe(true);
    expect(lens.some((p) => near(p, leaf[tip2], 1e-6))).toBe(true);
    expect(deviation(lens, leaf)).toBeLessThan(0.05);
  });
  it("a teardrop keeps its point and has a round end", () => {
    const drop = ring((t) => { const s = Math.sin(t / 2); return [3 * Math.cos(t), 2 * Math.sin(t) * s * s]; }, 600);
    const tip = 0;                                                       // the point is at t = 0
    const td = idealTeardrop(drop, tip)!;
    expect(near(td[0], drop[0], 1e-9)).toBe(true);
    expect(selfCrosses(td, true)).toBe(false);
    expect(deviation(td, drop)).toBeLessThan(0.35);
  });
});

describe("styleWire", () => {
  it("keeps an open wire's ends exactly and stays within the limit of the drawn line", () => {
    const r = rng(11), raw: Pt[] = [];
    for (let i = 0; i <= 400; i++) { const x = i * 0.05; raw.push([x, 2 * Math.sin(x / 4) + (r() - 0.5) * 0.1]); }
    for (const s of [0.2, 0.6, 1]) {
      const st = wireStyle(s), out = styleWire(raw, raw, false, st)!;
      expect(out).not.toBeNull();
      expect(out[0]).toEqual(raw[0]);
      expect(out.at(-1)).toEqual(raw.at(-1));
      expect(deviation(out, raw)).toBeLessThanOrEqual(st.limit_mm + 0.01);
      expect(signChanges(out, false)).toBeLessThanOrEqual(1);
    }
  });
  it("turns a small wobbly ring into an ellipse, and leaves a small triangle a triangle", () => {
    const r = rng(2), blob = ring((t) => [1.5 * Math.cos(t) + (r() - 0.5) * 0.1, 1.1 * Math.sin(t) + (r() - 0.5) * 0.1]);
    const st = wireStyle(0.5), e = styleWire(blob, blob, true, st)!;
    expect(deviation(e, idealEllipse(blob))).toBeLessThan(0.02);
    const tri: Pt[] = resample([[0, 0], [2, 0], [1, 1.6], [0, 0]], 0.05);
    const t = styleWire(tri, tri, true, st);
    if (t) expect(deviation(t, tri)).toBeLessThan(0.2);                 // kept, or left as it was (null)
  });
});

describe("junctions", () => {
  it("one tangent through a junction, a butting branch turned toward square, positions unchanged", () => {
    // a line from (0,0) to (10,1) with a 10 degree kink at (5,0), and a branch leaving at 60 degrees
    const y = 10;                                                             // away from the window frame
    const a: Pt[] = [[0, y], [5, y]], b: Pt[] = [[5, y], [10, y + 5 * Math.tan(0.1745)]];
    const c: Pt[] = [[5, y], [5 + 4 * Math.cos(-Math.PI / 3), y + 4 * Math.sin(-Math.PI / 3)]];
    const st = wireStyle(1), ends = junctionTangents([a, b, c].map((pts) => ({ pts, closed: false })), [47, 36], st);
    expect(wrap(ends[0].end! - ends[1].start!)).toBeCloseTo(0, 9);            // same direction of travel through
    expect(Math.abs(wrap(ends[0].end! - 0.0873))).toBeLessThan(1e-3);       // half of the kink each side
    const branch = ends[2].start!, before = -Math.PI / 3;
    const off = (x: number) => Math.abs(Math.abs(wrap(x - ends[0].end!)) - Math.PI / 2);
    expect(off(branch)).toBeLessThan(off(before));
    expect(Math.abs(wrap(branch - before))).toBeLessThanOrEqual((st.square_deg * Math.PI) / 180 + 1e-9);
  });
  it("squares a wall end on the window frame toward the frame's normal", () => {
    const a: Pt[] = [[0, 10], [4, 7]];                                        // leaves the left edge at 37 degrees
    const ends = junctionTangents([{ pts: a, closed: false }], [47, 36], wireStyle(1));
    expect(Math.abs(ends[0].start!)).toBeLessThan(Math.abs(Math.atan2(-3, 4)));
  });
  it("leaves a shallow, tangent Y as drawn", () => {
    const a: Pt[] = [[0, 9], [5, 9]], b: Pt[] = [[5, 9], [10, 9]], c: Pt[] = [[5, 9], [9, 8]];   // 14 degrees off the line
    const ends = junctionTangents([a, b, c].map((pts) => ({ pts, closed: false })), [47, 36], wireStyle(1));
    expect(ends[2].start).toBeUndefined();
  });
  it("junctionStats measures the kink through a junction", () => {
    const a: Pt[] = [[0, 0], [5, 0]], b: Pt[] = [[5, 0], [10, 1]], c: Pt[] = [[5, 0], [5, -4]];
    const s = junctionStats([a, b, c].map((points) => ({ points, closed: false })), 1);
    expect(s.through).toBe(1);
    expect(s.kink_deg).toBeCloseTo((Math.atan2(1, 5) * 180) / Math.PI, 3);
    expect(s.butts).toBe(1);
  });
});

describe("signChanges", () => {
  it("counts the inflections of a wave and none on a circle", () => {
    const wave: Pt[] = [];
    for (let i = 0; i <= 600; i++) { const x = i * 0.05; wave.push([x, 2 * Math.sin((x / 30) * 3 * Math.PI)]); }
    expect(signChanges(wave, false)).toBe(2);
    expect(signChanges(ring((t) => [5 * Math.cos(t), 5 * Math.sin(t)]), true)).toBe(0);
  });
});

describe("unevenness", () => {
  const arc = (r: number, a0: number, a1: number, n = 200): Pt[] =>
    Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [r * Math.cos(a), r * Math.sin(a)] as Pt; });
  it("is near zero for one fair arc and grows when a flat run bends suddenly", () => {
    expect(unevenness(arc(20, 0, 1), false)).toBeLessThan(0.01);
    // a straight run then a tight 60-degree bend of radius 3 mm, joined smoothly
    const bent: Pt[] = [...Array.from({ length: 50 }, (_, i): Pt => [i * 0.2 - 10, -3]), ...arc(3, -Math.PI / 2, -Math.PI / 2 + Math.PI / 3)];
    expect(unevenness(bent, false)).toBeCloseTo(1 / 3, 1);     // one jump, from 0 to 1/3 mm^-1
  });
});

describe("styleWire: true circles and short wires", () => {
  it("draws a large drawn circle as a true circle", () => {
    // a 5 mm radius circle traced with a slight wobble (well inside the fitting tolerance)
    const ring: Pt[] = Array.from({ length: 315 }, (_, i) => { const a = (i / 314) * 2 * Math.PI, r = 5 + 0.04 * Math.sin(7 * a); return [20 + r * Math.cos(a), 20 + r * Math.sin(a)] as Pt; });
    const out = styleWire(ring, ring, true, wireStyle(1))!;
    const radii = out.map(([x, y]) => Math.hypot(x - 20, y - 20));
    expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(0.02);
  });
  it("moves a short wire only a little, whatever the strength", () => {
    const short: Pt[] = Array.from({ length: 21 }, (_, i): Pt => [i * 0.1, 0.15 * Math.sin(i * 0.3)]);
    const out = styleWire(short, short, false, wireStyle(1));
    if (out) expect(deviation(out, short)).toBeLessThanOrEqual(2 / 8 + 1e-9);   // limit L/8 for a 2 mm wire
  });
});
