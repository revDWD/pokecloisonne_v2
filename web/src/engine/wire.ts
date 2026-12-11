// Wire styling: redraws a smoothed outline the way a maker would bend it. Every smooth
// stretch becomes a few constant-radius arcs (what round-nose pliers and tweezers make),
// tight bends become decisive folds, a line that runs through a junction keeps one tangent,
// a branch butts on near square, small closed shapes become an ellipse, a teardrop or a
// lens, and free ends finish on one arc. The vocabulary and its evidence are in
// docs/research/wire_style.md; the design notes are docs/INTERPRETATION.md A2c.
//
// Nothing here changes which lines exist or where they meet: open paths keep their two end
// points exactly, and every result is checked against the drawn line (limit_mm). A wire
// that cannot be styled inside that limit is returned as null and keeps its smoothed form.
import type { Pt } from "./arcs";
import { detectCorners } from "./smooth";

export interface WireStyle {
  strength: number;       // 0 (today's smoothing, not styled) .. 1 (most stylised)
  sigma_mm: number;       // low-pass applied before fitting
  min_radius_mm: number;  // radius floor of that low-pass; tighter arcs become folds
  tol_mm: number;         // how far an arc may leave the smoothed line
  limit_mm: number;       // hard limit: how far the styled wire may leave the drawn line
  ang_tol_deg: number;    // how far an arc's end tangent may differ from the line's
  fold_len_mm: number;    // a bend of at least FOLD_TURN within this length is a fold
  square_deg: number;     // how far a butting branch may turn toward square
  island_mm: number;      // closed shapes shorter than this are idealised
}

const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
/** All parameters ASSUMED (software-tuned, not bench-tested). */
export function wireStyle(strength: number): WireStyle {
  const s = Math.max(0, Math.min(1, strength));
  return {
    strength: s,
    sigma_mm: lerp(0.4, 0.8, s),
    min_radius_mm: lerp(0.8, 1.3, s),
    tol_mm: lerp(0.08, 0.3, s),
    limit_mm: lerp(0.35, 0.8, s),
    ang_tol_deg: lerp(6, 16, s),
    fold_len_mm: lerp(0.6, 1.4, s),
    square_deg: lerp(6, 25, s),
    island_mm: lerp(8, 22, s),
  };
}

const STEP = 0.1;                       // resample spacing (mm)
const CORNER_DEG = 55;                  // as smoothPath: a turn over +-1 mm above this is a corner
const FOLD_TURN = (30 * Math.PI) / 180; // a run of tight arcs turning at least this is a fold
const FOLD_MAX = (100 * Math.PI) / 180; // ...and at most this: a tighter turn is a rounded end (a petal, a lobe) and stays round
const MAX_HALF = (84 * Math.PI) / 180;  // one arc turns at most 168 degrees
const STRAIGHT_RAD = (1.2 * Math.PI) / 180; // an arc this close to its chord is drawn straight
const SMALL_RING = 8;                   // mm round: below this, corners cannot be told from roundness
const THROUGH_DEG = 35;                 // ends this close to opposite run through a junction
const BUTT_MIN_DEG = 40;                // a branch shallower than this is a tangent Y and is left alone

// ---- primitives ------------------------------------------------------------------------
/** A line (k = 0) or a circular arc: start, start angle, signed curvature, length. */
export interface Seg { x: number; y: number; th: number; k: number; len: number }

const wrap = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const endAngle = (s: Seg) => s.th + s.k * s.len;
export function segAt(s: Seg, d: number): Pt {
  const a = s.k * d;
  if (Math.abs(a) < 1e-9) return [s.x + Math.cos(s.th) * d, s.y + Math.sin(s.th) * d];
  return [s.x + (Math.sin(s.th + a) - Math.sin(s.th)) / s.k, s.y - (Math.cos(s.th + a) - Math.cos(s.th)) / s.k];
}

/** The arc that leaves p at angle th and ends exactly at q (null if it would turn too far). */
export function arcTo(p: Pt, th: number, q: Pt): Seg | null {
  const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
  if (L < 1e-9) return null;
  const al = wrap(Math.atan2(dy, dx) - th);
  if (Math.abs(al) > MAX_HALF) return null;
  if (Math.abs(al) < 1e-9) return { x: p[0], y: p[1], th, k: 0, len: L };
  return { x: p[0], y: p[1], th, k: (2 * Math.sin(al)) / L, len: (L * al) / Math.sin(al) };
}

/** Two arcs from (p0, th0) to (p1, th1), tangent where they meet (equal tangent lengths). */
export function biarc(p0: Pt, th0: number, p1: Pt, th1: number): Seg[] | null {
  const t0x = Math.cos(th0), t0y = Math.sin(th0), t1x = Math.cos(th1), t1y = Math.sin(th1);
  const vx = p1[0] - p0[0], vy = p1[1] - p0[1], tx = t0x + t1x, ty = t0y + t1y;
  const vt = vx * tx + vy * ty, vv = vx * vx + vy * vy, a = tx * tx + ty * ty - 4;
  let d: number;
  if (Math.abs(a) < 1e-9) { if (Math.abs(vt) < 1e-12) return null; d = vv / (2 * vt); }
  else d = (vt - Math.sqrt(Math.max(0, vt * vt - a * vv))) / a;
  if (!(d > 0) || !Number.isFinite(d)) return null;
  const j: Pt = [(p0[0] + d * t0x + p1[0] - d * t1x) / 2, (p0[1] + d * t0y + p1[1] - d * t1y) / 2];
  const s1 = arcTo(p0, th0, j);
  if (!s1) return null;
  const s2 = arcTo(j, endAngle(s1), p1);
  return s2 ? [s1, s2] : null;
}

/** Distance from q to a line segment, or to the circle carrying an arc. */
function segDist(s: Seg, q: Pt): number {
  const c = Math.cos(s.th), sn = Math.sin(s.th), ux = q[0] - s.x, uy = q[1] - s.y;
  const u = ux * c + uy * sn, v = -ux * sn + uy * c;
  if (s.k === 0) return u < 0 ? Math.hypot(u, v) : u > s.len ? Math.hypot(u - s.len, v) : Math.abs(v);
  const g = s.k * (u * u + v * v) - 2 * v;
  return Math.abs(g) / (1 + Math.sqrt(Math.max(0, 1 + s.k * g)));
}

/** Points along a run of segments: arcs every 4 degrees or 0.5 mm, lines at their ends. */
export function sampleSegs(segs: Seg[]): Pt[] {
  if (!segs.length) return [];
  const out: Pt[] = [[segs[0].x, segs[0].y]];
  for (const s of segs) {
    const n = s.k === 0 ? 1 : Math.max(1, Math.ceil(Math.abs(s.k * s.len) / ((4 * Math.PI) / 180)), Math.ceil(s.len / 0.5));
    for (let i = 1; i <= n; i++) out.push(segAt(s, (s.len * i) / n));
  }
  return out;
}

// ---- resampling and measuring ----------------------------------------------------------
function cumLen(p: Pt[]): Float64Array {
  const c = new Float64Array(p.length);
  for (let i = 1; i < p.length; i++) c[i] = c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return c;
}

/** Resample by arc length; the result keeps both ends (a closed ring repeats its first point). */
export function resample(p: Pt[], h = STEP): Pt[] {
  const c = cumLen(p), L = c[c.length - 1];
  if (L < 1e-9) return p.map((q): Pt => [q[0], q[1]]);
  const n = Math.max(2, Math.round(L / h)), out: Pt[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = (L * i) / n;
    while (j < p.length - 2 && c[j + 1] < s) j++;
    const sl = c[j + 1] - c[j], t = sl > 0 ? Math.min(1, Math.max(0, (s - c[j]) / sl)) : 0;
    out.push([p[j][0] + t * (p[j + 1][0] - p[j][0]), p[j][1] + t * (p[j + 1][1] - p[j][1])]);
  }
  out[n] = [p[p.length - 1][0], p[p.length - 1][1]];
  return out;
}

function ptSegDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Whether every point of a (sampled every 0.1 mm) lies within lim of polyline b. Grid-accelerated. */
function within(a: Pt[], b: Pt[], lim: number): boolean {
  const cell = Math.max(lim, 0.2), grid = new Map<string, number[]>();
  for (let i = 1; i < b.length; i++) {
    const x0 = Math.min(b[i - 1][0], b[i][0]), x1 = Math.max(b[i - 1][0], b[i][0]);
    const y0 = Math.min(b[i - 1][1], b[i][1]), y1 = Math.max(b[i - 1][1], b[i][1]);
    for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++)
      for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++) {
        const k = `${gx},${gy}`, l = grid.get(k);
        if (l) l.push(i); else grid.set(k, [i]);
      }
  }
  for (const p of resample(a, STEP)) {
    let ok = false;
    const gx = Math.floor(p[0] / cell), gy = Math.floor(p[1] / cell);
    for (let dx = -1; dx <= 1 && !ok; dx++)
      for (let dy = -1; dy <= 1 && !ok; dy++)
        for (const i of grid.get(`${gx + dx},${gy + dy}`) ?? []) if (ptSegDist(p, b[i - 1], b[i]) <= lim) { ok = true; break; }
    if (!ok) return false;
  }
  return true;
}

/** Whether a polyline crosses itself (segments that share an end point do not count). */
export function selfCrosses(p: Pt[], closed: boolean): boolean {
  const n = p.length - 1;
  const orient = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[i + 1];
    const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    for (let j = i + 2; j < n; j++) {
      if (closed && i === 0 && j === n - 1) continue;
      const c = p[j], d = p[j + 1];
      if (Math.max(c[0], d[0]) < x0 || Math.min(c[0], d[0]) > x1 || Math.max(c[1], d[1]) < y0 || Math.min(c[1], d[1]) > y1) continue;
      const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
      if (o1 * o2 < 0 && o3 * o4 < 0) return true;
    }
  }
  return false;
}

/** Largest distance between two polylines, both ways (Hausdorff), sampled every 0.1 mm. For tests and reports. */
export function deviation(a: Pt[], b: Pt[]): number {
  const one = (p: Pt[], q: Pt[]) => {
    let m = 0;
    for (const x of resample(p, STEP)) {
      let d = Infinity;
      for (let i = 1; i < q.length; i++) d = Math.min(d, ptSegDist(x, q[i - 1], q[i]));
      m = Math.max(m, d);
    }
    return m;
  };
  return Math.max(one(a, b), one(b, a));
}

/** Direction of a polyline at index i, from the chord over +-w samples (clipped to [lo, hi]). */
function chordAngle(P: Pt[], i: number, w: number, lo: number, hi: number): number {
  const a = Math.max(lo, i - w), b = Math.min(hi, i + w);
  return Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]);
}

// ---- fitting ---------------------------------------------------------------------------
/** Greedy arc-spline fit of P (densely sampled, open) starting at angle th0. Each step takes
 *  the longest single arc that stays within tol and leaves with roughly the line's tangent,
 *  or the longest biarc if that is much longer; the last step ends at P[b], with angle thE
 *  if given. The result is tangent-continuous except where a step had to be forced. */
export function fitArcs(P: Pt[], th0: number, thE: number | undefined, tol: number, angTolDeg: number): Seg[] {
  const b = P.length - 1, w = Math.max(1, Math.round(0.5 / STEP));
  if (b < 1) return [];
  const T = P.map((_, i) => chordAngle(P, i, w, 0, b));
  const angTol = (angTolDeg * Math.PI) / 180, minStep = Math.max(2, Math.round(0.6 / STEP)), tail = Math.round(1.2 / STEP);
  const fits = (ss: Seg[] | null, i: number, j: number): ss is Seg[] => {
    if (!ss) return false;
    for (let m = i + 1; m < j; m++) {
      let d = Infinity;
      for (const s of ss) d = Math.min(d, segDist(s, P[m]));
      if (d > tol) return false;
    }
    return true;
  };
  const search = (ok: (j: number) => boolean, i: number, cap: number): number => {
    let good = Math.min(cap, i + minStep);
    if (good <= i || !ok(good)) return -1;
    let bad = -1;
    for (;;) {
      const next = Math.min(cap, i + 2 * (good - i));
      if (next === good) break;
      if (ok(next)) good = next; else { bad = next; break; }
    }
    while (bad > good + 1) { const mid = (good + bad) >> 1; if (ok(mid)) good = mid; else bad = mid; }
    return good;
  };
  const segs: Seg[] = [];
  let i = 0, th = th0;
  const finish = (p: Pt): Seg[] | null => {
    const a = arcTo(p, th, P[b]);
    return thE !== undefined ? biarc(p, th, P[b], thE) ?? (a ? [a] : null) : a ? [a] : null;
  };
  while (i < b) {
    const p = P[i];
    const last = thE !== undefined ? biarc(p, th, P[b], thE) : (() => { const a = arcTo(p, th, P[b]); return a ? [a] : null; })();
    if (fits(last, i, b)) { segs.push(...last); break; }
    const cap = thE !== undefined ? b - tail : b - 1;
    if (cap < i + minStep) {
      const f = finish(p) ?? [{ x: p[0], y: p[1], th: Math.atan2(P[b][1] - p[1], P[b][0] - p[0]), k: 0, len: Math.hypot(P[b][0] - p[0], P[b][1] - p[1]) }];
      segs.push(...f);
      break;
    }
    const ja = search((j) => { const a = arcTo(p, th, P[j]); return !!a && Math.abs(wrap(endAngle(a) - T[j])) <= angTol && fits([a], i, j); }, i, cap);
    const jb = search((j) => fits(biarc(p, th, P[j], T[j]), i, j), i, cap);
    let step: Seg[] | null = null, j = -1;
    if (ja > i && ja - i >= 0.7 * (jb - i)) { step = [arcTo(p, th, P[ja])!]; j = ja; }
    else if (jb > i) { step = biarc(p, th, P[jb], T[jb]); j = jb; }
    if (!step) {                                  // nothing fits: take a short forced step
      j = Math.min(cap, i + minStep);
      step = biarc(p, th, P[j], T[j]) ?? (() => { const a = arcTo(p, th, P[j]); return a ? [a] : null; })()
        ?? [{ x: p[0], y: p[1], th: Math.atan2(P[j][1] - p[1], P[j][0] - p[0]), k: 0, len: Math.hypot(P[j][0] - p[0], P[j][1] - p[1]) }];
    }
    segs.push(...step);
    i = j; th = endAngle(step[step.length - 1]);
  }
  return straighten(segs);
}

/** Arcs that hardly leave their chord are drawn straight (a turn of at most 1.2 degrees moves to the start). */
function straighten(segs: Seg[]): Seg[] {
  return segs.map((s) => {
    if (s.k === 0 || Math.abs(s.k * s.len) / 2 > STRAIGHT_RAD || s.len < 3) return s;
    const e = segAt(s, s.len);
    return { x: s.x, y: s.y, th: Math.atan2(e[1] - s.y, e[0] - s.x), k: 0, len: Math.hypot(e[0] - s.x, e[1] - s.y) };
  });
}

/** Fold or curve, nothing in between: a run of same-direction arcs that turns 30 to 100
 *  degrees within foldLen, and is much tighter than the line on either side, becomes two
 *  straight legs meeting where the run's end tangents cross, if that point stays close to
 *  the curve. */
export function decisive(segs: Seg[], foldLen: number, minR: number, maxShift: number): Seg[] {
  const out: Seg[] = [];
  let i = 0;
  while (i < segs.length) {
    const s = segs[i];
    if (s.k === 0) { out.push(s); i++; continue; }
    let j = i, len = 0, turn = 0;
    while (j < segs.length && segs[j].k !== 0 && Math.sign(segs[j].k) === Math.sign(s.k)) { len += segs[j].len; turn += segs[j].k * segs[j].len; j++; }
    // a corner the smoothing rounded: much tighter than the line either side of it (a round
    // hump, whose neighbours are as tight as it is, stays a curve)
    const at = Math.abs(turn), runR = len / Math.max(at, 1e-9);
    const straighter = (n: Seg | undefined) => !n || n.k === 0 || 1 / Math.abs(n.k) >= 3 * runR;
    const tight = at >= FOLD_TURN && len <= foldLen && runR < minR && straighter(segs[i - 1]) && straighter(segs[j]);
    if (tight && at <= FOLD_MAX) {
      const e = segAt(segs[j - 1], segs[j - 1].len), th1 = s.th + turn;
      // the two legs: from the start along th0, from the end back along th1
      const c0 = Math.cos(s.th), s0 = Math.sin(s.th), c1 = Math.cos(th1), s1 = Math.sin(th1);
      const den = c0 * s1 - s0 * c1, dx = e[0] - s.x, dy = e[1] - s.y;
      const t = (dx * s1 - dy * c1) / den, u = (c0 * dy - s0 * dx) / den;   // apex = start + t*d0 = end - u*d1
      if (Math.abs(den) > 1e-6 && t > 0 && u > 0) {
        const apex: Pt = [s.x + t * c0, s.y + t * s0];
        // how far the apex sits from the curve it replaces
        let shift = Infinity;
        for (let m = i; m < j; m++) for (const q of sampleSegs([segs[m]])) shift = Math.min(shift, Math.hypot(q[0] - apex[0], q[1] - apex[1]));
        if (shift <= maxShift) {
          out.push({ x: s.x, y: s.y, th: s.th, k: 0, len: t }, { x: apex[0], y: apex[1], th: th1, k: 0, len: u });
          i = j; continue;
        }
      }
    }
    for (let m = i; m < j; m++) out.push(segs[m]);
    i = j;
  }
  return out;
}

// ---- small closed shapes ---------------------------------------------------------------
function areaCentroid(p: Pt[]): { a: number; cx: number; cy: number; xx: number; yy: number; xy: number } {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[i + 1], c = x0 * y1 - x1 * y0;
    a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  a /= 2; cx /= 6 * a; cy /= 6 * a;
  let xx = 0, yy = 0, xy = 0;   // central second moments of the area
  for (let i = 0; i + 1 < p.length; i++) {
    const x0 = p[i][0] - cx, y0 = p[i][1] - cy, x1 = p[i + 1][0] - cx, y1 = p[i + 1][1] - cy, c = x0 * y1 - x1 * y0;
    xx += (x0 * x0 + x0 * x1 + x1 * x1) * c; yy += (y0 * y0 + y0 * y1 + y1 * y1) * c; xy += (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0) * c;
  }
  return { a, cx, cy, xx: xx / 12 / a, yy: yy / 12 / a, xy: xy / 24 / a };
}

/** The ellipse with the ring's area, centroid and second moments (a circle if nearly round). */
export function idealEllipse(ring: Pt[]): Pt[] {
  const m = areaCentroid(ring), A = Math.abs(m.a);
  const tr = m.xx + m.yy, det = m.xx * m.yy - m.xy * m.xy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = Math.max(1e-12, tr / 2 - disc);
  let ra = 2 * Math.sqrt(l1), rb = 2 * Math.sqrt(l2);
  const phi = 0.5 * Math.atan2(2 * m.xy, m.xx - m.yy);
  if (rb / ra > 0.9) ra = rb = Math.sqrt(ra * rb);
  const k = Math.sqrt(A / (Math.PI * ra * rb));      // keep the area exactly
  ra *= k; rb *= k;
  const dir = m.a > 0 ? 1 : -1, n = Math.max(24, Math.ceil((2 * Math.PI * ra) / 0.3));
  // start where the ring starts, so the seam stays where it was
  const a0 = Math.atan2(ring[0][1] - m.cy, ring[0][0] - m.cx) - phi;
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + (dir * 2 * Math.PI * i) / n, u = ra * Math.cos(t), v = rb * Math.sin(t);
    out.push([m.cx + u * Math.cos(phi) - v * Math.sin(phi), m.cy + u * Math.sin(phi) + v * Math.cos(phi)]);
  }
  out[n] = [out[0][0], out[0][1]];
  return out;
}

/** Least-squares circle (Kasa). */
function circleFit(p: Pt[]): { x: number; y: number; r: number } | null {
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sz = 0, sxz = 0, syz = 0;
  const n = p.length;
  for (const [x, y] of p) { const z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sz += z; sxz += x * z; syz += y * z; }
  // solve [sxx sxy sx; sxy syy sy; sx sy n] [D E F] = -[sxz syz sz]
  const M = [[sxx, sxy, sx, -sxz], [sxy, syy, sy, -syz], [sx, sy, n, -sz]];
  for (let c = 0; c < 3; c++) {
    let piv = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) return null;
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  const D = M[0][3] / M[0][0], E = M[1][3] / M[1][1], F = M[2][3] / M[2][2];
  const x = -D / 2, y = -E / 2, r2 = x * x + y * y - F;
  return r2 > 0 ? { x, y, r: Math.sqrt(r2) } : null;
}

/** A teardrop: one point (the ring's only corner) and a round end, joined by tangent lines. */
export function idealTeardrop(ring: Pt[], tip: number): Pt[] | null {
  const n = ring.length - 1, C = ring[tip];
  const body = ring.filter((_, i) => { const d = Math.min(Math.abs(i - tip), n - Math.abs(i - tip)); return i < n && d > n * 0.2; });
  const c = circleFit(body);
  if (!c) return null;
  const d = Math.hypot(C[0] - c.x, C[1] - c.y);
  if (d <= c.r * 1.05) return null;
  const phi = Math.atan2(C[1] - c.y, C[0] - c.x), beta = Math.acos(c.r / d);
  const m = areaCentroid(ring), dir = m.a > 0 ? 1 : -1;
  // walking with the ring's own orientation: tip -> tangent point -> round end -> other tangent point -> tip
  const a1 = phi + dir * beta, sweep = 2 * Math.PI - 2 * beta;
  const out: Pt[] = [[C[0], C[1]]];
  const steps = Math.max(12, Math.ceil((sweep * c.r) / 0.3));
  for (let i = 0; i <= steps; i++) { const t = a1 + (dir * sweep * i) / steps; out.push([c.x + c.r * Math.cos(t), c.y + c.r * Math.sin(t)]); }
  out.push([C[0], C[1]]);
  return out;
}

/** A lens or leaf: two arcs through the ring's two corners, each bowed to fit its side. */
export function idealLens(ring: Pt[], c1: number, c2: number): Pt[] | null {
  const n = ring.length - 1;
  if (c2 < c1) [c1, c2] = [c2, c1];
  const A = ring[c1], B = ring[c2], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (L < 0.3) return null;
  const side = (pts: Pt[], from: Pt, to: Pt): Pt[] => {
    // the arc from `from` to `to` whose bulge h (signed, left of from->to) fits the points best
    const fx = (to[0] - from[0]) / L, fy = (to[1] - from[1]) / L;
    const arcPts = (h: number): Pt[] => {
      if (Math.abs(h) < 1e-6) return [from, to];
      const th = Math.atan2(fy, fx) + 2 * Math.atan2(2 * h, L) * -1;
      const s = arcTo(from, th, to);
      return s ? sampleSegs([s]) : [from, to];
    };
    const err = (h: number) => { const a = arcPts(h); let e = 0; for (const p of pts) { let d = Infinity; for (let i = 1; i < a.length; i++) d = Math.min(d, ptSegDist(p, a[i - 1], a[i])); e += d * d; } return e; };
    let lo = -0.45 * L, hi = 0.45 * L;
    for (let it = 0; it < 40; it++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (err(m1) < err(m2)) hi = m2; else lo = m1; }
    return arcPts((lo + hi) / 2);
  };
  const s1 = side(ring.slice(c1, c2 + 1), A, B);
  const rest = [...ring.slice(c2, n), ...ring.slice(0, c1 + 1)];
  const s2 = side(rest, B, A);
  return [...s1, ...s2.slice(1)];
}

// ---- one wire --------------------------------------------------------------------------
export interface WireEnds { start?: number; end?: number }       // prescribed direction of travel (radians)

/** The styled form of one wire. `base` is the smoothed line, `raw` the drawn (traced) line.
 *  Open wires keep their end points; `freeStart`/`freeEnd` mark ends that stop in the open.
 *  Returns null if no styled form stays within limit_mm of the drawn line. */
export function styleWire(base: Pt[], raw: Pt[], closed: boolean, st: WireStyle, ends: WireEnds = {}, free: { start?: boolean; end?: boolean } = {}): Pt[] | null {
  if (base.length < 2) return null;
  // a free end is fitted first, so it finishes on one long arc rather than on a leftover
  if (!closed && free.end && !free.start) {
    const r = styleWire([...base].reverse(), raw, false, st, { start: ends.end !== undefined ? ends.end + Math.PI : undefined, end: ends.start !== undefined ? ends.start + Math.PI : undefined }, { start: true });
    return r && r.reverse();
  }
  let P = resample(base, STEP);
  const N = P.length - 1, L = cumLen(P)[N];
  if (L < 1) return null;
  // A short wire may move only a little: in a cluster of tiny cells a full-strength move is a
  // large part of each cell, and the cluster crumples. Full freedom from about 6 mm.
  const limit = Math.min(st.limit_mm, Math.max(0.1, L / 8)), tolMax = Math.min(st.tol_mm, Math.max(0.05, L / 16));

  // corners, on the smoothed line
  const xs = new Float64Array(closed ? N : N + 1), ys = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) { xs[i] = P[i][0]; ys[i] = P[i][1]; }
  let corners = detectCorners(xs, ys, xs.length, closed, STEP, CORNER_DEG).peaks;
  if (!closed) corners = corners.filter((i) => i > 2 && i < N - 2);

  if (closed && L < st.island_mm) {
    // An eye, a pupil, a dot: the ellipse with the same area, centre and spread, if the shape
    // is close to one (relative to its size, so a small triangle stays a triangle). Otherwise
    // a teardrop for one point, a lens for two. Under 8 mm round every bend looks like a
    // corner at the 1 mm scale, so a small shape that is not an ellipse is left as it is.
    const ok = (c: Pt[] | null): c is Pt[] => !!c && c.length > 3 && !selfCrosses(c, true) && within(c, raw, limit) && within(raw, c, limit);
    const ell = idealEllipse(P), size = Math.sqrt(Math.abs(areaCentroid(P).a) / Math.PI), shape = Math.max(0.1, 0.15 * size);
    let cand: Pt[] | null = within(ell, P, shape) && within(P, ell, shape) ? ell : null;
    if (L >= SMALL_RING && corners.length && corners.length <= 2) {
      // a shape with one or two points keeps them, if the pointed ideal fits it at least as well
      const pointed = corners.length === 1 ? idealTeardrop(P, corners[0]) : idealLens(P, corners[0], corners[1]);
      if (pointed && (!cand || deviation(pointed, P) <= deviation(ell, P))) cand = pointed;
    }
    if (ok(cand)) { cand[cand.length - 1] = [cand[0][0], cand[0][1]]; return cand; }
    if (L < SMALL_RING) return null;
  }
  if (closed && !corners.length) {
    // a drawn circle or oval of any size is drawn true, if the true one lies within the fitting
    // tolerance of it (a moon came out lopsided from a chain of arcs)
    const ell = idealEllipse(P);
    if (within(ell, P, tolMax) && within(P, ell, tolMax) && !selfCrosses(ell, true) && within(ell, raw, limit) && within(raw, ell, limit)) {
      ell[ell.length - 1] = [ell[0][0], ell[0][1]];
      return ell;
    }
  }

  // pieces between fixed points
  if (closed && corners.length) {          // start the ring at a corner
    const r = corners[0];
    P = [...P.slice(r, N), ...P.slice(0, r + 1)];
    corners = corners.map((c) => (c - r + N) % N).sort((a, b) => a - b);
  }
  const fixed = closed ? (corners.length ? [...corners, N] : [0, N]) : [0, ...corners, N];
  const wTan = Math.max(1, Math.round(0.8 / STEP)), wFree = Math.round(1.5 / STEP);
  for (const tol of [tolMax, tolMax / 2, tolMax / 4]) {
    const segs: Seg[] = [];
    for (let k = 0; k + 1 < fixed.length; k++) {
      const a = fixed[k], b = fixed[k + 1], piece = P.slice(a, b + 1), n = piece.length - 1;
      if (n < 1) continue;
      let th0 = Math.atan2(piece[Math.min(n, wTan)][1] - piece[0][1], piece[Math.min(n, wTan)][0] - piece[0][0]);
      if (k === 0 && !closed && free.start) th0 = Math.atan2(piece[Math.min(n, wFree)][1] - piece[0][1], piece[Math.min(n, wFree)][0] - piece[0][0]);
      if (k === 0 && !closed && ends.start !== undefined) th0 = ends.start;
      let thE: number | undefined;
      if (!closed && k + 2 === fixed.length && ends.end !== undefined) thE = ends.end;
      if (closed && !corners.length) thE = th0;
      segs.push(...fitArcs(piece, th0, thE, tol, st.ang_tol_deg));
    }
    const out = sampleSegs(decisive(segs, st.fold_len_mm, st.min_radius_mm, limit / 2));
    if (out.length < 2 || cumLen(out)[out.length - 1] < 0.5 * L) continue;
    if (!closed) { out[0] = [base[0][0], base[0][1]]; out[out.length - 1] = [base[base.length - 1][0], base[base.length - 1][1]]; }
    else out[out.length - 1] = [out[0][0], out[0][1]];
    if (!selfCrosses(out, closed) && within(out, raw, limit) && within(raw, out, limit)) return out;
  }
  return null;
}

// ---- junctions -------------------------------------------------------------------------
export function dirFrom(pts: Pt[], fromEnd: boolean, span = 1.0): number {
  const p = fromEnd ? [...pts].reverse() : pts;
  let acc = 0, i = 1;
  for (; i < p.length - 1; i++) { acc += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (acc >= span) break; }
  return Math.atan2(p[i][1] - p[0][1], p[i][0] - p[0][0]);
}

/** A butting end turned toward square to a through line at angle `axis`, by at most square_deg.
 *  `ang` points away from the junction. A shallow end (a tangent Y) is returned as it is. */
export function squareEnd(ang: number, axis: number, st: WireStyle): number {
  const rel = wrap(ang - axis), off = Math.abs(Math.abs(rel) - Math.PI / 2), sq = (st.square_deg * Math.PI) / 180;
  if (Math.PI / 2 - off < (BUTT_MIN_DEG * Math.PI) / 180) return ang;
  const diff = wrap(axis + (Math.sign(rel) * Math.PI) / 2 - ang);
  return ang + Math.max(-sq, Math.min(sq, diff));
}

/** Tangents at wall ends. At each junction the two ends that come closest to running straight
 *  through it share one tangent; every other end (and an end on the window frame) is turned
 *  toward square to that line, by at most square_deg, unless it leaves at a shallow angle (a
 *  tangent Y, left as drawn). Positions never move. Returns directions of travel. */
export function junctionTangents(walls: { pts: Pt[]; closed: boolean }[], win: [number, number], st: WireStyle): WireEnds[] {
  const out: WireEnds[] = walls.map(() => ({}));
  const nodes = new Map<string, { w: number; end: boolean; ang: number }[]>();
  const key = (p: Pt) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;
  walls.forEach((wl, i) => {
    if (wl.closed || wl.pts.length < 2) return;
    for (const end of [false, true]) {
      const p = end ? wl.pts[wl.pts.length - 1] : wl.pts[0], k = key(p);
      const l = nodes.get(k) ?? []; l.push({ w: i, end, ang: dirFrom(wl.pts, end) }); nodes.set(k, l);
    }
  });
  const rad = Math.PI / 180;
  const set = (e: { w: number; end: boolean }, outward: number) => { if (e.end) out[e.w].end = outward + Math.PI; else out[e.w].start = outward; };
  for (const [k, E] of nodes) {
    const [kx, ky] = k.split(",").map((v) => Number(v) / 1e4), eps = 1e-3;
    let axis: number | undefined;
    // the window frame runs straight through any wall end on it
    if (kx < eps || ky < eps || kx > win[0] - eps || ky > win[1] - eps) axis = kx < eps || kx > win[0] - eps ? Math.PI / 2 : 0;
    const used = new Set<number>();
    if (E.length >= 2) {
      let bi = -1, bj = -1, best = Infinity;
      for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
        const d = Math.abs(wrap(E[i].ang - (E[j].ang + Math.PI)));
        if (d < best) { best = d; bi = i; bj = j; }
      }
      if (best < (E.length === 2 ? CORNER_DEG : THROUGH_DEG) * rad && axis === undefined) {
        const dsg = wrap(E[bi].ang - (E[bj].ang + Math.PI)), a = E[bi].ang - dsg / 2;
        set(E[bi], a); set(E[bj], a + Math.PI); used.add(bi); used.add(bj); axis = a;
      }
    }
    if (axis === undefined) continue;
    E.forEach((e, i) => {
      if (used.has(i)) return;
      const a = squareEnd(e.ang, axis!, st);
      if (a !== e.ang) set(e, a);
    });
  }
  return out;
}
