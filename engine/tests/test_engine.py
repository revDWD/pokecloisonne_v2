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
    inner = {(a, b): p for a, b, p, _ in got if a != 0}
    assert set(inner) == {(1, 2), (1, 3), (2, 3)}           # one arc per neighbouring pair
    ends = [tuple(p[i]) for p in inner.values() for i in (0, -1)]
    assert ends.count((4.0, 3.0)) == 3                      # the three walls meet in one junction
    assert sum(len(p) - 1 for a, b, p, _ in got if a == 0) == 2 * (6 + 8)   # border fully traced


def test_island_is_one_closed_arc_and_survives_simplify():
    lab = np.ones((20, 20), np.int32); lab[5:15, 5:15] = 2
    (a, b, p, island), = [x for x in arcs.trace_arcs(lab) if x[0] != 0]
    assert (a, b) == (1, 2) and island and np.allclose(p[0], p[-1])
    for tol in (0.5, 50):
        s = arcs.simplify(p, tol)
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
    d = interpret(img, InterpretOptions(mode="colour", layout="art"))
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


def test_low_resolution_warns():
    img, _ = blob_creature(w=160, h=122)
    d = interpret(img, InterpretOptions(mode="colour", layout="art"))
    assert d["warnings"] and d["warnings"][0]["code"] == "low_resolution"


def test_loops_through_a_junction_stay_attached():
    # two squares touching only at a corner: both outlines pass through the 4-way node (10, 10)
    lab = np.ones((20, 20), np.int32); lab[5:10, 5:10] = 2; lab[10:15, 10:15] = 3
    got = [x for x in arcs.trace_arcs(lab) if x[0] != 0]
    assert len(got) == 2
    for a, b, p, island in got:
        assert not island
        s = arcs.chaikin(arcs.simplify(p, 0.3), 2, island)
        assert tuple(s[0]) == tuple(s[-1]) == (10.0, 10.0)


def test_forbidden_boundary_merges_last():
    lab = np.zeros((10, 30), np.int32); lab[:, :10] = 1; lab[:, 10:20] = 2; lab[:, 20:] = 3
    col = np.zeros((10, 30, 3)); col[:, :10, 0] = 50; col[:, 10:20, 0] = 52; col[:, 20:, 0] = 90
    t = build_merge_tree(lab, col, forbid={frozenset((1, 2))})
    assert {t.merges[0][0], t.merges[0][1]} == {2, 3}


def test_default_level_when_few_cells():
    img, _ = blob_creature()
    d = interpret(img, InterpretOptions(mode="colour", layout="art", max_cells=8))
    if len(d["cells"]) <= 20:
        assert d["default_level"] == 0.0
        assert len(set(cell_groups(d, 0.0).values())) == len(d["cells"])


def test_api_accepts_art_and_rejects_bad_input():
    from fastapi.testclient import TestClient
    from pcengine.api import app
    c = TestClient(app)
    ok, png = cv2.imencode(".png", blob_creature()[0])
    r = c.post("/api/interpret", files={"image": ("a.png", png.tobytes(), "image/png")}, data={"layout": "art", "mode": "colour"})
    assert r.status_code == 200 and r.json()["source"]["art_box"] == [0, 0, 1, 1]
    assert c.post("/api/interpret", files={"image": ("a.png", b"junk", "image/png")}).status_code == 422
    ok, bomb = cv2.imencode(".png", np.zeros((7000, 7000), np.uint8))
    assert c.post("/api/interpret", files={"image": ("b.png", bomb.tobytes(), "image/png")}).status_code == 413
    ok, grey = cv2.imencode(".png", blob_creature()[0][:, :, 0])
    assert c.post("/api/interpret", files={"image": ("g.png", grey.tobytes(), "image/png")}, data={"layout": "art", "mode": "colour"}).status_code == 200


def test_outline_cells_are_the_enclosed_areas():
    from make_art import blob_outline
    d = interpret(blob_outline(), InterpretOptions(layout="art"))          # outline is the default mode
    assert d["kind"] == "outline" and not d["warnings"]
    areas = sorted(c["area_mm2"] for c in d["cells"])
    assert len(areas) == 6                                                  # background, body, belly, wing, two eyes
    assert 6 < areas[0] < 10 and 6 < areas[1] < 10                          # eyes: about 8 mm2 each
    free = [w for w in d["walls"] if w["free"]]
    assert len(free) >= 1 and all(w["a"] == w["b"] for w in free)           # the nose line encloses nothing
    # the default keeps every cell that is big enough to fill, eyes included
    assert len(set(cell_groups(d, d["default_level"]).values())) == 6
    # past the eye size the eyes are absorbed into the body, not into the background
    g = cell_groups(d, 3.0)
    assert len(set(g.values())) == 4
    by_area = sorted(d["cells"], key=lambda c: c["area_mm2"])
    body = max(d["cells"], key=lambda c: (c["area_mm2"] < 400, c["area_mm2"]))
    assert g[by_area[0]["id"]] == g[by_area[1]["id"]] == g[body["id"]]


def test_outline_rejects_blank_and_warns_on_photos():
    blank = np.full((200, 300, 3), 255, np.uint8)
    d = interpret(blank, InterpretOptions(layout="art"))
    assert len(d["cells"]) == 1 and not [w for w in d["walls"] if not w["free"]]
    d = interpret(blob_creature()[0], InterpretOptions(layout="art"))
    assert any(w["code"] == "not_an_outline" for w in d["warnings"])
