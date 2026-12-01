// In-browser fixture generator: pattern_data.scad text -> STL files, OpenSCAD (WebAssembly) in a Web Worker.
// The wasm (~9.6 MB) is fetched from /openscad/ on the first buildFixtures() call, never at page load.
import config from "../../../cad/config.scad?raw";
import frameMandrels from "../../../cad/frame_mandrels.scad?raw";
import pinJig from "../../../cad/pin_jig.scad?raw";
import transferStamp from "../../../cad/transfer_stamp.scad?raw";
import wireSetJig from "../../../cad/wire_set_jig.scad?raw";
import partsJson from "../../../cad/parts.json";
import type { BuildJob, WorkerIn, WorkerOut } from "./types";

export interface FixturePart { name: string; file: string; what: string }
export interface BuildProgress { part: string; index: number; total: number; phase: "loading" | "building" | "done"; ms?: number }

interface PartsEntry { name: string; scad: string; pattern_dependent: boolean; defines: Record<string, unknown>; what: string }
const TABLE = partsJson as PartsEntry[];

/** The pattern-dependent fixtures (the others do not depend on the drawing). */
export const PATTERN_PARTS: FixturePart[] = [
  ["wire_set_jig", "wire_jig.stl"], ["frame_mandrels", "frame_mandrels.stl"], ["pin_jig", "pin_jig.stl"], ["transfer_stamp", "transfer_stamp.stl"],
].map(([name, file]) => ({ name, file, what: TABLE.find((p) => p.name === name)?.what ?? "" }));

const SOURCES: Record<string, string> = {
  "config.scad": config, "frame_mandrels.scad": frameMandrels, "pin_jig.scad": pinJig,
  "transfer_stamp.scad": transferStamp, "wire_set_jig.scad": wireSetJig,
};

const abortError = () => new DOMException("fixture build aborted", "AbortError");

export function buildFixtures(
  patternDataScad: string,
  opts: { parts?: string[]; quality?: "final" | "preview"; onProgress?: (p: BuildProgress) => void; signal?: AbortSignal } = {},
): Promise<Record<string, Uint8Array>> {
  const quality = opts.quality ?? "final";
  const names = opts.parts ?? PATTERN_PARTS.map((p) => p.name);
  const picked = names.map((n) => {
    const fp = PATTERN_PARTS.find((p) => p.name === n);
    const entry = TABLE.find((p) => p.name === n);
    if (!fp || !entry) throw new Error(`unknown fixture part "${n}"`);
    return { fp, entry };
  });
  const { signal, onProgress } = opts;
  if (signal?.aborted) return Promise.reject(abortError());

  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const out: Record<string, Uint8Array> = {};
    const base = new URL(import.meta.env.BASE_URL + "openscad/", self.location.href).href;
    let idx = 0, settled = false;
    const finish = (err?: unknown) => {
      if (settled) return;
      settled = true; worker.terminate(); signal?.removeEventListener("abort", onAbort);
      err ? reject(err) : resolve(out);
    };
    const onAbort = () => finish(abortError());
    signal?.addEventListener("abort", onAbort);

    const send = () => {
      const { fp, entry } = picked[idx];
      const job: BuildJob = { id: idx, part: fp.name, scadFile: entry.scad, defines: entry.defines, patternDependent: entry.pattern_dependent, patternData: patternDataScad, quality, base };
      worker.postMessage({ type: "build", job } satisfies WorkerIn);
    };
    const prog = (phase: BuildProgress["phase"], ms?: number) =>
      onProgress?.({ part: picked[idx].fp.name, index: idx, total: picked.length, phase, ms });

    worker.onmessage = (ev: MessageEvent<WorkerOut>) => {
      const m = ev.data;
      if (m.type === "loading") prog("loading");
      else if (m.type === "building") prog("building");
      else if (m.type === "done") {
        out[picked[idx].fp.file] = m.stl;
        prog("done", m.ms);
        if (++idx >= picked.length) finish(); else send();
      } else finish(new Error(m.message));
    };
    worker.onerror = (e) => finish(new Error(`fixture worker failed: ${e.message || "could not start"}`));
    if (picked.length === 0) return finish();
    worker.postMessage({ type: "init", sources: SOURCES, base } satisfies WorkerIn);
    send();
  });
}
