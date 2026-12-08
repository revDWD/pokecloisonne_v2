import { strToU8 } from "fflate";
import { CARD, cardSvg } from "./card";
import type { Design, EditState } from "./graph";
import { assemblyGuide, printGuide } from "./guide";
import { annotations, cutList, kitReadme, kitWireList, reportText } from "./kit";
import { review } from "./review";
import { patternDataScad } from "./scad";
import { serialize, type Project } from "./session";
import { buildSheet } from "./sheet";

export interface KitFileInput {
  name: string;
  date: string;                                   // injected, YYYY-MM-DD
  design: Design;
  state: EditState;
  project: Project;
  ingestWarnings: string[];                       // messages only
  pins: number;                                   // pattern_data pin count
  fixtures: { file: string; what: string; prebuilt: boolean; included: boolean }[];
  stl: Record<string, Uint8Array>;                // built in the browser, keyed "stl/<file>"; {} when not wanted
  stlNote: string;
  previewPng: Uint8Array;                         // rendered in the browser
}

/** Everything that goes into the kit zip, as path -> bytes. No DOM, no clock. */
export function kitFiles(k: KitFileInput): Record<string, Uint8Array> {
  const { name, date, design, state, project, stl, stlNote } = k;
  const rv = review(design, state), { wires, notes: wireNotes } = kitWireList(design, state);
  const guideIn = { name, date, wires, review: rv, fixtures: k.fixtures, pins: k.pins };
  return {
    "README.txt": strToU8(kitReadme(name, date, k.fixtures.filter((f) => f.included).map((f) => f.file), stlNote)),
    "previews/master_pattern.svg": strToU8(cardSvg(design, state, undefined, annotations(wires, false))),
    "previews/template_print.svg": strToU8(cardSvg(design, state, undefined, annotations(wires, true))),
    "previews/preview.png": k.previewPng,
    "manufacturing/build_sheet.html": strToU8(buildSheet(name, date, wires, design, state)),
    "manufacturing/cut_list.txt": strToU8(cutList(name, wires)),
    "manufacturing/report.txt": strToU8(reportText(name, rv, wires, [...k.ingestWarnings, ...(stlNote ? [stlNote] : [])], wireNotes)),
    "manufacturing/assembly_guide.md": strToU8(assemblyGuide(guideIn)),
    "manufacturing/print_guide.md": strToU8(printGuide(guideIn)),
    "manufacturing/pattern_data.scad": strToU8(patternDataScad(design, state, name)),
    ...stl,
    [`manufacturing/${name}.pokecloisonne.json`]: strToU8(serialize(project)),
    "manufacturing/metadata.json": strToU8(JSON.stringify({ name, date, generator: "PokeCloisonne web 0.4", stage: Object.keys(stl).length ? "pattern and fixtures" : "pattern only", fixtures: k.fixtures.filter((f) => f.included).map((f) => f.file), pins: k.pins, card_mm: [CARD.w, CARD.h], window_mm: [CARD.window.w, CARD.window.h], wire_mm: CARD.wire, wires: rv.wires, wire_length_mm: Math.round(rv.wire_mm), cells: rv.cells, bench_validated: false }, null, 2)),
  };
}
