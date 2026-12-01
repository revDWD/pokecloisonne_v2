> Raw report from a research sub-agent, 2026-12-01. Source material for the documents in `docs/`, not reviewed line by line.
> Where it disagrees with `docs/DECISIONS.md`, the decision log wins. Items it marks unverified are unverified.

# PokeCloisonne V2 - Cloudflare deployment research (2026-12-01)

Labels: [V] verified from Cloudflare docs (via docs-search MCP, URL given); [U] unverified / from memory or weak evidence.
Note: direct fetch of developers.cloudflare.com and pyodide.org was blocked by the session network allowlist, so everything marked [V] comes from the docs-search tool's returned excerpts (which cite the canonical URL and "last updated" dates up to Nov 2026). Pyodide/openscad-wasm claims are mostly [U].

## 1. Workers static assets vs Pages
- [V] Cloudflare says: new projects should use Workers Static Assets, not Pages; "Pages continues to work, but new features and optimizations are focused on Workers". https://developers.cloudflare.com/workers/best-practices/workers-best-practices/
- [V] Per-asset cap is 25 MiB on Free and Paid (Workers and Pages). Files/version: 20,000 Free, 100,000 Paid (Wrangler >= 4.34). Worker bundle: 64 MiB uncompressed. https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/pages/platform/limits/
- [V] Docs' own advice for larger files: put in R2 and use a public bucket / custom domain (e.g. static.example.com). https://developers.cloudflare.com/pages/platform/limits/
- [V] Static asset requests are free and unlimited; only Worker invocations bill. No storage charge for assets. https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- [V] Range requests on static assets return full 200, no 206 (matters little for wasm; matters if you want streaming). Same URL.
- [V] SPA: `assets.not_found_handling = "single-page-application"`, `run_worker_first = ["/api/*"]` to route API to the Worker. https://developers.cloudflare.com/workers/framework-guides/web-apps/react/
- [V] `_headers` file supported natively in Workers assets (max 100 rules); applies ONLY to asset responses, not Worker-generated ones. https://developers.cloudflare.com/workers/static-assets/headers/ . So COOP/COEP (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`) can be set on the HTML/JS/wasm assets via `_headers` [header names themselves U, mechanism V]. If wasm is loaded cross-origin from an R2 custom domain, that domain must send `Cross-Origin-Resource-Policy: cross-origin` (or use `credentialless` COEP) [U].
- [V] Custom domain: `routes: [{ "pattern": "pokecloisonne.abbydavid.com", "custom_domain": true }]` in wrangler config; zone must already be on Cloudflare (owner hosts other sites there, so abbydavid.com presumably is). Wrangler creates the DNS record + cert. https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- [V] Git CI: Workers Builds (dashboard Git integration, GitHub) with build + deploy commands; preview builds use `wrangler preview` and "Worker Previews" (per-branch URLs, public by default, protectable with Access). https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/ ; https://developers.cloudflare.com/workers/previews/
- [V] Caveat: Containers Workers implement Durable Objects, so preview URLs are NOT generated for them; non-prod Workers Builds runs `wrangler versions upload`, which does not update images. https://developers.cloudflare.com/containers/faq/
- GitHub Actions alternative: `wrangler deploy` with `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` secrets [U in detail, standard practice]. Pick Workers Builds for lowest ops (no workflow YAML) unless a custom build (Pyodide asset prep) needs Actions.

## 2. Cloudflare Containers
- [V] Billing requires Workers Paid ($5/mo): Free = N/A. Rates: memory $0.0000025/GiB-s (25 GiB-h/mo incl.), CPU $0.000020/vCPU-s of ACTIVE usage (375 vCPU-min incl.), disk $0.00000007/GB-s (200 GB-h incl.), billed per 10 ms while running; scales to zero after sleep. Egress $0.025/GB NA/EU, 1 TB incl. Also billed: Worker + one Durable Object per container. https://developers.cloudflare.com/containers/platform/pricing/
- [V] Instance types: lite 1/16 vCPU 256 MiB 2 GB; basic 1/4 vCPU 1 GiB 4 GB; standard-1 1/2 vCPU 4 GiB 8 GB; standard-2 1 vCPU 6 GiB 12 GB; standard-3 2 vCPU 8 GiB 16 GB; standard-4 4 vCPU 12 GiB 20 GB; custom types allowed (>=1 vCPU, >=3 GiB per vCPU, up to standard-4 limits). Image size limit = instance disk. 50 GB image storage/account. https://developers.cloudflare.com/containers/platform/limits/ ; changelog 2026-01-05, 2026-09-29.
- [V] Cold start "often 1-3 s", depends on image/entrypoint. https://developers.cloudflare.com/containers/concepts/architecture/
- [V] Routing: Worker -> Durable Object class (wrangler `containers` block + DO binding + `new_sqlite_classes` migration) -> `getContainer(env.X, id).fetch()` (@cloudflare/containers) with `sleepAfter`; newer DO-native API (`ctx.container.start()`, `getTcpPort().fetch()`, `setInactivityTimeout`) exists; no built-in autoscaling (route to a random instance from a fixed pool). https://developers.cloudflare.com/containers/guides/migrate-to-durable-object-container-api/ ; https://developers.cloudflare.com/containers/faq/
- [V] R2 can be FUSE-mounted in containers (Nov 2025). Snapshots are in public beta (free during beta).
- [U] GA status: docs I saw carry no "beta" banner for Containers itself, only for snapshots; I could not confirm a GA announcement. Max job runtime per request: not found [U]; design jobs as async (start, poll) anyway.
- Fit: a Debian/Python image with numpy, opencv-python-headless, scikit-image, shapely, svgpathtools, matplotlib plus `apt install openscad` (2021.01 is the Debian/Ubuntu package; same as V1) fits well under 8-20 GB disk. Runs the CLI unchanged. standard-1/2 is adequate.
- Cost model (my arithmetic, [V] rates): 20 jobs/day x 2 min = ~20 h/mo at standard-1 (4 GiB): memory 80 GiB-h/... = 4 GiB x 20 h = 80 GiB-h; minus 25 included => 55 GiB-h x 3600 x $0.0000025 = ~$0.50; CPU mostly within 375 vCPU-min; disk within 200 GB-h. Add sleepAfter idle (10 min default per burst; set 2 min). Container cost ~ $0.5-3/mo. Total with $5 plan: roughly $6-9/mo. Few jobs/day is cheap; the fixed cost is the $5 plan.

## 3. Python Workers (server-side Pyodide)
- [V] Supports pure-Python and PyEmscripten wheels from PyPI and "packages included in Pyodide"; WebAssembly wheel availability is "still in early stages". Pywrangler + pyproject.toml. https://developers.cloudflare.com/workers/languages/python/packages/
- [V] Workers limits: 128 MB memory per isolate (incl. wasm), 1 s startup, 64 MiB bundle, CPU 5 min paid / 10 ms free. https://developers.cloudflare.com/workers/platform/limits/ . Python cold start ~1 s with memory snapshots (benchmark with httpx/fastapi/pydantic only).
- [U] Whether opencv/scikit-image/shapely import inside the Worker: Pyodide ships them (see 4) so possible in principle, but numpy+opencv+skimage+shapely+scipy won't fit comfortably in 128 MB with a full image, and bundle 64 MiB is tight. Not recommended; also OpenSCAD cannot run there. Verdict: not a viable middle option. Only worth it as a tiny validator, and then plain JS is simpler.

## 4. Pyodide in the browser
- [U, weak evidence] opencv-python wheels exist in the Pyodide channel (newest 4.11.0.86; Pyodide 2024/2025 ABIs and pyemscripten 2025/2026 wheels) via web search of anaconda.org/pyodide and Pyodide changelog (opencv-python added ~0.21, re-enabled later). numpy, scipy, matplotlib, Pillow, scikit-image, shapely are in the Pyodide distribution to my knowledge [U, could not fetch pyodide.org list]. svgpathtools is pure Python (micropip, needs its deps svgwrite, scipy, numpy) [U]. ACTION: spike - `loadPackage` each and run `tools/cmp.py demo` in a Web Worker; record versions/sizes.
- [U] Sizes (from memory): Pyodide core ~10-12 MB wasm+stdlib; numpy ~7 MB, scipy ~15-25 MB, opencv ~10-30 MB, scikit-image ~10 MB, shapely + GEOS ~3-5 MB, matplotlib ~10 MB; total cold download plausibly 60-100+ MB, cached afterward by the browser. Memory several hundred MB. Mobile Safari risk.
- Hosting: wasm/data files larger than 25 MiB must be split or go in R2 [V limit]. Self-hosting Pyodide packages under Workers assets is feasible if each file <25 MiB; otherwise jsdelivr CDN (pyodide default) avoids hosting cost and has no cap [U]. Self-host core + needed packages for version pinning and COOP/COEP friendliness; CDN is fine for MVP.
- SharedArrayBuffer/threads need COOP+COEP; Pyodide itself does not require them (single-thread OK); OpenSCAD wasm playground uses single thread by default [U]. Avoid COEP unless needed - it breaks cross-origin CDN loads unless CORP/CORS present.
- Biggest risk: porting/maintaining the V1 package under Pyodide (cv2 build differences, perf 2-5x slower than native, UI freeze unless in a Worker), and double code paths. Interpretation "takes seconds" natively; maybe 10-30 s in Pyodide [U].

OpenSCAD wasm: [U] several projects (ochafik/openscad-wasm, openscad/openscad-playground, npm openscad-wasm 0.0.4, openscad-wasm-prebuilt 1.2.0); the playground uses the Manifold backend ("super fast"); CGAL builds are slow. V1 targets 2021.01 (CGAL only; no Manifold, no 2021.01 `--backend`). Wasm builds are 2024+ snapshots with different semantics: fixtures need re-validation. Tens of seconds to minutes natively could be longer in wasm. Spike needed.

## 5. Storage / state
- R2: files (uploads, outputs, kits). Free 10 GB, 1M class A, 10M class B/mo; no egress. [V] https://developers.cloudflare.com/workers/platform/pricing/
- D1: relational project index/metadata. Free tier enforced daily row read/write limits since 2026-09-01 [V] https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/ . Edit history as JSON ops in D1 or in R2 snapshots.
- Durable Objects (SQLite): per-project live session, job status, strict rate-limit counters; free tier available (SQLite only; 5 GB/account free, 10 GB/object) [V] https://developers.cloudflare.com/durable-objects/platform/limits/ . Needed anyway if Containers used.
- KV: 1 GB, 1,000 writes/day free [V]; only for config/caches. Skip.
- Queues / Workflows: only with the container path. Workflows steps billed from Aug 2026 (500k steps/mo incl. paid) [V]. For hobby scale, a DO + polling is simpler than Queues/Workflows.
- Recommendation: R2 + D1 (MVP saved projects); DO only when containers arrive.

## 6. Workers AI
- [V] 10,000 Neurons/day free; $0.011 per 1,000 Neurons beyond (Paid). https://developers.cloudflare.com/workers-ai/platform/pricing/
- [V] Vision-language: @cf/moondream/moondream3.1-9B-A2B (caption/query/point/detect), @cf/qwen/qwen3.8-27b (vision, reasoning), apertus-v1.5-8b (vision, gated access) https://developers.cloudflare.com/workers-ai/models/ . Segmentation: Cloudflare Images `segment=foreground` (BiRefNet, billed as Images transformations) https://developers.cloudflare.com/images/optimization/features/ ; third-party `bria/remove-background` via AI Gateway $0.018/image https://developers.cloudflare.com/ai/models/bria/remove-background/ . No general region/instance segmentation model (SAM-type) seen [U].
- Fit for optional "smart interpretation": background removal to isolate subject, and Moondream detect/point for region hints, feeding the deterministic engine. Owner previously said "no hosted models": keep strictly opt-in, off by default, with a clear upload notice.

## 7. Auth / abuse
- [V] Preview and custom-domain URLs can be protected with Cloudflare Access; "One-click Access protection for Workers" creates reusable policies. https://developers.cloudflare.com/workers/configuration/cloudflare-access/ ; changelog 2025-12-03. Free Zero Trust seats up to 50 [U].
- Phase 0/1 owner-only: put Access in front of the whole hostname (zero code). Same pattern used by the owner's other sites likely.
- Public: Turnstile (free [U]) on any server-side job submit; WAF rate-limit rule free plan: 1 rule, IP-based, 10 s period [V] https://developers.cloudflare.com/use-cases/solutions/protect-sensitive-forms-fraud-abuse/ ; Workers Rate Limiting binding is approximate, use a DO for strict limits [V] https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ . Set a Workers spending limit [V] https://developers.cloudflare.com/workers/platform/spend-management/ . If compute is client-side only, abuse surface is tiny (static files + small CRUD).

## 8. Recommended architecture
Disagreement with the lead's hypothesis (partial):
1. The static-first, client-compute plan is right for Phase 1 hosting (cost ~ $0, ops ~ 0), but the *compute strategy* (Pyodide + openscad-wasm for everything) is the riskiest part and unverified: opencv/skimage/shapely under Pyodide, 60-100+ MB cold download, ~2021.01 vs wasm OpenSCAD semantic drift, and two runtimes to test. I could not verify any of those packages/builds this session.
2. Containers are not the heavy, expensive option the lead may assume: ~ $5 plan + ~$1-3/mo for a few jobs/day, the V1 package and OpenSCAD 2021.01 run unchanged, and fixtures are the product that gets physically printed, so byte-for-byte V1 parity has real value. Cost is dominated by the $5 Workers Paid fee (which also lifts free-tier D1 / Workers AI daily caps).
3. Python Workers: not viable (128 MB).
4. Therefore: do NOT commit to Pyodide for everything. Use browser-side only for the interactive editor (pure JS geometry on a few hundred points, per ROADMAP) and the authoritative pipeline in a container. Optionally add Pyodide later as an offline/"nothing uploaded" mode if the owner still values privacy.

Phases:
- P0 (day 1): Worker static assets + `/api` stub, custom domain, Access (owner only). Cost $0.
- P1 MVP: editor in the browser (JS), project save/load in R2+D1, "run interpretation" and "build kit" via Container (basic/standard-1, jobs sync <60 s for interpret; async + polling via DO for CAD), kit zip in R2 with signed/proxied download. ~$6-9/mo.
- P2: Turnstile + rate limits for public; optional Workers AI background removal (opt-in).
- P3 (spike, optional): Pyodide/openscad-wasm client-side mode after measuring.
Spikes before committing: (a) Pyodide import + run demo; (b) openscad-wasm on one fixture vs 2021.01 STL diff; (c) container image build + cold start timing.

### wrangler.jsonc sketch (P1)
```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "pokecloisonne",
  "main": "worker/index.ts",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "routes": [{ "pattern": "pokecloisonne.abbydavid.com", "custom_domain": true }],
  "assets": {
    "directory": "./dist/client",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  },
  "observability": { "enabled": true },
  "r2_buckets": [{ "binding": "FILES", "bucket_name": "pokecloisonne-files" }],
  "d1_databases": [{ "binding": "DB", "database_name": "pokecloisonne", "database_id": "<id>" }],
  "containers": [{
    "class_name": "Engine",
    "image": "./engine/Dockerfile",
    "instance_type": "standard-1",
    "max_instances": 2
  }],
  "durable_objects": { "bindings": [{ "name": "ENGINE", "class_name": "Engine" }, { "name": "JOBS", "class_name": "JobState" }] },
  "migrations": [{ "tag": "v1", "new_sqlite_classes": ["Engine", "JobState"] }]
  // Phase 2: "ai": { "binding": "AI" }, "ratelimits"/Turnstile secret via `wrangler secret put`
}
```
`_headers` in dist/client (only if COOP/COEP needed): `/*` -> `Cross-Origin-Opener-Policy: same-origin` / `Cross-Origin-Embedder-Policy: require-corp`.

### Runbook
1. Confirm abbydavid.com zone is in the same Cloudflare account; upgrade to Workers Paid ($5) before first container deploy; set spending limit/alert.
2. `npm create cloudflare` (React/Vite SPA + Worker) in the V2 repo; add `engine/Dockerfile` (python:3.12-slim, apt openscad, pip install tools/requirements.txt with opencv-python-headless, small HTTP server wrapping `cmp.py`).
3. `wrangler r2 bucket create pokecloisonne-files`; `wrangler d1 create pokecloisonne`; apply migrations.
4. `wrangler deploy` (needs Docker locally, or let Workers Builds build the image [U on build-image support; check]). Custom domain attaches automatically; verify cert + DNS record appears.
5. Zero Trust > Access > add self-hosted app for pokecloisonne.abbydavid.com, allow owner email only.
6. CI: connect GitHub repo in Workers Builds; production branch command `npx wrangler deploy`; preview builds for non-container changes only (Containers get no preview URLs).
7. Monitoring: Workers Logs on; check Containers dashboard for active hours monthly.

### Rough monthly cost
- P0: $0. P1: $5 plan + ~$0.5-3 containers + R2/D1 within free/included = ~$6-9. Public with AI: add <$1-2 (10k Neurons/day free).
