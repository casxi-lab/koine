import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// ATLAS_BASE sets the public base path (e.g. "/atlas/" behind a reverse proxy, "./" for a static
// hash-router build together with VITE_HASH_ROUTER=1). The data bundle is fetched relative to it.
const base = process.env.ATLAS_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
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
