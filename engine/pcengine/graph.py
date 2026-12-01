"""Reading a design graph: which walls are wire and which cells exist at a detail level.

This is the same rule the web editor applies (web/src/core/graph.ts). Keep them in step.
"""


def wire_walls(design, level, overrides=None):
    """Walls that are wire. overrides: {wall_id: True (force wire) | False (force off)}."""
    ov = overrides or {}
    return [w for w in design["walls"] if ov.get(w["id"], w["level"] > level)]


def cell_groups(design, level, overrides=None):
    """Map base cell id -> group id; cells joined across every non-wire wall."""
    rep = {c["id"]: c["id"] for c in design["cells"]}

    def find(i):
        while rep[i] != i:
            rep[i] = rep[rep[i]]
            i = rep[i]
        return i
    wires = {w["id"] for w in wire_walls(design, level, overrides)}
    for w in design["walls"]:
        if w["id"] not in wires:
            rep[find(w["b"])] = find(w["a"])
    return {i: find(i) for i in rep}


def level_for_cells(design, n_cells):
    """Smallest wall level at which no more than `n_cells` cells remain."""
    for lv in [0.0] + sorted({w["level"] for w in design["walls"]}):
        if len(set(cell_groups(design, lv).values())) <= n_cells:
            return lv
    return design["max_level"]
