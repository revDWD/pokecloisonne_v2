"""HTTP surface of the engine. Stateless: bytes in, JSON out. Nothing is stored.

    uvicorn pcengine.api:app --port 8000
"""
import io

import cv2
import numpy as np
from PIL import Image
from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from .interpret import InterpretOptions, interpret
from .layout import LAYOUTS

MAX_BYTES = 12 * 1024 * 1024
MAX_PIXELS = 40_000_000
app = FastAPI(title="pcengine", version="0.1.0")


@app.get("/api/health")
def health():
    return {"ok": True, "layouts": sorted(LAYOUTS)}


@app.post("/api/interpret")
def interpret_endpoint(image: UploadFile = File(...), mode: str = Form("outline"), layout: str = Form("classic"),
                             art_box: str = Form(""), max_cells: int = Form(60)):
    data = image.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "image larger than 12 MB")
    if layout not in LAYOUTS:
        raise HTTPException(422, "unknown layout")
    try:                                           # read the header before decoding anything
        w, h = Image.open(io.BytesIO(data)).size
    except Exception:
        raise HTTPException(422, "not a readable image")
    if w * h > MAX_PIXELS:
        raise HTTPException(413, "image has more than 40 megapixels")
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(422, "not a readable image")
    if max(img.shape[:2]) > 4000:
        s = 4000 / max(img.shape[:2])
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    try:
        box = tuple(float(v) for v in art_box.split(",")) if art_box else None
        if box and (len(box) != 4 or not all(0 <= v <= 1 for v in box)):
            raise ValueError("art_box must be four fractions x0,y0,x1,y1")
        return interpret(img, InterpretOptions(mode=mode, layout=layout, art_box=box, max_cells=max(4, min(120, max_cells))))
    except (ValueError, cv2.error) as e:
        raise HTTPException(422, str(e))
