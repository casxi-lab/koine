import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { ShardSequencer } from './ci/test-sequencer.ts';

export default defineConfig({
  resolve: {
    // The site's path aliases (tsconfig.app.json), so tests can load site modules that import
    // '@/…' at runtime. Tests still load them by computed paths (tests/site/*-fixture.ts), since
    // tsconfig.node.json, which type-checks the tests, does not know '@' (it maps '@shared' only,
    // for the type imports of src/data/atlas.ts, which the query command imports).
    alias: {
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    // The table spec, metadata rules and identifier keys parsers see outside an extractor run.
    setupFiles: ['tests/lib/spec-setup.ts'],
    environment: 'node',
    testTimeout: 60000,
    // Real-repository suites read git in beforeAll; under a full parallel run that can exceed 10 s.
    hookTimeout: 120000,
    // With --shard=<i>/<n> (the workflow check runs four, one job each: vitest <i>/4), which files run is set
    // by ci/test-shards.tsv, the files' times, and a hash of the path for files not in it (ci/test-shards.ts;
    // README, Unit test shards), not by vitest's own split. Without --shard every file runs.
    sequence: { sequencer: ShardSequencer },
  },
});
