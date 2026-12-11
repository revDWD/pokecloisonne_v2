// Measures of wire quality, for tests and the before/after reports (docs/research/wire_style.md).
// Measured in software only: thresholds are assumptions, not bench results.
import type { Pt } from "./arcs";
import { detectCorners } from "./smooth";

const STEP = 0.1;
const CURVED = 1 / 30;     // ASSUMED: tighter than a 30 mm radius counts as curved
const MIN_RUN = 1.0;       // ASSUMED: a curved stretch shorter than this (mm) is not counted

function resample(p: Pt[], closed: boolean): { x: Float64Array; y: Float64Array; N: number } {
  const c = [0];
  for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = c[c.length - 1], n = Math.max(2, Math.round(L / STEP)), N = closed ? n : n + 1;
  const x = new Float64Array(N), y = new Float64Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = (L * i) / n;
    while (j < p.length - 2 && c[j + 1] < s) j++;
    const sl = c[j + 1] - c[j], t = sl > 0 ? Math.min(1, Math.max(0, (s - c[j]) / sl)) : 0;
    x[i] = p[j][0] + t * (p[j + 1][0] - p[j][0]); y[i] = p[j][1] + t * (p[j + 1][1] - p[j][1]);
  }
  return { x, y, N };
}

/** Curvature sign changes (inflections) along a wire, ignoring near-straight stretches,
 *  curved stretches shorter than 1 mm and the 1 mm round each corner. */
export function signChanges(pts: Pt[], closed: boolean): number {
  if (pts.length < 3) return 0;
  const { x, y, N } = resample(pts, closed);
  if (N < 12) return 0;
  const k = 5, sign = new Int8Array(N), skip = new Uint8Array(N);
  for (const c of detectCorners(x, y, N, closed, STEP, 55).peaks)
    for (let d = -10; d <= 10; d++) { const q = closed ? (c + d + N) % N : c + d; if (q >= 0 && q < N) skip[q] = 1; }
  for (let i = 0; i < N; i++) {
    let a = i - k, b = i + k;
    if (closed) { a = (a + N) % N; b %= N; } else if (a < 0 || b >= N) continue;
    const ax = x[i] - x[a], ay = y[i] - y[a], bx = x[b] - x[i], by = y[b] - y[i];
    const th = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    const kap = th / (k * STEP);
    if (!skip[i]) sign[i] = kap > CURVED ? 1 : kap < -CURVED ? -1 : 0;
  }
  // runs of one sign at least MIN_RUN long
  const runs: number[] = [];
  let cur = 0, len = 0;
  const flush = () => { if (cur && len * STEP >= MIN_RUN && runs[runs.length - 1] !== cur) runs.push(cur); };
  for (let i = 0; i < N; i++) {
    if (sign[i] === cur) { len++; continue; }
    flush(); cur = sign[i]; len = 1;
  }
  flush();
  let n = 0;
  for (let i = 1; i < runs.length; i++) if (runs[i] !== runs[i - 1]) n++;
  if (closed && runs.length > 1 && runs[0] !== runs[runs.length - 1]) n++;
  return n;
}

/** How unevenly a wire bends: the total change in curvature along it (1/mm), measured over
 *  1 mm either side and leaving out 1 mm round each corner. A fair curve changes its bend
 *  gradually and scores low; a flat run that suddenly bends tight, or a wobble, scores high. */
export function unevenness(pts: Pt[], closed: boolean): number {
  if (pts.length < 3) return 0;
  const { x, y, N } = resample(pts, closed);
  const k = 10;
  if (N < 2 * k + 2) return 0;
  const skip = new Uint8Array(N);
  for (const c of detectCorners(x, y, N, closed, STEP, 55).peaks)
    for (let d = -k - 10; d <= k + 10; d++) { const q = closed ? (c + d + N) % N : c + d; if (q >= 0 && q < N) skip[q] = 1; }
  let tv = 0, prev: number | null = null;
  for (let i = 0; i < N; i++) {
    let a = i - k, b = i + k;
    if (closed) { a = (a + N) % N; b %= N; } else if (a < 0 || b >= N) continue;
    if (skip[i]) { prev = null; continue; }
    const ax = x[i] - x[a], ay = y[i] - y[a], bx = x[b] - x[i], by = y[b] - y[i];
    const kap = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) / (k * STEP);
    if (prev !== null) tv += Math.abs(kap - prev);
    prev = kap;
  }
  return tv;
}

/** Direction leaving a polyline end, over the first `span` mm. */
function leave(p: Pt[], fromEnd: boolean, span: number): number {
  const q = fromEnd ? [...p].reverse() : p;
  let acc = 0, i = 1;
  for (; i < q.length - 1; i++) { acc += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (acc >= span) break; }
  return Math.atan2(q[i][1] - q[0][1], q[i][0] - q[0][0]);
}

export interface JunctionStats { junctions: number; through: number; kink_deg: number; butts: number; butt_off_square_deg: number }

/** At every junction of three or more wall ends: how far the best through pair is from
 *  running straight (mean, degrees), and how far the other ends are from square to it. */
export function junctionStats(walls: { points: Pt[]; closed: boolean }[], span = 0.6): JunctionStats {
  const nodes = new Map<string, number[]>();
  for (const w of walls) {
    if (w.closed || w.points.length < 2) continue;
    for (const end of [false, true]) {
      const p = end ? w.points[w.points.length - 1] : w.points[0], key = `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;
      const l = nodes.get(key) ?? []; l.push(leave(w.points, end, span)); nodes.set(key, l);
    }
  }
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  let junctions = 0, through = 0, kink = 0, butts = 0, off = 0;
  for (const A of nodes.values()) {
    if (A.length < 3) continue;
    junctions++;
    let bi = -1, bj = -1, best = Infinity;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const d = Math.abs(wrap(A[i] - A[j] - Math.PI));
      if (d < best) { best = d; bi = i; bj = j; }
    }
    if (best > (35 * Math.PI) / 180) continue;
    through++; kink += best;
    const axis = A[bi];
    A.forEach((a, i) => {
      if (i === bi || i === bj) return;
      const rel = Math.abs(Math.abs(wrap(a - axis)) - Math.PI / 2);
      if (rel > (50 * Math.PI) / 180) return;          // a shallow tangent Y, not a butt
      butts++; off += rel;
    });
  }
  const deg = 180 / Math.PI;
  return { junctions, through, kink_deg: through ? (kink / through) * deg : 0, butts, butt_off_square_deg: butts ? (off / butts) * deg : 0 };
}
