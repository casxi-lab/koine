import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// ATLAS_BASE sets the public base path (e.g. "/atlas/" behind a reverse proxy, "./" for a static
// hash-router build together with VITE_HASH_ROUTER=1). The data bundle is fetched relative to it.
const base = process.env.ATLAS_BASE ?? '/';

// The deploy server answers GET /api/status (the pusher's report and the bundle it serves). The dev
// and preview servers have neither, so they answer that nothing is reported (no banner, no newer
// data) instead of a 404, which every page would log as a console error. e2e/refresh.spec.ts
// stubs the route itself.
function noStatus(): Plugin {
  const answer = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || !/(?:^|\/)api\/status$/.test((req.url ?? '').split('?')[0])) return next();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ pusher: null, current: null }));
  };
  return {
    name: 'atlas-no-status',
    configureServer: server => void server.middlewares.use(answer),
    configurePreviewServer: server => void server.middlewares.use(answer),
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), noStatus()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  server: { host: true },
  preview: { host: true },
  // Scan every source file (lazy routes included) at startup, so the dev server never re-optimises
  // dependencies mid-session and reloads the page (that makes e2e runs flaky).
  optimizeDeps: { entries: ['index.html', 'src/**/*.{ts,tsx}'] },
  build: {
    target: 'es2023',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        // Long-lived vendor chunk for the framework; route-level libraries (React Flow, ELK,
        // Recharts, KaTeX, MiniSearch) stay in the lazy chunks of the routes that import them.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
          ],
        },
      },
    },
  },
});
