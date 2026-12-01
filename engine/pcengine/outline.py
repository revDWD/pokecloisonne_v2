"""Outline drawing -> design graph.

The outline artist has already decided which boundaries matter, so nothing is inferred
from colour. Cells are the white areas the ink encloses; walls run down the middle of
the ink between two cells; ink that separates nothing (a mouth line, a whisker) becomes
a free stroke. The detail level is a size: at level L every cell smaller than L*L mm2
has been absorbed into the neighbour it shares the longest border with.
"""
import base64
import colorsys
from dataclasses import asdict

import cv2
import numpy as np
from scipy import ndimage as ndi
from skimage import measure, morphology

from . import arcs as arcmod
from .hierarchy import MergeTree
from .layout import WINDOW_MM, art_box_px


def interpret_outline(image_bgr, o):
    if (image_bgr is None or image_bgr.ndim != 3 or image_bgr.shape[2] != 3 or image_bgr.dtype != np.uint8):
        raise ValueError("expected an 8-bit 3-channel colour image")
    H, W = image_bgr.shape[:2]
    x0, y0, x1, y1 = art_box_px(o.layout, W, H, o.art_box)
    src = image_bgr[y0:y1, x0:x1]
    scale = o.work_width / src.shape[1]
    art = cv2.resize(src, (o.work_width, max(8, round(src.shape[0] * scale))),
                     interpolation=cv2.INTER_CUBIC if scale > 1 else cv2.INTER_AREA)
    h, w = art.shape[:2]
    mm = WINDOW_MM[0] / w
    warnings = []
    src_px_mm = src.shape[1] / WINDOW_MM[0]
    if src_px_mm < 8:
        warnings.append({"code": "low_resolution", "px_per_mm": round(src_px_mm, 1),
                         "message": "The drawing is only %d px wide; lines will wobble and close-set lines "
                                    "run together. 600 px or more is better." % src.shape[1]})

    grey = cv2.GaussianBlur(cv2.cvtColor(art, cv2.COLOR_BGR2GRAY), (0, 0), 1.0)
    thr, _ = cv2.threshold(grey, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    ink = grey < thr
    if ink.mean() > 0.5:                              # light lines on a dark ground
        ink = ~ink
    raw = cv2.cvtColor(art, cv2.COLOR_BGR2GRAY)
    lo, hi = np.percentile(raw, (2, 98))
    mid = float(np.mean((raw > lo + 0.25 * (hi - lo)) & (raw < lo + 0.75 * (hi - lo))))
    sat = float(np.mean(cv2.cvtColor(art, cv2.COLOR_BGR2HSV)[..., 1])) / 255
    if mid > 0.2 or sat > 0.15:
        warnings.append({"code": "not_an_outline", "message": "This looks like colour or shaded artwork, not a "
                         "line drawing. Use a black-and-white outline for a clean pattern."})
    elif not 0.005 < ink.mean() < 0.45:
        warnings.append({"code": "not_an_outline", "message": "This does not look like a line drawing "
                         "(%.0f %% of it is line). Results will be poor." % (100 * ink.mean())})

    # cells: white areas; specks smaller than 0.2 mm2 are part of the line work
    white = measure.label(~ink, connectivity=1)
    area = np.bincount(white.ravel())
    speck = (area < 0.2 / mm ** 2)[white] | ink
    if speck.all():
        raise ValueError("no enclosed areas found in the drawing")
    idx = ndi.distance_transform_edt(speck, return_distances=False, return_indices=True)
    base = measure.label(white[tuple(idx)], background=-1, connectivity=1) + 1
    base = _limit_cells(base, 255)
    n = int(base.max())

    traced = arcmod.trace_arcs(base)
    tree, absorbed_at = _size_tree(base, traced, mm)

    walls = []
    for a, b, pts, island in traced:
        if a == 0:
            continue
        p = arcmod.chaikin(arcmod.simplify(pts, o.simplify_mm / mm), 2, island) * mm
        walls.append(_wall(len(walls), a, b, p, island))
    _levels_from_tree(walls, tree, n)

    # free strokes: ink that is not near any wall
    wall_px = np.zeros((h, w), np.uint8)
    for a, b, pts, _ in traced:
        cv2.polylines(wall_px, [np.round(pts).astype(np.int32)], False, 1, 1)
    stroke = max(2.0, 2 * float(np.median(ndi.distance_transform_edt(ink)[ink])) if ink.any() else 2.0)
    r = int(round(stroke * 1.5)) + 1
    near = cv2.dilate(wall_px, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))) > 0
    for pts in _strokes(morphology.skeletonize(ink & ~near)):
        p = arcmod.chaikin(arcmod.simplify(pts, o.simplify_mm / mm), 2) * mm
        wl = _wall(len(walls), 0, 0, p, False)
        if wl["length_mm"] < 1.0:
            continue
        mid = pts[len(pts) // 2].astype(int)
        cell = int(base[min(h - 1, mid[1]), min(w - 1, mid[0])])
        # a stroke goes when it is shorter than the level, or when its cell does
        wl.update(a=cell, b=cell, free=True, level=round(wl["length_mm"] / 3.0, 4))
        walls.append(wl)

    cells = []
    for rp in measure.regionprops(base):
        hue = (rp.label * 0.618034) % 1.0             # no colour in an outline: tint cells apart
        rgb = colorsys.hls_to_rgb(hue, 0.86, 0.55)
        cells.append({"id": int(rp.label), "color": "#%02x%02x%02x" % tuple(int(255 * v) for v in rgb),
                      "area_mm2": round(rp.area * mm * mm, 2),
                      "centroid": [round(rp.centroid[1] * mm, 2), round(rp.centroid[0] * mm, 2)]})

    default_level = round(float(np.sqrt(o.min_cell_mm2)), 4)   # cells too small to fill start merged
    ok, png = cv2.imencode(".png", base.astype(np.uint8))
    return {
        "schema": "design-graph/0.2",
        "kind": "outline",
        "window_mm": [round(w * mm, 2), round(h * mm, 2)],
        "source": {"image_px": [W, H], "art_box_px": [x0, y0, x1, y1],
                   "art_box": [round(x0 / W, 5), round(y0 / H, 5), round(x1 / W, 5), round(y1 / H, 5)],
                   "layout": o.layout, "px_per_mm": round(src_px_mm, 2)},
        "options": {k: (list(v) if isinstance(v, tuple) else v) for k, v in asdict(o).items()},
        "cells": cells,
        "walls": walls,
        "merges": [{"a": int(a), "b": int(b), "id": int(c), "level": round(float(l), 4)} for a, b, c, l in tree.merges],
        "default_level": default_level,
        "max_level": round(max([wl["level"] for wl in walls] + [default_level]), 4),
        "label_map": {"width": w, "height": h, "mm_per_px": round(mm, 5),
                      "png_base64": base64.b64encode(png.tobytes()).decode("ascii")},
        "warnings": warnings,
    }


def _wall(i, a, b, p, island):
    length = float(np.sum(np.hypot(*np.diff(p, axis=0).T)))
    return {"id": "w%03d" % (i + 1), "a": int(a), "b": int(b), "closed": bool(island), "free": False,
            "length_mm": round(length, 2), "points": np.round(p, 3).tolist()}


def _limit_cells(base, limit):
    """Absorb the smallest cells until at most `limit` remain (the label map is 8-bit)."""
    while base.max() > limit:
        area = np.bincount(base.ravel())
        order = np.argsort(area[1:]) + 1
        drop = np.isin(base, order[:int(base.max()) - limit])
        idx = ndi.distance_transform_edt(drop, return_distances=False, return_indices=True)
        base = measure.label(base[tuple(idx)], background=-1, connectivity=1) + 1
    return base.astype(np.int32)


def _size_tree(base, traced, mm):
    """Merge the smallest cell into the neighbour with the longest shared border, repeatedly.
    level of a merge = sqrt(area of the absorbed cell in mm2), kept non-decreasing."""
    n = int(base.max())
    area = dict(enumerate(np.bincount(base.ravel(), minlength=n + 1).astype(float) * mm * mm))
    area.pop(0, None)
    border = {i: {} for i in area}
    for a, b, pts, _ in traced:
        if a == 0:
            continue
        length = float(np.sum(np.hypot(*np.diff(pts, axis=0).T)))
        border[a][b] = border[a].get(b, 0.0) + length
        border[b][a] = border[b].get(a, 0.0) + length
    tree, nxt, level, absorbed = MergeTree(n), n + 1, 0.0, {}
    while len(area) > 1:
        s = min((i for i in area if border[i]), key=area.get, default=None)
        if s is None:
            break
        t = max(border[s], key=border[s].get)
        level = max(level, float(np.sqrt(area[s])))
        absorbed[s] = level
        new = nxt; nxt += 1
        area[new] = area.pop(s) + area.pop(t)
        nb = {}
        for k in (s, t):
            for m, ln in border.pop(k).items():
                if m not in (s, t):
                    nb[m] = nb.get(m, 0.0) + ln
                    border[m].pop(k, None)
        border[new] = nb
        for m, ln in nb.items():
            border[m][new] = ln
        tree.add(s, t, new, level)
    return tree.finalize(), absorbed


def _levels_from_tree(walls, tree, n):
    rep = list(range(n + 1)); leaf = {}

    def find(i):
        while rep[i] != i:
            rep[i] = rep[rep[i]]; i = rep[i]
        return i
    pending = list(walls)
    for a, b, new, level in tree.merges:
        la, lb = leaf.get(a, a), leaf.get(b, b)
        leaf[new] = la
        rep[find(lb)] = find(la)
        rest = []
        for wl in pending:
            if find(wl["a"]) == find(wl["b"]):
                wl["level"] = round(float(level), 4)
            else:
                rest.append(wl)
        pending = rest
    top = tree.merges[-1][3] if tree.merges else 0.0
    for wl in pending:
        wl["level"] = round(float(top) + 1.0, 4)


def _strokes(skel):
    """Ordered (x, y) pixel paths of a 1 px skeleton; branches become separate paths."""
    todo = {(int(x), int(y)) for y, x in zip(*np.nonzero(skel))}
    out = []

    def nbrs(p):
        return [(p[0] + dx, p[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                if (dx or dy) and (p[0] + dx, p[1] + dy) in todo]
    while todo:
        start = next((p for p in todo if len(nbrs(p)) == 1), next(iter(todo)))
        path = [start]; todo.discard(start)
        while True:
            nb = nbrs(path[-1])
            if not nb:
                break
            nxt = min(nb, key=lambda q: abs(q[0] - path[-1][0]) + abs(q[1] - path[-1][1]))
            path.append(nxt); todo.discard(nxt)
        if len(path) >= 4:
            out.append(np.array(path, float) + 0.5)
    return out
