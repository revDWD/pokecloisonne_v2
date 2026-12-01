import { defineConfig } from "vite";

// In development the engine runs locally (uvicorn pcengine.api:app --port 8000).
// In production the Worker routes /api/* to the engine (docs/DEPLOYMENT.md).
export default defineConfig({
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});
