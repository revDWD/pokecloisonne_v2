import { cellGroups, groupInfo, History, isWire, levelStops, replay, stats, validate, type Design, type Op } from "./core/graph";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SVG = "http://www.w3.org/2000/svg";
type View = "filled" | "wires" | "original";

let design: Design | null = null;
let labels: Uint8ClampedArray | null = null;     // one label per pixel of the label map
let original: ImageBitmap | null = null;         // the uploaded picture, if we have it
let stops: number[] = [];
let view: View = "filled";
const history = new History();

const status = (t: string) => { $("status").textContent = t; };

// ---- step 2: the user marks the illustration -------------------------------------
let pending: File | null = null;
let box: [number, number, number, number] = [0, 0, 1, 1];      // fractions of the picture

function drawCrop() {
  const c = $<HTMLCanvasElement>("cropcanvas");
  const g = c.getContext("2d")!;
  g.drawImage(original!, 0, 0, c.width, c.height);
  const [x0, y0, x1, y1] = box.map((v, i) => v * (i % 2 ? c.height : c.width));
  g.fillStyle = "rgba(0,0,0,.45)";
  g.beginPath(); g.rect(0, 0, c.width, c.height); g.rect(x0, y0, x1 - x0, y1 - y0); g.fill("evenodd");
  g.strokeStyle = "#e3b341"; g.lineWidth = Math.max(2, c.width / 300); g.strokeRect(x0, y0, x1 - x0, y1 - y0);
}

async function chooseFile(file: File) {
  try { original = await createImageBitmap(file); } catch { status("That file is not a picture this browser can read."); return; }
  pending = file;
  const c = $<HTMLCanvasElement>("cropcanvas");
  const s = Math.min(1, 1200 / original.width);
  c.width = Math.round(original.width * s); c.height = Math.round(original.height * s);
  box = [0, 0, 1, 1];
  $("editor").hidden = true; $("crop").hidden = false;
  status("");
  drawCrop();
}

{
  const c = $<HTMLCanvasElement>("cropcanvas");
  let start: [number, number] | null = null;
  const at = (e: PointerEvent): [number, number] => {
    const r = c.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  c.addEventListener("pointerdown", (e) => { start = at(e); c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    if (!start) return;
    const p = at(e);
    box = [Math.min(start[0], p[0]), Math.min(start[1], p[1]), Math.max(start[0], p[0]), Math.max(start[1], p[1])];
    drawCrop();
  });
  c.addEventListener("pointerup", () => {
    start = null;
    if (box[2] - box[0] < 0.03 || box[3] - box[1] < 0.03) { box = [0, 0, 1, 1]; drawCrop(); }   // a stray tap
  });
}

async function interpretFile(file: File) {
  status("Reading the drawing…");
  const body = new FormData();
  body.append("image", file);
  body.append("mode", $<HTMLSelectElement>("mode").value);
  body.append("layout", "art");
  body.append("art_box", box.map((v) => v.toFixed(5)).join(","));
  try {
    const r = await fetch("/api/interpret", { method: "POST", body });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.detail ?? `engine answered ${r.status}`);
    await load(await r.json(), []);
    $("crop").hidden = true;
    status("");
  } catch (e) {
    status(`Could not make a pattern from that picture: ${(e as Error).message}. Is the engine running?`);
  }
}

async function load(d: Design, ops: Op[]) {
  validate(d, ops);
  design = d;
  history.reset(ops);
  const img = new Image();
  img.src = "data:image/png;base64," + d.label_map.png_base64;
  await img.decode();
  const c = new OffscreenCanvas(d.label_map.width, d.label_map.height);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const rgba = g.getImageData(0, 0, c.width, c.height).data;
  labels = new Uint8ClampedArray(c.width * c.height);
  for (let i = 0; i < labels.length; i++) labels[i] = rgba[i * 4];
  stops = levelStops(d);
  const slider = $<HTMLInputElement>("detail");
  slider.max = String(stops.length - 1);
  buildWalls();
  $("editor").hidden = false;
  $("warnings").replaceChildren(...d.warnings.map((w) => Object.assign(document.createElement("li"), { textContent: w.message })));
  render();
}

function buildWalls() {
  const d = design!;
  const svg = $("walls") as unknown as SVGSVGElement;
  svg.setAttribute("viewBox", `0 0 ${d.window_mm[0]} ${d.window_mm[1]}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.replaceChildren();
  for (const w of d.walls) {
    const pts = w.points.map((p) => p.join(",")).join(" ");
    for (const cls of ["hit", "wall"]) {
      const el = document.createElementNS(SVG, "polyline");
      el.setAttribute("points", pts);
      el.setAttribute("class", cls);
      el.dataset.wall = w.id;
      if (cls === "hit") {
        el.setAttribute("tabindex", "0");
        el.setAttribute("role", "button");
        el.addEventListener("click", () => toggle(w.id));
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(w.id); } });
      }
      svg.append(el);
    }
  }
}

function toggle(id: string) {
  const d = design!;
  const s = replay(d, history.ops);
  const w = d.walls.find((x) => x.id === id)!;
  const want = !isWire(w, s);
  // tapping back to what the slider would give removes the pin instead of stacking another
  history.push(s.overrides.has(id) && want === w.level > s.level ? { op: "reset_wall", wall: id } : { op: "set_wall", wall: id, wire: want });
  render();
}

function render() {
  const d = design!;
  const s = replay(d, history.ops);
  const groups = cellGroups(d, s);
  const info = groupInfo(d, groups);
  const st = stats(d, s);

  // fills: recolour the label map by cell group (a wall that is off joins its two cells)
  const { width, height } = d.label_map;
  const canvas = $<HTMLCanvasElement>("fill");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (view === "original" && original) {
    const [fx0, fy0, fx1, fy1] = d.source.art_box;      // fractions: the engine may have downscaled the upload
    const W = original.width, H = original.height;
    ctx.drawImage(original, fx0 * W, fy0 * H, (fx1 - fx0) * W, (fy1 - fy0) * H, 0, 0, width, height);
  } else {
    const lut = new Uint8ClampedArray(256 * 3).fill(view === "wires" ? 245 : 128);
    if (view !== "wires") for (const c of d.cells) lut.set(info.get(groups.get(c.id)!)!.rgb, c.id * 3);
    const out = ctx.createImageData(width, height);
    for (let i = 0, L = labels!; i < L.length; i++) {
      const k = L[i] * 3;
      out.data[i * 4] = lut[k]; out.data[i * 4 + 1] = lut[k + 1]; out.data[i * 4 + 2] = lut[k + 2]; out.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
  }

  const flagged = new Set([...st.short_wires, ...st.dangling]);
  const byId = new Map(d.walls.map((w) => [w.id, w]));
  for (const el of $("walls").children as HTMLCollectionOf<SVGElement>) {
    const id = el.dataset.wall!;
    const wire = isWire(byId.get(id)!, s);
    if (el.classList.contains("hit")) {
      el.classList.toggle("g", !wire);
      el.setAttribute("aria-label", `${id}: ${wire ? "wire, press to remove" : "suggested line, press to make it a wire"}`);
    } else {
      el.setAttribute("class", `wall ${wire ? "wire" : "ghost"}${s.overrides.has(id) ? " pinned" : ""}${wire && flagged.has(id) ? " flag" : ""}`);
    }
  }
  $("walls").classList.toggle("noghosts", !$<HTMLInputElement>("ghosts").checked);

  // slider position = number of stops below the current level, mirrored so right = more detail
  const idx = stops.findIndex((v) => v >= s.level);
  $<HTMLInputElement>("detail").value = String(stops.length - 1 - (idx < 0 ? stops.length - 1 : idx));
  $("stats").innerHTML =
    `<dt>Wires</dt><dd>${st.wires}</dd><dt>Wire length</dt><dd>${st.wire_mm.toFixed(0)} mm</dd>` +
    `<dt>Cells</dt><dd>${st.cells}</dd><dt>Free strokes</dt><dd>${st.free}</dd><dt>Your changes</dt><dd>${s.overrides.size}</dd>`;
  const issues: string[] = [];
  if (st.small_cells.length) issues.push(`${st.small_cells.length} cell(s) under 3 mm² may be too small to fill`);
  if (st.short_wires.length) issues.push(`${st.short_count} wire(s) under 5 mm need tweezers (red)`);
  if (st.dangling.length) issues.push(`${st.dangling.length} wire(s) separate nothing (red): the cells on both sides are joined elsewhere`);
  $("issues").replaceChildren(...issues.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
  $<HTMLButtonElement>("undo").disabled = !history.canUndo;
  $<HTMLButtonElement>("redo").disabled = !history.canRedo;
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view));
}

$<HTMLInputElement>("file").addEventListener("change", (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (f) void chooseFile(f);
});
$("analyse").addEventListener("click", () => { if (pending) void interpretFile(pending); });
$("whole").addEventListener("click", () => { box = [0, 0, 1, 1]; drawCrop(); });
$("demo").addEventListener("click", async () => {
  original = await createImageBitmap(await (await fetch("/demo/blob_creature.png")).blob());
  await load(await (await fetch("/demo/design.json")).json(), []);
  $("crop").hidden = true;
});
$<HTMLInputElement>("open").addEventListener("change", async (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  try {
    const p = JSON.parse(await f.text());
    if (p.format !== "pokecloisonne-project/0.1") throw new Error("not a PokeCloisonne project file");
    original = null;
    await load(p.design, p.ops);
    $("crop").hidden = true;
    status("Project opened. The original picture is not stored in project files.");
  } catch (err) { status(`Could not open that file: ${(err as Error).message}`); }
});
$<HTMLInputElement>("detail").addEventListener("input", (e) => {
  const i = stops.length - 1 - Number((e.target as HTMLInputElement).value);
  history.push({ op: "set_level", level: stops[i] });
  render();
});
$("ghosts").addEventListener("change", render);
$("undo").addEventListener("click", () => { history.undo(); render(); });
$("redo").addEventListener("click", () => { history.redo(); render(); });
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]"))
  b.addEventListener("click", () => { view = b.dataset.view as View; render(); });
$("save").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ format: "pokecloisonne-project/0.1", design, ops: history.ops })], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "project.pcproj.json" });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || !design) return;
  e.preventDefault();
  if (e.shiftKey) history.redo(); else history.undo();
  render();
});
