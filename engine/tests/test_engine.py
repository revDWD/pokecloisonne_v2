import base64, json, os, sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from make_art import blob_creature
from pcengine import InterpretOptions, interpret
from pcengine import arcs
from pcengine.graph import cell_groups, level_for_cells
from pcengine.hierarchy import build_merge_tree


def test_arcs_are_shared_and_exact():
    lab = np.ones((6, 8), np.int32); lab[:, 4:] = 2; lab[3:, 4:] = 3
    got = arcs.trace_arcs(lab)
    inner = {(a, b): p for a, b, p in got if a != 0}
    assert set(inner) == {(1, 2), (1, 3), (2, 3)}           # one arc per neighbouring pair
    ends = [tuple(p[i]) for p in inner.values() for i in (0, -1)]
    assert ends.count((4.0, 3.0)) == 3                      # the three walls meet in one junction
    assert sum(len(p) - 1 for a, b, p in got if a == 0) == 2 * (6 + 8)   # border fully traced


def test_island_is_one_closed_arc_and_survives_simplify():
    lab = np.ones((20, 20), np.int32); lab[5:15, 5:15] = 2
    (a, b, p), = [x for x in arcs.trace_arcs(lab) if x[0] != 0]
    assert (a, b) == (1, 2) and np.allclose(p[0], p[-1])
    s = arcs.simplify(p, 0.5)
    assert len(s) >= 4 and np.allclose(s[0], s[-1])


def test_merge_tree_merges_similar_colours_first():
    lab = np.zeros((10, 30), np.int32); lab[:, :10] = 1; lab[:, 10:20] = 2; lab[:, 20:] = 3
    col = np.zeros((10, 30, 3)); col[:, :10, 0] = 50; col[:, 10:20, 0] = 52; col[:, 20:, 0] = 90
    t = build_merge_tree(lab, col)
    assert {t.merges[0][0], t.merges[0][1]} == {1, 2}
    assert t.merges[0][3] <= t.merges[1][3]
    cut = t.cut_labels(2)
    assert cut[1] == cut[2] != cut[3]


def _labels(d):
    return cv2.imdecode(np.frombuffer(base64.b64decode(d["label_map"]["png_base64"]), np.uint8), cv2.IMREAD_GRAYSCALE)


def test_interpret_synthetic_creature():
    img, truth = blob_creature()
    d = interpret(img, InterpretOptions(layout="art"))
    json.dumps(d)                                            # serialisable
    lab = _labels(d)
    ids = {c["id"] for c in d["cells"]}
    assert set(np.unique(lab)) == ids and 0 not in ids
    assert abs(d["window_mm"][0] - 47.27) < 0.01
    # every wall separates two existing cells and has a level; levels span the merges
    for w in d["walls"]:
        assert w["a"] in ids and w["b"] in ids and w["a"] != w["b"] and w["level"] > 0
        assert len(w["points"]) >= 2
    # cut to the 7 true regions: every feature, eyes included, is then one cell
    groups = cell_groups(d, level_for_cells(d, 7))
    assert len(set(groups.values())) == 7
    glab = np.vectorize(groups.get)(lab)
    for name, mask in truth.items():
        m = cv2.resize(mask.astype(np.uint8), lab.shape[::-1], interpolation=cv2.INTER_NEAREST) > 0
        best = np.bincount(glab[m]).argmax()
        iou = (m & (glab == best)).sum() / (m | (glab == best)).sum()
        assert iou > 0.8, (name, iou)
    # raising the detail threshold only ever removes wires
    lv = sorted({w["level"] for w in d["walls"]})
    counts = [sum(w["level"] > t for w in d["walls"]) for t in lv]
    assert counts == sorted(counts, reverse=True) and counts[-1] == 0


def test_low_resolution_warns():
    img, _ = blob_creature(w=160, h=122)
    d = interpret(img, InterpretOptions(layout="art"))
    assert d["warnings"] and d["warnings"][0]["code"] == "low_resolution"
