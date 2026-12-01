#!/usr/bin/env node
// Reproducible fixture build: OpenSCAD (openscad-playground wasm, pinned) in node.
//   node build.mjs --pattern <pattern_data.scad> --out <dir> [--parts a,b] [--backend cgal|manifold]
//                  [--prefix demo_] [--manifest <file>] [--check-manifest <file>]
// One fresh wasm instance per part, parts built sequentially, binary STL.
// --pattern defaults to ../pattern_data.scad (the placeholder). --prefix is put in front of the file name of
// pattern-dependent parts only (what cad/verify.py expects, e.g. demo_wire_set_jig.stl).
// --manifest F       also write a manifest (name, what, bytes, triangles, bbox, sha256, wasm) for the built parts
// --check-manifest F build the parts listed in F with CGAL and fail if any sha256 differs (stale prebuilt files)
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const CAD = path.resolve(here, '..');

const argv = process.argv.slice(2); const opt = {};
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith('--')) { console.error('unexpected argument ' + argv[i]); process.exit(2); }
  opt[argv[i].slice(2)] = argv[++i];
}
const known = ['pattern', 'out', 'parts', 'backend', 'prefix', 'manifest', 'check-manifest'];
for (const k of Object.keys(opt)) if (!known.includes(k)) { console.error('unknown option --' + k); process.exit(2); }

let manifestIn = null;
if (opt['check-manifest']) { manifestIn = JSON.parse(fs.readFileSync(opt['check-manifest'], 'utf8')); opt.backend = 'cgal'; opt.parts = manifestIn.files.map(f => f.part).join(','); }
if (!opt.out) { console.error('usage: node build.mjs --pattern <pattern_data.scad> --out <dir> [--parts a,b] [--backend cgal|manifold]'); process.exit(2); }
const backend = opt.backend || 'cgal';
if (!['cgal', 'manifold'].includes(backend)) { console.error('--backend must be cgal or manifold'); process.exit(2); }
const patternFile = path.resolve(opt.pattern || path.join(CAD, 'pattern_data.scad'));
const prefix = opt.prefix || '';

const pkgDir = path.join(here, 'node_modules', 'openscad-playground');
const wasmVersion = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8')).version;
const dist = path.join(pkgDir, 'dist');
const wasmBin = fs.readFileSync(path.join(dist, 'wasm', 'openscad.wasm'));
const wasmSha = crypto.createHash('sha256').update(wasmBin).digest('hex');
const { unzipSync } = await import('fflate');
// text() needs a font: Noto Sans from the same pinned package (so labels are reproducible)
const fontZip = unzipSync(new Uint8Array(fs.readFileSync(path.join(dist, 'libraries', 'fonts.zip'))), { filter: f => f.name === 'fonts.conf' || f.name === 'NotoSans-Regular.ttf' });
const factory = (await import(pathToFileURL(path.join(dist, 'wasm', 'openscad.js')).href)).default;

const allParts = JSON.parse(fs.readFileSync(path.join(CAD, 'parts.json'), 'utf8'));
let want;
if (opt.parts) {
  const names = opt.parts.split(',').map(s => s.trim()).filter(Boolean);
  for (const n of names) if (!allParts.some(p => p.name === n)) { console.error('unknown part ' + n); process.exit(2); }
  want = names.map(n => allParts.find(p => p.name === n));
} else want = allParts.filter(p => p.default);
fs.mkdirSync(opt.out, { recursive: true });

const lit = v => JSON.stringify(v);
const scadFiles = fs.readdirSync(CAD).filter(f => f.endsWith('.scad') && f !== 'pattern_data.scad');
const patternSrc = fs.readFileSync(patternFile);

function stlInfo(buf) {
  const n = buf.readUInt32LE(80);
  if (buf.length !== 84 + 50 * n) throw new Error('not a binary STL (size ' + buf.length + ', triangles ' + n + ')');
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) for (let c = 0; c < 3; c++) {
    const x = buf.readFloatLE(84 + 50 * t + 12 + 12 * v + 4 * c); if (x < mn[c]) mn[c] = x; if (x > mx[c]) mx[c] = x;
  }
  const r = a => a.map(x => Math.round(x * 1000) / 1000);
  return { triangles: n, bbox_min: r(mn), bbox_max: r(mx), bbox_size: r(mx.map((x, i) => x - mn[i])) };
}

const results = []; let failed = 0;
for (const p of want) {
  const log = [];
  const t0 = performance.now();
  const inst = await factory({
    noInitialRun: true, wasmBinary: wasmBin,
    preRun: [m => { m.ENV.FONTCONFIG_PATH = '/fonts'; m.ENV.FONTCONFIG_FILE = '/fonts/fonts.conf'; }],
    print: s => log.push(s), printErr: s => log.push(s),
  });
  const FS = inst.FS;
  FS.mkdir('/fonts'); for (const [n, d] of Object.entries(fontZip)) FS.writeFile('/fonts/' + n, d);
  FS.mkdir('/cad');
  for (const f of scadFiles) FS.writeFile('/cad/' + f, fs.readFileSync(path.join(CAD, f)));
  FS.writeFile('/cad/pattern_data.scad', patternSrc);   // every part includes it; this replaces the placeholder
  let w = `include </cad/${p.scad}>\n`;
  for (const [k, v] of Object.entries(p.defines || {})) w += `${k} = ${lit(v)};\n`;
  FS.writeFile('/w.scad', w);
  const args = ['/w.scad', '-o', '/out.stl', '--export-format=binstl'];
  if (backend === 'manifold') args.push('--backend=manifold');
  let rc; try { rc = inst.callMain(args); } catch (e) { rc = 'exception: ' + (e && e.message || e); }
  const secs = (performance.now() - t0) / 1000;
  let data = null; try { data = Buffer.from(FS.readFile('/out.stl')); } catch (e) {}
  if (rc !== 0 || !data || data.length < 84) {
    failed++; console.error(`FAIL ${p.name} (rc=${rc}, ${backend})\n${log.join('\n')}`); continue;
  }
  const file = (p.pattern_dependent ? prefix : '') + p.name + '.stl';
  const outPath = path.join(opt.out, file);
  fs.writeFileSync(outPath, data);
  const info = stlInfo(data);
  const warn = log.filter(l => /WARNING|ERROR/.test(l));
  const rec = { part: p.name, file, what: p.what, bytes: data.length, ...info, sha256: crypto.createHash('sha256').update(data).digest('hex'), secs: +secs.toFixed(2), backend };
  results.push(rec);
  console.log(`ok ${file}  ${backend}  ${rec.secs}s  ${rec.bytes} B  ${rec.triangles} tris  ${rec.bbox_size.join(' x ')}` + (warn.length ? `  [${warn.length} warning(s): ${warn[0]}]` : ''));
}

if (manifestIn && !failed) {
  for (const f of manifestIn.files) {
    const r = results.find(x => x.part === f.part);
    if (!r || r.sha256 !== f.sha256) { failed++; console.error(`STALE ${f.part}: manifest ${f.sha256} but fresh CGAL build ${r && r.sha256}. Rebuild with: node cad/build/build.mjs --out web/public/fixtures --parts ${opt.parts} --manifest web/public/fixtures/manifest.json`); }
  }
  for (const f of manifestIn.files) {   // the committed STL itself must match the manifest too
    const fp = path.join(path.dirname(path.resolve(opt['check-manifest'])), f.file);
    const h = fs.existsSync(fp) ? crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex') : null;
    if (h !== f.sha256) { failed++; console.error(`STALE ${f.file}: committed file sha256 ${h} != manifest ${f.sha256}`); }
  }
  if (manifestIn.wasm && manifestIn.wasm.version !== wasmVersion) { failed++; console.error(`manifest wasm ${manifestIn.wasm.version} != installed ${wasmVersion}`); }
  if (!failed) console.log('manifest sha256 values match a fresh CGAL build');
}
if (opt.manifest && !failed) {
  const BENCH = new Set(['registration_tray']);
  const m = {
    generated_by: 'cad/build/build.mjs', backend, wasm: { package: 'openscad-playground', version: wasmVersion, openscad_wasm_sha256: wasmSha },
    files: results.map(r => ({ part: r.part, file: r.file, what: r.what, bytes: r.bytes, triangles: r.triangles, bbox_min: r.bbox_min, bbox_max: r.bbox_max, bbox_size: r.bbox_size, sha256: r.sha256, wasm_version: wasmVersion, bench_validated: BENCH.has(r.part) })),
  };
  fs.writeFileSync(opt.manifest, JSON.stringify(m, null, 2) + '\n');
  console.log('wrote ' + opt.manifest);
}
process.exit(failed ? 1 : 0);
