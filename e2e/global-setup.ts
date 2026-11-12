// Make sure a bundle exists before the smoke tests: the fixture writer does nothing when
// public/data/core.json is already there (real data from `npm run sync` is never overwritten).
// Also says where this run writes its output (ATLAS_E2E_OUT, see playwright.config.ts).

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { FullConfig } from '@playwright/test';

export default function globalSetup(config: FullConfig) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  execFileSync('npx', ['tsx', 'scripts/write-fixture-bundle.ts'], { cwd: root, stdio: 'inherit' });
  const out = config.projects[0]?.outputDir;
  if (out) console.log(`e2e output: ${out} (screenshots in ${out}/screens)`);
}
