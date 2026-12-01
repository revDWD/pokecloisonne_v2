// detail_formers.scad -- UNTESTED AND NEVER RENDERED (written without running OpenSCAD).
// Loop formers: one numbered peg per small closed loop (an eye, a cell, a ring). Wrap the flat
// wire round the peg, standing on edge on the plate, close the joint, slide the finished loop
// off the top, then drop it into its groove in the wire-set jig (or place it with tweezers).
// Same idea as frame_mandrels.scad, but small and many per plate.
//
// ASSUMPTIONS (all unverified until printed):
//  * peg outline = the loop's centre line moved INWARD by wire_t/2 (+ peg_clear), as the frame
//    mandrels do, so the wire's inner face lies on the peg.
//  * peg_clear = 0: no springback allowance. Aluminium springs open a little; if bench loops come
//    out too big, make peg_clear slightly positive (peg gets smaller). Unknown, measure.
//  * pegs narrower than peg_min_w are NOT dependable prints at a 0.4 mm nozzle; a warning is echoed.
//  * no draft or chamfer on the pegs: the wire is only 1 mm tall and slides off straight up.
//    (A draft on an arbitrary outline needs scale about each peg's centre; left out to stay simple.)
//  * text() uses the default font, as transfer_coupon.scad and glue_spreader.scad do.
// Prints flat, plate down, no supports.
include <config.scad>
include <pattern_data.scad>

// detail_loops comes from pattern_data.scad: [[id, [[x,y],...]], ...], centre-line closed polylines
// in card mm, front view (first point repeated at the end). Older pattern files do not define it;
// OpenSCAD then prints an "unknown variable" warning and we fall back to [].
detail_loops_in = is_undef(detail_loops) ? [] : detail_loops;

auto_from_wires = false;  // true AND detail_loops empty: take every closed wire in `wires` whose
auto_max_extent = 12;     // longer bounding side is <= this many mm (bench coupon from the demo pattern)

former_select = -1;       // -1 = all on one plate (a row), else index into the loop list
peg_h        = wire_h + 0.5;  // peg height above the plate
peg_clear    = 0;         // extra inward shrink of the peg (springback allowance), mm
peg_r        = 0.25;      // round convex peg corners to this radius (hand-bent corners are not sharp)
peg_min_w    = 1.0;       // narrowest printable peg; below this a warning is echoed
plate_t      = 1.6;
margin       = 6;         // free plate round each peg: room for fingers and tweezers
label_gap    = 6;         // strip under the pegs for the engraved number
label_size   = 3;
plate_gap    = 2;         // extra gap between neighbouring loops' areas

function _auto() = [for (i = [0 : len(wires) - 1])
        let(bb = _bbox(wires[i]))
        if (_closed(wires[i]) && max(bb[2] - bb[0], bb[3] - bb[1]) <= auto_max_extent) [i + 1, wires[i]]];
loops = (len(detail_loops_in) == 0 && auto_from_wires) ? _auto() : detail_loops_in;

check_pattern();
assert(len(loops) > 0, "no detail loops: detail_loops is empty (set auto_from_wires = true for a demo)");

// loop i: points without the repeated last point, shifted so its bounding box starts at (0,0)
function pts(i) = let(p = loops[i][1], n = len(p) - (norm(p[0] - p[len(p) - 1]) < 1e-6 ? 1 : 0))
                  [for (k = [0 : n - 1]) p[k]];
function bb(i)  = _bbox(pts(i));
function bw(i)  = bb(i)[2] - bb(i)[0];
function bh(i)  = bb(i)[3] - bb(i)[1];
function loc(i) = [for (q = pts(i)) [q[0] - bb(i)[0], q[1] - bb(i)[1]]];
function cell_w(i) = bw(i) + 2 * margin;
function cell_x(i) = i <= 0 ? 0 : cell_x(i - 1) + cell_w(i - 1) + plate_gap;
tallest = max([for (i = [0 : len(loops) - 1]) bh(i)]);
cell_h  = tallest + 2 * margin + label_gap;

module peg_2d(i) {
    offset(r = peg_r, $fn = 24) offset(delta = -peg_r)       // round convex corners
        offset(delta = -(wire_t / 2 + peg_clear)) polygon(loc(i));   // centre line -> inside face
}

module one_former(i) {        // plate cell with its peg; origin = cell lower-left
    translate([margin, margin + label_gap]) linear_extrude(peg_h + plate_t) peg_2d(i);
}

module former_plate() {
    sel = former_select >= 0 ? [former_select] : [for (i = [0 : len(loops) - 1]) i];
    x0 = cell_x(sel[0]);
    plate_w = cell_x(sel[len(sel) - 1]) + cell_w(sel[len(sel) - 1]) - x0;
    assert(plate_w <= bed_w && cell_h <= bed_h, "the formers do not fit the bed: use former_select = 0, 1, 2 ...");
    difference() {
        union() {
            chamfered_slab(plate_t, bed_chamfer, 0) rounded_rect_2d(plate_w, cell_h, 3);
            for (i = sel) translate([cell_x(i) - x0, 0, 0]) one_former(i);   // pegs start at plate bottom (overlap is fine)
        }
        // engraved number = the loop id (same id as the cut list and numbered pattern)
        for (i = sel) translate([cell_x(i) - x0 + cell_w(i) / 2, label_gap / 2 + 0.5, plate_t - engrave_d])
            linear_extrude(engrave_d + 1)
                text(str(loops[i][0]), size = label_size, halign = "center", valign = "center");
    }
}

former_plate();

for (i = [0 : len(loops) - 1]) {
    pw = min(bw(i), bh(i)) - wire_t - 2 * peg_clear;
    echo(str("detail loop ", loops[i][0], ": centre-line ", bw(i), " x ", bh(i), " mm, narrowest peg about ", pw,
             " mm; finished loop OUTSIDE about ", bw(i) + wire_t, " x ", bh(i) + wire_t, " mm"));
    if (pw < peg_min_w)
        echo(str("WARNING loop ", loops[i][0], ": peg under ", peg_min_w, " mm wide will not print dependably; use a pin or drill shank"));
}
