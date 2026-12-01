"""python -m pcengine interpret IMAGE -o design.json [--layout art] [--preview out.png]"""
import argparse
import json
import sys

import cv2
import numpy as np

from .graph import cell_groups, wire_walls
from .interpret import InterpretOptions, interpret
from .layout import LAYOUTS


def render_preview(design, level=None, scale=14):
    """Filled cells + wires at a detail level, as a BGR image (for eyeballing and tests)."""
    import base64
    lm = design["label_map"]
    lab = cv2.imdecode(np.frombuffer(base64.b64decode(lm["png_base64"]), np.uint8), cv2.IMREAD_GRAYSCALE)
    level = design["default_level"] if level is None else level
    groups = cell_groups(design, level)
    find = groups.get
    wires = wire_walls(design, level)
    acc = {}
    for c in design["cells"]:
        rgb = np.array([int(c["color"][i:i + 2], 16) for i in (1, 3, 5)], float)
        s = acc.setdefault(find(c["id"]), [np.zeros(3), 0.0])
        s[0] += rgb * c["area_mm2"]; s[1] += c["area_mm2"]
    lut = np.zeros((256, 3), np.uint8)
    for c in design["cells"]:
        s = acc[find(c["id"])]
        lut[c["id"]] = (s[0] / s[1])[::-1]
    W, H = (round(v * scale) for v in design["window_mm"])
    img = cv2.resize(lut[lab], (W, H), interpolation=cv2.INTER_NEAREST)
    for w in wires:
        pts = (np.array(w["points"]) * scale).round().astype(np.int32)
        cv2.polylines(img, [pts], False, (40, 40, 40) if design.get("kind") == "outline" else (40, 150, 190), max(2, round(0.28 * scale)), cv2.LINE_AA)
    return img, len(wires), len(acc)


def main(argv=None):
    ap = argparse.ArgumentParser(prog="pcengine")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("interpret", help="artwork -> design graph JSON")
    p.add_argument("image")
    p.add_argument("-o", "--out", default="design.json")
    p.add_argument("--mode", default="outline", choices=["outline", "colour"])
    p.add_argument("--layout", default="classic", choices=sorted(LAYOUTS))
    p.add_argument("--art-box", help="x0,y0,x1,y1 as fractions of the picture")
    p.add_argument("--max-cells", type=int, default=60)
    p.add_argument("--preview", help="write a filled preview PNG at the default detail")
    a = ap.parse_args(argv)
    img = cv2.imread(a.image, cv2.IMREAD_COLOR)
    if img is None:
        sys.exit("cannot read image: %s" % a.image)
    box = tuple(float(v) for v in a.art_box.split(",")) if a.art_box else None
    d = interpret(img, InterpretOptions(mode=a.mode, layout=a.layout, art_box=box, max_cells=a.max_cells))
    with open(a.out, "w") as f:
        json.dump(d, f, separators=(",", ":"))
    print("%d base cells, %d walls -> %s" % (len(d["cells"]), len(d["walls"]), a.out))
    for w in d["warnings"]:
        print("warning: " + w["message"])
    if a.preview:
        im, nw, nc = render_preview(d)
        cv2.imwrite(a.preview, im)
        print("preview at default detail: %d wires, %d cells -> %s" % (nw, nc, a.preview))


if __name__ == "__main__":
    main()
