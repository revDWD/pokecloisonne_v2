// pattern_data.scad: the file V1's OpenSCAD fixtures (cad/*.scad) read. No DOM, pure function.
//
// Contract (V1 cloisonne/cad.py pattern_scad, AGENTS rule 6: format and frame order are fixed):
//   pattern_name  string                     label on the jig underside, echo
//   pat_card_w/h  mm                         asserted equal to config.scad card_w/card_h (63.5 x 88.9)
//   frame_rects   [[x,y,w,h,r] x3]           CENTRE-LINE rectangles, order [outer, middle, window]
//   wires         [[[x,y],..], ..]           centre-line polylines, mm, front view, Y UP from the
//                                            card's lower-left corner; closed loops repeat the first point
//   pins          [[x,y], ..]                forming-pin centres (pin_jig only), inside of each bend
// V2 coordinates are millimetres, Y DOWN from the card's top-left; wires live in the art window.
import { CARD } from "./card";
import { chainWires, type Design, type EditState, type Pt, type Wall } from "./graph";

/** V1 defaults (model.py PatternParams / WireSpec) that the generator needs. */
export const SCAD_DEFAULTS = {
  butt_gap: 0.25,       // butted ends stop this far short of what they meet
  min_spacing: 0.3,     // V1 enforce_spacing: no two consecutive points closer than this
  pin_d: 2.0, pin_angle: 35, pin_spacing: 2.6, max_pins: 60, pin_offset_cap: 2.0,
  max_points: 1200,     // V1 point budget (a warning there, not an error)
};

export interface ScadWire {
  /** wire polyline in V2 art-window millimetres, one continuous path (closed loops repeat the first point) */
  points: Pt[];
  closed: boolean;
  walls: string[];
}

const key = (p: Pt) => p[0].toFixed(3) + "," + p[1].toFixed(3);
const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d + 0;
/** Shortest decimal text, at most `nd` decimals, never "-0" (V1 fnum). */
export function fnum(v: number, nd = 2): string {
  const s = v.toFixed(nd).replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" || s === "" ? "0" : s;
}

/** Order the walls of one chained wire into one continuous polyline. A chain is a path or a
 *  cycle (each junction end has at most one partner). The join point of two walls is written once. */
export function stitch(walls: Wall[]): ScadWire {
  const ids = walls.map((w) => w.id);
  if (walls.length === 1) {
    const w = walls[0], pts = w.points.map((p) => [p[0], p[1]] as Pt);
    const closed = w.closed || key(pts[0]) === key(pts[pts.length - 1]);
    if (closed && key(pts[0]) !== key(pts[pts.length - 1])) pts.push([pts[0][0], pts[0][1]]);
    return { points: pts, closed: closed && pts.length > 2, walls: ids };
  }
  const ends = new Map<string, number[]>();
  walls.forEach((w, i) => {
    for (const p of [w.points[0], w.points[w.points.length - 1]]) ends.set(key(p), [...(ends.get(key(p)) ?? []), i]);
  });
  const start = walls.findIndex((w) => (ends.get(key(w.points[0])) ?? []).length === 1);
  // open chain: begin at a wall with a loose end, oriented so that loose end comes first
  let first = 0, flip = false;
  if (start >= 0) first = start;
  else {
    const j = walls.findIndex((w) => (ends.get(key(w.points[w.points.length - 1])) ?? []).length === 1);
    if (j >= 0) { first = j; flip = true; }
  }
  const used = new Set<number>([first]);
  const out: Pt[] = (flip ? [...walls[first].points].reverse() : walls[first].points).map((p) => [p[0], p[1]] as Pt);
  for (;;) {
    const tail = key(out[out.length - 1]);
    const next = (ends.get(tail) ?? []).find((i) => !used.has(i));
    if (next === undefined) break;
    used.add(next);
    const w = walls[next];
    const seg = key(w.points[0]) === tail ? w.points : [...w.points].reverse();
    for (let i = 1; i < seg.length; i++) out.push([seg[i][0], seg[i][1]]);
  }
  // anything unreached (should not happen for a chain) is appended as-is rather than lost
  if (used.size < walls.length) throw new Error("wire walls do not form one continuous chain");
  const closed = out.length > 2 && key(out[0]) === key(out[out.length - 1]);
  return { points: out, closed, walls: ids };
}

/** Art wires as continuous polylines (V2 art-window mm), one per chainWires entry. */
export function scadWires(design: Design, s: EditState): ScadWire[] {
  const byId = new Map(design.walls.map((w) => [w.id, w]));
  return chainWires(design, s).map((c) => stitch(c.walls.map((id) => byId.get(id)!)));
}

/** Drop interior points closer than `min` to the last kept one (V1 enforce_spacing). */
function thin(pts: Pt[], min: number): Pt[] {
  const closed = pts.length > 2 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) if (Math.hypot(pts[i][0] - out[out.length - 1][0], pts[i][1] - out[out.length - 1][1]) >= min) out.push(pts[i]);
  const last = pts[pts.length - 1];
  while (out.length > 1 && Math.hypot(last[0] - out[out.length - 1][0], last[1] - out[out.length - 1][1]) < min && !closed) out.pop();
  out.push(last);
  return out;
}

/** Shorten end `atEnd` of a polyline by `gap` along the wire (walks back over short segments). */
function shortenEnd(pts: Pt[], atEnd: boolean, gap: number): Pt[] {
  const p = atEnd ? [...pts].reverse() : [...pts];     // p[0] is the end to shorten
  let left = gap, i = 0;
  while (i + 1 < p.length - 1) {
    const d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    if (d > left) break;
    left -= d; i++;
  }
  const a = p[i], b = p[Math.min(i + 1, p.length - 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d < 1e-9 || d <= left) return pts;               // too short to shorten safely: leave as is
  const t = left / d, np: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const r = [np, ...p.slice(i + 1)];
  return atEnd ? r.reverse() : r;
}

/** Forming pins (V1 pattern.find_pins): at every vertex turning more than pin_angle, a pin on the
 *  inside of the bend tangent to both legs; sharpest first, at least pin_spacing apart. Card mm, Y up. */
export function findPins(wires: Pt[][], card: [number, number], D = SCAD_DEFAULTS, wireT = CARD.wire): Pt[] {
  const off = D.pin_d / 2 + wireT / 2, cands: [number, Pt][] = [];
  for (const w of wires) {
    const n = w.length, closed = n > 2 && w[0][0] === w[n - 1][0] && w[0][1] === w[n - 1][1];
    for (let i = closed ? 0 : 1; i < n - 1; i++) {
      const a = i > 0 ? w[i - 1] : w[n - 2], b = w[i + 1], p = w[i];
      const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
      if (l1 < 1e-9 || l2 < 1e-9) continue;
      const u: Pt = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], v: Pt = [(b[0] - p[0]) / l2, (b[1] - p[1]) / l2];
      const th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
      if (th <= (D.pin_angle * Math.PI) / 180) continue;
      let ins: Pt = [v[0] - u[0], v[1] - u[1]];
      const il = Math.max(Math.hypot(ins[0], ins[1]), 1e-9);
      ins = [ins[0] / il, ins[1] / il];
      const dist = Math.min(off / Math.max(Math.cos(th / 2), 1e-6), D.pin_offset_cap * off);
      const c: Pt = [p[0] + ins[0] * dist, p[1] + ins[1] * dist], r = D.pin_d / 2;
      if (c[0] >= r && c[0] <= card[0] - r && c[1] >= r && c[1] <= card[1] - r) cands.push([th, c]);
    }
  }
  cands.sort((x, y) => y[0] - x[0]);
  const pins: Pt[] = [], sp = Math.max(D.pin_spacing, 2.6);
  for (const [, c] of cands) {
    if (pins.length >= D.max_pins) break;
    if (pins.every((q) => Math.hypot(c[0] - q[0], c[1] - q[1]) >= sp)) pins.push(c);
  }
  pins.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return pins.map((c): Pt => [round(c[0], 2), round(c[1], 2)]);
}

export interface PatternData {
  name: string;
  frames: number[][];     // [outer, middle, window], card mm, Y up
  wires: Pt[][];          // card mm, Y up, butted ends already shortened
  pins: Pt[];
  points: number;
}

/** Everything pattern_data.scad holds, as numbers (Y up, V1 convention). */
export function patternData(design: Design, state: EditState, name: string): PatternData {
  const { w, h, r, wire, middle_inset: m, window: win } = CARD, o = wire / 2, D = SCAD_DEFAULTS;
  const sx = win.w / design.window_mm[0], sy = win.h / design.window_mm[1];
  const toCard = (p: Pt): Pt => [win.x + p[0] * sx, h - (win.y + p[1] * sy)];
  const frames = [
    [o, o, w - 2 * o, h - 2 * o, r - o],
    [m, m, w - 2 * m, h - 2 * m, 0],
    [win.x, h - win.y - win.h, win.w, win.h, 0],
  ].map((f) => f.map((v) => round(v, 4)));
  const raw = scadWires(design, state);
  // where does a chain end meet something? another wall end in the art, or the window frame
  const endCount = new Map<string, number>();
  for (const wl of design.walls) {
    if (!state.overrides.get(wl.id) && !(wl.level > state.level)) continue;
    if (wl.closed) continue;
    for (const p of [wl.points[0], wl.points[wl.points.length - 1]]) endCount.set(key(p), (endCount.get(key(p)) ?? 0) + 1);
  }
  const onWindow = (p: Pt) => p[0] < 0.3 || p[1] < 0.3 || design.window_mm[0] - p[0] < 0.3 || design.window_mm[1] - p[1] < 0.3;
  const wires: Pt[][] = [];
  for (const sw of raw) {
    let pts = sw.points;
    if (!sw.closed && pts.length >= 2) {
      const butts = (p: Pt) => (endCount.get(key(p)) ?? 0) > 1 || onWindow(p);
      if (butts(pts[0])) pts = shortenEnd(pts, false, D.butt_gap);
      if (butts(pts[pts.length - 1])) pts = shortenEnd(pts, true, D.butt_gap);
    }
    let cp = pts.map((p) => toCard(p)).map((p): Pt => [round(p[0], 2), round(p[1], 2)]);
    cp = thin(cp, D.min_spacing);
    if (cp.length >= 2 && Math.hypot(cp[1][0] - cp[0][0], cp[1][1] - cp[0][1]) > 0) wires.push(cp);
  }
  wires.sort((a, b) => Math.max(...b.map((p) => p[1])) - Math.max(...a.map((p) => p[1])) || Math.min(...a.map((p) => p[0])) - Math.min(...b.map((p) => p[0])));
  return { name: name.replace(/[^A-Za-z0-9 _.-]/g, "").replace(/--/g, "-") || "pattern", frames, wires, pins: findPins(wires, [w, h]), points: wires.reduce((t, x) => t + x.length, 0) };
}

/** The text of pattern_data.scad for this pattern. */
export function patternDataScad(design: Design, state: EditState, name: string): string {
  const d = patternData(design, state, name), pt = (p: Pt) => `[${fnum(p[0])},${fnum(p[1])}]`;
  const { w, h } = CARD;
  return [
    "// Cloisonne Master Pattern data - generated by PokeCloisonne V2, do not edit by hand",
    `pattern_name = "${d.name}";`,
    `pat_card_w = ${fnum(w, 3)}; pat_card_h = ${fnum(h, 3)};          // must equal card_w/card_h in config.scad`,
    "// rectangular frame loops, centre-line geometry: [x, y, w, h, corner_r]",
    "// roles, in this order: outer (perimeter), middle (inset), window (rect)",
    `frame_rects = [ ${d.frames.map((f) => "[" + f.map((v) => fnum(v, 3)).join(",") + "]").join(", ")} ];`,
    "// art wires: centre-line polylines, mm, front view, Y up from the card's lower-left. Closed loops repeat the first point.",
    `// Ends that butt a frame or another wire stop ${fnum(SCAD_DEFAULTS.butt_gap)} mm short of it (groove acts as a length stop).`,
    d.wires.length ? "wires = [\n" + d.wires.map((wr) => "  [" + wr.map(pt).join(",") + "]").join(",\n") + "\n];" : "wires = [];",
    "// suggested forming-pin centres for the pin jig (already offset to the inside of each bend)",
    `pins = [ ${d.pins.map(pt).join(", ")} ];`,
    "",
  ].join("\n");
}
