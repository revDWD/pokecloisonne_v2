"""Artwork -> design graph.

    image -> art window -> flatten -> superpixels -> merge tree -> base cells
          -> shared arcs (walls) with the merge level at which each disappears

The result is not one pattern but a family: every wall carries `level`, and a wall is
wire when its level is above the chosen detail threshold. The editor moves the
threshold and overrides single walls; nothing is recomputed on the server for that.
"""
import base64
from dataclasses import dataclass, asdict

import cv2
import numpy as np
from scipy import ndimage as ndi
from skimage import color, measure, segmentation

from . import arcs as arcmod
from .hierarchy import build_merge_tree
from .layout import WINDOW_MM, art_box_px


@dataclass
class InterpretOptions:
    mode: str = "outline"            # "outline" (line drawing, the primary route) or "colour" (experimental)
    layout: str = "classic"          # key of layout.LAYOUTS; "art" = the picture is the illustration
    art_box: tuple = None            # (x0, y0, x1, y1) fractions of the picture; overrides layout
    work_width: int = 640            # px the art window is resampled to
    superpixels: int = 700
    max_cells: int = 60              # base cells = the finest detail the editor can reach
    default_cells: int = 20          # suggested starting detail
    min_cell_mm2: float = 3.0        # ASSUMED physical limit (V1): smaller cells cannot be filled
    smooth_mm: float = 0.4           # label smoothing radius (sigma)
    simplify_mm: float = 0.12


def interpret(image_bgr, options=None):
    """image_bgr: HxWx3 uint8. Returns a JSON-serialisable design graph (see docs/DESIGN_GRAPH.md)."""
    o = options or InterpretOptions()
    if o.mode == "outline":
        from .outline import interpret_outline
        return interpret_outline(image_bgr, o)
    if o.mode != "colour":
        raise ValueError("mode must be outline or colour")
    if (image_bgr is None or image_bgr.ndim != 3 or image_bgr.shape[2] != 3
            or image_bgr.dtype != np.uint8):
        raise ValueError("expected an 8-bit 3-channel colour image")
    H, W = image_bgr.shape[:2]
    x0, y0, x1, y1 = art_box_px(o.layout, W, H, o.art_box)
    src = image_bgr[y0:y1, x0:x1]
    scale = o.work_width / src.shape[1]
    art = cv2.resize(src, (o.work_width, max(8, round(src.shape[0] * scale))),
                     interpolation=cv2.INTER_CUBIC if scale > 1 else cv2.INTER_AREA)
    h, w = art.shape[:2]
    mm = WINDOW_MM[0] / w                        # mm per working pixel; width fills the window
    warnings = []
    src_px_mm = src.shape[1] / WINDOW_MM[0]
    if src_px_mm < 8:
        warnings.append({"code": "low_resolution", "px_per_mm": round(src_px_mm, 1),
                         "message": "The illustration is only %d px wide; shapes will wobble and small "
                                    "features (eyes, claws) are likely lost. 600 px or more is better." % src.shape[1]})

    flat = cv2.bilateralFilter(cv2.pyrMeanShiftFiltering(art, 12, 24), 9, 40, 9)
    rgb = flat[:, :, ::-1]
    lab = color.rgb2lab(rgb)
    sp = segmentation.slic(rgb, n_segments=o.superpixels, compactness=12, start_label=1)
    sp = measure.label(sp, background=0, connectivity=1)

    fine = build_merge_tree(sp, lab).cut_labels(o.max_cells)[sp]
    base = _clean(fine, sigma=o.smooth_mm / mm, min_px=o.min_cell_mm2 / mm ** 2)
    tree = build_merge_tree(base, lab)
    n = int(base.max())

    cells = []
    for r in measure.regionprops(base):
        px = art[base == r.label]
        b, g, rr = np.median(px, axis=0)
        cells.append({"id": int(r.label), "color": "#%02x%02x%02x" % (int(rr), int(g), int(b)),
                      "area_mm2": round(r.area * mm * mm, 2),
                      "centroid": [round(r.centroid[1] * mm, 2), round(r.centroid[0] * mm, 2)]})

    walls = []
    for a, b, pts, island in arcmod.trace_arcs(base):
        if a == 0:
            continue                               # the window frame, not an art wall
        p = arcmod.chaikin(arcmod.simplify(pts, o.simplify_mm / mm), 2, island) * mm
        length = float(np.sum(np.hypot(*np.diff(p, axis=0).T)))
        walls.append({"id": "w%03d" % (len(walls) + 1), "a": a, "b": b,
                      "closed": bool(island), "free": False, "length_mm": round(length, 2),
                      "points": np.round(p, 3).tolist()})
    _assign_levels(walls, tree, n)

    levels = sorted({m[3] for m in tree.merges})
    k = n - o.default_cells - 1                   # merges applied to get down to default_cells
    default_level = tree.merges[min(k, len(tree.merges) - 1)][3] if k >= 0 and tree.merges else 0.0
    ok, png = cv2.imencode(".png", base.astype(np.uint8))
    return {
        "schema": "design-graph/0.2",
        "kind": "colour",
        "window_mm": [round(w * mm, 2), round(h * mm, 2)],
        "source": {"image_px": [W, H], "art_box_px": [x0, y0, x1, y1],
                   "art_box": [round(x0 / W, 5), round(y0 / H, 5), round(x1 / W, 5), round(y1 / H, 5)], "layout": o.layout,
                   "px_per_mm": round(src_px_mm, 2)},
        "options": {k_: (list(v) if isinstance(v, tuple) else v) for k_, v in asdict(o).items()},
        "cells": cells,
        "walls": walls,
        "merges": [{"a": int(a), "b": int(b), "id": int(c), "level": round(float(l), 4)} for a, b, c, l in tree.merges],
        "default_level": round(float(default_level), 4),
        "max_level": round(float(levels[-1]), 4) if levels else 0.0,
        "label_map": {"width": w, "height": h, "mm_per_px": round(mm, 5),
                      "png_base64": base64.b64encode(png.tobytes()).decode("ascii")},
        "warnings": warnings,
    }


def _clean(labels, sigma, min_px):
    """Smooth region shapes (argmax of blurred one-hot labels), absorb regions below the
    minimum area into their nearest neighbour, relabel connected pieces 1..n."""
    ids = np.unique(labels)
    best = np.full(labels.shape, -1.0, np.float32)
    out = np.zeros(labels.shape, np.int32)
    for i in ids:
        f = cv2.GaussianBlur((labels == i).astype(np.float32), (0, 0), max(sigma, 0.5))
        m = f > best
        best[m], out[m] = f[m], i
    for _ in range(40):
        cc = measure.label(out, background=-1, connectivity=1) + 1
        area = np.bincount(cc.ravel())
        small = area[cc] < min_px
        if small.all():
            return np.ones(labels.shape, np.int32)
        if not small.any():
            if cc.max() <= 255:                    # the label map is 8-bit
                return cc.astype(np.int32)
            min_px *= 1.5
            continue
        idx = ndi.distance_transform_edt(small, return_distances=False, return_indices=True)
        out = out[tuple(idx)]
    raise ValueError("could not reduce the picture to 255 cells or fewer")


def _assign_levels(walls, tree, n):
    """level of a wall = merge level at which the cells on its two sides become one."""
    rep = list(range(n + 1))
    leaf = {}

    def find(i):
        while rep[i] != i:
            rep[i] = rep[rep[i]]
            i = rep[i]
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
    for wl in pending:                             # disconnected pieces never merge
        wl["level"] = round(float(tree.merges[-1][3]) if tree.merges else 0.0, 4)
