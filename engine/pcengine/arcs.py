"""Exact shared boundaries of a label image.

Boundaries are traced on the pixel-corner lattice ("crack edges"), so the wall between
two regions is ONE polyline used by both, and junctions are shared points. Simplifying
an arc with its ends fixed therefore cannot open gaps or make neighbours overlap.
"""
from collections import defaultdict
import numpy as np


def trace_arcs(labels):
    """Return a list of (a, b, points, island) with a < b region ids and points an (N, 2)
    float array of (x, y) lattice coordinates. Label 0 is added as a border outside the image.
    island is True for a closed loop with no junction on it. A loop that starts and ends at
    the same junction is NOT an island: its ends must stay on that junction."""
    lab = np.pad(labels, 1, constant_values=0)
    H, W = lab.shape
    seg = defaultdict(list)       # vertex -> list of (other_vertex, pair)
    # vertical cracks: between (y, x) and (y, x+1); runs from corner (x+1, y) to (x+1, y+1)
    ys, xs = np.nonzero(lab[:, :-1] != lab[:, 1:])
    for y, x in zip(ys.tolist(), xs.tolist()):
        p = _pair(lab[y, x], lab[y, x + 1])
        u, v = (x + 1, y), (x + 1, y + 1)
        seg[u].append((v, p)); seg[v].append((u, p))
    ys, xs = np.nonzero(lab[:-1, :] != lab[1:, :])
    for y, x in zip(ys.tolist(), xs.tolist()):
        p = _pair(lab[y, x], lab[y + 1, x])
        u, v = (x, y + 1), (x + 1, y + 1)
        seg[u].append((v, p)); seg[v].append((u, p))

    def is_node(v):
        e = seg[v]
        return len(e) != 2 or e[0][1] != e[1][1]

    used = set()
    arcs = []

    def walk(start, nxt, pair, island=False):
        pts = [start, nxt]
        used.add(_ek(start, nxt))
        prev, cur = start, nxt
        while not is_node(cur) and cur != start:
            a, b = seg[cur]
            step = a[0] if a[0] != prev else b[0]
            used.add(_ek(cur, step))
            prev, cur = cur, step
            pts.append(cur)
        arcs.append((pair[0], pair[1], np.array(pts, float) - 1.0, island))  # undo the pad

    for v in list(seg):
        if is_node(v):
            for w, pair in seg[v]:
                if _ek(v, w) not in used:
                    walk(v, w, pair)
    for v in list(seg):                      # closed loops with no junction
        for w, pair in seg[v]:
            if _ek(v, w) not in used:
                walk(v, w, pair, island=True)
    return arcs


def _pair(a, b):
    a, b = int(a), int(b)
    return (a, b) if a < b else (b, a)


def _ek(u, v):
    return (u, v) if u < v else (v, u)


def simplify(points, tol):
    """Ramer-Douglas-Peucker with fixed ends. Closed arcs keep their start point and
    the point farthest from it, so a loop never collapses to a line."""
    pts = np.asarray(points, float)
    if len(pts) < 3:
        return pts
    if np.allclose(pts[0], pts[-1]):
        far = int(np.argmax(np.sum((pts - pts[0]) ** 2, 1)))
        if far in (0, len(pts) - 1):
            return pts
        out = np.vstack([simplify(pts[:far + 1], tol)[:-1], simplify(pts[far:], tol)])
        return out if len(out) >= 4 else pts          # never flatten a loop into a line
    keep = np.zeros(len(pts), bool)
    keep[[0, -1]] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        a, d = pts[i], pts[j] - pts[i]
        n = np.hypot(*d)
        seg = pts[i + 1:j] - a
        dist = np.abs(seg[:, 0] * d[1] - seg[:, 1] * d[0]) / n if n > 0 else np.hypot(seg[:, 0], seg[:, 1])
        k = int(np.argmax(dist))
        if dist[k] > tol:
            k += i + 1
            keep[k] = True
            stack += [(i, k), (k, j)]
    return pts[keep]


def chaikin(points, rounds=2, island=False):
    """Corner-cutting smoothing. End points (junctions) are kept unless the arc is an
    island, which is smoothed all the way round."""
    pts = np.asarray(points, float)
    closed = island and len(pts) > 3
    for _ in range(rounds):
        if len(pts) < 3:
            break
        a, b = pts[:-1], pts[1:]
        q, r = 0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b
        mid = np.empty((2 * len(a), 2))
        mid[0::2], mid[1::2] = q, r
        pts = np.vstack([mid, mid[:1]]) if closed else np.vstack([pts[:1], mid, pts[-1:]])
    return pts
