"""Card layouts: where the illustration window sits on a rectified card.

Fractions of the card (x0, y0, x1, y1), origin top-left. Values are MEASURED BY EYE
on a handful of low-resolution scans and are a starting guess the user confirms in
the UI; they are not authoritative. Add layouts as data, not code.
"""
LAYOUTS = {
    # 1999-2002 Wizards-era Pokemon-style frame (yellow border, art in upper half)
    "classic": (0.105, 0.125, 0.895, 0.535),
    # the picture is already just the illustration
    "art": (0.0, 0.0, 1.0, 1.0),
}

# Physical art window of the cloisonne card, mm (V1: derived window frame 1.861 x 1.428 in)
WINDOW_MM = (47.27, 36.27)


def art_box_px(layout, width, height, art_box=None):
    """Pixel box (x0, y0, x1, y1) of the illustration. `art_box` (fractions) wins."""
    fx0, fy0, fx1, fy1 = art_box if art_box else LAYOUTS[layout]
    box = (round(fx0 * width), round(fy0 * height), round(fx1 * width), round(fy1 * height))
    if box[2] - box[0] < 8 or box[3] - box[1] < 8:
        raise ValueError("art box is smaller than 8 px")
    return box
