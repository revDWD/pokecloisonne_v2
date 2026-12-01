import { CARD, cardSvg } from "./core/card";
import { cellAt, cellGroups, groupInfo, History, isWire, levelStops, midpoint, wallAt, type Design, type Op, type Pt } from "./core/graph";
import { review, type Review } from "./core/review";
import { derive, deserialize, serialize, type Project } from "./core/session";
import { demoInk } from "./demo";
import { suggestGaps, type Gap } from "./engine/gaps";
import { inkFromRGBA, quality, type Warning } from "./engine/ingest";
import { simplify } from "./engine/arcs";
import { WINDOW_MM } from "./engine/outline";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SVG = "http://www.w3.org/2000/svg";
const WORK: [number, number] = [940, 720];                      // 20 px per mm in the 47 x 36 mm window
const ASPECT = WINDOW_MM[0] / WINDOW_MM[1];
const AUTOSAVE = "pokecloisonne:project/0.3";
type View = "pattern" | "wires" | "card" | "original";
type Tool = "tap" | "draw" | "merge" | "paint";

let project: Project | null = null;
let ingestWarnings: Warning[] = [];
let originalCrop: HTMLCanvasElement | null = null;              // the selection as uploaded; not saved
let view: View = "pattern", tool: Tool = "tap";
let stops: number[] = [];
let mergeFirst: Pt | null = null;
let builtFor: Design | null = null, gaps: Gap[] = [];
let saveTimer = 0;
const history = new History();
const status = (t: string) => { $("status").textContent = t; };
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};

// ---- step 1 and 2: choose a picture, mark the illustration ---------------------------
// the chosen picture as a canvas of known size (an SVG has no reliable pixel size of its own)
let picture: HTMLCanvasElement | null = null, vector = false;
let box: [number, number, number, number] = [0, 0, 1, 1];      // fractions of the picture

function resetBox() {
  const pw = picture!.width, ph = picture!.height;
  let bw = 0.9, bh = (bw * pw) / ASPECT / ph;
  if (bh > 0.9) { bh = 0.9; bw = (bh * ph * ASPECT) / pw; }
  box = [(1 - bw) / 2, (1 - bh) / 2, (1 + bw) / 2, (1 + bh) / 2];
}

function drawCrop() {
  const c = $<HTMLCanvasElement>("cropcanvas"), g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(picture!, 0, 0, c.width, c.height);
  const [x0, y0, x1, y1] = box.map((v, i) => v * (i % 2 ? c.height : c.width));
  g.fillStyle = "rgba(0,0,0,.45)";
  g.beginPath(); g.rect(0, 0, c.width, c.height); g.rect(x0, y0, x1 - x0, y1 - y0); g.fill("evenodd");
  g.strokeStyle = "#e3b341"; g.lineWidth = Math.max(2, c.width / 300); g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  const q = quality((box[2] - box[0]) * picture!.width, vector);
  const out = $("quality");
  out.textContent = q.message; out.className = q.level === "ok" ? "ok" : "bad";
  $<HTMLButtonElement>("analyse").disabled = q.level === "block";
}

async function chooseFile(file: File) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try { await img.decode(); } catch { status("That file is not a picture this browser can read."); return; }
  vector = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  const nw = img.naturalWidth || 1000, nh = img.naturalHeight || 1294;
  const k = vector ? 2400 / nw : Math.min(1, 6000 / Math.max(nw, nh));
  picture = document.createElement("canvas");
  picture.width = Math.round(nw * k); picture.height = Math.round(nh * k);
  const pg = picture.getContext("2d")!;
  pg.fillStyle = "#fff"; pg.fillRect(0, 0, picture.width, picture.height);
  pg.drawImage(img, 0, 0, picture.width, picture.height);
  URL.revokeObjectURL(img.src);
  const pw = picture.width, ph = picture.height;
  const c = $<HTMLCanvasElement>("cropcanvas"), s = Math.min(1, 1200 / pw);
  c.width = Math.round(pw * s); c.height = Math.round(ph * s);
  resetBox();
  $("editor").hidden = true; $("crop").hidden = false;
  status("");
  drawCrop();
  pendingName = file.name.replace(/\.[^.]+$/, "");
}
let pendingName = "project";

{
  const c = $<HTMLCanvasElement>("cropcanvas");
  let start: Pt | null = null;
  const at = (e: PointerEvent): Pt => {
    const r = c.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  c.addEventListener("pointerdown", (e) => { start = at(e); c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    if (!start || !picture) return;
    const p = at(e), pw = picture.width, ph = picture.height;
    // the width follows the pointer; the height follows the art window's shape
    let bw = Math.abs(p[0] - start[0]), bh = (bw * pw) / ASPECT / ph;
    const roomY = p[1] >= start[1] ? 1 - start[1] : start[1];
    if (bh > roomY) { bh = roomY; bw = (bh * ph * ASPECT) / pw; }
    const x0 = p[0] >= start[0] ? start[0] : start[0] - bw, y0 = p[1] >= start[1] ? start[1] : start[1] - bh;
    box = [x0, y0, x0 + bw, y0 + bh];
    drawCrop();
  });
  c.addEventListener("pointercancel", () => { start = null; });
  c.addEventListener("lostpointercapture", () => { start = null; });
  c.addEventListener("pointerup", () => {
    start = null;
    if (box[2] - box[0] < 0.03) { resetBox(); drawCrop(); }          // a stray tap
  });
}

function makePattern() {
  if (!picture) return;
  const pw = picture.width, ph = picture.height;
  const c = document.createElement("canvas");
  [c.width, c.height] = WORK;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = "high";
  g.drawImage(picture, box[0] * pw, box[1] * ph, (box[2] - box[0]) * pw, (box[3] - box[1]) * ph, 0, 0, c.width, c.height);
  const { ink, warnings } = inkFromRGBA(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  const q = quality((box[2] - box[0]) * picture.width, vector);
  ingestWarnings = q.level === "warn" ? [{ code: "low_resolution", message: q.message }, ...warnings] : warnings;
  originalCrop = c;
  open({ format: "pokecloisonne-project/0.3", name: pendingName, ink, ops: [] });
}

function open(p: Project) {
  try {
    derive(p.ink, p.ops);                                          // fails early on an empty drawing
  } catch (e) { status(`Could not make a pattern: ${(e as Error).message}.`); return; }
  project = p;
  history.reset(p.ops);
  mergeFirst = null; builtFor = null;
  $("crop").hidden = true; $("editor").hidden = false;
  status("");
  render();
}

// ---- the editor ----------------------------------------------------------------------
const cssColor = (() => {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, memo = new Map<string, number[]>();
  return (c: string): number[] => {
    let v = memo.get(c);
    if (!v) { g.clearRect(0, 0, 1, 1); g.fillStyle = "#000"; g.fillStyle = c; g.fillRect(0, 0, 1, 1); v = [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)]; memo.set(c, v); }
    return v;
  };
})();

function autosave() {
  clearTimeout(saveTimer);
  if (!project) return;
  try { localStorage.setItem(AUTOSAVE, serialize(project)); }
  catch { status("Autosave is not available in this browser right now; use Save project."); }
}
window.addEventListener("pagehide", autosave);                  // do not lose the last half second of work

function push(o: Op) { history.push(o); render(); }

function mmOf(e: PointerEvent | MouseEvent): Pt {
  const r = $("walls").getBoundingClientRect(), d = builtFor!;
  return [((e.clientX - r.left) / r.width) * d.window_mm[0], ((e.clientY - r.top) / r.height) * d.window_mm[1]];
}

function toggleWall(id: string) {
  const { design, state } = derive(project!.ink, history.ops);
  const w = design.walls.find((x) => x.id === id)!;
  const at = midpoint(w.points), want = !isWire(w, state);
  if (wallAt(design, at)?.id !== id) { status("That line is too close to another to pick; zoom is not built yet."); return; }
  push(state.overrides.has(id) && want === w.level > state.level ? { op: "reset_wall", at } : { op: "set_wall", at, wire: want });
}

function buildWalls(design: Design) {
  const svg = $("walls") as unknown as SVGSVGElement;
  svg.setAttribute("viewBox", `0 0 ${design.window_mm[0]} ${design.window_mm[1]}`);
  svg.setAttribute("preserveAspectRatio", "none");
  const g = el("g", { id: "wallg" });
  for (const w of design.walls) {
    const pts = w.points.map((p) => p[0].toFixed(3) + "," + p[1].toFixed(3)).join(" ");
    const hit = el("polyline", { points: pts, class: "hit", tabindex: 0, role: "button" });
    hit.dataset.wall = w.id;
    hit.addEventListener("click", () => toggleWall(w.id));
    hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleWall(w.id); } });
    const line = el("polyline", { points: pts, class: "wall" });
    line.dataset.wall = w.id;
    g.append(hit, line);
  }
  svg.replaceChildren(g, el("g", { id: "gapg" }), el("g", { id: "markg" }), el("polyline", { id: "draft", class: "draft", points: "" }));
  builtFor = design;
  gaps = suggestGaps(derive(project!.ink, history.ops).ink);
  stops = levelStops(design);
  $<HTMLInputElement>("detail").max = String(stops.length - 1);
}

const SYMBOL: Record<string, string> = { small_cell: "S", narrow_cell: "N", short_wire: "T", dangling: "?", free_wire: "F" };

function render() {
  if (!project) return;
  const { design, state } = derive(project.ink, history.ops);
  if (builtFor !== design) buildWalls(design);
  const groups = cellGroups(design, state), info = groupInfo(design, groups, state), rv: Review = review(design, state);
  const { width, height, labels } = design.label_map;

  // fills: recolour the label map by colour cell
  const canvas = $<HTMLCanvasElement>("fill");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (view === "original" && originalCrop) ctx.drawImage(originalCrop, 0, 0, width, height);
  else {
    const lut = new Uint8ClampedArray((design.cells.length + 1) * 3).fill(250);
    if (view !== "wires" && view !== "original")
      for (const c of design.cells) lut.set(cssColor(info.get(groups.get(c.id)!)!.color), c.id * 3);
    const out = ctx.createImageData(width, height);
    for (let i = 0; i < labels.length; i++) {
      const k = labels[i] * 3;
      out.data[i * 4] = lut[k]; out.data[i * 4 + 1] = lut[k + 1]; out.data[i * 4 + 2] = lut[k + 2]; out.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
  }

  const svg = $("walls");
  const byId = new Map(design.walls.map((w) => [w.id, w]));
  for (const e of $("wallg").children as HTMLCollectionOf<SVGElement>) {
    const id = e.dataset.wall!, w = byId.get(id)!, wire = isWire(w, state);
    if (e.classList.contains("hit")) {
      e.classList.toggle("g", !wire);
      e.setAttribute("aria-label", `${w.free ? "free line" : "line"} ${id}: ${wire ? "wire, press to remove" : "removed, press to make it a wire"}`);
    } else e.setAttribute("class", `wall ${wire ? "wire" : "ghost"}${w.free ? " free" : ""}${state.overrides.has(id) ? " pinned" : ""}${wire && rv.flagged.has(id) ? " flag" : ""}`);
  }
  svg.setAttribute("class", `tool-${tool}${$<HTMLInputElement>("ghosts").checked ? "" : " noghosts"}`);

  // gap suggestions
  const gg = $("gapg");
  gg.replaceChildren();
  gaps.forEach((gp) => {
    const line = el("line", { x1: gp.from[0], y1: gp.from[1], x2: gp.to[0], y2: gp.to[1], class: "gap" });
    const dot = el("circle", { cx: (gp.from[0] + gp.to[0]) / 2, cy: (gp.from[1] + gp.to[1]) / 2, r: 0.7, class: "gapdot", tabindex: 0, role: "button" });
    dot.setAttribute("aria-label", `gap of ${gp.length_mm.toFixed(1)} mm, press to close it`);
    const close = () => push({ op: "add_stroke", points: [gp.from, gp.to] });
    for (const x of [line, dot]) x.addEventListener("click", close);
    dot.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); close(); } });
    const t = el("title", {}); t.textContent = `Gap of ${gp.length_mm.toFixed(1)} mm: click to close it`;
    dot.append(t);
    gg.append(line, dot);
  });
  $("gapbox").hidden = gaps.length === 0;
  $("gapcount").textContent = `${gaps.length} gap${gaps.length === 1 ? "" : "s"} found (green)`;

  // problems, on the canvas and in the list
  const mg = $("markg"), list: HTMLElement[] = [];
  mg.replaceChildren();
  if (mergeFirst) mg.append(el("circle", { cx: mergeFirst[0], cy: mergeFirst[1], r: 0.9, class: "mark pick" }));
  rv.issues.forEach((is) => {
    const li = Object.assign(document.createElement("li"), { textContent: is.message });
    if (is.kind === "free_wire") li.className = "info";
    if (is.kind === "small_cell" || is.kind === "narrow_cell" || is.kind === "free_wire") {
      const c = el("circle", { cx: is.at[0], cy: is.at[1], r: 1.1, class: "mark" });
      const t = el("title", {}); t.textContent = is.message;
      c.append(t);
      const tx = el("text", { x: is.at[0], y: is.at[1], class: "marktext" }); tx.textContent = SYMBOL[is.kind];
      mg.append(c, tx);
    }
    li.addEventListener("click", () => { mg.append(el("circle", { cx: is.at[0], cy: is.at[1], r: 2.2, class: "mark pick", opacity: 0.5 })); });
    list.push(li);
  });
  const grouped = list.length > 8 ? [...list.slice(0, 8), Object.assign(document.createElement("li"), { className: "info", textContent: `and ${list.length - 8} more` })] : list;
  $("issues").replaceChildren(...grouped);
  const warn = [...ingestWarnings.map((w) => w.message), ...(state.unresolved ? [`${state.unresolved} earlier edit(s) no longer match a line and were skipped`] : [])];
  $("warnings").replaceChildren(...warn.map((t) => Object.assign(document.createElement("li"), { textContent: t })));

  // whole-card view
  const card = $("card"), isCard = view === "card";
  card.toggleAttribute("hidden", !isCard); canvas.hidden = isCard; svg.toggleAttribute("hidden", isCard);
  $("stage").classList.toggle("cardview", isCard);
  if (isCard) {
    const tmp = document.createElement("div");
    tmp.innerHTML = cardSvg(design, state, canvas.toDataURL());
    const inner = tmp.firstElementChild!;
    card.setAttribute("viewBox", inner.getAttribute("viewBox")!);
    card.replaceChildren(...inner.children);
  }

  const idx = stops.findIndex((v) => v >= state.level - 1e-9);
  $<HTMLInputElement>("detail").value = String(stops.length - 1 - (idx < 0 ? stops.length - 1 : idx));
  const pins = history.ops.filter((o) => o.op !== "set_level").length;
  $("stats").innerHTML =
    `<dt>Wires in the art</dt><dd>${rv.wires}</dd><dt>Wire length</dt><dd>${rv.wire_mm.toFixed(0)} mm</dd>` +
    `<dt>Cells to fill</dt><dd>${rv.cells}</dd><dt>Free wires</dt><dd>${rv.free}</dd><dt>Your edits</dt><dd>${pins}</dd>`;
  $("hint").textContent = isCard ? `Front of the card at true proportions: ${CARD.w} × ${CARD.h} mm blank, three frame wires, art window ${CARD.window.w} × ${CARD.window.h} mm. Wire drawn at its real ${CARD.wire} mm.`
    : tool === "tap" ? "Tap a solid line to remove that wire. Tap a dashed line to bring it back."
    : tool === "draw" ? "Drag to draw a wire. End it on another line to close a gap or split a cell."
    : tool === "merge" ? (mergeFirst ? "Now tap the neighbouring cell to join." : "Tap a cell, then a neighbouring cell, to remove the wires between them.")
    : "Tap a cell to colour it with the chosen colour.";
  $<HTMLButtonElement>("undo").disabled = !history.canUndo;
  $<HTMLButtonElement>("redo").disabled = !history.canRedo;
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view));
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tool]")) b.setAttribute("aria-pressed", String(b.dataset.tool === tool));
  project.ops = history.ops;
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(autosave, 600);
}

// drawing, merging and colouring happen on the overlay itself
{
  const svg = $("walls");
  let draft: Pt[] | null = null;
  svg.addEventListener("pointerdown", (e) => {
    if (!builtFor || tool === "tap") return;
    const p = mmOf(e);
    if (tool === "draw") { draft = [p]; svg.setPointerCapture(e.pointerId); }
    else if (tool === "paint") push({ op: "set_color", at: p, color: $<HTMLInputElement>("color").value });
    else if (tool === "merge") {
      if (!cellAt(builtFor, p)) return;
      if (!mergeFirst) { mergeFirst = p; render(); }
      else { const a = mergeFirst; mergeFirst = null; push({ op: "merge", a, b: p }); }
    }
  });
  svg.addEventListener("pointermove", (e) => {
    if (!draft) return;
    draft.push(mmOf(e));
    $("draft").setAttribute("points", draft.map((p) => p.join(",")).join(" "));
  });
  const drop = () => { draft = null; $("draft").setAttribute("points", ""); };
  svg.addEventListener("pointercancel", drop);
  svg.addEventListener("pointerup", () => {
    if (!draft) return;
    const pts = simplify(draft, 0.15);
    draft = null;
    $("draft").setAttribute("points", "");
    const len = pts.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
    if (len >= 0.8) push({ op: "add_stroke", points: snapEnds(pts) });
  });
}

/** Carry each end of a drawn stroke straight on, up to 1.5 mm, until it meets a line or the
 *  frame, so a stroke that stops just short still closes. */
function snapEnds(pts: Pt[]): Pt[] {
  const { ink } = derive(project!.ink, history.ops), mm = ink.mm_per_px, out = pts.map((p): Pt => [p[0], p[1]]);
  const isInk = (x: number, y: number) => { const ix = Math.round(x / mm), iy = Math.round(y / mm); return ix < 0 || iy < 0 || ix >= ink.width || iy >= ink.height || ink.data[iy * ink.width + ix] === 1; };
  for (const [end, prev] of [[0, 1], [out.length - 1, out.length - 2]]) {
    const [x, y] = out[end], dx = x - out[prev][0], dy = y - out[prev][1], d = Math.hypot(dx, dy) || 1;
    if (isInk(x, y)) continue;
    for (let t = 0.05; t <= 1.5; t += 0.05)
      if (isInk(x + (dx / d) * t, y + (dy / d) * t)) { out[end] = [x + (dx / d) * (t + 0.1), y + (dy / d) * (t + 0.1)]; break; }
  }
  return out;
}

// ---- wiring --------------------------------------------------------------------------
$<HTMLInputElement>("file").addEventListener("change", (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void chooseFile(f); });
$("analyse").addEventListener("click", makePattern);
$("recentre").addEventListener("click", () => { resetBox(); drawCrop(); });
$("demo").addEventListener("click", () => { ingestWarnings = []; originalCrop = null; open({ format: "pokecloisonne-project/0.3", name: "demo", ink: demoInk(...WORK), ops: [] }); });
$<HTMLInputElement>("open").addEventListener("change", async (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  try { ingestWarnings = []; originalCrop = null; open(deserialize(await f.text())); }
  catch (err) { status(`Could not open that file: ${(err as Error).message}`); }
});
try {
  const last = localStorage.getItem(AUTOSAVE);
  if (last) { $("resume").hidden = false; $("resume").addEventListener("click", () => { try { ingestWarnings = []; originalCrop = null; open(deserialize(last)); } catch (err) { localStorage.removeItem(AUTOSAVE); $("resume").hidden = true; status(`Could not resume: ${(err as Error).message}`); } }); }
} catch { /* no storage */ }
let sliding = false;                                              // one slider drag is one undo step
$<HTMLInputElement>("detail").addEventListener("input", (e) => {
  history.push({ op: "set_level", level: stops[stops.length - 1 - Number((e.target as HTMLInputElement).value)] }, sliding);
  sliding = true;
  render();
});
$<HTMLInputElement>("detail").addEventListener("change", () => { sliding = false; });
$("ghosts").addEventListener("change", render);
const step = (redo: boolean) => { if ($("editor").hidden) return; if (redo) history.redo(); else history.undo(); mergeFirst = null; render(); };
$("undo").addEventListener("click", () => step(false));
$("redo").addEventListener("click", () => step(true));
$("closegaps").addEventListener("click", () => { for (const g of gaps) history.push({ op: "add_stroke", points: [g.from, g.to] }); render(); });
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) b.addEventListener("click", () => { view = b.dataset.view as View; render(); });
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-tool]")) b.addEventListener("click", () => { tool = b.dataset.tool as Tool; mergeFirst = null; if (view === "card") view = "pattern"; render(); });

function download(name: string, text: string, type: string) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("save").addEventListener("click", () => { if (project) download(`${project.name}.pcproj.json`, serialize(project), "application/json"); });
$("svgout").addEventListener("click", () => {
  if (!project) return;
  const { design, state } = derive(project.ink, history.ops);
  download(`${project.name}_master_pattern.svg`, cardSvg(design, state), "image/svg+xml");
});
document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || !project) return;
  e.preventDefault();
  step(e.shiftKey);
});
