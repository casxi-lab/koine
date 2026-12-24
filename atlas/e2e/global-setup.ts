// Says where this run writes its output (ATLAS_E2E_OUT, see playwright.config.ts).

import type { FullConfig } from '@playwright/test';

export default function globalSetup(config: FullConfig) {
  const out = config.projects[0]?.outputDir;
  if (out) console.log(`e2e output: ${out} (screenshots in ${out}/screens)`);
}
