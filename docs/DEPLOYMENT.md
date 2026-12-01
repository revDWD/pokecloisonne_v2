# Deployment on Cloudflare

**Nothing is deployed.** This is the plan. Claims marked [docs] were checked against
Cloudflare documentation excerpts on 2026-12-01 (`research/cloudflare.md` has the URLs);
re-check before relying on them, the platform changes quickly. The owner's Cloudflare account
currently has one Worker, `blog` (read-only check, 2026-12-01); its configuration was not
readable, so "the same philosophy as the other sites" is taken to mean: one Worker per site
with static assets, a custom domain on the existing zone, and Git-connected builds. Correct
this if the blog is set up differently.

## Target

```
pokecloisonne.abbydavid.com
  Worker "pokecloisonne"
    static assets  -> web/dist (the editor)                    free, unlimited requests [docs]
    /api/*         -> Worker code -> Container "engine"        needs Workers Paid, $5/month [docs]
  openscad.wasm, fonts -> static assets (9.6 MB, under the 25 MiB per-file cap [docs])
  R2 / D1                                                      only if saved projects are wanted
```

## Phases

**After the pivot:** if the outline route is ported to the browser (`DECISIONS.md`, D13), phase 0
is the whole product and phases 1 and 3's Container never happen: a static site, $0, nothing
uploaded. The table below is the fallback if the engine stays in Python.

| Phase | What | Cost |
|---|---|---|
| 0 | Static editor on the custom domain, behind Cloudflare Access (owner only). Demo and project files work; uploads do not | $0 |
| 1 | API Worker + engine Container: uploads work. Access still on | about $5 to 9 a month at a few jobs a day (estimate) |
| 2 | Kit generation: `/api/pattern`, openscad-wasm worker, zip | same |
| 3 | Public: Turnstile on uploads, rate limit, spending limit, a privacy note | same |
| later | Optional Pyodide build of the engine in the browser, which would remove the Container | $0 |

Python Workers are not an option: 128 MB memory and no OpenCV [docs].

## Phase 0 runbook

`web/wrangler.jsonc` is written for this and has never been run.

```bash
cd web && npm ci && npm run build
```

```bash
npx wrangler deploy
```

1. The first deploy creates the Worker and, with `custom_domain: true`, the DNS record and
   certificate for `pokecloisonne.abbydavid.com` (the zone must be on the same account).
2. In Zero Trust, add an Access application for the hostname, allow the owner's email.
3. Connect the repository in Workers Builds: root directory `web`, build `npm ci && npm run build`,
   deploy `npx wrangler deploy`; pull requests get preview URLs [docs]. Or deploy from GitHub
   Actions with an API token.

## Phase 1 outline

- `engine/Dockerfile`: `python:3.12-slim`, `pip install .[api]`, `uvicorn pcengine.api:app`.
- A `worker/` with a Container-backed Durable Object; `run_worker_first: ["/api/*"]`; the
  Worker forwards the request body to the container and returns the JSON. The engine keeps no
  state, so any instance can serve any request; cold start is quoted at 1 to 3 s [docs].
- Limits to set from day one: 12 MB upload (already in `api.py`), one container instance,
  sleep after a short idle time, a Workers spending limit.
- Container Workers get no preview URLs [docs]; test the engine in CI instead.

## Licence note for the CAD worker

OpenSCAD is GPL-2.0-or-later. Serving its wasm build is distribution: offer the matching
source, keep the wasm in its own worker file with a notice. The `.scad` files and generated
STLs are not affected. Not legal advice (`research/cad.md`).
