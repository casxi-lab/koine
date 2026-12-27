import { defineConfig } from 'vitest/config';

// The verifier's own tests: they need its own dependencies (`npm ci` here), which atlas's tests do without.
export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
});
