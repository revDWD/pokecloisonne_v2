"""Original synthetic test art (no third-party artwork in this repository)."""
import cv2
import numpy as np


def blob_creature(w=640, h=490, noise=6, seed=1):
    """A round body with a belly, two eyes and a wing on a two-tone background.
    Returns (bgr image, dict of ground-truth masks)."""
    rng = np.random.default_rng(seed)
    img = np.zeros((h, w, 3), np.uint8)
    img[:] = (150, 90, 60)
    img[h // 2:] = (70, 130, 60)
    m = {}

    def shape(name, col, draw):
        k = np.zeros((h, w), np.uint8); draw(k); img[k > 0] = col; m[name] = k > 0
    shape("wing", (190, 120, 40), lambda k: cv2.fillPoly(k, [np.array([[400, 200], [600, 60], [560, 300]])], 1))
    shape("body", (40, 170, 240), lambda k: cv2.ellipse(k, (300, 260), (150, 180), 0, 0, 360, 1, -1))
    shape("belly", (150, 225, 250), lambda k: cv2.ellipse(k, (300, 320), (85, 95), 0, 0, 360, 1, -1))
    shape("eye_l", (30, 30, 30), lambda k: cv2.circle(k, (250, 170), 22, 1, -1))
    shape("eye_r", (30, 30, 30), lambda k: cv2.circle(k, (350, 170), 22, 1, -1))
    inner = m["belly"] | m["eye_l"] | m["eye_r"]
    m["wing"] &= ~(m["body"] | inner)
    m["body"] &= ~inner
    img = np.clip(img.astype(float) + rng.normal(0, noise, img.shape), 0, 255).astype(np.uint8)
    return img, m


if __name__ == "__main__":
    import sys
    cv2.imwrite(sys.argv[1] if len(sys.argv) > 1 else "blob_creature.png", blob_creature()[0])
